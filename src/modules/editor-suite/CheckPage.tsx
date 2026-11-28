import { useMemo, useState } from "react";
import { Wand2 } from "lucide-react";
import { LANGUAGES_SAMPLE } from "../../data/fonts";
import { useActiveFamily, useAppState } from "../../state/AppState";
import { MockTag, PageHeader, RealTag } from "../../components/ui";
import { previewStyle } from "./mockPreview";

type Issue = {
  id: string;
  title: string;
  detail: string;
  severity: "warn" | "error";
  fixable: boolean;
};

const BASE_ISSUES: Issue[] = [
  {
    id: "uneven-o",
    title: "Неровность «о»",
    detail: "Оптическая ось смещена относительно соседних округлых.",
    severity: "warn",
    fixable: true,
  },
  {
    id: "overshoot",
    title: "Перехлёст метрик",
    detail: "Капитель «С» выходит за линию овершута на 4 ед.",
    severity: "warn",
    fixable: true,
  },
  {
    id: "missing-dash",
    title: "Нет длинного тире",
    detail: "Глиф U+2014 отсутствует в наборе — проверка языков ослаблена.",
    severity: "error",
    fixable: false,
  },
];

export function CheckPage() {
  const { params, setParams } = useAppState();
  const family = useActiveFamily();
  const [fixed, setFixed] = useState<string[]>([]);
  const [text, setText] = useState(params.sampleText);

  const issues = useMemo(
    () => BASE_ISSUES.filter((i) => !fixed.includes(i.id)),
    [fixed],
  );

  const coverage = Math.max(
    62,
    96 - issues.length * 8 - Math.round(params.distortion / 8),
  );

  const langIssues = new Set(["Ελληνικά", "Maltese", "Қазақша"]);

  return (
    <div className="es-layout">
      <PageHeader
        title="Проверка"
        description={`Покрытие, метрики и замечания для «${family.name}». Автоисправления — демонстрационные.`}
        actions={
          <>
            <RealTag>Текст / UI</RealTag>
            <MockTag>Теплокарта / OCR-метрики</MockTag>
          </>
        }
      />

      <div
        style={{
          display: "grid",
          gridTemplateColumns: "minmax(0, 1.2fr) minmax(280px, 0.8fr)",
          gap: 16,
        }}
        className="es-check-grid"
      >
        <section className="es-panel">
          <div className="es-panel-head">
            <h2 className="es-panel-title">Образец</h2>
            <span className="ds-badge-real">Интерактив</span>
          </div>
          <div className="es-panel-body" style={{ display: "grid", gap: 16 }}>
            <textarea
              className="es-sample-field"
              value={text}
              onChange={(e) => {
                setText(e.target.value);
                setParams({ sampleText: e.target.value });
              }}
              style={previewStyle({ ...params, opticalSize: 18, zoom: 100 })}
              aria-label="Текст для проверки"
            />
            <div className="es-heat" aria-label="Тепловая карта замечаний">
              <div className="es-heat-row">
                <span>Покрытие набора</span>
                <div className="es-heat-bar">
                  <div
                    className={`es-heat-fill${coverage > 85 ? " ok" : ""}`}
                    style={{ width: `${coverage}%` }}
                  />
                </div>
                <strong>{coverage}%</strong>
              </div>
              <div className="es-heat-row">
                <span>Неровности</span>
                <div className="es-heat-bar">
                  <div
                    className="es-heat-fill"
                    style={{ width: `${Math.min(100, issues.length * 28)}%` }}
                  />
                </div>
                <strong>{issues.length}</strong>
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
          </div>
          <div className="es-panel-body">
            {issues.length === 0 ? (
              <p style={{ color: "var(--secondary)", margin: 0 }}>
                Критичных замечаний нет.
              </p>
            ) : (
              <ul className="es-issue-list">
                {issues.map((issue) => (
                  <li key={issue.id} className="es-issue-item">
                    <div>
                      <strong>{issue.title}</strong>
                      <p>{issue.detail}</p>
                      {issue.severity === "error" && (
                        <span
                          style={{
                            color: "var(--error)",
                            font: "var(--type-meta)",
                          }}
                        >
                          Ошибка
                        </span>
                      )}
                    </div>
                    {issue.fixable ? (
                      <button
                        type="button"
                        className="ds-secondary ds-focus"
                        onClick={() => setFixed((f) => [...f, issue.id])}
                      >
                        <Wand2 size={14} strokeWidth={1.65} />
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

      <section className="es-panel" style={{ marginTop: 16 }}>
        <div className="es-panel-head">
          <h2 className="es-panel-title">Языки (36)</h2>
          <MockTag>Покрытие</MockTag>
        </div>
        <div className="es-panel-body">
          <div className="es-lang-grid">
            {LANGUAGES_SAMPLE.map((lang) => (
              <div
                key={lang}
                className={`es-lang-chip${langIssues.has(lang) ? " is-issue" : ""}`}
              >
                <span>{lang}</span>
                <span aria-hidden>{langIssues.has(lang) ? "!" : "✓"}</span>
              </div>
            ))}
          </div>
        </div>
      </section>

      <style>{`
        @media (max-width: 900px) {
          .es-check-grid { grid-template-columns: 1fr !important; }
        }
      `}</style>
    </div>
  );
}
