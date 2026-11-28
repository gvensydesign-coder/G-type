import { useMemo, useState } from "react";
import { useNavigate } from "react-router-dom";
import {
  Check,
  Download,
  Eraser,
  ImagePlus,
  MousePointer2,
  PenLine,
  Pencil,
  Upload,
} from "lucide-react";
import { useAppState } from "../../state/AppState";
import { PageHeader, MockTag, RealTag } from "../../components/ui";
import "./lab-profile.css";

type ScenarioId = "four-steps" | "from-glyphs" | "draw" | "paper";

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
    description: "Способ → подготовка знаков → проверка → скачивание.",
    tone: "articles",
    steps: ["Способ", "Знаки", "Проверка", "Скачивание"],
  },
  {
    id: "from-glyphs",
    title: "Собрать из своих знаков",
    description: "Загрузка SVG/PNG → сопоставление с буквами → сборка.",
    tone: "video",
    steps: ["Загрузка", "Сопоставление", "Сборка"],
  },
  {
    id: "draw",
    title: "Отрисовать свой шрифт",
    description: "Рисование в браузере: инструменты, сетка ячеек, слои.",
    tone: "product",
    steps: ["Инструменты", "Ячейки", "Интервалы"],
  },
  {
    id: "paper",
    title: "С листа бумаги",
    description: "Бланк → снимок → распознавание → проверка сомнительных.",
    tone: "articles",
    steps: ["Бланк", "Снимок", "Распознавание", "Проверка"],
  },
];

const METHODS = [
  { id: "draw", label: "Отрисовать", hint: "В браузере" },
  { id: "upload", label: "Загрузить знаки", hint: "SVG / PNG" },
  { id: "paper", label: "С листа", hint: "Бланк + фото" },
] as const;

const MAP_LETTERS = ["А", "Б", "В", "Г", "Д", "Е", "Ж", "З"];

export function LabPage() {
  const [scenario, setScenario] = useState<ScenarioId | null>(null);
  const [step, setStep] = useState(0);
  const current = SCENARIOS.find((s) => s.id === scenario) ?? null;

  return (
    <div className="lp-stack">
      <PageHeader
        title="Лаборатория"
        description="Четыре сценария создания собственного шрифта. Движок экспорта — макет; шаги и сохранение черновиков работают."
        actions={
          <div className="lp-row">
            <RealTag>Шаги</RealTag>
            <MockTag>Экспорт TTF</MockTag>
          </div>
        }
      />

      {!current ? (
        <div className="lp-grid">
          {SCENARIOS.map((s) => (
            <button
              key={s.id}
              type="button"
              className="ds-catalog-card ds-focus lp-scenario"
              data-tone={s.tone}
              onClick={() => {
                setScenario(s.id);
                setStep(0);
              }}
            >
              <div className="lp-scenario-meta">
                <span className="ds-badge-mock">{s.steps.length} шага</span>
              </div>
              <h3>{s.title}</h3>
              <p>{s.description}</p>
            </button>
          ))}
        </div>
      ) : (
        <ScenarioFlow
          scenario={current}
          step={step}
          onStep={setStep}
          onBack={() => {
            setScenario(null);
            setStep(0);
          }}
        />
      )}
    </div>
  );
}

function ScenarioFlow({
  scenario,
  step,
  onStep,
  onBack,
}: {
  scenario: (typeof SCENARIOS)[number];
  step: number;
  onStep: (n: number) => void;
  onBack: () => void;
}) {
  const last = scenario.steps.length - 1;

  return (
    <div className="ds-panel lp-panel">
      <div className="lp-badge-row">
        <button type="button" className="ds-quiet ds-focus" onClick={onBack}>
          ← Все сценарии
        </button>
        <span className="lp-muted">{scenario.title}</span>
      </div>

      <nav className="lp-steps" aria-label="Шаги сценария">
        {scenario.steps.map((label, i) => (
          <button
            key={label}
            type="button"
            className={`lp-step ds-focus${i === step ? " is-current" : ""}${i < step ? " is-done" : ""}`}
            aria-current={i === step ? "step" : undefined}
            onClick={() => onStep(i)}
          >
            <span className="lp-step-num">{i < step ? <Check size={12} /> : i + 1}</span>
            {label}
          </button>
        ))}
      </nav>

      {scenario.id === "four-steps" && <FourStepsBody step={step} />}
      {scenario.id === "from-glyphs" && <FromGlyphsBody step={step} />}
      {scenario.id === "draw" && <DrawBody step={step} />}
      {scenario.id === "paper" && <PaperBody step={step} />}

      <div className="lp-footer">
        <button
          type="button"
          className="ds-secondary ds-focus"
          disabled={step === 0}
          onClick={() => onStep(Math.max(0, step - 1))}
        >
          Назад
        </button>
        {step < last ? (
          <button
            type="button"
            className="ds-primary ds-focus"
            onClick={() => onStep(Math.min(last, step + 1))}
          >
            Далее
          </button>
        ) : (
          <FinishActions scenarioId={scenario.id} />
        )}
      </div>
    </div>
  );
}

function FinishActions({ scenarioId }: { scenarioId: ScenarioId }) {
  const { saveDraft } = useAppState();
  const navigate = useNavigate();

  return (
    <div className="lp-row">
      <button
        type="button"
        className="ds-secondary ds-focus"
        onClick={() => {
          saveDraft(`Лаборатория · ${scenarioId}`);
          navigate("/profile");
        }}
      >
        Сохранить черновик
      </button>
      <button type="button" className="ds-primary ds-focus" disabled title="Макет: нет реального TTF">
        <Download size={16} aria-hidden />
        Скачать TTF
        <MockTag>Макет</MockTag>
      </button>
    </div>
  );
}

function FourStepsBody({ step }: { step: number }) {
  const [method, setMethod] = useState<(typeof METHODS)[number]["id"]>("draw");
  const [ready, setReady] = useState(false);

  if (step === 0) {
    return (
      <>
        <h3>Выберите способ создания</h3>
        <p>Один маршрут на весь сценарий. Позже можно сменить в лаборатории.</p>
        <div className="lp-choice-grid" role="radiogroup" aria-label="Способ">
          {METHODS.map((m) => (
            <button
              key={m.id}
              type="button"
              role="radio"
              aria-checked={method === m.id}
              className={`lp-choice ds-focus${method === m.id ? " is-selected" : ""}`}
              onClick={() => setMethod(m.id)}
            >
              <strong>{m.label}</strong>
              <span>{m.hint}</span>
            </button>
          ))}
        </div>
      </>
    );
  }

  if (step === 1) {
    return (
      <>
        <h3>Подготовка знаков</h3>
        <p>
          Способ: <strong>{METHODS.find((m) => m.id === method)?.label}</strong>. Отметьте базовый
          набор кириллицы — для v1 это чеклист, не движок контуров.
        </p>
        <div className="lp-paper-preview">
          {MAP_LETTERS.map((g) => (
            <label key={g} className="lp-paper-glyph">
              <span className="lp-glyph">{g}</span>
              <input
                type="checkbox"
                defaultChecked={g <= "Г"}
                aria-label={`Знак ${g} готов`}
              />
            </label>
          ))}
        </div>
        <div className="lp-badge-row" style={{ marginTop: 16 }}>
          <RealTag>Чеклист</RealTag>
          <MockTag>Контуры</MockTag>
        </div>
      </>
    );
  }

  if (step === 2) {
    return (
      <>
        <h3>Проверка набора</h3>
        <p>Краткая проверка покрытия перед скачиванием. Можно перейти в полный раздел «Проверка».</p>
        <div className="lp-choice-grid">
          <div className="ds-panel" style={{ padding: 16 }}>
            <strong>Глифы</strong>
            <p className="lp-muted" style={{ margin: "8px 0 0" }}>
              8 / 8 отмеченных · кириллица базовая
            </p>
          </div>
          <div className="ds-panel" style={{ padding: 16 }}>
            <strong>Метрики</strong>
            <p className="lp-muted" style={{ margin: "8px 0 0" }}>
              Без критичных замечаний <MockTag>оценка</MockTag>
            </p>
          </div>
        </div>
        <label className="lp-row" style={{ marginTop: 16 }}>
          <input
            type="checkbox"
            checked={ready}
            onChange={(e) => setReady(e.target.checked)}
          />
          Готов перейти к скачиванию
        </label>
      </>
    );
  }

  return (
    <>
      <h3>Скачивание и дальше</h3>
      <p>
        Файл шрифта в v1 не собирается движком — кнопка помечена как макет. Черновик сценария можно
        сохранить в профиль.
      </p>
      <div className="lp-choice-grid">
        <div className="ds-panel" style={{ padding: 16 }}>
          <strong>Открыть в редакторе</strong>
          <p className="lp-muted" style={{ margin: "8px 0 12px" }}>
            Продолжить настройку параметров
          </p>
          <a className="ds-secondary ds-focus" href="/editor">
            Редактор
          </a>
        </div>
        <div className="ds-panel" style={{ padding: 16 }}>
          <strong>Проверить на тексте</strong>
          <p className="lp-muted" style={{ margin: "8px 0 12px" }}>
            Тестер и покрытие языков
          </p>
          <a className="ds-secondary ds-focus" href="/tester">
            Тестер
          </a>
        </div>
      </div>
    </>
  );
}

function FromGlyphsBody({ step }: { step: number }) {
  const [files, setFiles] = useState<string[]>([]);
  const [map, setMap] = useState<Record<string, string>>(() =>
    Object.fromEntries(MAP_LETTERS.map((l, i) => [l, files[i] ?? ""])),
  );

  if (step === 0) {
    return (
      <>
        <h3>Загрузка знаков</h3>
        <p>Примите SVG или PNG. Файлы остаются в памяти сессии UI — без серверной обработки.</p>
        <div className="lp-upload">
          <Upload size={22} aria-hidden />
          <div>
            Перетащите файлы сюда или выберите с диска
            <div className="lp-muted">SVG, PNG · до 64 файлов</div>
          </div>
          <input
            type="file"
            accept=".svg,.png,image/svg+xml,image/png"
            multiple
            className="ds-focus"
            onChange={(e) => {
              const names = Array.from(e.target.files ?? []).map((f) => f.name);
              setFiles(names);
              setMap((prev) => {
                const next = { ...prev };
                MAP_LETTERS.forEach((letter, i) => {
                  if (names[i]) next[letter] = names[i];
                });
                return next;
              });
            }}
          />
          {files.length > 0 && (
            <div className="lp-chips">
              {files.slice(0, 8).map((f) => (
                <span key={f} className="lp-chip">
                  {f}
                </span>
              ))}
              {files.length > 8 && <span className="lp-chip">+{files.length - 8}</span>}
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
        <p>Привяжите загруженные файлы к символам. Пустые ячейки останутся незаполненными.</p>
        <div className="lp-map-list">
          {MAP_LETTERS.map((letter) => (
            <div key={letter} className="lp-map-row">
              <span className="lp-glyph" aria-hidden>
                {letter}
              </span>
              <span className="lp-muted">{map[letter] || "нет файла"}</span>
              <select
                className="ds-field"
                aria-label={`Файл для ${letter}`}
                value={map[letter] ?? ""}
                onChange={(e) => setMap((m) => ({ ...m, [letter]: e.target.value }))}
              >
                <option value="">—</option>
                {files.map((f) => (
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

  const mapped = MAP_LETTERS.filter((l) => map[l]).length;
  return (
    <>
      <h3>Сборка</h3>
      <p>
        Сопоставлено {mapped} из {MAP_LETTERS.length}. Сборка семейства в v1 сохраняет черновик
        проекта, без бинарного шрифта.
      </p>
      <div className="lp-badge-row">
        <RealTag>Черновик</RealTag>
        <MockTag>OTF/TTF</MockTag>
      </div>
    </>
  );
}

function DrawBody({ step }: { step: number }) {
  const [tool, setTool] = useState<"select" | "pen" | "erase">("pen");
  const [active, setActive] = useState("А");
  const cells = useMemo(() => "АБВГДЕЖЗИЙКЛМНОПРСТУ".split(""), []);

  if (step === 0) {
    return (
      <>
        <h3>Инструменты рисования</h3>
        <p>Каркас холста: выбор, перо и ластик. Контуры не сохраняются в font-engine.</p>
        <div className="lp-draw-shell">
          <div className="lp-draw-tools" role="toolbar" aria-label="Инструменты">
            {(
              [
                ["select", MousePointer2, "Выбор"],
                ["pen", Pencil, "Перо"],
                ["erase", Eraser, "Ластик"],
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
            <div
              style={{
                position: "absolute",
                inset: 24,
                border: "1px dashed var(--line)",
                borderRadius: 8,
                display: "grid",
                placeItems: "center",
                color: "var(--muted)",
                font: "var(--type-meta)",
              }}
            >
              <span>
                <PenLine size={18} style={{ verticalAlign: -4, marginRight: 6 }} />
                Слой «контур» · инструмент: {tool}
              </span>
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
        <h3>Сетка ячеек</h3>
        <p>Выберите ячейку для отрисовки. Активная: {active}.</p>
        <div className="lp-draw-canvas">
          <div className="lp-draw-cells" role="list">
            {cells.map((g) => (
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
      </>
    );
  }

  return (
    <>
      <h3>Интервалы и кернинг</h3>
      <p>
        Заготовка шага: боковые поля и пары настраиваются полностью в разделах редактора и кернинга.
      </p>
      <div className="lp-row">
        <a className="ds-secondary ds-focus" href="/editor">
          Открыть редактор
        </a>
        <a className="ds-outline ds-focus" href="/kerning">
          Кернинг
        </a>
      </div>
    </>
  );
}

function PaperBody({ step }: { step: number }) {
  const [photoName, setPhotoName] = useState<string | null>(null);
  const [reviewed, setReviewed] = useState<Record<string, boolean>>({});

  const ocr = [
    { g: "А", state: "ok" as const },
    { g: "Б", state: "doubt" as const },
    { g: "В", state: "ok" as const },
    { g: "Г", state: "missing" as const },
    { g: "Д", state: "doubt" as const },
    { g: "Е", state: "ok" as const },
  ];

  if (step === 0) {
    return (
      <>
        <h3>Бланк</h3>
        <p>Скачайте бланк, заполните от руки. Файлы — заглушки для UI-потока.</p>
        <div className="lp-row">
          <button type="button" className="ds-primary ds-focus">
            <Download size={16} aria-hidden />
            PDF бланк
            <MockTag>файл</MockTag>
          </button>
          <button type="button" className="ds-secondary ds-focus">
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
        <p>Загрузите фото или скан. Распознавание на следующем шаге — имитация.</p>
        <div className="lp-upload">
          <Upload size={22} aria-hidden />
          <input
            type="file"
            accept="image/*"
            className="ds-focus"
            onChange={(e) => setPhotoName(e.target.files?.[0]?.name ?? null)}
          />
          {photoName && <span className="lp-chip">{photoName}</span>}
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
          {photoName
            ? `Имитация OCR для «${photoName}».`
            : "Снимок не загружен — показан примерный результат."}{" "}
          Сомнительные и пропущенные знаки отмечены.
        </p>
        <div className="lp-paper-preview">
          {ocr.map((item) => (
            <div
              key={item.g}
              className={`lp-paper-glyph${item.state === "doubt" ? " is-doubt" : ""}${item.state === "missing" ? " is-missing" : ""}`}
            >
              <span className="lp-glyph">{item.state === "missing" ? "?" : item.g}</span>
              <span>
                {item.state === "ok" && "ок"}
                {item.state === "doubt" && "сомнительно"}
                {item.state === "missing" && "не найден"}
              </span>
            </div>
          ))}
        </div>
      </>
    );
  }

  return (
    <>
      <h3>Проверка сомнительных</h3>
      <p>Подтвердите или исправьте знаки перед сборкой.</p>
      <div className="lp-map-list">
        {ocr
          .filter((x) => x.state !== "ok")
          .map((item) => (
            <label key={item.g} className="lp-map-row">
              <span className="lp-glyph">{item.state === "missing" ? "?" : item.g}</span>
              <span>
                {item.g} · {item.state === "doubt" ? "сомнительный" : "не найден"}
              </span>
              <input
                type="checkbox"
                checked={!!reviewed[item.g]}
                onChange={(e) =>
                  setReviewed((r) => ({ ...r, [item.g]: e.target.checked }))
                }
                aria-label={`Подтвердить ${item.g}`}
              />
            </label>
          ))}
      </div>
    </>
  );
}
