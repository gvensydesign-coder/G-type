import { Link, useNavigate } from "react-router-dom";
import { Heart } from "lucide-react";
import { FONT_CATALOG } from "../../data/fonts";
import { useAppState } from "../../state/AppState";
import { PageHeader, RealTag } from "../../components/ui";
import { FontCard } from "./FontCard";
import { PreviewDrawer } from "./PreviewDrawer";
import { useState } from "react";
import type { FontFamily } from "../../data/fonts";
import "./library-home.css";

export function FavoritesPage() {
  const navigate = useNavigate();
  const { favorites, toggleFavorite, openFamily } = useAppState();
  const [preview, setPreview] = useState<FontFamily | null>(null);

  const list = favorites
    .map((id) => FONT_CATALOG.find((f) => f.id === id))
    .filter((f): f is FontFamily => Boolean(f));

  const openInEditor = (id: string) => {
    openFamily(id);
    navigate("/editor");
  };

  return (
    <div className="lh-favorites">
      <PageHeader
        title="Избранное"
        description="Сохранённые гарнитуры. Список переживает перезагрузку браузера."
        actions={<RealTag>localStorage</RealTag>}
      />

      {list.length === 0 ? (
        <div className="lh-empty ds-panel lh-empty-wide">
          <Heart size={24} strokeWidth={1.65} aria-hidden />
          <h3 className="lh-empty-title">Пока пусто</h3>
          <p>
            Добавьте шрифт из библиотеки — сердце на карточке или действие в
            предпросмотре. Отсюда можно сразу открыть редактор или убрать из
            избранного.
          </p>
          <div className="lh-empty-actions">
            <Link to="/library" className="ds-primary ds-focus">
              Открыть библиотеку
            </Link>
            <Link to="/lab" className="ds-outline ds-focus">
              Создать свой шрифт
            </Link>
          </div>
        </div>
      ) : (
        <>
          <p className="lh-result-count" aria-live="polite">
            {list.length}{" "}
            {list.length === 1
              ? "гарнитура"
              : list.length < 5
                ? "гарнитуры"
                : "гарнитур"}
          </p>
          <div className="lh-grid">
            {list.map((font) => (
              <FontCard
                key={font.id}
                font={font}
                favorited
                onToggleFavorite={toggleFavorite}
                onOpen={openInEditor}
                onPreview={setPreview}
              />
            ))}
          </div>
        </>
      )}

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

export default FavoritesPage;
