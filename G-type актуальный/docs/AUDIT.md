# Технический аудит G-type

Регламент: `G-type_technical_audit_regulation` (16 ноября 2026). Ветка: `cursor/technical-audit-f34f`.

Принцип: сохранность прежде изменений; одно изменение — одна цель; после закрытого этапа — промежуточный отчёт и выгрузка на GitHub.

## Этап 0. Закрытие находок QA 15 ноября

Статус: **закрыт** 23 ноября 2026. Искажение, сравнение, экспорт, телефон, тепловая карта — закоммичены; heat 19/19.

| Находка | Файл | Модель | Агент |
|---|---|---|---|
| Варианты / Применить / чипы / разброс | `distortion.js` | Sonnet | Distortion UI fixes |
| Поле Прописи / Исправить / Аппликация | `heat.js` | Sonnet | Heatmap fixes |
| 390 / черновики / Две строки | `compare.js` | Composer | Comparison fixes |
| Пустые знаки / имена / лоадер / лаборатория | `export.js` | Sonnet | Export dialog fixes |
| Шторка / кисть / двойной тур | `layout.js` | Composer | Mobile sheets fixes |

После закрытия: прогон только затронутых тестов, коммит, промежуточный отчёт.

## Этап 1. Архитектура и структура

Статус: **закрыт** 23 ноября 2026. Отчёты: `docs/audit/baseline.md`, `docs/audit/stage-1-architecture.md`, `docs/audit/control-projects.md`, `docs/audit/baseline/sha256sums.txt`.

1. Карта каталогов, точек входа, глобальных API, порядка PATCHES.
2. Baseline: commit, окружение, команды сборки, эталонные экспорты.
3. Риски и «требует проверки» по регламенту.
4. Отчёт: `docs/audit/stage-1-architecture.md`.

## Этап 2. Сборка и инфраструктура

Статус: **закрыт** 23 ноября 2026. Отчёт: `docs/audit/stage-2-build.md`. Clean build и повторная сборка проходят; smoke rail+tokens 16/16. SHA HTML расходится с baseline из‑за незакоммиченных правок этапа 0 (S2-1 Medium) — переснимем после закрытия QA.

Clean build, повторная сборка, соответствие HTML исходникам, smoke.

## Этап 3. Типографическое ядро

Статус: **закрыт** 23 ноября 2026. Отчёт: `docs/audit/stage-3-type-core.md`. Блокер heat на Аппликации снят (этап 0). Остаются: нет эталонов A–F; фильтр `export` в run.mjs цепляет export-ui.

## Этап 4. Импорт и экспорт

Статус: **закрыт** 23 ноября 2026. Отчёт: `docs/audit/stage-4-import-export.md`. export+export-ui+distort 19/19. Оговорки: нет round-trip TTF→редактор; скачивание с листа в v96-тестах требует проверки.

## Этап 5. Сохранение и восстановление

Статус: **закрыт** 23 ноября 2026. Отчёт: `docs/audit/stage-5-save-restore.md`. Reload проекта, черновики, сравнение, тема, автосохранение — OK. Оговорка: нет отдельного v96-теста reload.

## Этап 6. Производительность

Статус: **условно закрыт** 23 ноября 2026. Отчёт: `docs/audit/stage-6-performance.md`. Старт ~1,2 с; Вольт open 196 мс / экспорт 0,5 с; Пропись open 1,7 с / экспорт 9,3 с с лоадером. High S6-1: смена буквы per-letter ~533 мс. Medium S6-2: долгий экспорт Прописи.

## Этап 7. Безопасность

Статус: **условно закрыт** 23 ноября 2026. Отчёт: `docs/audit/stage-7-security.md`. XSS в пресетах/сравнении экранирован; npm 0 critical / 1 high (postcss/Next). Medium S7-1: нет CSP на python http.server.

## Этап 8. Интерфейс и браузеры

Статус: **условно закрыт** 23 ноября 2026. Отчёт: `docs/audit/stage-8-ui-browsers.md`. rail/lab/visual/tokens/compare/mobile 72/72. S8-1: Esc в редакторе не закрывает экспорт при активном туре. WebKit не прогонялся.

## Этап 9. Готовность к развитию и запуску

Статус: **закрыт** 23 ноября 2026. Отчёты: `docs/audit/stage-9-readiness.md`, `docs/audit/FINAL.md`. Вердикт: **условно готов** к production.

## Модели

В сообщении владельца модели не были перечислены. Sonnet на этой неделе недоступен (лимит), поэтому:
- сложные задачи — Grok 4.7 high;
- узкие UI-правки и инвентаризация — Composer 2.5.
Если нужны другие модели — скажите, переназначу.

Модели: Grok упёрся в недельный лимит (сброс через ~6 дней). Все упавшие задачи перезапущены на Composer 2.5.

- Этап 1 baseline — готов, закоммичен ([Stage1 baseline inventory](bc-6f6a8b5c-a251-5fb5-85fd-134f6cf9e641))
- Этап 1 карта — [Stage1 architecture map](bc-9c4427c9-5abf-5ac4-961e-a68a998b12a4)
- Искажение QA — [Distortion UI fixes from QA](bc-473f59c4-5201-577b-b559-a9aa5b3863a9)
- Тепловая карта QA — [Heatmap fixes from QA](bc-98b657f8-e347-5813-87f1-946750d624cf)
- Сравнение QA — [Comparison fixes from QA](bc-df9cd328-5923-5625-98ff-5d834ebb49ac)
- Экспорт QA — [Export dialog and lab fixes](bc-37acdf0b-f1ee-5698-86a9-395cbe476877)
- Телефон QA — [Mobile sheets and tours fixes](bc-11b52008-3711-5efc-ac02-155f9239ab82) (Composer, предыдущий запуск)


## Итог аудита

Программа этапов 0–9 завершена 23 ноября 2026. Сервис **условно готов** к production. Открытый High: S6-1 (смена буквы ~533 мс). Полный отчёт: `docs/audit/FINAL.md`.
