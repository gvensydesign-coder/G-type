import { useEffect, useId, useRef, useState } from "react";
import { X } from "lucide-react";
import type { FontFamily } from "../../data/fonts";
import { RealTag, MockTag } from "../../components/ui";

type Props = {
  font: FontFamily | null;
  favorited: boolean;
  onClose: () => void;
  onOpenEditor: (id: string) => void;
  onToggleFavorite: (id: string) => void;
};

export function PreviewDrawer({
  font,
  favorited,
  onClose,
  onOpenEditor,
  onToggleFavorite,
}: Props) {
  const titleId = useId();
  const closeRef = useRef<HTMLButtonElement>(null);
  const [text, setText] = useState("");

  useEffect(() => {
    if (!font) return;
    setText(font.sample);
    closeRef.current?.focus();
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [font, onClose]);

  if (!font) return null;

  return (
    <div className="lh-drawer-root" role="presentation">
      <button
        type="button"
        className="lh-drawer-backdrop"
        aria-label="Закрыть предпросмотр"
        onClick={onClose}
      />
      <aside
        className="lh-drawer ds-glass"
        role="dialog"
        aria-modal="true"
        aria-labelledby={titleId}
      >
        <header className="lh-drawer-head">
          <div>
            <p className="lh-drawer-kicker">{font.year} · {font.tags.join(" · ")}</p>
            <h2 id={titleId} className="lh-drawer-title">
              {font.name}
            </h2>
          </div>
          <button
            ref={closeRef}
            type="button"
            className="ds-quiet ds-focus"
            aria-label="Закрыть"
            onClick={onClose}
          >
            <X size={18} strokeWidth={1.75} />
          </button>
        </header>

        <div className="lh-drawer-badges">
          <RealTag>Предпросмотр</RealTag>
          <MockTag>Контуры движка</MockTag>
        </div>

        <p className="lh-drawer-desc">{font.description}</p>

        <label className="lh-field-label">
          Свой текст
          <textarea
            className="ds-field lh-preview-input"
            rows={3}
            value={text}
            onChange={(e) => setText(e.target.value)}
            aria-describedby={`${titleId}-hint`}
          />
        </label>
        <p id={`${titleId}-hint`} className="lh-hint">
          Образец обновляется сразу. Подключение реального TTF — макет.
        </p>

        <div className="lh-preview-stage canvas-dots" aria-live="polite">
          <p className="lh-preview-text">{text.trim() || font.sample}</p>
        </div>

        <section className="lh-drawer-block" aria-labelledby={`${titleId}-lang`}>
          <h3 id={`${titleId}-lang`} className="lh-drawer-section">
            Языки ({font.languages.length})
          </h3>
          <ul className="lh-lang-list">
            {font.languages.map((lang) => (
              <li key={lang}>{lang}</li>
            ))}
          </ul>
        </section>

        <section className="lh-drawer-block" aria-labelledby={`${titleId}-styles`}>
          <h3 id={`${titleId}-styles`} className="lh-drawer-section">
            Начертания
          </h3>
          <div className="lh-card-tags">
            {font.styles.map((s) => (
              <span key={s} className="lh-tag">
                {s}
              </span>
            ))}
            {font.axes?.map((a) => (
              <span key={a} className="lh-pill">
                ось {a}
              </span>
            ))}
          </div>
        </section>

        <footer className="lh-drawer-foot">
          <button
            type="button"
            className="ds-secondary ds-focus"
            aria-pressed={favorited}
            onClick={() => onToggleFavorite(font.id)}
          >
            {favorited ? "Убрать из избранного" : "В избранное"}
          </button>
          <button
            type="button"
            className="ds-primary ds-focus"
            onClick={() => onOpenEditor(font.id)}
          >
            Открыть в редакторе
          </button>
        </footer>
      </aside>
    </div>
  );
}
