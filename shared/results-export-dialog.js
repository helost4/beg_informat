/* ============================================================
   ОКНО ВЫГРУЗКИ РЕЗУЛЬТАТОВ (ФИЛЬТРЫ)
   ============================================================
   Подключать после shared/account.js, shared/control-report.js
   и shared/results-export.js.

   Использование:
     ResultsExportDialog.init({
       getResults: function () { return results; },   // массив работ
       loadResults: function () { ... },              // необязательно: Promise
       setStatus: setStatus,                          // необязательно
       esc: esc,                                      // необязательно
       button: 'openExportBtn'                        // id кнопки
     });

   Если задан loadResults, работы запрашиваются при первом открытии
   окна (удобно для админ-панели), иначе берутся из getResults().
   ============================================================ */
(function (global) {
  'use strict';

  var STYLE_ID = 'resultsExportDialogStyle';
  var DIALOG_ID = 'exportDialog';

  var STYLE = [
    '#exportDialog{border:none;border-radius:18px;padding:0;max-width:760px;width:94vw;',
    '  box-shadow:0 24px 70px rgba(15,23,42,.35);}',
    '#exportDialog::backdrop{background:rgba(15,23,42,.45);}',
    '.export-dialog{padding:22px 24px 20px;}',
    '.export-dialog h2{margin:0 0 6px;font-size:1.2rem;color:#1e293b;}',
    '.export-types{display:flex;gap:18px;flex-wrap:wrap;margin:14px 0 2px;}',
    '.export-types .export-check{display:flex;align-items:center;gap:8px;font-weight:600;',
    '  color:#1e293b;font-size:.92rem;margin:0;cursor:pointer;}',
    '.export-types .export-check input{width:auto;}',
    '.export-students-head{display:flex;align-items:center;justify-content:space-between;',
    '  gap:10px;margin:16px 0 8px;font-weight:700;color:#1e293b;font-size:.88rem;}',
    '.export-quick{display:flex;gap:8px;}',
    '.export-students{max-height:260px;overflow:auto;border:2px solid #e2e8f0;border-radius:12px;',
    '  padding:6px 12px;background:#f8fafc;}',
    '.export-student{display:flex;align-items:center;gap:10px;padding:7px 2px;',
    '  font-weight:500;font-size:.9rem;border-bottom:1px solid #eef2f7;cursor:pointer;}',
    '.export-student:last-child{border-bottom:none;}',
    '.export-student input{width:auto;flex:0 0 auto;}',
    '.export-student .export-student-meta{margin-left:auto;color:#64748b;font-size:.82rem;',
    '  text-align:right;white-space:nowrap;}',
    '.export-actions{margin-top:16px;display:flex;gap:10px;flex-wrap:wrap;}',
    '@media (max-width:520px){.export-dialog{padding:18px 16px;}}'
  ].join('\n');

  var MARKUP = [
    '<dialog id="exportDialog" aria-labelledby="exportTitle">',
    '  <div class="export-dialog">',
    '    <h2 id="exportTitle">⬇ Выгрузка результатов</h2>',
    '    <p class="dash-muted" style="margin:0;">Выберите класс, тему и учеников. В таблицу попадут только тесты и домашние задания.</p>',
    '',
    '    <div class="dash-form">',
    '      <div class="form-row">',
    '        <div>',
    '          <label for="exportClass">Класс</label>',
    '          <select id="exportClass"></select>',
    '        </div>',
    '        <div>',
    '          <label for="exportTopic">Тема</label>',
    '          <select id="exportTopic"></select>',
    '        </div>',
    '      </div>',
    '',
    '      <div class="export-types">',
    '        <label class="export-check">',
    '          <input type="checkbox" id="exportTests" checked>',
    '          Тесты урока',
    '        </label>',
    '        <label class="export-check">',
    '          <input type="checkbox" id="exportHomework" checked>',
    '          Домашние задания',
    '        </label>',
    '      </div>',
    '',
    '      <div class="export-students-head">',
    '        <span>Ученики</span>',
    '        <div class="export-quick">',
    '          <button class="dash-btn ghost small" type="button" id="exportSelectAll">Все</button>',
    '          <button class="dash-btn ghost small" type="button" id="exportSelectNone">Никого</button>',
    '        </div>',
    '      </div>',
    '      <div class="export-students" id="exportStudents"></div>',
    '      <div class="dash-muted" id="exportSummary" style="margin-top:10px;"></div>',
    '    </div>',
    '',
    '    <div class="export-actions">',
    '      <button class="dash-btn" type="button" id="exportDownloadXlsx">⬇ Скачать Excel</button>',
    '      <button class="dash-btn ghost" type="button" id="exportDownloadCsv">⬇ CSV</button>',
    '      <button class="dash-btn ghost" type="button" id="exportCancel">Отмена</button>',
    '    </div>',
    '  </div>',
    '</dialog>'
  ].join('\n');

  function defaultEsc(value) {
    return String(value == null ? '' : value)
      .replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;').replace(/'/g, '&#39;');
  }

  function inject() {
    if (!document.getElementById(STYLE_ID)) {
      var style = document.createElement('style');
      style.id = STYLE_ID;
      style.textContent = STYLE;
      document.head.appendChild(style);
    }
    if (!document.getElementById(DIALOG_ID)) {
      var host = document.createElement('div');
      host.innerHTML = MARKUP;
      document.body.appendChild(host.firstElementChild);
    }
  }

  function init(options) {
    options = options || {};
    var getResults = typeof options.getResults === 'function'
      ? options.getResults : function () { return []; };
    var loadResults = typeof options.loadResults === 'function' ? options.loadResults : null;
    var setStatus = typeof options.setStatus === 'function'
      ? options.setStatus : function () {};
    var esc = typeof options.esc === 'function' ? options.esc : defaultEsc;
    var buttonId = options.button || 'openExportBtn';

    inject();

    var dialog = document.getElementById(DIALOG_ID);
    var classSel = document.getElementById('exportClass');
    var topicSel = document.getElementById('exportTopic');
    var testsBox = document.getElementById('exportTests');
    var homeworkBox = document.getElementById('exportHomework');
    var studentsEl = document.getElementById('exportStudents');
    var summaryEl = document.getElementById('exportSummary');

    var results = [];
    var loading = false;

    function exportFileName_(extension) {
      var d = new Date();
      function p(n) { return String(n).padStart(2, '0'); }
      return 'rezultaty-' + d.getFullYear() + '-' + p(d.getMonth() + 1) + '-' +
        p(d.getDate()) + '.' + extension;
    }

    function resultKey_(r) {
      if (r.accountId) return 'id:' + r.accountId;
      return 'name:' + String(r.studentName || '').trim().toLowerCase() +
        '|' + String(r.className || '').trim().toLowerCase();
    }

    function compareClass_(a, b) {
      var pa = global.ResultsExport.classParts(a);
      var pb = global.ResultsExport.classParts(b);
      if (pa.number !== pb.number) return pa.number - pb.number;
      if (pa.letter !== pb.letter) return pa.letter.localeCompare(pb.letter, 'ru');
      return String(a || '').localeCompare(String(b || ''), 'ru');
    }

    function lessonOf_(r) {
      return String(r.lesson || '').trim() || 'Без темы';
    }

    /** Только тесты и домашние задания, отмеченные галочками. */
    function isExportType_(r) {
      var type = String(r.workType || '');
      if (type !== 'test' && type !== 'homework') return false;
      if (type === 'test' && !testsBox.checked) return false;
      if (type === 'homework' && !homeworkBox.checked) return false;
      return true;
    }

    function exportClassList_() {
      var seen = {};
      results.forEach(function (r) {
        // Классы только там, где есть выбранные тесты или домашние задания.
        if (!isExportType_(r)) return;
        var cls = String(r.className || '').trim();
        if (cls) seen[cls] = true;
      });
      return Object.keys(seen).sort(compareClass_);
    }

    function renderExportClasses_() {
      var current = classSel.value;
      var list = exportClassList_();
      classSel.innerHTML = '<option value="">Все классы</option>' +
        list.map(function (cls) {
          return '<option value="' + esc(cls) + '">' + esc(cls) + '</option>';
        }).join('');
      classSel.value = list.indexOf(current) !== -1 ? current : '';
    }

    function exportTopicList_() {
      var cls = classSel.value;
      var seen = {};
      results.forEach(function (r) {
        if (!isExportType_(r)) return;
        if (cls && String(r.className || '') !== cls) return;
        seen[lessonOf_(r)] = true;
      });
      return Object.keys(seen).sort(function (a, b) {
        return a.localeCompare(b, 'ru', { numeric: true });
      });
    }

    function renderExportTopics_() {
      var current = topicSel.value;
      var list = exportTopicList_();
      topicSel.innerHTML = '<option value="">Все темы</option>' +
        list.map(function (topic) {
          return '<option value="' + esc(topic) + '">' + esc(topic) + '</option>';
        }).join('');
      topicSel.value = list.indexOf(current) !== -1 ? current : '';
    }

    function exportStudentsForClass_() {
      var cls = classSel.value;
      var topic = topicSel.value;
      var map = {};
      results.forEach(function (r) {
        // В списке только тесты и домашние задания по текущим фильтрам.
        if (!isExportType_(r)) return;
        if (cls && String(r.className || '') !== cls) return;
        if (topic && lessonOf_(r) !== topic) return;
        var key = resultKey_(r);
        if (!map[key]) {
          map[key] = {
            key: key,
            name: r.studentName || 'Без имени',
            className: r.className || '',
            count: 0
          };
        }
        map[key].count++;
      });
      return Object.keys(map).map(function (key) { return map[key]; })
        .sort(function (a, b) {
          return compareClass_(a.className, b.className) ||
            String(a.name).localeCompare(String(b.name), 'ru');
        });
    }

    function selectedExportKeys_() {
      var selected = {};
      var boxes = studentsEl.querySelectorAll('.export-student-box');
      for (var i = 0; i < boxes.length; i++) {
        if (boxes[i].checked) selected[boxes[i].value] = true;
      }
      return selected;
    }

    function matchesExportWork_(r) {
      if (!isExportType_(r)) return false;
      var topic = topicSel.value;
      if (topic && lessonOf_(r) !== topic) return false;
      return true;
    }

    function currentExportRows_() {
      var selected = selectedExportKeys_();
      return results.filter(function (r) {
        return selected[resultKey_(r)] && matchesExportWork_(r);
      });
    }

    function updateExportSummary_() {
      var count = Object.keys(selectedExportKeys_()).length;
      var rows = currentExportRows_();
      var kinds = [];
      if (testsBox.checked) kinds.push('тесты');
      if (homeworkBox.checked) kinds.push('домашние задания');
      summaryEl.textContent = 'Выбрано учеников: ' + count +
        ' · работ в таблице: ' + rows.length +
        (kinds.length ? ' · ' + kinds.join(' и ') : ' · типы работ не выбраны');
    }

    function renderExportStudents_() {
      var list = exportStudentsForClass_();
      if (!list.length) {
        studentsEl.innerHTML = '<div class="dash-muted" style="padding:10px 0;">' +
          'По выбранным фильтрам нет учеников с работами.</div>';
        updateExportSummary_();
        return;
      }
      studentsEl.innerHTML = list.map(function (s) {
        return '<label class="export-student">' +
          '<input type="checkbox" class="export-student-box" value="' + esc(s.key) + '" checked>' +
          '<span>' + esc(s.name) + '</span>' +
          '<span class="export-student-meta">' + esc(s.className) +
            ' · работ: ' + s.count + '</span>' +
          '</label>';
      }).join('');
      updateExportSummary_();
    }

    function setAllExportStudents_(checked) {
      var boxes = studentsEl.querySelectorAll('.export-student-box');
      for (var i = 0; i < boxes.length; i++) boxes[i].checked = checked;
      updateExportSummary_();
    }

    function downloadCsv_(rows, fileName) {
      var list = global.ResultsExport.sortResults(rows);
      var table = [[
        'Класс', 'Ученик', 'Тема', 'Работа', 'Вариант',
        'Дата и время', 'Баллы', 'Максимум', 'Процент', 'Оценка'
      ]];
      list.forEach(function (r) {
        table.push([
          r.className, r.studentName, r.lesson || 'Без темы',
          global.Account.workTypeLabel(r.workType), r.variant || '',
          global.Account.formatDate(r.timestamp), r.score, r.maxScore,
          global.Account.percent(r.score, r.maxScore), r.grade
        ]);
      });
      var csv = '\ufeff' + table.map(function (row) {
        return row.map(function (cell) {
          return '"' + String(cell == null ? '' : cell).replace(/"/g, '""') + '"';
        }).join(';');
      }).join('\r\n');

      var url = URL.createObjectURL(new Blob([csv], { type: 'text/csv;charset=utf-8' }));
      var a = document.createElement('a');
      a.href = url;
      a.download = fileName;
      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);
      setTimeout(function () { URL.revokeObjectURL(url); }, 1000);
    }

    function downloadExport_(kind) {
      if (!testsBox.checked && !homeworkBox.checked) {
        setStatus('Выберите хотя бы один тип работы.', 'error');
        return;
      }
      if (!Object.keys(selectedExportKeys_()).length) {
        setStatus('Отметьте хотя бы одного ученика.', 'error');
        return;
      }
      var rows = currentExportRows_();
      if (!rows.length) {
        setStatus('По выбранным фильтрам работ нет.', 'error');
        return;
      }
      try {
        if (kind === 'csv') downloadCsv_(rows, exportFileName_('csv'));
        else global.ResultsExport.downloadXlsx(rows, exportFileName_('xlsx'));
        setStatus('Выгружено работ: ' + rows.length + '.', 'ok');
        setTimeout(function () { setStatus(''); }, 4000);
        dialog.close();
      } catch (err) {
        setStatus('Ошибка экспорта: ' + (err && err.message ? err.message : err), 'error');
      }
    }

    function onClassChange_() {
      renderExportTopics_();
      renderExportStudents_();
    }

    function onFilterChange_() {
      // Тип работы влияет на списки классов, тем и учеников.
      renderExportClasses_();
      renderExportTopics_();
      renderExportStudents_();
    }

    function show_() {
      renderExportClasses_();
      renderExportTopics_();
      renderExportStudents_();
      dialog.showModal();
    }

    function open() {
      if (loading) return;
      if (loadResults) {
        loading = true;
        setStatus('Загрузка результатов…', 'ok');
        loadResults().then(function (rows) {
          loading = false;
          setStatus('');
          results = rows || [];
          if (!results.length) {
            setStatus('Экспортировать пока нечего.', 'error');
            return;
          }
          show_();
        }).catch(function (err) {
          loading = false;
          setStatus('Не удалось загрузить результаты: ' +
            (err && err.message ? err.message : err), 'error');
        });
        return;
      }

      results = getResults() || [];
      if (!results.length) {
        setStatus('Экспортировать пока нечего.', 'error');
        return;
      }
      show_();
    }

    classSel.addEventListener('change', onClassChange_);
    topicSel.addEventListener('change', renderExportStudents_);
    testsBox.addEventListener('change', onFilterChange_);
    homeworkBox.addEventListener('change', onFilterChange_);
    studentsEl.addEventListener('change', updateExportSummary_);
    document.getElementById('exportSelectAll').onclick = function () { setAllExportStudents_(true); };
    document.getElementById('exportSelectNone').onclick = function () { setAllExportStudents_(false); };
    document.getElementById('exportDownloadXlsx').onclick = function () { downloadExport_('xlsx'); };
    document.getElementById('exportDownloadCsv').onclick = function () { downloadExport_('csv'); };
    document.getElementById('exportCancel').onclick = function () { dialog.close(); };

    var button = document.getElementById(buttonId);
    if (button) button.onclick = open;

    return {
      open: open,
      close: function () { dialog.close(); }
    };
  }

  global.ResultsExportDialog = { init: init };
})(typeof window !== 'undefined' ? window : this);
