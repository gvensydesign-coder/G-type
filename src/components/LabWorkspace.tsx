import {
  type ReactNode,
  useCallback,
  useState,
} from "react";
import { NavLink, Outlet, Link, useLocation } from "react-router-dom";
import {
  CheckSquare,
  Columns2,
  MoveHorizontal,
  PenTool,
  Save,
  Type,
  Beaker,
} from "lucide-react";
import { useActiveFamily, useAppState } from "../state/AppState";
import "./LabWorkspace.css";

const TOOLS = [
  { to: "/lab/work/editor", label: "Редактор", icon: PenTool },
  { to: "/lab/work/check", label: "Проверка", icon: CheckSquare },
  { to: "/lab/work/kerning", label: "Кернинг", icon: MoveHorizontal },
  { to: "/lab/work/compare", label: "Сравнение", icon: Columns2 },
  { to: "/lab/work/tester", label: "Тестер", icon: Type },
] as const;

export type LabWorkOutletContext = {
  setBarChrome: (node: ReactNode) => void;
};

/** Nested work tools under Лаборатория — not in primary rail. */
export function LabWorkspace() {
  const family = useActiveFamily();
  const { saveDraft } = useAppState();
  const location = useLocation();
  const isEditor = location.pathname.includes("/lab/work/editor");
  const [barChrome, setBarChromeState] = useState<ReactNode>(null);
  const setBarChrome = useCallback((node: ReactNode) => {
    setBarChromeState(node);
  }, []);

  return (
    <div className="lab-work">
      <div className="lab-work-bar">
        <div className="lab-work-intro">
          <Link to="/lab" className="lab-work-crumb ds-focus">
            <Beaker size={14} strokeWidth={1.65} aria-hidden />
            Сценарии
          </Link>
          <span className="lab-work-sep" aria-hidden>
            /
          </span>
          <span className="lab-work-family">{family.name}</span>
        </div>
        <div className="lab-work-actions">
          {barChrome ? (
            <div className="lab-work-bar-chrome">{barChrome}</div>
          ) : null}
          <nav
            className="lab-work-tabs lab-work-tabs-icons"
            aria-label="Инструменты шрифта"
          >
            {TOOLS.map(({ to, label, icon: Icon }) => (
              <NavLink
                key={to}
                to={to}
                className={({ isActive }) =>
                  `ds-focus${isActive ? " active" : ""}`
                }
                aria-label={label}
                title={label}
              >
                <Icon size={16} strokeWidth={1.65} aria-hidden />
              </NavLink>
            ))}
          </nav>
          {isEditor && (
            <button
              type="button"
              className="lab-work-draft ds-quiet ds-focus"
              onClick={() => saveDraft(`${family.name} — правка`)}
              title="Сохранить черновик"
            >
              <Save size={16} strokeWidth={1.65} />
              <span className="lab-work-draft-label">Черновик</span>
            </button>
          )}
        </div>
      </div>
      <div className="lab-work-body">
        <Outlet context={{ setBarChrome } satisfies LabWorkOutletContext} />
      </div>
    </div>
  );
}
