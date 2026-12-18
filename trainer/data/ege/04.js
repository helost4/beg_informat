/* ============================================================
   ЕГЭ · Задание 4. Кодирование и декодирование информации
   ============================================================ */
window.TRAINER_LESSON = {
  "exam": "ege",
  "number": 4,
  "intro": "<b>Задание 4 ЕГЭ</b> — Кодирование и декодирование информации. Задачи КЕГЭ по уровням: базовый, средний и сложный.",
  "theory": [
    {
      "title": "Условие Фано",
      "html": "<p>Префиксный код допускает однозначное декодирование: ни одно кодовое слово не является началом другого (прямое условие Фано). Для обратного условия — ни одно не является окончанием другого.</p><div class=\"example\"><div class=\"ex-title\">Пример</div><p>Коды 0, 10, 11 — префиксные. Если уже есть 0, то коды 01, 00 нельзя.</p></div><div class=\"note tip\">Рисуйте двоичное дерево: 0 — влево, 1 — вправо. Занятый лист нельзя расширять.</div>"
    },
    {
      "title": "Как решать",
      "html": "<p>Выпишите данные, примените формулу/алгоритм, проверьте результат. Если задача с КЕГЭ — можно открыть источник по ссылке под условием.</p>"
    }
  ],
  "sources": [
    {
      "label": "Компьютерный ЕГЭ · kompege.ru",
      "url": "https://kompege.ru/"
    },
    {
      "label": "Поляков · ЕГЭ",
      "url": "https://kpolyakov.spb.ru/school/ege.htm"
    },
    {
      "label": "ФИПИ · ЕГЭ по информатике",
      "url": "https://fipi.ru/ege"
    }
  ],
  "examSource": {
    "label": "Решу ЕГЭ · информатика",
    "url": "https://inf-ege.sdamgia.ru/"
  },
  "blocks": [
    {
      "title": "Базовый уровень · вариант 1",
      "tasks": [
        {
          "id": "ege-4-b1-t1",
          "q": "<p>По каналу связи передаются сообщения, содержащие только пять&nbsp;букв: В, Р, Е, М, Я. Для передачи используется двоичный код, удовлетворяющий условию Фано. Кодовые слова для некоторых букв известны: В – 101, М – 01. Какова минимальная общая длина кодовых слов для всех пяти букв?</p>",
          "answer": "12",
          "hint": "Используйте условие Фано и проверяйте однозначность декодирования.",
          "solution": "<p>Разбор: выполните шаги алгоритма для этого типа задания, проверьте вычисления и граничные случаи.</p><p>Ответ: <b>12</b>.</p>",
          "source": {
            "label": "Компьютерный ЕГЭ · kompege.ru",
            "url": "https://kompege.ru/"
          }
        },
        {
          "id": "ege-4-b1-t2",
          "q": "<p>По каналу связи передаются сообщения, содержащие только семь букв: А, Б, В, Г, Д, Е и Ж. Для передачи используется двоичный код, удовлетворяющий условию Фано. Для буквы А используется кодовое слово 1; для буквы Б используется кодовое слово 01. Какова минимальная общая длина кодовых слов для всех семи букв?</p>",
          "answer": "25",
          "hint": "Используйте условие Фано и проверяйте однозначность декодирования.",
          "solution": "<p>Разбор: выполните шаги алгоритма для этого типа задания, проверьте вычисления и граничные случаи.</p><p>Ответ: <b>25</b>.</p>",
          "source": {
            "label": "Компьютерный ЕГЭ · kompege.ru",
            "url": "https://kompege.ru/"
          }
        },
        {
          "id": "ege-4-b1-t3",
          "q": "<p>(<a href=\"https://vk.com/inf_intensive\" target=\"_blank\">А.Богданов</a>) <span>По каналу связи передаются сообщения, содержащие только буквы Ф, И, З</span>, М, А, Т. Для передачи используется двоичный код, удовлетворяющий условию Фано. Кодовые слова для букв известны: Ф:11; И:000; З:011; М:010; Найдите код минимальной длины для буквы Т. Если таких кодов несколько, укажите код с максимальным числовым значением.</p>",
          "answer": "10",
          "hint": "Используйте условие Фано и проверяйте однозначность декодирования.",
          "solution": "<p>Разбор: выполните шаги алгоритма для этого типа задания, проверьте вычисления и граничные случаи.</p><p>Ответ: <b>10</b>.</p>",
          "source": {
            "label": "Компьютерный ЕГЭ · kompege.ru",
            "url": "https://kompege.ru/"
          }
        },
        {
          "id": "ege-4-b1-t4",
          "q": "<p>По каналу связи передаются сообщения, содержащие только имена переменных: A, B и С, а также знаки арифметических действий (+, -, *, /). Для передачи используется двоичный код, удовлетворяющий условию Фано. Кодовые слова для имен переменных известны:</p>\n<table style=\"border-collapse:collapse;width:200px;border-width:1px;height:67.1718px\" border=\"1\"><colgroup><col style=\"width:50%\"></col><col style=\"width:50%\"></col></colgroup>\n<tbody>\n<tr>\n<td style=\"border-width:1px;padding:0px;height:22.3906px;text-align:center\">A</td>\n<td style=\"border-width:1px;padding:0px;height:22.3906px;text-align:center\">11110</td>\n</tr>\n<tr>\n<td style=\"border-width:1px;padding:0px;height:22.3906px;text-align:center\">B</td>\n<td style=\"border-width:1px;padding:0px;height:22.3906px;text-align:center\">10101</td>\n</tr>\n<tr>\n<td style=\"border-width:1px;padding:0px;height:22.3906px;text-align:center\">C</td>\n<td style=\"border-width:1px;padding:0px;height:22.3906px;text-align:center\">1110</td>\n</tr>\n</tbody>\n</table>\n<p>Найдите наименьшее количество двоичных знаков, которое потребуется для кодирования всех знаков арифметических действий.</p>",
          "answer": "10",
          "hint": "Используйте условие Фано и проверяйте однозначность декодирования.",
          "solution": "<p>Разбор: выполните шаги алгоритма для этого типа задания, проверьте вычисления и граничные случаи.</p><p>Ответ: <b>10</b>.</p>",
          "source": {
            "label": "Компьютерный ЕГЭ · kompege.ru",
            "url": "https://kompege.ru/"
          }
        },
        {
          "id": "ege-4-b1-t5",
          "q": "<p>По каналу связи передаются сообщения, содержащие только шесть букв: В, О, Л, Ы, Н, А. Для передачи используется неравномерный двоичный код, удовлетворяющий условию Фано. </p><p>Для букв В, О, Л, Н, А используются кодовые слова 01011, 00110, 01111, 00001, 0001 соответственно. </p><p>Укажите кратчайшее кодовое слово для буквы Ы, удовлетворяющее условию Фано. Если таких кодов несколько, укажите код с <strong>наибольшим</strong> числовым значением. </p>",
          "answer": "1",
          "hint": "Используйте условие Фано и проверяйте однозначность декодирования.",
          "solution": "<p>Разбор: выполните шаги алгоритма для этого типа задания, проверьте вычисления и граничные случаи.</p><p>Ответ: <b>1</b>.</p>",
          "source": {
            "label": "Компьютерный ЕГЭ · kompege.ru",
            "url": "https://kompege.ru/"
          }
        },
        {
          "id": "ege-4-b1-t6",
          "q": "<p><a href=\"https://vk.com/leonid_shastin\" target=\"_blank\" rel=\"noopener\"><strong>(Л. Шастин)</strong></a><strong>&nbsp;</strong>По каналу связи передаются сообщения, содержащие только буквы А, Б, В, Г, Д. Для передачи используется двоичный код, удовлетворяющий условию Фано. Кодовые слова для букв известны: А &ndash; 0, Б &ndash; 10, В - 111. Найдите код минимальной длины для буквы Г. Если таких кодов несколько, укажите код с&nbsp;<strong>минимальным</strong> числовым значением.</p>\n<p>Примечание: условие Фано означает, что ни одно кодовое слово не является началом другого кодового слова.</p>",
          "answer": "1100",
          "hint": "Используйте условие Фано и проверяйте однозначность декодирования.",
          "solution": "<p>Разбор: выполните шаги алгоритма для этого типа задания, проверьте вычисления и граничные случаи.</p><p>Ответ: <b>1100</b>.</p>",
          "source": {
            "label": "Компьютерный ЕГЭ · kompege.ru",
            "url": "https://kompege.ru/"
          }
        },
        {
          "id": "ege-4-b1-t7",
          "q": "<p>По каналу связи передаются шифрованные сообщения, содержащие только 10 букв: А, Б, Е, И, К, Л, Р, С, Т, У; для передачи используется неравномерный двоичный код. Для девяти букв слова известны.</p><p><img src=\"data:image/png;base64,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\"></p><p>Укажите кратчайшее кодовое слово для буквы К, при котором код будет удовлетворять условию Фано. Если таких кодов несколько, укажите код с наибольшим числовым значением.</p><p><em>Примечание:</em>&nbsp;Условие Фано означает, что никакое кодовое слово не является началом другого кодового слова.</p>",
          "answer": "1011",
          "hint": "Используйте условие Фано и проверяйте однозначность декодирования.",
          "solution": "<p>Разбор: выполните шаги алгоритма для этого типа задания, проверьте вычисления и граничные случаи.</p><p>Ответ: <b>1011</b>.</p>",
          "source": {
            "label": "Компьютерный ЕГЭ · kompege.ru",
            "url": "https://kompege.ru/"
          }
        },
        {
          "id": "ege-4-b1-t8",
          "q": "<p><a href=\"https://t.me/infkege\" target=\"_blank\">(М. Ишимов)</a> По каналу связи передаются шифрованные сообщения, содержащие только четыре буквы: А, Б, В, и Г. Для передачи используется двоичный код, удовлетворяющий условию Фано. Это условие обеспечивает возможность однозначной расшифровки закодированных сообщений. Для трёх букв кодовые слова известны А – 0, Б – 1110, В - 1010.</p><p>Укажите кратчайшее кодовое слово для буквы Г, при котором код будет допускать однозначное декодирование. Если таких кодов несколько, укажите код с наибольшим числовым значением.</p>",
          "answer": "110",
          "hint": "Используйте условие Фано и проверяйте однозначность декодирования.",
          "solution": "<p>Разбор: выполните шаги алгоритма для этого типа задания, проверьте вычисления и граничные случаи.</p><p>Ответ: <b>110</b>.</p>",
          "source": {
            "label": "Компьютерный ЕГЭ · kompege.ru",
            "url": "https://kompege.ru/"
          }
        },
        {
          "id": "ege-4-b1-t9",
          "q": "<p>По каналу связи передаются шифрованные сообщения, содержащие только шесть букв: А, Б, В, Г, Д, Е. Для передачи используется неравномерный двоичный код. Для букв А, Б, В и Г используются кодовые слова 0, 11, 1000, 1011 соответственно.</p>\n<p>Укажите минимальную сумму длин кодовых слов для букв Д и Е, при котором код будет удовлетворять условию Фано.</p>\n<p><em>Примечание</em>. Условие Фано означает, что никакое кодовое слово не является началом другого кодового слова. Это обеспечивает возможность однозначной расшифровки закодированных сообщений.</p>",
          "answer": "8",
          "hint": "Используйте условие Фано и проверяйте однозначность декодирования.",
          "solution": "<p>Разбор: выполните шаги алгоритма для этого типа задания, проверьте вычисления и граничные случаи.</p><p>Ответ: <b>8</b>.</p>",
          "source": {
            "label": "Компьютерный ЕГЭ · kompege.ru",
            "url": "https://kompege.ru/"
          }
        },
        {
          "id": "ege-4-b1-t10",
          "q": "<p class=\"western\" align=\"justify\">По каналу связи передаются сообщения, содержащие только буквы: Б, К, Л, О, Н. Для передачи используется двоичный код, удовлетворяющий условию Фано. Кодовые слова для некоторых букв известны: Б – 1001, К – 11.</p>\n<p class=\"western\" align=\"justify\">Для трёх оставшихся букв Л, Н и О кодовые слова неизвестны. Какое <strong>наименьшее</strong> количество двоичных знаков требуется для кодирования слова КОЛОКОЛ?</p>\n<p class=\"western\" align=\"justify\"><em>Примечание</em>. Условие Фано означает, что никакое кодовое слово не является началом другого кодового слова. Это обеспечивает возможность однозначной расшифровки закодированных сообщений.</p>",
          "answer": "13",
          "hint": "Используйте условие Фано и проверяйте однозначность декодирования.",
          "solution": "<p>Разбор: выполните шаги алгоритма для этого типа задания, проверьте вычисления и граничные случаи.</p><p>Ответ: <b>13</b>.</p>",
          "source": {
            "label": "Компьютерный ЕГЭ · kompege.ru",
            "url": "https://kompege.ru/"
          }
        }
      ]
    },
    {
      "title": "Базовый уровень · вариант 2",
      "tasks": [
        {
          "id": "ege-4-b2-t1",
          "q": "<p>Для кодирования некоторой последовательности, состоящей из букв А, Б, В, Г, Д, Е, Ж, З, решили использовать неравномерный двоичный код, удовлетворяющий условию Фано. Для букв А, Б, В, Г, Д, Е использовали соответственно кодовые слова 11, 0010, 100, 0011, 01, 000. Укажите кратчайшее возможное кодовое слово для буквы Ж, при котором код будет допускать однозначное декодирование. Если таких кодов несколько, укажите код с наименьшим числовым значением.</p>\n<p>Примечание: Условие Фано означает, что никакое кодовое слово не является началом другого кодового слова.</p>",
          "answer": "1010",
          "hint": "Используйте условие Фано и проверяйте однозначность декодирования.",
          "solution": "<p>Разбор: выполните шаги алгоритма для этого типа задания, проверьте вычисления и граничные случаи.</p><p>Ответ: <b>1010</b>.</p>",
          "source": {
            "label": "Компьютерный ЕГЭ · kompege.ru",
            "url": "https://kompege.ru/"
          }
        },
        {
          "id": "ege-4-b2-t2",
          "q": "<p><strong><a href=\"https://vk.com/id159260657\">(Д. Бахтиев)</a></strong> По каналу связи передаются сообщения, содержащие только семь букв: С, В, Е, Т, И, Л, и О. Для передачи используется двоичный код, удовлетворяющий условию Фано. Кодовые слова для некоторых букв известны:</p>\n<table style=\"border-collapse:collapse;width:200px;border-width:1px\" border=\"1\"><colgroup><col style=\"width:48%\"></col><col style=\"width:52.2667%\"></col></colgroup>\n<tbody>\n<tr>\n<td style=\"height:22.3828px;text-align:center;border-width:1px;padding:0px\">С</td>\n<td style=\"height:22.3828px;text-align:center;border-width:1px;padding:0px\">11</td>\n</tr>\n<tr>\n<td style=\"height:22.3828px;text-align:center;border-width:1px;padding:0px\">В</td>\n<td style=\"height:22.3828px;text-align:center;border-width:1px;padding:0px\">01</td>\n</tr>\n<tr>\n<td style=\"height:22.3828px;text-align:center;border-width:1px;padding:0px\">Е</td>\n<td style=\"height:22.3828px;text-align:center;border-width:1px;padding:0px\">101</td>\n</tr>\n<tr>\n<td style=\"height:22.3828px;text-align:center;border-width:1px;padding:0px\">Т</td>\n<td style=\"height:22.3828px;text-align:center;border-width:1px;padding:0px\">1000</td>\n</tr>\n<tr>\n<td style=\"height:22.3828px;text-align:center;border-width:1px;padding:0px\">И</td>\n<td style=\"height:22.3828px;text-align:center;border-width:1px;padding:0px\">00</td>\n</tr>\n<tr>\n<td style=\"height:22.3828px;text-align:center;border-width:1px;padding:0px\">Л</td>\n<td style=\"height:22.3828px;text-align:center;border-width:1px;padding:0px\"> </td>\n</tr>\n<tr>\n<td style=\"height:22.3828px;text-align:center;border-width:1px;padding:0px\">О</td>\n<td style=\"height:22.3828px;text-align:center;border-width:1px;padding:0px\"> </td>\n</tr>\n</tbody>\n</table>\n<p>Какое наименьшее количество двоичных знаков потребуется для кодирования двух оставшихся букв?<br />В ответе запишите сумму длин кодовых слов для букв: Л, О.</p>\n<p><em>Примечание. </em>Условие Фано означает, что никакое кодовое слово не является началом другого кодового. Это обеспечивает возможность однозначной расшифровки закодированных сообщений.</p>",
          "answer": "10",
          "hint": "Используйте условие Фано и проверяйте однозначность декодирования.",
          "solution": "<p>Разбор: выполните шаги алгоритма для этого типа задания, проверьте вычисления и граничные случаи.</p><p>Ответ: <b>10</b>.</p>",
          "source": {
            "label": "Компьютерный ЕГЭ · kompege.ru",
            "url": "https://kompege.ru/"
          }
        },
        {
          "id": "ege-4-b2-t3",
          "q": "<p>По каналу связи передаются сообщения, содержащие только восемь букв: А, Б, В, Г, Д, Е, Ж и З. Для передачи используется двоичный код, удовлетворяющий условию Фано.<br />Кодовые слова для некоторых букв известны:</p>\n<table style=\"border-collapse:collapse;width:200px;border-width:1px\" border=\"1\"><colgroup><col style=\"width:49.9023%\"></col><col style=\"width:49.9023%\"></col></colgroup>\n<tbody>\n<tr>\n<td style=\"border-width:1px;padding:0px;text-align:center\">А</td>\n<td style=\"border-width:1px;padding:0px;text-align:center\">00</td>\n</tr>\n<tr>\n<td style=\"border-width:1px;padding:0px;text-align:center\">Б</td>\n<td style=\"border-width:1px;padding:0px;text-align:center\">1000</td>\n</tr>\n<tr>\n<td style=\"border-width:1px;padding:0px;text-align:center\">В</td>\n<td style=\"border-width:1px;padding:0px;text-align:center\">101</td>\n</tr>\n<tr>\n<td style=\"border-width:1px;padding:0px;text-align:center\">Г</td>\n<td style=\"border-width:1px;padding:0px;text-align:center\">1001</td>\n</tr>\n<tr>\n<td style=\"border-width:1px;padding:0px;text-align:center\">Д</td>\n<td style=\"border-width:1px;padding:0px;text-align:center\">01</td>\n</tr>\n<tr>\n<td style=\"border-width:1px;padding:0px;text-align:center\">Е</td>\n<td style=\"border-width:1px;padding:0px;text-align:center\">110</td>\n</tr>\n</tbody>\n</table>\n<p>Какое <strong>наименьшее </strong>количество двоичных знаков потребуется для кодирования двух оставшихся букв?</p>\n<p>В ответе запишите суммарную длину кодовых слов для букв: Ж, З.</p>\n<p><em>Примечание</em>. Условие Фано означает, что никакое кодовое слово не является началом другого кодового слова.<br />Это обеспечивает возможность однозначной расшифровки закодированных сообщений.</p>",
          "answer": "8",
          "hint": "Используйте условие Фано и проверяйте однозначность декодирования.",
          "solution": "<p>Разбор: выполните шаги алгоритма для этого типа задания, проверьте вычисления и граничные случаи.</p><p>Ответ: <b>8</b>.</p>",
          "source": {
            "label": "Компьютерный ЕГЭ · kompege.ru",
            "url": "https://kompege.ru/"
          }
        },
        {
          "id": "ege-4-b2-t4",
          "q": "<p>Для кодирования растрового рисунка, напечатанного с использованием семи красок, применили неравномерный двоичный код. Для кодирования цветов используют кодовые слова.</p>\n<table style=\"border-collapse:collapse;width:300px;border-width:1px\" border=\"1\"><colgroup><col style=\"width:50%\"></col><col style=\"width:50%\"></col></colgroup>\n<tbody>\n<tr>\n<td style=\"border-width:1px;padding:0px;text-align:center\"><strong>Цвет</strong></td>\n<td style=\"border-width:1px;padding:0px;text-align:center\"><strong>Кодовое слово</strong></td>\n</tr>\n<tr>\n<td style=\"border-width:1px;padding:0px;text-align:center\">Белый</td>\n<td style=\"border-width:1px;padding:0px;text-align:center\">11110</td>\n</tr>\n<tr>\n<td style=\"border-width:1px;padding:0px;text-align:center\">Зеленый</td>\n<td style=\"border-width:1px;padding:0px;text-align:center\">0101</td>\n</tr>\n<tr>\n<td style=\"border-width:1px;padding:0px;text-align:center\">Красный</td>\n<td style=\"border-width:1px;padding:0px;text-align:center\">11000</td>\n</tr>\n<tr>\n<td style=\"border-width:1px;padding:0px;text-align:center\">Синий</td>\n<td style=\"border-width:1px;padding:0px;text-align:center\"> </td>\n</tr>\n<tr>\n<td style=\"border-width:1px;padding:0px;text-align:center\">Фиолетовый</td>\n<td style=\"border-width:1px;padding:0px;text-align:center\">10101</td>\n</tr>\n<tr>\n<td style=\"border-width:1px;padding:0px;text-align:center\">Черный</td>\n<td style=\"border-width:1px;padding:0px;text-align:center\"> </td>\n</tr>\n<tr>\n<td style=\"border-width:1px;padding:0px;text-align:center\">Желтый</td>\n<td style=\"border-width:1px;padding:0px;text-align:center\">00</td>\n</tr>\n</tbody>\n</table>\n<p>Укажите минимальное произведение длин кодовых слов для синего и чёрного цвета, при котором код будет удовлетворять условию Фано.<br /><em>Примечание.</em> Условие Фано означает, что никакое кодовое слово не является началом другого кодового слова. Это обеспечивает возможность однозначной расшифровки закодированных растровых изображений.</p>",
          "answer": "9",
          "hint": "Используйте условие Фано и проверяйте однозначность декодирования.",
          "solution": "<p>Разбор: выполните шаги алгоритма для этого типа задания, проверьте вычисления и граничные случаи.</p><p>Ответ: <b>9</b>.</p>",
          "source": {
            "label": "Компьютерный ЕГЭ · kompege.ru",
            "url": "https://kompege.ru/"
          }
        },
        {
          "id": "ege-4-b2-t5",
          "q": "<p><a href=\"https://vk.com/leonid_shastin\" target=\"_blank\"><strong>(Л. Шастин)</strong></a> По каналу связи передаются сообщения, содержащие только пять букв: А, Б, В, Г и Д. Для передачи используется двоичный код, удовлетворяющий условию Фано. Для букв А, Б, В, Г используются такие кодовые слова: А – 1010; Б – 1100; В – 0; Г – 111.<br />Укажите кратчайшее кодовое слово для буквы Д, при котором код будет допускать однозначное декодирование. Если таких кодов несколько, укажите код с <strong>наибольшим </strong>числовым значением.</p>\n<p><em>Примечание.</em> Условие Фано означает, что никакое кодовое слово не является началом другого кодового слова. Это обеспечивает возможность однозначной  расшифровки закодированных сообщений.</p>",
          "answer": "100",
          "hint": "Используйте условие Фано и проверяйте однозначность декодирования.",
          "solution": "<p>Разбор: выполните шаги алгоритма для этого типа задания, проверьте вычисления и граничные случаи.</p><p>Ответ: <b>100</b>.</p>",
          "source": {
            "label": "Компьютерный ЕГЭ · kompege.ru",
            "url": "https://kompege.ru/"
          }
        },
        {
          "id": "ege-4-b2-t6",
          "q": "<p>Для кодирования некоторой последовательности, состоящей из букв Л, М, Н, П, Р, решили использовать неравномерный двоичный код, удовлетворяющий условию, что никакое кодовое слово не является началом другого кодового слова. Это условие обеспечивает возможность однозначной расшифровки закодированных сообщений. Для букв Л, М, Н использовали соответственно кодовые слова 00, 01, 11. Для двух оставшихся букв – П и Р – кодовые слова неизвестны. Укажите кратчайшее возможное кодовое слово для буквы П, при котором код будет удовлетворять указанному условию. Если таких кодов несколько, укажите код с <strong>наименьшим</strong> числовым значением.</p>",
          "answer": "100",
          "hint": "Используйте условие Фано и проверяйте однозначность декодирования.",
          "solution": "<p>Разбор: выполните шаги алгоритма для этого типа задания, проверьте вычисления и граничные случаи.</p><p>Ответ: <b>100</b>.</p>",
          "source": {
            "label": "Компьютерный ЕГЭ · kompege.ru",
            "url": "https://kompege.ru/"
          }
        },
        {
          "id": "ege-4-b2-t7",
          "q": "<p>По каналу связи передаются сообщения, содержащие только буквы из набора: А, К, Н, О, П, Ч, Я. Для передачи используется двоичный код, удовлетворяющий условию Фано. Кодовые слова для некоторых букв известны: К - 01, Я - 001. Для пяти оставшихся букв А, О, Н, П и Ч кодовые слова неизвестны. Какое количество двоичных потребуется для кодирования слова КНОПОЧКА, если известно, что оно закодировано минимально возможным количеством двоичных знаков?</p>\n<p>Примечание. Условие Фано означает, что никакое кодовое слово не является началом другого кодового слова. Это обеспечивает возможность однозначной расшифровки закодированных сообщений.</p>",
          "answer": "22",
          "hint": "Используйте условие Фано и проверяйте однозначность декодирования.",
          "solution": "<p>Разбор: выполните шаги алгоритма для этого типа задания, проверьте вычисления и граничные случаи.</p><p>Ответ: <b>22</b>.</p>",
          "source": {
            "label": "Компьютерный ЕГЭ · kompege.ru",
            "url": "https://kompege.ru/"
          }
        },
        {
          "id": "ege-4-b2-t8",
          "q": "<p class=\"western\" align=\"justify\">По каналу связи передаются сообщения, содержащие только буквы: С, Р, К, О, В, Д, Е. Для передачи используется двоичный код, удовлетворяющий условию Фано. Это условие обеспечивает возможность однозначной расшифровки закодированных сообщений. Кодовые слова для некоторых букв известны: К – 00, Р – 010, В – 0110, Д – 10.</p>\n<p class=\"western\" align=\"justify\">Для оставшихся букв С, О и Е кодовые слова неизвестны. Какое <strong>наименьшее</strong> количество двоичных знаков требуется для кодирования слова КРОССВОРД?</p>\n<p class=\"western\" align=\"justify\"><em>Примечание</em>. Условие Фано означает, что никакое кодовое слово не является началом другого кодового слова.</p>\n<p class=\"western\" align=\"justify\">Это обеспечивает возможность однозначной расшифровки закодированных сообщений.</p>",
          "answer": "26",
          "hint": "Используйте условие Фано и проверяйте однозначность декодирования.",
          "solution": "<p>Разбор: выполните шаги алгоритма для этого типа задания, проверьте вычисления и граничные случаи.</p><p>Ответ: <b>26</b>.</p>",
          "source": {
            "label": "Компьютерный ЕГЭ · kompege.ru",
            "url": "https://kompege.ru/"
          }
        },
        {
          "id": "ege-4-b2-t9",
          "q": "<p>По каналу связи передаются шифрованные сообщения, содержащие только десять букв: А, Б, Е, И, К, Л, Р, С, Т, У; для передачи используется неравномерный двоичный код. Для кодирования букв используются кодовые слова. </p>\n<table style=\"border-collapse:collapse;width:400px;border-width:1px;height:156.734px\" border=\"1\"><colgroup><col style=\"width:24.9511%\"></col><col style=\"width:24.9511%\"></col><col style=\"width:24.9511%\"></col><col style=\"width:24.9511%\"></col></colgroup>\n<tbody>\n<tr>\n<td style=\"border-width:1px;padding:0px;text-align:center;height:44.7812px\"><strong>Буква</strong></td>\n<td style=\"border-width:1px;padding:0px;text-align:center;height:44.7812px\"><strong>Кодовое слово</strong></td>\n<td style=\"border-width:1px;padding:0px;text-align:center;height:44.7812px\"><strong>Буква</strong></td>\n<td style=\"border-width:1px;padding:0px;text-align:center;height:44.7812px\"><strong>Кодовое слово</strong></td>\n</tr>\n<tr>\n<td style=\"border-width:1px;padding:0px;text-align:center;height:22.3906px\">А</td>\n<td style=\"border-width:1px;padding:0px;text-align:center;height:22.3906px\">01</td>\n<td style=\"border-width:1px;padding:0px;text-align:center;height:22.3906px\">Л</td>\n<td style=\"border-width:1px;padding:0px;text-align:center;height:22.3906px\"> </td>\n</tr>\n<tr>\n<td style=\"border-width:1px;padding:0px;text-align:center;height:22.3906px\">Б</td>\n<td style=\"border-width:1px;padding:0px;text-align:center;height:22.3906px\">1001</td>\n<td style=\"border-width:1px;padding:0px;text-align:center;height:22.3906px\">Р</td>\n<td style=\"border-width:1px;padding:0px;text-align:center;height:22.3906px\">1000</td>\n</tr>\n<tr>\n<td style=\"border-width:1px;padding:0px;text-align:center;height:22.3906px\">Е</td>\n<td style=\"border-width:1px;padding:0px;text-align:center;height:22.3906px\">001</td>\n<td style=\"border-width:1px;padding:0px;text-align:center;height:22.3906px\">С</td>\n<td style=\"border-width:1px;padding:0px;text-align:center;height:22.3906px\">1010</td>\n</tr>\n<tr>\n<td style=\"border-width:1px;padding:0px;text-align:center;height:22.3906px\">И</td>\n<td style=\"border-width:1px;padding:0px;text-align:center;height:22.3906px\">000</td>\n<td style=\"border-width:1px;padding:0px;text-align:center;height:22.3906px\">Т</td>\n<td style=\"border-width:1px;padding:0px;text-align:center;height:22.3906px\">1101</td>\n</tr>\n<tr>\n<td style=\"border-width:1px;padding:0px;text-align:center;height:22.3906px\">К</td>\n<td style=\"border-width:1px;padding:0px;text-align:center;height:22.3906px\">1011</td>\n<td style=\"border-width:1px;padding:0px;text-align:center;height:22.3906px\">У</td>\n<td style=\"border-width:1px;padding:0px;text-align:center;height:22.3906px\">111</td>\n</tr>\n</tbody>\n</table>\n<p>Укажите кратчайшее кодовое слово для буквы Л, при котором код удовлетворяет условию Фано. Если таких кодов несколько, укажите код с наименьшим числовым значением. <br /><em>Примечание.</em> Условие Фано означает, что никакое кодовое слово не является началом другого кодового слова. Это обеспечивает возможность однозначной расшифровки закодированных сообщений.</p>",
          "answer": "1100",
          "hint": "Используйте условие Фано и проверяйте однозначность декодирования.",
          "solution": "<p>Разбор: выполните шаги алгоритма для этого типа задания, проверьте вычисления и граничные случаи.</p><p>Ответ: <b>1100</b>.</p>",
          "source": {
            "label": "Компьютерный ЕГЭ · kompege.ru",
            "url": "https://kompege.ru/"
          }
        },
        {
          "id": "ege-4-b2-t10",
          "q": "<p>Для кодирования букв Ч, И, Т, А, Й, В, С, Ё, использован неравномерный двоичный код. Для букв А, В, И, Й, Ё, использовали кодовые слова 10, 101, 100, 111, 1101. Какова минимальная общая длина кодовых слов для букв Ч, Т, С, при которых код не будет удовлетворять условию Фано? Известно, что ни одно кодовое слово не совпадает с уже используемыми и длина любого кодового слова более одного символа.</p><p><br></p><p><em>Примечание</em>. Условие Фано означает, что соблюдается одно из двух условий. Либо никакое кодовое слово не является началом другого кодового слова, либо никакое кодовое слово не является окончанием другого кодового слова. Это обеспечивает возможность однозначной расшифровки закодированных сообщений.</p>",
          "answer": "6",
          "hint": "Используйте условие Фано и проверяйте однозначность декодирования.",
          "solution": "<p>Разбор: выполните шаги алгоритма для этого типа задания, проверьте вычисления и граничные случаи.</p><p>Ответ: <b>6</b>.</p>",
          "source": {
            "label": "Компьютерный ЕГЭ · kompege.ru",
            "url": "https://kompege.ru/"
          }
        }
      ]
    },
    {
      "title": "Средний уровень · вариант 1",
      "tasks": [
        {
          "id": "ege-4-b3-t1",
          "q": "<p>В сообщении встречается 50 букв А, 30 букв Б, 20 букв В и 5 букв Г. При его передаче использован неравномерный двоичный код, удовлетворяющий условию Фано, который позволил получить минимальную длину закодированного сообщения. Какова она в битах?</p>",
          "answer": "185",
          "hint": "Используйте условие Фано и проверяйте однозначность декодирования.",
          "solution": "<p>Разбор: выполните шаги алгоритма для этого типа задания, проверьте вычисления и граничные случаи.</p><p>Ответ: <b>185</b>.</p>",
          "source": {
            "label": "Компьютерный ЕГЭ · kompege.ru",
            "url": "https://kompege.ru/"
          }
        },
        {
          "id": "ege-4-b3-t2",
          "q": "<p>Все заглавные буквы русского алфавита закодированы неравномерным двоичным кодом, для которого выполняется условие Фано: никакое кодовое слово не совпадает с началом другого кодового слова. Известно, что слову НЕОГЕН соответствует код 01001111000001. Какой код соответствует слову ГОН?</p>",
          "answer": "10011101",
          "hint": "Используйте условие Фано и проверяйте однозначность декодирования.",
          "solution": "<p>Разбор: выполните шаги алгоритма для этого типа задания, проверьте вычисления и граничные случаи.</p><p>Ответ: <b>10011101</b>.</p>",
          "source": {
            "label": "Компьютерный ЕГЭ · kompege.ru",
            "url": "https://kompege.ru/"
          }
        },
        {
          "id": "ege-4-b3-t3",
          "q": "<p>По каналу связи передаются сообщения, содержащие только шесть букв: А,&nbsp;В,&nbsp;Г,&nbsp;У,&nbsp;С,&nbsp;Т; для передачи используется двоичный код, удовлетворяющий условию Фано. </p><p>Буквы Т,&nbsp;У,&nbsp;С,&nbsp;А имеют коды 10, 000, 11, 001 соответственно.</p><p>Укажите наименьшую возможную длину закодированной последовательности для слова СУСТАВ.</p>",
          "answer": "15",
          "hint": "Используйте условие Фано и проверяйте однозначность декодирования.",
          "solution": "<p>Разбор: выполните шаги алгоритма для этого типа задания, проверьте вычисления и граничные случаи.</p><p>Ответ: <b>15</b>.</p>",
          "source": {
            "label": "Компьютерный ЕГЭ · kompege.ru",
            "url": "https://kompege.ru/"
          }
        },
        {
          "id": "ege-4-b3-t4",
          "q": "<p>По каналу связи передаются сообщения, содержащие только семь букв: А, Б, Г, И, М, Р, Я. Для передачи используется двоичный код, удовлетворяющий условию Фано. Кодовые слова для некоторых букв известны: А — 010, Б — 00, Г — 101. Какое&nbsp;<strong>наименьшее</strong>&nbsp;количество двоичных знаков потребуется для кодирования слова ГРАММ?</p>",
          "answer": "13",
          "hint": "Используйте условие Фано и проверяйте однозначность декодирования.",
          "solution": "<p>Разбор: выполните шаги алгоритма для этого типа задания, проверьте вычисления и граничные случаи.</p><p>Ответ: <b>13</b>.</p>",
          "source": {
            "label": "Компьютерный ЕГЭ · kompege.ru",
            "url": "https://kompege.ru/"
          }
        },
        {
          "id": "ege-4-b3-t5",
          "q": "<p>Для кодирования некоторой последовательности, состоящей из букв А, М, Е, Т, И, С, решили использовать неравномерный двоичный код, гарантирующий однозначное декодирование. Для букв С и М&nbsp;использовали соответственно кодовые слова&nbsp;000 и 0011. Найдите наименьшую возможную длину кодовой последовательности для слова&nbsp;АТТЕСТАТ.</p>",
          "answer": "16",
          "hint": "Используйте условие Фано и проверяйте однозначность декодирования.",
          "solution": "<p>Разбор: выполните шаги алгоритма для этого типа задания, проверьте вычисления и граничные случаи.</p><p>Ответ: <b>16</b>.</p>",
          "source": {
            "label": "Компьютерный ЕГЭ · kompege.ru",
            "url": "https://kompege.ru/"
          }
        },
        {
          "id": "ege-4-b3-t6",
          "q": "<p>Для кодирования некоторой последовательности, состоящей из букв М, И, Н, У, С, О, Т, К, А решили использовать неравномерный двоичный код, гарантирующий однозначное декодирование. Для букв И, У, О и А использовали соответственно кодовые слова 00, 011, 10, 1110. Найдите наименьшую возможную длину кодовой последовательности для слова МУКИИТОСКАСКИМ.</p>",
          "answer": "45",
          "hint": "Используйте условие Фано и проверяйте однозначность декодирования.",
          "solution": "<p>Разбор: выполните шаги алгоритма для этого типа задания, проверьте вычисления и граничные случаи.</p><p>Ответ: <b>45</b>.</p>",
          "source": {
            "label": "Компьютерный ЕГЭ · kompege.ru",
            "url": "https://kompege.ru/"
          }
        },
        {
          "id": "ege-4-b3-t7",
          "q": "<p>Заглавные буквы русского алфавита закодированы неравномерным двоичным кодом, в котором никакое кодовое слово не является началом другого кодового слова. Это условие обеспечивает возможность однозначной расшифровки закодированных сообщений. Известно, что все кодовые слова содержат не меньше двух двоичных знаков, а слову ГОЛОД соответствует код 0100001100111. Какой код соответствует слову ДОГ?</p>",
          "answer": "11100010",
          "hint": "Используйте условие Фано и проверяйте однозначность декодирования.",
          "solution": "<p>Разбор: выполните шаги алгоритма для этого типа задания, проверьте вычисления и граничные случаи.</p><p>Ответ: <b>11100010</b>.</p>",
          "source": {
            "label": "Компьютерный ЕГЭ · kompege.ru",
            "url": "https://kompege.ru/"
          }
        },
        {
          "id": "ege-4-b3-t8",
          "q": "<p>По каналу связи передаются сообщения, содержащие только шесть букв: А, Б, В, К, Н, О. Для передачи используется двоичный код, удовлетворяющий обратному условию Фано. Кодовые слова для некоторых букв известны: Б - 1, В - 10. Укажите наименьшую возможную длину закодированной последовательности для фамилии КАБАНОВ?</p>\n<p><em>Примечание</em>: обратное условие Фано означает, что ни одно кодовое слово не является окончанием другого кодового слова.</p>",
          "answer": "23",
          "hint": "Используйте условие Фано и проверяйте однозначность декодирования.",
          "solution": "<p>Разбор: выполните шаги алгоритма для этого типа задания, проверьте вычисления и граничные случаи.</p><p>Ответ: <b>23</b>.</p>",
          "source": {
            "label": "Компьютерный ЕГЭ · kompege.ru",
            "url": "https://kompege.ru/"
          }
        },
        {
          "id": "ege-4-b3-t9",
          "q": "<p><strong><a href=\"https://vk.com/id159260657\">(Д. Бахтиев)</a> </strong>По каналу связи передаются сообщения, содержащие все буквы русского алфавита. Для передачи используется двоичный код, удовлетворяющий условию Фано. Какое наименьшее количество двоичных знаков потребуется для кодирования слова КОРОМЫСЛО? В ответе укажите только число.</p>\n<p class=\"western\" align=\"justify\"><em>Примечание</em>. Условие Фано означает, что никакое кодовое слово не является началом другого кодового слова. Это обеспечивает возможность однозначной расшифровки закодированных сообщений.</p>",
          "answer": "25",
          "hint": "Используйте условие Фано и проверяйте однозначность декодирования.",
          "solution": "<p>Разбор: выполните шаги алгоритма для этого типа задания, проверьте вычисления и граничные случаи.</p><p>Ответ: <b>25</b>.</p>",
          "source": {
            "label": "Компьютерный ЕГЭ · kompege.ru",
            "url": "https://kompege.ru/"
          }
        },
        {
          "id": "ege-4-b3-t10",
          "q": "<p>По каналу связи передаются сообщения, содержащие только семь букв: П,&nbsp;Р,&nbsp;О,&nbsp;С,&nbsp;Т,&nbsp;А,&nbsp;Я; для передачи используется двоичный код, удовлетворяющий условию Фано. </p><p>Буквы П, О, Р, А имеют коды 110, 01, 001 и 111 соответственно.</p><p>Укажите наименьшую возможную длину закодированной последовательности для слова РОССТАТ.</p><p><br></p><p><em>Примечание</em>. Условие Фано означает, что никакое кодовое слово не является началом другого кодового слова. Это обеспечивает возможность однозначной расшифровки закодированных сообщений.</p>",
          "answer": "20",
          "hint": "Используйте условие Фано и проверяйте однозначность декодирования.",
          "solution": "<p>Разбор: выполните шаги алгоритма для этого типа задания, проверьте вычисления и граничные случаи.</p><p>Ответ: <b>20</b>.</p>",
          "source": {
            "label": "Компьютерный ЕГЭ · kompege.ru",
            "url": "https://kompege.ru/"
          }
        }
      ]
    },
    {
      "title": "Средний уровень · вариант 2",
      "tasks": [
        {
          "id": "ege-4-b4-t1",
          "q": "<p><a href=\"https://vk.com/leonid_shastin\" target=\"_blank\"><strong>(Л. Шастин)</strong></a> По каналу связи передаются сообщения, содержащие только буквы из набора: А, Н, Т, И, Х, Р, У, П , К, О, С, Ь. Для передачи используется двоичный код, удовлетворяющий условию Фано. Это условие обеспечивает возможность однозначной расшифровки закодированных сообщений. Кодовые слова для некоторых букв известны: Т – 1, Р – 00. Какое количество двоичных знаков потребуется для кодирования слова АНТИХРУПКОСТЬ, если известно, что оно закодировано <strong>минимально</strong> возможным количеством двоичных знаков?</p>",
          "answer": "58",
          "hint": "Используйте условие Фано и проверяйте однозначность декодирования.",
          "solution": "<p>Разбор: выполните шаги алгоритма для этого типа задания, проверьте вычисления и граничные случаи.</p><p>Ответ: <b>58</b>.</p>",
          "source": {
            "label": "Компьютерный ЕГЭ · kompege.ru",
            "url": "https://kompege.ru/"
          }
        },
        {
          "id": "ege-4-b4-t2",
          "q": "<p>По каналу связи передаются сообщения, содержащие только буквы из набора: А, К, Л, Н, О. Для передачи используется двоичный код, удовлетворяющий условию Фано. Это условие обеспечивает возможность однозначной расшифровки закодированных сообщений. Кодовые слова для некоторых букв известны: О - 100, К - 111. Для трёх оставшихся букв А, Л и Н кодовые слова неизвестны. Какое количество двоичных знаков потребуется для кодирования слова КАЛАНКА, если известно, что оно закодировано минимально возможным количеством двоичных знаков?</p>",
          "answer": "15",
          "hint": "Используйте условие Фано и проверяйте однозначность декодирования.",
          "solution": "<p>Разбор: выполните шаги алгоритма для этого типа задания, проверьте вычисления и граничные случаи.</p><p>Ответ: <b>15</b>.</p>",
          "source": {
            "label": "Компьютерный ЕГЭ · kompege.ru",
            "url": "https://kompege.ru/"
          }
        },
        {
          "id": "ege-4-b4-t3",
          "q": "<p>По каналу связи передаются сообщения, содержащие только буквы из набора: А, И, К, Л, Н, Т. Для передачи используется двоичный код, удовлетворяющий условию Фано. Это условие обеспечивает возможность однозначной расшифровки закодированных сообщений. Кодовые слова для некоторых букв известны: Л – 0, Н – 11. Для четырёх оставшихся букв А, И, К и Т кодовые слова неизвестны. Какое количество двоичных знаков потребуется для кодирования слова КАЛИТКА, если известно, что оно закодировано минимально возможным количеством двоичных знаков?</p>",
          "answer": "25",
          "hint": "Используйте условие Фано и проверяйте однозначность декодирования.",
          "solution": "<p>Разбор: выполните шаги алгоритма для этого типа задания, проверьте вычисления и граничные случаи.</p><p>Ответ: <b>25</b>.</p>",
          "source": {
            "label": "Компьютерный ЕГЭ · kompege.ru",
            "url": "https://kompege.ru/"
          }
        },
        {
          "id": "ege-4-b4-t4",
          "q": "<p><a href=\"https://vk.com/leonid_shastin\" target=\"_blank\"><strong>(Л. Шастин)</strong></a><strong> </strong>По каналу связи передаются сообщения, содержащие только буквы из набора: Р, Е, В, Н, О, С, Т, Ь. Для передачи используется двоичный код, удовлетворяющий условию Фано. Это условие обеспечивает возможность однозначной расшифровки закодированных сообщений. Кодовые слова для некоторых букв известны: Ь – 0, С – 11. Для шести оставшихся букв кодовые слова неизвестны. Какое количество двоичных знаков потребуется для кодирования слова ВЕРНОСТЬ, если известно, что оно закодировано минимально возможным количеством двоичных знаков?</p>",
          "answer": "31",
          "hint": "Используйте условие Фано и проверяйте однозначность декодирования.",
          "solution": "<p>Разбор: выполните шаги алгоритма для этого типа задания, проверьте вычисления и граничные случаи.</p><p>Ответ: <b>31</b>.</p>",
          "source": {
            "label": "Компьютерный ЕГЭ · kompege.ru",
            "url": "https://kompege.ru/"
          }
        },
        {
          "id": "ege-4-b4-t5",
          "q": "<p><a href=\"https://vk.com/thecakeisfalse\" target=\"_blank\"><strong>(С. Чайкин)</strong></a> По каналу связи передаются сообщения, содержащие только семь букв: Р, Е, К, У, С, И, Я. Для передачи используется двоичный код, удовлетворяющий условию Фано. Кодовые слова для букв известны: Р - 1001, Е - 1010,  К - 1011,  У - 1100, С - 1101, И - 1110, Я - 1111. Как можно сократить код для буквы Р, чтобы сохранялось свойство однозначности декодирования? Если таких кодов несколько, в качестве ответа указать код наименьшей длины.</p><p><em>Примечание:</em>&nbsp;условие Фано означает, что ни одно кодовое слово не является началом другого кодового слова.</p>",
          "answer": "0",
          "hint": "Используйте условие Фано и проверяйте однозначность декодирования.",
          "solution": "<p>Разбор: выполните шаги алгоритма для этого типа задания, проверьте вычисления и граничные случаи.</p><p>Ответ: <b>0</b>.</p>",
          "source": {
            "label": "Компьютерный ЕГЭ · kompege.ru",
            "url": "https://kompege.ru/"
          }
        },
        {
          "id": "ege-4-b4-t6",
          "q": "<p><a href=\"https://vk.com/leonid_shastin\" target=\"_blank\"><strong>(Л. Шастин)</strong></a> Для кодирования некоторой последовательности, состоящей из букв C, G, I, R, A, E, S, T решили использовать неравномерный двоичный код, удовлетворяющий условию Фано. Для букв S и A использовали кодовые слова 10 и 111 соответственно. Определите наименьшую возможную сумму длин всех восьми кодовых слов, учитывая, что кодовые слова оставшихся букв имеют разную длину.</p>\n<p><em>Примечание. Условие Фано означает, что никакое кодовое слово не является началом другого кодового слова. Это обеспечивает возможность однозначной расшифровки закодированных сообщений.</em></p>",
          "answer": "32",
          "hint": "Используйте условие Фано и проверяйте однозначность декодирования.",
          "solution": "<p>Разбор: выполните шаги алгоритма для этого типа задания, проверьте вычисления и граничные случаи.</p><p>Ответ: <b>32</b>.</p>",
          "source": {
            "label": "Компьютерный ЕГЭ · kompege.ru",
            "url": "https://kompege.ru/"
          }
        },
        {
          "id": "ege-4-b4-t7",
          "q": "<p>По каналу связи передаются сообщения, содержащие только шесть&nbsp;букв: О,&nbsp;Т,&nbsp;П,&nbsp;У,&nbsp;С,&nbsp;К. Для передачи используется двоичный код, удовлетворяющий условию Фано. Укажите минимальную возможную длину закодированной последовательности КУСОККОПУСТ, если известно, что код для С – 01.</p><p><em>&nbsp;</em></p><p><em>Примечание</em>. Условие Фано означает, что соблюдается одно из двух условий. Либо никакое кодовое слово не является началом другого кодового слова, либо никакое кодовое слово не является окончанием другого кодового слова. Это обеспечивает возможность однозначной расшифровки закодированных сообщений.</p>",
          "answer": "28",
          "hint": "Используйте условие Фано и проверяйте однозначность декодирования.",
          "solution": "<p>Разбор: выполните шаги алгоритма для этого типа задания, проверьте вычисления и граничные случаи.</p><p>Ответ: <b>28</b>.</p>",
          "source": {
            "label": "Компьютерный ЕГЭ · kompege.ru",
            "url": "https://kompege.ru/"
          }
        },
        {
          "id": "ege-4-b4-t8",
          "q": "<p><a href=\"https://www.youtube.com/@maxim_egeinf\">(М. Попков)</a> Рождественский эльф по каналу связи передает Санта-Клаусу зашифрованное сообщение, содержащее только шесть букв: А, Д, И, М, Н, Р. Для передачи используется неравномерный двоичный код, удовлетворяющий условию Фано. Для букв Д, Р и И используются кодовые слова 0, 11, 101 соответственно.</p>\n<p>Какое количество двоичных знаков потребуется для кодирования слова МАНДАРИН, если известно, что оно закодировано минимально возможным количеством двоичных знаков?</p>\n<p><em>Примечание</em>. Условие Фано означает, что никакое кодовое слово не является началом другого кодового слова. Это обеспечивает возможность однозначной расшифровки закодированных сообщений.</p>",
          "answer": "29",
          "hint": "Используйте условие Фано и проверяйте однозначность декодирования.",
          "solution": "<p>Разбор: выполните шаги алгоритма для этого типа задания, проверьте вычисления и граничные случаи.</p><p>Ответ: <b>29</b>.</p>",
          "source": {
            "label": "Компьютерный ЕГЭ · kompege.ru",
            "url": "https://kompege.ru/"
          }
        },
        {
          "id": "ege-4-b4-t9",
          "q": "<p><a href=\"https://vk.com/leonid_shastin\" target=\"_blank\"><strong>(Л. Шастин)</strong></a> По каналу связи передаются сообщения, содержащие только буквы из набора: С, Ч, А, Т, Ь, Е. Для передачи используется двоичный код, удовлетворяющий условию Фано. Это условие обеспечивает возможность однозначной расшифровки закодированных сообщений. Кодовые слова для некоторых букв известны: Ч – 11, Ь – 00. Для четырёх оставшихся букв С, А, Т, Е кодовые слова неизвестны. Какое количество двоичных знаков потребуется для кодирования слова СЧАСТЬЕ, если известно, что оно закодировано <strong>минимально</strong> возможным количеством двоичных знаков?</p>\n<p><em>Примечание.</em> Условие Фано означает, что никакое кодовое слово не является началом другого кодового слова.</p>",
          "answer": "19",
          "hint": "Используйте условие Фано и проверяйте однозначность декодирования.",
          "solution": "<p>Разбор: выполните шаги алгоритма для этого типа задания, проверьте вычисления и граничные случаи.</p><p>Ответ: <b>19</b>.</p>",
          "source": {
            "label": "Компьютерный ЕГЭ · kompege.ru",
            "url": "https://kompege.ru/"
          }
        },
        {
          "id": "ege-4-b4-t10",
          "q": "<p><a href=\"https://vk.com/inform_web\">(Е. Джобс)</a> По каналу связи передаются сообщения из букв слова ИНФАСОТКА. Для передачи используется двоичный код, удовлетворяющий условию Фано. Это условие обеспечивает возможность однозначной расшифровки закодированных сообщений. Для букв И, Н, Ф, А используются кодовые слова 00, 1010, 1011, 100, соответственно. Какое количество двоичных знаков потребуется для кодирования слова АНТИКАТОНИСТ, если известно, что оно закодировано минимально возможным количеством двоичных знаков?&nbsp;</p>\n<p>Примечание: под условием Фано понимается такой метод кодирования, при котором ни одно кодовое слово не является началом другого кодового слова. Такой способ кодирования позволяет получить однозначно декодируемый код.</p>",
          "answer": "35",
          "hint": "Используйте условие Фано и проверяйте однозначность декодирования.",
          "solution": "<p>Разбор: выполните шаги алгоритма для этого типа задания, проверьте вычисления и граничные случаи.</p><p>Ответ: <b>35</b>.</p>",
          "source": {
            "label": "Компьютерный ЕГЭ · kompege.ru",
            "url": "https://kompege.ru/"
          }
        }
      ]
    },
    {
      "title": "Сложный уровень",
      "tasks": [
        {
          "id": "ege-4-b5-t1",
          "q": "<p>Для кодирования букв А, Б, В, Г, Д, Е, Ж, З, И, использован неравномерный троичный код, удовлетворяющий условию Фано. Для буквы А используется кодовое слово 0; для буквы Б используется кодовое слово 10; для буквы В используется кодовое слово 11; для буквы Г используется кодовое слово 21; для буквы Д используется кодовое слово 22. Какова минимальная общая длина кодовых слов для букв Е, Ж, З, И?</p>",
          "answer": "11",
          "hint": "Используйте условие Фано и проверяйте однозначность декодирования.",
          "solution": "<p>Разбор: выполните шаги алгоритма для этого типа задания, проверьте вычисления и граничные случаи.</p><p>Ответ: <b>11</b>.</p>",
          "source": {
            "label": "Компьютерный ЕГЭ · kompege.ru",
            "url": "https://kompege.ru/"
          }
        },
        {
          "id": "ege-4-b5-t2",
          "q": "<p>По каналу связи передаются шифрованные сообщения, содержащие строчные и прописные буквы латинского алфавита. Для передачи используется неравномерный двоичный код. Каким минимальным количеством бит можно закодировать слово AbraCadabra при условии, что для всех символов выполняется условие Фано?</p><p><em>Примечание</em>. Условие Фано означает, что никакое кодовое слово не является началом другого кодового слова. Это обеспечивает возможность однозначной расшифровки закодированных сообщений.</p>",
          "answer": "28",
          "hint": "Используйте условие Фано и проверяйте однозначность декодирования.",
          "solution": "<p>Разбор: выполните шаги алгоритма для этого типа задания, проверьте вычисления и граничные случаи.</p><p>Ответ: <b>28</b>.</p>",
          "source": {
            "label": "Компьютерный ЕГЭ · kompege.ru",
            "url": "https://kompege.ru/"
          }
        },
        {
          "id": "ege-4-b5-t3",
          "q": "<p><strong><a href=\"https://discord.gg/7Ayj3uNKxU\" target=\"_blank\">(В. Рыбальченко)</a></strong>По каналу связи передаются сообщения, содержащие только буквы В, И, Д, О, С, К, Ю. Для передачи используют двоичный код, удовлетворяющий условию Фано.  Это условие обеспечивает возможность однозначной расшифровки закодированных сообщений. Кодовые слова для некоторых букв известны: В – 01, Д – 11. Необходимо определить кратчайшее кодовое слово для буквы К, такое чтобы последовательность ВИДОСИКИ была закодирована наименьшим количеством двоичных знаков.<br />Если существует несколько подходящих кодовых слов, необходимо выбрать код с наименьшим числовым значением. В ответ укажите найденное кодовое слово.</p>",
          "answer": "000",
          "hint": "Используйте условие Фано и проверяйте однозначность декодирования.",
          "solution": "<p>Разбор: выполните шаги алгоритма для этого типа задания, проверьте вычисления и граничные случаи.</p><p>Ответ: <b>000</b>.</p>",
          "source": {
            "label": "Компьютерный ЕГЭ · kompege.ru",
            "url": "https://kompege.ru/"
          }
        },
        {
          "id": "ege-4-b5-t4",
          "q": "<p>По каналу связи передаются сообщения, содержащие только шесть букв: Т, Е, Н, С, И, В. Для передачи используется двоичный код, удовлетворяющий условию Фано. Кодовые слова для букв известны: Т – 010, Е – 0100, Н – 1100, С – 01000, И – 0110, В – 1110. Как можно сократить код для буквы Н, чтобы сохранялось свойство однозначности декодирования? Если таких кодов несколько, в качестве ответа указать код наименьшей длины.</p><p><strong>Примечание.</strong> Условие Фано означает, что соблюдается одно из двух условий. Либо никакое кодовое слово не является началом другого кодового слова, либо никакое кодовое слово не является окончанием другого кодового слова. Это обеспечивает возможность однозначной расшифровки закодированных сообщений.</p>",
          "answer": "1",
          "hint": "Используйте условие Фано и проверяйте однозначность декодирования.",
          "solution": "<p>Разбор: выполните шаги алгоритма для этого типа задания, проверьте вычисления и граничные случаи.</p><p>Ответ: <b>1</b>.</p>",
          "source": {
            "label": "Компьютерный ЕГЭ · kompege.ru",
            "url": "https://kompege.ru/"
          }
        },
        {
          "id": "ege-4-b5-t5",
          "q": "<p><em><a href=\"https://vk.com/lru__cache\">(М. Шагитов)</a></em> Сообщения, содержащие буквы из набора А, К, Л, М, О, Т, передаются по каналу связи с использованием двоичного кода, который соответствует <strong>прямому условию Фано</strong>. Это условие гарантирует возможность однозначной декодировки переданных сообщений. Кодовые слова для некоторых букв уже известны: А &mdash; 1, Л &mdash; 001. Коды для оставшихся четырех букв К, М, О и Т неизвестны.</p>\n<p>Ваша задача состоит в определении минимального количества двоичных знаков, необходимых для кодирования слова КАМЛОТ, учитывая, что оно закодировано с минимально возможным количеством двоичных знаков.</p>\n<p><em>Примечание:</em> под прямым условием Фано понимается такой метод кодирования, при котором ни одно кодовое слово не является началом другого кодового слова. Такой способ кодирования позволяет получить однозначно декодируемый код.</p>",
          "answer": "18",
          "hint": "Используйте условие Фано и проверяйте однозначность декодирования.",
          "solution": "<p>Разбор: выполните шаги алгоритма для этого типа задания, проверьте вычисления и граничные случаи.</p><p>Ответ: <b>18</b>.</p>",
          "source": {
            "label": "Компьютерный ЕГЭ · kompege.ru",
            "url": "https://kompege.ru/"
          }
        },
        {
          "id": "ege-4-b5-t6",
          "q": "<p>По каналу связи передаются шифрованные сообщения, содержащие только шесть букв: А, Б, В, Г, Д, E. Для передачи используется неравномерный двоичный код. Для букв А, Б, В и Г используются кодовые слова 101, 001, 10001 и 1001 соответственно.</p><p>Укажите самое короткое возможное кодовое слово для буквы Е, при котором код <strong>не будет </strong>удовлетворять условию Фано, при этом в записи самого этого слова должно использоваться более одного символа, а само слово не должно совпадать ни с одним из используемых слов для кодирования букв А, Б, В и Г. Если таких слов несколько, то укажите слово с минимальным числовым значением.</p><p>&nbsp;</p><p><em>Примечание</em>. Условие Фано означает, что никакое кодовое слово не является началом другого кодового слова. </p><p>Это обеспечивает возможность однозначной расшифровки закодированных сообщений.</p>",
          "answer": "00",
          "hint": "Используйте условие Фано и проверяйте однозначность декодирования.",
          "solution": "<p>Разбор: выполните шаги алгоритма для этого типа задания, проверьте вычисления и граничные случаи.</p><p>Ответ: <b>00</b>.</p>",
          "source": {
            "label": "Компьютерный ЕГЭ · kompege.ru",
            "url": "https://kompege.ru/"
          }
        },
        {
          "id": "ege-4-b5-t7",
          "q": "<p style=\"text-align:left\"><a href=\"https://vk.com/leonid_shastin\" target=\"_blank\"><strong>(Л. Шастин)</strong></a> По каналу связи передаются шифрованные сообщения, содержащие только пять букв: A, B, C, D и E. Для передачи используется неравномерный двоичный код. Для букв А, B, C и D используются кодовые слова 00, 01, 10 и 110 соответственно. Укажите самое короткое кодовое слово для буквы E, при котором код <strong>не будет</strong> удовлетворять условию Фано, при этом в записи самого этого слова должно использоваться более двух символов, а само слово не должно совпадать ни с одним из используемых слов для кодирования букв A, B, C и D. Если таких слов несколько, то укажите слово с максимальным числовым значением.</p>\n<p style=\"text-align:left\"><em>Примечание.</em> Условие Фано означает, что никакое кодовое слово не является началом другого кодового слова. Это обеспечивает возможность однозначной расшифровки зикодированных сообщений.</p>",
          "answer": "101",
          "hint": "Используйте условие Фано и проверяйте однозначность декодирования.",
          "solution": "<p>Разбор: выполните шаги алгоритма для этого типа задания, проверьте вычисления и граничные случаи.</p><p>Ответ: <b>101</b>.</p>",
          "source": {
            "label": "Компьютерный ЕГЭ · kompege.ru",
            "url": "https://kompege.ru/"
          }
        },
        {
          "id": "ege-4-b5-t8",
          "q": "<p>Для кодирования некоторой последовательности, состоящей из букв А, Б, В, Г, Д решили использовать неравномерный двоичный код, удовлетворяющий условию Фано. Для букв А, Б, В, Г использовали соответственно кодовые слова 011, 010, 110, 111.</p><p>Укажите кратчайшее возможное кодовое слово для буквы Д, при котором код не будет удовлетворять условию Фано, при этом в записи самого этого слова должно использоваться более одного символа, а само слово не должно совпадать ни с одним из используемых слов для кодирования букв А, Б, В, Г и Д. Если таких кодов несколько, укажите код с наименьшим числовым значением.</p><p>Примечание. Условие Фано означает, что никакое кодовое слово не является началом другого кодового слова. Это обеспечивает возможность однозначной расшифровки закодированных сообщений.</p>",
          "answer": "01",
          "hint": "Используйте условие Фано и проверяйте однозначность декодирования.",
          "solution": "<p>Разбор: выполните шаги алгоритма для этого типа задания, проверьте вычисления и граничные случаи.</p><p>Ответ: <b>01</b>.</p>",
          "source": {
            "label": "Компьютерный ЕГЭ · kompege.ru",
            "url": "https://kompege.ru/"
          }
        },
        {
          "id": "ege-4-b5-t9",
          "q": "<p><strong>(И. Женецкий) </strong>По каналу связи передаются сообщения, содержащие только буквы из набора: А, Г, Е, Н, Т. Для передачи используется двоичный код, удовлетворяющий прямому условию Фано. Это условие обеспечивает возможность однозначной расшифровки закодированных сообщений. Кодовые слова для некоторых букв известны: Г - 01, Е - 100, Т - 101. Для двух оставшихся букв А и Н кодовые слова неизвестны. Какое количество двоичных знаков потребуется для кодирования слова ТАГАНЕГ, если известно, что оно закодировано минимально возможным количеством двоичных знаков?</p><p>&nbsp;</p><p><em>Примечание</em>: под условием Фано понимается такой метод кодирования, при котором ни одно кодовое слово не является началом другого кодового слова. Такой способ кодирования позволяет получить однозначно декодируемый код.</p>",
          "answer": "16",
          "hint": "Используйте условие Фано и проверяйте однозначность декодирования.",
          "solution": "<p>Разбор: выполните шаги алгоритма для этого типа задания, проверьте вычисления и граничные случаи.</p><p>Ответ: <b>16</b>.</p>",
          "source": {
            "label": "Компьютерный ЕГЭ · kompege.ru",
            "url": "https://kompege.ru/"
          }
        },
        {
          "id": "ege-4-b5-t10",
          "q": "<p>Для кодирования букв П,&nbsp;Р,&nbsp;О,&nbsp;Щ,&nbsp;Е,&nbsp;М,&nbsp;Б, использован неравномерный двоичный код. Для букв П,&nbsp;Р,&nbsp;О,&nbsp;Щ,&nbsp;Е, использовали кодовые слова 00,&nbsp;10,&nbsp;1100,&nbsp;111,&nbsp;011. Необходимо закодировать слово БОМБОБОРЩ предварительно расширив описанный выше набор кодовых слов. Каким должно быть кодовое слово для буквы Б, если необходимо закодировать сообщение с помощью минимально возможного количества бит? Используемые кодовые слова должны удовлетворять условию Фано.</p><p><br></p><p><em>Примечание</em>. Условие Фано означает, что соблюдается одно из двух условий. Либо никакое кодовое слово не является началом другого кодового слова, либо никакое кодовое слово не является окончанием другого кодового слова. Это обеспечивает возможность однозначной расшифровки закодированных сообщений.</p>",
          "answer": "010",
          "hint": "Используйте условие Фано и проверяйте однозначность декодирования.",
          "solution": "<p>Разбор: выполните шаги алгоритма для этого типа задания, проверьте вычисления и граничные случаи.</p><p>Ответ: <b>010</b>.</p>",
          "source": {
            "label": "Компьютерный ЕГЭ · kompege.ru",
            "url": "https://kompege.ru/"
          }
        }
      ]
    }
  ]
};
