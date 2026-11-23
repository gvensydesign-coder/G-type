# Этап 7. Безопасность G-type v96

Дата: 23 ноября 2026 (UTC). Ветка аудита: `cursor/technical-audit-f34f`. HEAD: `26499f7b9f21f43baae384fb51668ca55bc8ceda`. Регламент: `docs/AUDIT.md`, архитектура: `docs/audit/stage-1-architecture.md`, план (XSS пресетов): `docs/PLAN.md` (прогон 14.11). Код **не менялся**, коммит **не выполнялся**.

Окружение: `http://127.0.0.1:4177/g-type-v96.html`, CDP Chrome headless (порт **9418**, `tests/v96/lib.mjs`), Node v22.23.4. Артефакты: `/tmp/stage7-audit/results.json`, скрипты `/tmp/stage7-security.mjs`, `/tmp/stage7-supplement.mjs`, `/tmp/stage7-compare-xss.mjs`.

---

## 1. XSS: имена пресетов, черновиков, поиск

### 1.1. Статический обзор (`innerHTML` / `insertAdjacentHTML`)

| Область | Файлы | Пользовательский ввод | Экранирование |
|---------|--------|----------------------|---------------|
| Пресет в «Сравнении» (`<option>`) | `service/ui_d.js` `cmpOptions()` | `loadPre()[].name` (localStorage `gtype-presets-<font>`, до 40 символов) | **Патч** `public/patches/visual.js`: обёртка `cmpOptions` + `escHtml()` на имена из `loadPre()` перед `innerHTML` (`guardPresetName`, флаг `__gtEsc`) |
| Чипы пресетов | `service/ui_c.js` `renderPre()` | то же | **PASS** — `textContent` на кнопках, не HTML |
| Сравнение шрифтов | `public/patches/compare.js` | имена черновиков/шрифтов, образец | **PASS** — `esc()` в `cardHTML`, чипах, легенде (`&`, `<`, `>`, `"`) |
| Профиль | `service/ui_prof_a.js` | имя шрифта, аватар | **PASS** — `esc()` / `textContent` |
| Импорт SVG | `service/ui_imp.js` | имя файла в подсказках | **PASS** — `iuEsc()` |
| Поиск библиотеки | `service/ui_lib_u1.js` | `LQ.q` | **PASS** — `textContent` в пустом состоянии (стр. 296–298) |
| Патчи (прочее) | `distortion.js`, `paper.js`, `heat.js`, `export.js` | в основном разметка UI | HTML собирается из констант; пользовательские строки — через `esc` или отдельные узлы |

`insertAdjacentHTML` в продуктовом UI: только статическая иконка закрытия в чипах тегов (`ui_lib_u1.js`), не из ввода пользователя.

**Известная находка QA (PLAN.md):** короткое имя пресета с HTML выполнялось в списке сравнения; на ветке аудита закрыто патчем `visual.js`.

### 1.2. CDP smoke (payload `<img src=x onerror="window.__gtXss7=1">`)

| Сценарий | Результат |
|----------|-----------|
| Пресет в `#cmpsrc` после записи в `gtype-presets-volt` | **PASS** — `window.__gtXss7` не установлен; в `innerHTML` есть `&lt;img`, тег не исполняется |
| Чип `#mypre` | **PASS** — `textContent` равен payload дословно (без выполнения) |
| Черновик в сетке сравнения через `GT_COMPARE.add('d:t1')` | **PASS** по факту выполнения — `__gtXss7b` не сработал; сетка в headless-прогоне пустая (`len: 0`) — визуальную вёрстку подтверждаем кодом `compare.js` `esc()` |

Ограничение: полноценный UI-сценарий «переименовать черновик в профиле → открыть сравнение» в CDP не автоматизирован (есть покрытие профиля через `esc()` в коде).

---

## 2. `localStorage` и изоляция в тестах

### 2.1. Ключи `gtype-*` (сводка по `service/MANIFEST.md` + патчи)

Проекты `gtype-project-v20` (+ `-m`, `-f-<id>`), пресеты `gtype-presets-<font>`, тема `gtype-theme-v1`, навигация `gtype-nav-v1`, сравнение `gtype-compare-v1` / `-mode`, искажение `gtype-distort-v1`, VF-оси `gtype-vfopt-v1` / `v2`, черновики fallback `gtype-drafts-v1-*`, профиль `gtype-profile-v1`, отрисовка `gtype-draw-n7`, импорт `gtype-imp-v1`, избранное/недавние/вид библиотеки, подсказки `gtype-hints-v2`, мастер «Свой шрифт» `gtype-flow-v1` (`export.js`), подложка/шаринг/тестер и др.

**Секреты:** по выборочному сканированию ключей/значений в CDP и grep по патчам — **не обнаружены** (нет паролей, API-ключей, bearer-токенов в `localStorage`).

Данные профиля и проекты — **пользовательский контент**, не учётные секреты; чувствительность определяется тем, что пользователь сам вводит в имя/био (XSS для отображения см. §1).

### 2.2. Очистка в `tests/v96`

`tests/v96/lib.mjs` → `Page.navigate` с предварительным `Storage.clearDataForOrigin` для `http://127.0.0.1:4177` и отдельный Chrome `--user-data-dir=/tmp/chrome-h-<pid>`.

**Вывод:** прогон v96 **не затрагивает** реальный профиль браузера пользователя; только изолированный CDP-профиль и origin тестового сервера.

---

## 3. Импорт файлов (повреждённые SVG / PNG / TTF)

| Путь | Обработка | Проверка |
|------|-----------|----------|
| Лаборатория «Свой шрифт» / импорт знаков | `service/ui_imp.js` `iuIngest()` — `try/finally`, `try/catch` на чтение SVG (`bad[]`), `impSet` → `{ok:false}` | CDP: `iuIngest` с битым SVG `A.svg` и усечённым PNG **без** записей в `window.onerror`; `imp-status` с классом `bad` |
| Эталон `.ttf` на вкладке проверки | `ui_c.js` `#refup` — `FontFace` + `catch` → toast «Не удалось прочитать шрифт…» | **Код PASS**; CDP: событие `change` с `DataTransfer` в headless **не вызвало** toast (ограничение автоматизации, не падение страницы) |

Критических необработанных исключений на импорте **не выявлено**.

---

## 4. Зависимости (`npm audit --omit=dev`)

| Уровень | Количество | Контекст |
|---------|------------|----------|
| **critical** | 0 | — |
| **high** | 1 | транзитивный `postcss` (через `next@15.5.29`) |
| **moderate** | 1 | `next` (тот же граф) |

Поставляемый редактор **`public/g-type-v96.html` не тянет npm-зависимости** в рантайме; риск относится к оболочке Next.js (`src/`, `npm run dev` / `build`). Обновление — мажорное (`next@16.x` по `npm audit`).

---

## 5. CSP и HTTP-заголовки (:4177)

Фактическая раздача в тестах и типичный сценарий аудита: `python3 -m http.server 4177 -d public`.

```
HTTP/1.0 200 OK
Server: SimpleHTTP/0.6 Python/3.12.3
Content-type: text/html
```

**Нет:** `Content-Security-Policy`, `X-Frame-Options`, `X-Content-Type-Options`, `Referrer-Policy`, `Permissions-Policy`.

**Риск hosting (Medium):** один большой HTML с inline-скриптами и патчами **требует** либо доверенного хостинга без инъекции в транспорт, либо явной CSP на edge при публикации `g-type-v96.html`. `npm run dev` (Next на том же порту) ведёт себя иначе, но статический артефакт часто отдают простым HTTP-сервером (см. `tests/v96/lib.mjs`).

---

## 6. `eval` / `new Function` / `document.write`

| Область | Результат |
|---------|-----------|
| `public/patches/*.js` (9 файлов в `build.py`) | **Не найдено** |
| `service/zboot.js` | **Нет** `eval` / `new Function`; распаковка через `document.createElement('script')` + `s.text=…` + вставка в `head` (доверенный бандл из inline `text/plain`) |
| `public/g-type-v96.html` (собранный) | **0** вхождений `eval(`, `new Function(`, `document.write` |
| `service/tools/*.js`, `service/tests/*` (Node/CDP вне браузера) | Множество `new Function` / `eval` — **не входят** в поставку страницы |

---

## 7. Дефекты этапа 7 (приоритет)

| Приоритет | ID | Описание |
|-----------|-----|----------|
| **Medium** | S7-1 | Раздача `g-type-v96.html` без CSP и прочих security-заголовков (`python -m http.server` и аналоги) — риск clickjacking / отсутствия политики при компрометации канала или злонамеренной обёртке |
| **Low** | S7-2 | `npm audit --omit=dev`: **1 high** (postcss → next) — только портал, не ядро редактора |
| **Low** | S7-3 | Экранирование имён пресетов для `cmpOptions` только в патче `visual.js`; в `service/ui_d.js` по-прежнему `innerHTML` с сырыми именами — защита зависит от порядка PATCHES (хрупкость) |
| **Info** | S7-4 | Нет регрессионного теста v96 на XSS пресета (покрыто внешним CDP этапа 7) |
| **Info** | S7-5 | Широкое использование `innerHTML` в `service/ui_*.js` (~200+ мест) — выборочный аудит пользовательских путей OK; полный DAST не выполнялся |

**Critical / High по XSS в рантайме продукта:** **не выявлено** (пресет/compare закрыты патчами; поиск через `textContent`).

---

## 8. Критерий приёмки этапа 7

| Критерий | Да / нет | Оговорки |
|----------|----------|----------|
| XSS: пресет в сравнении с payload | **Да** | CDP + `visual.js` |
| XSS: сравнение / черновики (код + smoke) | **Да** | `compare.js` `esc()`; CDP без срабатывания handler |
| XSS: поиск библиотеки | **Да** | `textContent` |
| localStorage: нет секретов, ключи документированы | **Да** | MANIFEST + выборка |
| Тесты не портят пользовательский профиль | **Да** | `clearDataForOrigin` + отдельный user-data-dir |
| Импорт битых SVG/PNG не роняет страницу | **Да** | `iuIngest` |
| Импорт битого эталонного TTF | **Да** | `try/catch` в коде; CDP toast не подтверждён |
| Зависимости prod: 0 critical | **Да** | 1 high в Next/postcss |
| Патчи/zboot: без `eval` | **Да** | |
| CSP при типичной раздаче | **Нет** | **S7-1 Medium** (hosting) |

**Итоговая приёмка этапа 7:** **условно принят** — критических уязвимостей в проверенных пользовательских сценариях **нет**; для выпуска нужно **зафиксировать политику хостинга** (CSP/заголовки на reverse proxy) или принять риск **S7-1** явно. High/Critical по XSS **не блокируют** переход к этапу 8.

---

## Ссылки

- XSS-guard пресетов: `public/patches/visual.js` (`escHtml`, `guardPresetName`)
- Сравнение: `public/patches/compare.js` (`esc`, `cardHTML`)
- Ядро сравнения в редакторе: `service/ui_d.js` (`cmpOptions`)
- Импорт: `service/ui_imp.js` (`iuIngest`)
- Хранилище: `service/MANIFEST.md`, `tests/v96/lib.mjs` (`clearDataForOrigin`)
- Заголовки: `curl -I http://127.0.0.1:4177/g-type-v96.html` (SimpleHTTP)
- CDP: `/tmp/stage7-audit/results.json`