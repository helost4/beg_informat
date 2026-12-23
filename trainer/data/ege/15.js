/* ============================================================
   ЕГЭ · Задание 15. Преобразование логических выражений
   ============================================================ */
window.TRAINER_LESSON = {
  "exam": "ege",
  "number": 15,
  "intro": "<b>Задание 15 ЕГЭ</b> — Преобразование логических выражений. Задачи КЕГЭ по уровням: базовый, средний и сложный.",
  "theory": [
    {
      "title": "Что проверяет задание 15 и как мыслить",
      "html": "<p><b>Задание 15</b> просит найти параметр <b>A</b> (число, отрезок, множество), при котором логическая формула верна <b>для любого</b> допустимого значения переменной (обычно <code>x</code>, иногда <code>x, y</code>).</p><p>Удобная аналогия: у вас есть правило-пропуск. Нужно подобрать параметр A так, чтобы правило пропускало <i>всех</i>, кого положено, — без единого исключения. Один «проваленный» x означает, что A выбрано неверно.</p><p>Типы задач в №15:</p><ul><li><b>Отрезки</b> — условие вида <code>x ∈ P</code> (число x попадает на отрезок).</li><li><b>ДЕЛ</b> — условие «x делится на n».</li><li><b>Поразрядная конъюнкция</b> — условие вида <code>x &amp; m = 0</code> (проверка битов числа).</li><li><b>Неравенства</b> — выражения с <code>x, y, A</code>.</li></ul><div class=\"formula\">Общий план: записать формулу → упростить → понять, каким должно быть множество/значение A → взять минимальное/максимальное A по условию.</div>"
    },
    {
      "title": "Обозначения, которые нужно узнавать",
      "html": "<p>В условии ЕГЭ обозначения всегда расшифровывают, но лучше знать их заранее:</p><table class=\"mini-table\" style=\"width:100%;border-collapse:collapse;margin:10px 0;font-size:.92rem;\"><tr><th style=\"border:1px solid #cbd5e1;padding:8px;background:#f1f5f9;\">Обозначение</th><th style=\"border:1px solid #cbd5e1;padding:8px;background:#f1f5f9;\">Как читается</th><th style=\"border:1px solid #cbd5e1;padding:8px;background:#f1f5f9;\">Смысл</th></tr><tr><td style=\"border:1px solid #cbd5e1;padding:8px;text-align:center;\"><code>¬A</code></td><td style=\"border:1px solid #cbd5e1;padding:8px;\">НЕ A</td><td style=\"border:1px solid #cbd5e1;padding:8px;\">наоборот: истина становится ложью</td></tr><tr><td style=\"border:1px solid #cbd5e1;padding:8px;text-align:center;\"><code>A ∧ B</code></td><td style=\"border:1px solid #cbd5e1;padding:8px;\">A И B</td><td style=\"border:1px solid #cbd5e1;padding:8px;\">истинно, только когда верны оба</td></tr><tr><td style=\"border:1px solid #cbd5e1;padding:8px;text-align:center;\"><code>A ∨ B</code></td><td style=\"border:1px solid #cbd5e1;padding:8px;\">A ИЛИ B</td><td style=\"border:1px solid #cbd5e1;padding:8px;\">истинно, когда верно хотя бы одно</td></tr><tr><td style=\"border:1px solid #cbd5e1;padding:8px;text-align:center;\"><code>A → B</code></td><td style=\"border:1px solid #cbd5e1;padding:8px;\">из A следует B</td><td style=\"border:1px solid #cbd5e1;padding:8px;\">ложно только в случае: A верно, а B — нет</td></tr><tr><td style=\"border:1px solid #cbd5e1;padding:8px;text-align:center;\"><code>A ≡ B</code></td><td style=\"border:1px solid #cbd5e1;padding:8px;\">эквиваленция</td><td style=\"border:1px solid #cbd5e1;padding:8px;\">истинно, когда A и B одинаковы</td></tr></table><p><b>Приоритет</b> (если нет скобок): сначала <code>¬</code>, потом <code>∧</code>, потом <code>∨</code>, потом <code>→</code>, в конце <code>≡</code>.</p><p>Аналогия из обычной алгебры: сначала «минус/отрицание», потом «умножение» (И), потом «сложение» (ИЛИ).</p>"
    },
    {
      "title": "Импликация — главный ключ к №15",
      "html": "<p>Импликация <code>A → B</code> — самая частая операция в задании 15. Её удобно «переводить» в более простую форму:</p><div class=\"formula\">A → B = ¬A ∨ B</div><p>Читается так: «из A следует B» означает «либо A не выполнено, либо B выполнено».</p><p><b>Житейская аналогия:</b> обещание «если будет дождь (A), я возьму зонт (B)» нарушается только в одном случае — дождь есть, а зонта нет. Во всех остальных случаях обещание не нарушено.</p><table class=\"mini-table\" style=\"width:100%;border-collapse:collapse;margin:10px 0;font-size:.92rem;\"><tr><th style=\"border:1px solid #cbd5e1;padding:8px;background:#f1f5f9;\">A</th><th style=\"border:1px solid #cbd5e1;padding:8px;background:#f1f5f9;\">B</th><th style=\"border:1px solid #cbd5e1;padding:8px;background:#f1f5f9;\">A → B</th></tr><tr><td style=\"border:1px solid #cbd5e1;padding:8px;text-align:center;\">0</td><td style=\"border:1px solid #cbd5e1;padding:8px;text-align:center;\">0</td><td style=\"border:1px solid #cbd5e1;padding:8px;text-align:center;\">1</td></tr><tr><td style=\"border:1px solid #cbd5e1;padding:8px;text-align:center;\">0</td><td style=\"border:1px solid #cbd5e1;padding:8px;text-align:center;\">1</td><td style=\"border:1px solid #cbd5e1;padding:8px;text-align:center;\">1</td></tr><tr><td style=\"border:1px solid #cbd5e1;padding:8px;text-align:center;\">1</td><td style=\"border:1px solid #cbd5e1;padding:8px;text-align:center;\">0</td><td style=\"border:1px solid #cbd5e1;padding:8px;text-align:center;\"><b>0</b></td></tr><tr><td style=\"border:1px solid #cbd5e1;padding:8px;text-align:center;\">1</td><td style=\"border:1px solid #cbd5e1;padding:8px;text-align:center;\">1</td><td style=\"border:1px solid #cbd5e1;padding:8px;text-align:center;\">1</td></tr></table><p><b>Полезные приёмы:</b></p><ul><li>В программе/Python импликацию <code>A → B</code> удобно заменять на <code>A &lt;= B</code> (для 0/1 это даёт тот же результат).</li><li>В Python сравнения (<code>&lt;=</code>, <code>==</code>) выполняются раньше логических операций — ставьте скобки.</li><li><code>¬(A ∧ B) = ¬A ∨ ¬B</code> и <code>¬(A ∨ B) = ¬A ∧ ¬B</code> — законы де Моргана («НЕ» заходит внутрь и меняет И↔ИЛИ).</li><li><code>A ∨ ¬A = 1</code> (всегда правда), <code>A ∧ ¬A = 0</code> (всегда ложь).</li><li><code>(A → B) ∧ (A → C) = A → (B ∧ C)</code> — из одного условия следуют два требования.</li><li><code>(A → C) ∧ (B → C) = (A ∨ B) → C</code> — если к C ведут два пути, достаточно любого из них.</li></ul>"
    },
    {
      "title": "Логика и множества: один язык для отрезков и ДЕЛ",
      "html": "<p>Многие задачи №15 проще решать, если думать не о формулах, а о <b>множествах</b> значений x.</p><table class=\"mini-table\" style=\"width:100%;border-collapse:collapse;margin:10px 0;font-size:.92rem;\"><tr><th style=\"border:1px solid #cbd5e1;padding:8px;background:#f1f5f9;\">Логика</th><th style=\"border:1px solid #cbd5e1;padding:8px;background:#f1f5f9;\">Множества</th><th style=\"border:1px solid #cbd5e1;padding:8px;background:#f1f5f9;\">Пример</th></tr><tr><td style=\"border:1px solid #cbd5e1;padding:8px;text-align:center;\">A ∧ B</td><td style=\"border:1px solid #cbd5e1;padding:8px;text-align:center;\">пересечение A ∩ B</td><td style=\"border:1px solid #cbd5e1;padding:8px;\">x в P и в Q</td></tr><tr><td style=\"border:1px solid #cbd5e1;padding:8px;text-align:center;\">A ∨ B</td><td style=\"border:1px solid #cbd5e1;padding:8px;text-align:center;\">объединение A ∪ B</td><td style=\"border:1px solid #cbd5e1;padding:8px;\">x в P или в Q</td></tr><tr><td style=\"border:1px solid #cbd5e1;padding:8px;text-align:center;\">¬A</td><td style=\"border:1px solid #cbd5e1;padding:8px;text-align:center;\">дополнение ¬A</td><td style=\"border:1px solid #cbd5e1;padding:8px;\">x не в P</td></tr><tr><td style=\"border:1px solid #cbd5e1;padding:8px;text-align:center;\">A → B</td><td style=\"border:1px solid #cbd5e1;padding:8px;text-align:center;\">A ⊆ B (A внутри B)</td><td style=\"border:1px solid #cbd5e1;padding:8px;\">всякий x из P лежит и в Q</td></tr></table><p><b>Аналогия:</b> отрезки на прямой — это «зоны». Условие <code>(x ∈ P) → (x ∈ Q)</code> значит: «зона P целиком находится внутри зоны Q».</p><p>Полезные обозначения: <code>∅</code> — пустое множество (ничего), <code>I</code> (универсум) — все возможные значения x.</p><ul><li>Если нужно <code>A ∨ X = I</code> (всегда истина), то A должно покрывать всё, что не покрывает X: <b>A должно включать ¬X</b>.</li><li>Если нужно <code>¬A ∨ ¬X = I</code> (то есть <code>A ∧ X = 0</code>), то A не должно пересекаться с X: <b>A должно лежать внутри ¬X</b>.</li></ul><div class=\"formula\">Для отрезков: нарисуй прямую, отметь P и Q, раскрась зоны, где формула без A ложна — именно их должен «закрыть» отрезок A.</div>"
    },
    {
      "title": "Поразрядная конъюнкция (x &amp; m): как читать и решать",
      "html": "<p>Операция <code>x &amp; m</code> (поразрядное И) сравнивает двоичные записи чисел <b>побитово</b>: бит результата равен 1 только там, где 1 стоит в <i>обоих</i> числах. Результат — число.</p><p><b>Пример:</b> <code>29 &amp; 11</code></p><pre style=\"background:#f8fafc;border:1px solid #e2e8f0;border-radius:8px;padding:10px 12px;overflow:auto;\">29 = 11101\n11 = 01011\n----------\n      01001 = 9  (общие единицы только в двух позициях)</pre><p>А вот <code>x &amp; m = 0</code> или <code>≠ 0</code> — это уже <b>логическое</b> условие (истина/ложь).</p><p><b>Как понимать условие на битах:</b></p><ul><li><code>x &amp; K = 0</code> — во всех битах, где у K стоит 1, у x должен стоять 0. Можно считать, что K — «маска запрета»: эти биты в x заняты нулями.</li><li><code>x &amp; K ≠ 0</code> — хотя бы в одном бите, где у K стоит 1, у x тоже стоит 1.</li></ul><p><b>Аналогия:</b> число — это ряд выключателей. Маска K отмечает интересующие выключатели. <code>x &amp; K = 0</code> — все отмеченные выключатели выключены. <code>x &amp; K ≠ 0</code> — среди отмеченных есть хоть один включённый.</p><div class=\"formula\">Ключевое правило (метод битовых масок):<br>импликация <code>(x &amp; M = 0) → (x &amp; K = 0)</code> истинна для ВСЕХ x тогда и только тогда, когда <b>каждая единица числа K есть и в числе M</b> (M «покрывает» K).<br><br>Удобное свойство: <code>(x &amp; K = 0) ∧ (x &amp; M = 0)</code> равносильно <code>(x &amp; (K or M) = 0)</code>.</div><p><b>Практический приём для №15:</b></p><ol><li>Упрости выражение до импликации/условий вида <code>x &amp; ... = 0</code> и <code>x &amp; ... ≠ 0</code>.</li><li>Переведи числа в двоичную запись (в столбик, по битам).</li><li>Посмотри, какие биты «обязаны быть нулями/единицами», и подбери A (его единичные биты) так, чтобы импликация всегда выполнялась.</li><li>Для минимального A бери только те единичные биты, которые реально необходимы.</li></ol>"
    },
    {
      "title": "Алгоритм решения (универсальный)",
      "html": "<ol><li><b>Перепиши условие.</b> Отдельно выпиши, что дано (отрезки/числа/маски) и что нужно: «наименьшее A» или «наибольшее A», «целое/натуральное/неотрицательное».</li><li><b>Упрости формулу.</b> Замени <code>A → B</code> на <code>¬A ∨ B</code>, убери лишние отрицания (де Морган), сгруппируй условия по x.</li><li><b>Переведи в картинку.</b> Для отрезков — нарисуй числовую прямую. Для ДЕЛ — подумай о кратности/НОК. Для битов — выпиши двоичные маски.</li><li><b>Найди «опасные» x.</b> Это значения, где формула становится ложной без помощи A. Именно их должен «покрыть» A.</li><li><b>Подбери A.</b> Минимальное — самое «маленькое» покрытие опасной зоны; максимальное — самое «большое», которое не ломает условие.</li><li><b>Проверь границы.</b> Подставь A и соседнее значение (A−1 / A+1) — это ловит большинство ошибок.</li></ol><div class=\"formula\">Маленькая проверка здравым смыслом: ответ должен соответствовать вопросу (минимум/максимум) и типу числа (натуральное, неотрицательное, целое).</div>"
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
          "id": "ege-15-b1-t1",
          "q": "<p>Укажите наибольшее целое значение А, при котором выражение&nbsp;</p><p><br></p><p><strong>(2x + 3y = 101) ∧ (x + y &lt;&nbsp;A)&nbsp;</strong></p><p><br></p><p>ложно для любых целых положительных значений x и y.</p>",
          "answer": "34",
          "hint": "Упростите логическое выражение и найдите количество решений.",
          "solution": "<p>Разбор: выполните шаги алгоритма для этого типа задания, проверьте вычисления и граничные случаи.</p><p>Ответ: <b>34</b>.</p>",
          "source": {
            "label": "Компьютерный ЕГЭ · kompege.ru",
            "url": "https://kompege.ru/"
          }
        },
        {
          "id": "ege-15-b1-t2",
          "q": "<p>Обозначим через mod(m, n) остаток от деления m на n. Для какого наименьшего натурального числа А формула</p><p><img src=\"data:image/png;base64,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\"></p><p>тождественно истинна при любых целых положительных х?</p>",
          "answer": "7",
          "hint": "Упростите логическое выражение и найдите количество решений.",
          "solution": "<p>Разбор: выполните шаги алгоритма для этого типа задания, проверьте вычисления и граничные случаи.</p><p>Ответ: <b>7</b>.</p>",
          "source": {
            "label": "Компьютерный ЕГЭ · kompege.ru",
            "url": "https://kompege.ru/"
          }
        },
        {
          "id": "ege-15-b1-t3",
          "q": "<p>Для какого наименьшего целого положительного числа А выражение<br />\\( (x &lt; A) \\land (y &lt; 3A) \\lor (2x + y &gt; 128) \\)<br />истинно (т.е. принимает значение 1) при любых целых положительных х и у?</p>",
          "answer": "64",
          "hint": "Упростите логическое выражение и найдите количество решений.",
          "solution": "<p>Разбор: выполните шаги алгоритма для этого типа задания, проверьте вычисления и граничные случаи.</p><p>Ответ: <b>64</b>.</p>",
          "source": {
            "label": "Компьютерный ЕГЭ · kompege.ru",
            "url": "https://kompege.ru/"
          }
        },
        {
          "id": "ege-15-b1-t4",
          "q": "<p>Для какого наименьшего целого неотрицательного числа A выражение<br />\\( (x-3y&lt;A) \\lor (y&gt;400) \\lor (x&gt;56) \\)<br />тождественно истинно, т.е. принимает значение 1 при любых целых положительных x и y?</p>",
          "answer": "54",
          "hint": "Упростите логическое выражение и найдите количество решений.",
          "solution": "<p>Разбор: выполните шаги алгоритма для этого типа задания, проверьте вычисления и граничные случаи.</p><p>Ответ: <b>54</b>.</p>",
          "source": {
            "label": "Компьютерный ЕГЭ · kompege.ru",
            "url": "https://kompege.ru/"
          }
        },
        {
          "id": "ege-15-b1-t5",
          "q": "<p>Для какого наименьшего целого неотрицательного числа А выражение<br />\\( (x \\cdot y &lt; A) \\lor (5 \\cdot x &lt; y) \\lor (486 \\leq x) \\)<br />истинно (т.е. принимает значение 1) при любых целых неотрицательных х и у?</p>",
          "answer": "1176126",
          "hint": "Упростите логическое выражение и найдите количество решений.",
          "solution": "<p>Разбор: выполните шаги алгоритма для этого типа задания, проверьте вычисления и граничные случаи.</p><p>Ответ: <b>1176126</b>.</p>",
          "source": {
            "label": "Компьютерный ЕГЭ · kompege.ru",
            "url": "https://kompege.ru/"
          }
        },
        {
          "id": "ege-15-b1-t6",
          "q": "<p>Для какого наименьшего целого неотрицательного числа \\(А\\) выражение<br>\\((x \\cdot y &lt; A) \\lor (x &lt; y) \\lor (9 &lt; x)\\)<br>тождественно истинно, т.е. принимает значение 1 при любых целых неотрицательных \\(x\\) и \\(y\\)?</p>",
          "answer": "82",
          "hint": "Упростите логическое выражение и найдите количество решений.",
          "solution": "<p>Разбор: выполните шаги алгоритма для этого типа задания, проверьте вычисления и граничные случаи.</p><p>Ответ: <b>82</b>.</p>",
          "source": {
            "label": "Компьютерный ЕГЭ · kompege.ru",
            "url": "https://kompege.ru/"
          }
        },
        {
          "id": "ege-15-b1-t7",
          "q": "<p>(<a href=\"https://vk.com/inf_intensive\" target=\"_blank\">А.Богданов</a>) Для какого наименьшего целого неотрицательного числа А логическое выражение</p>\n<p>(x ⩾ 27) \\/ (2x &lt; 3y) \\/ ((x+2)(y-3) &lt; A)</p>\n<p>тождественно истинно (т.е. принимает значение 1) при любых целых неотрицательных x и y?</p>",
          "answer": "393",
          "hint": "Упростите логическое выражение и найдите количество решений.",
          "solution": "<p>Разбор: выполните шаги алгоритма для этого типа задания, проверьте вычисления и граничные случаи.</p><p>Ответ: <b>393</b>.</p>",
          "source": {
            "label": "Компьютерный ЕГЭ · kompege.ru",
            "url": "https://kompege.ru/"
          }
        },
        {
          "id": "ege-15-b1-t8",
          "q": "<p>Обозначим через ДЕЛ(х, А) утверждение «х делится на А без остатка». Найдите минимальное значение А, для которого выражение <br />\\( ¬ДЕЛ(х,А) ∨ ¬ДЕЛ(х,5) ∨ ДЕЛ(х,35) \\) <br />истинно, то есть принимает значение 1 для любого целого значения х. </p>",
          "answer": "7",
          "hint": "Упростите логическое выражение и найдите количество решений.",
          "solution": "<p>Разбор: выполните шаги алгоритма для этого типа задания, проверьте вычисления и граничные случаи.</p><p>Ответ: <b>7</b>.</p>",
          "source": {
            "label": "Компьютерный ЕГЭ · kompege.ru",
            "url": "https://kompege.ru/"
          }
        },
        {
          "id": "ege-15-b1-t9",
          "q": "<p>На числовой прямой даны два отрезка: B = [36; 75] и C = [60; 110]. Укажите наименьшую возможную длину такого отрезка A, что логическое выражение  </p>\n<p>\\( \\neg (x \\in A) \\to ((x \\in B) \\equiv (x \\in C)) \\)</p>\n<p> истинно (т.е. принимает значение 1) при любом значении переменной х.</p>",
          "answer": "74",
          "hint": "Упростите логическое выражение и найдите количество решений.",
          "solution": "<p>Разбор: выполните шаги алгоритма для этого типа задания, проверьте вычисления и граничные случаи.</p><p>Ответ: <b>74</b>.</p>",
          "source": {
            "label": "Компьютерный ЕГЭ · kompege.ru",
            "url": "https://kompege.ru/"
          }
        },
        {
          "id": "ege-15-b1-t10",
          "q": "<p>Обозначим через ДЕЛ(n, m) утверждение «натуральное число n делится без остатка на натуральное число m».</p><p>Для какого наибольшего натурального числа А формула</p><p>(ДЕЛ(x, 3) → ¬ДЕЛ(x, 2)) ∨ (x - A ≥ 4)</p><p>тождественно истинна (т.е. принимает значение 1) при любом натуральном значении переменной х?</p>",
          "answer": "2",
          "hint": "Упростите логическое выражение и найдите количество решений.",
          "solution": "<p>Разбор: выполните шаги алгоритма для этого типа задания, проверьте вычисления и граничные случаи.</p><p>Ответ: <b>2</b>.</p>",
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
          "id": "ege-15-b2-t1",
          "q": "<p>Обозначим через ДЕЛ(n, m) утверждение «натуральное число n делится без остатка на натуральное число m».&nbsp;</p><p>Для какого наименьшего натурального числа А формула&nbsp;</p><p><br></p><p>(ДЕЛ(x, 2) → ¬ДЕЛ(x, 3)) ∨ (x + A ≥ 100)&nbsp;</p><p><br></p><p>тождественно истинна (т.е. принимает значение 1) при любом натуральном&nbsp;&nbsp;значении переменной х?&nbsp;</p>",
          "answer": "94",
          "hint": "Упростите логическое выражение и найдите количество решений.",
          "solution": "<p>Разбор: выполните шаги алгоритма для этого типа задания, проверьте вычисления и граничные случаи.</p><p>Ответ: <b>94</b>.</p>",
          "source": {
            "label": "Компьютерный ЕГЭ · kompege.ru",
            "url": "https://kompege.ru/"
          }
        },
        {
          "id": "ege-15-b2-t2",
          "q": "<p>Обозначим через ДЕЛ(n, m) утверждение «натуральное число n делится без остатка на натуральное число m». </p>\n<p>Для какого наибольшего натурального числа А логическое выражение</p>\n<p style=\"text-align:left\">\\( ¬ДЕЛ(x, А) → (ДЕЛ(x, 28) → ¬ДЕЛ(x, 49)) \\)</p>\n<p>истинно (т.е. принимает значение 1) при любом натуральном значении переменной х?</p>",
          "answer": "196",
          "hint": "Упростите логическое выражение и найдите количество решений.",
          "solution": "<p>Разбор: выполните шаги алгоритма для этого типа задания, проверьте вычисления и граничные случаи.</p><p>Ответ: <b>196</b>.</p>",
          "source": {
            "label": "Компьютерный ЕГЭ · kompege.ru",
            "url": "https://kompege.ru/"
          }
        },
        {
          "id": "ege-15-b2-t3",
          "q": "<p class=\"docData;DOCY;v5;1928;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\">(<a href=\"https://vk.com/inf_intensive\" target=\"_blank\">А.Богданов</a>) Обозначим через ДЕЛ(n, m) утверждение «натуральное число n делится без остатка на натуральное число m». Для какого наименьшего натурального числа А формула</p>\n<p>(A + x &lt; 123) → (ДЕЛ(x, 5) → ¬ДЕЛ(x, 7))</p>\n<p>тождественно истинна (т.е. принимает значение 1) при любом натуральном значении переменной х?</p>",
          "answer": "88",
          "hint": "Упростите логическое выражение и найдите количество решений.",
          "solution": "<p>Разбор: выполните шаги алгоритма для этого типа задания, проверьте вычисления и граничные случаи.</p><p>Ответ: <b>88</b>.</p>",
          "source": {
            "label": "Компьютерный ЕГЭ · kompege.ru",
            "url": "https://kompege.ru/"
          }
        },
        {
          "id": "ege-15-b2-t4",
          "q": "<p><a href=\"https://vk.com/leonid_shastin\" target=\"_blank\"><strong>(Л. Шастин)</strong></a> На числовой прямой даны два отрезка: \\( В = [34; 72] \\) и \\(С = [32; 61] \\). Укажите наименьшую возможную длину такого отрезка \\( А \\), что логическое выражение</p>\n<p>\\( ((x \\in B) \\to (x \\in A)) \\land (\\neg (x \\in C) \\lor (x \\in A)) \\)</p>\n<p>истинно (т.е. принимает значение 1) при любом значении переменной х.</p>",
          "answer": "40",
          "hint": "Упростите логическое выражение и найдите количество решений.",
          "solution": "<p>Разбор: выполните шаги алгоритма для этого типа задания, проверьте вычисления и граничные случаи.</p><p>Ответ: <b>40</b>.</p>",
          "source": {
            "label": "Компьютерный ЕГЭ · kompege.ru",
            "url": "https://kompege.ru/"
          }
        },
        {
          "id": "ege-15-b2-t5",
          "q": "<p>Обозначим через ДЕЛ(n, m) утверждение натуральное число n делится без остатка на натуральное число m.<br />Для какого наибольшего натурального числа А формула <br />\\( \\text{ДЕЛ}(х, 25) \\to (\\neg \\text{ДЕЛ}(х, А) \\to \\neg \\text{ДЕЛ}(х, 60)) \\) <br />тождественно истинна (т.е. принимает значение 1) при любом натуральном значении переменной х?</p>",
          "answer": "300",
          "hint": "Упростите логическое выражение и найдите количество решений.",
          "solution": "<p>Разбор: выполните шаги алгоритма для этого типа задания, проверьте вычисления и граничные случаи.</p><p>Ответ: <b>300</b>.</p>",
          "source": {
            "label": "Компьютерный ЕГЭ · kompege.ru",
            "url": "https://kompege.ru/"
          }
        },
        {
          "id": "ege-15-b2-t6",
          "q": "<p><a href=\"https://vk.com/inform_web\">(Е. Джобс)</a> Обозначим через m&amp;n поразрядную конъюнкцию неотрицательных целых чисел m и n. Так, например, 14&amp;5 = 1110<sub>2</sub>&amp;0101<sub>2</sub> = 0100<sub>2</sub> = 4. Найдите минимальное значение А, при котором значение выражения<br />\\( (x \\&amp; 103 = 0) ∧ (x \\&amp; 94 ≠ 0) → (x \\&amp; A ≠ 0) \\)<br />тождественно истинно, то есть принимает значение 1 при любом натуральном значении х.</p>",
          "answer": "24",
          "hint": "Упростите логическое выражение и найдите количество решений.",
          "solution": "<p>Разбор: выполните шаги алгоритма для этого типа задания, проверьте вычисления и граничные случаи.</p><p>Ответ: <b>24</b>.</p>",
          "source": {
            "label": "Компьютерный ЕГЭ · kompege.ru",
            "url": "https://kompege.ru/"
          }
        },
        {
          "id": "ege-15-b2-t7",
          "q": "<p>Обозначим через ДЕЛ(n, m) утверждение «натуральное число n делится без остатка на натуральное число m». Пусть на числовой прямой дан отрезок B = [70, 90]. Для какого наибольшего натурального числа А логическое выражение<br />ДЕЛ(x, А) ∨ ((x ∈ B) → ¬ДЕЛ(x, 22))<br />истинно (т.е. принимает значение 1) при любом целом положительном значении переменной х?</p>",
          "answer": "88",
          "hint": "Упростите логическое выражение и найдите количество решений.",
          "solution": "<p>Разбор: выполните шаги алгоритма для этого типа задания, проверьте вычисления и граничные случаи.</p><p>Ответ: <b>88</b>.</p>",
          "source": {
            "label": "Компьютерный ЕГЭ · kompege.ru",
            "url": "https://kompege.ru/"
          }
        },
        {
          "id": "ege-15-b2-t8",
          "q": "<p><a href=\"https://vk.com/leonid_shastin\" target=\"_blank\"><strong>(Л. Шастин)</strong></a><strong> </strong>Обозначим через \\( m\\&amp;n \\) поразрядную конъюнкцию неотрицательных целых чисел \\( m \\) и \\( n \\). Так, например, \\( 14\\&amp;5 \\) = \\( 1110_{2}\\&amp;0101_{2} = 0100_{2} = 4 \\). Для какого наименьшего натурального числа \\( A \\) формула</p>\n<p>\\( x\\&amp;57 = 0  \\lor (x\\&amp;23 = 0 \\to \\lnot(x\\&amp;A = 0)) \\)</p>\n<p>истинна при всех натуральных значениях переменной \\( x \\) ?</p>",
          "answer": "40",
          "hint": "Упростите логическое выражение и найдите количество решений.",
          "solution": "<p>Разбор: выполните шаги алгоритма для этого типа задания, проверьте вычисления и граничные случаи.</p><p>Ответ: <b>40</b>.</p>",
          "source": {
            "label": "Компьютерный ЕГЭ · kompege.ru",
            "url": "https://kompege.ru/"
          }
        },
        {
          "id": "ege-15-b2-t9",
          "q": "<p>Обозначим через m &amp; n поразрядную конъюнкцию неотрицательных целых чисел m и n. Так, например, 14 &amp; 5 = 1110<sub>2</sub>&amp; 0101<sub>2</sub> = 0100<sub>2</sub> = 4. Для какого наименьшего неотрицательного целого числа А формула </p>\n<p>\\( ((x \\&amp; 52 ≠ 0) \\land (x \\&amp; 36 = 0)) → ¬ (x \\&amp; А = 0) \\)</p>\n<p>тождественно истинна (т.е. принимает значение 1) при любом неотрицательном целом значении переменной х?</p>",
          "answer": "16",
          "hint": "Упростите логическое выражение и найдите количество решений.",
          "solution": "<p>Разбор: выполните шаги алгоритма для этого типа задания, проверьте вычисления и граничные случаи.</p><p>Ответ: <b>16</b>.</p>",
          "source": {
            "label": "Компьютерный ЕГЭ · kompege.ru",
            "url": "https://kompege.ru/"
          }
        },
        {
          "id": "ege-15-b2-t10",
          "q": "<p>Элементами множеств А, P и Q являются натуральные числа, причём P = { 2, 4, 6, 8, 10, 12, 14, 16, 18, 20, 22, 24, 26, 28, 30} и Q = {1, 4, 7, 10, 13, 16, 19, 22, 25, 28, 31}. Известно, что выражение</p>\n<p>\\( ((x ∈ A) → (x ∈ P)) ∧ ((x ∈ Q) → (x ∉ A)) \\)</p>\n<p>истинно (т. е. принимает значение 1) при любом значении переменной х. Определите наибольшее возможное количество элементов множества A. </p>",
          "answer": "10",
          "hint": "Упростите логическое выражение и найдите количество решений.",
          "solution": "<p>Разбор: выполните шаги алгоритма для этого типа задания, проверьте вычисления и граничные случаи.</p><p>Ответ: <b>10</b>.</p>",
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
          "id": "ege-15-b3-t1",
          "q": "<p>Укажите наименьшее целое значение А, при котором выражение</p><p><br></p><p><strong>(25x + 8y ≠ 10000) ∨ ((A &gt; x) ∧ (A &gt; y))</strong></p><p><br></p><p>истинно для любых целых неотрицательных значений x и y.</p>",
          "answer": "1251",
          "hint": "Упростите логическое выражение и найдите количество решений.",
          "solution": "<p>Разбор: выполните шаги алгоритма для этого типа задания, проверьте вычисления и граничные случаи.</p><p>Ответ: <b>1251</b>.</p>",
          "source": {
            "label": "Компьютерный ЕГЭ · kompege.ru",
            "url": "https://kompege.ru/"
          }
        },
        {
          "id": "ege-15-b3-t2",
          "q": "<p>Для какого наименьшего целого неотрицательного числа А логическое выражение<br />\\( (78 125 \\neq y+4x) \\lor (A&gt;x) \\land (A &gt; y) \\)<br />истинно (т.е. принимает значение 1) при любых целых положительных х и у?</p>",
          "answer": "78122",
          "hint": "Упростите логическое выражение и найдите количество решений.",
          "solution": "<p>Разбор: выполните шаги алгоритма для этого типа задания, проверьте вычисления и граничные случаи.</p><p>Ответ: <b>78122</b>.</p>",
          "source": {
            "label": "Компьютерный ЕГЭ · kompege.ru",
            "url": "https://kompege.ru/"
          }
        },
        {
          "id": "ege-15-b3-t3",
          "q": "<p>На числовой прямой даны два отрезка: P = [44; 49] и Q = [28; 53]. Укажите наибольшую возможную длину такого отрезка A, что формула</p><p><img src=\"data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAVAAAAAqCAYAAADlJgPKAAAWL0lEQVR4Ae3dBZAktxUGYDtmx8wYMztmhpiZ2TEzM0PMzMzMjEkM5ZiZY2afmZnt2Fbu6ypd9fY1zezueeeqX9XUzkxLLelJevrf/17PDhEaaTTQaKDRQKOBtjQwRFu1mkqNBhoNNBpoNBAaA9osgkYDjQYaDbSpgcaAtqm4plqjgUYDjQYaA9qsgUYDjQYaDbSpgcaAtqm4plqjgUYDjQYaA9qsgUYDjQYaDbSpgcaAtqm4plqjgUYDjQYaA9qsgUYDjQYaDbSpgW4b0H79+oUff/yxtPm33347fPfdd6VlBqeLv/32W3jllVcGpyENGMsXX3wRvvrqqwGfB/c3v//+e/joo4/Cr7/+WjhU8/3JJ5+EX375pbBMX7nwv//9L7z77rsd0dee1tlbb70VjL8npW0DatFcc8014R//+EfhhrL4rrzyyrDffvsFG29wlnvvvTdcfvnlyRCN+8QTTwzHHHNM+PbbbwebYd92223JXNqAnSivv/56OOWUU5LX6aefHk477bRw6qmnhpNPPjmcffbZ4aabbgr33Xdf+Prrr7sM74477gh77713sAGLhG723HPPxDgVlfmjvzeuAw88MFx88cXBGu10YYMefvjhZEyrrbZaWGaZZcKqq66a2KQnn3yyy/CM9/zzzw/7779/j9qitgwoxLnLLruEnXbaKXzwwQddOho/fP/992H33XcPu+22W3j//ffj14PlXwZlpplmSgxmHCCUZrGussoqpRsvlu/Lf6Gv448/PmywwQbhxRdf7MtdLe2bw+yWW24JSy21VBhiiCHC0EMPHSaeeOKw4IILhiWWWCL5O+GEE4bJJpssHHXUUeGHH35I7vfzzz+Hiy66KCy88MKJgc1rBPq89NJLw6KLLlpYJq/eoPrOvK2++uqJ8ez0Q50xdKgtssgiYe655w6HHXZYuP/++8PTTz+dHIr24qijjhr22WefwMhGcYAcccQRyVy/9NJL8etu/W3ZgFpM22yzTVhppZXCN998k9u4xbTtttsmZQZ3d++nn35KTr0RRhhhAAKNSqGH7bbbLsw777wdfYgceeSRyRj69adrOl1svmuvvTYxoH/6059CRCo2mtd//vOf8Je//CUMOeSQYddddx3g6qoHpU411VSFBjKWmXTSSQOPpK+Iefvb3/4WjjvuuL7Spbb7wZ7svPPOYdhhhw0bbbRR+Pzzzwe615tvvhlmn332ZA4POOCALteBAV7zXHPNFV5++eUu19r50LIBPfroo8NYY41VikRsuPHHHz889dRT7fSpo+o4/aAZOrn99tsH6vuHH34YZptttsTIMradJmia0UcfPTE6ndb3vP4ykjaQOTMvWWqJETzjjDOS6yONNFKXNewaFD711FMHRilPlFl33XXDtNNOG1599dW8IoP0O6gL4l5hhRU6nk7CRa+88srJ3Gy//faFfKY5QNU4IMcZZ5zw+OOPd9G5OV966aUTj6K7aLwlA3rPPfckHdp00027dCj9wck75phjJqdD+vvB8f0///nP5KCwGbl+jzzySO4wIRcIFS86KETAziKxkLojTmiIa7755uvObfpUXQgGGjNne+yxRxcXL3b0gQceSK5DodBqWp5//vkw4ogjhvXXXz/9dZf3AojDDDNM2HjjjXPv36VwL34w/3h4VMV1113Xiy31/q15uyuuuGIyL3//+98rDwMu+kQTTTTAk0j3kF7EK4YffviEZktfa/V9bQOK93SyWngPPfRQbjvg8ZprrpmUQcb/UUJB0SXL/u2pPuGUnOwm04aafPLJwxtvvJF7e5t25JFHDtNPP/0gQSXmBzd066235van7peCIuZ7UBn+vH6VzaVrrYpDgUFhHP/1r38NVN09BT6NWxmcaVpcX2ihhcJoo40W/v3vf6cvDXgv0mttQLCCS0XiXsq2Mw70kLVdJu+8807485//nKyFolhFWf2eupbdg+nPddpQfocddkjmBD+dRZR59+DaTzHFFEkdhjer448//jjMMsssyb6kp3altgGFPhkKpHse76ADiF3uHne2LG3p008/DU75G2+8MXGXHn300S79F+0UHRUl/eyzz7pcK/pgQT3zzDPhrLPOSpS9ySabhLxXEW9bdN+878F+B8UJJ5wQTjrppGSSpptuukK9mDwRQptSnd4WVIGoJE8Aud6OOCBmnHHGxIj0K3BX3RcnjqphaC688MIkM0MAMQoX8uqrr07I+1YCUNq84oorEnd7s802G2guobuscYttFv01D6Lv5sF85QUSrCP8vjJ//etfgxS8tLiHQITr+pCX3qSMoJsy+l5E3TAMkJDIcF1X0r2vv/76sNdee4Uvv/wy3bUu75VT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\"></p><p>тождественно истинна, то есть принимает значение 1 при любом значении переменной х.&nbsp;</p>",
          "answer": "25",
          "hint": "Упростите логическое выражение и найдите количество решений.",
          "solution": "<p>Разбор: выполните шаги алгоритма для этого типа задания, проверьте вычисления и граничные случаи.</p><p>Ответ: <b>25</b>.</p>",
          "source": {
            "label": "Компьютерный ЕГЭ · kompege.ru",
            "url": "https://kompege.ru/"
          }
        },
        {
          "id": "ege-15-b3-t4",
          "q": "<p>Укажите минимально допустимую длину отрезка <em>А</em>, при котором выражение</p>\n<p>\\( ((x^2 + x - 20 ≥ 0) \\lor (х ∈ А)) \\land ((x^2 - 3x - 18 ≤ 0) \\lor (x ∈ A)) \\)</p>\n<p>тождественно истинно<em> </em>(то есть принимает значение 1) хотя бы для 10 целых значений <em>х</em>?</p>",
          "answer": "6",
          "hint": "Упростите логическое выражение и найдите количество решений.",
          "solution": "<p>Разбор: выполните шаги алгоритма для этого типа задания, проверьте вычисления и граничные случаи.</p><p>Ответ: <b>6</b>.</p>",
          "source": {
            "label": "Компьютерный ЕГЭ · kompege.ru",
            "url": "https://kompege.ru/"
          }
        },
        {
          "id": "ege-15-b3-t5",
          "q": "<p>Обозначим как ДЕЛ(<em>х</em>, <em>А</em>) утверждение, что целое число <em>х</em> делится на <em>А</em> без остатка. Для приведенного ниже выражения укажите минимальное натуральное <em>А</em>, при котором выражение <br />\\( (¬ДЕЛ(x,84) ∨ ¬ДЕЛ(x,90)) → ¬ДЕЛ(x, A) \\)<br />будет истинно для любого <em>х</em>.</p>",
          "answer": "1260",
          "hint": "Упростите логическое выражение и найдите количество решений.",
          "solution": "<p>Разбор: выполните шаги алгоритма для этого типа задания, проверьте вычисления и граничные случаи.</p><p>Ответ: <b>1260</b>.</p>",
          "source": {
            "label": "Компьютерный ЕГЭ · kompege.ru",
            "url": "https://kompege.ru/"
          }
        },
        {
          "id": "ege-15-b3-t6",
          "q": "<p>(<a href=\"https://vk.com/inf_intensive\" target=\"_blank\">А.Богданов</a>) На числовой прямой даны два отрезка: B = [23;37] и C = [41;73]. Укажите наименьшую длину такого отрезка А, для которого логическое выражение </p><p>&nbsp;</p><p>¬((¬(x ∈ B) → (x ∈ C)) → (x ∈ A))</p><p>&nbsp;</p><p>ложно (т.е. принимает значение 0) при любом значении переменной x</p>",
          "answer": "50",
          "hint": "Упростите логическое выражение и найдите количество решений.",
          "solution": "<p>Разбор: выполните шаги алгоритма для этого типа задания, проверьте вычисления и граничные случаи.</p><p>Ответ: <b>50</b>.</p>",
          "source": {
            "label": "Компьютерный ЕГЭ · kompege.ru",
            "url": "https://kompege.ru/"
          }
        },
        {
          "id": "ege-15-b3-t7",
          "q": "<p>На числовой прямой даны два отрезка: P = [17; 54] и Q = [37; 83]. Укажите наименьшую возможную длину такого отрезка A, что логическое выражение  </p>\n<p>\\( (x ∈ P) → (((x ∈ Q) ∧ ¬(x ∈ A)) → ¬(x ∈ P)) \\)</p>\n<p> истинно (т.е. принимает значение 1) при любом значении переменной х.</p>",
          "answer": "17",
          "hint": "Упростите логическое выражение и найдите количество решений.",
          "solution": "<p>Разбор: выполните шаги алгоритма для этого типа задания, проверьте вычисления и граничные случаи.</p><p>Ответ: <b>17</b>.</p>",
          "source": {
            "label": "Компьютерный ЕГЭ · kompege.ru",
            "url": "https://kompege.ru/"
          }
        },
        {
          "id": "ege-15-b3-t8",
          "q": "<p>Элементами множества А являются натуральные числа. Известно, что выражение</p><p><strong>¬(¬(<em>x </em>∈ A) ∧ (<em>x </em>∈ {3, 6, 9, 12})) ∨ ¬(<em>x </em>∈ {1, 2, 3, 4, 5, 6})&nbsp;</strong></p><p>истинно (т. е. принимает значение 1) при любом значении переменной <em>х</em>. Определите наименьшее возможное количество элементов множества A. </p>",
          "answer": "2",
          "hint": "Упростите логическое выражение и найдите количество решений.",
          "solution": "<p>Разбор: выполните шаги алгоритма для этого типа задания, проверьте вычисления и граничные случаи.</p><p>Ответ: <b>2</b>.</p>",
          "source": {
            "label": "Компьютерный ЕГЭ · kompege.ru",
            "url": "https://kompege.ru/"
          }
        },
        {
          "id": "ege-15-b3-t9",
          "q": "<p>На числовой прямой даны три отрезка: P = [25, 240], Q = [175, 300] и R = [270, 340]. Какова наименьшая длина отрезка A, при котором формула</p>\n<p>\\( ((x ∈ Q) → (x ∈ P)) ∨ (¬(x ∈ A) → (x ∈ R)) \\)</p>\n<p>тождественно истинна, то есть принимает значение 1 при любом значении переменной х?</p>",
          "answer": "30",
          "hint": "Упростите логическое выражение и найдите количество решений.",
          "solution": "<p>Разбор: выполните шаги алгоритма для этого типа задания, проверьте вычисления и граничные случаи.</p><p>Ответ: <b>30</b>.</p>",
          "source": {
            "label": "Компьютерный ЕГЭ · kompege.ru",
            "url": "https://kompege.ru/"
          }
        },
        {
          "id": "ege-15-b3-t10",
          "q": "<p>На числовой прямой даны три отрезка: \\( P=[10,25] \\), \\( Q=[15,30] \\) и \\( R=[25,40] \\). Какова максимальная длина отрезка A, при котором формула:</p>\n<p>\\( ((x ∈ Q) → (x ∉ R) ) ∧ (x ∈ A) ∧ (x ∉ P) \\)</p>\n<p>тождественно ложна, то есть принимает значение 0 при любом значении переменной х?</p>",
          "answer": "20",
          "hint": "Упростите логическое выражение и найдите количество решений.",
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
          "id": "ege-15-b4-t1",
          "q": "<p>На числовой прямой даны три отрезка: \\( P = [5, 280] \\), \\( Q = [295, 400] \\) и \\( R = [375, 450] \\). Какова наименьшая длина отрезка A, при котором формула</p>\n<p>\\( ((x ∈ Q) → (x ∈ P)) ∨ (¬(x ∈ A) → (x ∈ R)) \\)</p>\n<p>тождественно истинна, то есть принимает значение 1 при любом значении переменной х?</p>",
          "answer": "80",
          "hint": "Упростите логическое выражение и найдите количество решений.",
          "solution": "<p>Разбор: выполните шаги алгоритма для этого типа задания, проверьте вычисления и граничные случаи.</p><p>Ответ: <b>80</b>.</p>",
          "source": {
            "label": "Компьютерный ЕГЭ · kompege.ru",
            "url": "https://kompege.ru/"
          }
        },
        {
          "id": "ege-15-b4-t2",
          "q": "<p>Обозначим ПЛОЩ(a, b, c) утверждение &laquo;Площадь прямоугольника со сторонами a и b больше c&raquo;. Найдите наибольшее целое значение А, при котором выражение<br>&not;ПЛОЩ(x, y, A+13) &rarr; ПЛОЩ(28, y, 520) &or; ПЛОЩ(x, 25, 800)<br>тождественно истинно, то есть принимает значение 1 при любых натуральных значениях x и y.</p>",
          "answer": "-13",
          "hint": "Упростите логическое выражение и найдите количество решений.",
          "solution": "<p>Разбор: выполните шаги алгоритма для этого типа задания, проверьте вычисления и граничные случаи.</p><p>Ответ: <b>-13</b>.</p>",
          "source": {
            "label": "Компьютерный ЕГЭ · kompege.ru",
            "url": "https://kompege.ru/"
          }
        },
        {
          "id": "ege-15-b4-t3",
          "q": "<p>Обозначим через ДЕЛ(n, m) утверждение «натуральное число n делится без остатка на натуральное число m». Для какого наибольшего натурального числа A формула</p><p><br></p><p><strong>((ДЕЛ(x, A) ∧ ДЕЛ(x, 37)) → ДЕЛ(x, 3737)) ∧ (A &lt; 1000)</strong></p><p><br></p><p>тождественно истинна (то есть принимает значение 1 при любом натуральном значении переменной х)?</p>",
          "answer": "909",
          "hint": "Упростите логическое выражение и найдите количество решений.",
          "solution": "<p>Разбор: выполните шаги алгоритма для этого типа задания, проверьте вычисления и граничные случаи.</p><p>Ответ: <b>909</b>.</p>",
          "source": {
            "label": "Компьютерный ЕГЭ · kompege.ru",
            "url": "https://kompege.ru/"
          }
        },
        {
          "id": "ege-15-b4-t4",
          "q": "<p><a href=\"https://vk.com/thecakeisfalse\" target=\"_blank\"><strong>(С. Чайкин)</strong></a><strong> </strong>Обозначим через ДЕЛ(n, m) утверждение «натуральное число n делится без остатка на натуральное число m». Для какого наибольшего натурального числа А формула</p>\n<p>\\(\\lnot (ДЕЛ(x, 263) \\to ДЕЛ(x, A)) \\land ДЕЛ(x, 71)\\)</p>\n<p>тождественно ложна (т.е. принимает значение 0) при любом натуральном значении переменной х?</p>",
          "answer": "18673",
          "hint": "Упростите логическое выражение и найдите количество решений.",
          "solution": "<p>Разбор: выполните шаги алгоритма для этого типа задания, проверьте вычисления и граничные случаи.</p><p>Ответ: <b>18673</b>.</p>",
          "source": {
            "label": "Компьютерный ЕГЭ · kompege.ru",
            "url": "https://kompege.ru/"
          }
        },
        {
          "id": "ege-15-b4-t5",
          "q": "<p>Обозначим через УГОЛ(a, b, c) утверждение «значения чисел a, b, c являются углами невырожденного треугольника».Для какого наименьшего натурального числа А формула:</p>\n<p>\\( УГОЛ(37, A, x+45) \\equiv УГОЛ(A,x,90) \\land \\neg (A+23 &lt;120) \\)</p>\n<p>тождественно истинна (т.е. принимает значение 1) при любом натуральном значении переменной х?</p>",
          "answer": "98",
          "hint": "Упростите логическое выражение и найдите количество решений.",
          "solution": "<p>Разбор: выполните шаги алгоритма для этого типа задания, проверьте вычисления и граничные случаи.</p><p>Ответ: <b>98</b>.</p>",
          "source": {
            "label": "Компьютерный ЕГЭ · kompege.ru",
            "url": "https://kompege.ru/"
          }
        },
        {
          "id": "ege-15-b4-t6",
          "q": "<p>Обозначим x ∈ A утверждение \"x принадлежит множеству А\". Например, 4 ∈ {2, 4, 6, 8} является истинным утверждением.</p><p><br></p><p>Какое максимальное количество целых чисел может быть в множестве А, чтобы приведённое ниже выражение принимало истинное значение при любых целых значениях х?</p><p><br></p><p><strong>(x ∈ {12, 23, 34, 45, 56}) ∨ (x ∈ {23, 35, 56, 68, 89}) ∨ (x ∉ A)</strong></p>",
          "answer": "8",
          "hint": "Упростите логическое выражение и найдите количество решений.",
          "solution": "<p>Разбор: выполните шаги алгоритма для этого типа задания, проверьте вычисления и граничные случаи.</p><p>Ответ: <b>8</b>.</p>",
          "source": {
            "label": "Компьютерный ЕГЭ · kompege.ru",
            "url": "https://kompege.ru/"
          }
        },
        {
          "id": "ege-15-b4-t7",
          "q": "<p>Обозначим через ДЕЛ(n, m) утверждение «натуральное число n делится без остатка на натуральное число m». Сколько существует натуральных значений A на отрезке [1;1000], при которых формула</p>\n<p>\\( ДЕЛ(A, 12) ∧ (ДЕЛ(530, x) → (¬ДЕЛ(A, x) → ¬ДЕЛ(170, x))) \\)</p>\n<p>тождественно истинна (то есть принимает значение 1 при любом натуральном значении переменной х)?</p>",
          "answer": "16",
          "hint": "Упростите логическое выражение и найдите количество решений.",
          "solution": "<p>Разбор: выполните шаги алгоритма для этого типа задания, проверьте вычисления и граничные случаи.</p><p>Ответ: <b>16</b>.</p>",
          "source": {
            "label": "Компьютерный ЕГЭ · kompege.ru",
            "url": "https://kompege.ru/"
          }
        },
        {
          "id": "ege-15-b4-t8",
          "q": "<p>Элементами множеств А, P, Q являются натуральные числа, причём \\( P=\\{1,3,4,9,11,13,15,17,19,21\\} \\), \\( Q=\\{3,6,9,12,15,18,21,24,27,30\\} \\). Известно, что выражение</p>\n<p>\\( ((x ∈ P) → (x ∈ A)) ∨ ((x ∉ A) → (x ∉ Q)) \\)</p>\n<p>истинно (т.е. принимает значение 1 при любом натуральном значении переменной х. Определите наименьшее возможное произведение элементов в множестве A.</p>",
          "answer": "8505",
          "hint": "Упростите логическое выражение и найдите количество решений.",
          "solution": "<p>Разбор: выполните шаги алгоритма для этого типа задания, проверьте вычисления и граничные случаи.</p><p>Ответ: <b>8505</b>.</p>",
          "source": {
            "label": "Компьютерный ЕГЭ · kompege.ru",
            "url": "https://kompege.ru/"
          }
        },
        {
          "id": "ege-15-b4-t9",
          "q": "<p>(<a href=\"https://vk.com/inf_intensive\" target=\"_blank\">А.Богданов</a>) Обозначим через <strong>ТРЕУГ</strong>(n,m,k) утверждение «существует невырожденный треугольник с длинами сторон n,m и k». Для какого наибольшего натурального числа <strong><em>А</em></strong> формула</p>\n<p>\\( ТРЕУГ(A,5,x) → ((МАКС(x,11) ⩽ 19) ≡ ¬ТРЕУГ(23,13,x)) \\)</p>\n<p>тождественно истине (т.е. принимает значение 1) при любом натуральном значении переменной <strong><em>x</em></strong>?<br /><em>Примечание</em>. МАКС(а, b) = а, если а &gt; b и МАКС(а, b) = b, если а ≤ b.</p>",
          "answer": "31",
          "hint": "Упростите логическое выражение и найдите количество решений.",
          "solution": "<p>Разбор: выполните шаги алгоритма для этого типа задания, проверьте вычисления и граничные случаи.</p><p>Ответ: <b>31</b>.</p>",
          "source": {
            "label": "Компьютерный ЕГЭ · kompege.ru",
            "url": "https://kompege.ru/"
          }
        },
        {
          "id": "ege-15-b4-t10",
          "q": "<p><a href=\"https://vk.com/leonid_shastin\" target=\"_blank\"><strong>(Л. Шастин)</strong></a><strong> </strong>Обозначим через \\( ТРЕУГ(n, m, k) \\) утверждение «существует невырожденный треугольник с длинами сторон \\( n \\), \\( m \\) и \\( k \\)». Для какого наибольшего натурального числа \\( A \\) формула</p>\n<p>\\( ТРЕУГ(A, 7, x) → ((МАКС(x + 5, 14) ⩽ 27) ≡ ¬ТРЕУГ(36, 21, x)) \\)</p>\n<p>тождественно истинна (т.е. принимает значение \\( 1 \\)) при любом натуральном значении переменной \\( x \\)?</p>\n<p><em>Примечание.</em> \\( МАКС(а, b) = а \\), если \\( а &gt; b \\), и \\( МАКС(а, b) = b \\), если \\( а ≤ b \\).</p>",
          "answer": "50",
          "hint": "Упростите логическое выражение и найдите количество решений.",
          "solution": "<p>Разбор: выполните шаги алгоритма для этого типа задания, проверьте вычисления и граничные случаи.</p><p>Ответ: <b>50</b>.</p>",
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
          "id": "ege-15-b5-t1",
          "q": "<p>(<a href=\"https://stepik.org/users/388343822\" target=\"_blank\">PRO100 ЕГЭ</a>) Укажите наименьшее целое значение А, при котором выражение</p><p>(680y + 256x &lt; A) ∨ (5x + 3y &gt; 11111)</p><p>истинно для любых целых неотрицательных значений x и y.</p>",
          "answer": "2518041",
          "hint": "Упростите логическое выражение и найдите количество решений.",
          "solution": "<p>Разбор: выполните шаги алгоритма для этого типа задания, проверьте вычисления и граничные случаи.</p><p>Ответ: <b>2518041</b>.</p>",
          "source": {
            "label": "Компьютерный ЕГЭ · kompege.ru",
            "url": "https://kompege.ru/"
          }
        },
        {
          "id": "ege-15-b5-t2",
          "q": "<p>Известно, что P = [5; 54], Q =[50; 93]. Найдите минимальное целое значение А, при котором выражение<br />\\( ((x∉P) ∧ (x∈Q)) → (x&gt;A) \\)<br />ложно (принимает значение 0) для ровно 20 целых значений х.</p>",
          "answer": "74",
          "hint": "Упростите логическое выражение и найдите количество решений.",
          "solution": "<p>Разбор: выполните шаги алгоритма для этого типа задания, проверьте вычисления и граничные случаи.</p><p>Ответ: <b>74</b>.</p>",
          "source": {
            "label": "Компьютерный ЕГЭ · kompege.ru",
            "url": "https://kompege.ru/"
          }
        },
        {
          "id": "ege-15-b5-t3",
          "q": "<p>На числовой прямой даны два отрезка: P=[35,55] и Q=[45,65]. Определите наименьшую возможную длину отрезка A, при котором формулы</p><p>(x ∈ P) → (x ∈ А)</p><p>(x ∉ A) → (x ∉ Q)</p><p>тождественно истинны, то есть принимают значение 1 при любом значении переменной х.</p>",
          "answer": "30",
          "hint": "Упростите логическое выражение и найдите количество решений.",
          "solution": "<p>Разбор: выполните шаги алгоритма для этого типа задания, проверьте вычисления и граничные случаи.</p><p>Ответ: <b>30</b>.</p>",
          "source": {
            "label": "Компьютерный ЕГЭ · kompege.ru",
            "url": "https://kompege.ru/"
          }
        },
        {
          "id": "ege-15-b5-t4",
          "q": "<p><strong>(<a href=\"https://t.me/ege_inf_cat\" target=\"_blank\">В. Лашин</a>) </strong>Для какого наименьшего целого неотрицательного числа А логическое выражение</p>\n<p>\\( ( 1241651 \\neq 5 * x + y ) \\wedge ( 413184 \\neq x + 2 * y ) \\vee ( A &gt; x) \\vee ( A &gt; y )\\)</p>\n<p>истинно (т.е. принимает значение 1) при любых целых положительных х, у?</p>",
          "answer": "206942",
          "hint": "Упростите логическое выражение и найдите количество решений.",
          "solution": "<p>Разбор: выполните шаги алгоритма для этого типа задания, проверьте вычисления и граничные случаи.</p><p>Ответ: <b>206942</b>.</p>",
          "source": {
            "label": "Компьютерный ЕГЭ · kompege.ru",
            "url": "https://kompege.ru/"
          }
        },
        {
          "id": "ege-15-b5-t5",
          "q": "<p><a href=\"https://vk.com/andrewrogov\" target=\"_blank\"><strong>(А. Рогов)</strong></a> На числовой прямой даны три отрезка: D = [15; 40], C = [21; 63] и А = [7; E]. Укажите наименьшее возможное целое значение E такое, что формула</p>\n<p>\\( (x ∈ D) → ((¬(x ∈ C) \\land ¬(x ∈ A)) → ¬(x ∈ D)) \\)</p>\n<p>истинна (то есть принимает значение 1 при любом значении переменной х).</p>",
          "answer": "21",
          "hint": "Упростите логическое выражение и найдите количество решений.",
          "solution": "<p>Разбор: выполните шаги алгоритма для этого типа задания, проверьте вычисления и граничные случаи.</p><p>Ответ: <b>21</b>.</p>",
          "source": {
            "label": "Компьютерный ЕГЭ · kompege.ru",
            "url": "https://kompege.ru/"
          }
        },
        {
          "id": "ege-15-b5-t6",
          "q": "<p>Обозначим через ДЕЛ(<em>n</em>, <em>m</em>) утверждение «натуральное число <em>n</em> делится без остатка на натуральное число <em>m</em>». Сколько существует целых положительных значений <em>A</em>, таких что<em> </em>формула \\( ДЕЛ(A, 5) ∧ (¬ДЕЛ(2020, A) → (ДЕЛ(x, 1718) → ДЕЛ(2023, A))) \\)</p>\n<p>тождественно истинна, то есть принимает значение 1 при любом натуральном <em>х</em>?</p>",
          "answer": "6",
          "hint": "Упростите логическое выражение и найдите количество решений.",
          "solution": "<p>Разбор: выполните шаги алгоритма для этого типа задания, проверьте вычисления и граничные случаи.</p><p>Ответ: <b>6</b>.</p>",
          "source": {
            "label": "Компьютерный ЕГЭ · kompege.ru",
            "url": "https://kompege.ru/"
          }
        },
        {
          "id": "ege-15-b5-t7",
          "q": "<p><a href=\"https://vk.com/danov\" target=\"_blank\"><strong>(А. Богданов)</strong></a> Обозначим через <strong>ДЕЛ(n,m)</strong> утверждение «натуральное число n делится без остатка на натуральное число m». <strong>Q</strong>=[29;47]. </p><p>Для какого наименьшего натурального числа А формула </p><p><br></p><p>( ¬ДЕЛ(<em>x</em>, 3) ∧ <em>x</em> ∉ {48, 52, 56} )&nbsp;→ (( |<em>x</em> – 50| ⩽ 7) → ( <em>x</em> in Q )) ∨ (<em>x</em> &amp; A = 0)</p><p><br></p><p>тождественно истинна (то есть принимает значение 1 при любом натуральном значении переменной х)?</p>",
          "answer": "8",
          "hint": "Упростите логическое выражение и найдите количество решений.",
          "solution": "<p>Разбор: выполните шаги алгоритма для этого типа задания, проверьте вычисления и граничные случаи.</p><p>Ответ: <b>8</b>.</p>",
          "source": {
            "label": "Компьютерный ЕГЭ · kompege.ru",
            "url": "https://kompege.ru/"
          }
        },
        {
          "id": "ege-15-b5-t8",
          "q": "<p><a href=\"https://vk.com/thecakeisfalse\" target=\"_blank\"><strong>(С. Чайкин)</strong></a><strong> </strong>Обозначим через \\(ДЕЛ(n, m)\\) утверждение «натуральное число \\(n\\) делится без остатка на натуральное число \\(m\\)». Сколько существует натуральных значений \\(A\\) на отрезке \\([1;11\\,111]\\), для которых выражение</p>\n<p> </p>\n<p>\\((\\text{ДЕЛ}(A, x) \\to (x \\equiv A) \\lor (x \\equiv 1)) \\, \\, \\, \\forall x \\in \\mathbb{N}\\)</p>\n<p> </p>\n<p>тождественно истинне (т. е. принимает значение 1)?</p>",
          "answer": "1346",
          "hint": "Упростите логическое выражение и найдите количество решений.",
          "solution": "<p><b>Разбор (КЕГЭ):</b></p><pre># Заметим, что выражение будет истинно, если число будет равно единице или будет простым <br />def f(x):<br />    return all(x % d for d in range(2, int(x**0.5)+1))<br /><br /># Найдем количество подходящих значений A<br />count = sum(f(a) for a in range(1, 11_111+1))<br /><br />print(count)</pre><p>Ответ: <b>1346</b>.</p>",
          "source": {
            "label": "Компьютерный ЕГЭ · kompege.ru",
            "url": "https://kompege.ru/"
          }
        },
        {
          "id": "ege-15-b5-t9",
          "q": "<p><strong>(М. Ишимов)</strong> Обозначим через ПОДАРКИ(<em>n, m</em>)<em> </em>утверждение «n подарков можно поделить поровну на m человек, где n и m – натуральные числа». </p><p>Число А называется новогодним, если формула </p><p>&nbsp;</p><p>&nbsp;(ПОДАРКИ(<em>x, 1</em>7)<em> → ¬</em> ПОДАРКИ(<em>x, </em>53)) ∨ <em>¬</em>(<em>A &lt; </em>90&nbsp;000 000 - <em>x</em>) </p><p>&nbsp;</p><p>тождественно истинна (т.е. принимает значение 1) при любом натуральном значении переменной <em>х.</em> Найдите наименьшее натуральное возможное новогоднее число А. </p>",
          "answer": "89999099",
          "hint": "Упростите логическое выражение и найдите количество решений.",
          "solution": "<p>Разбор: выполните шаги алгоритма для этого типа задания, проверьте вычисления и граничные случаи.</p><p>Ответ: <b>89999099</b>.</p>",
          "source": {
            "label": "Компьютерный ЕГЭ · kompege.ru",
            "url": "https://kompege.ru/"
          }
        },
        {
          "id": "ege-15-b5-t10",
          "q": "<p><a href=\"https://vk.com/azinho\" target=\"_blank\"><strong>(Д. Статный)</strong></a> Обозначим через ДЕЛ(n, m) утверждение «натуральное число n делится без остатка на натуральное число m». На числовой прямой даны три отрезка: P = [257, 356], Q = [5, 600] и R = [59, 228]. Какова наименьшая длина отрезка A, при котором формула</p><p><br /></p><p><strong>((x ∈ R) → (x ∈ A)) v ((ДЕЛ(x, 3) → (x ∈ P))  → ((x ∈ Q) → (x ∈ A)))</strong></p><p><br /></p><p>тождественно истинна, то есть принимает значение 1 при любом значении переменной х?</p>",
          "answer": "168",
          "hint": "Упростите логическое выражение и найдите количество решений.",
          "solution": "<p>Разбор: выполните шаги алгоритма для этого типа задания, проверьте вычисления и граничные случаи.</p><p>Ответ: <b>168</b>.</p>",
          "source": {
            "label": "Компьютерный ЕГЭ · kompege.ru",
            "url": "https://kompege.ru/"
          }
        }
      ]
    }
  ]
};
