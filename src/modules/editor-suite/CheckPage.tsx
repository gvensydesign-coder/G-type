import { useMemo, useState } from "react";
import { Link } from "react-router-dom";
import { PenTool, RotateCcw, Wand2 } from "lucide-react";
import { useActiveFamily, useAppState } from "../../state/AppState";
import { MockTag, PageHeader, RealTag } from "../../components/ui";
import { previewStyle } from "./mockPreview";
import { CHECK_LANGUAGES, LANG_GAPS } from "./languages";

type Issue = {
  id: string;
  title: string;
  detail: string;
  severity: "warn" | "error" | "info";
  fixable: boolean;
  target?: string;
};

const BASE_ISSUES: Issue[] = [
  {
    id: "uneven-o",
    title: "Неровность «о»",
    detail: "Оптическая ось смещена относительно соседних округлых.",
    severity: "warn",
    fixable: true,
    target: "о",
  },
  {
    id: "overshoot",
    title: "Перехлёст метрик",
    detail: "Капитель «С» выходит за линию овершута на 4 ед.",
    severity: "warn",
    fixable: true,
    target: "С",
  },
  {
    id: "space-TA",
    title: "Дырявая пара «ТА»",
    detail: "Межбуквенный интервал визуально шире соседних пар.",
    severity: "warn",
    fixable: true,
    target: "ТА",
  },
  {
    id: "missing-dash",
    title: "Нет длинного тире",
    detail: "Глиф U+2014 отсутствует — языковое покрытие ослаблено.",
    severity: "error",
    fixable: false,
  },
  {
    id: "hint-ss",
    title: "ss01 не задействован",
    detail: "В образце есть повторы «а» — можно включить чередование.",
    severity: "info",
    fixable: false,
  },
];

export function CheckPage() {
  const { params, setParams } = useAppState();
  const family = useActiveFamily();
  const [fixed, setFixed] = useState<string[]>([]);
  const [undoStack, setUndoStack] = useState<string[][]>([]);
  const [filter, setFilter] = useState<"all" | "fixable" | "info">("all");
  const [selectedLang, setSelectedLang] = useState<string | null>(null);

  const issues = useMemo(() => {
    let list = BASE_ISSUES.filter((i) => !fixed.includes(i.id));
    if (filter === "fixable") list = list.filter((i) => i.fixable);
    if (filter === "info") list = list.filter((i) => i.severity === "info");
    return list;
  }, [fixed, filter]);

  const coverage = Math.max(
    58,
    97 - (BASE_ISSUES.length - fixed.length) * 6 - Math.round(params.distortion / 10),
  );

  const heatChars = useMemo(() => {
    const hot = new Set(
      BASE_ISSUES.filter((i) => !fixed.includes(i.id) && i.target)
        .flatMap((i) => Array.from(i.target ?? "")),
    );
    return Array.from(params.sampleText).map((ch, i) => ({
      ch,
      hot: hot.has(ch),
      key: `${i}-${ch}`,
    }));
  }, [params.sampleText, fixed]);

  const fixOne = (id: string) => {
    setUndoStack((s) => [...s, fixed]);
    setFixed((f) => [...f, id]);
  };

  const fixAll = () => {
    const ids = BASE_ISSUES.filter((i) => i.fixable && !fixed.includes(i.id)).map(
      (i) => i.id,
    );
    if (!ids.length) return;
    setUndoStack((s) => [...s, fixed]);
    setFixed((f) => [...f, ...ids]);
  };

  const undoFix = () => {
    const prev = undoStack[undoStack.length - 1];
    if (!prev) return;
    setUndoStack((s) => s.slice(0, -1));
    setFixed(prev);
  };

  const gapLangs = Object.keys(LANG_GAPS);

  return (
    <div className="es-layout">
      <PageHeader
        title="Проверка"
        description={`Покрытие, метрики, тепловая карта и замечания для «${family.name}». Исправления — демонстрационные и обратимые.`}
        actions={
          <>
            <RealTag>UI / текст</RealTag>
            <MockTag>Метрики движка</MockTag>
            <Link to="/editor" className="ds-outline ds-focus">
              <PenTool size={16} strokeWidth={1.65} />
              В редактор
            </Link>
          </>
        }
      />

      <div className="es-check-top">
        <section className="es-panel es-metric-card">
          <p className="es-group-label">Покрытие набора</p>
          <p className="es-metric-value">{coverage}%</p>
          <div className="es-heat-bar">
            <div
              className={`es-heat-fill${coverage > 85 ? " ok" : ""}`}
              style={{ width: `${coverage}%` }}
            />
          </div>
        </section>
        <section className="es-panel es-metric-card">
          <p className="es-group-label">Замечания</p>
          <p className="es-metric-value">
            {BASE_ISSUES.length - fixed.length}
            <small> / {BASE_ISSUES.length}</small>
          </p>
          <p className="es-hint">Исправлено: {fixed.length}</p>
        </section>
        <section className="es-panel es-metric-card">
          <p className="es-group-label">Метрики (макет)</p>
          <ul className="es-metric-list">
            <li>
              <span>Ascender</span>
              <strong>780</strong>
            </li>
            <li>
              <span>x-height</span>
              <strong>520</strong>
            </li>
            <li>
              <span>Descender</span>
              <strong>−220</strong>
            </li>
          </ul>
          <MockTag>Значения</MockTag>
        </section>
      </div>

      <div className="es-check-grid">
        <section className="es-panel">
          <div className="es-panel-head">
            <h2 className="es-panel-title">Образец и тепловая карта</h2>
            <span className="ds-badge-mock">Иллюстрация</span>
          </div>
          <div className="es-panel-body es-stack">
            <textarea
              className="es-sample-field"
              value={params.sampleText}
              onChange={(e) => setParams({ sampleText: e.target.value })}
              style={previewStyle({ ...params, opticalSize: 18, zoom: 100 })}
              aria-label="Текст для проверки"
            />
            <div className="es-heatmap-text" aria-label="Тепловая карта">
              {heatChars.map(({ ch, hot, key }) =>
                ch === "\n" ? (
                  <br key={key} />
                ) : (
                  <span
                    key={key}
                    className={hot ? "es-heat-char is-hot" : "es-heat-char"}
                    title={hot ? "Есть замечание" : undefined}
                  >
                    {ch === " " ? "\u00a0" : ch}
                  </span>
                ),
              )}
            </div>
            <div className="es-heat">
              <div className="es-heat-row">
                <span>Неровности</span>
                <div className="es-heat-bar">
                  <div
                    className="es-heat-fill"
                    style={{
                      width: `${Math.min(100, issues.filter((i) => i.severity !== "info").length * 22)}%`,
                    }}
                  />
                </div>
                <strong>
                  {issues.filter((i) => i.severity !== "info").length}
                </strong>
              </div>
              <div className="es-heat-row">
                <span>Искажение</span>
                <div className="es-heat-bar">
                  <div
                    className="es-heat-fill"
                    style={{ width: `${params.distortion}%` }}
                  />
                </div>
                <strong>{params.distortion}</strong>
              </div>
            </div>
          </div>
        </section>

        <section className="es-panel">
          <div className="es-panel-head">
            <h2 className="es-panel-title">Замечания</h2>
            <div className="es-chip-row">
              <div className="ds-segment" role="tablist" aria-label="Фильтр">
                {(
                  [
                    ["all", "Все"],
                    ["fixable", "С исправлением"],
                    ["info", "Инфо"],
                  ] as const
                ).map(([id, label]) => (
                  <button
                    key={id}
                    type="button"
                    role="tab"
                    aria-selected={filter === id}
                    onClick={() => setFilter(id)}
                  >
                    {label}
                  </button>
                ))}
              </div>
            </div>
          </div>
          <div className="es-panel-body">
            <div className="es-issue-actions">
              <button
                type="button"
                className="ds-secondary ds-focus"
                onClick={fixAll}
                disabled={!BASE_ISSUES.some((i) => i.fixable && !fixed.includes(i.id))}
              >
                <Wand2 size={14} strokeWidth={1.65} />
                Исправить всё
              </button>
              <button
                type="button"
                className="ds-quiet ds-focus"
                onClick={undoFix}
                disabled={!undoStack.length}
              >
                <RotateCcw size={14} strokeWidth={1.65} />
                Отменить исправление
              </button>
            </div>
            {issues.length === 0 ? (
              <p className="es-hint">Замечаний в этом фильтре нет.</p>
            ) : (
              <ul className="es-issue-list">
                {issues.map((issue) => (
                  <li key={issue.id} className="es-issue-item">
                    <div>
                      <strong>{issue.title}</strong>
                      <p>{issue.detail}</p>
                      <span
                        className={`es-sev es-sev-${issue.severity}`}
                      >
                        {issue.severity === "error"
                          ? "Ошибка"
                          : issue.severity === "warn"
                            ? "Предупреждение"
                            : "Инфо"}
                      </span>
                    </div>
                    {issue.fixable ? (
                      <button
                        type="button"
                        className="ds-secondary ds-focus"
                        onClick={() => fixOne(issue.id)}
                      >
                        Исправить
                      </button>
                    ) : (
                      <span className="ds-badge-mock">Вручную</span>
                    )}
                  </li>
                ))}
              </ul>
            )}
          </div>
        </section>
      </div>

      <section className="es-panel">
        <div className="es-panel-head">
          <h2 className="es-panel-title">Языки · 36</h2>
          <MockTag>Демо-пробелы</MockTag>
        </div>
        <div className="es-panel-body">
          <div className="es-lang-grid">
            {CHECK_LANGUAGES.map((lang) => {
              const gap = LANG_GAPS[lang.id];
              const hasGap = Boolean(gap);
              return (
                <button
                  key={lang.id}
                  type="button"
                  className={`es-lang-chip ds-focus${hasGap ? " is-issue" : ""}${
                    selectedLang === lang.id ? " is-selected" : ""
                  }`}
                  onClick={() =>
                    setSelectedLang((cur) => (cur === lang.id ? null : lang.id))
                  }
                >
                  <span>{lang.name}</span>
                  <span aria-hidden>{hasGap ? "!" : "✓"}</span>
                </button>
              );
            })}
          </div>
          {selectedLang && LANG_GAPS[selectedLang] && (
            <p className="es-hint" style={{ marginTop: 12 }}>
              Недостающие знаки ({CHECK_LANGUAGES.find((l) => l.id === selectedLang)?.name}
              ): {LANG_GAPS[selectedLang]!.join(" · ")}
            </p>
          )}
          {selectedLang && !LANG_GAPS[selectedLang] && (
            <p className="es-hint" style={{ marginTop: 12 }}>
              Полная поддержка (демо) для выбранного языка. Реальные пробелы
              считаются из набора знаков в продукте.
            </p>
          )}
          <p className="es-hint" style={{ marginTop: 8 }}>
            Языки с пробелами в демо:{" "}
            {gapLangs
              .map((id) => CHECK_LANGUAGES.find((l) => l.id === id)?.name)
              .filter(Boolean)
              .join(", ")}
            .
          </p>
        </div>
      </section>
    </div>
  );
}
