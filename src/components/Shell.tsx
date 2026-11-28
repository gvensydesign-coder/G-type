import { NavLink, Outlet, useLocation } from "react-router-dom";
import {
  Beaker,
  BookOpen,
  CheckSquare,
  Columns2,
  Heart,
  Home,
  Library,
  MoveHorizontal,
  PenTool,
  Type,
  User,
  Users,
} from "lucide-react";
import { useAppState, useActiveFamily } from "../state/AppState";
import "./Shell.css";

const NAV: {
  to: string;
  label: string;
  icon: typeof Home;
  end?: boolean;
}[] = [
  { to: "/", label: "Главная", icon: Home, end: true },
  { to: "/library", label: "Библиотека", icon: Library },
  { to: "/favorites", label: "Избранное", icon: Heart },
  { to: "/editor", label: "Редактор", icon: PenTool },
  { to: "/check", label: "Проверка", icon: CheckSquare },
  { to: "/kerning", label: "Кернинг", icon: MoveHorizontal },
  { to: "/compare", label: "Сравнение", icon: Columns2 },
  { to: "/tester", label: "Тестер", icon: Type },
  { to: "/lab", label: "Лаборатория", icon: Beaker },
  { to: "/community", label: "Сообщество", icon: Users },
  { to: "/profile", label: "Профиль", icon: User },
];

export function Shell() {
  const { saveStatus } = useAppState();
  const family = useActiveFamily();
  const location = useLocation();

  const section =
    NAV.find((n) =>
      n.end ? location.pathname === "/" : location.pathname.startsWith(n.to),
    )?.label ?? "G-type";

  return (
    <div className="shell">
      <aside className="shell-rail" aria-label="Разделы">
        <div className="shell-brand" title="G-type">
          <BrandMark />
          <span className="shell-brand-text">G</span>
        </div>
        <nav className="shell-nav">
          {NAV.map(({ to, label, icon: Icon, end }) => (
            <NavLink
              key={to}
              to={to}
              end={end}
              className={({ isActive }) =>
                `shell-nav-btn ds-focus${isActive ? " is-current" : ""}`
              }
              aria-label={label}
              title={label}
            >
              <Icon size={20} strokeWidth={1.65} aria-hidden />
              {to === "/community" && <span className="shell-dot" aria-hidden />}
            </NavLink>
          ))}
        </nav>
        <div className="shell-rail-foot">
          <NavLink
            to="/community"
            className="shell-help ds-focus"
            aria-label="Уроки и справка"
            title="Уроки"
          >
            <BookOpen size={18} strokeWidth={1.65} />
          </NavLink>
        </div>
      </aside>

      <div className="shell-main">
        <header className="shell-top">
          <div className="shell-top-left">
            <p className="shell-kicker">G-type</p>
            <h1 className="shell-title">{section}</h1>
          </div>
          <div className="shell-top-right">
            <span className="shell-family" title="Активная гарнитура">
              {family.name}
            </span>
            <span
              className="shell-save"
              aria-live="polite"
              data-status={saveStatus}
            >
              {saveStatus === "saving"
                ? "Сохраняем…"
                : saveStatus === "saved"
                  ? "Сохранено"
                  : ""}
            </span>
          </div>
        </header>
        <main className="shell-content page-enter" key={location.pathname}>
          <Outlet />
        </main>
      </div>
    </div>
  );
}

function BrandMark() {
  return (
    <svg width="28" height="28" viewBox="0 0 28 28" aria-hidden>
      <path
        d="M14 3.2 16.8 10.2 24.2 11.1 18.7 16.2 20.3 23.5 14 19.8 7.7 23.5 9.3 16.2 3.8 11.1 11.2 10.2Z"
        fill="currentColor"
      />
    </svg>
  );
}
