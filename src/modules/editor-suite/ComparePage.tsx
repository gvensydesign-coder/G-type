import { useMemo, useState } from "react";
import { Link } from "react-router-dom";
import { PenTool, X } from "lucide-react";
import { FONT_CATALOG } from "../../data/fonts";
import { useAppState, useActiveFamily } from "../../state/AppState";
import { MockTag, PageHeader, RealTag } from "../../components/ui";
import { styleForCompare } from "./mockPreview";

export function ComparePage() {
  const {
    compareIds,
    setCompareIds,
    params,
    drafts,
    openFamily,
    setActiveFamilyId,
  } = useAppState();
  const active = useActiveFamily();
  const [mode, setMode] = useState<"side" | "overlay">("side");
  const [line1, setLine1] = useState(
    params.sampleText || "Сравнение форм: Аа Бб Вв",
  );
  const [line2, setLine2] = useState("THE QUICK BROWN FOX · 0123456789");

  const options = useMemo(() => {
    const draftOpts = drafts.map((d) => ({
      id: `draft:${d.id}`,
      label: `${d.name} (черновик)`,
    }));
    const fontOpts = FONT_CATALOG.map((f) => ({
      id: f.id,
      label: f.name,
    }));
    return [...fontOpts, ...draftOpts];
  }, [drafts]);

  const nameOf = (id: string | null) => {
    if (!id) return "—";
    if (id.startsWith("draft:")) {
      const d = drafts.find((x) => `draft:${x.id}` === id);
      return d?.name ?? id;
    }
    return FONT_CATALOG.find((f) => f.id === id)?.name ?? id;
  };

  const openSide = (which: 0 | 1) => {
    const id = compareIds[which];
    if (!id || id.startsWith("draft:")) return;
    openFamily(id);
  };

  const clearSide = (which: 0 | 1) => {
    const next: [string | null, string | null] = [...compareIds];
    next[which] = null;
    setCompareIds(next);
  };

  return (
    <div className="es-layout">
      <PageHeader
        title="Сравнение шрифтов"
        description="Рядом или наложением · библиотека и черновики. Выбор сохраняется в localStorage."
        actions={
          <>
            <RealTag>Выбор / режим</RealTag>
            <MockTag>Контуры</MockTag>
            <Link to="/editor" className="ds-outline ds-focus">
              <PenTool size={16} strokeWidth={1.65} />
              {active.name}
            </Link>
          </>
        }
      />

      <div className="es-toolbar es-compare-controls">
        <label className="es-field-block">
          <span className="es-group-label">Участник A</span>
          <div className="es-select-row">
            <select
              className="es-select ds-focus"
              value={compareIds[0] ?? ""}
              onChange={(e) =>
                setCompareIds([e.target.value || null, compareIds[1]])
              }
            >
              <option value="">— не выбран —</option>
              {options.map((o) => (
                <option key={o.id} value={o.id}>
                  {o.label}
                </option>
              ))}
            </select>
            <button
              type="button"
              className="ds-quiet ds-focus"
              aria-label="Убрать A"
              onClick={() => clearSide(0)}
              disabled={!compareIds[0]}
            >
              <X size={16} />
            </button>
          </div>
        </label>

        <label className="es-field-block">
          <span className="es-group-label">Участник B</span>
          <div className="es-select-row">
            <select
              className="es-select ds-focus"
              value={compareIds[1] ?? ""}
              onChange={(e) =>
                setCompareIds([compareIds[0], e.target.value || null])
              }
            >
              <option value="">— не выбран —</option>
              {options.map((o) => (
                <option key={o.id} value={o.id}>
                  {o.label}
                </option>
              ))}
            </select>
            <button
              type="button"
              className="ds-quiet ds-focus"
              aria-label="Убрать B"
              onClick={() => clearSide(1)}
              disabled={!compareIds[1]}
            >
              <X size={16} />
            </button>
          </div>
        </label>

        <div className="ds-segment" role="tablist" aria-label="Режим">
          <button
            type="button"
            role="tab"
            aria-selected={mode === "side"}
            onClick={() => setMode("side")}
          >
            Рядом
          </button>
          <button
            type="button"
            role="tab"
            aria-selected={mode === "overlay"}
            onClick={() => setMode("overlay")}
          >
            Наложение
          </button>
        </div>
      </div>

      <div className="es-compare-lines">
        <label className="es-field-block">
          <span className="es-group-label">Строка 1</span>
          <input
            className="ds-field ds-focus"
            value={line1}
            onChange={(e) => setLine1(e.target.value)}
          />
        </label>
        <label className="es-field-block">
          <span className="es-group-label">Строка 2</span>
          <input
            className="ds-field ds-focus"
            value={line2}
            onChange={(e) => setLine2(e.target.value)}
          />
        </label>
      </div>

      {mode === "side" ? (
        <div className="es-compare-grid">
          {([0, 1] as const).map((idx) => (
            <article key={idx} className="es-compare-pane">
              <div className="es-compare-pane-head">
                <p className="es-group-label">{nameOf(compareIds[idx])}</p>
                {compareIds[idx] && !compareIds[idx]!.startsWith("draft:") && (
                  <button
                    type="button"
                    className="ds-quiet ds-focus"
                    onClick={() => {
                      openSide(idx);
                      setActiveFamilyId(compareIds[idx]);
                    }}
                  >
                    Открыть
                  </button>
                )}
              </div>
              {!compareIds[idx] ? (
                <p className="es-hint">Выберите шрифт или черновик.</p>
              ) : (
                <>
                  <p style={{ ...styleForCompare(params, idx === 0 ? "a" : "b"), margin: 0 }}>
                    {line1}
                  </p>
                  <p
                    style={{
                      ...styleForCompare(params, idx === 0 ? "a" : "b"),
                      margin: "16px 0 0",
                      opacity: 0.85,
                      fontSize: "0.72em",
                    }}
                  >
                    {line2}
                  </p>
                </>
              )}
            </article>
          ))}
        </div>
      ) : (
        <div className="es-compare-overlay es-dotted">
          <div className="layer-a" style={styleForCompare(params, "a")}>
            <div>{line1}</div>
            <div style={{ marginTop: 12, fontSize: "0.7em" }}>{line2}</div>
          </div>
          <div className="layer-b" style={styleForCompare(params, "b")}>
            <div>{line1}</div>
            <div style={{ marginTop: 12, fontSize: "0.7em" }}>{line2}</div>
          </div>
          <p className="es-overlay-caption">
            {nameOf(compareIds[0])} · {nameOf(compareIds[1])}
          </p>
        </div>
      )}
    </div>
  );
}
