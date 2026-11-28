import { useEffect, useMemo, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import {
  Check,
  Download,
  Eraser,
  Eye,
  EyeOff,
  ImagePlus,
  Layers,
  MousePointer2,
  PenLine,
  Pencil,
  Plus,
  Upload,
} from "lucide-react";
import { loadJson, saveJson } from "../../lib/storage";
import { useAppState } from "../../state/AppState";
import { PageHeader, MockTag, RealTag } from "../../components/ui";
import "./lab-profile.css";

type ScenarioId = "four-steps" | "from-glyphs" | "draw" | "paper";

type LabPersist = {
  scenario: ScenarioId | null;
  step: number;
  familyName: string;
  method: "draw" | "upload" | "paper";
  glyphReady: string[];
  files: string[];
  map: Record<string, string>;
  downloaded: boolean;
  layers: { id: string; name: string; visible: boolean }[];
  photoName: string | null;
  reviewed: Record<string, boolean>;
};

const MAP_LETTERS = "АБВГДЕЖЗ".split("");
const DRAW_CELLS = "АБВГДЕЖЗИЙКЛМНОПРСТУФХЦЧ".split("");

const SCENARIOS: {
  id: ScenarioId;
  title: string;
  description: string;
  tone: "articles" | "video" | "product";
  steps: string[];
}[] = [
  {
    id: "four-steps",
    title: "Свой шрифт за четыре шага",
    description: "Способ → знаки → проверка → скачивание. После файла — блок «Что дальше».",
    tone: "articles",
    steps: ["Способ", "Знаки", "Проверка", "Скачивание"],
  },
  {
    id: "from-glyphs",
    title: "Собрать из своих знаков",
    description: "SVG/PNG → сопоставление с буквами → предпросмотр языков → сборка.",
    tone: "video",
    steps: ["Загрузка", "Сопоставление", "Сборка"],
  },
  {
    id: "draw",
    title: "Отрисовать свой шрифт",
    description: "Перо, фигуры, кисть, ячейки (до 8 слоёв), интервалы и автокернинг.",
    tone: "product",
    steps: ["Инструменты", "Ячейки и слои", "Интервалы"],
  },
  {
    id: "paper",
    title: "С листа бумаги",
    description: "Бланк PDF/PNG → снимок → OCR → сомнительные/пустые → шрифт.",
    tone: "articles",
    steps: ["Бланк", "Снимок", "Распознавание", "Проверка"],
  },
];

const METHODS = [
  { id: "draw" as const, label: "Отрисовать", hint: "В браузере · перо и ячейки" },
  { id: "upload" as const, label: "Загрузить знаки", hint: "SVG / PNG · не TTF" },
  { id: "paper" as const, label: "С листа", hint: "Бланк + фото" },
];

const DEFAULT_LAB: LabPersist = {
  scenario: null,
  step: 0,
  familyName: "Мой шрифт",
  method: "draw",
  glyphReady: ["А", "Б", "В", "Г"],
  files: [],
  map: {},
  downloaded: false,
  layers: [
    { id: "L1", name: "Контур", visible: true },
    { id: "L2", name: "Сетка", visible: true },
  ],
  photoName: null,
  reviewed: {},
};

export function LabPage() {
  const [lab, setLab] = useState<LabPersist>(() =>
    loadJson<LabPersist>("lab.session", DEFAULT_LAB),
  );

  useEffect(() => {
    saveJson("lab.session", lab);
  }, [lab]);

  const current = SCENARIOS.find((s) => s.id === lab.scenario) ?? null;

  const patch = (p: Partial<LabPersist>) => setLab((prev) => ({ ...prev, ...p }));

  return (
    <div className="lp-stack">
      <PageHeader
        title="Лаборатория"
        description="Четыре подтверждённых сценария создания собственного шрифта. Шаги и черновики сохраняются в браузере; сборка TTF помечена как макет."
        actions={<MockTag>Экспорт TTF — макет</MockTag>}
      />

      {!current ? (
        <>
          <div className="lp-grid">
            {SCENARIOS.map((s) => (
              <button
                key={s.id}
                type="button"
                className="ds-catalog-card ds-focus lp-scenario"
                data-tone={s.tone}
                onClick={() => patch({ scenario: s.id, step: 0, downloaded: false })}
              >
                <div className="lp-scenario-meta">
                  <span className="ds-badge-real">{s.steps.length} шага</span>
                </div>
                <h3>{s.title}</h3>
                <p>{s.description}</p>
              </button>
            ))}
          </div>
          {lab.scenario === null && lab.glyphReady.length > 0 && (
            <p className="lp-muted" style={{ margin: 0 }}>
              Сессия лаборатории помнит последний прогресс — откройте сценарий снова, чтобы
              продолжить.
            </p>
          )}
        </>
      ) : (
        <ScenarioFlow
          scenario={current}
          lab={lab}
          patch={patch}
          onBack={() => patch({ scenario: null, step: 0 })}
        />
      )}
    </div>
  );
}

function ScenarioFlow({
  scenario,
  lab,
  patch,
  onBack,
}: {
  scenario: (typeof SCENARIOS)[number];
  lab: LabPersist;
  patch: (p: Partial<LabPersist>) => void;
  onBack: () => void;
}) {
  const last = scenario.steps.length - 1;
  const step = lab.step;

  return (
    <div className="ds-panel lp-panel lp-flow">
      <div className="lp-badge-row">
        <button type="button" className="ds-quiet ds-focus" onClick={onBack}>
          ← Все сценарии
        </button>
        <span className="lp-muted">{scenario.title}</span>
        <label className="lp-inline-field">
          <span className="lp-muted">Имя семейства</span>
          <input
            className="ds-field"
            value={lab.familyName}
            onChange={(e) => patch({ familyName: e.target.value })}
            aria-label="Имя семейства"
          />
        </label>
      </div>

      <nav className="lp-steps" aria-label="Шаги сценария">
        {scenario.steps.map((label, i) => (
          <button
            key={label}
            type="button"
            className={`lp-step ds-focus${i === step ? " is-current" : ""}${i < step ? " is-done" : ""}`}
            aria-current={i === step ? "step" : undefined}
            onClick={() => patch({ step: i })}
          >
            <span className="lp-step-num">{i < step ? <Check size={12} /> : i + 1}</span>
            {label}
          </button>
        ))}
      </nav>

      {scenario.id === "four-steps" && <FourStepsBody lab={lab} patch={patch} />}
      {scenario.id === "from-glyphs" && <FromGlyphsBody lab={lab} patch={patch} />}
      {scenario.id === "draw" && <DrawBody lab={lab} patch={patch} />}
      {scenario.id === "paper" && <PaperBody lab={lab} patch={patch} />}

      <div className="lp-footer">
        <button
          type="button"
          className="ds-secondary ds-focus"
          disabled={step === 0}
          onClick={() => patch({ step: Math.max(0, step - 1) })}
        >
          Назад
        </button>
        {step < last ? (
          <button
            type="button"
            className="ds-primary ds-focus"
            onClick={() => patch({ step: Math.min(last, step + 1) })}
          >
            Далее
          </button>
        ) : (
          <FinishActions lab={lab} patch={patch} scenarioId={scenario.id} />
        )}
      </div>
    </div>
  );
}

function FinishActions({
  lab,
  patch,
  scenarioId,
}: {
  lab: LabPersist;
  patch: (p: Partial<LabPersist>) => void;
  scenarioId: ScenarioId;
}) {
  const { saveDraft } = useAppState();
  const navigate = useNavigate();

  return (
    <div className="lp-finish">
      <div className="lp-row">
        <button
          type="button"
          className="ds-secondary ds-focus"
          onClick={() => {
            saveDraft(`${lab.familyName} · ${scenarioId}`);
            navigate("/profile");
          }}
        >
          Сохранить черновик
        </button>
        <button
          type="button"
          className="ds-primary ds-focus"
          disabled
          title="Макет: нет реального движка TTF"
        >
          <Download size={16} aria-hidden />
          Скачать TTF
          <MockTag>Макет</MockTag>
        </button>
        <button
          type="button"
          className="ds-outline ds-focus"
          onClick={() => {
            patch({ downloaded: true });
            saveDraft(`${lab.familyName} · скачан (макет)`);
          }}
        >
          Отметить «скачано» (UI)
        </button>
      </div>
      {lab.downloaded && <WhatsNext familyName={lab.familyName} />}
    </div>
  );
}

function WhatsNext({ familyName }: { familyName: string }) {
  return (
    <section className="lp-whats-next" aria-labelledby="lp-next-title">
      <h3 id="lp-next-title">Что дальше</h3>
      <p className="lp-muted">
        «{familyName}» отмечен как скачанный в сессии. Выберите следующий шаг — данные черновика уже
        в профиле.
      </p>
      <div className="lp-choice-grid">
        <Link className="lp-next-card ds-focus" to="/editor">
          <strong>Открыть в редакторе</strong>
          <span>Параметры, альтернативы ss01–ss03, искажение</span>
        </Link>
        <Link className="lp-next-card ds-focus" to="/check">
          <strong>Проверка</strong>
          <span>Покрытие знаков, языки, замечания</span>
        </Link>
        <Link className="lp-next-card ds-focus" to="/tester">
          <strong>Тестер</strong>
          <span>Практические тексты и размеры</span>
        </Link>
        <Link className="lp-next-card ds-focus" to="/profile">
          <strong>Профиль</strong>
          <span>Закрепить готовую работу (до 4)</span>
        </Link>
      </div>
    </section>
  );
}

function FourStepsBody({
  lab,
  patch,
}: {
  lab: LabPersist;
  patch: (p: Partial<LabPersist>) => void;
}) {
  const step = lab.step;

  if (step === 0) {
    return (
      <>
        <h3>Выберите способ создания</h3>
        <p>Один маршрут на весь мастер. Состояние шага сохраняется при возвращении.</p>
        <div className="lp-choice-grid" role="radiogroup" aria-label="Способ">
          {METHODS.map((m) => (
            <button
              key={m.id}
              type="button"
              role="radio"
              aria-checked={lab.method === m.id}
              className={`lp-choice ds-focus${lab.method === m.id ? " is-selected" : ""}`}
              onClick={() => patch({ method: m.id })}
            >
              <strong>{m.label}</strong>
              <span>{m.hint}</span>
            </button>
          ))}
        </div>
        <p className="lp-hint">
          Готовый TTF нельзя загрузить обратно как редактируемый проект — только SVG/изображения или
          рисование.
        </p>
      </>
    );
  }

  if (step === 1) {
    const toggle = (g: string) => {
      const has = lab.glyphReady.includes(g);
      patch({
        glyphReady: has
          ? lab.glyphReady.filter((x) => x !== g)
          : [...lab.glyphReady, g],
      });
    };
    return (
      <>
        <h3>Подготовка знаков</h3>
        <p>
          Способ: <strong>{METHODS.find((m) => m.id === lab.method)?.label}</strong>. У буквы может
          быть 2–4 формы (ss01–ss03) — в v1 отмечаем готовность базового набора.
        </p>
        <div className="lp-paper-preview">
          {MAP_LETTERS.map((g) => (
            <button
              key={g}
              type="button"
              className={`lp-paper-glyph ds-focus${lab.glyphReady.includes(g) ? " is-ok" : ""}`}
              aria-pressed={lab.glyphReady.includes(g)}
              onClick={() => toggle(g)}
            >
              <span className="lp-glyph">{g}</span>
              <span>{lab.glyphReady.includes(g) ? "готов" : "пусто"}</span>
            </button>
          ))}
        </div>
        <div className="lp-badge-row" style={{ marginTop: 16 }}>
          <RealTag>
            {lab.glyphReady.length}/{MAP_LETTERS.length} знаков
          </RealTag>
          <MockTag>Контуры</MockTag>
        </div>
      </>
    );
  }

  if (step === 2) {
    return (
      <>
        <h3>Проверка набора</h3>
        <p>Краткая проверка перед скачиванием. Полный разбор — в разделе «Проверка».</p>
        <div className="lp-choice-grid">
          <div className="lp-stat-card">
            <strong>Глифы</strong>
            <p>
              {lab.glyphReady.length} / {MAP_LETTERS.length} отмеченных · кириллица базовая
            </p>
          </div>
          <div className="lp-stat-card">
            <strong>Языки</strong>
            <p>
              Подсказка: добавьте недостающие буквы для целевых языков{" "}
              <MockTag>оценка</MockTag>
            </p>
          </div>
          <div className="lp-stat-card">
            <strong>Альтернативы</strong>
            <p>2–4 формы на букву · ss01–ss03 в редакторе</p>
          </div>
        </div>
        <div className="lp-row" style={{ marginTop: 16 }}>
          <Link className="ds-outline ds-focus" to="/check">
            Открыть полную проверку
          </Link>
        </div>
      </>
    );
  }

  return (
    <>
      <h3>Скачивание</h3>
      <p>
        Форматы продукта: TTF, OTF, WOFF, WOFF2, ZIP семейства, вариативный ZIP, PNG-образец. В v1
        кнопка скачивания — макет; отметьте «скачано», чтобы открыть «Что дальше».
      </p>
      <div className="lp-format-row" role="list">
        {["TTF", "OTF", "WOFF2", "ZIP семейства", "PNG"].map((f) => (
          <span key={f} className="lp-chip" role="listitem">
            {f}
          </span>
        ))}
      </div>
    </>
  );
}

function FromGlyphsBody({
  lab,
  patch,
}: {
  lab: LabPersist;
  patch: (p: Partial<LabPersist>) => void;
}) {
  const step = lab.step;
  const mapped = MAP_LETTERS.filter((l) => lab.map[l]).length;

  if (step === 0) {
    return (
      <>
        <h3>Загрузка знаков</h3>
        <p>
          SVG и изображения. Готовый TTF как исходный проект не поддерживается — это ограничение
          продукта.
        </p>
        <div className="lp-upload">
          <Upload size={22} aria-hidden />
          <div>
            Перетащите файлы или выберите с диска
            <div className="lp-muted">SVG, PNG · до 64 файлов</div>
          </div>
          <input
            type="file"
            accept=".svg,.png,image/svg+xml,image/png"
            multiple
            className="ds-focus"
            onChange={(e) => {
              const names = Array.from(e.target.files ?? []).map((f) => f.name);
              const nextMap = { ...lab.map };
              MAP_LETTERS.forEach((letter, i) => {
                if (names[i]) nextMap[letter] = names[i];
              });
              patch({ files: names, map: nextMap });
            }}
          />
          {lab.files.length > 0 && (
            <div className="lp-chips">
              {lab.files.slice(0, 8).map((f) => (
                <span key={f} className="lp-chip">
                  {f}
                </span>
              ))}
              {lab.files.length > 8 && <span className="lp-chip">+{lab.files.length - 8}</span>}
            </div>
          )}
        </div>
        <div className="lp-badge-row">
          <RealTag>Список файлов</RealTag>
          <MockTag>Парсинг SVG</MockTag>
        </div>
      </>
    );
  }

  if (step === 1) {
    return (
      <>
        <h3>Сопоставление с буквами</h3>
        <p>Привяжите файл к символу. Пустые ячейки останутся незаполненными.</p>
        <div className="lp-map-list">
          {MAP_LETTERS.map((letter) => (
            <div key={letter} className="lp-map-row">
              <span className="lp-glyph" aria-hidden>
                {letter}
              </span>
              <span className="lp-muted">{lab.map[letter] || "нет файла"}</span>
              <select
                className="ds-field"
                aria-label={`Файл для ${letter}`}
                value={lab.map[letter] ?? ""}
                onChange={(e) =>
                  patch({ map: { ...lab.map, [letter]: e.target.value } })
                }
              >
                <option value="">—</option>
                {lab.files.map((f) => (
                  <option key={f} value={f}>
                    {f}
                  </option>
                ))}
              </select>
            </div>
          ))}
        </div>
      </>
    );
  }

  return (
    <>
      <h3>Сборка и покрытие</h3>
      <p>
        Сопоставлено {mapped} из {MAP_LETTERS.length}. Предпросмотр языков — подсказка, какие знаки
        дорисовать; бинарный шрифт в v1 не собирается.
      </p>
      <div className="lp-choice-grid">
        <div className="lp-stat-card">
          <strong>Русский</strong>
          <p>{mapped >= 6 ? "Почти полный базовый набор" : "Не хватает знаков"}</p>
        </div>
        <div className="lp-stat-card">
          <strong>English</strong>
          <p>Латиница не загружена · подсказка дорисовать</p>
        </div>
      </div>
      <div className="lp-badge-row" style={{ marginTop: 12 }}>
        <RealTag>Черновик</RealTag>
        <MockTag>OTF/TTF</MockTag>
      </div>
    </>
  );
}

function DrawBody({
  lab,
  patch,
}: {
  lab: LabPersist;
  patch: (p: Partial<LabPersist>) => void;
}) {
  const [tool, setTool] = useState<"select" | "pen" | "erase" | "cells">("pen");
  const [active, setActive] = useState("А");
  const step = lab.step;

  if (step === 0) {
    return (
      <>
        <h3>Инструменты рисования</h3>
        <p>
          Перо, выбор, ластик и ячейки. История рисования в продукте отдельна от редактора; здесь —
          UI-каркас.
        </p>
        <div className="lp-draw-shell">
          <div className="lp-draw-tools" role="toolbar" aria-label="Инструменты">
            {(
              [
                ["select", MousePointer2, "Выбор"],
                ["pen", Pencil, "Перо"],
                ["erase", Eraser, "Ластик"],
                ["cells", Layers, "Ячейки"],
              ] as const
            ).map(([id, Icon, label]) => (
              <button
                key={id}
                type="button"
                className={`lp-tool ds-focus${tool === id ? " is-on" : ""}`}
                aria-label={label}
                aria-pressed={tool === id}
                onClick={() => setTool(id)}
              >
                <Icon size={18} strokeWidth={1.65} />
              </button>
            ))}
          </div>
          <div className="lp-draw-canvas" aria-label="Холст рисования">
            <div className="lp-draw-placeholder">
              <PenLine size={18} aria-hidden />
              Слой «{lab.layers.find((l) => l.visible)?.name ?? "—"}» · {tool}
            </div>
          </div>
        </div>
        <div className="lp-badge-row" style={{ marginTop: 12 }}>
          <RealTag>UI инструментов</RealTag>
          <MockTag>Векторы</MockTag>
        </div>
      </>
    );
  }

  if (step === 1) {
    return (
      <>
        <h3>Сетка ячеек и слои</h3>
        <p>
          До восьми слоёв на знак. Скрытые слои не входят в собранный шрифт. Активная буква:{" "}
          <strong>{active}</strong>.
        </p>
        <div className="lp-draw-layout">
          <div className="lp-draw-canvas">
            <div className="lp-draw-cells" role="list">
              {DRAW_CELLS.map((g) => (
                <button
                  key={g}
                  type="button"
                  role="listitem"
                  className={`lp-cell ds-focus${active === g ? " is-active" : ""}`}
                  onClick={() => setActive(g)}
                >
                  {g}
                </button>
              ))}
            </div>
          </div>
          <aside className="lp-layers" aria-label="Слои ячеек">
            <div className="lp-row" style={{ justifyContent: "space-between" }}>
              <strong style={{ font: "var(--type-action)" }}>Слои</strong>
              <button
                type="button"
                className="ds-quiet ds-focus"
                disabled={lab.layers.length >= 8}
                aria-label="Добавить слой"
                onClick={() =>
                  patch({
                    layers: [
                      ...lab.layers,
                      {
                        id: `L${Date.now()}`,
                        name: `Слой ${lab.layers.length + 1}`,
                        visible: true,
                      },
                    ],
                  })
                }
              >
                <Plus size={16} />
              </button>
            </div>
            <ul className="lp-layer-list">
              {lab.layers.map((layer) => (
                <li key={layer.id} className="lp-layer-row">
                  <button
                    type="button"
                    className="ds-quiet ds-focus"
                    aria-label={layer.visible ? "Скрыть слой" : "Показать слой"}
                    onClick={() =>
                      patch({
                        layers: lab.layers.map((l) =>
                          l.id === layer.id ? { ...l, visible: !l.visible } : l,
                        ),
                      })
                    }
                  >
                    {layer.visible ? <Eye size={16} /> : <EyeOff size={16} />}
                  </button>
                  <input
                    className="ds-field"
                    value={layer.name}
                    aria-label="Имя слоя"
                    onChange={(e) =>
                      patch({
                        layers: lab.layers.map((l) =>
                          l.id === layer.id ? { ...l, name: e.target.value } : l,
                        ),
                      })
                    }
                  />
                </li>
              ))}
            </ul>
            <p className="lp-hint">Скрытые слои не экспортируются.</p>
          </aside>
        </div>
      </>
    );
  }

  return (
    <>
      <h3>Интервалы и автокернинг</h3>
      <p>
        Боковые поля, сила автокернинга и рекомендации по недостающим буквам. Точная правка пар — в
        разделе «Кернинг».
      </p>
      <div className="lp-row">
        <Link className="ds-secondary ds-focus" to="/editor">
          Открыть редактор
        </Link>
        <Link className="ds-outline ds-focus" to="/kerning">
          Кернинг
        </Link>
        <Link className="ds-outline ds-focus" to="/check">
          Языки
        </Link>
      </div>
    </>
  );
}

function PaperBody({
  lab,
  patch,
}: {
  lab: LabPersist;
  patch: (p: Partial<LabPersist>) => void;
}) {
  const step = lab.step;
  const ocr = useMemo(
    () => [
      { g: "А", state: "ok" as const },
      { g: "Б", state: "doubt" as const },
      { g: "В", state: "ok" as const },
      { g: "Г", state: "missing" as const },
      { g: "Д", state: "doubt" as const },
      { g: "Е", state: "ok" as const },
      { g: "Ж", state: "empty" as const },
      { g: "З", state: "ok" as const },
    ],
    [],
  );

  if (step === 0) {
    return (
      <>
        <h3>Бланк</h3>
        <p>Скачайте бланк PDF или PNG, заполните от руки, затем загрузите снимок.</p>
        <div className="lp-row">
          <button type="button" className="ds-primary ds-focus" disabled title="Макет файла">
            <Download size={16} aria-hidden />
            PDF бланк
            <MockTag>файл</MockTag>
          </button>
          <button type="button" className="ds-secondary ds-focus" disabled title="Макет файла">
            <ImagePlus size={16} aria-hidden />
            PNG бланк
            <MockTag>файл</MockTag>
          </button>
        </div>
      </>
    );
  }

  if (step === 1) {
    return (
      <>
        <h3>Снимок заполненного бланка</h3>
        <p>Загрузите фото или скан. Распознавание на следующем шаге — имитация OCR.</p>
        <div className="lp-upload">
          <Upload size={22} aria-hidden />
          <input
            type="file"
            accept="image/*"
            className="ds-focus"
            onChange={(e) => patch({ photoName: e.target.files?.[0]?.name ?? null })}
          />
          {lab.photoName && <span className="lp-chip">{lab.photoName}</span>}
        </div>
        <div className="lp-badge-row">
          <RealTag>Имя файла</RealTag>
          <MockTag>OCR</MockTag>
        </div>
      </>
    );
  }

  if (step === 2) {
    return (
      <>
        <h3>Распознавание</h3>
        <p>
          {lab.photoName
            ? `Имитация OCR для «${lab.photoName}».`
            : "Снимок не загружен — показан примерный результат."}{" "}
          Пустые, распознанные и сомнительные знаки различаются по смыслу и действиям.
        </p>
        <div className="lp-paper-preview">
          {ocr.map((item) => (
            <div
              key={item.g}
              className={`lp-paper-glyph${item.state === "doubt" ? " is-doubt" : ""}${item.state === "missing" || item.state === "empty" ? " is-missing" : ""}${item.state === "ok" ? " is-ok" : ""}`}
            >
              <span className="lp-glyph">
                {item.state === "missing" || item.state === "empty" ? "?" : item.g}
              </span>
              <span>
                {item.state === "ok" && "распознан"}
                {item.state === "doubt" && "сомнительно"}
                {item.state === "missing" && "не найден"}
                {item.state === "empty" && "пустой"}
              </span>
            </div>
          ))}
        </div>
      </>
    );
  }

  return (
    <>
      <h3>Проверка сомнительных и пустых</h3>
      <p>Подтвердите или исправьте знаки перед переносом в собственный шрифт.</p>
      <div className="lp-map-list">
        {ocr
          .filter((x) => x.state !== "ok")
          .map((item) => (
            <label key={item.g} className="lp-map-row">
              <span className="lp-glyph">
                {item.state === "missing" || item.state === "empty" ? "?" : item.g}
              </span>
              <span>
                {item.g} ·{" "}
                {item.state === "doubt"
                  ? "сомнительный"
                  : item.state === "empty"
                    ? "пустой"
                    : "не найден"}
              </span>
              <input
                type="checkbox"
                checked={!!lab.reviewed[item.g]}
                onChange={(e) =>
                  patch({
                    reviewed: { ...lab.reviewed, [item.g]: e.target.checked },
                  })
                }
                aria-label={`Подтвердить ${item.g}`}
              />
            </label>
          ))}
      </div>
    </>
  );
}
