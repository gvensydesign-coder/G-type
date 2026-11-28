import { Heart } from "lucide-react";
import type { FontFamily } from "../../data/fonts";

type Props = {
  font: FontFamily;
  favorited: boolean;
  onToggleFavorite: (id: string) => void;
  onOpen: (id: string) => void;
  onPreview?: (font: FontFamily) => void;
  previewText?: string;
};

function stylesLabel(n: number) {
  if (n === 1) return "1 начертание";
  if (n >= 2 && n <= 4) return `${n} начертания`;
  return `${n} начертаний`;
}

export function FontCard({
  font,
  favorited,
  onToggleFavorite,
  onOpen,
  onPreview,
  previewText,
}: Props) {
  const tags = font.tags.slice(0, 2);

  return (
    <article className="lh-card ds-catalog-card" data-tone={font.tone}>
      <div className="lh-card-top">
        <div>
          <p className="lh-card-cat" style={{ color: "var(--category-ink)" }}>
            {font.tags[0]}
          </p>
          <h3 className="lh-card-name">{font.name}</h3>
        </div>
        <button
          type="button"
          className={`lh-fav ds-focus${favorited ? " is-on" : ""}`}
          aria-label={
            favorited
              ? `Убрать «${font.name}» из избранного`
              : `Добавить «${font.name}» в избранное`
          }
          aria-pressed={favorited}
          onClick={(e) => {
            e.stopPropagation();
            onToggleFavorite(font.id);
          }}
        >
          <Heart
            size={18}
            strokeWidth={1.75}
            fill={favorited ? "currentColor" : "none"}
            aria-hidden
          />
        </button>
      </div>

      <p className="lh-card-sample" aria-hidden>
        {previewText?.trim() || font.sample}
      </p>
      <p className="lh-card-desc">{font.description}</p>

      <p className="lh-card-meta-line">
        {font.year} · {stylesLabel(font.styles.length)}
        {tags.length > 0 ? ` · ${tags.join(", ")}` : ""}
      </p>

      <div className="lh-card-actions">
        {onPreview && (
          <button
            type="button"
            className="lh-card-preview ds-quiet ds-focus"
            onClick={() => onPreview(font)}
          >
            Предпросмотр
          </button>
        )}
        <button
          type="button"
          className="ds-primary ds-focus"
          onClick={() => onOpen(font.id)}
        >
          Открыть
        </button>
      </div>
    </article>
  );
}
