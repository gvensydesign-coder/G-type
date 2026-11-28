import { useEffect, useState } from "react";
import { NavLink, Outlet, useLocation, useNavigate } from "react-router-dom";
import {
  Beaker,
  CheckSquare,
  Columns2,
  Heart,
  Home,
  Library,
  Menu,
  MoveHorizontal,
  PanelLeftClose,
  PanelLeftOpen,
  PenTool,
  Type,
  Users,
  X,
} from "lucide-react";
import { loadJson, saveJson } from "../lib/storage";
import { useAppState, useActiveFamily } from "../state/AppState";
import "./Shell.css";

type NavChild = { to: string; label: string; icon?: typeof Home; end?: boolean };

const NAV: {
  to: string;
  label: string;
  icon: typeof Home;
  match: (p: string) => boolean;
  children?: NavChild[];
}[] = [
  {
    to: "/",
    label: "Главная",
    icon: Home,
    match: (p) => p === "/" || p === "/me",
  },
  {
    to: "/library",
    label: "Библиотека",
    icon: Library,
    match: (p) => p.startsWith("/library"),
    children: [
      { to: "/library", label: "Каталог", end: true },
      { to: "/library/favorites", label: "Избранное", icon: Heart },
    ],
  },
  {
    to: "/lab",
    label: "Лаборатория",
    icon: Beaker,
    match: (p) => p.startsWith("/lab"),
    children: [
      { to: "/lab", label: "Сценарии", end: true },
      { to: "/lab/work/editor", label: "Редактор", icon: PenTool },
      { to: "/lab/work/check", label: "Проверка", icon: CheckSquare },
      { to: "/lab/work/kerning", label: "Кернинг", icon: MoveHorizontal },
      { to: "/lab/work/compare", label: "Сравнение", icon: Columns2 },
      { to: "/lab/work/tester", label: "Тестер", icon: Type },
    ],
  },
  {
    to: "/community",
    label: "Сообщество",
    icon: Users,
    match: (p) => p.startsWith("/community"),
  },
];

export function Shell() {
  const {
    saveStatus,
    saveError,
    dirty,
    favorites,
    restoreOffer,
    acceptRestore,
    dismissRestore,
  } = useAppState();
  const family = useActiveFamily();
  const location = useLocation();
  const navigate = useNavigate();
  const [drawerOpen, setDrawerOpen] = useState(false);
  const [expanded, setExpanded] = useState(() =>
    loadJson<boolean>("railExpanded", false),
  );

  useEffect(() => {
    saveJson("railExpanded", expanded);
  }, [expanded]);

  useEffect(() => {
    setDrawerOpen(false);
  }, [location.pathname]);

  const activeSection = NAV.find((n) => n.match(location.pathname));
  const sideKids =
    expanded && activeSection?.children ? activeSection : null;

  const childActive = (child: NavChild) =>
    child.end
      ? location.pathname === child.to
      : location.pathname === child.to ||
        (child.to !== "/lab" &&
          child.to !== "/library" &&
          location.pathname.startsWith(child.to));

  const renderChildLink = (child: NavChild, onNavigate?: () => void) => {
    const ChildIcon = child.icon;
    return (
      <NavLink
        to={child.to}
        end={child.end}
        className={`shell-nav-child ds-focus${childActive(child) ? " is-current" : ""}`}
        onClick={onNavigate}
      >
        {ChildIcon && <ChildIcon size={14} strokeWidth={1.65} aria-hidden />}
        <span>{child.label}</span>
        {child.to.includes("favorites") && favorites.length > 0 && (
          <span className="shell-nav-badge">{favorites.length}</span>
        )}
      </NavLink>
    );
  };

  const renderNav = (forDrawer = false) => (
    <nav className="shell-nav" aria-label="Основные разделы">
      {NAV.map(({ to, label, icon: Icon, match, children }) => {
        const active = match(location.pathname);
        /* Drawer keeps inline kids; desktop expanded uses side column */
        const showKids = forDrawer && children && active;
        return (
          <div key={to} className={`shell-nav-block${active ? " is-active" : ""}`}>
            <NavLink
              to={to}
              end={to === "/"}
              className={`shell-nav-btn ds-focus${active ? " is-current" : ""}`}
              aria-label={label}
              aria-current={active ? "page" : undefined}
              title={label}
              onClick={() => setDrawerOpen(false)}
            >
              <span className="shell-nav-icon" aria-hidden>
                <Icon size={20} strokeWidth={1.65} />
              </span>
              <span className="shell-nav-label">{label}</span>
            </NavLink>
            {showKids && (
              <ul className="shell-nav-children" aria-label={`${label}: подразделы`}>
                {children.map((child) => (
                  <li key={child.to}>
                    {renderChildLink(child, () => setDrawerOpen(false))}
                  </li>
                ))}
              </ul>
            )}
          </div>
        );
      })}
    </nav>
  );

  return (
    <div
      className={`shell${expanded ? " is-expanded" : " is-collapsed"}${
        sideKids ? " has-side-kids" : ""
      }`}
    >
      <aside className="shell-rail ds-glass" aria-label="Навигация">
        <div className="shell-rail-top">
          <div className="shell-brand" title="G-type" aria-hidden>
            <BrandMark />
          </div>
          <button
            type="button"
            className="shell-collapse-btn ds-focus"
            aria-label={expanded ? "Свернуть меню" : "Развернуть меню"}
            aria-expanded={expanded}
            onClick={() => setExpanded((v) => !v)}
          >
            {expanded ? (
              <PanelLeftClose size={18} strokeWidth={1.65} />
            ) : (
              <PanelLeftOpen size={18} strokeWidth={1.65} />
            )}
          </button>
        </div>
        {expanded && <p className="shell-rail-heading">Меню</p>}
        <div className="shell-rail-body">
          {renderNav(false)}
          {sideKids?.children && (
            <ul
              className="shell-nav-side"
              aria-label={`${sideKids.label}: подразделы`}
            >
              <li className="shell-nav-side-label" aria-hidden>
                {sideKids.label}
              </li>
              {sideKids.children.map((child) => (
                <li key={child.to}>{renderChildLink(child)}</li>
              ))}
            </ul>
          )}
        </div>
        <div className="shell-rail-foot">
          <div className="shell-status" aria-live="polite">
            <span className="shell-family" title="Активная гарнитура">
              {family.name}
            </span>
            {dirty && <span className="shell-dirty">Изменено</span>}
            <span className="shell-save" data-status={saveStatus}>
              {saveStatus === "saving"
                ? "…"
                : saveStatus === "saved"
                  ? "Сохранено"
                  : saveStatus === "error"
                    ? "Ошибка"
                    : ""}
            </span>
          </div>
        </div>
      </aside>

      {drawerOpen && (
        <div
          className="shell-drawer-backdrop"
          onClick={() => setDrawerOpen(false)}
        />
      )}
      <aside
        className={`shell-drawer ds-glass${drawerOpen ? " is-open" : ""}`}
        aria-hidden={!drawerOpen}
        aria-label="Меню разделов"
      >
        <div className="shell-drawer-head">
          <span className="shell-drawer-title">Меню</span>
          <button
            type="button"
            className="ds-quiet ds-focus"
            aria-label="Закрыть меню"
            onClick={() => setDrawerOpen(false)}
          >
            <X size={18} />
          </button>
        </div>
        {renderNav(true)}
      </aside>

      <div className="shell-main">
        <div className="shell-mobile-bar ds-glass">
          <button
            type="button"
            className="shell-menu-btn ds-focus"
            aria-label="Открыть меню"
            onClick={() => setDrawerOpen(true)}
          >
            <Menu size={20} strokeWidth={1.65} />
          </button>
          <span className="shell-mobile-brand">G-type</span>
          <span className="shell-family">{family.name}</span>
        </div>

        {saveError && (
          <div className="shell-banner shell-banner-error" role="alert">
            {saveError}
          </div>
        )}
        {restoreOffer && (
          <div className="shell-banner shell-banner-restore ds-glass" role="status">
            <span>
              Есть незавершённая работа «{restoreOffer.name}». Восстановить?
            </span>
            <div className="shell-banner-actions">
              <button
                type="button"
                className="ds-primary ds-focus"
                onClick={() => {
                  acceptRestore();
                  if (restoreOffer.route) navigate(restoreOffer.route);
                }}
              >
                Восстановить
              </button>
              <button
                type="button"
                className="ds-secondary ds-focus"
                onClick={() => dismissRestore(true)}
              >
                В черновики
              </button>
              <button
                type="button"
                className="ds-quiet ds-focus"
                onClick={() => dismissRestore(false)}
              >
                Отклонить
              </button>
            </div>
          </div>
        )}
        <main className="shell-content page-enter" key={location.pathname}>
          <Outlet />
        </main>
      </div>
    </div>
  );
}

function BrandMark() {
  return (
    <svg width="22" height="22" viewBox="0 0 28 28" aria-hidden>
      <path
        d="M14 3.2 16.8 10.2 24.2 11.1 18.7 16.2 20.3 23.5 14 19.8 7.7 23.5 9.3 16.2 3.8 11.1 11.2 10.2Z"
        fill="currentColor"
      />
    </svg>
  );
}
