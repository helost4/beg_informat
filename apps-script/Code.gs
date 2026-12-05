/* ============================================================
   БЭКЕНД ИНТЕРАКТИВНЫХ УРОКОВ ИНФОРМАТИКИ
   Google Apps Script + Google Таблица

   Действия POST (JSON, Content-Type: text/plain):
     register   { name, className, track, password }            // всегда роль student
     login      { name, className, track?, password }
     saveResult { token, result: { lesson, variant, score, maxScore, grade, workType } }
     myResults  { token }
     getControlSettings  { token, key }                         // любой авторизованный
     saveControlSettings { token, settings }                    // teacher / admin
     viewResults        { token }                                // teacher / parent / admin
     adminListAccounts  { token }                                // admin
     adminCreateAccount { token, name, className, password, role, scope }
     adminSetRole       { token, accountId, role, scope }
     adminResetPassword { token, accountId, newPassword }
     adminDeleteAccount { token, accountId }                       // только admin

   Старый формат без action тоже поддерживается: строка просто
   дописывается в лист результатов (как раньше).

   Пароли хранятся как SHA-256(соль + пароль). Токен — HMAC-SHA256,
   срок действия 30 дней.
   ============================================================ */

var RESULTS_SHEET = 'Лист1';
var ACCOUNTS_SHEET = 'Аккаунты';
var TOKEN_TTL_MS = 30 * 24 * 60 * 60 * 1000;
var PROP_SECRET = 'ACCOUNT_TOKEN_SECRET';

var RESULT_HEADERS = [
  'timestamp', 'accountId', 'studentName', 'className',
  'lesson', 'variant', 'score', 'maxScore', 'grade', 'workType', 'details'
];

var PRACTICE_SHEET = 'Практика-файлы';
var PRACTICE_FOLDER = 'Практические работы';
var PRACTICE_HEADERS = [
  'id', 'timestamp', 'accountId', 'studentName', 'className',
  'lesson', 'workType', 'label', 'fileName', 'mimeType', 'size', 'storageRef',
  'score', 'maxScore', 'grade', 'comment', 'reviewerId', 'reviewedAt'
];
var PRACTICE_EXTENSIONS = ['.odt', '.ods', '.odp', '.odf'];
var MAX_PRACTICE_FILE = 2 * 1024 * 1024;

var ACCOUNT_HEADERS = [
  'id', 'name', 'className', 'track', 'loginKey',
  'salt', 'passwordHash', 'createdAt', 'updatedAt',
  'role', 'scope'
];

// Одна строка на набор настроек. Ключи: control_numeration:<класс> (для 10 кл.), control_graphic_editor:<класс> (для 5 кл.).
var SETTINGS_SHEET = 'Настройки';
var SETTINGS_HEADERS = [
  'key', 'start', 'end', 'durationMinutes', 'updatedAt', 'updatedBy'
];
var DEFAULT_CONTROL_SETTINGS = {
  key: 'control_numeration',
  start: '',
  end: '',
  durationMinutes: 40,
  updatedAt: '',
  updatedBy: ''
};

var VALID_ROLES = ['student', 'teacher', 'parent', 'admin'];

// Метка версии видна при открытии /exec в браузере — так легко проверить,
// что на сайте работает именно эта версия скрипта.
var SCRIPT_VERSION = '2026-12-04-report-details-v1';

/* ============================================================
   ТОЧКИ ВХОДА
   ============================================================ */

function doGet() {
  return ContentService.createTextOutput(
    'Скрипт работает. Версия: ' + SCRIPT_VERSION + '. Используйте POST.'
  );
}

function doPost(e) {
  try {
    var body = parseBody_(e);
    var action = String(body.action || '').trim();

    if (!action) {
      return json_(legacySave_(body));
    }

    switch (action) {
      case 'register':            return json_(register_(body));
      case 'login':               return json_(login_(body));
      case 'saveResult':          return json_(saveResult_(body));
      case 'myResults':           return json_(myResults_(body));
      case 'getControlSettings':  return json_(getControlSettings_(body));
      case 'saveControlSettings': return json_(saveControlSettings_(body));
      case 'viewResults':         return json_(viewResults_(body));
      case 'adminListAccounts':   return json_(adminListAccounts_(body));
      case 'adminCreateAccount':  return json_(adminCreateAccount_(body));
      case 'adminSetRole':        return json_(adminSetRole_(body));
      case 'adminResetPassword':  return json_(adminResetPassword_(body));
      case 'adminDeleteAccount':  return json_(adminDeleteAccount_(body));
      case 'setStudentClass':     return json_(setStudentClass_(body));
      case 'createStudentAccount':return json_(createStudentAccount_(body));
      case 'adminUpdateAccount':  return json_(adminUpdateAccount_(body));
      case 'submitPracticeFile':  return json_(submitPracticeFile_(body));
      case 'viewPracticeFiles':   return json_(viewPracticeFiles_(body));
      case 'getPracticeFile':     return json_(getPracticeFile_(body));
      case 'gradePracticeFile':   return json_(gradePracticeFile_(body));
      default:
        throwAppError_('UNKNOWN_ACTION', 'Неизвестное действие: ' + action);
    }
  } catch (err) {
    return json_(error_(err.code || 'SERVER_ERROR', err.message || String(err)));
  }
}

/* ============================================================
   УСТАНОВКА / ОБСЛУЖИВАНИЕ
   ============================================================ */

/**
 * Запустите один раз после вставки этого кода.
 * Создаёт лист «Аккаунты» (включая колонки role и scope) и добавляет
 * колонку accountId в «Лист1». Повторный запуск безопасен: недостающие
 * колонки дописываются справа, существующие данные не меняются.
 */
function setup() {
  var ss = SpreadsheetApp.getActiveSpreadsheet();
  if (!ss) {
    throw new Error('Скрипт должен быть привязан к Google Таблице.');
  }

  var results = getOrCreateSheet_(ss, RESULTS_SHEET);
  ensureHeaders_(results, RESULT_HEADERS);

  var accounts = getOrCreateSheet_(ss, ACCOUNTS_SHEET);
  ensureHeaders_(accounts, ACCOUNT_HEADERS);

  var settings = getOrCreateSheet_(ss, SETTINGS_SHEET);
  ensureHeaders_(settings, SETTINGS_HEADERS);

  var secret = getSecret_();

  var message =
    'Готово.\n' +
    'Лист результатов: ' + results.getName() + '\n' +
    'Лист аккаунтов: ' + accounts.getName() + '\n' +
    'Лист настроек: ' + settings.getName() + '\n' +
    'Секрет токена: ' + (secret ? 'настроен' : 'не настроен');

  Logger.log(message);
  return message;
}

/**
 * Сброс пароля ученика. Запускать вручную из редактора Apps Script.
 * Пример: resetStudentPassword('Иванов Иван', '10 класс', 'новыйпароль')
 */
function resetStudentPassword(name, className, newPassword) {
  var pwd = String(newPassword || '');
  if (pwd.length < 6) {
    throw new Error('Пароль должен быть не короче 6 символов.');
  }

  var accounts = getOrCreateSheet_(SpreadsheetApp.getActiveSpreadsheet(), ACCOUNTS_SHEET);
  ensureHeaders_(accounts, ACCOUNT_HEADERS);

  var account = getAccountByLoginKey_(accounts, loginKey_(name, className));
  if (!account) {
    throw new Error('Аккаунт не найден: ' + normalizeName_(name) + ' · ' + String(className || '').trim());
  }

  var map = headerMap_(accounts);
  var salt = randomSalt_();
  accounts.getRange(account._row, map['salt']).setValue(salt);
  accounts.getRange(account._row, map['passwordHash']).setValue(hashPassword_(salt, pwd));
  accounts.getRange(account._row, map['updatedAt']).setValue(new Date());

  var message = 'Пароль обновлён для ' + account.name + ' · ' + account.className;
  Logger.log(message);
  return message;
}

/**
 * Список аккаунтов для учителя (без хешей и солей).
 */
function listAccounts() {
  var accounts = getOrCreateSheet_(SpreadsheetApp.getActiveSpreadsheet(), ACCOUNTS_SHEET);
  ensureHeaders_(accounts, ACCOUNT_HEADERS);
  var map = headerMap_(accounts);
  var values = accounts.getDataRange().getValues();
  var out = [];

  for (var i = 1; i < values.length; i++) {
    var row = values[i];
    if (!String(cell_(row, map, 'id')).trim()) continue;
    out.push({
      id: String(cell_(row, map, 'id')),
      name: String(cell_(row, map, 'name')),
      className: String(cell_(row, map, 'className')),
      track: String(cell_(row, map, 'track')),
      createdAt: cell_(row, map, 'createdAt')
    });
  }

  Logger.log(JSON.stringify(out, null, 2));
  return out;
}

/* ============================================================
   РУЧНАЯ НАСТРОЙКА РОЛЕЙ (из редактора Apps Script)

   Первого администратора назначают вручную: зарегистрируйтесь
   обычным способом, затем вызовите makeAdmin(...). После этого
   остальные аккаунты и роли управляются через панель администратора.
   ============================================================ */

/** Назначить роль произвольному аккаунту. */
function setAccountRole(name, className, role, scope) {
  var accounts = getOrCreateSheet_(SpreadsheetApp.getActiveSpreadsheet(), ACCOUNTS_SHEET);
  ensureHeaders_(accounts, ACCOUNT_HEADERS);

  var normalizedRole = String(role || '').trim().toLowerCase();
  if (VALID_ROLES.indexOf(normalizedRole) === -1) {
    throw new Error('Недопустимая роль: ' + String(role || ''));
  }

  var account = getAccountByLoginKey_(accounts, loginKey_(name, className));
  if (!account) {
    throw new Error('Аккаунт не найден: ' + loginKey_(name, className));
  }

  if (normalizeRole_(account.role) === 'admin' && normalizedRole !== 'admin' && countAdmins_(accounts) <= 1) {
    throw new Error('Нельзя снять роль администратора с последнего администратора.');
  }

  var map = headerMap_(accounts);
  accounts.getRange(account._row, map['role']).setValue(normalizedRole);
  accounts.getRange(account._row, map['scope']).setValue(sanitizeScope_(scope));
  accounts.getRange(account._row, map['updatedAt']).setValue(new Date());

  var message = 'Роль обновлена: ' + account.name + ' · ' + account.className + ' → ' + normalizedRole;
  Logger.log(message);
  return message;
}

/** Сделать аккаунт администратором. */
function makeAdmin(name, className) {
  return setAccountRole(name, className, 'admin', '');
}

/** Учитель видит результаты указанных классов. */
function makeTeacher(name, className, classes) {
  return setAccountRole(name, className, 'teacher', toScopeString_(classes));
}

/** Родитель видит результаты привязанных учеников (ключи «имя|класс»). */
function makeParent(name, className, childKeys) {
  return setAccountRole(name, className, 'parent', toScopeString_(childKeys));
}

/**
 * Ручное создание первого аккаунта после отключения публичной регистрации.
 * Запускать из редактора Apps Script, например:
 *   createManualAccount('Иванов Иван', '10 класс', 'сложныйпароль')
 *   makeAdmin('Иванов Иван', '10 класс')
 */
function createManualAccount(name, className, password, role, scope) {
  var normalizedName = normalizeName_(name);
  var normalizedClass = normalizeClassName_(className);
  var pwd = String(password || '');
  var normalizedRole = normalizeRoleStrict_(role || 'student');
  var normalizedScope = sanitizeScope_(scope || '');
  validateRegistration_(normalizedName, normalizedClass, pwd);

  var lock = LockService.getScriptLock();
  lock.waitLock(15000);

  try {
    var accounts = getOrCreateSheet_(SpreadsheetApp.getActiveSpreadsheet(), ACCOUNTS_SHEET);
    ensureHeaders_(accounts, ACCOUNT_HEADERS);

    var key = loginKey_(normalizedName, normalizedClass);
    if (getAccountByLoginKey_(accounts, key)) {
      throw new Error('Аккаунт уже существует: ' + normalizedName + ' · ' + normalizedClass +
        '. Если нужно только изменить роль, вызовите makeAdmin/makeTeacher/makeParent.');
    }

    var now = new Date();
    var salt = randomSalt_();
    appendByHeaders_(accounts, {
      id: Utilities.getUuid(),
      name: normalizedName,
      className: normalizedClass,
      track: 'standard',
      loginKey: key,
      salt: salt,
      passwordHash: hashPassword_(salt, pwd),
      createdAt: now,
      updatedAt: now,
      role: normalizedRole,
      scope: normalizedScope
    });

    var message = 'Аккаунт создан: ' + normalizedName + ' · ' + normalizedClass +
      ' · роль ' + normalizedRole + '. Пароль надёжно сохранён как соль и хеш.';
    Logger.log(message);
    return message;
  } finally {
    lock.releaseLock();
  }
}

/* ============================================================
   РЕГИСТРАЦИЯ И ВХОД
   ============================================================ */

function register_(body) {
  // Публичная самостоятельная регистрация отключена: аккаунты создаёт учитель
  // или администратор, чтобы избежать фейковых записей.
  throwAppError_(
    'REGISTRATION_DISABLED',
    'Самостоятельная регистрация отключена. Обратитесь к учителю или администратору — вам создадут аккаунт и выдадут пароль.'
  );
}

function login_(body) {
  var name = normalizeName_(body.name);
  var className = normalizeClassName_(body.className);
  var password = String(body.password || '');
  var requestedTrack = body.track ? normalizeTrack_(body.track) : '';

  if (!name || !className || !password) {
    throwAppError_('BAD_REQUEST', 'Введите имя, класс и пароль.');
  }

  var accounts = getOrCreateSheet_(SpreadsheetApp.getActiveSpreadsheet(), ACCOUNTS_SHEET);
  ensureHeaders_(accounts, ACCOUNT_HEADERS);

  var account;
  var roleFromClass = roleFromClassLabel_(className);

  if (roleFromClass) {
    // В форме входа «Администратор», «Учитель», «Родитель» выбраны вместо
    // класса. В таблице у таких аккаунтов может быть обычный класс
    // (например, «11 класс»), поэтому ищем по имени и роли.
    var candidates = findAccountsByNameAndRole_(accounts, name, roleFromClass);
    if (!candidates.length) {
      var roleTitles = {
        admin: 'Администратор', teacher: 'Учитель', parent: 'Родитель'
      };
      throwAppError_(
        'NO_ACCOUNT',
        'Аккаунт «' + (roleTitles[roleFromClass] || roleFromClass) +
        '» с таким именем не найден. Обратитесь к администратору.'
      );
    }
    if (candidates.length > 1) {
      throwAppError_(
        'BAD_REQUEST',
        'Найдено несколько аккаунтов с таким именем и ролью. Уточните имя или обратитесь к администратору.'
      );
    }
    account = candidates[0];
  } else {
    account = getAccountByLoginKey_(accounts, loginKey_(name, className));
    if (!account) {
      throwAppError_('NO_ACCOUNT', 'Аккаунт не найден. Зарегистрируйтесь.');
    }
  }

  if (hashPassword_(account.salt, password) !== account.passwordHash) {
    throwAppError_('WRONG_PASSWORD', 'Неверный пароль.');
  }

  if (requestedTrack && requestedTrack !== account.track) {
    updateAccountTrack_(accounts, account, requestedTrack);
    account.track = requestedTrack;
  }

  return success_({
    token: issueToken_(account.id),
    account: {
      id: account.id,
      name: account.name,
      className: account.className,
      track: account.track,
      // Роль берётся из таблицы — это источник истины, а не localStorage.
      role: normalizeRole_(account.role),
      scope: account.scope || ''
    }
  });
}

/* ============================================================
   РЕЗУЛЬТАТЫ
   ============================================================ */

function saveResult_(body) {
  var account = accountFromToken_(body.token);
  var result = body.result || {};

  var score = toNumber_(result.score);
  var maxScore = toNumber_(result.maxScore);
  var grade = normalizeGrade_(result.grade, score, maxScore);

  var details = '';
  if (result.details !== undefined && result.details !== null) {
    try {
      details = typeof result.details === 'string' ? result.details : JSON.stringify(result.details);
    } catch (e) {
      details = '';
    }
    if (details.length > 50000) details = details.slice(0, 50000);
  }

  var row = {
    timestamp: new Date(),
    accountId: account.id,
    studentName: account.name,
    className: account.className,
    lesson: String(result.lesson || '').slice(0, 200),
    variant: String(result.variant || '').slice(0, 100),
    score: score,
    maxScore: maxScore,
    grade: grade,
    workType: String(result.workType || 'test').slice(0, 50),
    details: details
  };

  var lock = LockService.getScriptLock();
  lock.waitLock(15000);

  try {
    var sheet = getOrCreateSheet_(SpreadsheetApp.getActiveSpreadsheet(), RESULTS_SHEET);
    ensureHeaders_(sheet, RESULT_HEADERS);
    var rowNumber = appendByHeaders_(sheet, row);

    return success_({
      row: rowNumber,
      accountId: account.id
    });
  } finally {
    lock.releaseLock();
  }
}

function myResults_(body) {
  var account = accountFromToken_(body.token);

  var sheet = getOrCreateSheet_(SpreadsheetApp.getActiveSpreadsheet(), RESULTS_SHEET);
  ensureHeaders_(sheet, RESULT_HEADERS);

  var map = headerMap_(sheet);
  var values = sheet.getDataRange().getValues();
  var results = [];

  for (var i = 1; i < values.length; i++) {
    var row = values[i];
    var rowAccountId = String(cell_(row, map, 'accountId') || '').trim();
    var belongs = false;

    if (rowAccountId) {
      belongs = rowAccountId === account.id;
    } else {
      // Старые строки без accountId подтягиваем по имени и классу.
      // После перевода ученика на «5а» строки «5 класс» тоже остаются его историей.
      belongs = normalizeName_(cell_(row, map, 'studentName')) === account.name &&
        classEquivalent_(cell_(row, map, 'className'), account.className);
    }

    if (!belongs) continue;

    var tsRaw = cell_(row, map, 'timestamp');
    var ts = tsRaw instanceof Date ? tsRaw.toISOString() : String(tsRaw || '');
    var tsMs = ts ? new Date(ts).getTime() : 0;

    results.push({
      timestamp: ts,
      lesson: String(cell_(row, map, 'lesson') || ''),
      variant: String(cell_(row, map, 'variant') || ''),
      score: toNumber_(cell_(row, map, 'score')),
      maxScore: toNumber_(cell_(row, map, 'maxScore')),
      grade: toNumber_(cell_(row, map, 'grade')),
      workType: String(cell_(row, map, 'workType') || ''),
      details: String(cell_(row, map, 'details') || ''),
      _tsMs: isFinite(tsMs) ? tsMs : 0
    });
  }

  results.sort(function (a, b) { return b._tsMs - a._tsMs; });
  results = results.slice(0, 500).map(function (r) {
    delete r._tsMs;
    return r;
  });

  return success_({ results: results });
}

/* ============================================================
   НАСТРОЙКИ КОНТРОЛЬНОЙ РАБОТЫ

   Хранятся на листе «Настройки», одну строку на ключ. Читать может
   любой авторизованный пользователь, менять — только teacher/admin.
   Функция saveResult_ не меняется: контракт сдачи результатов не затронут.
   ============================================================ */

function normalizeControlKey_(value) {
  var key = String(value || '').trim().slice(0, 100);
  return key || 'control_numeration';
}

function normalizeSettingsDate_(value, label) {
  var raw = String(value || '').trim();
  if (!raw) return '';
  var ms = new Date(raw).getTime();
  if (!isFinite(ms)) {
    throwAppError_('BAD_REQUEST', 'Некорректная дата (' + label + '): ' + raw);
  }
  return new Date(ms).toISOString();
}

function normalizeDurationMinutes_(value) {
  var minutes = Number(value);
  if (!isFinite(minutes)) {
    throwAppError_('BAD_REQUEST', 'Укажите длительность работы в минутах.');
  }
  minutes = Math.round(minutes);
  if (minutes < 1 || minutes > 240) {
    throwAppError_('BAD_REQUEST', 'Длительность должна быть от 1 до 240 минут.');
  }
  return minutes;
}

function settingsDateString_(value) {
  if (value instanceof Date) return value.toISOString();
  return String(value || '');
}

function readControlSettings_(key) {
  var sheet = getOrCreateSheet_(SpreadsheetApp.getActiveSpreadsheet(), SETTINGS_SHEET);
  ensureHeaders_(sheet, SETTINGS_HEADERS);

  var map = headerMap_(sheet);
  var values = sheet.getDataRange().getValues();

  for (var i = 1; i < values.length; i++) {
    if (normalizeControlKey_(cell_(values[i], map, 'key')) !== key) continue;
    return {
      key: key,
      start: settingsDateString_(cell_(values[i], map, 'start')),
      end: settingsDateString_(cell_(values[i], map, 'end')),
      durationMinutes: normalizeDurationMinutes_(
        cell_(values[i], map, 'durationMinutes') || DEFAULT_CONTROL_SETTINGS.durationMinutes),
      updatedAt: settingsDateString_(cell_(values[i], map, 'updatedAt')),
      updatedBy: String(cell_(values[i], map, 'updatedBy') || '')
    };
  }

  var defaults = Object.assign({}, DEFAULT_CONTROL_SETTINGS);
  defaults.key = key;
  return defaults;
}

function writeControlSettings_(settings) {
  var sheet = getOrCreateSheet_(SpreadsheetApp.getActiveSpreadsheet(), SETTINGS_SHEET);
  ensureHeaders_(sheet, SETTINGS_HEADERS);

  var map = headerMap_(sheet);
  var values = sheet.getDataRange().getValues();
  var rowNumber = -1;

  for (var i = 1; i < values.length; i++) {
    if (normalizeControlKey_(cell_(values[i], map, 'key')) === settings.key) {
      rowNumber = i + 1;
      break;
    }
  }

  var width = sheet.getLastColumn();
  var row = padRow_([
    settings.key, settings.start, settings.end, settings.durationMinutes,
    settings.updatedAt, settings.updatedBy
  ], width);

  if (rowNumber > 0) {
    sheet.getRange(rowNumber, 1, 1, width).setValues([row]);
  } else {
    sheet.appendRow(row);
  }
}

function getControlSettings_(body) {
  accountFromToken_(body.token);
  return success_({ settings: readControlSettings_(normalizeControlKey_(body.key)) });
}

function saveControlSettings_(body) {
  var account = accountFromToken_(body.token);
  requireRole_(account, ['teacher', 'admin']);

  var input = body.settings || {};
  var settings = {
    key: normalizeControlKey_(input.key || body.key),
    start: normalizeSettingsDate_(input.start, 'начало доступа'),
    end: normalizeSettingsDate_(input.end, 'окончание доступа'),
    durationMinutes: normalizeDurationMinutes_(input.durationMinutes),
    updatedAt: new Date().toISOString(),
    updatedBy: account.id
  };

  if (settings.start && settings.end &&
      new Date(settings.start).getTime() >= new Date(settings.end).getTime()) {
    throwAppError_('BAD_REQUEST', 'Конец доступа должен быть позже начала.');
  }

  var lock = LockService.getScriptLock();
  lock.waitLock(15000);
  try {
    writeControlSettings_(settings);
  } finally {
    lock.releaseLock();
  }

  return success_({ settings: settings });
}

/* ============================================================
   РОЛИ: УЧИТЕЛЬ, РОДИТЕЛЬ, АДМИНИСТРАТОР

   Все проверки прав выполняются на сервере на основе записи аккаунта
   в таблице. Роль из localStorage клиента никогда не используется.
   ============================================================ */

function normalizeRole_(value) {
  var role = String(value || '').trim().toLowerCase();
  return VALID_ROLES.indexOf(role) !== -1 ? role : 'student';
}

function normalizeRoleStrict_(value) {
  var role = String(value || '').trim().toLowerCase();
  if (VALID_ROLES.indexOf(role) === -1) {
    throwAppError_('BAD_REQUEST', 'Недопустимая роль: ' + String(value || ''));
  }
  return role;
}

function sanitizeScope_(value) {
  return String(value || '').trim().slice(0, 2000);
}

function toScopeString_(value) {
  if (Array.isArray(value)) return value.join(';');
  return String(value || '');
}

function splitScope_(scope) {
  return String(scope || '')
    .split(/[;,]/)
    .map(function (part) { return String(part || '').trim().toLowerCase(); })
    .filter(function (part) { return !!part; });
}

function requireRole_(account, roles) {
  var role = normalizeRole_(account.role);
  if (roles.indexOf(role) === -1) {
    throwAppError_('FORBIDDEN', 'У вас нет доступа к этому разделу.');
  }
  return role;
}

function countAdmins_(accounts) {
  var map = headerMap_(accounts);
  var values = accounts.getDataRange().getValues();
  var count = 0;

  for (var i = 1; i < values.length; i++) {
    if (!String(cell_(values[i], map, 'id') || '').trim()) continue;
    if (normalizeRole_(cell_(values[i], map, 'role')) === 'admin') count++;
  }
  return count;
}

function accountPublic_(account) {
  return {
    id: String(account.id || ''),
    name: String(account.name || ''),
    className: String(account.className || ''),
    track: String(account.track || 'standard'),
    role: normalizeRole_(account.role),
    scope: String(account.scope || '')
  };
}

function adminListAccounts_(body) {
  var caller = accountFromToken_(body.token);
  requireRole_(caller, ['admin']);

  var accounts = getOrCreateSheet_(SpreadsheetApp.getActiveSpreadsheet(), ACCOUNTS_SHEET);
  ensureHeaders_(accounts, ACCOUNT_HEADERS);
  var map = headerMap_(accounts);
  var values = accounts.getDataRange().getValues();
  var out = [];

  for (var i = 1; i < values.length; i++) {
    var row = values[i];
    if (!String(cell_(row, map, 'id') || '').trim()) continue;

    var acc = accountFromRow_(row, map, i + 1);
    var item = accountPublic_(acc);
    item.childKey = loginKey_(acc.name, acc.className);
    item.createdAt = cell_(row, map, 'createdAt');
    out.push(item);
  }

  var order = { admin: 0, teacher: 1, parent: 2, student: 3 };
  out.sort(function (a, b) {
    if (a.role !== b.role) return (order[a.role] || 9) - (order[b.role] || 9);
    return String(a.className).localeCompare(String(b.className), 'ru') ||
      String(a.name).localeCompare(String(b.name), 'ru');
  });

  return success_({ accounts: out });
}

function adminCreateAccount_(body) {
  var caller = accountFromToken_(body.token);
  requireRole_(caller, ['admin']);

  var name = normalizeName_(body.name);
  var className = normalizeClassName_(body.className);
  var password = String(body.password || '');
  var role = normalizeRoleStrict_(body.role);
  var scope = sanitizeScope_(body.scope);

  validateRegistration_(name, className, password);

  var lock = LockService.getScriptLock();
  lock.waitLock(15000);

  try {
    var accounts = getOrCreateSheet_(SpreadsheetApp.getActiveSpreadsheet(), ACCOUNTS_SHEET);
    ensureHeaders_(accounts, ACCOUNT_HEADERS);

    var key = loginKey_(name, className);
    if (getAccountByLoginKey_(accounts, key)) {
      throwAppError_('ACCOUNT_EXISTS', 'Аккаунт с таким именем и классом уже существует.');
    }

    var map = headerMap_(accounts);
    var now = new Date();
    var id = Utilities.getUuid();
    var salt = randomSalt_();
    var hash = hashPassword_(salt, password);

    var row = [];
    row[map['id'] - 1] = id;
    row[map['name'] - 1] = name;
    row[map['className'] - 1] = className;
    row[map['track'] - 1] = 'standard';
    row[map['loginKey'] - 1] = key;
    row[map['salt'] - 1] = salt;
    row[map['passwordHash'] - 1] = hash;
    row[map['createdAt'] - 1] = now;
    row[map['updatedAt'] - 1] = now;
    row[map['role'] - 1] = role;
    row[map['scope'] - 1] = scope;

    accounts.appendRow(padRow_(row, accounts.getLastColumn()));

    var account = {
      id: id,
      name: name,
      className: className,
      track: 'standard',
      role: role,
      scope: scope
    };

    return success_({ account: accountPublic_(account) });
  } finally {
    lock.releaseLock();
  }
}

function adminSetRole_(body) {
  var caller = accountFromToken_(body.token);
  requireRole_(caller, ['admin']);

  var accountId = String(body.accountId || '').trim();
  var role = normalizeRoleStrict_(body.role);
  var scope = sanitizeScope_(body.scope);

  var accounts = getOrCreateSheet_(SpreadsheetApp.getActiveSpreadsheet(), ACCOUNTS_SHEET);
  ensureHeaders_(accounts, ACCOUNT_HEADERS);

  var account = getAccountById_(accounts, accountId);
  if (!account) {
    throwAppError_('NOT_FOUND', 'Аккаунт не найден.');
  }

  var oldRole = normalizeRole_(account.role);
  if (oldRole === 'admin' && role !== 'admin' && countAdmins_(accounts) <= 1) {
    throwAppError_('LAST_ADMIN', 'Нельзя снять роль администратора с последнего администратора.');
  }

  var map = headerMap_(accounts);
  accounts.getRange(account._row, map['role']).setValue(role);
  accounts.getRange(account._row, map['scope']).setValue(scope);
  accounts.getRange(account._row, map['updatedAt']).setValue(new Date());

  return success_({
    account: accountPublic_({
      id: account.id,
      name: account.name,
      className: account.className,
      track: account.track,
      role: role,
      scope: scope
    })
  });
}

function adminResetPassword_(body) {
  var caller = accountFromToken_(body.token);
  requireRole_(caller, ['admin']);

  var accountId = String(body.accountId || '').trim();
  var pwd = String(body.newPassword || '');
  if (pwd.length < 6) {
    throwAppError_('BAD_REQUEST', 'Пароль должен быть не короче 6 символов.');
  }

  var accounts = getOrCreateSheet_(SpreadsheetApp.getActiveSpreadsheet(), ACCOUNTS_SHEET);
  ensureHeaders_(accounts, ACCOUNT_HEADERS);

  var account = getAccountById_(accounts, accountId);
  if (!account) {
    throwAppError_('NOT_FOUND', 'Аккаунт не найден.');
  }

  var map = headerMap_(accounts);
  var salt = randomSalt_();
  accounts.getRange(account._row, map['salt']).setValue(salt);
  accounts.getRange(account._row, map['passwordHash']).setValue(hashPassword_(salt, pwd));
  accounts.getRange(account._row, map['updatedAt']).setValue(new Date());

  return success_({ accountId: account.id });
}

/**
 * Создаёт аккаунты учеников (учитель или администратор).
 * Учитель может создавать только в своих классах. Пароль генерируется сервером
 * и возвращается один раз — для печати/раздачи ученикам.
 */
function createStudentAccount_(body) {
  var caller = accountFromToken_(body.token);
  var callerRole = requireRole_(caller, ['teacher', 'admin']);

  var items = Array.isArray(body.students) ? body.students.slice() : null;
  if (!items) {
    items = [{ name: body.name, className: body.className }];
  }
  if (!items.length) {
    throwAppError_('BAD_REQUEST', 'Добавьте хотя бы одного ученика.');
  }
  if (items.length > 50) {
    throwAppError_('BAD_REQUEST', 'За один раз можно создать не больше 50 учеников.');
  }

  var lock = LockService.getScriptLock();
  lock.waitLock(15000);

  try {
    var accounts = getOrCreateSheet_(SpreadsheetApp.getActiveSpreadsheet(), ACCOUNTS_SHEET);
    ensureHeaders_(accounts, ACCOUNT_HEADERS);
    var map = headerMap_(accounts);
    var teacherClasses = callerRole === 'teacher' ? splitScope_(caller.scope) : [];

    var created = [];
    var errors = [];
    var seenKeys = {};

    for (var i = 0; i < items.length; i++) {
      var raw = items[i] || {};
      var name = normalizeName_(raw.name);
      var className = normalizeClassName_(raw.className);
      var label = name || ('Строка ' + (i + 1));

      try {
        if (!name || name.length < 3) {
          throwAppError_('BAD_REQUEST', 'Укажите фамилию и имя ученика (минимум 3 символа).');
        }
        if (!isValidClassName_(className)) {
          throwAppError_('BAD_REQUEST', 'Некорректный класс. Используйте например «5 класс» или «5а».');
        }
        if (callerRole === 'teacher' && !classListMatchesScope_(teacherClasses, className)) {
          throwAppError_('FORBIDDEN', 'Класс ' + className + ' вне вашей области доступа.');
        }

        var key = loginKey_(name, className);
        if (seenKeys[key]) {
          throwAppError_('ACCOUNT_EXISTS', 'Этот ученик повторяется в списке.');
        }
        if (getAccountByLoginKey_(accounts, key)) {
          throwAppError_('ACCOUNT_EXISTS', 'Аккаунт с таким именем и классом уже существует.');
        }

        var password = generatePassword_();
        var now = new Date();
        var id = Utilities.getUuid();
        var salt = randomSalt_();
        var hash = hashPassword_(salt, password);

        var row = [];
        row[map['id'] - 1] = id;
        row[map['name'] - 1] = name;
        row[map['className'] - 1] = className;
        row[map['track'] - 1] = 'standard';
        row[map['loginKey'] - 1] = key;
        row[map['salt'] - 1] = salt;
        row[map['passwordHash'] - 1] = hash;
        row[map['createdAt'] - 1] = now;
        row[map['updatedAt'] - 1] = now;
        row[map['role'] - 1] = 'student';
        row[map['scope'] - 1] = '';

        accounts.appendRow(padRow_(row, accounts.getLastColumn()));
        seenKeys[key] = true;

        var account = {
          id: id, name: name, className: className, track: 'standard',
          role: 'student', scope: ''
        };
        created.push({
          account: accountPublic_(account),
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

    return success_({ created: created, errors: errors });
  } finally {
    lock.releaseLock();
  }
}

/**
 * Администратор меняет данные ученика: ФИО, класс, пароль.
 * При смене ФИО/класса обновляется loginKey и scope родителей.
 */
function adminUpdateAccount_(body) {
  var caller = accountFromToken_(body.token);
  requireRole_(caller, ['admin']);

  var accountId = String(body.accountId || '').trim();
  if (!accountId) throwAppError_('BAD_REQUEST', 'Не выбран аккаунт.');

  var lock = LockService.getScriptLock();
  lock.waitLock(15000);

  try {
    var accounts = getOrCreateSheet_(SpreadsheetApp.getActiveSpreadsheet(), ACCOUNTS_SHEET);
    ensureHeaders_(accounts, ACCOUNT_HEADERS);
    var account = getAccountById_(accounts, accountId);
    if (!account) throwAppError_('NOT_FOUND', 'Аккаунт не найден.');

    var role = normalizeRole_(account.role);
    if (role !== 'student') {
      throwAppError_('FORBIDDEN', 'Этот метод предназначен для изменения данных ученика.');
    }

    var nextName = body.name !== undefined ? normalizeName_(body.name) : account.name;
    var nextClass = body.className !== undefined ? normalizeClassName_(body.className) : account.className;
    var newPassword = body.newPassword !== undefined ? String(body.newPassword || '') : '';
    var generatePwd = !!body.generatePassword;

    if (!nextName || nextName.length < 3) {
      throwAppError_('BAD_REQUEST', 'Укажите фамилию и имя (минимум 3 символа).');
    }
    if (!isValidClassName_(nextClass)) {
      throwAppError_('BAD_REQUEST', 'Некорректный класс. Используйте например «5 класс» или «5а».');
    }
    if (newPassword && newPassword.length < 6) {
      throwAppError_('BAD_REQUEST', 'Пароль должен быть не короче 6 символов.');
    }

    var oldKey = loginKey_(account.name, account.className);
    var newKey = loginKey_(nextName, nextClass);
    if (oldKey !== newKey) {
      var existing = getAccountByLoginKey_(accounts, newKey);
      if (existing && existing.id !== account.id) {
        throwAppError_('ACCOUNT_EXISTS', 'Аккаунт с таким именем и классом уже существует.');
      }
    }

    var map = headerMap_(accounts);
    var now = new Date();
    var credentials = null;

    accounts.getRange(account._row, map['name']).setValue(nextName);
    accounts.getRange(account._row, map['className']).setValue(nextClass);
    accounts.getRange(account._row, map['loginKey']).setValue(newKey);
    accounts.getRange(account._row, map['updatedAt']).setValue(now);

    if (generatePwd || newPassword) {
      var pwd = generatePwd ? generatePassword_() : newPassword;
      var salt = randomSalt_();
      accounts.getRange(account._row, map['salt']).setValue(salt);
      accounts.getRange(account._row, map['passwordHash']).setValue(hashPassword_(salt, pwd));
      credentials = { name: nextName, className: nextClass, password: pwd };
    }

    if (oldKey !== newKey) {
      updateParentScopesForClassChange_(accounts, map, oldKey, newKey);
    }

    var updated = {
      id: account.id, name: nextName, className: nextClass,
      track: account.track, role: role, scope: account.scope || ''
    };
    var res = { account: accountPublic_(updated) };
    if (credentials) res.credentials = credentials;
    return success_(res);
  } finally {
    lock.releaseLock();
  }
}

/**
 * Админ удаляет аккаунт и все привязки к нему:
 * результаты ученика и ключ ребёнка в scope родителей.
 */
function adminDeleteAccount_(body) {
  var caller = accountFromToken_(body.token);
  requireRole_(caller, ['admin']);

  var accountId = String(body.accountId || '').trim();
  if (!accountId) throwAppError_('BAD_REQUEST', 'Не выбран аккаунт.');

  var lock = LockService.getScriptLock();
  lock.waitLock(15000);

  try {
    var accounts = getOrCreateSheet_(SpreadsheetApp.getActiveSpreadsheet(), ACCOUNTS_SHEET);
    ensureHeaders_(accounts, ACCOUNT_HEADERS);
    var account = getAccountById_(accounts, accountId);
    if (!account) throwAppError_('NOT_FOUND', 'Аккаунт не найден.');

    var role = normalizeRole_(account.role);
    if (role === 'admin' && countAdmins_(accounts) <= 1) {
      throwAppError_('LAST_ADMIN', 'Нельзя удалить последнего администратора.');
    }

    var map = headerMap_(accounts);
    var parentLinks = role === 'student'
      ? removeChildLinksForDeletedAccount_(accounts, map, account)
      : 0;
    var results = deleteResultsForAccount_(account);
    var practiceFiles = deletePracticeFilesForAccount_(account);

    accounts.deleteRows(account._row, 1);

    return success_({
      account: accountPublic_(account),
      deleted: {
        results: results,
        parentLinks: parentLinks,
        practiceFiles: practiceFiles
      }
    });
  } finally {
    lock.releaseLock();
  }
}

/** Убирает ключ удалённого ученика из scope всех родителей. */
function removeChildLinksForDeletedAccount_(sheet, map, account) {
  var values = sheet.getDataRange().getValues();
  var now = new Date();
  var changed = 0;

  for (var i = 1; i < values.length; i++) {
    var acc = accountFromRow_(values[i], map, i + 1);
    if (normalizeRole_(acc.role) !== 'parent' || !acc.scope) continue;

    var keys = splitScope_(acc.scope);
    var kept = [];
    for (var j = 0; j < keys.length; j++) {
      if (!parentScopeMatches_([keys[j]], account.name, account.className)) {
        kept.push(keys[j]);
      }
    }
    if (kept.length === keys.length) continue;

    sheet.getRange(acc._row, map['scope']).setValue(kept.join(';'));
    sheet.getRange(acc._row, map['updatedAt']).setValue(now);
    changed++;
  }
  return changed;
}

/** Удаляет результаты аккаунта, включая старые строки без accountId. */
function deleteResultsForAccount_(account) {
  var sheet = getOrCreateSheet_(SpreadsheetApp.getActiveSpreadsheet(), RESULTS_SHEET);
  ensureHeaders_(sheet, RESULT_HEADERS);
  var map = headerMap_(sheet);
  var values = sheet.getDataRange().getValues();
  var rowsToDelete = [];
  var accountId = String(account.id || '');
  var name = normalizeName_(account.name).toLowerCase();
  var isStudent = normalizeRole_(account.role) === 'student';

  for (var i = 1; i < values.length; i++) {
    var row = values[i];
    var rowId = String(cell_(row, map, 'accountId') || '').trim();
    var belongs = false;

    if (accountId && rowId === accountId) {
      belongs = true;
    } else if (!rowId && isStudent) {
      belongs = normalizeName_(cell_(row, map, 'studentName')).toLowerCase() === name &&
        classEquivalent_(cell_(row, map, 'className'), account.className);
    }

    if (belongs) rowsToDelete.push(i + 1);
  }

  for (var j = rowsToDelete.length - 1; j >= 0; j--) {
    sheet.deleteRows(rowsToDelete[j], 1);
  }
  return rowsToDelete.length;
}

/**
 * Меняет класс/подкласс ученика. Доступно администратору и учителю.
 * Учитель может трогать только учеников из своего scope.
 */
function setStudentClass_(body) {
  var caller = accountFromToken_(body.token);
  requireRole_(caller, ['teacher', 'admin']);

  var accountId = String(body.accountId || '').trim();
  var className = normalizeClassName_(body.className);

  if (!accountId) {
    throwAppError_('BAD_REQUEST', 'Не выбран ученик.');
  }
  if (!isValidClassName_(className)) {
    throwAppError_('BAD_REQUEST', 'Некорректный класс. Используйте например «5 класс» или «5а».');
  }

  var lock = LockService.getScriptLock();
  lock.waitLock(15000);

  try {
    var accounts = getOrCreateSheet_(SpreadsheetApp.getActiveSpreadsheet(), ACCOUNTS_SHEET);
    ensureHeaders_(accounts, ACCOUNT_HEADERS);

    var account = getAccountById_(accounts, accountId);
    if (!account) {
      throwAppError_('NOT_FOUND', 'Аккаунт не найден.');
    }
    if (normalizeRole_(account.role) !== 'student') {
      throwAppError_('FORBIDDEN', 'Подкласс можно менять только у учеников.');
    }

    if (normalizeRole_(caller.role) === 'teacher') {
      var classes = splitScope_(caller.scope);
      if (!classListMatchesScope_(classes, account.className) ||
          !classListMatchesScope_(classes, className)) {
        throwAppError_('FORBIDDEN', 'Этот ученик или класс вне вашей области доступа.');
      }
    }

    var oldKey = loginKey_(account.name, account.className);
    var newKey = loginKey_(account.name, className);
    var existing = newKey === oldKey ? null : getAccountByLoginKey_(accounts, newKey);
    if (existing && existing.id !== account.id) {
      throwAppError_('ACCOUNT_EXISTS', 'Аккаунт с таким именем и классом уже существует.');
    }

    var map = headerMap_(accounts);
    accounts.getRange(account._row, map['className']).setValue(className);
    accounts.getRange(account._row, map['loginKey']).setValue(newKey);
    accounts.getRange(account._row, map['updatedAt']).setValue(new Date());

    if (oldKey !== newKey) {
      updateParentScopesForClassChange_(accounts, map, oldKey, newKey);
    }

    account.className = className;
    return success_({ account: accountPublic_(account) });
  } finally {
    lock.releaseLock();
  }
}

/** После смены класса обновляем ключи ребёнка в scope родителей. */
function updateParentScopesForClassChange_(sheet, map, oldKey, newKey) {
  var values = sheet.getDataRange().getValues();
  var now = new Date();

  for (var i = 1; i < values.length; i++) {
    var acc = accountFromRow_(values[i], map, i + 1);
    if (normalizeRole_(acc.role) !== 'parent' || !acc.scope) continue;

    var keys = splitScope_(acc.scope);
    var changed = false;
    for (var j = 0; j < keys.length; j++) {
      if (keys[j] === oldKey) {
        keys[j] = newKey;
        changed = true;
      }
    }
    if (!changed) continue;

    sheet.getRange(acc._row, map['scope']).setValue(keys.join(';'));
    sheet.getRange(acc._row, map['updatedAt']).setValue(now);
  }
}

/**
 * Результаты для учителя, родителя или администратора.
 * Учитель видит только классы из своего scope, родитель — только
 * привязанных детей, администратор — все результаты.
 */
function viewResults_(body) {
  var caller = accountFromToken_(body.token);
  var role = requireRole_(caller, ['teacher', 'parent', 'admin']);

  var classes = [];
  var childKeys = [];

  if (role === 'teacher') {
    classes = splitScope_(caller.scope);
  } else if (role === 'parent') {
    childKeys = splitScope_(caller.scope);
  }

  if ((role === 'teacher' && !classes.length) || (role === 'parent' && !childKeys.length)) {
    return success_({
      students: [], results: [],
      scope: { classes: classes, childKeys: childKeys }
    });
  }

  var sheet = getOrCreateSheet_(SpreadsheetApp.getActiveSpreadsheet(), RESULTS_SHEET);
  ensureHeaders_(sheet, RESULT_HEADERS);
  var map = headerMap_(sheet);
  var values = sheet.getDataRange().getValues();

  var accounts = getOrCreateSheet_(SpreadsheetApp.getActiveSpreadsheet(), ACCOUNTS_SHEET);
  ensureHeaders_(accounts, ACCOUNT_HEADERS);
  var accMap = headerMap_(accounts);
  var accValues = accounts.getDataRange().getValues();
  var accountById = {};
  var accountByKey = {};

  for (var a = 1; a < accValues.length; a++) {
    var acc = accountFromRow_(accValues[a], accMap, a + 1);
    if (!acc.id) continue;
    accountById[acc.id] = acc;
    accountByKey[loginKey_(acc.name, acc.className)] = acc;
  }

  var results = [];

  for (var i = 1; i < values.length; i++) {
    var row = values[i];
    var rowAccountId = String(cell_(row, map, 'accountId') || '').trim();
    var studentName = String(cell_(row, map, 'studentName') || '').trim();
    var className = String(cell_(row, map, 'className') || '').trim();
    var rowKey = loginKey_(studentName, className);
    var accForRow = accountById[rowAccountId] || accountByKey[rowKey] || null;

    // Служебные аккаунты не являются учениками и в отчёты не попадают.
    if (accForRow && normalizeRole_(accForRow.role) !== 'student') continue;

    // Для строк с привязанным аккаунтом используем текущий класс ученика:
    // после перехода с «5 класс» на «5а» вся история остаётся в одном подклассе.
    var effectiveName = accForRow ? accForRow.name : studentName;
    var effectiveClass = accForRow ? accForRow.className : className;

    var allowed = false;
    if (role === 'admin') {
      allowed = true;
    } else if (role === 'teacher') {
      allowed = classListMatchesScope_(classes, effectiveClass);
    } else if (role === 'parent') {
      allowed = parentScopeMatches_(childKeys, effectiveName, effectiveClass) ||
        childKeys.indexOf(rowKey) !== -1;
    }
    if (!allowed) continue;

    var tsRaw = cell_(row, map, 'timestamp');
    var ts = tsRaw instanceof Date ? tsRaw.toISOString() : String(tsRaw || '');
    var tsMs = ts ? new Date(ts).getTime() : 0;

    results.push({
      accountId: rowAccountId || (accForRow ? accForRow.id : ''),
      studentName: effectiveName,
      className: effectiveClass,
      lesson: String(cell_(row, map, 'lesson') || ''),
      variant: String(cell_(row, map, 'variant') || ''),
      score: toNumber_(cell_(row, map, 'score')),
      maxScore: toNumber_(cell_(row, map, 'maxScore')),
      grade: toNumber_(cell_(row, map, 'grade')),
      workType: String(cell_(row, map, 'workType') || ''),
      details: String(cell_(row, map, 'details') || ''),
      timestamp: ts,
      _tsMs: isFinite(tsMs) ? tsMs : 0
    });
  }

  results.sort(function (a, b) { return b._tsMs - a._tsMs; });
  results = results.slice(0, 2000);

  var byStudent = {};
  results.forEach(function (r) {
    var key = r.accountId || loginKey_(r.studentName, r.className);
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

    var s = byStudent[key];
    s.results.push(r);

    var lessonKey = r.lesson || 'Без урока';
    var pct = r.maxScore ? Math.round(r.score / r.maxScore * 100) : 0;
    var prev = s.bestByLesson[lessonKey];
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

  var students = Object.keys(byStudent).map(function (key) {
    var s = byStudent[key];
    var best = Object.keys(s.bestByLesson).map(function (k) {
      var b = s.bestByLesson[k];
      delete b._tsMs;
      return b;
    });
    var sum = 0;
    best.forEach(function (b) { sum += b.pct; });

    var out = {
      key: s.key,
      accountId: s.accountId,
      name: s.name,
      className: s.className,
      avgPct: best.length ? Math.round(sum / best.length) : 0,
      lessonsCount: best.length,
      resultsCount: s.results.length,
      lastActive: s.results.length ? s.results[0].timestamp : '',
      lessons: best,
      results: s.results.slice(0, 30)
    };
    return out;
  });

  students.sort(function (a, b) {
    return String(a.className).localeCompare(String(b.className), 'ru') ||
      String(a.name).localeCompare(String(b.name), 'ru');
  });

  results.forEach(function (r) { delete r._tsMs; });

  return success_({
    students: students,
    results: results,
    scope: { classes: classes, childKeys: childKeys }
  });
}

/* ============================================================
   ФАЙЛЫ ПРАКТИЧЕСКИХ РАБОТ
   Файл лежит в Google Drive, в листе — только метаданные и оценка.
   ============================================================ */

function practiceExtension_(name) {
  var lower = String(name || '').toLowerCase();
  for (var i = 0; i < PRACTICE_EXTENSIONS.length; i++) {
    var ext = PRACTICE_EXTENSIONS[i];
    if (lower.slice(-ext.length) === ext) return ext;
  }
  return '';
}

function safePracticeName_(name) {
  var clean = String(name || 'file')
    .replace(/[\/\\:*?"<>|\r\n\t]/g, '_')
    .replace(/\s+/g, '_')
    .slice(0, 180);
  return clean || 'file';
}

function getOrCreatePracticeFolder_() {
  var folders = DriveApp.getFoldersByName(PRACTICE_FOLDER);
  if (folders.hasNext()) return folders.next();
  return DriveApp.getRootFolder().createFolder(PRACTICE_FOLDER);
}

function practiceSheet_() {
  var sheet = getOrCreateSheet_(SpreadsheetApp.getActiveSpreadsheet(), PRACTICE_SHEET);
  ensureHeaders_(sheet, PRACTICE_HEADERS);
  return sheet;
}

function practiceRowObject_(row, map) {
  var raw = cell_(row, map, 'timestamp');
  var ts = raw instanceof Date ? raw.toISOString() : String(raw || '');
  return {
    id: String(cell_(row, map, 'id') || ''),
    accountId: String(cell_(row, map, 'accountId') || ''),
    studentName: String(cell_(row, map, 'studentName') || ''),
    className: String(cell_(row, map, 'className') || ''),
    lesson: String(cell_(row, map, 'lesson') || ''),
    workType: String(cell_(row, map, 'workType') || ''),
    label: String(cell_(row, map, 'label') || ''),
    fileName: String(cell_(row, map, 'fileName') || ''),
    mimeType: String(cell_(row, map, 'mimeType') || ''),
    size: toNumber_(cell_(row, map, 'size')),
    score: toNumber_(cell_(row, map, 'score')),
    maxScore: toNumber_(cell_(row, map, 'maxScore')),
    grade: toNumber_(cell_(row, map, 'grade')),
    comment: String(cell_(row, map, 'comment') || ''),
    reviewerId: String(cell_(row, map, 'reviewerId') || ''),
    reviewedAt: String(cell_(row, map, 'reviewedAt') || ''),
    timestamp: ts
  };
}

function findPracticeRow_(sheet, id) {
  var map = headerMap_(sheet);
  var values = sheet.getDataRange().getValues();
  var target = String(id || '').trim();
  if (!target) return null;

  for (var i = 1; i < values.length; i++) {
    if (String(cell_(values[i], map, 'id') || '').trim() === target) {
      return {
        map: map,
        values: values,
        row: values[i],
        index: i,
        number: i + 1
      };
    }
  }
  return null;
}

function practiceAccounts_() {
  var accounts = getOrCreateSheet_(SpreadsheetApp.getActiveSpreadsheet(), ACCOUNTS_SHEET);
  ensureHeaders_(accounts, ACCOUNT_HEADERS);
  var map = headerMap_(accounts);
  var values = accounts.getDataRange().getValues();
  var byId = {};
  var byKey = {};

  for (var i = 1; i < values.length; i++) {
    var acc = accountFromRow_(values[i], map, i + 1);
    if (!acc.id) continue;
    byId[acc.id] = acc;
    byKey[loginKey_(acc.name, acc.className)] = acc;
  }
  return { byId: byId, byKey: byKey };
}

function practiceAllowed_(caller, role, classes, childKeys, row, map, accs) {
  if (role === 'admin') return true;

  var accountId = String(cell_(row, map, 'accountId') || '').trim();
  var name = String(cell_(row, map, 'studentName') || '').trim();
  var className = String(cell_(row, map, 'className') || '').trim();
  var key = loginKey_(name, className);
  var acc = accs.byId[accountId] || accs.byKey[key] || null;

  if (acc && normalizeRole_(acc.role) !== 'student') return false;
  var effectiveName = acc ? acc.name : name;
  var effectiveClass = acc ? acc.className : className;

  if (role === 'student') {
    return accountId === caller.id ||
      (!accountId && key === loginKey_(caller.name, caller.className));
  }
  if (role === 'teacher') return classListMatchesScope_(classes, effectiveClass);
  if (role === 'parent') {
    return parentScopeMatches_(childKeys, effectiveName, effectiveClass) ||
      childKeys.indexOf(key) !== -1;
  }
  return false;
}

/** Ученик прикрепляет ODF-файл. Повтор той же заявки не создаёт дубль. */
function submitPracticeFile_(body) {
  var account = accountFromToken_(body.token);
  requireRole_(account, ['student']);

  var id = String(body.submissionId || body.clientId || '').trim() || Utilities.getUuid();
  id = id.slice(0, 120);
  var fileName = String(body.fileName || '').trim();
  if (!fileName) throwAppError_('BAD_FILE', 'Файл не выбран.');
  if (!practiceExtension_(fileName)) {
    throwAppError_('BAD_FILE', 'Можно прикреплять только ODF-файлы: .odt, .ods, .odp, .odf.');
  }

  var encoded = String(body.data || '').replace(/\s/g, '');
  var bytes;
  try {
    bytes = Utilities.base64Decode(encoded);
  } catch (e) {
    throwAppError_('BAD_FILE', 'Не удалось прочитать файл. Попробуйте выбрать его заново.');
  }
  if (!bytes.length || bytes.length > MAX_PRACTICE_FILE) {
    throwAppError_('FILE_TOO_LARGE',
      'Файл должен быть не пустым и не больше 2 МБ.');
  }

  var lock = LockService.getScriptLock();
  lock.waitLock(15000);

  try {
    var sheet = practiceSheet_();
    var existing = findPracticeRow_(sheet, id);
    if (existing) {
      return success_({
        row: existing.number,
        submission: practiceRowObject_(existing.row, existing.map)
      });
    }

    var folder = getOrCreatePracticeFolder_();
    var safeName = safePracticeName_(fileName);
    var storedName = id + '_' + safeName;
    var mimeType = String(body.mimeType || 'application/octet-stream').slice(0, 100);
    var blob = Utilities.newBlob(bytes, mimeType, storedName);
    var file = folder.createFile(blob);

    var row = {
      id: id,
      timestamp: new Date(),
      accountId: account.id,
      studentName: account.name,
      className: account.className,
      lesson: String(body.lesson || '').slice(0, 200),
      workType: String(body.workType || 'practice').slice(0, 50),
      label: String(body.label || '').slice(0, 80),
      fileName: safeName,
      mimeType: mimeType,
      size: bytes.length,
      storageRef: file.getId(),
      score: 0,
      maxScore: 0,
      grade: 0,
      comment: '',
      reviewerId: '',
      reviewedAt: ''
    };

    var rowNumber = appendByHeaders_(sheet, row);
    var written = sheet.getRange(rowNumber, 1, 1, sheet.getLastColumn()).getValues()[0];
    return success_({
      row: rowNumber,
      submission: practiceRowObject_(written, headerMap_(sheet))
    });
  } finally {
    lock.releaseLock();
  }
}

/** Список сданных файлов с той же проверкой scope, что и viewResults_. */
function viewPracticeFiles_(body) {
  var caller = accountFromToken_(body.token);
  var role = requireRole_(caller, ['student', 'teacher', 'parent', 'admin']);

  var classes = [];
  var childKeys = [];
  if (role === 'teacher') classes = splitScope_(caller.scope);
  if (role === 'parent') childKeys = splitScope_(caller.scope);

  if ((role === 'teacher' && !classes.length) ||
      (role === 'parent' && !childKeys.length)) {
    return success_({
      submissions: [],
      scope: { classes: classes, childKeys: childKeys }
    });
  }

  var sheet = practiceSheet_();
  var map = headerMap_(sheet);
  var values = sheet.getDataRange().getValues();
  var accs = practiceAccounts_();
  var submissions = [];

  for (var i = 1; i < values.length; i++) {
    if (!practiceAllowed_(caller, role, classes, childKeys, values[i], map, accs)) continue;
    var out = practiceRowObject_(values[i], map);
    var ts = out.timestamp ? new Date(out.timestamp).getTime() : 0;
    out._tsMs = isFinite(ts) ? ts : 0;
    submissions.push(out);
  }

  submissions.sort(function (a, b) { return b._tsMs - a._tsMs; });
  submissions = submissions.slice(0, 1000);
  submissions.forEach(function (s) { delete s._tsMs; });

  return success_({
    submissions: submissions,
    scope: { classes: classes, childKeys: childKeys }
  });
}

/** Скачивание файла только после проверки прав на строку. */
function getPracticeFile_(body) {
  var caller = accountFromToken_(body.token);
  var role = requireRole_(caller, ['student', 'teacher', 'parent', 'admin']);
  var id = String(body.submissionId || '').trim();
  if (!id) throwAppError_('BAD_REQUEST', 'Не выбран файл.');

  var sheet = practiceSheet_();
  var found = findPracticeRow_(sheet, id);
  if (!found) throwAppError_('NOT_FOUND', 'Файл не найден.');

  var accs = practiceAccounts_();
  var classes = role === 'teacher' ? splitScope_(caller.scope) : [];
  var childKeys = role === 'parent' ? splitScope_(caller.scope) : [];
  if (!practiceAllowed_(caller, role, classes, childKeys, found.row, found.map, accs)) {
    throwAppError_('FORBIDDEN', 'Нет доступа к этому файлу.');
  }

  var fileId = String(cell_(found.row, found.map, 'storageRef') || '').trim();
  if (!fileId) throwAppError_('NOT_FOUND', 'Файл не найден.');

  var bytes;
  try {
    bytes = DriveApp.getFileById(fileId).getBlob().getBytes();
  } catch (e) {
    throwAppError_('NOT_FOUND', 'Файл был удалён из хранилища.');
  }
  if (bytes.length > MAX_PRACTICE_FILE) {
    throwAppError_('FILE_TOO_LARGE', 'Файл слишком большой для скачивания через API.');
  }

  return success_({
    fileName: String(cell_(found.row, found.map, 'fileName') || 'practice-file'),
    mimeType: String(cell_(found.row, found.map, 'mimeType') || 'application/octet-stream'),
    size: bytes.length,
    data: Utilities.base64Encode(bytes),
    submission: practiceRowObject_(found.row, found.map)
  });
}

/** Учитель или админ ставит баллы, оценку и комментарий. */
function gradePracticeFile_(body) {
  var caller = accountFromToken_(body.token);
  var role = requireRole_(caller, ['teacher', 'admin']);
  var id = String(body.submissionId || '').trim();
  if (!id) throwAppError_('BAD_REQUEST', 'Не выбран файл.');

  var score = toNumber_(body.score);
  var maxScore = toNumber_(body.maxScore);
  if (maxScore <= 0) throwAppError_('BAD_REQUEST', 'Укажите максимальный балл.');
  if (score < 0 || score > maxScore) {
    throwAppError_('BAD_REQUEST', 'Балл должен быть от 0 до ' + maxScore + '.');
  }
  var grade = normalizeGrade_(body.grade, score, maxScore);
  var comment = String(body.comment || '').slice(0, 500);

  var lock = LockService.getScriptLock();
  lock.waitLock(15000);

  try {
    var sheet = practiceSheet_();
    var found = findPracticeRow_(sheet, id);
    if (!found) throwAppError_('NOT_FOUND', 'Файл не найден.');

    var accs = practiceAccounts_();
    var classes = role === 'teacher' ? splitScope_(caller.scope) : [];
    if (!practiceAllowed_(caller, role, classes, [], found.row, found.map, accs)) {
      throwAppError_('FORBIDDEN', 'Этот ученик вне вашей области доступа.');
    }

    var now = new Date();
    found.row[found.map['score'] - 1] = score;
    found.row[found.map['maxScore'] - 1] = maxScore;
    found.row[found.map['grade'] - 1] = grade;
    found.row[found.map['comment'] - 1] = comment;
    found.row[found.map['reviewerId'] - 1] = caller.id;
    found.row[found.map['reviewedAt'] - 1] = now;

    sheet.getRange(found.number, 1, 1, sheet.getLastColumn())
      .setValues([padRow_(found.row, sheet.getLastColumn())]);

    return success_({
      row: found.number,
      submission: practiceRowObject_(found.row, found.map)
    });
  } finally {
    lock.releaseLock();
  }
}

/** Удаляет сданные файлы вместе с аккаунтом. */
function deletePracticeFilesForAccount_(account) {
  var sheet = practiceSheet_();
  var map = headerMap_(sheet);
  var values = sheet.getDataRange().getValues();
  var key = loginKey_(account.name, account.className);
  var rowsToDelete = [];

  for (var i = values.length - 1; i >= 1; i--) {
    var accountId = String(cell_(values[i], map, 'accountId') || '').trim();
    var belongs = accountId
      ? accountId === account.id
      : loginKey_(cell_(values[i], map, 'studentName'),
        cell_(values[i], map, 'className')) === key;
    if (!belongs) continue;

    var fileId = String(cell_(values[i], map, 'storageRef') || '').trim();
    if (fileId) {
      try { DriveApp.getFileById(fileId).setTrashed(true); } catch (e) { /* ignore */ }
    }
    rowsToDelete.push(i + 1);
  }

  rowsToDelete.forEach(function (row) { sheet.deleteRow(row); });
  return rowsToDelete.length;
}

/**
 * Старый POST без action: просто дописать строку в лист результатов.
 * Формат ответа сохранён для обратной совместимости.
 */
function legacySave_(body) {
  var row = {
    timestamp: new Date(),
    accountId: '',
    studentName: normalizeName_(body.studentName),
    className: String(body.className || '').trim(),
    lesson: String(body.lesson || ''),
    variant: String(body.variant || ''),
    score: toNumber_(body.score),
    maxScore: toNumber_(body.maxScore),
    grade: normalizeGrade_(body.grade, toNumber_(body.score), toNumber_(body.maxScore)),
    workType: String(body.workType || 'test')
  };

  var lock = LockService.getScriptLock();
  lock.waitLock(15000);

  try {
    var sheet = getOrCreateSheet_(SpreadsheetApp.getActiveSpreadsheet(), RESULTS_SHEET);
    ensureHeaders_(sheet, RESULT_HEADERS);
    var rowNumber = appendByHeaders_(sheet, row);
    return {
      result: 'success',
      ok: true,
      row: rowNumber
    };
  } finally {
    lock.releaseLock();
  }
}

/* ============================================================
   ТОКЕНЫ
   ============================================================ */

function issueToken_(accountId) {
  var payload = {
    sub: accountId,
    exp: Date.now() + TOKEN_TTL_MS
  };
  var payloadB64 = Utilities.base64EncodeWebSafe(JSON.stringify(payload));
  var signature = Utilities.base64EncodeWebSafe(
    Utilities.computeHmacSha256Signature(payloadB64, getSecret_())
  );
  return payloadB64 + '.' + signature;
}

function verifyToken_(token) {
  var raw = String(token || '');
  var parts = raw.split('.');
  if (parts.length !== 2) {
    throwAppError_('AUTH_REQUIRED', 'Нужно войти в аккаунт.');
  }

  var expected = Utilities.base64EncodeWebSafe(
    Utilities.computeHmacSha256Signature(parts[0], getSecret_())
  );

  if (expected !== parts[1]) {
    throwAppError_('AUTH_REQUIRED', 'Сессия повреждена. Войдите заново.');
  }

  var payload;
  try {
    payload = JSON.parse(
      Utilities.newBlob(Utilities.base64DecodeWebSafe(parts[0])).getDataAsString()
    );
  } catch (e) {
    throwAppError_('AUTH_REQUIRED', 'Сессия повреждена. Войдите заново.');
  }

  if (!payload || !payload.sub || !payload.exp) {
    throwAppError_('AUTH_REQUIRED', 'Сессия повреждена. Войдите заново.');
  }

  if (Date.now() > Number(payload.exp)) {
    throwAppError_('TOKEN_EXPIRED', 'Сессия истекла. Войдите заново.');
  }

  return payload;
}

function accountFromToken_(token) {
  var payload = verifyToken_(token);
  var accounts = getOrCreateSheet_(SpreadsheetApp.getActiveSpreadsheet(), ACCOUNTS_SHEET);
  ensureHeaders_(accounts, ACCOUNT_HEADERS);

  var account = getAccountById_(accounts, payload.sub);
  if (!account) {
    throwAppError_('AUTH_REQUIRED', 'Аккаунт не найден. Войдите заново.');
  }
  return account;
}

/* ============================================================
   АККАУНТЫ
   ============================================================ */

function getAccountByLoginKey_(sheet, key) {
  var map = headerMap_(sheet);
  var values = sheet.getDataRange().getValues();

  for (var i = 1; i < values.length; i++) {
    var row = values[i];
    if (String(cell_(row, map, 'loginKey') || '').trim() === key) {
      return accountFromRow_(row, map, i + 1);
    }
  }
  return null;
}

/**
 * Пункт списка классов в форме входа может обозначать не класс, а роль:
 * «Администратор», «Учитель», «Родитель». Принимаем и старые варианты
 * («Администрация», «Учителя», «Родители»), и латинские названия ролей.
 * Для обычного класса возвращаем пустую строку.
 */
function roleFromClassLabel_(className) {
  var label = String(className || '').trim().toLowerCase().replace(/\s+/g, ' ');

  if (label === 'администратор' || label === 'администрация' ||
      label === 'админ' || label === 'admin') {
    return 'admin';
  }
  if (label === 'учитель' || label === 'учителя' ||
      label === 'педагог' || label === 'teacher') {
    return 'teacher';
  }
  if (label === 'родитель' || label === 'родители' || label === 'parent') {
    return 'parent';
  }
  return '';
}

/** Ищет аккаунты с указанным именем и ролью (вход по роли, а не по классу). */
function findAccountsByNameAndRole_(sheet, name, role) {
  var map = headerMap_(sheet);
  var values = sheet.getDataRange().getValues();
  var found = [];

  for (var i = 1; i < values.length; i++) {
    var row = values[i];
    if (normalizeName_(cell_(row, map, 'name')) !== name) continue;
    if (normalizeRole_(cell_(row, map, 'role')) !== role) continue;
    found.push(accountFromRow_(row, map, i + 1));
  }
  return found;
}

function getAccountById_(sheet, id) {
  var map = headerMap_(sheet);
  var values = sheet.getDataRange().getValues();

  for (var i = 1; i < values.length; i++) {
    var row = values[i];
    if (String(cell_(row, map, 'id') || '').trim() === String(id)) {
      return accountFromRow_(row, map, i + 1);
    }
  }
  return null;
}

function accountFromRow_(row, map, rowNumber) {
  return {
    id: String(cell_(row, map, 'id') || '').trim(),
    name: String(cell_(row, map, 'name') || ''),
    className: String(cell_(row, map, 'className') || ''),
    track: String(cell_(row, map, 'track') || 'standard'),
    salt: String(cell_(row, map, 'salt') || ''),
    passwordHash: String(cell_(row, map, 'passwordHash') || ''),
    role: normalizeRole_(cell_(row, map, 'role')),
    scope: sanitizeScope_(cell_(row, map, 'scope')),
    _row: rowNumber
  };
}

function updateAccountTrack_(sheet, account, track) {
  var map = headerMap_(sheet);
  sheet.getRange(account._row, map['track']).setValue(track);
  sheet.getRange(account._row, map['updatedAt']).setValue(new Date());
}

/* ============================================================
   ХЕШИРОВАНИЕ ПАРОЛЕЙ
   ============================================================ */

function randomSalt_() {
  return Utilities.getUuid().replace(/-/g, '') + Utilities.getUuid().replace(/-/g, '');
}

/**
 * Генерирует читаемый пароль для выдачи ученику.
 * Формат: Slg9-Slg3-Slg7 — латиница, цифры, без похожих символов.
 */
function generatePassword_() {
  var syllables = [
    'ba','be','bi','bo','bu','da','de','di','do','du','fa','fe','fi','fo','fu',
    'ga','ge','gi','go','gu','ka','ke','ki','ko','ku','la','le','li','lo','lu',
    'ma','me','mi','mo','mu','na','ne','ni','no','nu','pa','pe','pi','po','pu',
    'ra','re','ri','ro','ru','sa','se','si','so','su','ta','te','ti','to','tu',
    'va','ve','vi','vo','vu','za','ze','zi','zo','zu'
  ];
  var digits = '23456789';
  function pick(arr) { return arr[Math.floor(Math.random() * arr.length)]; }
  function pickDigit() { return digits.charAt(Math.floor(Math.random() * digits.length)); }
  var parts = [];
  for (var i = 0; i < 3; i++) {
    var s = pick(syllables);
    parts.push(s.charAt(0).toUpperCase() + s.slice(1) + pickDigit());
  }
  return parts.join('-');
}

function hashPassword_(salt, password) {
  var digest = Utilities.computeDigest(
    Utilities.DigestAlgorithm.SHA_256,
    String(salt) + String(password),
    Utilities.Charset.UTF_8
  );
  var hex = '';
  for (var i = 0; i < digest.length; i++) {
    var b = digest[i] & 0xff;
    hex += (b < 16 ? '0' : '') + b.toString(16);
  }
  return hex;
}

function getSecret_() {
  var props = PropertiesService.getScriptProperties();
  var secret = props.getProperty(PROP_SECRET);
  if (!secret) {
    secret = Utilities.getUuid() + Utilities.getUuid() + Utilities.getUuid();
    props.setProperty(PROP_SECRET, secret);
  }
  return secret;
}

/* ============================================================
   ВСПОМОГАТЕЛЬНОЕ
   ============================================================ */

function parseBody_(e) {
  if (!e) return {};

  var raw = e.postData && e.postData.contents ? e.postData.contents : '';
  if (raw) {
    try {
      return JSON.parse(raw);
    } catch (err) {
      // Ниже попробуем параметры формы.
    }
  }

  if (e.parameter && Object.keys(e.parameter).length) {
    return e.parameter;
  }

  throwAppError_('BAD_REQUEST', 'Пустой или некорректный запрос.');
}

function normalizeName_(value) {
  return String(value || '').trim().replace(/\s+/g, ' ');
}

function normalizeTrack_(value) {
  var track = String(value || '').trim().toLowerCase();
  return track === 'ege' ? 'ege' : 'standard';
}

/**
 * Приводит название класса к каноническому виду.
 * «5 а», «5-а», «5А» → «5а»; «5 класс» остаётся «5 класс».
 * Служебные метки («Учитель», «Администрация») не трогаем.
 */
function normalizeClassName_(value) {
  var text = String(value || '').trim().replace(/\s+/g, ' ');
  var withLetter = /^(\d{1,2})\s*(?:класс)?\s*[-]?\s*([а-яa-z])\s*$/i.exec(text);
  if (withLetter) {
    return withLetter[1] + withLetter[2].toLowerCase();
  }
  var base = /^(\d{1,2})\s*класс$/i.exec(text);
  if (base) {
    return base[1] + ' класс';
  }
  return text;
}

/** «5а» → «5 класс». Базовый класс используется для каталога и scope. */
function baseClass_(className) {
  var text = normalizeClassName_(className);
  var m = /^(\d{1,2})(?: класс|[а-яa-z])$/i.exec(text);
  return m ? m[1] + ' класс' : text;
}

function isValidClassName_(className) {
  return /^\d{1,2}(?: класс|[а-яa-z])$/i.test(normalizeClassName_(className));
}

/**
 * Элемент scope считает класс подходящим, если он совпадает точно
 * («5а») либо является базовым для него («5 класс» включает 5а, 5б…).
 */
function classMatchesScope_(className, scopePart) {
  var exact = normalizeClassName_(className).toLowerCase() ===
    normalizeClassName_(scopePart).toLowerCase();
  var covered = baseClass_(className).toLowerCase() ===
    normalizeClassName_(scopePart).toLowerCase();
  return exact || covered;
}

function classListMatchesScope_(classes, className) {
  for (var i = 0; i < classes.length; i++) {
    if (classMatchesScope_(className, classes[i])) return true;
  }
  return false;
}

/** Два класса считаются одним ученическим потоком (для старых строк без accountId). */
function classEquivalent_(left, right) {
  return normalizeClassName_(left).toLowerCase() === normalizeClassName_(right).toLowerCase() ||
    baseClass_(left).toLowerCase() === baseClass_(right).toLowerCase();
}

/** Ключ ребёнка в scope родителя («имя|класс») с учётом смены подкласса. */
function parentScopeMatches_(childKeys, name, className) {
  var person = normalizeName_(name).toLowerCase();

  for (var i = 0; i < childKeys.length; i++) {
    var key = String(childKeys[i] || '');
    var bar = key.indexOf('|');
    if (bar === -1) continue;
    if (normalizeName_(key.slice(0, bar)).toLowerCase() === person &&
        classEquivalent_(key.slice(bar + 1), className)) {
      return true;
    }
  }
  return false;
}

function loginKey_(name, className) {
  return (normalizeName_(name) + '|' + normalizeClassName_(className)).toLowerCase();
}

function validateRegistration_(name, className, password) {
  if (name.length < 3) {
    throwAppError_('BAD_REQUEST', 'Введите фамилию и имя (минимум 3 символа).');
  }
  if (!className) {
    throwAppError_('BAD_REQUEST', 'Выберите класс.');
  }
  if (password.length < 6) {
    throwAppError_('BAD_REQUEST', 'Пароль должен быть не короче 6 символов.');
  }
}

function toNumber_(value) {
  var n = Number(value);
  return isFinite(n) ? n : 0;
}

function normalizeGrade_(grade, score, maxScore) {
  var g = Number(grade);
  if (!isFinite(g) || g < 2 || g > 5) {
    var pct = maxScore ? score / maxScore * 100 : 0;
    if (pct >= 85) g = 5;
    else if (pct >= 65) g = 4;
    else if (pct >= 45) g = 3;
    else g = 2;
  }
  return Math.round(g);
}

function getOrCreateSheet_(ss, name) {
  var sheet = ss.getSheetByName(name);
  if (!sheet) {
    sheet = ss.insertSheet(name);
  }
  return sheet;
}

function ensureHeaders_(sheet, required) {
  var lastCol = sheet.getLastColumn();
  var headers = [];
  if (lastCol) {
    headers = sheet.getRange(1, 1, 1, lastCol).getValues()[0]
      .map(function (h) { return String(h || '').trim(); });
  }

  var missing = required.filter(function (h) { return headers.indexOf(h) === -1; });
  if (missing.length) {
    sheet.getRange(1, lastCol ? lastCol + 1 : 1, 1, missing.length).setValues([missing]);

    // Убедимся, что запись действительно дошла до таблицы.
    var check = sheet.getRange(1, 1, 1, sheet.getLastColumn()).getValues()[0]
      .map(function (h) { return String(h || '').trim(); });
    var stillMissing = required.filter(function (h) { return check.indexOf(h) === -1; });
    if (stillMissing.length) {
      throw new Error('Не удалось записать заголовки [' + stillMissing.join(', ') +
        '] на лист "' + sheet.getName() +
        '". Проверьте, что у вас есть права «Редактор» на эту таблицу.');
    }
  }

  // Закрепление строки — только косметика. Если оно запрещено, не срываем setup().
  try {
    sheet.setFrozenRows(1);
  } catch (e) {
    Logger.log('Предупреждение: не удалось закрепить строку на листе "' + sheet.getName() +
      '": ' + (e && e.message ? e.message : String(e)) + '. На данные это не влияет.');
  }
}

function headerMap_(sheet) {
  var lastCol = sheet.getLastColumn();
  var map = {};
  if (!lastCol) return map;

  var headers = sheet.getRange(1, 1, 1, lastCol).getValues()[0];
  for (var i = 0; i < headers.length; i++) {
    var key = String(headers[i] || '').trim();
    if (key) map[key] = i + 1;
  }
  return map;
}

function appendByHeaders_(sheet, values) {
  var map = headerMap_(sheet);
  var width = sheet.getLastColumn();
  var row = [];

  for (var i = 0; i < width; i++) row.push('');

  Object.keys(values).forEach(function (key) {
    if (map[key]) row[map[key] - 1] = values[key];
  });

  sheet.appendRow(row);
  return sheet.getLastRow();
}

function cell_(row, map, name) {
  var index = map[name];
  if (!index) return '';
  return row[index - 1];
}

function padRow_(row, width) {
  var out = [];
  for (var i = 0; i < width; i++) {
    out.push(row[i] === undefined ? '' : row[i]);
  }
  return out;
}

function success_(extra) {
  var result = {
    ok: true,
    result: 'success'
  };
  Object.keys(extra || {}).forEach(function (key) {
    result[key] = extra[key];
  });
  return result;
}

function error_(code, message) {
  return {
    ok: false,
    result: 'error',
    error: code,
    message: message
  };
}

function throwAppError_(code, message) {
  var err = new Error(message);
  err.code = code;
  throw err;
}

function json_(obj) {
  return ContentService
    .createTextOutput(JSON.stringify(obj))
    .setMimeType(ContentService.MimeType.JSON);
}

/* ============================================================
   ДИАГНОСТИКА (только чтение, ничего не меняет в таблице)

   Запустите diagnoseSetup_() в редакторе Apps Script и скопируйте
   вывод из View -> Logs. Он покажет, к какой таблице реально
   привязан скрипт, под какой учётной записью он выполняется
   и есть ли защита листов/диапазонов.
   ============================================================ */
function diagnoseSetup_() {
  var lines = [];
  function p(k, v) { lines.push(k + ': ' + v); }

  try {
    var ss = SpreadsheetApp.getActiveSpreadsheet();
    p('spreadsheet', ss ? ss.getName() + ' | id=' + ss.getId() + ' | ' + ss.getUrl() : 'NULL');
    p('effectiveUser', Session.getEffectiveUser().getEmail());
    try { p('activeUser', Session.getActiveUser().getEmail() || '(empty)'); }
    catch (e) { p('activeUserError', e.message); }
    try { p('owner', DriveApp.getFileById(ss.getId()).getOwner().getEmail()); }
    catch (e) { p('ownerError', e.message); }

    p('sheets', ss ? ss.getSheets().map(function (s) { return s.getName(); }).join(' | ') : '-');

    ['Лист1', 'Аккаунты'].forEach(function (name) {
      var sh = ss && ss.getSheetByName(name);
      if (!sh) { p(name, 'MISSING'); return; }

      p(name + '.frozenRows', sh.getFrozenRows());
      p(name + '.lastRow', sh.getLastRow());
      p(name + '.lastCol', sh.getLastColumn());
      p(name + '.headers', JSON.stringify(
        sh.getRange(1, 1, 1, Math.max(1, sh.getLastColumn())).getValues()[0]
      ));

      var sheetProt = sh.getProtections(SpreadsheetApp.ProtectionType.SHEET);
      p(name + '.sheetProtection', sheetProt.length
        ? sheetProt.map(function (pr) {
            return pr.getEditors().map(function (u) { return u.getEmail(); }).join(',') || '(no editors)';
          }).join(' | ')
        : 'none');

      var rangeProt = sh.getProtections(SpreadsheetApp.ProtectionType.RANGE);
      p(name + '.rangeProtections', rangeProt.length
        ? rangeProt.map(function (pr) {
            return pr.getRange().getA1Notation() + ' [' +
              pr.getEditors().map(function (u) { return u.getEmail(); }).join(',') + ']';
          }).join(' | ')
        : 'none');
    });
  } catch (e) {
    p('DIAGNOSTIC_ERROR', (e && e.stack) ? e.stack : String(e));
  }

  var text = lines.join('\n');
  Logger.log(text);
  return text;
}

/**
 * Показывает точные имена, классы и роли всех аккаунтов из таблицы.
 * Запустите diagnoseAccounts() в редакторе Apps Script, если вход по роли
 * не находит аккаунт: по выводу сразу видно, какое имя вводить в форме.
 */
function diagnoseAccounts() {
  var ss = SpreadsheetApp.getActiveSpreadsheet();
  var accounts = getOrCreateSheet_(ss, ACCOUNTS_SHEET);
  ensureHeaders_(accounts, ACCOUNT_HEADERS);

  var map = headerMap_(accounts);
  var values = accounts.getDataRange().getValues();
  var lines = ['Версия скрипта: ' + SCRIPT_VERSION];

  for (var i = 1; i < values.length; i++) {
    var row = values[i];
    lines.push(
      (i + 1) + '. имя=«' + cell_(row, map, 'name') + '» | класс=«' +
      cell_(row, map, 'className') + '» | роль=' +
      normalizeRole_(cell_(row, map, 'role'))
    );
  }

  var text = lines.join('\n');
  Logger.log(text);
  return text;
}
