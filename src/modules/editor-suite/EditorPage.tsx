import { Minus, Plus, RotateCcw, Save } from "lucide-react";
import { GLYPH_SET } from "../../data/fonts";
import { DEFAULT_PARAMS } from "../../lib/storage";
import { useActiveFamily, useAppState } from "../../state/AppState";
import {
  MockTag,
  PageHeader,
  RealTag,
  SliderRow,
  SwitchRow,
} from "../../components/ui";
import { glyphPreviewStyle, previewStyle } from "./mockPreview";

const GLYPHS = Array.from(GLYPH_SET);

export function EditorPage() {
  const { params, setParams, saveDraft } = useAppState();
  const family = useActiveFamily();

  return (
    <div className="es-layout es-layout-editor">
      <div className="es-toolbar">
        <div style={{ flex: 1, minWidth: 0 }}>
          <PageHeader
            title={family.name}
            description="Параметры и знаки. Движок превью — CSS-макет, не контурный рендер."
          />
        </div>
        <div className="es-toolbar-meta">
          <RealTag>Состояние</RealTag>
          <MockTag>Движок шрифта</MockTag>
          <div className="ds-segment" role="group" aria-label="Масштаб">
            <button
              type="button"
              aria-label="Уменьшить"
              onClick={() =>
                setParams({ zoom: Math.max(50, params.zoom - 10) })
              }
            >
              <Minus size={14} strokeWidth={1.75} />
            </button>
            <button type="button" aria-selected>
              {params.zoom}%
            </button>
            <button
              type="button"
              aria-label="Увеличить"
              onClick={() =>
                setParams({ zoom: Math.min(200, params.zoom + 10) })
              }
            >
              <Plus size={14} strokeWidth={1.75} />
            </button>
          </div>
          <button
            type="button"
            className="ds-secondary ds-focus"
            onClick={() => saveDraft()}
          >
            <Save size={16} strokeWidth={1.65} />
            Черновик
          </button>
        </div>
      </div>

      <div className="es-canvas-col">
        <section className="es-panel" aria-label="Знак">
          <div className="es-panel-head">
            <h2 className="es-panel-title">Знак «{params.selectedGlyph}»</h2>
            <span className="ds-badge-mock">Макет-превью</span>
          </div>
          <div className="es-panel-body es-dotted">
            <div className="es-glyph-stage">
              {params.metrics && <div className="es-metrics" aria-hidden />}
              <span className="es-glyph-char" style={glyphPreviewStyle(params)}>
                {params.selectedGlyph}
              </span>
            </div>
          </div>
        </section>

        <section className="es-panel" aria-label="Образец и сетка">
          <div className="es-panel-head">
            <h2 className="es-panel-title">Образец и сетка</h2>
          </div>
          <div className="es-panel-body" style={{ display: "grid", gap: 16 }}>
            <textarea
              className="es-sample-field ds-focus"
              value={params.sampleText}
              onChange={(e) => setParams({ sampleText: e.target.value })}
              aria-label="Образец текста"
              style={previewStyle({ ...params, opticalSize: 16, zoom: 100 })}
            />
            {params.grid && (
              <div
                className="es-glyph-grid"
                role="listbox"
                aria-label="Сетка глифов"
              >
                {GLYPHS.slice(0, 72).map((g) => (
                  <button
                    key={g}
                    type="button"
                    role="option"
                    aria-selected={params.selectedGlyph === g}
                    className={`es-glyph-cell ds-focus${
                      params.selectedGlyph === g ? " is-selected" : ""
                    }`}
                    onClick={() => setParams({ selectedGlyph: g })}
                  >
                    {g}
                  </button>
                ))}
              </div>
            )}
          </div>
        </section>
      </div>

      <aside className="es-inspector" aria-label="Инспектор">
        <div className="es-panel-head">
          <h2 className="es-panel-title">Инспектор</h2>
        </div>
        <div className="es-inspector-scroll">
          <div>
            <p className="es-group-label">Оси</p>
            <SliderRow
              label="Насыщенность"
              value={params.weight}
              min={100}
              max={900}
              step={10}
              onChange={(weight) => setParams({ weight })}
            />
            <SliderRow
              label="Ширина"
              value={params.width}
              min={75}
              max={125}
              onChange={(width) => setParams({ width })}
              suffix="%"
            />
            <SliderRow
              label="Наклон"
              value={params.slant}
              min={-14}
              max={14}
              onChange={(slant) => setParams({ slant })}
              suffix="°"
            />
            <SliderRow
              label="Оптический размер"
              value={params.opticalSize}
              min={8}
              max={72}
              onChange={(opticalSize) => setParams({ opticalSize })}
              suffix="pt"
            />
          </div>

          <div>
            <p className="es-group-label">Интервалы и искажение</p>
            <SliderRow
              label="Трекинг"
              value={params.tracking}
              min={-80}
              max={120}
              onChange={(tracking) => setParams({ tracking })}
            />
            <SliderRow
              label="Контраст"
              value={params.contrast}
              min={0}
              max={100}
              onChange={(contrast) => setParams({ contrast })}
            />
            <SliderRow
              label="Искажение"
              value={params.distortion}
              min={0}
              max={100}
              onChange={(distortion) => setParams({ distortion })}
            />
          </div>

          <div>
            <p className="es-group-label">Вид</p>
            <SwitchRow
              label="Сетка глифов"
              checked={params.grid}
              onChange={(grid) => setParams({ grid })}
            />
            <SwitchRow
              label="Метрики"
              checked={params.metrics}
              onChange={(metrics) => setParams({ metrics })}
            />
          </div>

          <div>
            <p className="es-group-label">OpenType (макет)</p>
            <SwitchRow
              label="ss01"
              checked={params.ss01}
              onChange={(ss01) => setParams({ ss01 })}
            />
            <SwitchRow
              label="ss02"
              checked={params.ss02}
              onChange={(ss02) => setParams({ ss02 })}
            />
            <SwitchRow
              label="ss03"
              checked={params.ss03}
              onChange={(ss03) => setParams({ ss03 })}
            />
          </div>
        </div>
        <div className="es-inspector-footer">
          <button
            type="button"
            className="ds-quiet ds-focus"
            onClick={() => setParams({ ...DEFAULT_PARAMS })}
          >
            <RotateCcw size={16} strokeWidth={1.65} />
            Сбросить
          </button>
          <button
            type="button"
            className="ds-primary ds-focus"
            style={{ marginLeft: "auto" }}
            onClick={() => saveDraft(`${family.name} — правка`)}
          >
            Сохранить черновик
          </button>
        </div>
      </aside>
    </div>
  );
}
