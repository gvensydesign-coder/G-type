# Этап 2. Сборка и инфраструктура G-type v96

Дата: 23 ноября 2026 (UTC). Ветка: `cursor/technical-audit-f34f`. HEAD на момент проверки: `3eb21c72d642e6774197938f63cebf73315917e1`. Регламент: `docs/AUDIT.md`, baseline: `docs/audit/baseline.md`, архитектура: `docs/audit/stage-1-architecture.md`.

Код сервиса и патчей **не менялся**. Временно удалялся `public/g-type-v96.html` (бэкап `/tmp/g-type-v96.html.audit-stage2.bak`), после проверок файл восстановлен из бэкапа. **Коммит не выполнялся.**

## Окружение

| Компонент | Версия |
|-----------|--------|
| Python | 3.12.3 |
| Node.js | v22.23.4 |
| npm | 10.9.9 |

## 1. Clean build

**Процедура:** копия `public/g-type-v96.html` → `/tmp/g-type-v96.html.audit-stage2.bak`, файл удалён, `python3 service/build.py` с пустым целевым путём (сборка v94 через `assemble` + delta + PATCHES).

| Показатель | Значение |
|------------|----------|
| Exit code | **0** |
| Размер `public/g-type-v96.html` | **2 160 542** байт |
| SHA-256 | `85c6107e23674958ac7260d0a8cf635d1023ba7db1ad5ac9383ea83f96b1ec92` |
| EXPECT (`html`, `zc`, `zu`, `zm`, SHA-1 × 12) | **совпали** (иначе `build.py` завершился бы с `sys.exit`) |

Стандартный вывод (сокращённо):

```text
patching file .../html.txt
patching file .../zc.txt
patching file .../zu.txt
patching file .../zm.txt
mode=strip core_all.js=1297421 index.html chars=1560511 bytes=1563830 zip(...): core ... ui ... comm(lazy) ...
wrote .../public/g-type-v96.html (2160542 bytes)
```

Ожидаемые значения EXPECT в `service/build.py`:

```text
html → b60faf4ac0d7
zc   → 58f34118fde5
zu   → be2531ebd731
zm   → a71ebbed2d32
```

### Сверка с baseline (`docs/audit/baseline/sha256sums.txt`)

| Источник | Размер | SHA-256 |
|----------|--------|---------|
| Baseline (16.11.2026, HEAD `91193279…`) | 2 158 165 | `f6c412f56609f3d1a64498ed2d319e9a0e746f938efab0aeb998f531d9ee9a19` |
| Clean build (23.11.2026, текущее дерево) | 2 160 542 | `85c6107e23674958ac7260d0a8cf635d1023ba7db1ad5ac9383ea83f96b1ec92` |

**Расхождение:** байты и SHA-256 артефакта не совпадают с зафиксированным baseline. На ветке есть незакоммиченные изменения (`public/patches/distortion.js`, `public/g-type-v96.html`, `tests/v96/distort.test.mjs`); слой delta и EXPECT не затронуты — сборка валидна для **текущих** патчей, но эталон baseline устарел относительно рабочей копии.

## 2. Повторная сборка

Второй запуск `python3 service/build.py` без правок между прогонами:

| Показатель | Значение |
|------------|----------|
| Exit code | **0** |
| Размер | **2 160 542** байт (без изменений) |
| Идентичность байт | **да** (`cmp` первой и второй сборки) |

Сборка **детерминирована** при неизменных исходниках.

## 3. Smoke

### HTTP

`GET` / `HEAD` `http://127.0.0.1:4177/g-type-v96.html` — **200 OK** (статика `python3 -m http.server` из `public/`, поднят тестовым раннером). `Content-Length: 2160542`.

### CDP (короткий прогон)

```bash
node tests/v96/run.mjs rail tokens
```

```
16 passed, 0 failed, 0 known-pending (latin m), 9s
```

Условия из `tests/v96/lib.mjs` выполнены: страница доходит до `complete`, есть `.rail`, `window.HEAT`, `window.__GT_DISTORT_API` — редактор и обвязка патчей доступны в headless Chrome (порт отладки 9418).

## 4. Соответствие HTML исходникам (PATCHES)

Список `PATCHES` в `service/build.py` (8 файлов) склеивается в один блок `<script id="gtype-curator">` **в том же порядке**.

| Патч | Маркер / признак в curator | Позиция в блоке |
|------|---------------------------|-----------------|
| `layout.js` | DOM `createcards`, сетка карточек | 0 |
| `visual.js` | `__GT_VISUAL_PATCH__` | после layout |
| `distortion.js` | `__GT_DISTORT_PATCH__` | ✓ |
| `art.js` | фоны `art/` | ✓ |
| `latin-m.js` | `__GT_LATIN_M` | ✓ |
| `heat.js` | `__GT_HEAT_PATCH__` | ✓ |
| `paper.js` | `__gtPaperPatch` / paper API | ✓ |
| `compare.js` | `__GT_COMPARE_PATCH__` | последний |

Проверка: смещения фрагментов исходников в curator — строго возрастающие; `strict_order=True`.

**`public/patches/boot.js`:** в `PATCHES` **нет**; в собранном HTML **нет** подстрок `boot.js` или динамической подгрузки `/patches/`. Dev-лоадер грузит только `layout`, `visual`, `distortion` по HTTP — **расхождение dev vs prod** (риск этапа 1, без регрессии prod-сборки).

Проверка `</script` в теле патчей: `build.py` не прерывался — запрещённая подстрока не обнаружена.

## 5. Критерий приёмки этапа 2

| Критерий | Статус |
|----------|--------|
| Сборка с нуля (`build.py` без готового HTML) проходит | **Да** (exit 0, два прогона) |
| Ошибки delta/EXPECT не скрываются | **Да** (жёсткий `sys.exit` при несовпадении digest или failed `patch`) |
| Редактор открывается (smoke: URL + rail/tokens) | **Да** (16/16) |

Этап 2 **принимается** с оговоркой по расхождению SHA-256/size с baseline (см. дефекты).

## 6. Дефекты этапа 2

| Приоритет | ID | Описание |
|-----------|-----|----------|
| **Medium** | S2-1 | Артефакт clean build (2 160 542 B, SHA-256 `85c6107e…`) не совпадает с `docs/audit/baseline/sha256sums.txt` (2 158 165 B, `f6c412f5…`). Вероятная причина — локальные правки `distortion.js` / HTML относительно снимка baseline; EXPECT delta по-прежнему валиден. Нужно либо обновить baseline после этапа 0, либо откатить/закоммитить согласованный набор. |
| **Info** | S2-2 | `boot.js` остаётся вне prod-сборки (3 патча по URL vs 8 в curator) — риск «работает у меня в dev» без полного набора патчей. |
| **Info** | S2-3 | HEAD (`3eb21c72…`) и рабочее дерево отличаются от baseline commit `91193279…`; инвентаризация этапа 1 не покрывает незакоммиченные изменения. |

Критических и High дефектов **сборочного конвейера** на текущем дереве не выявлено.

## Ссылки

- Сборка: `service/build.py`, `service/assemble.py`, `service/delta/`
- Smoke: `tests/v96/run.mjs`, `tests/v96/lib.mjs`
- Восстановление HTML: `/tmp/g-type-v96.html.audit-stage2.bak` → `public/g-type-v96.html`