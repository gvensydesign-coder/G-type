import { useState } from "react";
import { SAMPLE_TEXTS } from "../../data/fonts";
import { useActiveFamily, useAppState } from "../../state/AppState";
import { MockTag, PageHeader, RealTag, SliderRow } from "../../components/ui";
import { previewStyle } from "./mockPreview";

const SIZES = [12, 14, 16, 20, 24, 32, 48, 72];

export function TesterPage() {
  const { params, setParams } = useAppState();
  const family = useActiveFamily();
  const [text, setText] = useState(params.sampleText || SAMPLE_TEXTS[0]);
  const [customSize, setCustomSize] = useState(22);
  const [lineHeight, setLineHeight] = useState(1.35);
  const [align, setAlign] = useState<"left" | "center" | "justify">("left");
  const [showCustom, setShowCustom] = useState(true);

  const syncSample = (value: string) => {
    setText(value);
    setParams({ sampleText: value });
  };

  return (
    <div className="es-layout">
      <PageHeader
        title="Тестер"
        description={`Практические тексты и размеры для «${family.name}». Редактируйте образец прямо здесь.`}
        actions={
          <>
            <RealTag>Превью</RealTag>
            <MockTag>Подключение TTF</MockTag>
          </>
        }
      />

      <div className="es-toolbar es-tester-toolbar">
        <label className="es-field-block" style={{ flex: 1.2, minWidth: 200 }}>
          <span className="es-group-label">Готовый текст</span>
          <select
            className="es-select ds-focus"
            style={{ width: "100%" }}
            value={SAMPLE_TEXTS.includes(text) ? text : "__custom__"}
            onChange={(e) => {
              if (e.target.value !== "__custom__") syncSample(e.target.value);
            }}
          >
            {SAMPLE_TEXTS.map((t) => (
              <option key={t} value={t}>
                {t.slice(0, 52)}
                {t.length > 52 ? "…" : ""}
              </option>
            ))}
            <option value="__custom__">Свой текст…</option>
          </select>
        </label>

        <div style={{ flex: 1, minWidth: 180 }}>
          <SliderRow
            label="Трекинг"
            value={params.tracking}
            min={-60}
            max={100}
            onChange={(tracking) => setParams({ tracking })}
          />
        </div>

        <div style={{ flex: 1, minWidth: 180 }}>
          <SliderRow
            label="Интерлиньяж"
            value={Math.round(lineHeight * 100)}
            min={100}
            max={200}
            step={5}
            onChange={(v) => setLineHeight(v / 100)}
            suffix="%"
          />
        </div>

        <div className="ds-segment" role="group" aria-label="Выравнивание">
          {(
            [
              ["left", "Слева"],
              ["center", "Центр"],
              ["justify", "Ширина"],
            ] as const
          ).map(([id, label]) => (
            <button
              key={id}
              type="button"
              aria-selected={align === id}
              onClick={() => setAlign(id)}
            >
              {label}
            </button>
          ))}
        </div>
      </div>

      <label className="es-field-block" style={{ marginBottom: 16 }}>
        <span className="es-group-label">Редактируемый образец</span>
        <textarea
          className="es-sample-field"
          value={text}
          onChange={(e) => syncSample(e.target.value)}
          aria-label="Текст тестера"
          style={{ minHeight: 88 }}
        />
      </label>

      <div className="es-tester-sizes">
        {SIZES.map((size) => (
          <article key={size} className="es-tester-row">
            <div className="es-tester-row-meta">
              <span>{size} px</span>
              <span>
                {family.name} · w{params.weight}
              </span>
            </div>
            <p
              style={{
                ...previewStyle({
                  ...params,
                  opticalSize: size / 2.2,
                  zoom: 100,
                }),
                fontSize: size,
                lineHeight,
                textAlign: align,
                margin: 0,
              }}
            >
              {text}
            </p>
          </article>
        ))}

        <article className="es-tester-row">
          <div className="es-tester-row-meta">
            <label className="es-inline-check">
              <input
                type="checkbox"
                checked={showCustom}
                onChange={(e) => setShowCustom(e.target.checked)}
              />
              Свой размер
            </label>
            <span>{customSize} px</span>
          </div>
          {showCustom && (
            <>
              <SliderRow
                label="Размер"
                value={customSize}
                min={10}
                max={120}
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
                  lineHeight,
                  textAlign: align,
                  margin: "12px 0 0",
                }}
              >
                {text}
              </p>
            </>
          )}
        </article>
      </div>
    </div>
  );
}
