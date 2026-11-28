import { useMemo, useState } from "react";
import { RotateCcw } from "lucide-react";
import { KERNING_PAIRS } from "../../data/fonts";
import { useActiveFamily, useAppState } from "../../state/AppState";
import {
  MockTag,
  PageHeader,
  RealTag,
  SliderRow,
} from "../../components/ui";
import { previewStyle } from "./mockPreview";

type PairState = { pair: string; value: number; auto: number };

export function KerningPage() {
  const { params, setParams } = useAppState();
  const family = useActiveFamily();
  const [pairs, setPairs] = useState<PairState[]>(() =>
    KERNING_PAIRS.map((p) => ({ pair: p.pair, value: p.value, auto: p.value })),
  );
  const [selected, setSelected] = useState(pairs[0]?.pair ?? "АV");

  const current = useMemo(
    () => pairs.find((p) => p.pair === selected) ?? pairs[0],
    [pairs, selected],
  );

  const updateValue = (value: number) => {
    setPairs((prev) =>
      prev.map((p) => (p.pair === selected ? { ...p, value } : p)),
    );
  };

  const restoreAuto = () => {
    setPairs((prev) =>
      prev.map((p) => (p.pair === selected ? { ...p, value: p.auto } : p)),
    );
  };

  return (
    <div className="es-layout">
      <PageHeader
        title="Кернинг"
        description={`Пары и текст для «${family.name}». Значения локальные в сессии; экспорт пар — макет.`}
        actions={
          <>
            <RealTag>Правка пар</RealTag>
            <MockTag>Экспорт кернинга</MockTag>
          </>
        }
      />

      <div
        style={{
          display: "grid",
          gridTemplateColumns: "minmax(240px, 280px) minmax(0, 1fr)",
          gap: 16,
        }}
        className="es-kern-grid"
      >
        <section className="es-panel">
          <div className="es-panel-head">
            <h2 className="es-panel-title">Пары</h2>
          </div>
          <div className="es-panel-body" style={{ padding: 8 }}>
            <div className="es-pair-list" role="listbox" aria-label="Пары кернинга">
              {pairs.map((p) => (
                <button
                  key={p.pair}
                  type="button"
                  role="option"
                  aria-selected={p.pair === selected}
                  className={`es-pair-row ds-focus${
                    p.pair === selected ? " is-selected" : ""
                  }`}
                  onClick={() => setSelected(p.pair)}
                >
                  <strong style={{ fontSize: 18 }}>{p.pair}</strong>
                  <span style={{ color: "var(--muted)", font: "var(--type-meta)" }}>
                    {p.value !== p.auto ? "вручную" : "авто"}
                  </span>
                  <span
                    style={{
                      fontVariantNumeric: "tabular-nums",
                      textAlign: "right",
                    }}
                  >
                    {p.value}
                  </span>
                </button>
              ))}
            </div>
          </div>
        </section>

        <section className="es-panel">
          <div className="es-panel-head">
            <h2 className="es-panel-title">Пара «{current.pair}»</h2>
            <button
              type="button"
              className="ds-outline ds-focus"
              onClick={restoreAuto}
              disabled={current.value === current.auto}
            >
              <RotateCcw size={14} strokeWidth={1.65} />
              Авто
            </button>
          </div>
          <div className="es-panel-body" style={{ display: "grid", gap: 20 }}>
            <div
              className="es-glyph-stage es-dotted"
              style={{ minHeight: 160, borderRadius: 10 }}
            >
              <span
                className="es-pair-preview"
                style={{
                  ...previewStyle({ ...params, opticalSize: 36, zoom: 100 }),
                  letterSpacing: `${current.value / 1000}em`,
                }}
              >
                {current.pair}
              </span>
            </div>

            <SliderRow
              label="Кернинг"
              value={current.value}
              min={-120}
              max={60}
              onChange={updateValue}
            />

            <div>
              <label
                htmlFor="kern-sample"
                style={{
                  display: "block",
                  marginBottom: 8,
                  color: "var(--secondary)",
                }}
              >
                Текст
              </label>
              <textarea
                id="kern-sample"
                className="es-sample-field"
                value={params.sampleText}
                onChange={(e) => setParams({ sampleText: e.target.value })}
                style={{
                  ...previewStyle({ ...params, opticalSize: 20, zoom: 100 }),
                  letterSpacing: `${current.value / 2000}em`,
                }}
              />
            </div>
          </div>
        </section>
      </div>

      <style>{`
        @media (max-width: 800px) {
          .es-kern-grid { grid-template-columns: 1fr !important; }
        }
      `}</style>
    </div>
  );
}
