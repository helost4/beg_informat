/* ============================================================
   ВЫГРУЗКА РЕЗУЛЬТАТОВ УЧЕНИКОВ В EXCEL (.xlsx)
   ============================================================
   Подключать после shared/account.js и shared/control-report.js:
   готовый ZIP-конструктор берётся из ControlReport.zipStore.

   Строки сортируются по классу (5а, 5б, … 10а, 10б …),
   затем по теме, затем по дате попытки.
   ============================================================ */
(function (global) {
  'use strict';

  var COLUMNS = [
    { title: 'Класс', width: 10, get: function (r) { return r.className; } },
    { title: 'Ученик', width: 28, get: function (r) { return r.studentName; } },
    { title: 'Тема', width: 36, get: function (r) { return r.lesson || 'Без темы'; } },
    { title: 'Работа', width: 24, get: function (r) { return workTypeLabel(r.workType); } },
    { title: 'Вариант', width: 16, get: function (r) { return r.variant || ''; } },
    { title: 'Дата и время', width: 18, type: 'date', get: function (r) { return r.timestamp; } },
    { title: 'Баллы', width: 8, type: 'number', get: function (r) { return Number(r.score) || 0; } },
    { title: 'Максимум', width: 10, type: 'number', get: function (r) { return Number(r.maxScore) || 0; } },
    { title: 'Процент', width: 9, type: 'number', get: function (r) { return percent(r.score, r.maxScore); } },
    { title: 'Оценка', width: 8, type: 'number', get: function (r) { return Number(r.grade) || 0; } }
  ];

  function workTypeLabel(type) {
    if (global.Account && typeof global.Account.workTypeLabel === 'function') {
      return global.Account.workTypeLabel(type);
    }
    return String(type || '');
  }

  function percent(score, maxScore) {
    var s = Number(score) || 0;
    var m = Number(maxScore) || 0;
    return m ? Math.round(s / m * 100) : 0;
  }

  /* ---------------- СОРТИРОВКА ---------------- */

  function classParts(value) {
    var text = String(value == null ? '' : value).trim();
    var match = text.match(/^(\d+)\s*(.*)$/);
    if (!match) return { number: 9999, letter: text.toLowerCase() };
    return {
      number: parseInt(match[1], 10),
      letter: String(match[2] || '')
        .replace(/^класс\s*/i, '')
        .trim()
        .toLowerCase()
    };
  }

  function compareClass(a, b) {
    var pa = classParts(a);
    var pb = classParts(b);
    if (pa.number !== pb.number) return pa.number - pb.number;
    if (pa.letter !== pb.letter) return pa.letter.localeCompare(pb.letter, 'ru');
    return String(a || '').localeCompare(String(b || ''), 'ru');
  }

  function compareText(a, b) {
    return String(a || '').localeCompare(String(b || ''), 'ru', { numeric: true });
  }

  function timeOf(row) {
    var ms = new Date(row && row.timestamp).getTime();
    return isFinite(ms) ? ms : 0;
  }

  /** Класс → тема → дата → ученик. Исходный массив не меняется. */
  function sortResults(results) {
    return (results || []).slice().sort(function (a, b) {
      return compareClass(a.className, b.className) ||
        compareText(a.lesson || 'Без темы', b.lesson || 'Без темы') ||
        timeOf(a) - timeOf(b) ||
        compareText(a.studentName, b.studentName) ||
        compareText(a.workType, b.workType);
    });
  }

  /* ---------------- XLSX ---------------- */

  function xmlEscape(value) {
    return String(value == null ? '' : value)
      // Символы, недопустимые внутри XML 1.0.
      .replace(/[\u0000-\u0008\u000B\u000C\u000E-\u001F]/g, '')
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;');
  }

  function columnName(index) {
    var name = '';
    var n = index;
    while (n > 0) {
      var rem = (n - 1) % 26;
      name = String.fromCharCode(65 + rem) + name;
      n = Math.floor((n - 1) / 26);
    }
    return name;
  }

  /** Дата в формате Excel (дни от 30.12.1899, локальное время). */
  function excelSerial(value) {
    var d = new Date(value);
    if (!value || isNaN(d.getTime())) return null;
    var local = Date.UTC(
      d.getFullYear(), d.getMonth(), d.getDate(),
      d.getHours(), d.getMinutes(), d.getSeconds()
    );
    return local / 86400000 + 25569;
  }

  function cellXml(ref, column, row) {
    var value = column.get(row);
    var style = '';

    if (column.type === 'date') {
      var serial = excelSerial(value);
      if (serial === null) return '<c r="' + ref + '"/>';
      return '<c r="' + ref + '" s="2"><v>' + serial.toFixed(10) + '</v></c>';
    }

    if (column.type === 'number') {
      if (value === '' || value == null || !isFinite(Number(value))) {
        return '<c r="' + ref + '"/>';
      }
      return '<c r="' + ref + '"><v>' + Number(value) + '</v></c>';
    }

    var text = String(value == null ? '' : value);
    if (!text) return '<c r="' + ref + '"' + style + '/>';
    return '<c r="' + ref + '" t="inlineStr"' + style + '><is><t xml:space="preserve">' +
      xmlEscape(text) + '</t></is></c>';
  }

  function buildSheetXml(rows) {
    var dataRows = sortResults(rows);
    var lastColumn = columnName(COLUMNS.length);
    var lastRow = dataRows.length + 1;

    var cols = COLUMNS.map(function (column, index) {
      return '<col min="' + (index + 1) + '" max="' + (index + 1) +
        '" width="' + column.width + '" customWidth="1"/>';
    }).join('');

    var header = '<row r="1">' + COLUMNS.map(function (column, index) {
      var ref = columnName(index + 1) + '1';
      return '<c r="' + ref + '" t="inlineStr" s="1"><is><t>' +
        xmlEscape(column.title) + '</t></is></c>';
    }).join('') + '</row>';

    var body = dataRows.map(function (row, rowIndex) {
      var r = rowIndex + 2;
      return '<row r="' + r + '">' + COLUMNS.map(function (column, index) {
        return cellXml(columnName(index + 1) + r, column, row);
      }).join('') + '</row>';
    }).join('');

    return '<?xml version="1.0" encoding="UTF-8" standalone="yes"?>' +
      '<worksheet xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main">' +
        '<sheetViews><sheetView tabSelected="1" workbookViewId="0">' +
          '<pane ySplit="1" topLeftCell="A2" activePane="bottomLeft" state="frozen"/>' +
          '<selection pane="bottomLeft" activeCell="A2" sqref="A2"/>' +
        '</sheetView></sheetViews>' +
        '<sheetFormatPr defaultRowHeight="15"/>' +
        '<cols>' + cols + '</cols>' +
        '<sheetData>' + header + body + '</sheetData>' +
        (dataRows.length
          ? '<autoFilter ref="A1:' + lastColumn + lastRow + '"/>'
          : '') +
      '</worksheet>';
  }

  var CONTENT_TYPES_XML = '<?xml version="1.0" encoding="UTF-8" standalone="yes"?>' +
    '<Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types">' +
      '<Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/>' +
      '<Default Extension="xml" ContentType="application/xml"/>' +
      '<Override PartName="/xl/workbook.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.sheet.main+xml"/>' +
      '<Override PartName="/xl/worksheets/sheet1.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.worksheet+xml"/>' +
      '<Override PartName="/xl/styles.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.styles+xml"/>' +
    '</Types>';

  var ROOT_RELS_XML = '<?xml version="1.0" encoding="UTF-8" standalone="yes"?>' +
    '<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships">' +
      '<Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/officeDocument" Target="xl/workbook.xml"/>' +
    '</Relationships>';

  var WORKBOOK_XML = '<?xml version="1.0" encoding="UTF-8" standalone="yes"?>' +
    '<workbook xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main" ' +
      'xmlns:r="http://schemas.openxmlformats.org/officeDocument/2006/relationships">' +
      '<sheets><sheet name="Результаты" sheetId="1" r:id="rId1"/></sheets>' +
    '</workbook>';

  var WORKBOOK_RELS_XML = '<?xml version="1.0" encoding="UTF-8" standalone="yes"?>' +
    '<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships">' +
      '<Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/worksheet" Target="worksheets/sheet1.xml"/>' +
      '<Relationship Id="rId2" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/styles" Target="styles.xml"/>' +
    '</Relationships>';

  var STYLES_XML = '<?xml version="1.0" encoding="UTF-8" standalone="yes"?>' +
    '<styleSheet xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main">' +
      '<numFmts count="1"><numFmt numFmtId="164" formatCode="dd.mm.yyyy hh:mm"/></numFmts>' +
      '<fonts count="2">' +
        '<font><sz val="11"/><name val="Calibri"/><family val="2"/></font>' +
        '<font><b/><sz val="11"/><name val="Calibri"/><family val="2"/></font>' +
      '</fonts>' +
      '<fills count="3">' +
        '<fill><patternFill patternType="none"/></fill>' +
        '<fill><patternFill patternType="gray125"/></fill>' +
        '<fill><patternFill patternType="solid"><fgColor rgb="FFE8EEF7"/><bgColor indexed="64"/></patternFill></fill>' +
      '</fills>' +
      '<borders count="1"><border><left/><right/><top/><bottom/><diagonal/></border></borders>' +
      '<cellStyleXfs count="1"><xf numFmtId="0" fontId="0" fillId="0" borderId="0"/></cellStyleXfs>' +
      '<cellXfs count="3">' +
        '<xf numFmtId="0" fontId="0" fillId="0" borderId="0" xfId="0"/>' +
        '<xf numFmtId="0" fontId="1" fillId="2" borderId="0" xfId="0" applyFont="1" applyFill="1"/>' +
        '<xf numFmtId="164" fontId="0" fillId="0" borderId="0" xfId="0" applyNumberFormat="1"/>' +
      '</cellXfs>' +
      '<cellStyles count="1"><cellStyle name="Normal" xfId="0" builtinId="0"/></cellStyles>' +
      '<dxfs count="0"/>' +
      '<tableStyles count="0" defaultTableStyle="TableStyleMedium2" defaultPivotStyle="PivotStyleLight16"/>' +
    '</styleSheet>';

  function buildXlsx(results) {
    var zipStore = global.ControlReport && global.ControlReport.zipStore;
    if (typeof zipStore !== 'function') {
      throw new Error('Не найден конструктор ZIP (shared/control-report.js).');
    }

    var utf8 = function (text) { return new TextEncoder().encode(String(text)); };

    return zipStore([
      { name: '[Content_Types].xml', data: utf8(CONTENT_TYPES_XML) },
      { name: '_rels/.rels', data: utf8(ROOT_RELS_XML) },
      { name: 'xl/workbook.xml', data: utf8(WORKBOOK_XML) },
      { name: 'xl/_rels/workbook.xml.rels', data: utf8(WORKBOOK_RELS_XML) },
      { name: 'xl/styles.xml', data: utf8(STYLES_XML) },
      { name: 'xl/worksheets/sheet1.xml', data: utf8(buildSheetXml(results)) }
    ]);
  }

  function fileName(date) {
    var d = date || new Date();
    function p(n) { return String(n).padStart(2, '0'); }
    return 'rezultaty-' + d.getFullYear() + '-' + p(d.getMonth() + 1) + '-' + p(d.getDate()) + '.xlsx';
  }

  function downloadXlsx(results, name) {
    var bytes = buildXlsx(results);
    var blob = new Blob([bytes], {
      type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet'
    });
    var url = URL.createObjectURL(blob);
    var a = document.createElement('a');
    a.href = url;
    a.download = name || fileName();
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    setTimeout(function () { URL.revokeObjectURL(url); }, 1000);
  }

  global.ResultsExport = {
    buildXlsx: buildXlsx,
    downloadXlsx: downloadXlsx,
    sortResults: sortResults,
    classParts: classParts
  };
})(typeof window !== 'undefined' ? window : this);
