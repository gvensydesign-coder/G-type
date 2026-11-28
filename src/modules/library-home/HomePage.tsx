import { Link, useNavigate } from "react-router-dom";
import {
  Beaker,
  BookOpen,
  Heart,
  Library,
  PenTool,
  Sparkles,
} from "lucide-react";
import { FONT_CATALOG } from "../../data/fonts";
import { useAppState } from "../../state/AppState";
import { RealTag } from "../../components/ui";
import "./library-home.css";

function BrandStar() {
  return (
    <svg width="40" height="40" viewBox="0 0 28 28" aria-hidden>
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
    .filter((f): f is NonNullable<typeof f> => Boolean(f))
    .slice(0, 6);

  const favFonts = favorites
    .map((id) => FONT_CATALOG.find((f) => f.id === id))
    .filter((f): f is NonNullable<typeof f> => Boolean(f))
    .slice(0, 6);

  const openInEditor = (id: string) => {
    openFamily(id);
    navigate("/editor");
  };

  return (
    <div className="lh-home">
      <section className="lh-hero" aria-labelledby="lh-brand">
        <div className="lh-hero-atmosphere" aria-hidden />
        <h2 id="lh-brand" className="lh-brand">
          <BrandStar />
          G-type
        </h2>
        <p className="lh-hero-lead">
          Выберите гарнитуру, продолжите черновик или создайте свой шрифт — от
          поиска до скачивания файла в одном рабочем пространстве.
        </p>
        <div className="lh-hero-tags">
          <RealTag>Навигация</RealTag>
          <RealTag>Избранное · localStorage</RealTag>
        </div>
        <div className="lh-hero-actions">
          <Link to="/library" className="ds-primary ds-focus">
            <Library size={16} strokeWidth={1.75} aria-hidden />
            Найти шрифт
          </Link>
          <Link to="/lab" className="ds-secondary ds-focus">
            <Beaker size={16} strokeWidth={1.75} aria-hidden />
            Создать свой
          </Link>
          <Link to="/favorites" className="ds-outline ds-focus">
            <Heart size={16} strokeWidth={1.75} aria-hidden />
            Избранное
            {favorites.length > 0 ? ` (${favorites.length})` : ""}
          </Link>
        </div>
      </section>

      <section className="lh-section" aria-labelledby="lh-paths">
        <div className="lh-section-head">
          <h3 id="lh-paths" className="lh-section-title">
            Куда дальше
          </h3>
          <p className="lh-section-desc">
            Четыре входа в рабочие сценарии сервиса.
          </p>
        </div>
        <div className="lh-quick-grid">
          <button
            type="button"
            className="lh-quick-card ds-focus"
            onClick={() => navigate("/library")}
          >
            <span className="lh-icon" aria-hidden>
              <Library size={20} strokeWidth={1.65} />
            </span>
            <strong>Библиотека</strong>
            <span>{FONT_CATALOG.length} гарнитур: поиск, теги, языки, предпросмотр.</span>
          </button>
          <button
            type="button"
            className="lh-quick-card ds-focus"
            onClick={() => navigate("/lab")}
          >
            <span className="lh-icon" aria-hidden>
              <Beaker size={20} strokeWidth={1.65} />
            </span>
            <strong>Лаборатория</strong>
            <span>Четыре сценария создания собственного набора знаков.</span>
          </button>
          <button
            type="button"
            className="lh-quick-card ds-focus"
            onClick={() => {
              if (history[0]) openInEditor(history[0]);
              else navigate("/editor");
            }}
          >
            <span className="lh-icon" aria-hidden>
              <PenTool size={20} strokeWidth={1.65} />
            </span>
            <strong>Продолжить работу</strong>
            <span>
              {drafts.length
                ? `${drafts.length} черновик(ов) · редактор и проверка`
                : "Открыть редактор активной гарнитуры"}
            </span>
          </button>
          <button
            type="button"
            className="lh-quick-card ds-focus"
            onClick={() => navigate("/community")}
          >
            <span className="lh-icon" aria-hidden>
              <BookOpen size={20} strokeWidth={1.65} />
            </span>
            <strong>Изучить сервис</strong>
            <span>Уроки, челленджи и переход к инструментам.</span>
          </button>
        </div>
      </section>

      <section className="lh-section" aria-labelledby="lh-resume">
        <div className="lh-section-head">
          <h3 id="lh-resume" className="lh-section-title">
            Недавно и избранное
          </h3>
          <Link to="/favorites" className="ds-quiet ds-focus">
            Все избранные
          </Link>
        </div>

        {!recent.length && !favFonts.length ? (
          <div className="lh-empty ds-panel">
            <Sparkles size={20} strokeWidth={1.65} aria-hidden />
            <p>
              Пока нет истории и избранного. Откройте библиотеку или добавьте
              гарнитуру в избранное.
            </p>
            <Link to="/library" className="ds-secondary ds-focus">
              Перейти в библиотеку
            </Link>
          </div>
        ) : (
          <div className="lh-strip">
            {recent.slice(0, 3).map((f) => (
              <button
                key={`h-${f.id}`}
                type="button"
                className="lh-strip-card ds-focus"
                onClick={() => openInEditor(f.id)}
              >
                <span className="lh-strip-label">Недавно</span>
                <strong>{f.name}</strong>
                <span>{f.sample}</span>
              </button>
            ))}
            {favFonts.slice(0, 3).map((f) => (
              <button
                key={`f-${f.id}`}
                type="button"
                className="lh-strip-card ds-focus"
                onClick={() => openInEditor(f.id)}
              >
                <span className="lh-strip-label">Избранное</span>
                <strong>{f.name}</strong>
                <span>{f.sample}</span>
              </button>
            ))}
          </div>
        )}
      </section>

      <section className="lh-section" aria-labelledby="lh-cols">
        <div className="lh-section-head">
          <h3 id="lh-cols" className="lh-section-title">
            Подборки и черновики
          </h3>
          <span className="lh-muted">
            {collections.length} подборок · {drafts.length} черновиков
          </span>
        </div>
        <div className="lh-col-grid">
          {collections.map((c) => (
            <Link
              key={c.id}
              to={`/library?tab=collections&col=${c.id}`}
              className="lh-col-card ds-focus"
            >
              <strong>{c.name}</strong>
              <span>
                {c.fontIds.length}{" "}
                {c.fontIds.length === 1 ? "гарнитура" : "гарнитуры"}
              </span>
            </Link>
          ))}
          <Link to="/profile" className="lh-col-card ds-focus">
            <strong>Профиль</strong>
            <span>Черновики, закрепления и резервная копия</span>
          </Link>
        </div>
      </section>
    </div>
  );
}

export default HomePage;
