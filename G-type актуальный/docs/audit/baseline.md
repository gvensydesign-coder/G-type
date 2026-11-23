# Baseline (этап 1 аудита)

Дата фиксации: 16 ноября 2026 (UTC). Ветка: `cursor/technical-audit-f34f`. Регламент: `G-type_technical_audit_regulation` v1.0 от 16.11.2026.

## Git

| Поле | Значение |
|---|---|
| **HEAD** | `9119327949328e74209b3324fc5b60d12fc975da` |
| Ветка | `cursor/technical-audit-f34f` |

## Окружение

| Компонент | Версия |
|---|---|
| Node.js | v22.23.4 |
| npm | 10.9.9 |
| Python | 3.12.3 |

## Сборка страницы

Команда:

```bash
python3 service/build.py
```

Вывод (успех, exit 0):

```
patching file /tmp/tmpa1m0vetq/html.txt
patching file /tmp/tmpjbo_hzvu/zc.txt
patching file /tmp/tmp_anc07f_/zu.txt
patching file /tmp/tmp321q9kn5/zm.txt
mode=strip core_all.js=1297421 index.html chars=1560511 bytes=1563830 zip(raw->deflate->base91): core 1326776->446849->549490 ui 1261102->414509->509715 comm(lazy) 145000->46725->57461
wrote /agent/repos/tmp-de9a3b794ac46d7d/public/g-type-v96.html (2158165 bytes)
```

## Артефакт

| Файл | Размер (байт) |
|---|---|
| `public/g-type-v96.html` | **2 158 165** |

Контрольные суммы: `docs/audit/baseline/sha256sums.txt`.

## Прогон тестов (короткий)

Сервер: `http://127.0.0.1:4177/g-type-v96.html` (поднимается из `tests/v96/lib.mjs` через `python3 -m http.server` при необходимости).

CDP: headless Chrome, `--remote-debugging-port=9418`, отдельный `--user-data-dir=/tmp/chrome-h-<pid>` (см. `tests/v96/lib.mjs`; хелперы CDP в том же файле).

Команда:

```bash
node tests/v96/run.mjs rail tokens
```

Результат:

```
16 passed, 0 failed, 0 known-pending (latin m), 12s
```

Детали: `rail.test.mjs` — 5 кейсов (9 с); `tokens.test.mjs` — 11 кейсов (3 с).

## Известные проблемы (QA 15.11.2026)

Источник: `docs/QA-2026-11-15.md`. Полный прогон v96 перед QA: **107/107**, блокеров и ошибок консоли не было; основные сценарии (8 штук) на 1440×900 и 390×844 в светлой/тёмной теме — **работают**.

**Открытые находки** (переданы в исправление, см. `docs/AUDIT.md`, этап 0):

| Область | Суть |
|---|---|
| `export.js` | Ложная плашка «Пустые знаки»; расхождение имён файлов; долгий экспорт Прописи без индикатора; «Скачать шрифт» в лаборатории открывает редактор; опечатка «31 символов»; мастер «My Font» / потеря шага; первый образец из отсутствующих букв |
| `distortion.js` | Пустые «Варианты», «Применить к образцу» без эффекта, чипы-пустышки, разброс поворота |
| `heat.js` | Пропись: разрыв в заглавных; частичное «Исправить кернинг»; у Аппликации нет исправления |
| `compare.js` | 390 — прижато к краю; черновики не переживают перезагрузку; «Две строки» без `aria-pressed` |
| `layout.js` | Шторка настроек закрывает образец; подсказка кисти; двойной тур новичка |