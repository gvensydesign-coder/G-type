import { useMemo, useState } from "react";
import { FONT_CATALOG } from "../../data/fonts";
import { useAppState } from "../../state/AppState";
import { MockTag, PageHeader, RealTag } from "../../components/ui";
import { previewStyle } from "./mockPreview";

export function ComparePage() {
  const { compareIds, setCompareIds, params, drafts } = useAppState();
  const [mode, setMode] = useState<"side" | "overlay">("side");
  const [text, setText] = useState(
    params.sampleText || "Сравнение форм: Аа Бб Вв 123",
  );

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

  const leftId = compareIds[0];
  const rightId = compareIds[1];

  return (
    <div className="es-layout">
      <PageHeader
        title="Сравнение шрифтов"
        description="Рядом или наложением — библиотека и черновики."
        actions={
          <>
            <RealTag>Выбор / режим</RealTag>
            <MockTag>Контуры</MockTag>
          </>
        }
      />

      <div className="es-toolbar" style={{ marginBottom: 16 }}>
        <label>
          <span className="es-group-label" style={{ display: "block" }}>
            Слева
          </span>
          <select
            className="es-select ds-focus"
            value={leftId ?? ""}
            onChange={(e) =>
              setCompareIds([e.target.value || null, compareIds[1]])
            }
          >
            {options.map((o) => (
              <option key={o.id} value={o.id}>
                {o.label}
              </option>
            ))}
          </select>
        </label>
        <label>
          <span className="es-group-label" style={{ display: "block" }}>
            Справа
          </span>
          <select
            className="es-select ds-focus"
            value={rightId ?? ""}
            onChange={(e) =>
              setCompareIds([compareIds[0], e.target.value || null])
            }
          >
            {options.map((o) => (
              <option key={o.id} value={o.id}>
                {o.label}
              </option>
            ))}
          </select>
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

      <label style={{ display: "block", marginBottom: 12 }}>
        <span className="es-group-label" style={{ display: "block" }}>
          Текст
        </span>
        <input
          className="ds-field ds-focus"
          value={text}
          onChange={(e) => setText(e.target.value)}
        />
      </label>

      {mode === "side" ? (
        <div className="es-compare-grid">
          <article className="es-compare-pane">
            <p className="es-group-label">{nameOf(leftId)}</p>
            <p
              style={{
                ...previewStyle({ ...params, opticalSize: 28, zoom: 100 }),
                margin: 0,
                fontWeight: 500,
              }}
            >
              {text}
            </p>
          </article>
          <article className="es-compare-pane">
            <p className="es-group-label">{nameOf(rightId)}</p>
            <p
              style={{
                ...previewStyle({
                  ...params,
                  opticalSize: 28,
                  zoom: 100,
                  weight: Math.min(900, params.weight + 100),
                  width: Math.max(75, params.width - 8),
                }),
                margin: 0,
                fontWeight: 600,
              }}
            >
              {text}
            </p>
          </article>
        </div>
      ) : (
        <div className="es-compare-overlay es-dotted">
          <div
            className="layer-a"
            style={previewStyle({ ...params, opticalSize: 36, zoom: 100 })}
          >
            {text}
          </div>
          <div
            className="layer-b"
            style={previewStyle({
              ...params,
              opticalSize: 36,
              zoom: 100,
              slant: params.slant + 4,
              weight: Math.min(900, params.weight + 120),
            })}
          >
            {text}
          </div>
          <p
            className="es-group-label"
            style={{ position: "relative", zIndex: 2, margin: 0 }}
          >
            {nameOf(leftId)} · {nameOf(rightId)}
          </p>
        </div>
      )}
    </div>
  );
}
