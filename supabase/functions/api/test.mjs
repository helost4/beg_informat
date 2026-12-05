/* Тест Edge Function без Supabase: мок REST + проверка контракта Apps Script.
   Запуск: node supabase/functions/api/test.mjs                         */
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const here = path.dirname(fileURLToPath(import.meta.url));
const source = fs.readFileSync(path.join(here, 'index.js'), 'utf8');
const { handleRequest } = await import(
  'data:text/javascript;base64,' + Buffer.from(source).toString('base64')
);

let passed = 0;
const failures = [];
function check(name, cond, detail) {
  if (cond) { passed++; return; }
  failures.push(name + (detail ? ': ' + detail : ''));
}
function eq(name, actual, expected) {
  check(name, JSON.stringify(actual) === JSON.stringify(expected),
    'получено ' + JSON.stringify(actual) + ', ожидалось ' + JSON.stringify(expected));
}

/* ---------------- МОК SUPABASE REST ---------------- */

function createDb() {
  return {
    users: [], attempts: [], practice: [], controlSettings: [], storage: {},
    nextAttemptId: 1, nextUserId: 1, nextPracticeId: 1
  };
}

function json(data, status = 200) {
  return new Response(JSON.stringify(data), {
    status,
    headers: { 'content-type': 'application/json' }
  });
}

function makeFetch(db) {
  return async function fetchImpl(url, options) {
    const u = new URL(String(url));
    const parts = u.pathname.split('/');
    const table = parts[parts.length - 1];
    const method = options.method || 'GET';
    const q = u.searchParams;
    const prefer = String((options.headers && options.headers.Prefer) || '');

    const storagePrefix = '/storage/v1/object/practice-files/';
    if (u.pathname.startsWith(storagePrefix)) {
      const key = decodeURIComponent(u.pathname.slice(storagePrefix.length));
      if (method === 'POST' || method === 'PUT') {
        const raw = options.body;
        const buf = raw instanceof Uint8Array
          ? Buffer.from(raw)
          : Buffer.from(String(raw || ''), 'base64');
        db.storage[key] = buf.toString('base64');
        return json({ Key: key });
      }
      if (method === 'GET') {
        if (db.storage[key] === undefined) return json({ message: 'not found' }, 404);
        return new Response(Uint8Array.from(Buffer.from(db.storage[key], 'base64')),
          { status: 200 });
      }
      if (method === 'DELETE') {
        delete db.storage[key];
        return json({});
      }
    }

    if (table === 'users') {
      if (method === 'GET') {
        let rows = db.users.slice();
        if (q.has('id')) rows = rows.filter(r => r.id === q.get('id').replace(/^eq\./, ''));
        if (q.has('login_key')) rows = rows.filter(r => r.login_key === q.get('login_key').replace(/^eq\./, ''));
        if (q.has('role')) rows = rows.filter(r => r.role === q.get('role').replace(/^eq\./, ''));
        if (q.has('limit')) rows = rows.slice(0, Number(q.get('limit')));
        return json(rows);
      }
      if (method === 'POST') {
        const body = JSON.parse(options.body);
        if (db.users.some(r => r.login_key === body.login_key)) {
          return json({ message: 'duplicate key value violates unique constraint', code: '23505' }, 409);
        }
        const row = Object.assign({}, body);
        db.users.push(row);
        return json(prefer.includes('representation') ? [row] : []);
      }
      if (method === 'PATCH') {
        const id = q.get('id').replace(/^eq\./, '');
        const body = JSON.parse(options.body);
        const row = db.users.find(r => r.id === id);
        if (!row) return json([]);
        Object.assign(row, body);
        return json(prefer.includes('representation') ? [row] : []);
      }
      if (method === 'DELETE') {
        const raw = String(q.get('id') || '');
        const ids = raw.startsWith('in.(')
          ? raw.slice(4, -1).split(',').map(v => decodeURIComponent(v))
          : [raw.replace(/^eq\./, '')];
        const removed = db.users.filter(r => ids.includes(String(r.id)));
        db.users = db.users.filter(r => !ids.includes(String(r.id)));
        return json(prefer.includes('representation') ? removed : []);
      }
    }

    if (table === 'attempts') {
      if (method === 'GET') {
        let rows = db.attempts.slice();
        const filters = ['user_id', 'client_id', 'student_name', 'class_name'];
        filters.forEach(key => {
          if (!q.has(key)) return;
          const raw = q.get(key);
          if (raw === 'is.null') rows = rows.filter(r => r[key] == null);
          else {
            const value = raw.replace(/^eq\./, '');
            rows = rows.filter(r => String(r[key] ?? '') === value);
          }
        });
        const order = q.get('order') || '';
        if (order.includes('created_at.desc')) {
          rows.sort((a, b) => String(b.created_at).localeCompare(String(a.created_at)));
        }
        if (q.has('limit')) rows = rows.slice(0, Number(q.get('limit')));
        return json(rows);
      }
      if (method === 'POST') {
        const body = JSON.parse(options.body);
        if (body.client_id && db.attempts.some(r => r.client_id === body.client_id)) {
          // Supabase с resolution=ignore-duplicates возвращает пустой массив.
          return json([]);
        }
        const row = Object.assign({ id: db.nextAttemptId++ }, body);
        db.attempts.push(row);
        return json(prefer.includes('representation') ? [row] : []);
      }
      if (method === 'DELETE') {
        const raw = String(q.get('id') || '');
        const ids = raw.startsWith('in.(')
          ? raw.slice(4, -1).split(',').map(v => decodeURIComponent(v))
          : [raw.replace(/^eq\./, '')];
        const removed = db.attempts.filter(r => ids.includes(String(r.id)));
        db.attempts = db.attempts.filter(r => !ids.includes(String(r.id)));
        return json(prefer.includes('representation') ? removed : []);
      }
    }

    if (table === 'control_settings') {
      if (method === 'GET') {
        let rows = db.controlSettings.slice();
        if (q.has('key')) {
          const value = q.get('key').replace(/^eq\./, '');
          rows = rows.filter(r => String(r.key) === value);
        }
        if (q.has('limit')) rows = rows.slice(0, Number(q.get('limit')));
        return json(rows);
      }
      if (method === 'POST') {
        const body = JSON.parse(options.body);
        let row = db.controlSettings.find(r => String(r.key) === String(body.key));
        if (row) Object.assign(row, body);
        else { row = Object.assign({}, body); db.controlSettings.push(row); }
        return json(prefer.includes('representation') ? [row] : []);
      }
    }

    if (table === 'practice_submissions') {
      if (method === 'GET') {
        let rows = db.practice.slice();
        ['client_id', 'user_id'].forEach(key => {
          if (!q.has(key)) return;
          const value = q.get(key).replace(/^eq\./, '');
          rows = rows.filter(r => String(r[key] ?? '') === value);
        });
        if (q.get('order') && q.get('order').includes('created_at.desc')) {
          rows.sort((a, b) => String(b.created_at).localeCompare(String(a.created_at)));
        }
        if (q.has('limit')) rows = rows.slice(0, Number(q.get('limit')));
        return json(rows);
      }
      if (method === 'POST') {
        const body = JSON.parse(options.body);
        if (body.client_id && db.practice.some(r => r.client_id === body.client_id)) {
          return json([]);
        }
        const row = Object.assign({ id: db.nextPracticeId++ }, body);
        db.practice.push(row);
        return json(prefer.includes('representation') ? [row] : []);
      }
      if (method === 'PATCH') {
        const value = String(q.get('client_id') || '').replace(/^eq\./, '');
        const body = JSON.parse(options.body);
        const rows = db.practice.filter(r => String(r.client_id) === value);
        rows.forEach(r => Object.assign(r, body));
        return json(prefer.includes('representation') ? rows : []);
      }
      if (method === 'DELETE') {
        const raw = String(q.get('id') || '');
        const ids = raw.startsWith('in.(')
          ? raw.slice(4, -1).split(',').map(v => decodeURIComponent(v))
          : [raw.replace(/^eq\./, '')];
        const removed = db.practice.filter(r => ids.includes(String(r.id)));
        db.practice = db.practice.filter(r => !ids.includes(String(r.id)));
        return json(prefer.includes('representation') ? removed : []);
      }
    }

    return json({ message: 'unexpected request ' + method + ' ' + url }, 404);
  };
}

const TEST_SECRET = 'test-token-secret-123';
const deps = db => ({
  env: {
    SUPABASE_URL: 'https://example.supabase.co',
    SUPABASE_SERVICE_ROLE_KEY: 'service-role-key',
    ACCOUNT_TOKEN_SECRET: TEST_SECRET
  },
  fetchImpl: makeFetch(db)
});

function post(body, db) {
  return handleRequest(new Request('https://example.supabase.co/functions/v1/api', {
    method: 'POST',
    headers: { 'content-type': 'text/plain;charset=utf-8' },
    body: JSON.stringify(body)
  }), deps(db)).then(r => r.json());
}

/* ---------------- КРИПТО КАК В APPS SCRIPT ---------------- */

function b64url(bytes) {
  return Buffer.from(bytes).toString('base64').replace(/\+/g, '-').replace(/\//g, '_');
}
async function sha256Hex(text) {
  const d = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(text));
  return Array.from(new Uint8Array(d)).map(b => b.toString(16).padStart(2, '0')).join('');
}
async function hmacB64(message, secret) {
  const key = await crypto.subtle.importKey('raw', new TextEncoder().encode(secret),
    { name: 'HMAC', hash: 'SHA-256' }, false, ['sign']);
  return b64url(await crypto.subtle.sign('HMAC', key, new TextEncoder().encode(message)));
}
async function legacyToken(accountId, exp) {
  const payload = b64url(Buffer.from(JSON.stringify({ sub: accountId, exp })));
  return payload + '.' + await hmacB64(payload, TEST_SECRET);
}
function legacyAccount(db, overrides) {
  const acc = Object.assign({
    id: 'u-' + db.nextUserId++,
    name: 'Иванов Иван',
    class_name: '6 класс',
    track: 'standard',
    login_key: 'иванов иван|6 класс',
    password_salt: 'oldsalt',
    password_hash: '', // заполняется await below
    role: 'student',
    scope: '',
    created_at: '2026-01-01T00:00:00.000Z',
    updated_at: '2026-01-01T00:00:00.000Z'
  }, overrides || {});
  db.users.push(acc);
  return acc;
}
async function legacyPassword(acc, password) {
  acc.password_hash = await sha256Hex(acc.password_salt + password);
}

/* ---------------- ТЕСТЫ ---------------- */

const run = async () => {
  // 1. Публичная регистрация отключена.
  {
    const db = createDb();
    const res = await post({ action: 'register', name: 'Петров Пётр', className: '5 класс',
      password: 'secret123', track: 'ege', role: 'admin' }, db);
    eq('register отключён', res.error, 'REGISTRATION_DISABLED');
    check('register не возвращает токен', !res.token, JSON.stringify(res));
  }

  // 2. Вход по старому хешу и старому токену.
  {
    const db = createDb();
    const acc = legacyAccount(db);
    await legacyPassword(acc, 'qwerty1');
    const res = await post({ action: 'login', name: acc.name, className: acc.class_name,
      password: 'qwerty1' }, db);
    check('login по legacy-хешу', res.ok === true, JSON.stringify(res));
    eq('login account id', res.account.id, acc.id);

    const oldToken = await legacyToken(acc.id, Date.now() + 864e5);
    const withOldToken = await post({ action: 'myResults', token: oldToken }, db);
    check('старый токен принят', withOldToken.ok === true, JSON.stringify(withOldToken));
  }

  // 3. Вход по роли (метка в поле className).
  {
    const db = createDb();
    const teacher = legacyAccount(db, { name: 'Сидорова Анна', class_name: '11 класс', role: 'teacher', scope: '6 класс;5 класс' });
    await legacyPassword(teacher, 'teacher1');
    const res = await post({ action: 'login', name: teacher.name, className: 'Учитель', password: 'teacher1' }, db);
    check('login по роли Учитель', res.ok === true && res.account.role === 'teacher', JSON.stringify(res));

    const bad = await post({ action: 'login', name: 'Нет Такого', className: 'Администратор', password: 'x' }, db);
    eq('нет аккаунта по роли', bad.error, 'NO_ACCOUNT');
  }

  // 4. saveResult идемпотентен по clientId.
  {
    const db = createDb();
    const acc = legacyAccount(db);
    await legacyPassword(acc, 'qwerty1');
    const login = await post({ action: 'login', name: acc.name, className: acc.class_name, password: 'qwerty1' }, db);
    const token = login.token;
    const details = [{ n: 1, weight: 1, earned: 1, correct: true }];
    const result = { lesson: 'Тренажер Сети', variant: 'Trainer L1', score: 4, maxScore: 5,
      grade: 4, workType: 'trainer-level', clientId: 'offline-abc', details };

    const r1 = await post({ action: 'saveResult', token, result }, db);
    const r2 = await post({ action: 'saveResult', token, result }, db);
    check('saveResult ok', r1.ok && r2.ok, JSON.stringify([r1, r2]));
    eq('saveResult row', r1.row, 1);
    eq('нет дубля по clientId', db.attempts.length, 1);
    eq('row совпадает при повторе', r2.row, r1.row);
    eq('workType сохранён', db.attempts[0].work_type, 'trainer-level');
    eq('user_id сохранён', db.attempts[0].user_id, acc.id);
    eq('details сохранён', db.attempts[0].details, JSON.stringify(details));
  }

  // 5. myResults: свои + legacy по имя|класс, сортировка и лимит полей.
  {
    const db = createDb();
    const acc = legacyAccount(db);
    await legacyPassword(acc, 'qwerty1');
    db.attempts.push(
      { id: 1, user_id: acc.id, student_name: acc.name, class_name: acc.class_name,
        lesson: 'A', variant: '1', score: 1, max_score: 2, grade: 3, work_type: 'test',
        created_at: '2026-01-01T00:00:00.000Z' },
      { id: 2, user_id: null, student_name: acc.name, class_name: acc.class_name,
        lesson: 'B', variant: '2', score: 2, max_score: 2, grade: 5, work_type: 'test',
        created_at: '2026-02-01T00:00:00.000Z' },
      { id: 3, user_id: 'other', student_name: 'Другой', class_name: '6 класс',
        lesson: 'C', variant: '3', score: 0, max_score: 2, grade: 2, work_type: 'test',
        created_at: '2026-03-01T00:00:00.000Z' }
    );
    const res = await post({ action: 'myResults', token: await legacyToken(acc.id, Date.now() + 864e5) }, db);
    check('myResults ok', res.ok === true, JSON.stringify(res));
    eq('myResults count', res.results.length, 2);
    eq('myResults sort desc', res.results.map(r => r.lesson), ['B', 'A']);
    eq('myResults поля', Object.keys(res.results[0]).sort(),
      ['grade', 'lesson', 'maxScore', 'score', 'timestamp', 'variant', 'workType']);
  }

  // 6. viewResults: teacher/parent/admin и исключение служебных аккаунтов.
  {
    const db = createDb();
    const admin = legacyAccount(db, { id: 'admin', name: 'Админ', class_name: 'Администратор', role: 'admin' });
    const teacher = legacyAccount(db, { id: 'teacher', name: 'Учитель', class_name: 'Учитель', role: 'teacher', scope: '6 класс' });
    const parent = legacyAccount(db, { id: 'parent', name: 'Родитель', class_name: 'Родитель', role: 'parent', scope: 'иванов иван|6 класс' });
    const student = legacyAccount(db, { id: 'student', name: 'Иванов Иван', class_name: '6 класс', role: 'student' });
    const other = legacyAccount(db, { id: 'other', name: 'Петров Пётр', class_name: '5 класс', role: 'student' });
    [admin, teacher, parent, student, other].forEach(a => { a.password_hash = 'x'; });
    const mkRow = (id, user, lesson, cls) => ({ id, user_id: user.id, student_name: user.name,
      class_name: cls, lesson, variant: 'A', score: 4, max_score: 5, grade: 4,
      work_type: 'test', created_at: '2026-0' + id + '-01T00:00:00.000Z' });
    const row1 = mkRow(1, student, 'Урок6', '6 класс');
    row1.details = JSON.stringify([{ n: 1, weight: 2, earned: 2, correct: true }]);
    db.attempts.push(row1, mkRow(2, other, 'Урок5', '5 класс'),
      mkRow(3, admin, 'Служебный', 'Администратор'));

    const asTeacher = await post({ action: 'viewResults', token: await legacyToken('teacher', Date.now() + 864e5) }, db);
    eq('teacher видит только свой класс', asTeacher.results.map(r => r.lesson), ['Урок6']);
    eq('teacher scope', asTeacher.scope.classes, ['6 класс']);

    const asParent = await post({ action: 'viewResults', token: await legacyToken('parent', Date.now() + 864e5) }, db);
    eq('parent видит только ребёнка', asParent.results.map(r => r.lesson), ['Урок6']);
    eq('parent scope', asParent.scope.childKeys, ['иванов иван|6 класс']);

    const asAdmin = await post({ action: 'viewResults', token: await legacyToken('admin', Date.now() + 864e5) }, db);
    eq('admin видит все ученические строки', asAdmin.results.map(r => r.lesson).sort(), ['Урок5', 'Урок6']);
    eq('details в viewResults', asAdmin.results.find(r => r.lesson === 'Урок6').details, row1.details);
    eq('студенты aggregated', asAdmin.students.length, 2);
    check('нет _tsMs в ответе', !JSON.stringify(asAdmin).includes('_tsMs'));
  }

  // 7. Админ-действия.
  {
    const db = createDb();
    const admin = legacyAccount(db, { id: 'admin', name: 'Админ', class_name: 'Администратор', role: 'admin' });
    admin.password_hash = 'x';
    const token = await legacyToken('admin', Date.now() + 864e5);

    const created = await post({ action: 'adminCreateAccount', token, name: 'Новый Учитель',
      className: 'Учитель', password: 'pass123', role: 'teacher', scope: '6 класс' }, db);
    check('adminCreateAccount ok', created.ok === true, JSON.stringify(created));
    eq('созданная роль', created.account.role, 'teacher');
    eq('создан scope', created.account.scope, '6 класс');

    const set = await post({ action: 'adminSetRole', token, accountId: created.account.id,
      role: 'parent', scope: 'Иванов Иван|6 класс' }, db);
    eq('adminSetRole роль', set.account.role, 'parent');

    const reset = await post({ action: 'adminResetPassword', token,
      accountId: created.account.id, newPassword: 'newpass1' }, db);
    eq('adminResetPassword ok', reset.ok, true);
    const acc = db.users.find(u => u.id === created.account.id);
    eq('пароль перехеширован', acc.password_hash, await sha256Hex(acc.password_salt + 'newpass1'));

    const last = await post({ action: 'adminSetRole', token, accountId: 'admin', role: 'student', scope: '' }, db);
    eq('защита последнего админа', last.error, 'LAST_ADMIN');

    const forbidden = await post({ action: 'adminListAccounts', token: await legacyToken('student', Date.now() + 864e5) }, db);
    eq('не админ не проходит', forbidden.error, 'AUTH_REQUIRED');
  }

  // 8. Legacy POST без action и ошибки.
  {
    const db = createDb();
    const legacy = await post({ studentName: 'Иванов Иван', className: '6 класс',
      lesson: 'Старый', score: 3, maxScore: 4 }, db);
    eq('legacy POST result', legacy.result, 'success');
    eq('legacy POST row', legacy.row, 1);
    eq('legacy client_id', db.attempts[0].client_id, null);

    const unknown = await post({ action: 'noSuchAction' }, db);
    eq('unknown action', unknown.error, 'UNKNOWN_ACTION');
    const badToken = await post({ action: 'myResults', token: 'broken' }, db);
    eq('bad token', badToken.error, 'AUTH_REQUIRED');
    const expired = await post({ action: 'myResults', token: await legacyToken('u', Date.now() - 1000) }, db);
    eq('expired token', expired.error, 'TOKEN_EXPIRED');
  }

  // 9. Подклассы: смена класса, охват базовым классом и обновление scope родителя.
  {
    const db = createDb();
    const admin = legacyAccount(db, { id: 'admin', name: 'Админ', class_name: 'Администратор', role: 'admin' });
    const teacher = legacyAccount(db, { id: 'teacher', name: 'Учитель', class_name: 'Учитель',
      role: 'teacher', scope: '5 класс' });
    const parent = legacyAccount(db, { id: 'parent', name: 'Родитель', class_name: 'Родитель',
      role: 'parent', scope: 'иванов иван|5 класс' });
    const student = legacyAccount(db, { id: 'student', name: 'Иванов Иван', class_name: '5 класс', role: 'student' });
    [admin, teacher, parent, student].forEach(a => { a.password_hash = 'x'; });

    const adminToken = await legacyToken('admin', Date.now() + 864e5);
    const teacherToken = await legacyToken('teacher', Date.now() + 864e5);
    const studentToken = await legacyToken('student', Date.now() + 864e5);

    db.attempts.push({ id: 1, user_id: null, student_name: 'Иванов Иван', class_name: '5 класс',
      lesson: 'Старый урок', variant: 'A', score: 4, max_score: 5, grade: 4,
      work_type: 'test', created_at: '2026-01-01T00:00:00.000Z' });

    const bad = await post({ action: 'setStudentClass', token: adminToken,
      accountId: 'student', className: 'пять а' }, db);
    eq('некорректный подкласс отклонён', bad.error, 'BAD_REQUEST');

    const byStudent = await post({ action: 'setStudentClass', token: studentToken,
      accountId: 'student', className: '5а' }, db);
    eq('ученик не может менять подкласс', byStudent.error, 'FORBIDDEN');

    const outside = await post({ action: 'setStudentClass', token: teacherToken,
      accountId: 'student', className: '6а' }, db);
    eq('учитель не может выйти за scope', outside.error, 'FORBIDDEN');

    const changed = await post({ action: 'setStudentClass', token: adminToken,
      accountId: 'student', className: '5-а' }, db);
    eq('админ перевёл в 5а', changed.account.className, '5а');
    eq('login_key обновлён', db.users.find(u => u.id === 'student').login_key, 'иванов иван|5а');
    eq('scope родителя обновлён', db.users.find(u => u.id === 'parent').scope, 'иванов иван|5а');

    const own = await post({ action: 'myResults', token: studentToken }, db);
    eq('старая история видна после смены', own.results.map(r => r.lesson), ['Старый урок']);

    const parentView = await post({ action: 'viewResults',
      token: await legacyToken('parent', Date.now() + 864e5) }, db);
    eq('родитель видит старую работу', parentView.results.map(r => r.lesson), ['Старый урок']);

    const teacherView = await post({ action: 'viewResults', token: teacherToken }, db);
    eq('учитель видит 5а через базовый класс', teacherView.students.length, 1);

    const teacherChanged = await post({ action: 'setStudentClass', token: teacherToken,
      accountId: 'student', className: '5б' }, db);
    eq('учитель сменил букву', teacherChanged.account.className, '5б');

    legacyAccount(db, { id: 'other5v', name: 'Иванов Иван', class_name: '5в', role: 'student', login_key: 'иванов иван|5в' });
    const conflict = await post({ action: 'setStudentClass', token: adminToken,
      accountId: 'student', className: '5в' }, db);
    eq('конфликт подкласса', conflict.error, 'ACCOUNT_EXISTS');
  }

  // 9. Учитель/админ создаёт аккаунты учеников, пароль генерируется.
  {
    const db = createDb();
    const admin = legacyAccount(db, { id: 'admin', name: 'Админ', class_name: 'Администрация', role: 'admin' });
    const teacher = legacyAccount(db, { id: 'teacher', name: 'Учитель', class_name: 'Учителя', role: 'teacher', scope: '5 класс;6 класс' });
    const student = legacyAccount(db, { id: 'student', name: 'Ученик', class_name: '5 класс', role: 'student' });
    [admin, teacher, student].forEach(a => { a.password_hash = 'x'; });
    const adminToken = await legacyToken('admin', Date.now() + 864e5);
    const teacherToken = await legacyToken('teacher', Date.now() + 864e5);
    const studentToken = await legacyToken('student', Date.now() + 864e5);

    const created = await post({ action: 'createStudentAccount', token: adminToken,
      name: 'Новый Ученик', className: '7а' }, db);
    check('createStudentAccount ok', created.ok === true, JSON.stringify(created));
    eq('создан 1 аккаунт', created.created.length, 1);
    eq('ошибок нет', created.errors.length, 0);
    eq('роль student', created.created[0].account.role, 'student');
    eq('класс нормализован', created.created[0].account.className, '7а');
    check('пароль выдан', typeof created.created[0].credentials.password === 'string' && created.created[0].credentials.password.length >= 8,
      JSON.stringify(created.created[0].credentials));

    const loginCreated = await post({ action: 'login', name: 'Новый Ученик', className: '7а',
      password: created.created[0].credentials.password }, db);
    check('вход по сгенерированному паролю', loginCreated.ok === true, JSON.stringify(loginCreated));

    const byTeacher = await post({ action: 'createStudentAccount', token: teacherToken,
      name: 'Ученик Пятый', className: '5б' }, db);
    check('учитель создал в своём scope', byTeacher.ok === true && byTeacher.created.length === 1, JSON.stringify(byTeacher));

    const outside = await post({ action: 'createStudentAccount', token: teacherToken,
      name: 'Чужой Ученик', className: '7б' }, db);
    eq('учитель вне scope: ошибок', outside.errors.length, 1);
    eq('учитель вне scope: код', outside.errors[0].error, 'FORBIDDEN');

    const dup = await post({ action: 'createStudentAccount', token: adminToken,
      name: 'Новый Ученик', className: '7а' }, db);
    eq('дубликат: ошибка', dup.errors[0] && dup.errors[0].error, 'ACCOUNT_EXISTS');

    const byStudent = await post({ action: 'createStudentAccount', token: studentToken,
      name: 'Кто-то', className: '5а' }, db);
    eq('ученик не может создавать', byStudent.error, 'FORBIDDEN');
  }

  // 10. Админ изменяет данные ученика: ФИО/класс/пароль, loginKey и scope родителей.
  {
    const db = createDb();
    const admin = legacyAccount(db, { id: 'admin', name: 'Админ', class_name: 'Администрация', role: 'admin' });
    const teacher = legacyAccount(db, { id: 'teacher', name: 'Учитель', class_name: 'Учителя', role: 'teacher', scope: '5 класс' });
    const parent = legacyAccount(db, { id: 'parent', name: 'Родитель', class_name: 'Родитель',
      role: 'parent', scope: 'иванов иван|5а' });
    const student = legacyAccount(db, { id: 'student', name: 'Иванов Иван', class_name: '5а', role: 'student' });
    [admin, teacher, parent, student].forEach(a => { a.password_hash = 'x'; });
    const adminToken = await legacyToken('admin', Date.now() + 864e5);
    const teacherToken = await legacyToken('teacher', Date.now() + 864e5);

    const forbidden = await post({ action: 'adminUpdateAccount', token: teacherToken,
      accountId: 'student', name: 'Петров Пётр' }, db);
    eq('учитель не может adminUpdateAccount', forbidden.error, 'FORBIDDEN');

    const renamed = await post({ action: 'adminUpdateAccount', token: adminToken,
      accountId: 'student', name: 'Петров Пётр', className: '5б', generatePassword: true }, db);
    check('adminUpdateAccount ok', renamed.ok === true, JSON.stringify(renamed));
    eq('имя обновлено', renamed.account.name, 'Петров Пётр');
    eq('класс обновлён', renamed.account.className, '5б');
    check('credentials возвращены', !!(renamed.credentials && renamed.credentials.password), JSON.stringify(renamed));
    eq('login_key обновлён', db.users.find(u => u.id === 'student').login_key, 'петров пётр|5б');
    eq('scope родителя обновлён', db.users.find(u => u.id === 'parent').scope, 'петров пётр|5б');

    const loginNew = await post({ action: 'login', name: 'Петров Пётр', className: '5б',
      password: renamed.credentials.password }, db);
    check('вход с новым паролем', loginNew.ok === true, JSON.stringify(loginNew));

    legacyAccount(db, { id: 'other', name: 'Сидоров Сидор', class_name: '5б', role: 'student', login_key: 'сидоров сидор|5б' });
    const conflict = await post({ action: 'adminUpdateAccount', token: adminToken,
      accountId: 'student', name: 'Сидоров Сидор', className: '5б' }, db);
    eq('конфликт при переименовании', conflict.error, 'ACCOUNT_EXISTS');

    const notStudent = await post({ action: 'adminUpdateAccount', token: adminToken,
      accountId: 'teacher', name: 'Учитель Два' }, db);
    eq('нельзя менять не-ученика', notStudent.error, 'FORBIDDEN');
  }

  // 11. Админ удаляет аккаунт вместе с результатами и привязками родителей.
  {
    const solo = createDb();
    const onlyAdmin = legacyAccount(solo, { id: 'only-admin', name: 'Один Админ',
      class_name: 'Администрация', role: 'admin' });
    onlyAdmin.password_hash = 'x';
    const last = await post({ action: 'adminDeleteAccount',
      token: await legacyToken('only-admin', Date.now() + 864e5), accountId: 'only-admin' }, solo);
    eq('последний админ не удаляется', last.error, 'LAST_ADMIN');
    eq('админ остался в базе', solo.users.length, 1);
  }

  {
    const db = createDb();
    const admin = legacyAccount(db, { id: 'admin', name: 'Админ', class_name: 'Администрация', role: 'admin' });
    const teacher = legacyAccount(db, { id: 'teacher', name: 'Учитель', class_name: 'Учитель', role: 'teacher', scope: '5 класс' });
    const parent = legacyAccount(db, { id: 'parent', name: 'Родитель', class_name: 'Родитель', role: 'parent',
      scope: 'иванов иван|5а;петров пётр|6 класс' });
    const student = legacyAccount(db, { id: 'student', name: 'Иванов Иван', class_name: '5а', role: 'student' });
    const other = legacyAccount(db, { id: 'other', name: 'Петров Пётр', class_name: '6 класс', role: 'student' });
    [admin, teacher, parent, student, other].forEach(a => { a.password_hash = 'x'; });

    const adminToken = await legacyToken('admin', Date.now() + 864e5);
    const teacherToken = await legacyToken('teacher', Date.now() + 864e5);

    const mkRow = (id, user, lesson, cls) => ({ id, user_id: user ? user.id : null,
      student_name: user ? user.name : 'Иванов Иван', class_name: cls, lesson, variant: 'A',
      score: 4, max_score: 5, grade: 4, work_type: 'test',
      created_at: '2026-01-0' + id + 'T00:00:00.000Z' });
    db.attempts.push(mkRow(1, student, 'Своя', '5а'), mkRow(2, null, 'Старая', '5 класс'),
      mkRow(3, other, 'Чужая', '6 класс'), mkRow(4, student, 'Ещё своя', '5а'));

    const forbidden = await post({ action: 'adminDeleteAccount', token: teacherToken, accountId: 'student' }, db);
    eq('учитель не может удалять', forbidden.error, 'FORBIDDEN');

    const missing = await post({ action: 'adminDeleteAccount', token: adminToken, accountId: 'нет' }, db);
    eq('удаление несуществующего', missing.error, 'NOT_FOUND');

    const removed = await post({ action: 'adminDeleteAccount', token: adminToken, accountId: 'student' }, db);
    check('adminDeleteAccount ok', removed.ok === true, JSON.stringify(removed));
    eq('удалённый аккаунт в ответе', removed.account.id, 'student');
    eq('удалено результатов', removed.deleted.results, 3);
    eq('удалено связей у родителей', removed.deleted.parentLinks, 1);
    check('аккаунт исчез', !db.users.some(u => u.id === 'student'));
    eq('остались только чужие результаты', db.attempts.map(r => r.lesson).sort(), ['Чужая']);
    eq('ключ ребёнка убран, другой остался', db.users.find(u => u.id === 'parent').scope,
      'петров пётр|6 класс');

    const oldToken = await legacyToken('student', Date.now() + 864e5);
    const denied = await post({ action: 'myResults', token: oldToken }, db);
    eq('токен удалённого не работает', denied.error, 'AUTH_REQUIRED');

    const delTeacher = await post({ action: 'adminDeleteAccount', token: adminToken, accountId: 'teacher' }, db);
    eq('учитель удалён', delTeacher.deleted.results, 0);
    check('ученик не пострадал', db.users.some(u => u.id === 'other'));
    eq('результат ученика остался', db.attempts.length, 1);
  }

  // 12. Файлы практических работ: сдача, права, скачивание и оценивание.
  {
    const db = createDb();
    const admin = legacyAccount(db, { id: 'admin', name: 'Админ',
      class_name: 'Администрация', role: 'admin' });
    const teacher = legacyAccount(db, { id: 'teacher', name: 'Учитель',
      class_name: 'Учитель', role: 'teacher', scope: '5 класс' });
    const otherTeacher = legacyAccount(db, { id: 'teacher6', name: 'Другой учитель',
      class_name: 'Учитель', role: 'teacher', scope: '6 класс' });
    const parent = legacyAccount(db, { id: 'parent', name: 'Родитель',
      class_name: 'Родитель', role: 'parent', scope: 'иванов иван|5а' });
    const student = legacyAccount(db, { id: 'student', name: 'Иванов Иван',
      class_name: '5а', role: 'student' });
    [admin, teacher, otherTeacher, parent, student].forEach(a => { a.password_hash = 'x'; });

    const adminToken = await legacyToken('admin', Date.now() + 864e5);
    const teacherToken = await legacyToken('teacher', Date.now() + 864e5);
    const otherToken = await legacyToken('teacher6', Date.now() + 864e5);
    const parentToken = await legacyToken('parent', Date.now() + 864e5);
    const studentToken = await legacyToken('student', Date.now() + 864e5);
    const content = 'Мой первый текстовый документ';
    const data = Buffer.from(content, 'utf8').toString('base64');

    const file = {
      action: 'submitPracticeFile', token: studentToken, submissionId: 'sub-1',
      lesson: 'Практическая работа № 5', workType: 'practice-05-input-text',
      label: 'Отчёт', fileName: 'Пр5_Вводим_текст.odt',
      mimeType: 'application/vnd.oasis.opendocument.text',
      size: Buffer.byteLength(content), data
    };

    const sent = await post(file, db);
    check('submitPracticeFile ok', sent.ok === true && sent.row === 'sub-1',
      JSON.stringify(sent));
    eq('одна строка сдачи', db.practice.length, 1);
    check('файл лежит в приватном бакете', Object.keys(db.storage).length === 1,
      JSON.stringify(Object.keys(db.storage)));
    eq('имя файла сохранено', db.practice[0].file_name, 'Пр5_Вводим_текст.odt');

    const repeat = await post(file, db);
    check('повтор сдачи не дублирует', repeat.ok === true && db.practice.length === 1,
      JSON.stringify(repeat));

    const badExt = await post(Object.assign({}, file, {
      submissionId: 'sub-bad', fileName: 'virus.exe'
    }), db);
    eq('не-ODF отклонён', badExt.error, 'BAD_FILE');
    const badCaller = await post(Object.assign({}, file, {
      submissionId: 'sub-teacher', token: teacherToken
    }), db);
    eq('учитель не сдаёт файлы', badCaller.error, 'FORBIDDEN');

    const teacherView = await post({ action: 'viewPracticeFiles', token: teacherToken }, db);
    eq('учитель видит сдачу', teacherView.submissions.length, 1);
    eq('имя ученика в сдаче', teacherView.submissions[0].studentName, 'Иванов Иван');
    const otherView = await post({ action: 'viewPracticeFiles', token: otherToken }, db);
    eq('чужой класс не виден', otherView.submissions.length, 0);
    const parentView = await post({ action: 'viewPracticeFiles', token: parentToken }, db);
    eq('родитель видит ребёнка', parentView.submissions.length, 1);
    const ownView = await post({ action: 'viewPracticeFiles', token: studentToken }, db);
    eq('ученик видит свою сдачу', ownView.submissions.length, 1);

    const downloaded = await post({ action: 'getPracticeFile',
      token: teacherToken, submissionId: 'sub-1' }, db);
    check('скачивание через API', downloaded.ok === true &&
      Buffer.from(downloaded.data, 'base64').toString('utf8') === content,
    JSON.stringify(downloaded));
    eq('имя при скачивании', downloaded.fileName, 'Пр5_Вводим_текст.odt');
    const deniedDownload = await post({ action: 'getPracticeFile',
      token: otherToken, submissionId: 'sub-1' }, db);
    eq('чужой файл не скачать', deniedDownload.error, 'FORBIDDEN');

    const graded = await post({ action: 'gradePracticeFile', token: teacherToken,
      submissionId: 'sub-1', score: 4, maxScore: 5, grade: 4,
      comment: 'Исправьте одну опечатку.' }, db);
    check('оценка сохранена', graded.ok === true && graded.submission.score === 4,
      JSON.stringify(graded));
    eq('комментарий сохранён', db.practice[0].comment, 'Исправьте одну опечатку.');
    const studentGrade = await post({ action: 'gradePracticeFile', token: studentToken,
      submissionId: 'sub-1', score: 5, maxScore: 5, grade: 5 }, db);
    eq('ученик не ставит оценку', studentGrade.error, 'FORBIDDEN');
    const deniedGrade = await post({ action: 'gradePracticeFile', token: otherToken,
      submissionId: 'sub-1', score: 5, maxScore: 5, grade: 5 }, db);
    eq('чужую работу не оценить', deniedGrade.error, 'FORBIDDEN');

    const removed = await post({ action: 'adminDeleteAccount',
      token: adminToken, accountId: 'student' }, db);
    eq('файлы удалены с аккаунтом', removed.deleted.practiceFiles, 1);
    eq('строка сдачи удалена', db.practice.length, 0);
    eq('файл убран из Storage', Object.keys(db.storage).length, 0);
  }

  // 15. Настройки контрольной работы: чтение всеми, запись только teacher/admin.
  {
    const db = createDb();
    const student = legacyAccount(db, { id: 'student', name: 'Петров Пётр',
      class_name: '10 класс', login_key: 'петров пётр|10 класс' });
    const teacher = legacyAccount(db, { id: 'teacher', name: 'Сидорова Анна',
      class_name: '11 класс', role: 'teacher', scope: '10 класс' });
    const admin = legacyAccount(db, { id: 'admin', name: 'Администратор',
      class_name: 'Администрация', role: 'admin' });
    for (const acc of [student, teacher, admin]) await legacyPassword(acc, 'qwerty1');

    const studentToken = (await post({ action: 'login', name: student.name,
      className: student.class_name, password: 'qwerty1' }, db)).token;
    const teacherToken = (await post({ action: 'login', name: teacher.name,
      className: 'Учитель', password: 'qwerty1' }, db)).token;
    const adminToken = (await post({ action: 'login', name: admin.name,
      className: 'Администратор', password: 'qwerty1' }, db)).token;

    const initial = await post({ action: 'getControlSettings', token: studentToken }, db);
    check('настройки по умолчанию доступны ученику', initial.ok === true, JSON.stringify(initial));
    eq('длительность по умолчанию', initial.settings.durationMinutes, 40);
    eq('окно по умолчанию пусто', [initial.settings.start, initial.settings.end], ['', '']);

    const saved = await post({ action: 'saveControlSettings', token: teacherToken,
      settings: { start: '2026-12-10T08:00:00+03:00', end: '2026-12-10T09:00:00+03:00',
        durationMinutes: 35 } }, db);
    check('учитель сохранил настройки', saved.ok === true, JSON.stringify(saved));
    eq('сохранённая длительность', saved.settings.durationMinutes, 35);
    eq('одна строка настроек', db.controlSettings.length, 1);

    const reread = await post({ action: 'getControlSettings', token: studentToken }, db);
    eq('ученик видит окно доступа', reread.settings.start, saved.settings.start);
    eq('ученик видит длительность', reread.settings.durationMinutes, 35);

    const denied = await post({ action: 'saveControlSettings', token: studentToken,
      settings: { durationMinutes: 90 } }, db);
    eq('ученик не меняет настройки', denied.error, 'FORBIDDEN');
    eq('настройки не изменены', db.controlSettings[0].duration_minutes, 35);

    const badWindow = await post({ action: 'saveControlSettings', token: adminToken,
      settings: { start: '2026-12-10T09:00:00+03:00', end: '2026-12-10T08:00:00+03:00',
        durationMinutes: 30 } }, db);
    eq('неверное окно отклонено', badWindow.error, 'BAD_REQUEST');
    const badDuration = await post({ action: 'saveControlSettings', token: adminToken,
      settings: { durationMinutes: 0 } }, db);
    eq('неверная длительность отклонена', badDuration.error, 'BAD_REQUEST');

    const updated = await post({ action: 'saveControlSettings', token: adminToken,
      settings: { start: '', end: '', durationMinutes: 50 } }, db);
    check('администратор обновил настройки', updated.ok === true, JSON.stringify(updated));
    eq('строка не дублируется', db.controlSettings.length, 1);
    eq('новое значение', updated.settings.durationMinutes, 50);

    // Отдельные ключи для подклассов одной параллели (5а/5б/5в/5г).
    const s5a = await post({ action: 'saveControlSettings', token: teacherToken,
      settings: { key: 'control_graphic_editor:5а', start: '2026-12-10T08:00:00+03:00',
        end: '2026-12-10T08:40:00+03:00', durationMinutes: 20 } }, db);
    const s5b = await post({ action: 'saveControlSettings', token: teacherToken,
      settings: { key: 'control_graphic_editor:5б', start: '2026-12-10T09:00:00+03:00',
        end: '2026-12-10T09:40:00+03:00', durationMinutes: 25 } }, db);
    check('настройки 5а сохранены', s5a.ok === true && s5a.settings.key === 'control_graphic_editor:5а', JSON.stringify(s5a));
    check('настройки 5б сохранены', s5b.ok === true && s5b.settings.key === 'control_graphic_editor:5б', JSON.stringify(s5b));
    const r5a = await post({ action: 'getControlSettings', token: studentToken, key: 'control_graphic_editor:5а' }, db);
    const r5b = await post({ action: 'getControlSettings', token: studentToken, key: 'control_graphic_editor:5б' }, db);
    eq('5а duration отдельно', r5a.settings.durationMinutes, 20);
    eq('5б duration отдельно', r5b.settings.durationMinutes, 25);
    check('5а/5б start отличаются', r5a.settings.start !== r5b.settings.start, r5a.settings.start + ' vs ' + r5b.settings.start);
    eq('старый ключ не затронут', (await post({ action: 'getControlSettings', token: studentToken, key: 'control_numeration' }, db)).settings.durationMinutes, 50);
  }

  const ok = failures.length === 0;
  console.log((ok ? '✅' : '❌') + ' Supabase API: ' + passed + ' проверок пройдено' +
    (failures.length ? ', ошибок ' + failures.length : ''));
  failures.forEach(f => console.log('  - ' + f));
  if (!ok) process.exitCode = 1;
};

run().catch(err => {
  console.error(err);
  process.exitCode = 1;
});
