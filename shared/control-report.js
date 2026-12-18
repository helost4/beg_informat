/* ============================================================
   Отчёт по контрольным работам (.odt)
   Подключается в кабинетах учителя и администратора после
   shared/account.js. Сам находит элементы отчёта на странице.
   ============================================================ */
(function (global) {
  'use strict';

  var KNOWN_CONTROLS = [
    {
      lesson: 'Контрольная работа. Системы счисления',
      label: 'Системы счисления (10 класс)',
      className: '10 класс',
      classes: ['10а', '10б', '10в', '10г']
    },
    {
      lesson: 'Контрольная работа. Графический редактор',
      label: 'Графический редактор (6 класс)',
      className: '6 класс',
      classes: ['6а', '6б', '6в', '6г']
    },
    {
      lesson: 'Контрольная работа. Текст как форма представления информации',
      label: 'Текст как форма представления информации (5 класс)',
      className: '5 класс',
      classes: ['5а', '5б', '5в', '5г']
    }
  ];

  /* ---------------- ZIP (без сжатия) ---------------- */

  var CRC_TABLE = (function () {
    var table = new Uint32Array(256);
    for (var n = 0; n < 256; n++) {
      var c = n;
      for (var k = 0; k < 8; k++) {
        c = (c & 1) ? (0xEDB88320 ^ (c >>> 1)) : (c >>> 1);
      }
      table[n] = c >>> 0;
    }
    return table;
  })();

  function crc32(bytes) {
    var crc = 0xFFFFFFFF;
    for (var i = 0; i < bytes.length; i++) {
      crc = CRC_TABLE[(crc ^ bytes[i]) & 0xFF] ^ (crc >>> 8);
    }
    return (crc ^ 0xFFFFFFFF) >>> 0;
  }

  function utf8(text) {
    return new TextEncoder().encode(String(text));
  }

  function concatBytes(parts) {
    var total = 0;
    parts.forEach(function (p) { total += p.length; });
    var out = new Uint8Array(total);
    var pos = 0;
    parts.forEach(function (p) {
      out.set(p, pos);
      pos += p.length;
    });
    return out;
  }

  function zipStore(files) {
    var now = new Date();
    var year = Math.max(1980, now.getFullYear());
    var dosTime = (now.getHours() << 11) | (now.getMinutes() << 5) | (now.getSeconds() >> 1);
    var dosDate = ((year - 1980) << 9) | ((now.getMonth() + 1) << 5) | now.getDate();

    var localParts = [];
    var centralParts = [];
    var offset = 0;

    files.forEach(function (file) {
      var nameBytes = utf8(file.name);
      var data = file.data;
      var crc = crc32(data);

      var local = new Uint8Array(30 + nameBytes.length);
      var dv = new DataView(local.buffer);
      dv.setUint32(0, 0x04034b50, true);
      dv.setUint16(4, 20, true);
      dv.setUint16(6, 0, true);
      dv.setUint16(8, 0, true);
      dv.setUint16(10, dosTime, true);
      dv.setUint16(12, dosDate, true);
      dv.setUint32(14, crc, true);
      dv.setUint32(18, data.length, true);
      dv.setUint32(22, data.length, true);
      dv.setUint16(26, nameBytes.length, true);
      dv.setUint16(28, 0, true);
      local.set(nameBytes, 30);

      localParts.push(local, data);

      var central = new Uint8Array(46 + nameBytes.length);
      var cdv = new DataView(central.buffer);
      cdv.setUint32(0, 0x02014b50, true);
      cdv.setUint16(4, 20, true);
      cdv.setUint16(6, 20, true);
      cdv.setUint16(8, 0, true);
      cdv.setUint16(10, 0, true);
      cdv.setUint16(12, dosTime, true);
      cdv.setUint16(14, dosDate, true);
      cdv.setUint32(16, crc, true);
      cdv.setUint32(20, data.length, true);
      cdv.setUint32(24, data.length, true);
      cdv.setUint16(28, nameBytes.length, true);
      cdv.setUint16(30, 0, true);
      cdv.setUint16(32, 0, true);
      cdv.setUint16(34, 0, true);
      cdv.setUint16(36, 0, true);
      cdv.setUint32(38, 0, true);
      cdv.setUint32(42, offset, true);
      central.set(nameBytes, 46);

      centralParts.push(central);
      offset += local.length + data.length;
    });

    var centralSize = 0;
    centralParts.forEach(function (p) { centralSize += p.length; });

    var end = new Uint8Array(22);
    var ev = new DataView(end.buffer);
    ev.setUint32(0, 0x06054b50, true);
    ev.setUint16(4, 0, true);
    ev.setUint16(6, 0, true);
    ev.setUint16(8, files.length, true);
    ev.setUint16(10, files.length, true);
    ev.setUint32(12, centralSize, true);
    ev.setUint32(16, offset, true);
    ev.setUint16(20, 0, true);

    return concatBytes(localParts.concat(centralParts, [end]));
  }

  /* ---------------- ODT ---------------- */

  function xmlEscape(value) {
    return String(value == null ? '' : value)
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;');
  }

  function paragraph(text, style) {
    return '<text:p text:style-name="' + style + '">' + xmlEscape(text) + '</text:p>';
  }

  function cell(text, style, paragraphStyle) {
    return '<table:table-cell table:style-name="' + style + '" office:value-type="string">' +
      '<text:p text:style-name="' + paragraphStyle + '">' + xmlEscape(text) + '</text:p>' +
      '</table:table-cell>';
  }

  function buildContentXml(report) {
    var columns = report.columns || [];
    var rows = report.rows || [];

    var colWidths = '<style:style style:name="ColName" style:family="table-column">' +
      '<style:table-column-properties style:column-width="5.4cm"/></style:style>';
    columns.forEach(function (_, i) {
      colWidths += '<style:style style:name="Col' + (i + 1) + '" style:family="table-column">' +
        '<style:table-column-properties style:column-width="1.55cm"/></style:style>';
    });
    colWidths += '<style:style style:name="ColTotal" style:family="table-column">' +
      '<style:table-column-properties style:column-width="2.1cm"/></style:style>';

    var table = '<table:table table:name="Отчёт" table:style-name="Tbl">' +
      '<table:table-column table:style-name="ColName"/>' +
      columns.map(function (_, i) {
        return '<table:table-column table:style-name="Col' + (i + 1) + '"/>';
      }).join('') +
      '<table:table-column table:style-name="ColTotal"/>' +
      '<table:table-column table:style-name="ColTotal"/>' +
      '<table:table-row>' +
        cell('Фамилия и имя', 'HeadCell', 'NameP') +
        columns.map(function (c) { return cell(c, 'HeadCell', 'CellP'); }).join('') +
        cell('Итого', 'HeadCell', 'CellP') +
        cell('Оценка', 'HeadCell', 'CellP') +
      '</table:table-row>';

    rows.forEach(function (row) {
      table += '<table:table-row>' +
        cell(row.name, 'Cell', 'NameP') +
        row.values.map(function (value) { return cell(value, 'Cell', 'CellP'); }).join('') +
        cell(row.total, 'Cell', 'CellP') +
        cell(String(row.grade), 'Cell', 'CellP') +
      '</table:table-row>';
    });
    table += '</table:table>';

    var header = paragraph(report.title || 'Отчёт по контрольной работе', 'Title') +
      paragraph('Тема: ' + (report.theme || ''), 'Meta') +
      paragraph('Дата: ' + (report.dateLabel || ''), 'Meta') +
      paragraph('Класс: ' + (report.classLabel || ''), 'Meta');

    var footer = report.note ? paragraph(report.note, 'NoteP') : '';
    footer += paragraph('Учеников в отчёте: ' + rows.length, 'Meta');

    return '<?xml version="1.0" encoding="UTF-8"?>' +
      '<office:document-content' +
      ' xmlns:office="urn:oasis:names:tc:opendocument:xmlns:office:1.0"' +
      ' xmlns:text="urn:oasis:names:tc:opendocument:xmlns:text:1.0"' +
      ' xmlns:table="urn:oasis:names:tc:opendocument:xmlns:table:1.0"' +
      ' xmlns:style="urn:oasis:names:tc:opendocument:xmlns:style:1.0"' +
      ' xmlns:fo="urn:oasis:names:tc:opendocument:xmlns:xsl-fo-compatible:1.0"' +
      ' office:version="1.2">' +
      '<office:automatic-styles>' +
        '<style:style style:name="Tbl" style:family="table">' +
          '<style:table-properties table:align="margins" table:border-model="collapsing"/>' +
        '</style:style>' +
        colWidths +
        '<style:style style:name="Cell" style:family="table-cell">' +
          '<style:table-cell-properties fo:border="0.5pt solid #000000" fo:padding="0.08cm" fo:vertical-align="middle"/>' +
        '</style:style>' +
        '<style:style style:name="HeadCell" style:family="table-cell">' +
          '<style:table-cell-properties fo:border="0.5pt solid #000000" fo:padding="0.08cm" fo:vertical-align="middle" fo:background-color="#e8eef7"/>' +
        '</style:style>' +
        '<style:style style:name="Title" style:family="paragraph">' +
          '<style:paragraph-properties fo:text-align="center" fo:margin-bottom="0.35cm"/>' +
          '<style:text-properties fo:font-size="16pt" fo:font-weight="bold"/>' +
        '</style:style>' +
        '<style:style style:name="Meta" style:family="paragraph">' +
          '<style:paragraph-properties fo:margin-bottom="0.08cm"/>' +
          '<style:text-properties fo:font-size="11pt"/>' +
        '</style:style>' +
        '<style:style style:name="CellP" style:family="paragraph">' +
          '<style:paragraph-properties fo:text-align="center" fo:margin="0cm"/>' +
          '<style:text-properties fo:font-size="10pt"/>' +
        '</style:style>' +
        '<style:style style:name="NameP" style:family="paragraph">' +
          '<style:paragraph-properties fo:text-align="left" fo:margin="0cm"/>' +
          '<style:text-properties fo:font-size="10pt"/>' +
        '</style:style>' +
        '<style:style style:name="NoteP" style:family="paragraph">' +
          '<style:paragraph-properties fo:margin-top="0.3cm" fo:margin-bottom="0.2cm"/>' +
          '<style:text-properties fo:font-size="9pt" fo:color="#555555"/>' +
        '</style:style>' +
      '</office:automatic-styles>' +
      '<office:body><office:text>' + header + table + footer + '</office:text></office:body>' +
      '</office:document-content>';
  }

  var STYLES_XML = '<?xml version="1.0" encoding="UTF-8"?>' +
    '<office:document-styles' +
    ' xmlns:office="urn:oasis:names:tc:opendocument:xmlns:office:1.0"' +
    ' xmlns:style="urn:oasis:names:tc:opendocument:xmlns:style:1.0"' +
    ' xmlns:text="urn:oasis:names:tc:opendocument:xmlns:text:1.0"' +
    ' xmlns:fo="urn:oasis:names:tc:opendocument:xmlns:xsl-fo-compatible:1.0"' +
    ' office:version="1.2">' +
    '<office:styles>' +
      '<style:default-style style:family="paragraph">' +
        '<style:paragraph-properties fo:margin-top="0cm" fo:margin-bottom="0.2cm"/>' +
        '<style:text-properties fo:font-family="Arial" fo:font-size="10pt"/>' +
      '</style:default-style>' +
    '</office:styles>' +
    '</office:document-styles>';

  var META_XML = '<?xml version="1.0" encoding="UTF-8"?>' +
    '<office:document-meta' +
    ' xmlns:office="urn:oasis:names:tc:opendocument:xmlns:office:1.0"' +
    ' xmlns:meta="urn:oasis:names:tc:opendocument:xmlns:meta:1.0"' +
    ' office:version="1.2">' +
    '<office:meta><meta:generator>Интерактивные уроки информатики</meta:generator></office:meta>' +
    '</office:document-meta>';

  var MANIFEST_XML = '<?xml version="1.0" encoding="UTF-8"?>' +
    '<manifest:manifest xmlns:manifest="urn:oasis:names:tc:opendocument:xmlns:manifest:1.0" manifest:version="1.2">' +
      '<manifest:file-entry manifest:full-path="/" manifest:media-type="application/vnd.oasis.opendocument.text"/>' +
      '<manifest:file-entry manifest:full-path="content.xml" manifest:media-type="text/xml"/>' +
      '<manifest:file-entry manifest:full-path="styles.xml" manifest:media-type="text/xml"/>' +
      '<manifest:file-entry manifest:full-path="meta.xml" manifest:media-type="text/xml"/>' +
      '<manifest:file-entry manifest:full-path="META-INF/manifest.xml" manifest:media-type="text/xml"/>' +
    '</manifest:manifest>';

  function buildOdt(report) {
    return zipStore([
      { name: 'mimetype', data: utf8('application/vnd.oasis.opendocument.text') },
      { name: 'content.xml', data: utf8(buildContentXml(report)) },
      { name: 'styles.xml', data: utf8(STYLES_XML) },
      { name: 'meta.xml', data: utf8(META_XML) },
      { name: 'META-INF/manifest.xml', data: utf8(MANIFEST_XML) }
    ]);
  }

  function downloadBytes(bytes, fileName) {
    var blob = new Blob([bytes], { type: 'application/vnd.oasis.opendocument.text' });
    var url = URL.createObjectURL(blob);
    var a = document.createElement('a');
    a.href = url;
    a.download = fileName;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    setTimeout(function () { URL.revokeObjectURL(url); }, 1000);
  }

  /* ---------------- ДАННЫЕ ОТЧЁТА ---------------- */

  function parseJson(value) {
    if (!value) return null;
    if (typeof value === 'object') return value;
    try { return JSON.parse(value); } catch (e) { return null; }
  }

  function detailTasks(result) {
    var parsed = parseJson(result && result.details);
    if (!parsed) return null;
    if (Array.isArray(parsed)) return parsed;
    if (Array.isArray(parsed.tasks)) return parsed.tasks;
    return null;
  }

  function resultTime(result) {
    var ts = result && result.timestamp ? new Date(result.timestamp).getTime() : 0;
    return isFinite(ts) ? ts : 0;
  }

  function studentKey(result) {
    if (result.accountId) return 'id:' + result.accountId;
    return 'name:' + String(result.studentName || '').trim().toLowerCase() +
      '|' + String(result.className || '').trim().toLowerCase();
  }

  function normalizeClass(value) {
    return (global.Account && Account.normalizeClassName)
      ? Account.normalizeClassName(value)
      : String(value || '').trim();
  }

  function baseClass(value) {
    return (global.Account && Account.baseClass)
      ? Account.baseClass(value)
      : String(value || '').replace(/\s*[а-яa-z]$/i, '').trim();
  }

  function classMatches(resultClass, filter) {
    if (!filter) return true;
    var cls = normalizeClass(resultClass);
    if (filter.indexOf(' ') !== -1) return baseClass(cls) === filter;
    return cls === filter;
  }

  function formatDay(timestamp) {
    var d = new Date(timestamp);
    if (isNaN(d.getTime())) return '';
    var p = function (n) { return String(n).padStart(2, '0'); };
    return p(d.getDate()) + '.' + p(d.getMonth() + 1) + '.' + d.getFullYear();
  }

  function dateRangeLabel(list) {
    var times = list.map(resultTime).filter(function (t) { return t > 0; });
    if (!times.length) return formatDay(Date.now());
    var min = Math.min.apply(null, times);
    var max = Math.max.apply(null, times);
    var a = formatDay(min);
    var b = formatDay(max);
    return a === b ? a : a + ' — ' + b;
  }

  function sortByName(a, b) {
    return String(a.studentName || '').localeCompare(String(b.studentName || ''), 'ru') ||
      String(a.className || '').localeCompare(String(b.className || ''), 'ru');
  }

  function buildReportData(results, control, classFilter) {
    var filtered = (results || []).filter(function (r) {
      return String(r.lesson || '') === control.lesson &&
        String(r.workType || '') === 'test' &&
        classMatches(r.className, classFilter);
    });

    var latestOnlyEl = document.getElementById('reportLatestOnly');
    var latestOnly = !latestOnlyEl || latestOnlyEl.checked;

    if (latestOnly) {
      var byStudent = {};
      filtered.forEach(function (r) {
        var key = studentKey(r);
        var prev = byStudent[key];
        if (!prev || resultTime(r) > resultTime(prev)) byStudent[key] = r;
      });
      filtered = Object.keys(byStudent).map(function (k) { return byStudent[k]; });
    }

    filtered.sort(sortByName);

    var maxTask = 0;
    var weights = {};
    filtered.forEach(function (r) {
      var tasks = detailTasks(r);
      if (!tasks) return;
      tasks.forEach(function (t) {
        var n = Number(t && t.n);
        if (!isFinite(n) || n < 1) return;
        if (n > maxTask) maxTask = n;
        var w = Number(t.weight);
        if (!isFinite(w) || w < 0) w = 0;
        if (!weights[n] || w > weights[n]) weights[n] = w;
      });
    });

    var columns = [];
    for (var n = 1; n <= maxTask; n++) {
      columns.push('Задание ' + n + (weights[n] ? ' (' + weights[n] + ' б.)' : ''));
    }

    var rows = filtered.map(function (r) {
      var tasks = detailTasks(r);
      var byNumber = {};
      (tasks || []).forEach(function (t) {
        var num = Number(t && t.n);
        if (isFinite(num)) byNumber[num] = t;
      });
      var values = columns.map(function (_, i) {
        var t = byNumber[i + 1];
        if (!t) return '—';
        var earned = Number(t.earned);
        var weight = Number(t.weight);
        if (!isFinite(earned)) earned = 0;
        if (!isFinite(weight)) weight = 0;
        return earned + '/' + weight;
      });
      return {
        name: String(r.studentName || ''),
        values: values,
        total: (Number(r.score) || 0) + ' / ' + (Number(r.maxScore) || 0),
        grade: r.grade
      };
    });

    var classLabel = classFilter || (control.className || 'Все классы');
    var hasOld = filtered.some(function (r) { return !detailTasks(r); });
    var note = '';
    if (!filtered.length) {
      note = 'За выбранный период и класс нет завершённых работ.';
    } else if (!maxTask) {
      note = 'Для этих работ разбалловка по заданиям недоступна: они сданы до обновления журнала.';
    } else if (hasOld) {
      note = 'Для части работ разбалловка по заданиям недоступна (они сданы до обновления журнала).';
    }

    return {
      title: 'Отчёт по контрольной работе',
      theme: control.lesson,
      dateLabel: dateRangeLabel(filtered),
      classLabel: classLabel,
      columns: columns,
      rows: rows,
      note: note
    };
  }

  /* ---------------- ИНТЕРФЕЙС ---------------- */

  function init() {
    var controlSelect = document.getElementById('reportControlSelect');
    var classSelect = document.getElementById('reportClassSelect');
    var button = document.getElementById('reportDownloadBtn');
    var status = document.getElementById('reportStatus');
    if (!controlSelect || !classSelect || !button) return;

    var cachedResults = [];
    var known = KNOWN_CONTROLS.slice();

    function setStatus(text, kind) {
      if (!status) return;
      status.textContent = text || '';
      status.style.color = kind === 'error' ? '#b91c1c' : '#475569';
    }

    function controlsForSelect() {
      return known.slice().sort(function (a, b) {
        return String(a.label).localeCompare(String(b.label), 'ru');
      });
    }

    function attr(value) {
      return String(value == null ? '' : value)
        .replace(/&/g, '&amp;')
        .replace(/"/g, '&quot;')
        .replace(/</g, '&lt;')
        .replace(/>/g, '&gt;');
    }

    function renderControls() {
      var current = controlSelect.value;
      controlSelect.innerHTML = controlsForSelect().map(function (c) {
        return '<option value="' + attr(c.lesson) + '">' + attr(c.label) + '</option>';
      }).join('');
      var found = Array.prototype.some.call(controlSelect.options, function (o) {
        return o.value === current;
      });
      if (found) controlSelect.value = current;
      else if (controlSelect.options.length) controlSelect.selectedIndex = 0;
      renderClasses();
    }

    function selectedControl() {
      var lesson = controlSelect.value;
      var list = controlsForSelect();
      for (var i = 0; i < list.length; i++) {
        if (list[i].lesson === lesson) return list[i];
      }
      return list[0];
    }

    function classesForControl(control) {
      var classes = {};
      (control.classes || []).forEach(function (c) { classes[c] = true; });
      cachedResults.forEach(function (r) {
        if (String(r.lesson || '') !== control.lesson) return;
        var cls = normalizeClass(r.className);
        if (cls && cls !== control.className) classes[cls] = true;
      });
      return Object.keys(classes).sort(function (a, b) {
        return a.localeCompare(b, 'ru', { numeric: true });
      });
    }

    function renderClasses() {
      var control = selectedControl();
      if (!control) return;
      var current = classSelect.value;
      var html = '<option value="">Все классы</option>' +
        '<option value="' + control.className + '">' + control.className + ' (все буквы)</option>';
      classesForControl(control).forEach(function (cls) {
        html += '<option value="' + cls + '">' + cls + '</option>';
      });
      classSelect.innerHTML = html;
      if (current && Array.prototype.some.call(classSelect.options, function (o) { return o.value === current; })) {
        classSelect.value = current;
      }
    }

    function mergeDiscoveredControls() {
      cachedResults.forEach(function (r) {
        if (String(r.workType || '') !== 'test' || !r.lesson) return;
        var exists = known.some(function (c) { return c.lesson === r.lesson; });
        if (!exists) {
          known.push({
            lesson: String(r.lesson),
            label: String(r.lesson),
            className: baseClass(r.className),
            classes: []
          });
        }
      });
    }

    function fileNameFor(control, classFilter) {
      var base = control.lesson.indexOf('Графический') !== -1
        ? 'graphic-editor-6'
        : (control.lesson.indexOf('Системы счисления') !== -1 ? 'numeration-10' : 'control');
      var cls = classFilter ? '-' + classFilter.replace(/\s+/g, '-') : '-all';
      return 'otchet-' + base + cls + '.odt';
    }

    function loadResults() {
      if (!global.Account || !Account.viewResults) {
        return Promise.reject(new Error('Сервер не поддерживает отчёты.'));
      }
      return Account.viewResults().then(function (data) {
        cachedResults = (data && data.results) || [];
        mergeDiscoveredControls();
        renderControls();
        return cachedResults;
      });
    }

    controlSelect.addEventListener('change', renderClasses);

    button.addEventListener('click', function () {
      var control = selectedControl();
      if (!control) return;
      button.disabled = true;
      setStatus('Загружаем результаты…');
      loadResults().then(function (results) {
        var data = buildReportData(results, control, classSelect.value);
        if (!data.rows.length) {
          setStatus('Нет завершённых работ для выбранной контрольной и класса.', 'error');
          return;
        }
        downloadBytes(buildOdt(data), fileNameFor(control, classSelect.value));
        setStatus('✅ Отчёт скачан: ' + data.rows.length + ' ученик(ов).');
      }).catch(function (err) {
        setStatus('Ошибка: ' + (err && err.message ? err.message : err), 'error');
      }).then(function () {
        button.disabled = false;
      });
    });

    renderControls();
    loadResults().then(function (results) {
      setStatus(results.length
        ? 'Готово. Выберите контрольную и класс.'
        : 'Работ пока нет.');
    }).catch(function (err) {
      setStatus('Не удалось загрузить работы: ' + (err && err.message ? err.message : err), 'error');
    });
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', init);
  } else {
    init();
  }

  global.ControlReport = {
    buildOdt: buildOdt,
    buildReportData: buildReportData,
    zipStore: zipStore
  };
})(typeof window !== 'undefined' ? window : this);
