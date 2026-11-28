import { useMemo, useState } from "react";
import { Link, useNavigate, useSearchParams } from "react-router-dom";
import { Search, X } from "lucide-react";
import {
  ALL_LANGUAGES,
  ALL_TAGS,
  FONT_CATALOG,
  type FontFamily,
} from "../../data/fonts";
import { useAppState } from "../../state/AppState";
import { PageHeader } from "../../components/ui";
import { FontCard } from "./FontCard";
import { PreviewDrawer } from "./PreviewDrawer";
import "./library-home.css";

type Scope = "all" | "history" | "collections";

function resolveScope(raw: string | null): Scope {
  if (raw === "history" || raw === "collections") return raw;
  return "all";
}

function matchesQuery(f: FontFamily, q: string): boolean {
  const hay = [
    f.name,
    f.description,
    String(f.year),
    f.sample,
    ...f.tags,
    ...f.keywords,
    ...f.styles,
    ...f.languages,
  ]
    .join(" ")
    .toLowerCase();
  return q.split(/\s+/).every((part) => hay.includes(part));
}

export function LibraryPage() {
  const navigate = useNavigate();
  const [params, setParams] = useSearchParams();
  const { favorites, history, collections, toggleFavorite, openFamily } =
    useAppState();

  const scope = resolveScope(params.get("tab"));
  const colId = params.get("col");
  const [query, setQuery] = useState("");
  const [activeTags, setActiveTags] = useState<string[]>([]);
  const [activeLang, setActiveLang] = useState<string | null>(null);
  const [tagsOpen, setTagsOpen] = useState(false);
  const [langsOpen, setLangsOpen] = useState(false);
  const [sampleOpen, setSampleOpen] = useState(false);
  const [preview, setPreview] = useState<FontFamily | null>(null);
  const [sampleText, setSampleText] = useState("");
  const LANG_PREVIEW = 6;

  const setScope = (next: Scope) => {
    const p = new URLSearchParams(params);
    if (next === "all") p.delete("tab");
    else p.set("tab", next);
    if (next !== "collections") p.delete("col");
    setParams(p, { replace: true });
  };

  const toggleTag = (tag: string) => {
    setActiveTags((prev) =>
      prev.includes(tag) ? prev.filter((t) => t !== tag) : [...prev, tag],
    );
  };

  const clearFilters = () => {
    setQuery("");
    setActiveTags([]);
    setActiveLang(null);
  };

  const filtered = useMemo(() => {
    let list: FontFamily[] = FONT_CATALOG;

    if (scope === "history") {
      const order = new Map(history.map((id, i) => [id, i]));
      list = list
        .filter((f) => order.has(f.id))
        .sort((a, b) => (order.get(a.id) ?? 0) - (order.get(b.id) ?? 0));
    } else if (scope === "collections") {
      const col =
        collections.find((c) => c.id === colId) ?? collections[0] ?? null;
      const ids = new Set(col?.fontIds ?? []);
      list = list.filter((f) => ids.has(f.id));
    }

    const q = query.trim().toLowerCase();
    if (q) list = list.filter((f) => matchesQuery(f, q));

    if (activeTags.length) {
      list = list.filter((f) => activeTags.every((t) => f.tags.includes(t)));
    }

    if (activeLang) {
      list = list.filter((f) => f.languages.includes(activeLang));
    }

    return list;
  }, [scope, history, collections, colId, query, activeTags, activeLang]);

  const openInEditor = (id: string) => {
    openFamily(id);
    navigate("/editor");
  };

  const hasFilters = Boolean(query.trim() || activeTags.length || activeLang);
  const activeCollection =
    collections.find((c) => c.id === colId) ?? collections[0] ?? null;

  return (
    <div className="lh-library">
      <aside className="lh-sidebar" aria-label="Фильтры библиотеки">
        <div>
          <p className="lh-sidebar-label">Разделы</p>
          <nav className="lh-side-nav">
            <button
              type="button"
              className="ds-focus"
              aria-current={scope === "all" ? "true" : undefined}
              onClick={() => setScope("all")}
            >
              Все гарнитуры
              <span className="lh-count">{FONT_CATALOG.length}</span>
            </button>
            <Link to="/favorites" className="lh-side-link ds-focus">
              Избранное
              <span className="lh-count">{favorites.length}</span>
            </Link>
            <button
              type="button"
              className="ds-focus"
              aria-current={scope === "history" ? "true" : undefined}
              onClick={() => setScope("history")}
            >
              История
              <span className="lh-count">{history.length}</span>
            </button>
            <button
              type="button"
              className="ds-focus"
              aria-current={scope === "collections" ? "true" : undefined}
              onClick={() => setScope("collections")}
            >
              Подборки
              <span className="lh-count">{collections.length}</span>
            </button>
          </nav>
        </div>

        {scope === "collections" && collections.length > 0 && (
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
          <button
            type="button"
            className="lh-disclose ds-focus"
            aria-expanded={tagsOpen}
            onClick={() => setTagsOpen((v) => !v)}
          >
            <span className="lh-sidebar-label">Теги</span>
            <span className="lh-disclose-meta">
              {activeTags.length > 0 ? `${activeTags.length} выбрано` : "Все"}
              <span aria-hidden>{tagsOpen ? " ▴" : " ▾"}</span>
            </span>
          </button>
          {tagsOpen && (
            <div className="lh-chip-wrap" role="group" aria-label="Теги">
              {ALL_TAGS.map((tag) => {
                const on = activeTags.includes(tag);
                return (
                  <button
                    key={tag}
                    type="button"
                    className={`lh-chip ds-focus${on ? " is-on" : ""}`}
                    aria-pressed={on}
                    onClick={() => toggleTag(tag)}
                  >
                    {tag}
                  </button>
                );
              })}
            </div>
          )}
        </div>

        <div>
          <button
            type="button"
            className="lh-disclose ds-focus"
            aria-expanded={langsOpen}
            onClick={() => setLangsOpen((v) => !v)}
          >
            <span className="lh-sidebar-label">Языки</span>
            <span className="lh-disclose-meta">
              {activeLang ?? "Все"}
              <span aria-hidden>{langsOpen ? " ▴" : " ▾"}</span>
            </span>
          </button>
          {langsOpen && (
            <div className="lh-chip-wrap" role="group" aria-label="Языки">
              <button
                type="button"
                className={`lh-chip ds-focus${!activeLang ? " is-on" : ""}`}
                aria-pressed={!activeLang}
                onClick={() => setActiveLang(null)}
              >
                Все
              </button>
              {(ALL_LANGUAGES.length > LANG_PREVIEW
                ? [
                    ...ALL_LANGUAGES.slice(0, LANG_PREVIEW),
                    ...(activeLang &&
                    !ALL_LANGUAGES.slice(0, LANG_PREVIEW).includes(activeLang)
                      ? [activeLang]
                      : []),
                  ]
                : ALL_LANGUAGES
              ).map((lang) => {
                const on = activeLang === lang;
                return (
                  <button
                    key={lang}
                    type="button"
                    className={`lh-chip ds-focus${on ? " is-on" : ""}`}
                    aria-pressed={on}
                    onClick={() => setActiveLang(on ? null : lang)}
                  >
                    {lang}
                  </button>
                );
              })}
              {ALL_LANGUAGES.length > LANG_PREVIEW && (
                <span className="lh-chip-more">
                  ещё {ALL_LANGUAGES.length - LANG_PREVIEW}
                </span>
              )}
            </div>
          )}
        </div>

        {hasFilters && (
          <button type="button" className="ds-quiet ds-focus" onClick={clearFilters}>
            Сбросить фильтры
          </button>
        )}
      </aside>

      <div className="lh-library-main">
        <PageHeader
          title={
            scope === "collections"
              ? activeCollection?.name ?? "Подборки"
              : scope === "history"
                ? "Недавно открытые"
                : "Библиотека"
          }
          description={
            scope === "all"
              ? `${FONT_CATALOG.length} встроенных гарнитур. Поиск по названию, описанию, году и тегам; фильтры по языкам.`
              : scope === "history"
                ? "Шрифты, которые вы открывали в редакторе. История хранится в браузере."
                : "Именованная группа библиотечных и своих шрифтов."
          }
        />
        <p className="lh-engine-meta">Движок TTF — макет</p>

        <div className="lh-toolbar">
          <label className="lh-search">
            <Search size={16} strokeWidth={1.75} aria-hidden />
            <input
              className="ds-field"
              type="search"
              placeholder="Поиск: название, год, тег, язык…"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              aria-label="Поиск по каталогу"
            />
            {query && (
              <button
                type="button"
                className="lh-search-clear ds-focus"
                aria-label="Очистить поиск"
                onClick={() => setQuery("")}
              >
                <X size={14} strokeWidth={1.75} />
              </button>
            )}
          </label>
          <p className="lh-result-count" aria-live="polite">
            {filtered.length} из {FONT_CATALOG.length}
          </p>
        </div>
        <div className="lh-sample-row">
          <button
            type="button"
            className="lh-disclose lh-sample-disclose ds-focus"
            aria-expanded={sampleOpen}
            onClick={() => setSampleOpen((v) => !v)}
          >
            <span className="lh-sidebar-label">Образец на карточках</span>
            <span className="lh-disclose-meta" aria-hidden>
              {sampleOpen ? "▴" : "▾"}
            </span>
          </button>
          {sampleOpen && (
            <input
              className="ds-field"
              type="text"
              placeholder="Свой текст…"
              value={sampleText}
              onChange={(e) => setSampleText(e.target.value)}
              aria-label="Образец текста на карточках"
            />
          )}
        </div>

        {activeTags.length > 0 && (
          <div className="lh-active-filters">
            {activeTags.map((t) => (
              <button
                key={t}
                type="button"
                className="lh-chip is-on ds-focus"
                onClick={() => toggleTag(t)}
              >
                {t} ×
              </button>
            ))}
          </div>
        )}

        {filtered.length === 0 ? (
          <div className="lh-empty ds-panel">
            <p>
              {scope === "history" && !history.length
                ? "История пуста. Откройте гарнитуру в редакторе — она появится здесь."
                : scope === "collections" && !activeCollection?.fontIds.length
                  ? "В этой подборке пока нет шрифтов."
                  : "Ничего не найдено. Снимите фильтры или измените запрос."}
            </p>
            <div className="lh-empty-actions">
              {hasFilters && (
                <button type="button" className="ds-secondary ds-focus" onClick={clearFilters}>
                  Сбросить фильтры
                </button>
              )}
              <Link to="/lab" className="ds-outline ds-focus">
                Создать свой шрифт
              </Link>
            </div>
          </div>
        ) : (
          <div className="lh-grid">
            {filtered.map((font) => (
              <FontCard
                key={font.id}
                font={font}
                favorited={favorites.includes(font.id)}
                previewText={sampleText}
                onToggleFavorite={toggleFavorite}
                onOpen={openInEditor}
                onPreview={setPreview}
              />
            ))}
          </div>
        )}
      </div>

      <PreviewDrawer
        font={preview}
        favorited={preview ? favorites.includes(preview.id) : false}
        onClose={() => setPreview(null)}
        onOpenEditor={(id) => {
          setPreview(null);
          openInEditor(id);
        }}
        onToggleFavorite={toggleFavorite}
      />
    </div>
  );
}

export default LibraryPage;
