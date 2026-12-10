#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""Собирает уроки ЕГЭ (1–18, 22–27) из задач КЕГЭ по уровням.

Для каждого номера задания:
  • запрашивает https://kompege.ru/api/v1/task/number/<N>;
  • оставляет задачи с ответом и читаемым условием;
  • группирует по difficulty (0 — базовый, 1 — средний, 2 — сложный);
  • собирает блоки по 10 задач (1–2 варианта на уровень);
  • сохраняет теорию из уже существующего файла урока.

Запуск: python3 tools/generate-ege-levels.py
"""

from __future__ import annotations

import html
import json
import os
import re
import sys
import time
import urllib.request

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
API = 'https://kompege.ru/api/v1/task/number/{n}'
CACHE = '/tmp/kege-ege-cache'

TITLES = {
    1: 'Анализ информационных моделей',
    2: 'Построение таблиц истинности логических выражений',
    3: 'Поиск информации в реляционных базах данных',
    4: 'Кодирование и декодирование информации',
    5: 'Анализ и построение алгоритмов для исполнителей',
    6: 'Определение результатов работы простейших алгоритмов',
    7: 'Кодирование и декодирование информации. Передача информации',
    8: 'Перебор слов и системы счисления',
    9: 'Работа с таблицами',
    10: 'Поиск символов в текстовом редакторе',
    11: 'Вычисление количества информации',
    12: 'Выполнение алгоритмов для исполнителей',
    13: 'Организация компьютерных сетей. Адресация',
    14: 'Кодирование чисел. Системы счисления',
    15: 'Преобразование логических выражений',
    16: 'Рекурсивные алгоритмы',
    17: 'Обработки числовой последовательности',
    18: 'Робот-сборщик монет',
    22: 'Многопроцессорные системы',
    23: 'Оператор присваивания и ветвления. Перебор вариантов, построение дерева',
    24: 'Обработка символьных строк',
    25: 'Обработка целочисленной информации',
    26: 'Обработка целочисленной информации',
    27: 'Программирование',
}

HINTS = {
    1: 'Определите степени вершин по таблице и сопоставьте их с графом на рисунке.',
    2: 'Постройте таблицу истинности или упростите выражение по законам логики.',
    3: 'Составьте SQL-запрос (или проверьте условия фильтрации) по таблицам базы данных.',
    4: 'Используйте условие Фано и проверяйте однозначность декодирования.',
    5: 'Запишите алгоритм как функцию от N, выполните шаги и подберите нужное значение.',
    6: 'Выполните алгоритм по шагам для заданных чисел и сравните результаты.',
    7: 'Переведите единицы измерения и примените формулы объёма и скорости передачи.',
    8: 'Переберите слова в лексикографическом порядке или используйте системы счисления.',
    9: 'Откройте таблицу и примените формулы/условия к строкам.',
    10: 'Используйте поиск по тексту, учитывая регистр и разделители.',
    11: 'Примените формулу количества информации и учтите размер алфавита.',
    12: 'Выполните алгоритм (машину Тьюринга / Редактор) по шагам.',
    13: 'Переведите адреса в двоичный вид и примените маску подсети.',
    14: 'Переведите числа в нужную систему счисления и аккуратно выполните арифметику.',
    15: 'Упростите логическое выражение и найдите количество решений.',
    16: 'Постройте дерево рекурсии или вычислите значения рекуррентно.',
    17: 'Обработайте последовательность за один проход, храня минимум/максимум.',
    18: 'Используйте динамическое программирование по клеткам.',
    22: 'Постройте граф зависимостей процессов и найдите минимальное время.',
    23: 'Постройте дерево выполнения программы или переберите варианты.',
    24: 'Разберите строку за один проход, храня позиции и минимумы.',
    25: 'Переберите числа и проверьте делители; ответ запишите по строкам.',
    26: 'Отсортируйте данные и примените жадный алгоритм.',
    27: 'Примените эффективный алгоритм: сортировка, префиксные суммы, два указателя.',
}

LEVELS = {0: 'Базовый уровень', 1: 'Средний уровень', 2: 'Сложный уровень'}


def clean(text: str) -> str:
    s = text or ''
    s = re.sub(r'<br\s*/?>', ' ', s)
    s = re.sub(r'<[^>]+>', '', s)
    s = html.unescape(s).replace('\xa0', ' ')
    return re.sub(r'\s+', ' ', s).strip()


def is_usable(task: dict) -> bool:
    key = str(task.get('key') or '').strip()
    if not key or len(key) > 400:
        return False
    return len(clean(task.get('text'))) >= 20


def answer_text(task: dict) -> str:
    """КЕГЭ хранит переносы строк в ответах как литеральные \\n."""
    base = str(task.get('key')).strip()
    base = base.replace('\\n', '; ').replace('\n', '; ')
    return re.sub(r'\s*;\s*', '; ', base).strip()


def accept_variants(answer: str) -> list[str]:
    if '; ' not in answer:
        return []
    return [
        answer.replace('; ', ' '),
        answer.replace('; ', ', '),
    ]


def fetch(number: int) -> list[dict]:
    os.makedirs(CACHE, exist_ok=True)
    cached = os.path.join(CACHE, f'{number}.json')
    if os.path.exists(cached):
        with open(cached, encoding='utf-8') as f:
            return json.load(f)
    req = urllib.request.Request(
        API.format(n=number),
        headers={'User-Agent': 'Mozilla/5.0 (compatible; trainer-generator/1.0)'},
    )
    for attempt in range(3):
        try:
            with urllib.request.urlopen(req, timeout=40) as resp:
                data = json.loads(resp.read())
            break
        except Exception:
            if attempt == 2:
                raise
            time.sleep(2)
    with open(cached, 'w', encoding='utf-8') as f:
        json.dump(data, f, ensure_ascii=False)
    return data


def pick_spread(pool: list[dict], count: int) -> list[dict]:
    if len(pool) <= count:
        return list(pool)
    step = len(pool) / count
    picked: list[dict] = []
    used: set[int] = set()
    for i in range(count):
        idx = int(i * step)
        for delta in range(len(pool)):
            found = False
            for j in (idx + delta, idx - delta):
                if 0 <= j < len(pool) and pool[j]['taskId'] not in used:
                    picked.append(pool[j])
                    used.add(pool[j]['taskId'])
                    found = True
                    break
            if found:
                break
    return picked[:count]


def file_links(task: dict) -> str:
    files = task.get('files') or []
    if not files:
        return ''
    parts = []
    for item in files:
        url = item.get('url') or ''
        if url.startswith('/'):
            url = 'https://kompege.ru' + url
        name = item.get('name') or 'файл'
        parts.append(
            '<a href="%s" target="_blank" rel="noopener">%s</a>'
            % (html.escape(url, quote=True), html.escape(name))
        )
    return '<p class="task-files">📎 Файл к задаче: ' + ' · '.join(parts) + '</p>'


def make_solution(task: dict, answer: str) -> str:
    solve = (task.get('solve_text') or '').strip()
    tail = '<p>Ответ: <b>%s</b>.</p>' % html.escape(answer)
    if solve:
        return '<p><b>Разбор (КЕГЭ):</b></p>' + solve + tail
    return (
        '<p>Разбор: выполните шаги алгоритма для этого типа задания, '
        'проверьте вычисления и граничные случаи.</p>' + tail
    )


def make_task(number: int, block_index: int, task_index: int, task: dict) -> dict:
    answer = answer_text(task)
    raw_key = str(task.get('key') or '')
    question = task.get('text') or ''
    # В КЕГЭ в условии бывает «Ответ для примера», это не ответ к задаче.
    question = re.sub(r'Ответ\s*:', 'Результат:', question, flags=re.I)
    question += file_links(task)
    if '\\n' in raw_key or '\n' in raw_key:
        question += (
            '<p class="answer-format"><i>Формат ответа: значения в строках через «;» '
            '(допускается через пробел).</i></p>'
        )

    item = {
        'id': f'ege-{number}-b{block_index}-t{task_index}',
        'q': question,
        'answer': answer,
        'hint': HINTS.get(number, 'Выпишите данные, примените алгоритм и проверьте результат.'),
        'solution': make_solution(task, answer),
        'source': {
            'label': f"КЕГЭ · № {task['taskId']}",
            'url': f"https://kompege.ru/task/{task['taskId']}",
        },
    }
    variants = accept_variants(answer)
    if variants:
        item['accept'] = variants
    return item


def build_blocks(number: int, data: list[dict]) -> tuple[list[dict], dict[int, int]]:
    tasks = [t for t in data if is_usable(t)]
    by_level: dict[int, list[dict]] = {0: [], 1: [], 2: []}
    for task in tasks:
        level = task.get('difficulty')
        by_level[level if level in by_level else 0].append(task)
    for level in by_level:
        by_level[level].sort(key=lambda t: (len(clean(t.get('text'))), t['taskId']))

    variants = {level: (2 if len(by_level[level]) >= 40 else 1) for level in by_level}
    used: set[int] = set()
    chosen: dict[int, list[dict]] = {}
    for level in (0, 1, 2):
        need = 10 * variants[level]
        chosen[level] = pick_spread(by_level[level], min(need, len(by_level[level])))
        used.update(t['taskId'] for t in chosen[level])

    leftovers = [t for t in tasks if t['taskId'] not in used]
    for level in (0, 1, 2):
        need = 10 * variants[level]
        missing = need - len(chosen[level])
        if missing <= 0:
            continue
        if level == 0:
            leftovers.sort(key=lambda t: (len(clean(t.get('text'))), t['taskId']))
        elif level == 2:
            leftovers.sort(key=lambda t: (-len(clean(t.get('text'))), t['taskId']))
        else:
            leftovers.sort(key=lambda t: (abs(len(clean(t.get('text'))) - 400), t['taskId']))
        chosen[level] += leftovers[:missing]
        leftovers = leftovers[missing:]

    blocks = []
    block_index = 1
    for level in (0, 1, 2):
        block_count = variants[level]
        for v in range(block_count):
            chunk = chosen[level][v * 10:(v + 1) * 10]
            title = LEVELS[level]
            if block_count > 1:
                title += f' · вариант {v + 1}'
            blocks.append({
                'title': title,
                'tasks': [
                    make_task(number, block_index, i + 1, task)
                    for i, task in enumerate(chunk)
                ],
            })
            block_index += 1
    return blocks, {level: len(by_level[level]) for level in by_level}


def read_lesson(number: int) -> dict | None:
    path = os.path.join(ROOT, 'trainer', 'data', 'ege', f'{number:02d}.js')
    if not os.path.exists(path):
        return None
    source = open(path, encoding='utf-8').read()
    match = re.search(r'window\.TRAINER_LESSON\s*=\s*(\{.*\})\s*;\s*$', source, re.S)
    if not match:
        return None
    try:
        return json.loads(match.group(1))
    except json.JSONDecodeError:
        return None


def write_lesson(number: int, blocks: list[dict]) -> None:
    old = read_lesson(number) or {}
    theory = old.get('theory') or [
        {
            'title': TITLES.get(number, f'Задание {number}'),
            'html': '<p>Материал по заданию %d ЕГЭ.</p>' % number,
        },
        {
            'title': 'Как решать',
            'html': '<p>Выпишите данные, примените формулу или алгоритм, проверьте граничные случаи.</p>',
        },
    ]
    lesson = {
        'exam': 'ege',
        'number': number,
        'intro': (
            '<b>Задание %d ЕГЭ</b> — %s. '
            'Задачи КЕГЭ по уровням: базовый, средний и сложный.'
            % (number, TITLES.get(number, ''))
        ),
        'theory': theory,
        'sources': old.get('sources') or [
            {'label': 'Компьютерный ЕГЭ · kompege.ru', 'url': 'https://kompege.ru/task'},
            {'label': 'Поляков · ЕГЭ', 'url': 'https://kpolyakov.spb.ru/school/ege.htm'},
            {'label': 'ФИПИ · ЕГЭ по информатике', 'url': 'https://fipi.ru/ege'},
        ],
        'examSource': old.get('examSource') or {
            'label': 'Решу ЕГЭ · информатика',
            'url': 'https://inf-ege.sdamgia.ru/',
        },
        'blocks': blocks,
    }
    path = os.path.join(ROOT, 'trainer', 'data', 'ege', f'{number:02d}.js')
    with open(path, 'w', encoding='utf-8') as f:
        f.write('/* ============================================================\n')
        f.write('   ЕГЭ · Задание %d. %s\n' % (number, TITLES.get(number, '')))
        f.write('   ============================================================ */\n')
        f.write('window.TRAINER_LESSON = ')
        f.write(json.dumps(lesson, ensure_ascii=False, indent=2))
        f.write(';\n')


def update_catalog() -> None:
    path = os.path.join(ROOT, 'trainer', 'data', 'catalog.js')
    source = open(path, encoding='utf-8').read()
    start = source.index('    ege: {')
    end = source.index('\n  }\n};', start)
    section = source[start:end]
    titles = {
        int(m.group(1)): m.group(2)
        for m in re.finditer(r'number:\s*(\d+),\s*title:\s*"([^"]+)"', section)
    }

    lines = []
    for number in sorted(titles):
        lesson = read_lesson(number)
        if not lesson:
            continue
        blocks = [{'title': b['title'], 'cat': 0} for b in lesson['blocks']]
        lines.append(
            '        { number: %d, title: %s, ready: true, blocks: %s },'
            % (
                number,
                json.dumps(titles[number], ensure_ascii=False),
                json.dumps(blocks, ensure_ascii=False),
            )
        )

    new_section = section[:section.index('      lessons: [') + len('      lessons: [\n')]
    new_section += '\n'.join(lines) + '\n      ]\n    },'
    # source[end:] начинается с закрытия exams: "\n  }\n};"
    source = source[:start] + new_section + source[end:]
    open(path, 'w', encoding='utf-8').write(source)


def main() -> int:
    numbers = [n for n in range(1, 28) if n not in (19, 20, 21)]
    for number in numbers:
        try:
            data = fetch(number)
        except Exception as exc:  # noqa: BLE001
            print(f'{number:2d}: ошибка загрузки: {exc}', file=sys.stderr)
            return 1
        blocks, stats = build_blocks(number, data)
        write_lesson(number, blocks)
        tasks = sum(len(b['tasks']) for b in blocks)
        print(
            f'{number:2d}: блоков {len(blocks)}, задач {tasks} '
            f'(базовых {stats[0]}, средних {stats[1]}, сложных {stats[2]})'
        )
    update_catalog()
    print('Каталог обновлён.')
    return 0


if __name__ == '__main__':
    raise SystemExit(main())
