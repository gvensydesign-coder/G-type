import { NavLink, Outlet } from "react-router-dom";
import { Heart, Library } from "lucide-react";
import { useAppState } from "../state/AppState";
import "./LibraryHub.css";

/** Библиотека hub: catalog + nested favorites (not in primary rail). */
export function LibraryHub() {
  const { favorites } = useAppState();

  return (
    <div className="lib-hub">
      <header className="lib-hub-head">
        <div>
          <h1 className="lib-hub-title">Библиотека</h1>
          <p className="lib-hub-desc">
            19 гарнитур, поиск, подборки и избранное.
          </p>
        </div>
        <nav className="lib-hub-tabs" aria-label="Разделы библиотеки">
          <NavLink
            to="/library"
            end
            className={({ isActive }) => `ds-focus${isActive ? " active" : ""}`}
          >
            <Library size={14} strokeWidth={1.65} aria-hidden />
            Каталог
          </NavLink>
          <NavLink
            to="/library/favorites"
            className={({ isActive }) => `ds-focus${isActive ? " active" : ""}`}
          >
            <Heart size={14} strokeWidth={1.65} aria-hidden />
            Избранное
            {favorites.length > 0 ? ` · ${favorites.length}` : ""}
          </NavLink>
        </nav>
      </header>
      <Outlet />
    </div>
  );
}
