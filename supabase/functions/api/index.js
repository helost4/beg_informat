/* ============================================================
   SUPABASE EDGE FUNCTION: /api

   Полная преемственность контракта apps-script/Code.gs:
   те же действия, поля запроса и формат ответа. Клиенту достаточно
   задать window.ACCOUNT_API_URL = '<url>/functions/v1/api'.

   Переменные окружения:
     SUPABASE_URL
     SUPABASE_SERVICE_ROLE_KEY
     ACCOUNT_TOKEN_SECRET   — тот же секрет, что в Apps Script PropertiesService
   ============================================================ */

const VALID_ROLES = ['student', 'teacher', 'parent', 'admin'];
const TOKEN_TTL_MS = 30 * 24 * 60 * 60 * 1000;

class AppError extends Error {
  constructor(code, message) {
    super(message || code);
    this.code = code || 'SERVER_ERROR';
  }
}

function fail(code, message) {
  throw new AppError(code, message);
}

function corsHeaders() {
  return {
    'access-control-allow-origin': '*',
    'access-control-allow-methods': 'POST, OPTIONS',
    'access-control-allow-headers': 'content-type, apikey, authorization, x-client-info',
    'access-control-max-age': '86400'
  };
}

function responseHeaders() {
  return Object.assign(
    { 'content-type': 'application/json; charset=utf-8' },
    corsHeaders()
  );
}

function jsonResponse(body, status = 200) {
  return new Response(JSON.stringify(body), { status, headers: responseHeaders() });
}

function success(extra) {
  return Object.assign({ ok: true, result: 'success' }, extra || {});
}

function errorBody(err) {
  return {
    ok: false,
    result: 'error',
    error: err && err.code ? err.code : 'SERVER_ERROR',
    message: (err && err.message) || String(err)
  };
}

/* ---------------- ОКРУЖЕНИЕ И REST ---------------- */

function getEnv(name, deps) {
  if (deps.env && deps.env[name] !== undefined) return String(deps.env[name]);
  if (typeof Deno !== 'undefined' && Deno.env && Deno.env.get) {
    return Deno.env.get(name) || '';
  }
  return '';
}

function dbConfig(deps) {
  const url = getEnv('SUPABASE_URL', deps).replace(/\/+$/, '');
  const key = getEnv('SUPABASE_SERVICE_ROLE_KEY', deps);
  if (!url || !key) {
    fail('SERVER_ERROR', 'SUPABASE_URL или SUPABASE_SERVICE_ROLE_KEY не настроены.');
  }
  return { url, key };
}

async function db(method, table, opts, deps) {
  const cfg = dbConfig(deps);
  const qs = opts && opts.query ? '?' + opts.query : '';
  const headers = {
    apikey: cfg.key,
    Authorization: 'Bearer ' + cfg.key,
    'Content-Type': 'application/json'
  };
  if (opts && opts.prefer) headers.Prefer = opts.prefer;

  const fetchImpl = deps.fetchImpl || fetch;
  const res = await fetchImpl(cfg.url + '/rest/v1/' + table + qs, {
    method,
    headers,
    body: opts && opts.body !== undefined ? JSON.stringify(opts.body) : undefined
  });

  const text = await res.text();
  let data = null;
  try { data = text ? JSON.parse(text) : null; } catch (_) { data = text; }

  if (!res.ok) {
    const msg = data && (data.message || data.hint || data.details)
      ? data.message || data.hint || data.details
      : (text || 'HTTP ' + res.status);
    fail('DB_ERROR', String(msg));
  }
  return data;
}

const ATTEMPT_COLUMNS = [
  'id', 'client_id', 'user_id', 'student_name', 'class_name',
  'lesson', 'variant', 'score', 'max_score', 'grade',
  'work_type', 'details', 'created_at', 'legacy_row'
].join(',');

// Настройки контрольной работы: окно доступности и длительность.
const CONTROL_SETTINGS_TABLE = 'control_settings';
const DEFAULT_CONTROL_SETTINGS = {
  key: 'control_numeration',
  start: '',
  end: '',
  durationMinutes: 40,
  updatedAt: '',
  updatedBy: ''
};

const PRACTICE_TABLE = 'practice_submissions';
const PRACTICE_BUCKET = 'practice-files';
const PRACTICE_EXTENSIONS = ['.odt', '.ods', '.odp', '.odf'];
const MAX_PRACTICE_FILE = 2 * 1024 * 1024;
const PRACTICE_COLUMNS = [
  'id', 'client_id', 'user_id', 'student_name', 'class_name',
  'lesson', 'work_type', 'label', 'file_name', 'mime_type', 'file_size',
  'storage_key', 'score', 'max_score', 'grade', 'comment',
  'reviewer_id', 'reviewed_at', 'created_at'
].join(',');

function eq(value) {
  return encodeURIComponent(String(value == null ? '' : value));
}

function normalizeControlKey(value) {
  const key = String(value == null ? '' : value).trim().slice(0, 100);
  return key || DEFAULT_CONTROL_SETTINGS.key;
}

function normalizeSettingsDate(value, label) {
  const raw = String(value == null ? '' : value).trim();
  if (!raw) return '';
  const ms = new Date(raw).getTime();
  if (!isFinite(ms)) fail('BAD_REQUEST', 'Некорректная дата (' + label + '): ' + raw);
  return new Date(ms).toISOString();
}

function normalizeDurationMinutes(value) {
  let minutes = Number(value);
  if (!isFinite(minutes)) {
    fail('BAD_REQUEST', 'Укажите длительность работы в минутах.');
  }
  minutes = Math.round(minutes);
  if (minutes < 1 || minutes > 240) {
    fail('BAD_REQUEST', 'Длительность должна быть от 1 до 240 минут.');
  }
  return minutes;
}

function settingsFromRow(row) {
  if (!row) return Object.assign({}, DEFAULT_CONTROL_SETTINGS);
  return {
    key: normalizeControlKey(row.key),
    start: String(row.start_at || ''),
    end: String(row.end_at || ''),
    durationMinutes: normalizeDurationMinutes(
      row.duration_minutes == null || row.duration_minutes === ''
        ? DEFAULT_CONTROL_SETTINGS.durationMinutes
        : row.duration_minutes),
    updatedAt: String(row.updated_at || ''),
    updatedBy: String(row.updated_by || '')
  };
}

async function getAccountById(id, deps) {
  const rows = await db('GET', 'users', {
    query: 'id=eq.' + eq(id) + '&limit=1'
  }, deps);
  return rows && rows.length ? accountFromRow(rows[0]) : null;
}

async function getAccountByLoginKey(key, deps) {
  const rows = await db('GET', 'users', {
    query: 'login_key=eq.' + eq(key) + '&limit=1'
  }, deps);
  return rows && rows.length ? accountFromRow(rows[0]) : null;
}

async function listAccounts(deps) {
  const rows = await db('GET', 'users', { query: 'select=*' }, deps);
  return (rows || []).map(accountFromRow);
}

async function insertAccount(data, deps) {
  const rows = await db('POST', 'users', {
    prefer: 'return=representation',
    body: data
  }, deps);
  return accountFromRow(Array.isArray(rows) && rows[0] ? rows[0] : data);
}

async function updateAccount(id, patch, deps) {
  const rows = await db('PATCH', 'users', {
    query: 'id=eq.' + eq(id),
    prefer: 'return=representation',
    body: patch
  }, deps);
  const row = Array.isArray(rows) && rows[0] ? rows[0] : null;
  return row ? accountFromRow(row) : getAccountById(id, deps);
}

async function countAdmins(deps) {
  const rows = await db('GET', 'users', {
    query: 'role=eq.admin&select=id'
  }, deps);
  return rows ? rows.length : 0;
}

async function deleteAccount(id, deps) {
  const rows = await db('DELETE', 'users', {
    query: 'id=eq.' + eq(id),
    prefer: 'return=representation'
  }, deps);
  return Array.isArray(rows) && rows[0] ? accountFromRow(rows[0]) : null;
}

async function deleteAttemptsByIds(ids, deps) {
  const list = Object.keys(ids).filter(Boolean);
  if (!list.length) return 0;
  await db('DELETE', 'attempts', {
    query: 'id=in.(' + list.map(eq).join(',') + ')',
    prefer: 'return=representation'
  }, deps);
  return list.length;
}

async function deleteAttemptsForAccount(account, deps) {
  const ids = {};
  const userId = String(account.id || '');

  if (userId) {
    const byUser = await db('GET', 'attempts', {
      query: 'select=id&user_id=eq.' + eq(userId)
    }, deps);
    (byUser || []).forEach(row => { ids[String(row.id)] = true; });
  }

  const name = normalizeName(account.name);
  if (account.role === 'student' && name) {
    const byName = await db('GET', 'attempts', {
      query: 'select=' + ATTEMPT_COLUMNS + '&student_name=eq.' + eq(name)
    }, deps);
    (byName || []).forEach(row => {
      if (row.user_id) return;
      if (normalizeName(row.student_name).toLowerCase() !== name.toLowerCase()) return;
      if (!classEquivalent(row.class_name, account.className)) return;
      ids[String(row.id)] = true;
    });
  }

  return deleteAttemptsByIds(ids, deps);
}

const ATTEMPT_COLUMNS_FALLBACK = ATTEMPT_COLUMNS.replace(',details,', ',');

async function insertAttempt(row, deps) {
  let rows;
  try {
    rows = await db('POST', 'attempts', {
      query: 'on_conflict=client_id',
      prefer: 'resolution=ignore-duplicates,return=representation',
      body: row
    }, deps);
  } catch (e) {
    const msg = String((e && e.message) || e || '');
    if (row.details !== undefined && row.details !== null && /details/i.test(msg)) {
      const fallback = Object.assign({}, row);
      delete fallback.details;
      rows = await db('POST', 'attempts', {
        query: 'on_conflict=client_id',
        prefer: 'resolution=ignore-duplicates,return=representation',
        body: fallback
      }, deps);
    } else {
      throw e;
    }
  }

  if ((!Array.isArray(rows) || !rows.length) && row.client_id) {
    try {
      rows = await db('GET', 'attempts', {
        query: 'client_id=eq.' + eq(row.client_id) + '&select=' + ATTEMPT_COLUMNS + '&limit=1'
      }, deps);
    } catch (e) {
      rows = await db('GET', 'attempts', {
        query: 'client_id=eq.' + eq(row.client_id) + '&select=' + ATTEMPT_COLUMNS_FALLBACK + '&limit=1'
      }, deps);
    }
  }
  return Array.isArray(rows) && rows[0] ? rows[0] : null;
}

/* ---------------- ПРЕОБРАЗОВАНИЯ ---------------- */

function accountFromRow(r) {
  return {
    id: String(r.id || ''),
    name: String(r.name || ''),
    className: String(r.class_name || ''),
    track: String(r.track || 'standard'),
    salt: String(r.password_salt || ''),
    passwordHash: String(r.password_hash || ''),
    role: normalizeRole(r.role),
    scope: String(r.scope || ''),
    loginKey: String(r.login_key || ''),
    createdAt: r.created_at || ''
  };
}

function accountPublic(account) {
  return {
    id: String(account.id || ''),
    name: String(account.name || ''),
    className: String(account.className || ''),
    track: String(account.track || 'standard'),
    role: normalizeRole(account.role),
    scope: String(account.scope || '')
  };
}

function attemptToResult(r, includeAccount) {
  const ts = r.created_at ? new Date(r.created_at) : null;
  const tsMs = ts && !isNaN(ts.getTime()) ? ts.getTime() : 0;
  const out = {
    score: Number(r.score) || 0,
    maxScore: Number(r.max_score) || 0,
    grade: Number(r.grade) || 2,
    workType: String(r.work_type || ''),
    timestamp: ts ? ts.toISOString() : '',
    _tsMs: tsMs
  };

  if (includeAccount) {
    out.accountId = String(r.user_id || '');
    out.studentName = String(r.student_name || '');
    out.className = String(r.class_name || '');
    out.details = r.details == null ? '' : (typeof r.details === 'string' ? r.details : JSON.stringify(r.details));
  }
  out.lesson = String(r.lesson || '');
  out.variant = String(r.variant || '');
  return out;
}

function stripTs(results) {
  return results.map(function (r) {
    const copy = Object.assign({}, r);
    delete copy._tsMs;
    return copy;
  });
}

function sortByTimeDesc(a, b) {
  return b._tsMs - a._tsMs;
}

/* ---------------- ФАЙЛЫ ПРАКТИЧЕСКИХ РАБОТ ---------------- */

function practiceExtension(name) {
  const lower = String(name || '').toLowerCase();
  return PRACTICE_EXTENSIONS.find(function (ext) {
    return lower.slice(-ext.length) === ext;
  }) || '';
}

function safePracticeName(name) {
  return String(name || 'file')
    .replace(/[\/\\:*?"<>|\r\n\t]/g, '_')
    .replace(/\s+/g, '_')
    .slice(0, 180) || 'file';
}

function practiceStorageKey(id, fileName) {
  return 'submissions/' + String(id).replace(/[^a-zA-Z0-9_-]/g, '_') +
    '/' + safePracticeName(fileName);
}

function practiceRowToSubmission(r) {
  return {
    id: String(r.client_id || r.id || ''),
    accountId: String(r.user_id || ''),
    studentName: String(r.student_name || ''),
    className: String(r.class_name || ''),
    lesson: String(r.lesson || ''),
    workType: String(r.work_type || ''),
    label: String(r.label || ''),
    fileName: String(r.file_name || ''),
    mimeType: String(r.mime_type || ''),
    size: Number(r.file_size) || 0,
    score: Number(r.score) || 0,
    maxScore: Number(r.max_score) || 0,
    grade: Number(r.grade) || 0,
    comment: String(r.comment || ''),
    reviewerId: String(r.reviewer_id || ''),
    reviewedAt: r.reviewed_at ? new Date(r.reviewed_at).toISOString() : '',
    timestamp: r.created_at ? new Date(r.created_at).toISOString() : ''
  };
}

function decodePracticeBase64(value) {
  const clean = String(value || '').replace(/\s/g, '');
  if (!clean) fail('BAD_FILE', 'Файл не выбран.');
  let binary;
  try { binary = atob(clean); }
  catch (_) { fail('BAD_FILE', 'Не удалось прочитать файл. Выберите его заново.'); }
  const bytes = new Uint8Array(binary.length);
  for (let i = 0; i < binary.length; i++) bytes[i] = binary.charCodeAt(i);
  return bytes;
}

function bytesToBase64(bytes) {
  let binary = '';
  for (let i = 0; i < bytes.length; i++) binary += String.fromCharCode(bytes[i]);
  return btoa(binary);
}

async function storageRequest(method, key, deps, options) {
  const cfg = dbConfig(deps);
  const path = String(key).split('/').map(encodeURIComponent).join('/');
  const headers = {
    apikey: cfg.key,
    Authorization: 'Bearer ' + cfg.key
  };
  if (options && options.headers) Object.assign(headers, options.headers);

  const fetchImpl = deps.fetchImpl || fetch;
  const res = await fetchImpl(cfg.url + '/storage/v1/object/' + PRACTICE_BUCKET + '/' + path, {
    method,
    headers,
    body: options && options.body !== undefined ? options.body : undefined
  });

  if (!res.ok) {
    const text = await res.text();
    fail('STORAGE_ERROR', text || ('HTTP ' + res.status));
  }
  return res;
}

async function uploadPracticeFile(key, bytes, mimeType, deps) {
  await storageRequest('POST', key, deps, {
    body: bytes,
    headers: {
      'Content-Type': mimeType || 'application/octet-stream',
      'x-upsert': 'true'
    }
  });
}

async function downloadPracticeFile(key, deps) {
  const res = await storageRequest('GET', key, deps);
  const buffer = await res.arrayBuffer();
  return new Uint8Array(buffer);
}

async function deletePracticeFile(key, deps) {
  if (!key) return;
  try { await storageRequest('DELETE', key, deps); }
  catch (_) { /* файл уже удалён — это не мешает удалению аккаунта */ }
}

async function listPracticeAccounts(deps) {
  const accounts = await listAccounts(deps);
  const byId = {};
  const byKey = {};
  accounts.forEach(function (acc) {
    if (!acc.id) return;
    byId[acc.id] = acc;
    byKey[loginKey(acc.name, acc.className)] = acc;
  });
  return { byId: byId, byKey: byKey };
}

function practiceAllowed(caller, role, classes, childKeys, row, accs) {
  if (role === 'admin') return true;

  const accountId = String(row.user_id || '');
  const name = String(row.student_name || '');
  const className = String(row.class_name || '');
  const key = loginKey(name, className);
  const acc = accs.byId[accountId] || accs.byKey[key] || null;

  if (acc && acc.role !== 'student') return false;
  const effectiveName = acc ? acc.name : name;
  const effectiveClass = acc ? acc.className : className;

  if (role === 'student') {
    return accountId === caller.id ||
      (!accountId && key === loginKey(caller.name, caller.className));
  }
  if (role === 'teacher') return classListMatchesScope(classes, effectiveClass);
  if (role === 'parent') {
    return parentScopeMatches(childKeys, effectiveName, effectiveClass) ||
      childKeys.indexOf(key) !== -1;
  }
  return false;
}

async function findPracticeRowByClientId(id, deps) {
  const clean = String(id || '').trim();
  if (!clean) return null;
  const rows = await db('GET', PRACTICE_TABLE, {
    query: 'client_id=eq.' + eq(clean) + '&select=' + PRACTICE_COLUMNS + '&limit=1'
  }, deps);
  return Array.isArray(rows) && rows.length ? rows[0] : null;
}

async function insertPracticeSubmission(row, deps) {
  let rows = await db('POST', PRACTICE_TABLE, {
    query: 'on_conflict=client_id',
    prefer: 'resolution=ignore-duplicates,return=representation',
    body: row
  }, deps);

  if ((!Array.isArray(rows) || !rows.length) && row.client_id) {
    rows = await db('GET', PRACTICE_TABLE, {
      query: 'client_id=eq.' + eq(row.client_id) + '&select=' + PRACTICE_COLUMNS + '&limit=1'
    }, deps);
  }
  return Array.isArray(rows) && rows[0] ? rows[0] : null;
}

function normalizeName(value) {
  return String(value || '').trim().replace(/\s+/g, ' ');
}

function normalizeTrack(value) {
  return String(value || '').trim().toLowerCase() === 'ege' ? 'ege' : 'standard';
}

/** «5 а», «5-а», «5А» → «5а»; «5 класс» остаётся как есть. */
function normalizeClassName(value) {
  const text = String(value || '').trim().replace(/\s+/g, ' ');
  const withLetter = /^(\d{1,2})\s*(?:класс)?\s*-?\s*([а-яa-z])\s*$/i.exec(text);
  if (withLetter) return withLetter[1] + withLetter[2].toLowerCase();
  const base = /^(\d{1,2})\s*класс$/i.exec(text);
  if (base) return base[1] + ' класс';
  return text;
}

/** «5а» → «5 класс». */
function baseClass(className) {
  const text = normalizeClassName(className);
  const m = /^(\d{1,2})(?: класс|[а-яa-z])$/i.exec(text);
  return m ? m[1] + ' класс' : text;
}

function isValidClassName(className) {
  return /^\d{1,2}(?: класс|[а-яa-z])$/i.test(normalizeClassName(className));
}

function classMatchesScope(className, scopePart) {
  const exact = normalizeClassName(className).toLowerCase() ===
    normalizeClassName(scopePart).toLowerCase();
  const covered = baseClass(className).toLowerCase() ===
    normalizeClassName(scopePart).toLowerCase();
  return exact || covered;
}

function classListMatchesScope(classes, className) {
  return classes.some(function (part) { return classMatchesScope(className, part); });
}

function classEquivalent(left, right) {
  return normalizeClassName(left).toLowerCase() === normalizeClassName(right).toLowerCase() ||
    baseClass(left).toLowerCase() === baseClass(right).toLowerCase();
}

/** Ключ ребёнка в scope родителя («имя|класс») с учётом смены подкласса. */
function parentScopeMatches(childKeys, name, className) {
  const person = normalizeName(name).toLowerCase();
  return childKeys.some(function (key) {
    const bar = String(key || '').indexOf('|');
    if (bar === -1) return false;
    return normalizeName(String(key).slice(0, bar)).toLowerCase() === person &&
      classEquivalent(String(key).slice(bar + 1), className);
  });
}

function loginKey(name, className) {
  return (normalizeName(name) + '|' + normalizeClassName(className)).toLowerCase();
}

function normalizeRole(value) {
  const role = String(value || '').trim().toLowerCase();
  return VALID_ROLES.indexOf(role) !== -1 ? role : 'student';
}

function normalizeRoleStrict(value) {
  const role = String(value || '').trim().toLowerCase();
  if (VALID_ROLES.indexOf(role) === -1) {
    fail('BAD_REQUEST', 'Недопустимая роль: ' + String(value || ''));
  }
  return role;
}

function sanitizeScope(value) {
  return String(value || '').trim().slice(0, 2000);
}

function splitScope(scope) {
  return String(scope || '')
    .split(/[;,]/)
    .map(function (part) { return String(part || '').trim().toLowerCase(); })
    .filter(function (part) { return !!part; });
}

function toNumber(value) {
  const n = Number(value);
  return isFinite(n) ? n : 0;
}

function normalizeGrade(grade, score, maxScore) {
  let g = Number(grade);
  if (!isFinite(g) || g < 2 || g > 5) {
    const pct = maxScore ? score / maxScore * 100 : 0;
    if (pct >= 85) g = 5;
    else if (pct >= 65) g = 4;
    else if (pct >= 45) g = 3;
    else g = 2;
  }
  return Math.round(g);
}

function roleFromClassLabel(className) {
  const label = String(className || '').trim().toLowerCase().replace(/\s+/g, ' ');
  if (['администратор', 'администрация', 'админ', 'admin'].indexOf(label) !== -1) return 'admin';
  if (['учитель', 'учителя', 'педагог', 'teacher'].indexOf(label) !== -1) return 'teacher';
  if (['родитель', 'родители', 'parent'].indexOf(label) !== -1) return 'parent';
  return '';
}

function validateRegistration(name, className, password) {
  if (name.length < 3) fail('BAD_REQUEST', 'Введите фамилию и имя (минимум 3 символа).');
  if (!className) fail('BAD_REQUEST', 'Выберите класс.');
  if (password.length < 6) fail('BAD_REQUEST', 'Пароль должен быть не короче 6 символов.');
}

/* ---------------- КРИПТОГРАФИЯ (Web Crypto) ---------------- */

const webCrypto = globalThis.crypto;

function bytesToB64url(bytes) {
  let binary = '';
  for (let i = 0; i < bytes.length; i++) binary += String.fromCharCode(bytes[i]);
  // Apps Script Utilities.base64EncodeWebSafe сохраняет паддинг '=' (см. документацию).
  // Подпись HMAC считается по этой строке, поэтому формат должен совпадать побайтово.
  return btoa(binary).replace(/\+/g, '-').replace(/\//g, '_');
}

function b64urlToBytes(text) {
  const padded = String(text).replace(/-/g, '+').replace(/_/g, '/');
  const binary = atob(padded + '='.repeat((4 - padded.length % 4) % 4));
  const out = new Uint8Array(binary.length);
  for (let i = 0; i < binary.length; i++) out[i] = binary.charCodeAt(i);
  return out;
}

async function sha256Hex(text) {
  const digest = await webCrypto.subtle.digest(
    'SHA-256', new TextEncoder().encode(String(text))
  );
  return Array.from(new Uint8Array(digest))
    .map(function (b) { return b.toString(16).padStart(2, '0'); })
    .join('');
}

function randomSalt() {
  return webCrypto.randomUUID().replace(/-/g, '') +
    webCrypto.randomUUID().replace(/-/g, '');
}

function generatePassword() {
  const syllables = [
    'ba','be','bi','bo','bu','da','de','di','do','du','fa','fe','fi','fo','fu',
    'ga','ge','gi','go','gu','ka','ke','ki','ko','ku','la','le','li','lo','lu',
    'ma','me','mi','mo','mu','na','ne','ni','no','nu','pa','pe','pi','po','pu',
    'ra','re','ri','ro','ru','sa','se','si','so','su','ta','te','ti','to','tu',
    'va','ve','vi','vo','vu','za','ze','zi','zo','zu'
  ];
  const digits = '23456789';
  const bytes = new Uint8Array(12);
  webCrypto.getRandomValues(bytes);
  let b = 0;
  function pick(arr) { return arr[bytes[b++ % bytes.length] % arr.length]; }
  function pickDigit() { return digits.charAt(bytes[b++ % bytes.length] % digits.length); }
  const parts = [];
  for (let i = 0; i < 3; i++) {
    const s = pick(syllables);
    parts.push(s.charAt(0).toUpperCase() + s.slice(1) + pickDigit());
  }
  return parts.join('-');
}

async function hmacB64url(message, secret) {
  const key = await webCrypto.subtle.importKey(
    'raw',
    new TextEncoder().encode(String(secret)),
    { name: 'HMAC', hash: 'SHA-256' },
    false,
    ['sign']
  );
  const signature = await webCrypto.subtle.sign(
    'HMAC', key, new TextEncoder().encode(message)
  );
  return bytesToB64url(new Uint8Array(signature));
}

async function hashPassword(salt, password) {
  return sha256Hex(String(salt) + String(password));
}

async function issueToken(accountId, deps) {
  const secret = getEnv('ACCOUNT_TOKEN_SECRET', deps);
  if (!secret) fail('SERVER_ERROR', 'ACCOUNT_TOKEN_SECRET не настроен.');
  const payload = { sub: accountId, exp: Date.now() + TOKEN_TTL_MS };
  const payloadB64 = bytesToB64url(
    new TextEncoder().encode(JSON.stringify(payload))
  );
  const signature = await hmacB64url(payloadB64, secret);
  return payloadB64 + '.' + signature;
}

async function verifyToken(token, deps) {
  const raw = String(token || '');
  const parts = raw.split('.');
  if (parts.length !== 2) fail('AUTH_REQUIRED', 'Нужно войти в аккаунт.');

  const secret = getEnv('ACCOUNT_TOKEN_SECRET', deps);
  if (!secret) fail('SERVER_ERROR', 'ACCOUNT_TOKEN_SECRET не настроен.');
  const expected = await hmacB64url(parts[0], secret);
  if (expected !== parts[1]) {
    fail('AUTH_REQUIRED', 'Сессия повреждена. Войдите заново.');
  }

  let payload;
  try {
    payload = JSON.parse(new TextDecoder().decode(b64urlToBytes(parts[0])));
  } catch (_) {
    fail('AUTH_REQUIRED', 'Сессия повреждена. Войдите заново.');
  }
  if (!payload || !payload.sub || !payload.exp) {
    fail('AUTH_REQUIRED', 'Сессия повреждена. Войдите заново.');
  }
  if (Date.now() > Number(payload.exp)) {
    fail('TOKEN_EXPIRED', 'Сессия истекла. Войдите заново.');
  }
  return payload;
}

async function accountFromToken(token, deps) {
  const payload = await verifyToken(token, deps);
  const account = await getAccountById(payload.sub, deps);
  if (!account) {
    fail('AUTH_REQUIRED', 'Аккаунт не найден. Войдите заново.');
  }
  return account;
}

function requireRole(account, roles) {
  const role = normalizeRole(account.role);
  if (roles.indexOf(role) === -1) {
    fail('FORBIDDEN', 'У вас нет доступа к этому разделу.');
  }
  return role;
}

/* ---------------- ДЕЙСТВИЯ ---------------- */

async function register(body, deps) {
  fail(
    'REGISTRATION_DISABLED',
    'Самостоятельная регистрация отключена. Обратитесь к учителю или администратору — вам создадут аккаунт и выдадут пароль.'
  );
}

async function login(body, deps) {
  const name = normalizeName(body.name);
  const className = normalizeClassName(body.className);
  const password = String(body.password || '');
  const requestedTrack = body.track ? normalizeTrack(body.track) : '';

  if (!name || !className || !password) {
    fail('BAD_REQUEST', 'Введите имя, класс и пароль.');
  }

  let account;
  const roleFromClass = roleFromClassLabel(className);

  if (roleFromClass) {
    const candidates = (await listAccounts(deps)).filter(function (a) {
      return a.name === name && a.role === roleFromClass;
    });
    if (!candidates.length) {
      const titles = { admin: 'Администратор', teacher: 'Учитель', parent: 'Родитель' };
      fail('NO_ACCOUNT',
        'Аккаунт «' + (titles[roleFromClass] || roleFromClass) +
        '» с таким именем не найден. Обратитесь к администратору.');
    }
    if (candidates.length > 1) {
      fail('BAD_REQUEST',
        'Найдено несколько аккаунтов с таким именем и ролью. Уточните имя или обратитесь к администратору.');
    }
    account = candidates[0];
  } else {
    account = await getAccountByLoginKey(loginKey(name, className), deps);
    if (!account) fail('NO_ACCOUNT', 'Аккаунт не найден. Зарегистрируйтесь.');
  }

  if (await hashPassword(account.salt, password) !== account.passwordHash) {
    fail('WRONG_PASSWORD', 'Неверный пароль.');
  }

  if (requestedTrack && requestedTrack !== account.track) {
    account = await updateAccount(account.id, {
      track: requestedTrack,
      updated_at: new Date().toISOString()
    }, deps);
  }

  return success({
    token: await issueToken(account.id, deps),
    account: accountPublic(account)
  });
}

async function saveResult(body, deps) {
  const account = await accountFromToken(body.token, deps);
  const result = body.result || {};

  const score = toNumber(result.score);
  const maxScore = toNumber(result.maxScore);
  const grade = normalizeGrade(result.grade, score, maxScore);
  const clientId = String(result.clientId || result.client_id || result._id || '')
    .trim() || null;

  var details = null;
  if (result.details !== undefined && result.details !== null) {
    try {
      details = typeof result.details === 'string' ? result.details : JSON.stringify(result.details);
    } catch (e) { details = null; }
    if (details && details.length > 50000) details = details.slice(0, 50000);
  }

  const row = await insertAttempt({
    client_id: clientId,
    user_id: account.id,
    student_name: account.name,
    class_name: account.className,
    lesson: String(result.lesson || '').slice(0, 200),
    variant: String(result.variant || '').slice(0, 100),
    score: score,
    max_score: maxScore,
    grade: grade,
    work_type: String(result.workType || 'test').slice(0, 50),
    details: details,
    created_at: new Date().toISOString(),
    legacy_row: null
  }, deps);

  return success({
    row: row ? (row.legacy_row || row.id) : 0,
    accountId: account.id
  });
}

async function myResults(body, deps) {
  const account = await accountFromToken(body.token, deps);
  async function loadAttemptRows(query) {
    try {
      return await db('GET', 'attempts', { query: query + '&select=' + ATTEMPT_COLUMNS }, deps);
    } catch (e) {
      return await db('GET', 'attempts', { query: query + '&select=' + ATTEMPT_COLUMNS_FALLBACK }, deps);
    }
  }

  const own = await loadAttemptRows('user_id=eq.' + eq(account.id) + '&order=created_at.desc&limit=500');

  // Старые строки без user_id искали по «имя|класс». После смены «5 класс» → «5а»
  // строки старого потока тоже должны остаться в истории ученика.
  const legacy = await loadAttemptRows('user_id=is.null' +
      '&student_name=eq.' + eq(account.name) + '&order=created_at.desc&limit=1000');

  const seen = {};
  const results = [];
  (own || []).concat(legacy || []).forEach(function (row) {
    if (seen[row.id]) return;
    if (!row.user_id && !classEquivalent(row.class_name, account.className)) return;
    seen[row.id] = true;
    results.push(attemptToResult(row, false));
  });

  results.sort(sortByTimeDesc);
  return success({ results: stripTs(results.slice(0, 500)) });
}

async function getControlSettings(body, deps) {
  await accountFromToken(body.token, deps);
  const key = normalizeControlKey(body.key);
  const rows = await db('GET', CONTROL_SETTINGS_TABLE, {
    query: 'key=eq.' + eq(key) + '&limit=1'
  }, deps);
  const settings = settingsFromRow(rows && rows[0]);
  settings.key = key;
  return success({ settings: settings });
}

async function saveControlSettings(body, deps) {
  const caller = await accountFromToken(body.token, deps);
  requireRole(caller, ['teacher', 'admin']);

  const input = body.settings || {};
  const settings = {
    key: normalizeControlKey(input.key || body.key),
    start: normalizeSettingsDate(input.start, 'начало доступа'),
    end: normalizeSettingsDate(input.end, 'окончание доступа'),
    durationMinutes: normalizeDurationMinutes(input.durationMinutes)
  };

  if (settings.start && settings.end &&
      new Date(settings.start).getTime() >= new Date(settings.end).getTime()) {
    fail('BAD_REQUEST', 'Конец доступа должен быть позже начала.');
  }

  const row = {
    key: settings.key,
    start_at: settings.start || null,
    end_at: settings.end || null,
    duration_minutes: settings.durationMinutes,
    updated_at: new Date().toISOString(),
    updated_by: caller.id
  };

  const saved = await db('POST', CONTROL_SETTINGS_TABLE, {
    prefer: 'resolution=merge-duplicates,return=representation',
    body: row
  }, deps);

  const result = Array.isArray(saved) && saved[0] ? settingsFromRow(saved[0]) : settings;
  return success({ settings: result });
}

async function viewResults(body, deps) {
  const caller = await accountFromToken(body.token, deps);
  const role = requireRole(caller, ['teacher', 'parent', 'admin']);

  let classes = [];
  let childKeys = [];
  if (role === 'teacher') classes = splitScope(caller.scope);
  if (role === 'parent') childKeys = splitScope(caller.scope);

  if ((role === 'teacher' && !classes.length) ||
      (role === 'parent' && !childKeys.length)) {
    return success({
      students: [], results: [],
      scope: { classes: classes, childKeys: childKeys }
    });
  }

  let rows;
  try {
    rows = await db('GET', 'attempts', {
      query: 'select=' + ATTEMPT_COLUMNS + '&order=created_at.desc&limit=2000'
    }, deps);
  } catch (e) {
    rows = await db('GET', 'attempts', {
      query: 'select=' + ATTEMPT_COLUMNS_FALLBACK + '&order=created_at.desc&limit=2000'
    }, deps);
  }
  const accounts = await listAccounts(deps);

  const accountById = {};
  const accountByKey = {};
  accounts.forEach(function (acc) {
    if (!acc.id) return;
    accountById[acc.id] = acc;
    accountByKey[loginKey(acc.name, acc.className)] = acc;
  });

  const results = [];
  (rows || []).forEach(function (row) {
    const userId = String(row.user_id || '');
    const studentName = String(row.student_name || '');
    const className = String(row.class_name || '');
    const key = loginKey(studentName, className);
    const acc = accountById[userId] || accountByKey[key] || null;

    // Служебные аккаунты не ученики — в отчёты не попадают.
    if (acc && acc.role !== 'student') return;

    // Для привязанных строк берём текущий класс ученика, а не старый снимок.
    const effectiveName = acc ? acc.name : studentName;
    const effectiveClass = acc ? acc.className : className;

    let allowed = false;
    if (role === 'admin') allowed = true;
    else if (role === 'teacher') allowed = classListMatchesScope(classes, effectiveClass);
    else if (role === 'parent') {
      allowed = parentScopeMatches(childKeys, effectiveName, effectiveClass) ||
        childKeys.indexOf(key) !== -1;
    }
    if (!allowed) return;

    const r = attemptToResult(row, true);
    r.accountId = userId || (acc ? acc.id : '');
    r.studentName = effectiveName;
    r.className = effectiveClass;
    results.push(r);
  });

  results.sort(sortByTimeDesc);
  const limited = results.slice(0, 2000);

  const byStudent = {};
  limited.forEach(function (r) {
    const key = r.accountId || loginKey(r.studentName, r.className);
    if (!byStudent[key]) {
      byStudent[key] = {
        key: key,
        accountId: r.accountId,
        name: r.studentName,
        className: r.className,
        results: [],
        bestByLesson: {}
      };
    }

    const s = byStudent[key];
    s.results.push(r);

    const lessonKey = r.lesson || 'Без урока';
    const pct = r.maxScore ? Math.round(r.score / r.maxScore * 100) : 0;
    const prev = s.bestByLesson[lessonKey];
    if (!prev || pct > prev.pct || (pct === prev.pct && r._tsMs > prev._tsMs)) {
      s.bestByLesson[lessonKey] = {
        lesson: lessonKey,
        score: r.score,
        maxScore: r.maxScore,
        pct: pct,
        grade: r.grade,
        timestamp: r.timestamp,
        _tsMs: r._tsMs
      };
    }
  });

  const students = Object.keys(byStudent).map(function (key) {
    const s = byStudent[key];
    const best = Object.keys(s.bestByLesson).map(function (k) {
      const b = Object.assign({}, s.bestByLesson[k]);
      delete b._tsMs;
      return b;
    });
    const sum = best.reduce(function (acc, b) { return acc + b.pct; }, 0);

    return {
      key: s.key,
      accountId: s.accountId,
      name: s.name,
      className: s.className,
      avgPct: best.length ? Math.round(sum / best.length) : 0,
      lessonsCount: best.length,
      resultsCount: s.results.length,
      lastActive: s.results.length ? s.results[0].timestamp : '',
      lessons: best,
      results: stripTs(s.results.slice(0, 30))
    };
  });

  students.sort(function (a, b) {
    return String(a.className).localeCompare(String(b.className), 'ru') ||
      String(a.name).localeCompare(String(b.name), 'ru');
  });

  return success({
    students: students,
    results: stripTs(limited),
    scope: { classes: classes, childKeys: childKeys }
  });
}

/** Ученик прикрепляет ODF-файл; повтор той же заявки не создаёт дубль. */
async function submitPracticeFile(body, deps) {
  const account = await accountFromToken(body.token, deps);
  requireRole(account, ['student']);

  const clientId = (String(body.submissionId || body.clientId || '').trim() ||
    Date.now().toString(36) + '-' + Math.random().toString(36).slice(2, 9)).slice(0, 120);
  const fileName = String(body.fileName || '').trim();
  if (!fileName) fail('BAD_FILE', 'Файл не выбран.');
  if (!practiceExtension(fileName)) {
    fail('BAD_FILE', 'Можно прикреплять только ODF-файлы: .odt, .ods, .odp, .odf.');
  }

  const bytes = decodePracticeBase64(body.data);
  if (!bytes.length || bytes.length > MAX_PRACTICE_FILE) {
    fail('FILE_TOO_LARGE', 'Файл должен быть не пустым и не больше 2 МБ.');
  }

  const existing = await findPracticeRowByClientId(clientId, deps);
  if (existing) {
    return success({
      row: existing.client_id || existing.id,
      submission: practiceRowToSubmission(existing)
    });
  }

  const mimeType = String(body.mimeType || 'application/octet-stream').slice(0, 100);
  const safe = safePracticeName(fileName);
  const storageKey = practiceStorageKey(clientId, safe);
  await uploadPracticeFile(storageKey, bytes, mimeType, deps);

  const inserted = await insertPracticeSubmission({
    client_id: clientId,
    user_id: account.id,
    student_name: account.name,
    class_name: account.className,
    lesson: String(body.lesson || '').slice(0, 200),
    work_type: String(body.workType || 'practice').slice(0, 50),
    label: String(body.label || '').slice(0, 80),
    file_name: safe,
    mime_type: mimeType,
    file_size: bytes.length,
    storage_key: storageKey,
    score: 0,
    max_score: 0,
    grade: 0,
    comment: '',
    reviewer_id: '',
    reviewed_at: null,
    created_at: new Date().toISOString()
  }, deps);

  if (!inserted) fail('DB_ERROR', 'Не удалось сохранить информацию о файле.');
  return success({
    row: inserted.client_id || inserted.id,
    submission: practiceRowToSubmission(inserted)
  });
}

/** Список сданных файлов с той же проверкой scope, что и viewResults. */
async function viewPracticeFiles(body, deps) {
  const caller = await accountFromToken(body.token, deps);
  const role = requireRole(caller, ['student', 'teacher', 'parent', 'admin']);

  let classes = [];
  let childKeys = [];
  if (role === 'teacher') classes = splitScope(caller.scope);
  if (role === 'parent') childKeys = splitScope(caller.scope);

  if ((role === 'teacher' && !classes.length) ||
      (role === 'parent' && !childKeys.length)) {
    return success({
      submissions: [],
      scope: { classes: classes, childKeys: childKeys }
    });
  }

  const rows = await db('GET', PRACTICE_TABLE, {
    query: 'select=' + PRACTICE_COLUMNS + '&order=created_at.desc&limit=1000'
  }, deps);
  const accs = await listPracticeAccounts(deps);

  const submissions = (rows || [])
    .filter(function (row) {
      return practiceAllowed(caller, role, classes, childKeys, row, accs);
    })
    .map(practiceRowToSubmission)
    .sort(function (a, b) {
      return String(b.timestamp).localeCompare(String(a.timestamp));
    })
    .slice(0, 1000);

  return success({
    submissions: submissions,
    scope: { classes: classes, childKeys: childKeys }
  });
}

/** Скачивание файла только после проверки прав на строку. */
async function getPracticeFile(body, deps) {
  const caller = await accountFromToken(body.token, deps);
  const role = requireRole(caller, ['student', 'teacher', 'parent', 'admin']);
  const id = String(body.submissionId || '').trim();
  if (!id) fail('BAD_REQUEST', 'Не выбран файл.');

  const row = await findPracticeRowByClientId(id, deps);
  if (!row) fail('NOT_FOUND', 'Файл не найден.');

  const accs = await listPracticeAccounts(deps);
  const classes = role === 'teacher' ? splitScope(caller.scope) : [];
  const childKeys = role === 'parent' ? splitScope(caller.scope) : [];
  if (!practiceAllowed(caller, role, classes, childKeys, row, accs)) {
    fail('FORBIDDEN', 'Нет доступа к этому файлу.');
  }

  const bytes = await downloadPracticeFile(String(row.storage_key || ''), deps);
  if (bytes.length > MAX_PRACTICE_FILE) {
    fail('FILE_TOO_LARGE', 'Файл слишком большой для скачивания через API.');
  }

  return success({
    fileName: String(row.file_name || 'practice-file'),
    mimeType: String(row.mime_type || 'application/octet-stream'),
    size: bytes.length,
    data: bytesToBase64(bytes),
    submission: practiceRowToSubmission(row)
  });
}

/** Учитель или админ ставит баллы, оценку и комментарий. */
async function gradePracticeFile(body, deps) {
  const caller = await accountFromToken(body.token, deps);
  const role = requireRole(caller, ['teacher', 'admin']);
  const id = String(body.submissionId || '').trim();
  if (!id) fail('BAD_REQUEST', 'Не выбран файл.');

  const score = toNumber(body.score);
  const maxScore = toNumber(body.maxScore);
  if (maxScore <= 0) fail('BAD_REQUEST', 'Укажите максимальный балл.');
  if (score < 0 || score > maxScore) {
    fail('BAD_REQUEST', 'Балл должен быть от 0 до ' + maxScore + '.');
  }
  const grade = normalizeGrade(body.grade, score, maxScore);
  const comment = String(body.comment || '').slice(0, 500);

  const row = await findPracticeRowByClientId(id, deps);
  if (!row) fail('NOT_FOUND', 'Файл не найден.');

  const accs = await listPracticeAccounts(deps);
  const classes = role === 'teacher' ? splitScope(caller.scope) : [];
  if (!practiceAllowed(caller, role, classes, [], row, accs)) {
    fail('FORBIDDEN', 'Этот ученик вне вашей области доступа.');
  }

  const updatedRows = await db('PATCH', PRACTICE_TABLE, {
    query: 'client_id=eq.' + eq(id) + '&select=' + PRACTICE_COLUMNS,
    prefer: 'return=representation',
    body: {
      score: score,
      max_score: maxScore,
      grade: grade,
      comment: comment,
      reviewer_id: caller.id,
      reviewed_at: new Date().toISOString()
    }
  }, deps);

  const updated = Array.isArray(updatedRows) && updatedRows.length
    ? updatedRows[0]
    : Object.assign({}, row, {
      score: score, max_score: maxScore, grade: grade, comment: comment,
      reviewer_id: caller.id, reviewed_at: new Date().toISOString()
    });

  return success({
    row: updated.client_id || updated.id,
    submission: practiceRowToSubmission(updated)
  });
}

async function adminListAccounts(body, deps) {
  await requireRole(await accountFromToken(body.token, deps), ['admin']);
  const accounts = await listAccounts(deps);
  const out = accounts.filter(function (a) { return !!a.id; }).map(function (a) {
    const item = accountPublic(a);
    item.childKey = loginKey(a.name, a.className);
    item.createdAt = a.createdAt;
    return item;
  });

  const order = { admin: 0, teacher: 1, parent: 2, student: 3 };
  out.sort(function (a, b) {
    if (a.role !== b.role) return (order[a.role] || 9) - (order[b.role] || 9);
    return String(a.className).localeCompare(String(b.className), 'ru') ||
      String(a.name).localeCompare(String(b.name), 'ru');
  });

  return success({ accounts: out });
}

async function adminCreateAccount(body, deps) {
  await requireRole(await accountFromToken(body.token, deps), ['admin']);

  const name = normalizeName(body.name);
  const className = normalizeClassName(body.className);
  const password = String(body.password || '');
  const role = normalizeRoleStrict(body.role);
  const scope = sanitizeScope(body.scope);

  validateRegistration(name, className, password);

  const key = loginKey(name, className);
  if (await getAccountByLoginKey(key, deps)) {
    fail('ACCOUNT_EXISTS', 'Аккаунт с таким именем и классом уже существует.');
  }

  const salt = randomSalt();
  const now = new Date().toISOString();
  const account = await insertAccount({
    id: webCrypto.randomUUID(),
    name: name,
    class_name: className,
    track: 'standard',
    login_key: key,
    password_salt: salt,
    password_hash: await hashPassword(salt, password),
    role: role,
    scope: scope,
    created_at: now,
    updated_at: now
  }, deps);

  return success({ account: accountPublic(account) });
}

async function adminSetRole(body, deps) {
  await requireRole(await accountFromToken(body.token, deps), ['admin']);

  const accountId = String(body.accountId || '').trim();
  const role = normalizeRoleStrict(body.role);
  const scope = sanitizeScope(body.scope);

  const account = await getAccountById(accountId, deps);
  if (!account) fail('NOT_FOUND', 'Аккаунт не найден.');

  if (account.role === 'admin' && role !== 'admin' && await countAdmins(deps) <= 1) {
    fail('LAST_ADMIN', 'Нельзя снять роль администратора с последнего администратора.');
  }

  const updated = await updateAccount(account.id, {
    role: role,
    scope: scope,
    updated_at: new Date().toISOString()
  }, deps);

  return success({ account: accountPublic(updated) });
}

async function adminResetPassword(body, deps) {
  await requireRole(await accountFromToken(body.token, deps), ['admin']);

  const accountId = String(body.accountId || '').trim();
  const password = String(body.newPassword || '');
  if (password.length < 6) {
    fail('BAD_REQUEST', 'Пароль должен быть не короче 6 символов.');
  }

  const account = await getAccountById(accountId, deps);
  if (!account) fail('NOT_FOUND', 'Аккаунт не найден.');

  const salt = randomSalt();
  await updateAccount(account.id, {
    password_salt: salt,
    password_hash: await hashPassword(salt, password),
    updated_at: new Date().toISOString()
  }, deps);

  return success({ accountId: account.id });
}

async function createStudentAccount(body, deps) {
  const caller = await accountFromToken(body.token, deps);
  const callerRole = requireRole(caller, ['teacher', 'admin']);

  let items = Array.isArray(body.students) ? body.students.slice() : null;
  if (!items) items = [{ name: body.name, className: body.className }];
  if (!items.length) fail('BAD_REQUEST', 'Добавьте хотя бы одного ученика.');
  if (items.length > 50) fail('BAD_REQUEST', 'За один раз можно создать не больше 50 учеников.');

  const teacherClasses = callerRole === 'teacher' ? splitScope(caller.scope) : [];
  const created = [];
  const errors = [];
  const seenKeys = {};

  for (let i = 0; i < items.length; i++) {
    const raw = items[i] || {};
    const name = normalizeName(raw.name);
    const className = normalizeClassName(raw.className);
    try {
      if (!name || name.length < 3) {
        fail('BAD_REQUEST', 'Укажите фамилию и имя ученика (минимум 3 символа).');
      }
      if (!isValidClassName(className)) {
        fail('BAD_REQUEST', 'Некорректный класс. Используйте например «5 класс» или «5а».');
      }
      if (callerRole === 'teacher' && !classListMatchesScope(teacherClasses, className)) {
        fail('FORBIDDEN', 'Класс ' + className + ' вне вашей области доступа.');
      }

      const key = loginKey(name, className);
      if (seenKeys[key]) fail('ACCOUNT_EXISTS', 'Этот ученик повторяется в списке.');
      if (await getAccountByLoginKey(key, deps)) {
        fail('ACCOUNT_EXISTS', 'Аккаунт с таким именем и классом уже существует.');
      }

      const password = generatePassword();
      const now = new Date().toISOString();
      const salt = randomSalt();
      const account = await insertAccount({
        id: webCrypto.randomUUID(),
        name: name,
        class_name: className,
        track: 'standard',
        login_key: key,
        password_salt: salt,
        password_hash: await hashPassword(salt, password),
        role: 'student',
        scope: '',
        created_at: now,
        updated_at: now
      }, deps);
      seenKeys[key] = true;

      created.push({
        account: accountPublic(account),
        credentials: { name: name, className: className, password: password }
      });
    } catch (err) {
      errors.push({
        name: name,
        className: className,
        error: err.code || 'ERROR',
        message: err.message || String(err)
      });
    }
  }

  return success({ created: created, errors: errors });
}

async function adminUpdateAccount(body, deps) {
  await requireRole(await accountFromToken(body.token, deps), ['admin']);

  const accountId = String(body.accountId || '').trim();
  if (!accountId) fail('BAD_REQUEST', 'Не выбран аккаунт.');

  const account = await getAccountById(accountId, deps);
  if (!account) fail('NOT_FOUND', 'Аккаунт не найден.');
  if (account.role !== 'student') {
    fail('FORBIDDEN', 'Этот метод предназначен для изменения данных ученика.');
  }

  const nextName = body.name !== undefined ? normalizeName(body.name) : account.name;
  const nextClass = body.className !== undefined ? normalizeClassName(body.className) : account.className;
  const newPassword = body.newPassword !== undefined ? String(body.newPassword || '') : '';
  const generatePwd = !!body.generatePassword;

  if (!nextName || nextName.length < 3) fail('BAD_REQUEST', 'Укажите фамилию и имя (минимум 3 символа).');
  if (!isValidClassName(nextClass)) {
    fail('BAD_REQUEST', 'Некорректный класс. Используйте например «5 класс» или «5а».');
  }
  if (newPassword && newPassword.length < 6) {
    fail('BAD_REQUEST', 'Пароль должен быть не короче 6 символов.');
  }

  const oldKey = loginKey(account.name, account.className);
  const newKey = loginKey(nextName, nextClass);
  if (oldKey !== newKey) {
    const existing = await getAccountByLoginKey(newKey, deps);
    if (existing && existing.id !== account.id) {
      fail('ACCOUNT_EXISTS', 'Аккаунт с таким именем и классом уже существует.');
    }
  }

  const patch = {
    name: nextName,
    class_name: nextClass,
    login_key: newKey,
    updated_at: new Date().toISOString()
  };
  let credentials = null;
  if (generatePwd || newPassword) {
    const pwd = generatePwd ? generatePassword() : newPassword;
    const salt = randomSalt();
    patch.password_salt = salt;
    patch.password_hash = await hashPassword(salt, pwd);
    credentials = { name: nextName, className: nextClass, password: pwd };
  }

  const updated = await updateAccount(account.id, patch, deps);
  if (oldKey !== newKey) {
    await updateParentScopesForClassChange(oldKey, newKey, deps);
  }

  const res = { account: accountPublic(updated) };
  if (credentials) res.credentials = credentials;
  return success(res);
}

async function adminDeleteAccount(body, deps) {
  await requireRole(await accountFromToken(body.token, deps), ['admin']);

  const accountId = String(body.accountId || '').trim();
  if (!accountId) fail('BAD_REQUEST', 'Не выбран аккаунт.');

  const account = await getAccountById(accountId, deps);
  if (!account) fail('NOT_FOUND', 'Аккаунт не найден.');
  if (account.role === 'admin' && await countAdmins(deps) <= 1) {
    fail('LAST_ADMIN', 'Нельзя удалить последнего администратора.');
  }

  let parentLinks = 0;
  let results = 0;
  if (account.role === 'student') {
    parentLinks = await removeChildKeyFromParentScopes(account, deps);
  }
  results = await deleteAttemptsForAccount(account, deps);
  const practiceFiles = await deletePracticeFilesForAccount(account, deps);
  await deleteAccount(account.id, deps);

  return success({
    account: accountPublic(account),
    deleted: {
      results: results,
      parentLinks: parentLinks,
      practiceFiles: practiceFiles
    }
  });
}

/** Удаляет сданные файлы и их строки вместе с аккаунтом. */
async function deletePracticeFilesForAccount(account, deps) {
  let rows = [];
  try {
    rows = await db('GET', PRACTICE_TABLE, {
      query: 'select=' + PRACTICE_COLUMNS + '&limit=1000'
    }, deps);
  } catch (_) {
    return 0; // схема ещё не применялась — удалять нечего
  }
  const key = loginKey(account.name, account.className);
  const toDelete = (rows || []).filter(function (row) {
    const userId = String(row.user_id || '');
    return userId
      ? userId === account.id
      : loginKey(row.student_name, row.class_name) === key;
  });

  for (const row of toDelete) {
    await deletePracticeFile(String(row.storage_key || ''), deps);
  }

  if (toDelete.length) {
    const ids = toDelete.map(function (row) { return eq(row.id); }).join(',');
    await db('DELETE', PRACTICE_TABLE, { query: 'id=in.(' + ids + ')' }, deps);
  }
  return toDelete.length;
}

async function setStudentClass(body, deps) {
  const caller = await accountFromToken(body.token, deps);
  requireRole(caller, ['teacher', 'admin']);

  const accountId = String(body.accountId || '').trim();
  const className = normalizeClassName(body.className);

  if (!accountId) fail('BAD_REQUEST', 'Не выбран ученик.');
  if (!isValidClassName(className)) {
    fail('BAD_REQUEST', 'Некорректный класс. Используйте например «5 класс» или «5а».');
  }

  const account = await getAccountById(accountId, deps);
  if (!account) fail('NOT_FOUND', 'Аккаунт не найден.');
  if (account.role !== 'student') {
    fail('FORBIDDEN', 'Подкласс можно менять только у учеников.');
  }

  if (caller.role === 'teacher') {
    const classes = splitScope(caller.scope);
    if (!classListMatchesScope(classes, account.className) ||
        !classListMatchesScope(classes, className)) {
      fail('FORBIDDEN', 'Этот ученик или класс вне вашей области доступа.');
    }
  }

  const oldKey = loginKey(account.name, account.className);
  const newKey = loginKey(account.name, className);
  if (oldKey !== newKey) {
    const other = await getAccountByLoginKey(newKey, deps);
    if (other && other.id !== account.id) {
      fail('ACCOUNT_EXISTS', 'Аккаунт с таким именем и классом уже существует.');
    }
  }

  const updated = await updateAccount(account.id, {
    class_name: className,
    login_key: newKey,
    updated_at: new Date().toISOString()
  }, deps);

  if (oldKey !== newKey) {
    await updateParentScopesForClassChange(oldKey, newKey, deps);
  }

  return success({ account: accountPublic(updated) });
}

async function updateParentScopesForClassChange(oldKey, newKey, deps) {
  const accounts = await listAccounts(deps);
  for (const acc of accounts) {
    if (acc.role !== 'parent' || !acc.scope) continue;
    const keys = splitScope(acc.scope);
    if (keys.indexOf(oldKey) === -1) continue;
    const scope = keys.map(function (key) { return key === oldKey ? newKey : key; }).join(';');
    await updateAccount(acc.id, {
      scope: scope,
      updated_at: new Date().toISOString()
    }, deps);
  }
}

async function removeChildKeyFromParentScopes(account, deps) {
  const accounts = await listAccounts(deps);
  let changed = 0;

  for (const acc of accounts) {
    if (acc.role !== 'parent' || !acc.scope) continue;
    const keys = splitScope(acc.scope);
    const kept = keys.filter(function (key) {
      return !parentScopeMatches([key], account.name, account.className);
    });
    if (kept.length === keys.length) continue;

    await updateAccount(acc.id, {
      scope: kept.join(';'),
      updated_at: new Date().toISOString()
    }, deps);
    changed++;
  }
  return changed;
}

async function legacySave(body, deps) {
  const row = await insertAttempt({
    client_id: String(body.clientId || body._id || '').trim() || null,
    user_id: null,
    student_name: normalizeName(body.studentName),
    class_name: normalizeClassName(body.className),
    lesson: String(body.lesson || ''),
    variant: String(body.variant || ''),
    score: toNumber(body.score),
    max_score: toNumber(body.maxScore),
    grade: normalizeGrade(body.grade, toNumber(body.score), toNumber(body.maxScore)),
    work_type: String(body.workType || 'test'),
    created_at: new Date().toISOString(),
    legacy_row: null
  }, deps);

  return { result: 'success', ok: true, row: row ? (row.legacy_row || row.id) : 0 };
}

const ACTIONS = {
  register: register,
  login: login,
  saveResult: saveResult,
  myResults: myResults,
  getControlSettings: getControlSettings,
  saveControlSettings: saveControlSettings,
  viewResults: viewResults,
  adminListAccounts: adminListAccounts,
  adminCreateAccount: adminCreateAccount,
  adminSetRole: adminSetRole,
  adminResetPassword: adminResetPassword,
  setStudentClass: setStudentClass,
  createStudentAccount: createStudentAccount,
  adminUpdateAccount: adminUpdateAccount,
  adminDeleteAccount: adminDeleteAccount,
  submitPracticeFile: submitPracticeFile,
  viewPracticeFiles: viewPracticeFiles,
  getPracticeFile: getPracticeFile,
  gradePracticeFile: gradePracticeFile
};

async function parseBody(request) {
  const text = await request.text();
  if (!text || !text.trim()) fail('BAD_REQUEST', 'Пустой или некорректный запрос.');
  try {
    return JSON.parse(text);
  } catch (_) {
    const params = new URLSearchParams(text);
    const body = {};
    params.forEach(function (value, key) { body[key] = value; });
    if (Object.keys(body).length) return body;
    fail('BAD_REQUEST', 'Пустой или некорректный запрос.');
  }
}

/* ---------------- ТОЧКА ВХОДА ---------------- */

export async function handleRequest(request, deps) {
  const options = deps || {};
  try {
    if (request.method === 'OPTIONS') {
      return new Response(null, { status: 204, headers: corsHeaders() });
    }
    if (request.method !== 'POST') {
      fail('BAD_REQUEST', 'Используйте POST.');
    }

    const body = await parseBody(request);
    const action = String(body.action || '').trim();

    if (!action) return jsonResponse(await legacySave(body, options));

    const handler = ACTIONS[action];
    if (!handler) {
      fail('UNKNOWN_ACTION', 'Неизвестное действие: ' + action);
    }
    return jsonResponse(await handler(body, options));
  } catch (err) {
    return jsonResponse(errorBody(err), 200);
  }
}

if (typeof Deno !== 'undefined' && Deno.serve) {
  Deno.serve(function (request) { return handleRequest(request); });
}
