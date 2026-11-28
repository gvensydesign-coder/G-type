import { useEffect, useMemo, useRef, useState } from "react";
import {
  Download,
  Minus,
  Plus,
  Redo2,
  RotateCcw,
  Save,
  Undo2,
} from "lucide-react";
import { GLYPH_SET } from "../../data/fonts";
import { DEFAULT_PARAMS, type EditorParams } from "../../lib/storage";
import { useActiveFamily, useAppState } from "../../state/AppState";
import {
  MockTag,
  RealTag,
  SliderRow,
  SwitchRow,
} from "../../components/ui";
import { glyphPreviewStyle, previewStyle } from "./mockPreview";
import {
  createHistory,
  loadPresets,
  savePresets,
  type Preset,
} from "./suiteLocal";

const GLYPHS = Array.from(GLYPH_SET);
type InspectorTab = "params" | "ot" | "distort" | "presets" | "export";

export function EditorPage() {
  const { params, setParams, saveDraft } = useAppState();
  const family = useActiveFamily();
  const [tab, setTab] = useState<InspectorTab>("params");
  const [styleName, setStyleName] = useState(family.styles[0] ?? "Regular");
  const [presets, setPresets] = useState<Preset[]>(() => loadPresets());
  const [presetName, setPresetName] = useState("");
  const [histTick, setHistTick] = useState(0);
  const history = useRef(createHistory(params));
  const skipPush = useRef(false);

  useEffect(() => {
    setStyleName(family.styles[0] ?? "Regular");
  }, [family.id, family.styles]);

  useEffect(() => {
    if (skipPush.current) {
      skipPush.current = false;
      history.current.replace(params);
      return;
    }
    history.current.push(params);
    setHistTick((n) => n + 1);
  }, [params]);

  const axes = useMemo(() => new Set(family.axes ?? []), [family.axes]);

  const patch = (partial: Partial<EditorParams>) => setParams(partial);

  const undo = () => {
    const prev = history.current.undo();
    skipPush.current = true;
    setParams({ ...prev });
    setHistTick((n) => n + 1);
  };

  const redo = () => {
    const next = history.current.redo();
    skipPush.current = true;
    setParams({ ...next });
    setHistTick((n) => n + 1);
  };

  const addPreset = () => {
    if (presets.length >= 24) return;
    const name = presetName.trim() || `Пресет ${presets.length + 1}`;
    const next: Preset[] = [
      {
        id: `p-${Date.now()}`,
        name,
        params: { ...params },
        createdAt: new Date().toISOString(),
      },
      ...presets,
    ].slice(0, 24);
    setPresets(next);
    savePresets(next);
    setPresetName("");
  };

  const applyPreset = (p: Preset) => {
    setParams({ ...p.params });
  };

  const removePreset = (id: string) => {
    const next = presets.filter((p) => p.id !== id);
    setPresets(next);
    savePresets(next);
  };

  void histTick;

  return (
    <div className="es-layout es-layout-editor">
      <header className="es-toolbar es-toolbar-slim">
        <div className="es-toolbar-identity">
          <p className="es-kicker">
            Редактор · <strong>{family.name}</strong>
            <span className="es-toolbar-style"> · {styleName}</span>
          </p>
        </div>
        <div className="es-toolbar-meta">
          <MockTag>Макет</MockTag>
          <button
            type="button"
            className="ds-quiet ds-focus"
            onClick={() => saveDraft(`${family.name} — правка`)}
          >
            <Save size={16} strokeWidth={1.65} />
            Черновик
          </button>
        </div>
      </header>

      <div className="es-canvas-col">
        <section className="es-panel" aria-label="Знак">
          <div className="es-panel-body es-dotted es-panel-body-stage">
            <div className="es-glyph-stage">
              {params.metrics && (
                <div className="es-metrics" aria-hidden>
                  <span className="es-metrics-cap">cap</span>
                  <span className="es-metrics-x">x</span>
                  <span className="es-metrics-base">baseline</span>
                </div>
              )}
              <span className="es-glyph-char" style={glyphPreviewStyle(params)}>
                {params.selectedGlyph}
              </span>
              <div
                className="es-float-dock es-float-dock-aux"
                role="toolbar"
                aria-label="История и масштаб"
              >
                <button
                  type="button"
                  className="es-float-tool"
                  aria-label="Отменить"
                  disabled={!history.current.canUndo()}
                  onClick={undo}
                >
                  <Undo2 size={16} strokeWidth={1.75} />
                  <span className="es-float-tip">Отменить</span>
                </button>
                <button
                  type="button"
                  className="es-float-tool"
                  aria-label="Повторить"
                  disabled={!history.current.canRedo()}
                  onClick={redo}
                >
                  <Redo2 size={16} strokeWidth={1.75} />
                  <span className="es-float-tip">Повторить</span>
                </button>
                <span className="es-float-dock-sep" aria-hidden />
                <button
                  type="button"
                  className="es-float-tool"
                  aria-label="Уменьшить"
                  onClick={() =>
                    patch({ zoom: Math.max(50, params.zoom - 10) })
                  }
                >
                  <Minus size={16} strokeWidth={1.75} />
                  <span className="es-float-tip">Масштаб −</span>
                </button>
                <span className="es-float-zoom" aria-live="polite">
                  {params.zoom}%
                </span>
                <button
                  type="button"
                  className="es-float-tool"
                  aria-label="Увеличить"
                  onClick={() =>
                    patch({ zoom: Math.min(200, params.zoom + 10) })
                  }
                >
                  <Plus size={16} strokeWidth={1.75} />
                  <span className="es-float-tip">Масштаб +</span>
                </button>
              </div>
              <div
                className="es-float-dock es-float-dock-primary"
                role="toolbar"
                aria-label="Правка знака"
              >
                {["Узлы", "Каркас", "Ручки"].map((label, i) => (
                  <button
                    key={label}
                    type="button"
                    className={`es-float-tool es-float-tool-labeled${i === 0 ? " is-on" : ""}`}
                    aria-label={label}
                    aria-pressed={i === 0}
                    disabled
                  >
                    <span className="es-float-glyph" aria-hidden>
                      {label.slice(0, 1)}
                    </span>
                    <span className="es-float-label">{label}</span>
                    <span className="es-float-tip">{label} · макет</span>
                  </button>
                ))}
                <span className="es-float-dock-sep" aria-hidden />
                <button
                  type="button"
                  className="es-float-tool es-float-tool-labeled"
                  aria-label="Схожие знаки"
                  disabled
                >
                  <span className="es-float-glyph" aria-hidden>≈</span>
                  <span className="es-float-label">Схожие</span>
                  <span className="es-float-tip">Схожие · макет</span>
                </button>
              </div>
            </div>
          </div>
        </section>

        <section className="es-panel" aria-label="Образец и сетка">
          <div className="es-panel-head">
            <h3 className="es-panel-title">Образец и сетка знаков</h3>
            <SwitchRow
              label="Сетка"
              checked={params.grid}
              onChange={(grid) => patch({ grid })}
            />
          </div>
          <div className="es-panel-body es-stack">
            <textarea
              className="es-sample-field ds-focus"
              value={params.sampleText}
              onChange={(e) => patch({ sampleText: e.target.value })}
              aria-label="Образец текста"
              style={previewStyle({ ...params, opticalSize: 16, zoom: 100 })}
            />
            {params.grid && (
              <div
                className="es-glyph-grid"
                role="listbox"
                aria-label="Список знаков"
              >
                {GLYPHS.map((g) => (
                  <button
                    key={g}
                    type="button"
                    role="option"
                    aria-selected={params.selectedGlyph === g}
                    className={`es-glyph-cell ds-focus${
                      params.selectedGlyph === g ? " is-selected" : ""
                    }`}
                    onClick={() => patch({ selectedGlyph: g })}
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
        <div className="es-panel-head es-inspector-tabs-wrap">
          <div className="ds-segment es-inspector-tabs" role="tablist">
            {(
              [
                ["params", "Параметры"],
                ["ot", "OpenType"],
                ["distort", "Искажение"],
                ["presets", "Пресеты"],
                ["export", "Экспорт"],
              ] as const
            ).map(([id, label]) => (
              <button
                key={id}
                type="button"
                role="tab"
                aria-selected={tab === id}
                onClick={() => setTab(id)}
              >
                {label}
              </button>
            ))}
          </div>
        </div>

        <div className="es-inspector-scroll">
          {tab === "params" && (
            <>
              <div>
                <p className="es-group-label">Начертание</p>
                <div className="ds-segment" role="group" aria-label="Начертание">
                  {family.styles.map((s) => (
                    <button
                      key={s}
                      type="button"
                      aria-selected={styleName === s}
                      onClick={() => {
                        setStyleName(s);
                        if (/bold|black|semibold/i.test(s)) patch({ weight: 700 });
                        else if (/medium/i.test(s)) patch({ weight: 500 });
                        else if (/light|thin/i.test(s)) patch({ weight: 300 });
                        else patch({ weight: 400 });
                        if (/italic|oblique|наклон/i.test(s)) patch({ slant: 10 });
                      }}
                    >
                      {s}
                    </button>
                  ))}
                </div>
              </div>
              <div>
                <p className="es-group-label">Оси формы</p>
                <SliderRow
                  label="Насыщенность"
                  value={params.weight}
                  min={100}
                  max={900}
                  step={10}
                  onChange={(weight) => patch({ weight })}
                />
                {!axes.size || axes.has("wdth") ? (
                  <SliderRow
                    label="Ширина"
                    value={params.width}
                    min={75}
                    max={125}
                    onChange={(width) => patch({ width })}
                    suffix="%"
                  />
                ) : (
                  <p className="es-hint">Ширина недоступна для этой гарнитуры.</p>
                )}
                <SliderRow
                  label="Наклон"
                  value={params.slant}
                  min={-14}
                  max={14}
                  onChange={(slant) => patch({ slant })}
                  suffix="°"
                />
                {!axes.size || axes.has("opsz") ? (
                  <SliderRow
                    label="Оптический размер"
                    value={params.opticalSize}
                    min={8}
                    max={72}
                    onChange={(opticalSize) => patch({ opticalSize })}
                    suffix="pt"
                  />
                ) : null}
              </div>
              <div>
                <p className="es-group-label">Интервалы и вид</p>
                <SliderRow
                  label="Трекинг"
                  value={params.tracking}
                  min={-80}
                  max={120}
                  onChange={(tracking) => patch({ tracking })}
                />
                <SliderRow
                  label="Контраст"
                  value={params.contrast}
                  min={0}
                  max={100}
                  onChange={(contrast) => patch({ contrast })}
                />
                <SwitchRow
                  label="Метрики / направляющие"
                  checked={params.metrics}
                  onChange={(metrics) => patch({ metrics })}
                />
              </div>
            </>
          )}

          {tab === "ot" && (
            <div>
              <p className="es-group-label">Стилистические наборы</p>
              <p className="es-hint">
                ss01–ss03 влияют на макет-превью как переключатели; в файл не
                записываются.
              </p>
              <SwitchRow
                label="ss01 — альтернатива"
                checked={params.ss01}
                onChange={(ss01) => patch({ ss01 })}
              />
              <SwitchRow
                label="ss02 — контекст"
                checked={params.ss02}
                onChange={(ss02) => patch({ ss02 })}
              />
              <SwitchRow
                label="ss03 — набор"
                checked={params.ss03}
                onChange={(ss03) => patch({ ss03 })}
              />
              <div className="es-alt-row">
                {["A", "A·alt", "A·ss02"].map((label, i) => (
                  <button
                    key={label}
                    type="button"
                    className={`es-alt-card ds-focus${
                      (i === 0 && !params.ss01) ||
                      (i === 1 && params.ss01) ||
                      (i === 2 && params.ss02)
                        ? " is-on"
                        : ""
                    }`}
                    onClick={() => {
                      if (i === 0) patch({ ss01: false, ss02: false });
                      if (i === 1) patch({ ss01: true });
                      if (i === 2) patch({ ss02: true });
                    }}
                  >
                    <span style={glyphPreviewStyle(params, false)}>
                      {params.selectedGlyph}
                    </span>
                    <small>{label}</small>
                  </button>
                ))}
              </div>
              <MockTag>Подстановки OpenType</MockTag>
            </div>
          )}

          {tab === "distort" && (
            <div>
              <p className="es-group-label">Искажение</p>
              <p className="es-hint">
                В продукте эффект входит в экспорт. Здесь — только экранный
                фильтр.
              </p>
              <SliderRow
                label="Сила"
                value={params.distortion}
                min={0}
                max={100}
                onChange={(distortion) => patch({ distortion })}
              />
              <div className="ds-segment" role="group" aria-label="Область">
                <button type="button" aria-selected>
                  Весь шрифт
                </button>
                <button type="button" aria-selected={false} disabled>
                  Только знак
                </button>
              </div>
              <MockTag>Контурный эффект</MockTag>
            </div>
          )}

          {tab === "presets" && (
            <div>
              <p className="es-group-label">Локальные пресеты · до 24</p>
              <div className="es-preset-form">
                <input
                  className="ds-field ds-focus"
                  placeholder="Имя пресета"
                  value={presetName}
                  onChange={(e) => setPresetName(e.target.value)}
                  maxLength={40}
                />
                <button
                  type="button"
                  className="ds-secondary ds-focus"
                  onClick={addPreset}
                  disabled={presets.length >= 24}
                >
                  Сохранить
                </button>
              </div>
              {presets.length === 0 ? (
                <p className="es-hint">Пока пусто — сохраните текущие параметры.</p>
              ) : (
                <ul className="es-preset-list">
                  {presets.map((p) => (
                    <li key={p.id}>
                      <button
                        type="button"
                        className="es-preset-item ds-focus"
                        onClick={() => applyPreset(p)}
                      >
                        <strong>{p.name}</strong>
                        <span>
                          w{p.params.weight} · {p.params.width}%
                        </span>
                      </button>
                      <button
                        type="button"
                        className="ds-quiet ds-focus"
                        aria-label={`Удалить ${p.name}`}
                        onClick={() => removePreset(p.id)}
                      >
                        ×
                      </button>
                    </li>
                  ))}
                </ul>
              )}
              <RealTag>localStorage</RealTag>
            </div>
          )}

          {tab === "export" && (
            <div>
              <p className="es-group-label">Скачать файл</p>
              <p className="es-hint">
                Форматы TTF / OTF / WOFF2 / ZIP — в v96. Здесь кнопки-аффордансы
                без сборки бинарника.
              </p>
              <div className="es-export-grid">
                {["TTF", "OTF", "WOFF2", "WOFF", "ZIP семейства", "PNG-образец"].map(
                  (fmt) => (
                    <button
                      key={fmt}
                      type="button"
                      className="es-export-card ds-focus"
                      disabled
                      title="Макет: экспорт не подключён"
                    >
                      <Download size={16} strokeWidth={1.65} />
                      {fmt}
                      <MockTag>Макет</MockTag>
                    </button>
                  ),
                )}
              </div>
              <button
                type="button"
                className="ds-primary ds-focus"
                style={{ width: "100%", marginTop: 12 }}
                onClick={() => saveDraft(`${family.name} — перед экспортом`)}
              >
                Сохранить черновик перед экспортом
              </button>
            </div>
          )}
        </div>

        <div className="es-inspector-footer">
          <button
            type="button"
            className="ds-quiet ds-focus"
            onClick={() => setParams({ ...DEFAULT_PARAMS })}
          >
            <RotateCcw size={16} strokeWidth={1.65} />
            По умолчанию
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
