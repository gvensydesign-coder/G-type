import { useState } from "react";
import { SAMPLE_TEXTS } from "../../data/fonts";
import { useActiveFamily, useAppState } from "../../state/AppState";
import { MockTag, PageHeader, RealTag, SliderRow } from "../../components/ui";
import { previewStyle } from "./mockPreview";

const SIZES = [12, 16, 24, 36, 48, 72];

export function TesterPage() {
  const { params, setParams } = useAppState();
  const family = useActiveFamily();
  const [text, setText] = useState(SAMPLE_TEXTS[0]);
  const [customSize, setCustomSize] = useState(20);
  const [showCustom, setShowCustom] = useState(true);

  return (
    <div className="es-layout">
      <PageHeader
        title="Тестер"
        description={`Как «${family.name}» читается на разных размерах и текстах.`}
        actions={
          <>
            <RealTag>Превью</RealTag>
            <MockTag>Подключение TTF</MockTag>
          </>
        }
      />

      <div className="es-toolbar" style={{ marginBottom: 16 }}>
        <label style={{ flex: 1, minWidth: 200 }}>
          <span className="es-group-label" style={{ display: "block" }}>
            Текст
          </span>
          <select
            className="es-select ds-focus"
            style={{ width: "100%" }}
            value={SAMPLE_TEXTS.includes(text) ? text : "__custom__"}
            onChange={(e) => {
              if (e.target.value !== "__custom__") setText(e.target.value);
            }}
          >
            {SAMPLE_TEXTS.map((t) => (
              <option key={t} value={t}>
                {t.slice(0, 48)}
                {t.length > 48 ? "…" : ""}
              </option>
            ))}
            <option value="__custom__">Свой текст…</option>
          </select>
        </label>
        <div style={{ flex: 1, minWidth: 220 }}>
          <SliderRow
            label="Трекинг образца"
            value={params.tracking}
            min={-60}
            max={100}
            onChange={(tracking) => setParams({ tracking })}
          />
        </div>
        <label className="switch-row ds-focus" style={{ width: "auto", gap: 12 }}>
          <span>Свой размер</span>
          <input
            type="checkbox"
            checked={showCustom}
            onChange={(e) => setShowCustom(e.target.checked)}
            style={{ width: 18, height: 18 }}
          />
        </label>
      </div>

      <textarea
        className="es-sample-field"
        value={text}
        onChange={(e) => setText(e.target.value)}
        aria-label="Текст тестера"
        style={{ marginBottom: 16, minHeight: 72 }}
      />

      <div className="es-tester-sizes">
        {SIZES.map((size) => (
          <article key={size} className="es-tester-row">
            <div className="es-tester-row-meta">
              <span>{size}px</span>
              <span>{family.name}</span>
            </div>
            <p
              style={{
                ...previewStyle({
                  ...params,
                  opticalSize: size / 2.2,
                  zoom: 100,
                }),
                fontSize: size,
                margin: 0,
                transform: `skewX(${params.slant / -10}deg)`,
              }}
            >
              {text}
            </p>
          </article>
        ))}

        {showCustom && (
          <article className="es-tester-row">
            <div className="es-tester-row-meta">
              <span>Свой · {customSize}px</span>
              <span>{family.name}</span>
            </div>
            <SliderRow
              label="Размер"
              value={customSize}
              min={10}
              max={96}
              onChange={setCustomSize}
              suffix="px"
            />
            <p
              style={{
                ...previewStyle({
                  ...params,
                  opticalSize: customSize / 2.2,
                  zoom: 100,
                }),
                fontSize: customSize,
                margin: "12px 0 0",
              }}
            >
              {text}
            </p>
          </article>
        )}
      </div>
    </div>
  );
}
