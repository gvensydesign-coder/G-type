# Этап 1. Архитектура и структура G-type v96

Дата: 23 ноября 2026 (UTC). Ветка аудита: `cursor/technical-audit-f34f` (в репозитории возможна родственная `cursor/g-type-restore-f34f`). Регламент: `docs/AUDIT.md`, QA: `docs/QA-2026-11-15.md`, baseline: `docs/audit/baseline.md`.

**Суть продукта:** один самодостаточный HTML-файл `public/g-type-v96.html` (~2,16 МБ) — параметрический шрифтовый редактор в браузере. Оболочка Next.js (`src/`) — портал и статика; рабочая логика — в `service/` + патчи `public/patches/`.

---

## 1. Карта каталогов

| Путь | Назначение |
|------|------------|
| **`service/`** | Исходники сервиса (архив v94 → v96). JS-ядро (`core*.js`), UI (`ui_*.js`), CSS (`ui_*.css`), `template.html`, сборщики Python. Подкаталоги `delta/`, `tools/`, `tests/`, рецепты гарнитур (`applik/`, `kap/`, `kortes/`, `nit/`, `pix/`, `stolb/`, `stsepka/`, `tyaga/`), эталонные `lib-*.ttf`, `golden*.md5`. |
| **`service/assemble.py`** | Сборка v94: конкатенация списков `files` / `ui_files` / `comm_files`, стрип JS/CSS, сжатие deflate→base91, запись `service/index.html` и `service/core_all.js`. |
| **`service/build.py`** | Финальная сборка v96: v94 + `service/delta/*.diff` + склейка патчей → `public/g-type-v96.html`. |
| **`service/delta/`** | Четыре unified-diff: `html.diff`, `core.diff`, `ui.diff`, `zm.diff` — «подъём» v94 до эталона v96 с проверкой SHA-1 (12 символов). |
| **`service/zboot.js`** | Рантайм-распаковщик base91/deflate; `window.__zrun(id)`. |
| **`public/g-type-v96.html`** | Поставляемый артефакт (после `python3 service/build.py`). |
| **`public/patches/*.js`** | Пост-слой поверх развёрнутого UI: вшивается в `<script id="gtype-curator">` (не отдельные HTTP-запросы в prod). |
| **`public/art/`**, **`public/design-system/`**, **`public/proto*`**, **`public/prototype/`** | Ассеты UI, дизайн-система, автономные прототипы (искажение, сравнение и т.д.). |
| **`tests/v96/`** | CDP-тесты против `http://127.0.0.1:4177/g-type-v96.html` (`npm run test:v96`). |
| **`src/`**, **`package.json`** | Next.js 15: лендинг, ссылки на `/g-type-v96.html`, порт **4177** (`npm run dev`). |
| **`docs/`** | Аудит, QA, план, baseline, контрольные проекты (`docs/audit/control-projects.md`). |
| **`data/`** | Вспомогательные данные репозитория (не ядро рантайма страницы). |

**Масштаб (оценка):** десятки `core*.js`, ~60+ `ui_*.js`, 3 CSS-бандла в шаблоне; патчи — **~6,2k строк** (`distortion.js` ~2,3k, `compare.js` ~1,3k, `paper.js` ~1k).

---

## 2. Точки входа и сборка

### 2.1. Цепочка сборки

```
template.html + core[] + ui[] + comm[]  →  assemble.py  →  service/index.html (v94, упакованный)
                                                              ↓
                         delta/{html,core,ui,zm}.diff  →  build.py  →  public/g-type-v96.html
                                                              ↓
                         public/patches/*.js (PATCHES)  →  <script id="gtype-curator">
```

**Команды:**

| Команда | Результат |
|---------|-----------|
| `python3 service/assemble.py` | Только v94 в `service/index.html` (промежуточный). |
| `python3 service/build.py` | Полный v96 в `public/g-type-v96.html` (**основная**). |
| `npm run assemble` | Алиас на `build.py`. |
| `python3 service/assemble.py --debug` / `--nocompress` | Читаемые inline-скрипты, без сжатия (отладка). |

**Жёсткие проверки `build.py`:**

- После `patch` digest каждого из `html`, `zc`, `zu`, `zm` должен совпасть с `EXPECT` в `build.py`, иначе `sys.exit`.
- В теле патчей запрещена подстрока `</script` (ломает HTML).
- Патчи читаются только из списка `PATCHES` (порядок фиксирован).

### 2.2. Порядок PATCHES (как в `build.py`)

```text
1. layout.js      — сетка карточек «Создать», порядок плиток, CSS-оверрайды
2. visual.js      — токены/акцент, миграция осей VF, cmpOptions XSS-guard, пауза toast/GT_MSG, обёртка setTimeout
3. distortion.js  — UI «Искажение» в params, bake в экспорт, хуки glyph/panel/kern/HEAT
4. art.js         — фоновые webp на карточках лаборатории
5. latin-m.js     — форма латинской m по умолчанию (мутирует FONTS[].GL)
6. heat.js        — теплокарта Прописи/«Исправить» и обёртки HM.analyze/summarize/toggle
7. paper.js       — «С листа бумаги»: контуры бланка, сопоставление, статусы
8. compare.js     — сравнение шрифтов, GT_COMPARE, setTab, черновики/история
```

**Не входит в PATCHES:** `public/patches/boot.js` — устаревший dev-лоадер (грузит только layout, visual, distortion по HTTP); в прод-сборке не используется.

### 2.3. Загрузка в браузере

1. Inline в `<head>`/`<body>`: тема, `nomo` для webdriver.
2. `template.html`: разметка + встроенные CSS (демо, community, heat).
3. Блоки `zc` (core), `zu` (ui) — `text/plain` + base91; `<script id="zb">` вызывает `__zrun('zc'); __zrun('zu');` **синхронно** при парсинге.
4. Блок `zm` (community data+code) — **ленивый**: `ui_comm_boot.js` → `__zrun('zm')` при первом заходе в раздел.
5. `<script id="gtype-curator">` — все патчи **одним блоком** в конце `body`.

Порядок исполнения патчей = порядок PATCHES; внутри файла — несколько IIFE (например, `visual.js`).

---

## 3. Глобальные API (по факту из кода)

Скрипты после `__zrun` ведут себя как обычные inline: top-level `const`/`let`/`function` попадают в глобальную область (нет ES modules). Ниже — контракт, на который опираются UI, патчи и `tests/v96`.

### 3.1. Загрузка и сборка

| Имя | Где | Роль |
|-----|-----|------|
| `window.__zrun(id)` | `zboot.js` | Распаковка `zc`/`zu`/`zm` и вставка как `<script>`. |
| `window.__cmStub` | `ui_comm_boot.js` | Заглушка до загрузки community. |
| `window.COMM` | `ui_comm_boot.js` → `ui_comm.js` | Proxy / полный API сообщества. |
| `window.CM_DATA` | `ui_comm_data.js` | Статические данные раздела (в `zm`). |

### 3.2. Состояние редактора и движок

| Имя | Где | Роль |
|-----|-----|------|
| `S` | `ui_a.js` | Главное состояние (шрифт, вкладка, стили, правки, ref, proof…). |
| `FONTS`, `CUR_FONT` | `core5.js` / цепочка core | Каталог гарнитур и текущий id. |
| `getFinal`, `gfSmart`, `finalGlyph` | `ui_a.js`, core-обёртки | Глиф с правками; патч искажения добавляет `window.finalGlyph` (bake). |
| `projectJSON`, `applyProject`, `bump`, `schedule` | `ui_a.js` (+ обёртки в imp, pen, nav…) | Проект, перерисовка, версионирование кеша. |
| `pathOf`, `flatC`, `edKey`, `kernBlocked`, `autoKern` | core / ui | Геометрия, ключи правок, кернинг. |
| `libRun` | `ui_a.js` | Рендер глифа библиотечного шрифта (сравнение, превью). |
| `buildPanel`, `syncPanel`, `drawPoints`, `hitPoints`, … | `ui_b.js` и обёртки | Панель параметров, канва редактора. |
| `setTab` | `ui_c.js` + **цепочка обёрток** (~15 файлов ui_*, compare/distortion патчи) | Навигация по видам. |
| `toast` | `ui_a.js` | Уведомления; `visual.js` меняет тайминги через обёртку `setTimeout`. |
| `window.__OUT` | core (экспорт) | Строка/буфер выгрузки шрифта; distortion парсит из сгенерированного кода. |

### 3.3. Именованные подсистемы (`window.*`)

| API | Модуль | Назначение |
|-----|--------|------------|
| `HEAT` | `ui_heat.js` | Тепловая карта; патч `heat.js` оборачивает методы. |
| `PFIX_API` | `ui_proof_fix.js` | Автоисправления proof. |
| `GT_DRAW` | `ui_draw_n7.js` | Лаборатория «Отрисовать». |
| `GT_DRAFTS` | `ui_drafts.js` | Черновики, localStorage/IndexedDB. |
| `GT_NAV` | `ui_nav.js` | Hash-навигация. |
| `GT_UNDER` | `ui_under.js` | Подложка под контур. |
| `HIST` | `ui_hist.js` | История правок. |
| `PORT`, `PROF` | `ui_port.js`, `ui_prof_*.js` | Карточки, профиль, меню «…». |
| `SHARE` | `ui_share.js` | Постер / экспорт видео. |
| `TOUR`, `ONB` | `ui_tour.js`, `ui_onb.js` | Тур и онбординг. |
| `DM` | `ui_demos.js` | Подсказки демо-режима. |
| `MO` | `ui_motion.js` | Длительности анимаций, reduced motion. |
| `TYB` | `ui_tyaga.js` | Шрифт «Тяга». |
| `MESH` | `ui_mesh.js` | Сетка метрик. |
| `GT_LICENSE`, `GT_AUTHOR` | `ui_port.js`, `ui_prof_a.js` | Метаданные лицензии/автора. |
| `LIB_PICKED`, `LIBTXT` | `ui_lib_u1.js` | Состояние библиотеки. |

### 3.4. Флаги и API патчей

| Имя | Патч |
|-----|------|
| `__GT_DISTORT_PATCH__`, `__GT_DISTORT_API`, `__GT_BAKE_INSTALLED` | `distortion.js` |
| `__GT_COMPARE_PATCH__`, `GT_COMPARE` | `compare.js` |
| `__GT_HEAT_PATCH__` | `heat.js` |
| `__GT_VISUAL_PATCH__`, `__GT_VISUAL_MSG_PAUSE__` | `visual.js` |
| `__GT_LATIN_M__`, `__GT_LATIN_M_PATCH__` | `latin-m.js` |
| `__gtPaperPatch`, `__gtPaperMatch`, `__gtPaperSp` | `paper.js` |

### 3.5. Тестовые хуки (не для прод-UI)

`__GT_TEST`, `__GT_CELLANIM`, `__COMM_TODAY`, `__GT_STEPS`, `GT_DRAW._t`, `JK` (jank probe) — используются e2e/CDP.

### 3.6. Внутренние глобалы без `window.` (важны патчам)

`PPC`, `PP`, `trcSync` — «С листа» (`paper.js` → `ready()`). Доступ через `eval`/глобальную область; контракт не оформлен в `window`.

---

## 4. Связи патчей с ядром и риски интеграции

| Патч | Точки крепления | Зависимости от ядра |
|------|-----------------|---------------------|
| **layout** | DOM `#createcards`, `#view-paper`, `.cm-tool` | MutationObserver на `body`; не трогает JS-API. |
| **visual** | CSS, `#ex-list [data-vfax]`, `cmpOptions`/`loadPre` | localStorage `gtype-vfopt-v1`; **глобальная** замена `window.setTimeout` для toast. |
| **distortion** | `buildPanel`, `projectJSON`, `applyProject`, `drawPoints`, `skMap`, `HEAT.analyze`, `getFinal`, `autoKern`, `schedule` | Парсинг `window.__OUT`, `eval("S")`, шрифт `volt`; **finalGlyph** для bake в файл. |
| **art** | DOM `.es`, `#createcards` | Пути `art/*.webp` относительно `public/`. |
| **latin-m** | `FONTS[id].GL`, features ss01 | Мутация упакованных таблиц в рантайме; `flatC` из core. |
| **heat** | `HEAT.summarize/analyze/toggle`, `gfSmart`, `kernBlocked`, `bump`, UI proof | Спецлогика для `propis`; `evalS()` → глобальный `S`. |
| **paper** | `PPC`, `PP`, `trcSync`, canvas/trace | Большой объём CV/топологии; слабая формализация API. |
| **compare** | `setTab`, `PORT.cardMenu`, `GT_DRAFTS`, `HIST`, `libRun`, `indexedDB`/`localStorage` | CDP ждёт `__GT_DISTORT_API` и `HEAT` при старте (косвенная связь порядка загрузки). |

**Системные риски слоя патчей:**

1. **Цепочка обёрток `setTab`** — порядок загрузки ui-модулей и патчей определяет, кто «внешний»; compare и distortion добавляют ещё один уровень → регрессии навигации и side effects (закрытие модалок, community, imp).
2. **Monkey-patch без модулей** — нет единого реестра хуков; отладка только по флагам `__gt*` / `__GT_*`.
3. **Дублирование vs delta** — часть v96 уже в `service/delta/`; патчи — второй слой; риск расхождения с будущим переносом в `service/ui_*.js`.
4. **`boot.js` ≠ `build.py`** — локальная подгрузка патчей по URL не совпадает с прод-набором (нет heat, paper, compare, latin-m, art).
5. **Отсутствие `export.js`** — в AUDIT/QA указан патч экспорта/лаборатории; файла нет: логика остаётся в `ui_c.js`, `ui_draw_n7.js`, `ui_port_x.js` (этап 0 не замкнут архитектурно).
6. **`layout.js` vs QA** — в отчёте QA мобильные шторки/тур отнесены к `layout.js`, в репозитории файл только про карточки лаборатории → **несоответствие ожиданий и кода** (требует проверки).

---

## 5. «Требует проверки»

| # | Вопрос | Почему |
|---|--------|--------|
| 1 | Полный граф обёрток `setTab` (кто последний в рантайме) | Много файлов; compare/distortion меняют поведение на 390px и при смене вкладок. |
| 2 | Совместимость `visual.js` → `window.setTimeout` с таймерами core/UI/Share | Глобальная подмена; возможны двойные паузы или утечки id. |
| 3 | Bake искажения (`finalGlyph` / `__GT_BAKE_INSTALLED`) vs round-trip `projectJSON` | Тесты export не покрывают distort; регрессия OpenType. |
| 4 | `latin-m.js`: все id в `FONTS` и взаимодействие с ss01 в экспорте | Runtime-mutation GL; latin-m.test — known-pending в baseline. |
| 5 | Persistence сравнения (`gtype-compare-v1`, черновики IDB) после перезагрузки | Открытая находка QA; нужен сценарий + тест. |
| 6 | Граница `delta/ui.diff` vs патчи (дубли CSS/DOM) | Повторная сборка без патчей может отличаться от v96. |
| 7 | Назначение Next `src/` при деплое только HTML | Два способа раздачи (4177 Next vs static server на `public/`). |
| 8 | Внутренние API paper (`PPC`/`PP`) при рефакторинге trace | Нет `window`-контракта. |

---

## 6. Риски развития (приоритет)

| Приоритет | Риск | Последствие |
|-----------|------|-------------|
| **P0 — Critical** | Жёсткие `EXPECT` SHA в `build.py` без обновления при правке `delta/` или исходников под diff | Любой легитимный фикс в core/ui/html ломает сборку до ручного пересчёта digest. |
| **P0 — Critical** | Глобальные хуки (`setTab`, `setTimeout`, `projectJSON`, `buildPanel`) | Трудно тестировать изолированно; высокий риск регрессий при этапе 0 (QA). |
| **P1 — High** | Монолит HTML + 1,3M+ символов JS в двух блоках | Нет code-splitting; полный parse/inflate на каждый cold start; perf-аудит (этап 7+) будет болезненным. |
| **P1 — High** | Два слоя эволюции (delta + patches), `export.js` не выделен | Техдолг QA-находок; расхождение dev (`boot.js`) и prod. |
| **P1 — High** | Патч `distortion.js` (~2,3k LOC) дублирует прототип и тянет bake/export | Сложность сопровождения; связь с `public/proto/iskazhenie.html`. |
| **P2 — Medium** | `latin-m` и `heat` меняют семантику глифов/метрик вне `service/` | Сложно верифицировать эталонами A–F (`control-projects.md` — в основном «нет»). |
| **P2 — Medium** | Community lazy `zm` | Ошибки в comm видны только после первого входа; отдельный путь загрузки. |
| **P3 — Low** | Next-оболочка и design-system в `public/` параллельно токенам в `template.html` | Документация/skills могут расходиться с живой страницей. |

---

## 7. Критерий приёмки этапа 1

Этап 1 считается **закрытым**, когда одновременно выполнено:

1. **Документировано:** карта каталогов, цепочка сборки, порядок PATCHES, перечень глобальных API и связей патчей (настоящий файл) согласованы с `docs/audit/baseline.md`.
2. **Воспроизводимость:** на зафиксированном HEAD baseline команда `python3 service/build.py` даёт артефакт согласованного размера (~2 158 165 байт на момент baseline) и `sha256` из `docs/audit/baseline/sha256sums.txt` (допуск — только при намеренном изменении исходников с обновлением baseline).
3. **Инвентаризация рисков:** таблицы «требует проверки» и приоритетов P0–P3 присутствуют; для P0 указаны владельцы этапов 2+ (сборка, QA-патчи, тесты).
4. **Согласованность с QA:** явно отмечены расхождения (нет `export.js`, урезанный `layout.js` vs таблица QA) и план этапа 0.
5. **Тестовый якорь:** зафиксировано, что `tests/v96` опирается на `g-type-v96.html` и ожидает `HEAT`, `__GT_DISTORT_API` после загрузки (`lib.mjs`).

**Не входит в этап 1:** исправление кода, новые эталонные TTF, полный прогон 107 тестов (этапы 0/2).

---

## Ссылки

- Сборка: `service/build.py`, `service/assemble.py`, `service/delta/`
- Тесты: `tests/v96/lib.mjs`, `tests/v96/run.mjs`
- Контрольные проекты: `docs/audit/control-projects.md`