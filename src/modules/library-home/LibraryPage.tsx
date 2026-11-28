import { useMemo, useState } from "react";
import { useNavigate, useSearchParams } from "react-router-dom";
import { Heart, Search, X } from "lucide-react";
import { ALL_TAGS, FONT_CATALOG, type FontFamily } from "../../data/fonts";
import { useAppState } from "../../state/AppState";
import { MockTag, PageHeader, RealTag } from "../../components/ui";
import "./library-home.css";

type Tab = "all" | "favorites" | "history" | "collections";

function resolveTab(raw: string | null): Tab {
  if (raw === "favorites" || raw === "history" || raw === "collections") return raw;
  return "all";
}

export function LibraryPage() {
  const navigate = useNavigate();
  const [params, setParams] = useSearchParams();
  const { favorites, history, collections, toggleFavorite, openFamily } =
    useAppState();

  const tab = resolveTab(params.get("tab"));
  const colId = params.get("col");
  const [query, setQuery] = useState("");
  const [activeTag, setActiveTag] = useState<string | null>(null);

  const setTab = (next: Tab) => {
    const p = new URLSearchParams(params);
    if (next === "all") p.delete("tab");
    else p.set("tab", next);
    if (next !== "collections") p.delete("col");
    setParams(p, { replace: true });
  };

  const filtered = useMemo(() => {
    let list: FontFamily[] = FONT_CATALOG;

    if (tab === "favorites") {
      list = list.filter((f) => favorites.includes(f.id));
    } else if (tab === "history") {
      const order = new Map(history.map((id, i) => [id, i]));
      list = list
        .filter((f) => order.has(f.id))
        .sort((a, b) => (order.get(a.id) ?? 0) - (order.get(b.id) ?? 0));
    } else if (tab === "collections") {
      const col =
        collections.find((c) => c.id === colId) ?? collections[0] ?? null;
      const ids = new Set(col?.fontIds ?? []);
      list = list.filter((f) => ids.has(f.id));
    }

    const q = query.trim().toLowerCase();
    if (q) {
      list = list.filter(
        (f) =>
          f.name.toLowerCase().includes(q) ||
          f.description.toLowerCase().includes(q) ||
          f.tags.some((t) => t.toLowerCase().includes(q)) ||
          f.sample.toLowerCase().includes(q),
      );
    }

    if (activeTag) {
      list = list.filter((f) => f.tags.includes(activeTag));
    }

    return list;
  }, [tab, favorites, history, collections, colId, query, activeTag]);

  const openInEditor = (id: string) => {
    openFamily(id);
    navigate("/editor");
  };

  return (
    <div className="lh-library">
      <aside className="lh-sidebar" aria-label="Фильтры библиотеки">
        <div>
          <p className="lh-sidebar-label">Разделы</p>
          <nav className="lh-side-nav">
            <button
              type="button"
              className="ds-focus"
              aria-current={tab === "all" ? "true" : undefined}
              onClick={() => setTab("all")}
            >
              Все гарнитуры
              <span className="lh-count">{FONT_CATALOG.length}</span>
            </button>
            <button
              type="button"
              className="ds-focus"
              aria-current={tab === "favorites" ? "true" : undefined}
              onClick={() => setTab("favorites")}
            >
              Избранное
              <span className="lh-count">{favorites.length}</span>
            </button>
            <button
              type="button"
              className="ds-focus"
              aria-current={tab === "history" ? "true" : undefined}
              onClick={() => setTab("history")}
            >
              История
              <span className="lh-count">{history.length}</span>
            </button>
            <button
              type="button"
              className="ds-focus"
              aria-current={tab === "collections" ? "true" : undefined}
              onClick={() => setTab("collections")}
            >
              Подборки
              <span className="lh-count">{collections.length}</span>
            </button>
          </nav>
        </div>

        {tab === "collections" && collections.length > 0 && (
          <div>
            <p className="lh-sidebar-label">Подборка</p>
            <nav className="lh-side-nav">
              {collections.map((c) => (
                <button
                  key={c.id}
                  type="button"
                  className="ds-focus"
                  aria-current={
                    (colId ?? collections[0]?.id) === c.id ? "true" : undefined
                  }
                  onClick={() => {
                    const p = new URLSearchParams(params);
                    p.set("tab", "collections");
                    p.set("col", c.id);
                    setParams(p, { replace: true });
                  }}
                >
                  {c.name}
                  <span className="lh-count">{c.fontIds.length}</span>
                </button>
              ))}
            </nav>
          </div>
        )}

        <div>
          <p className="lh-sidebar-label">Теги</p>
          <div className="lh-tag-list">
            <button
              type="button"
              className="ds-focus"
              aria-pressed={activeTag === null}
              onClick={() => setActiveTag(null)}
            >
              Все теги
            </button>
            {ALL_TAGS.map((tag) => (
              <button
                key={tag}
                type="button"
                className="ds-focus"
                aria-pressed={activeTag === tag}
                onClick={() =>
                  setActiveTag((prev) => (prev === tag ? null : tag))
                }
              >
                {tag}
              </button>
            ))}
          </div>
        </div>
      </aside>

      <div className="lh-main">
        <PageHeader
          title="Библиотека"
          description="19 встроенных гарнитур. Избранное и история сохраняются в браузере."
          actions={
            <>
              <RealTag>Каталог · избранное</RealTag>
              <MockTag>Открытие в движке</MockTag>
            </>
          }
        />

        <div className="lh-toolbar">
          <div className="lh-search">
            <Search size={16} strokeWidth={1.75} aria-hidden />
            <input
              className="ds-field ds-focus"
              type="search"
              placeholder="Поиск по названию, тегу, образцу…"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              aria-label="Поиск по библиотеке"
            />
          </div>
          {(query || activeTag) && (
            <button
              type="button"
              className="ds-quiet ds-focus"
              onClick={() => {
                setQuery("");
                setActiveTag(null);
              }}
            >
              <X size={16} strokeWidth={1.75} aria-hidden />
              Сбросить
            </button>
          )}
          <span className="lh-result-meta" aria-live="polite">
            {filtered.length} из {FONT_CATALOG.length}
          </span>
        </div>

        {filtered.length === 0 ? (
          <p className="lh-empty">
            Ничего не найдено. Смените фильтр или сбросьте поиск.
          </p>
        ) : (
          <div className="lh-grid" role="list">
            {filtered.map((font, i) => {
              const fav = favorites.includes(font.id);
              return (
                <article
                  key={font.id}
                  className="lh-card"
                  data-tone={font.tone}
                  role="listitem"
                  style={{ animationDelay: `${Math.min(i, 12) * 20}ms` }}
                >
                  <div className="lh-card-top">
                    <button
                      type="button"
                      className="ds-focus"
                      style={{
                        all: "unset",
                        cursor: "pointer",
                        flex: 1,
                        minWidth: 0,
                      }}
                      onClick={() => openInEditor(font.id)}
                      aria-label={`Открыть «${font.name}» в редакторе`}
                    >
                      <h3 className="lh-card-name">{font.name}</h3>
                    </button>
                    <button
                      type="button"
                      className={`lh-fav ds-focus${fav ? " is-on" : ""}`}
                      aria-label={
                        fav
                          ? `Убрать «${font.name}» из избранного`
                          : `Добавить «${font.name}» в избранное`
                      }
                      aria-pressed={fav}
                      onClick={(e) => {
                        e.stopPropagation();
                        toggleFavorite(font.id);
                      }}
                    >
                      <Heart
                        size={18}
                        strokeWidth={1.75}
                        fill={fav ? "currentColor" : "none"}
                        aria-hidden
                      />
                    </button>
                  </div>
                  <button
                    type="button"
                    className="ds-focus"
                    style={{
                      all: "unset",
                      cursor: "pointer",
                      display: "flex",
                      flexDirection: "column",
                      gap: 8,
                      flex: 1,
                    }}
                    onClick={() => openInEditor(font.id)}
                  >
                    <p className="lh-card-sample">{font.sample}</p>
                    <p className="lh-card-desc">{font.description}</p>
                    <div className="lh-card-tags">
                      {font.tags.map((t) => (
                        <span key={t} className="lh-tag-pill">
                          {t}
                        </span>
                      ))}
                      <span className="lh-tag-pill">
                        {font.styles.length} стил.
                      </span>
                    </div>
                  </button>
                </article>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
}

export default LibraryPage;
