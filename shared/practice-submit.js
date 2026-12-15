/* ============================================================
   СДАЧА ФАЙЛОВ ПРАКТИЧЕСКИХ РАБОТ
   Подключать после shared/account.js.

   В странице нужен контейнер:
   <section class="practice-submit" data-practice-submit
            data-lesson="Практическая работа № 5"
            data-work-type="practice-05"
            data-max-score="5"
            data-labels="Отчёт,Таблица,Презентация,Другое">
   </section>
   ============================================================ */
(function (global) {
  'use strict';

  var MAX_SIZE = 2 * 1024 * 1024;
  var ALLOWED = ['.odt', '.ods', '.odp', '.odf'];
  var DEFAULT_LABELS = ['Отчёт', 'Таблица', 'Презентация', 'Другое'];

  function esc(value) {
    return String(value == null ? '' : value)
      .replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;').replace(/'/g, '&#39;');
  }

  function extensionOf(name) {
    var lower = String(name || '').toLowerCase();
    for (var i = 0; i < ALLOWED.length; i++) {
      if (lower.slice(-ALLOWED[i].length) === ALLOWED[i]) return ALLOWED[i];
    }
    return '';
  }

  function defaultLabel(name) {
    var ext = extensionOf(name);
    return ext === '.ods' ? 'Таблица' :
      ext === '.odp' ? 'Презентация' :
        ext === '.odt' ? 'Отчёт' : 'Другое';
  }

  function formatBytes(n) {
    var size = Number(n) || 0;
    if (size < 1024) return size + ' Б';
    return Math.round(size / 1024) + ' КБ';
  }

  function newId() {
    return Date.now().toString(36) + '-' + Math.random().toString(36).slice(2, 9);
  }

  function init(section) {
    if (section.dataset.psReady === '1') return;
    section.dataset.psReady = '1';

    var lesson = section.dataset.lesson || 'Практическая работа';
    var workType = section.dataset.workType || 'practice';
    var email = String(section.dataset.email || '').trim();
    var emailOnly = section.dataset.emailOnly === 'true' || section.dataset.submitMode === 'email';
    var labels = (section.dataset.labels || '').split(',')
      .map(function (s) { return s.trim(); }).filter(Boolean);
    if (!labels.length) labels = DEFAULT_LABELS.slice();

    var mailHref = '';
    if (email) {
      var subject = lesson;
      var body = 'Здравствуйте!\n\nОтправляю файл практической работы: ' + lesson +
        '.\n\nФИО: \nКласс: \n\nФайл прикреплён к письму.';
      mailHref = 'mailto:' + encodeURIComponent(email) +
        '?subject=' + encodeURIComponent(subject) +
        '&body=' + encodeURIComponent(body);
    }

    section.innerHTML =
      '<div class="ps-box">' +
        '<div class="ps-head">' +
          '<div class="ps-icon">📎</div>' +
          '<div>' +
            '<h3>Сдать файл практической работы</h3>' +
            '<p>' + (emailOnly
              ? 'Сохраните документ в формате ODF, затем отправьте его учителю на почту.'
              : 'Сохраните документ в формате ODF, затем прикрепите его здесь. ' +
                'Учитель откроет файл и поставит оценку в своём кабинете.') + '</p>' +
          '</div>' +
        '</div>' +
        (email
          ? '<div class="ps-email">' +
              '<div><b>Отправка на почту:</b> прикрепите файл к письму и отправьте на ' +
                '<a href="' + esc(mailHref) + '">' + esc(email) + '</a>. ' +
                'В тему письма уже подставлено название работы.</div>' +
              '<a class="ps-mail" href="' + esc(mailHref) + '">✉️ Отправить на почту</a>' +
            '</div>'
          : '') +
        (emailOnly ? '' :
          '<div class="ps-login" hidden>Нужно <a href="login.html">войти в аккаунт</a>, ' +
            'чтобы сдать работу.</div>' +
          '<div class="ps-form">' +
            '<input type="file" class="ps-file" multiple ' +
              'accept=".odt,.ods,.odp,.odf">' +
            '<div class="ps-hint">Можно выбрать несколько файлов: например, таблицу ' +
              '<b>.ods</b> и отчёт <b>.odt</b>. До 2 МБ на файл, только ODF.</div>' +
            '<div class="ps-pending" hidden></div>' +
            '<button type="button" class="ps-submit" disabled>Прикрепить файлы</button>' +
            '<div class="ps-status" hidden></div>' +
          '</div>' +
          '<div class="ps-list-wrap">' +
            '<h4>Мои сданные файлы</h4>' +
            '<div class="ps-list"><div class="ps-muted">Загрузка…</div></div>' +
          '</div>') +
      '</div>';

    if (emailOnly) return;

    var fileInput = section.querySelector('.ps-file');
    var pendingBox = section.querySelector('.ps-pending');
    var submitBtn = section.querySelector('.ps-submit');
    var statusBox = section.querySelector('.ps-status');
    var listBox = section.querySelector('.ps-list');
    var loginBox = section.querySelector('.ps-login');
    var formBox = section.querySelector('.ps-form');
    var pending = [];

    var student = typeof Account.currentStudent === 'function'
      ? Account.currentStudent() : null;
    if (!student) {
      formBox.hidden = true;
      loginBox.hidden = false;
      listBox.innerHTML = '<div class="ps-muted">Войдите в аккаунт, чтобы увидеть свои работы.</div>';
      return;
    }

    function setStatus(text, kind) {
      statusBox.textContent = text;
      statusBox.className = 'ps-status' + (kind ? ' ps-' + kind : '');
      statusBox.hidden = !text;
    }

    function renderPending() {
      if (!pending.length) {
        pendingBox.hidden = true;
        pendingBox.innerHTML = '';
        submitBtn.disabled = true;
        return;
      }
      pendingBox.hidden = false;
      pendingBox.innerHTML = pending.map(function (item, index) {
        return '<div class="ps-pending-row">' +
          '<span class="ps-file-name">' + esc(item.file.name) + '</span>' +
          '<small>' + esc(formatBytes(item.file.size)) + '</small>' +
          '<select class="ps-label" data-index="' + index + '" aria-label="Подпись файла">' +
            labels.map(function (label) {
              return '<option value="' + esc(label) + '"' +
                (label === item.label ? ' selected' : '') + '>' + esc(label) + '</option>';
            }).join('') +
          '</select>' +
        '</div>';
      }).join('');
      submitBtn.disabled = false;
    }

    fileInput.addEventListener('change', function () {
      var files = Array.prototype.slice.call(fileInput.files || []);
      var errors = [];

      files.forEach(function (file) {
        if (!extensionOf(file.name)) {
          errors.push(file.name + ' — нужен ODF-файл (.odt, .ods, .odp, .odf).');
          return;
        }
        if (file.size > MAX_SIZE) {
          errors.push(file.name + ' — файл больше 2 МБ.');
          return;
        }
        pending.push({ id: newId(), file: file, label: defaultLabel(file.name) });
      });

      fileInput.value = '';
      renderPending();
      setStatus(errors.length ? errors.join(' ') : '', errors.length ? 'error' : '');
    });

    pendingBox.addEventListener('change', function (e) {
      if (!e.target.classList.contains('ps-label')) return;
      var index = Number(e.target.dataset.index);
      if (pending[index]) pending[index].label = e.target.value;
    });

    function readFile(file) {
      return new Promise(function (resolve, reject) {
        var reader = new FileReader();
        reader.onload = function () {
          var value = String(reader.result || '');
          var comma = value.indexOf(',');
          resolve(comma === -1 ? value : value.slice(comma + 1));
        };
        reader.onerror = function () {
          reject(new Error('Не удалось прочитать файл ' + file.name));
        };
        reader.readAsDataURL(file);
      });
    }

    submitBtn.addEventListener('click', function () {
      if (!pending.length) return;
      var queue = pending.slice();
      submitBtn.disabled = true;
      setStatus('Отправляем файлы…');

      var chain = Promise.resolve();
      queue.forEach(function (item) {
        chain = chain.then(function () {
          return readFile(item.file).then(function (data) {
            return Account.submitPracticeFile({
              submissionId: item.id,
              lesson: lesson,
              workType: workType,
              label: item.label,
              fileName: item.file.name,
              mimeType: item.file.type || 'application/octet-stream',
              size: item.file.size,
              data: data
            }).then(function () {
              pending = pending.filter(function (p) { return p.id !== item.id; });
            });
          });
        });
      });

      chain.then(function () {
        renderPending();
        setStatus('Файлы прикреплены. Учитель увидит их в своём кабинете.', 'ok');
        return refresh();
      }).catch(function (err) {
        setStatus('Не удалось прикрепить файл: ' +
          (err && err.message ? err.message : err) +
          '. Файлы нужно отправлять при подключении к интернету.', 'error');
        submitBtn.disabled = false;
      });
    });

    function refresh() {
      return Account.viewPracticeFiles().then(function (data) {
        var own = (data.submissions || []).filter(function (s) {
          var id = String(s.accountId || '');
          return id && (id === String(student.id) || id === String(student.accountId));
        });
        if (!own.length) {
          listBox.innerHTML = '<div class="ps-muted">Вы ещё не прикрепляли файлы.</div>';
          return;
        }
        listBox.innerHTML = own.map(function (s) {
          var reviewed = s.reviewedAt || s.grade;
          return '<div class="ps-row">' +
            '<div class="ps-row-main">' +
              '<b>' + esc(s.fileName || 'Файл') + '</b>' +
              (s.label ? ' <span class="ps-tag">' + esc(s.label) + '</span>' : '') +
              '<div class="ps-muted">' + esc(Account.formatDate(s.timestamp)) +
                ' · ' + esc(formatBytes(s.size)) + '</div>' +
            '</div>' +
            '<div class="ps-row-side">' +
              (reviewed
                ? '<span class="ps-mark">' + esc(s.score) + ' / ' + esc(s.maxScore) +
                    ' · оценка ' + esc(s.grade) + '</span>'
                : '<span class="ps-wait">на проверке</span>') +
              '<button type="button" class="ps-download" data-id="' +
                esc(s.id) + '">Скачать</button>' +
            '</div>' +
          '</div>';
        }).join('');
      }).catch(function (err) {
        listBox.innerHTML = '<div class="ps-muted">Не удалось загрузить список: ' +
          esc(err && err.message ? err.message : err) + '</div>';
      });
    }

    listBox.addEventListener('click', function (e) {
      var btn = e.target.closest ? e.target.closest('.ps-download') : null;
      if (!btn) return;
      btn.disabled = true;
      Account.downloadPracticeFile(btn.dataset.id).catch(function (err) {
        setStatus('Не удалось скачать файл: ' +
          (err && err.message ? err.message : err), 'error');
      }).then(function () { btn.disabled = false; });
    });

    refresh();
  }

  function start() {
    var sections = document.querySelectorAll('[data-practice-submit]');
    Array.prototype.forEach.call(sections, init);
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', start);
  } else {
    start();
  }

  global.PracticeSubmit = { init: start };
})(window);
