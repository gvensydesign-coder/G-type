import { useMemo, useState } from "react";
import { Link } from "react-router-dom";
import { PenTool, RotateCcw } from "lucide-react";
import { KERNING_PAIRS } from "../../data/fonts";
import { useActiveFamily, useAppState } from "../../state/AppState";
import { MockTag, PageHeader, RealTag, SliderRow } from "../../components/ui";
import { previewStyle } from "./mockPreview";
import { loadKernPairs, saveKernPairs, type KernPair } from "./suiteLocal";

const SEED: KernPair[] = [
  ...KERNING_PAIRS.map((p) => ({
    pair: p.pair,
    value: p.value,
    auto: p.value,
    flagged: ["АV", "То", "РА", "ТА"].includes(p.pair),
  })),
  { pair: "ТА", value: -32, auto: -18, flagged: true },
  { pair: "УА", value: -26, auto: -26, flagged: false },
  { pair: "To", value: -24, auto: -24, flagged: false },
];

export function KerningPage() {
  const { params, setParams } = useAppState();
  const family = useActiveFamily();
  const [pairs, setPairs] = useState<KernPair[]>(() => loadKernPairs(SEED));
  const [selected, setSelected] = useState(pairs[0]?.pair ?? "АV");
  const [filter, setFilter] = useState<"all" | "flagged" | "manual">("all");

  const visible = useMemo(() => {
    if (filter === "flagged") return pairs.filter((p) => p.flagged);
    if (filter === "manual") return pairs.filter((p) => p.value !== p.auto);
    return pairs;
  }, [pairs, filter]);

  const current = useMemo(
    () => pairs.find((p) => p.pair === selected) ?? pairs[0],
    [pairs, selected],
  );

  const persist = (next: KernPair[]) => {
    setPairs(next);
    saveKernPairs(next);
  };

  const updateValue = (value: number) => {
    persist(
      pairs.map((p) => (p.pair === selected ? { ...p, value } : p)),
    );
  };

  const restoreAuto = () => {
    persist(
      pairs.map((p) =>
        p.pair === selected ? { ...p, value: p.auto } : p,
      ),
    );
  };

  const restoreAllAuto = () => {
    persist(pairs.map((p) => ({ ...p, value: p.auto })));
  };

  return (
    <div className="es-layout">
      <PageHeader
        title="Кернинг"
        description={`Пара крупно и в тексте · «${family.name}». Правки в localStorage сессии; запись в файл — макет.`}
        actions={
          <>
            <RealTag>Правка пар</RealTag>
            <MockTag>Экспорт кернинга</MockTag>
            <Link to="/editor" className="ds-outline ds-focus">
              <PenTool size={16} strokeWidth={1.65} />
              Редактор
            </Link>
          </>
        }
      />

      <div className="es-kern-grid">
        <section className="es-panel">
          <div className="es-panel-head">
            <h2 className="es-panel-title">Основные пары</h2>
            <div className="ds-segment" role="tablist" aria-label="Фильтр пар">
              {(
                [
                  ["all", "Все"],
                  ["flagged", "С замечанием"],
                  ["manual", "Вручную"],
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
          <div className="es-panel-body" style={{ padding: 8 }}>
            {visible.length === 0 ? (
              <p className="es-hint" style={{ padding: 12 }}>
                Нет пар в этом фильтре.
              </p>
            ) : (
              <div
                className="es-pair-list"
                role="listbox"
                aria-label="Пары кернинга"
              >
                {visible.map((p) => (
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
                    <strong className="es-pair-label">{p.pair}</strong>
                    <span className="es-pair-meta">
                      {p.flagged ? "замечание · " : ""}
                      {p.value !== p.auto ? "вручную" : "авто"}
                    </span>
                    <span className="es-pair-val">{p.value}</span>
                  </button>
                ))}
              </div>
            )}
            <button
              type="button"
              className="ds-quiet ds-focus"
              style={{ margin: 8 }}
              onClick={restoreAllAuto}
            >
              Вернуть все к авто
            </button>
          </div>
        </section>

        <section className="es-panel">
          <div className="es-panel-head">
            <h2 className="es-panel-title">Пара «{current?.pair}»</h2>
            <button
              type="button"
              className="ds-outline ds-focus"
              onClick={restoreAuto}
              disabled={!current || current.value === current.auto}
            >
              <RotateCcw size={14} strokeWidth={1.65} />
              Авто · {current?.auto}
            </button>
          </div>
          <div className="es-panel-body es-stack">
            <div className="es-glyph-stage es-dotted es-pair-stage">
              <span
                className="es-pair-preview"
                style={{
                  ...previewStyle({ ...params, opticalSize: 40, zoom: 100 }),
                  letterSpacing: `${(current?.value ?? 0) / 1000}em`,
                }}
              >
                {current?.pair}
              </span>
            </div>

            <SliderRow
              label="Поправка кернинга"
              value={current?.value ?? 0}
              min={-120}
              max={60}
              onChange={updateValue}
            />

            <div>
              <p className="es-group-label">Пара в тексте</p>
              <textarea
                className="es-sample-field"
                value={params.sampleText}
                onChange={(e) => setParams({ sampleText: e.target.value })}
                aria-label="Текст с кернингом"
                style={{
                  ...previewStyle({ ...params, opticalSize: 20, zoom: 100 }),
                  letterSpacing: `${(current?.value ?? 0) / 2000}em`,
                }}
              />
            </div>

            <p className="es-hint">
              Автоматическое значение: {current?.auto}. Ручная правка
              сохраняется локально и не пишется в TTF в этом макете.
            </p>
          </div>
        </section>
      </div>
    </div>
  );
}
