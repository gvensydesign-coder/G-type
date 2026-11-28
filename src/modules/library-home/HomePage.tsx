import { Link, useNavigate } from "react-router-dom";
import { Beaker, Library, PenTool, Sparkles } from "lucide-react";
import { FONT_CATALOG } from "../../data/fonts";
import { useAppState } from "../../state/AppState";
import { RealTag } from "../../components/ui";
import "./library-home.css";

function BrandStar() {
  return (
    <svg width="36" height="36" viewBox="0 0 28 28" aria-hidden>
      <path
        d="M14 3.2 16.8 10.2 24.2 11.1 18.7 16.2 20.3 23.5 14 19.8 7.7 23.5 9.3 16.2 3.8 11.1 11.2 10.2Z"
        fill="currentColor"
      />
    </svg>
  );
}

export function HomePage() {
  const navigate = useNavigate();
  const { favorites, history, drafts, collections, openFamily } = useAppState();

  const recent = history
    .map((id) => FONT_CATALOG.find((f) => f.id === id))
    .filter(Boolean)
    .slice(0, 6);

  const favFonts = favorites
    .map((id) => FONT_CATALOG.find((f) => f.id === id))
    .filter(Boolean)
    .slice(0, 8);

  const openInEditor = (id: string) => {
    openFamily(id);
    navigate("/editor");
  };

  return (
    <div className="lh-home">
      <section className="lh-hero" aria-labelledby="lh-brand">
        <h2 id="lh-brand" className="lh-brand">
          <BrandStar />
          G-type
        </h2>
        <p className="lh-hero-lead">
          Браузерная платформа для создания и правки шрифтов — от готовой
          гарнитуры до своего набора знаков.
        </p>
        <div style={{ display: "flex", gap: 8, flexWrap: "wrap" }}>
          <RealTag>Навигация · избранное</RealTag>
        </div>
        <div className="lh-hero-actions">
          <Link to="/library" className="ds-primary ds-focus">
            <Library size={16} strokeWidth={1.75} aria-hidden />
            Открыть библиотеку
          </Link>
          <Link to="/lab" className="ds-secondary ds-focus">
            <Beaker size={16} strokeWidth={1.75} aria-hidden />
            Создать свой шрифт
          </Link>
          <Link to="/editor" className="ds-outline ds-focus">
            <PenTool size={16} strokeWidth={1.75} aria-hidden />
            Редактор
          </Link>
        </div>
      </section>

      <section className="lh-section" aria-labelledby="lh-scenarios">
        <div className="lh-section-head">
          <h3 id="lh-scenarios" className="lh-section-title">
            С чего начать
          </h3>
        </div>
        <div className="lh-quick-grid">
          <button
            type="button"
            className="lh-quick-card ds-focus"
            onClick={() => navigate("/library")}
          >
            <span className="lh-icon" aria-hidden>
              <Library size={18} strokeWidth={1.65} />
            </span>
            <h3>Библиотека</h3>
            <p>19 гарнитур: поиск, теги, избранное и подборки.</p>
          </button>
          <button
            type="button"
            className="lh-quick-card ds-focus"
            onClick={() => navigate("/lab")}
          >
            <span className="lh-icon" aria-hidden>
              <Beaker size={18} strokeWidth={1.65} />
            </span>
            <h3>Лаборатория</h3>
            <p>Четыре сценария: шаги, свои знаки, рисунок, с листа.</p>
          </button>
          <button
            type="button"
            className="lh-quick-card ds-focus"
            onClick={() => navigate("/editor")}
          >
            <span className="lh-icon" aria-hidden>
              <PenTool size={18} strokeWidth={1.65} />
            </span>
            <h3>Редактор</h3>
            <p>Параметры, знаки, образец текста и инспектор.</p>
          </button>
          <button
            type="button"
            className="lh-quick-card ds-focus"
            onClick={() => navigate("/tester")}
          >
            <span className="lh-icon" aria-hidden>
              <Sparkles size={18} strokeWidth={1.65} />
            </span>
            <h3>Тестер</h3>
            <p>Проверьте гарнитуру на разных текстах и размерах.</p>
          </button>
        </div>
      </section>

      {favFonts.length > 0 && (
        <section className="lh-section" aria-labelledby="lh-favs">
          <div className="lh-section-head">
            <h3 id="lh-favs" className="lh-section-title">
              Избранное
            </h3>
            <Link to="/library?tab=favorites" className="lh-section-meta ds-focus">
              Все избранные
            </Link>
          </div>
          <div className="lh-chip-row">
            {favFonts.map((f) =>
              f ? (
                <button
                  key={f.id}
                  type="button"
                  className="lh-chip is-fav ds-focus"
                  onClick={() => openInEditor(f.id)}
                >
                  {f.name}
                </button>
              ) : null,
            )}
          </div>
        </section>
      )}

      {recent.length > 0 && (
        <section className="lh-section" aria-labelledby="lh-recent">
          <div className="lh-section-head">
            <h3 id="lh-recent" className="lh-section-title">
              Недавние
            </h3>
            <span className="lh-section-meta">История в браузере</span>
          </div>
          <div className="lh-chip-row">
            {recent.map((f) =>
              f ? (
                <button
                  key={f.id}
                  type="button"
                  className="lh-chip ds-focus"
                  onClick={() => openInEditor(f.id)}
                >
                  {f.name}
                </button>
              ) : null,
            )}
          </div>
        </section>
      )}

      <section className="lh-section" aria-labelledby="lh-cols">
        <div className="lh-section-head">
          <h3 id="lh-cols" className="lh-section-title">
            Подборки и черновики
          </h3>
          <span className="lh-section-meta">
            {collections.length} подборок · {drafts.length} черновиков
          </span>
        </div>
        <div className="lh-quick-grid">
          {collections.map((col) => (
            <button
              key={col.id}
              type="button"
              className="lh-quick-card ds-focus"
              onClick={() => navigate(`/library?tab=collections&col=${col.id}`)}
            >
              <h3>{col.name}</h3>
              <p>{col.fontIds.length} гарнитур</p>
            </button>
          ))}
          <button
            type="button"
            className="lh-quick-card ds-focus"
            onClick={() => navigate("/profile")}
          >
            <h3>Профиль</h3>
            <p>
              {drafts.length
                ? `Продолжить: ${drafts[0]?.name ?? "черновик"}`
                : "Черновики и резервная копия"}
            </p>
          </button>
        </div>
      </section>
    </div>
  );
}

export default HomePage;
