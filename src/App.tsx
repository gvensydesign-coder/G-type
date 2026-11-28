import { BrowserRouter, Navigate, Route, Routes } from "react-router-dom";
import { Shell } from "./components/Shell";
import { LabWorkspace } from "./components/LabWorkspace";
import { LibraryHub } from "./components/LibraryHub";
import { AppStateProvider } from "./state/AppState";
import Home from "./pages/Home";
import Library from "./pages/Library";
import Favorites from "./pages/Favorites";
import Editor from "./pages/Editor";
import Check from "./pages/Check";
import Kerning from "./pages/Kerning";
import Compare from "./pages/Compare";
import Tester from "./pages/Tester";
import Lab from "./pages/Lab";
import Community from "./pages/Community";
import Profile from "./pages/Profile";

/**
 * IA v3 — primary rail: Главная · Библиотека · Лаборатория · Сообщество.
 * Nested: favorites under library; editor tools under lab/work; profile under /me (Главная).
 * Legacy flat paths redirect so module links keep working.
 */
export default function App() {
  return (
    <AppStateProvider>
      <BrowserRouter>
        <Routes>
          <Route element={<Shell />}>
            <Route index element={<Home />} />
            {/* Profile lives under Главная (not rail) — drafts / author / backup */}
            <Route path="me" element={<Profile />} />

            <Route path="library" element={<LibraryHub />}>
              <Route index element={<Library />} />
              <Route path="favorites" element={<Favorites />} />
            </Route>

            <Route path="lab" element={<Lab />} />
            <Route path="lab/work" element={<LabWorkspace />}>
              <Route index element={<Navigate to="editor" replace />} />
              <Route path="editor" element={<Editor />} />
              <Route path="check" element={<Check />} />
              <Route path="kerning" element={<Kerning />} />
              <Route path="compare" element={<Compare />} />
              <Route path="tester" element={<Tester />} />
            </Route>

            <Route path="community" element={<Community />} />

            {/* Legacy redirects — preserve deep links from modules */}
            <Route path="favorites" element={<Navigate to="/library/favorites" replace />} />
            <Route path="profile" element={<Navigate to="/me" replace />} />
            <Route path="editor" element={<Navigate to="/lab/work/editor" replace />} />
            <Route path="check" element={<Navigate to="/lab/work/check" replace />} />
            <Route path="kerning" element={<Navigate to="/lab/work/kerning" replace />} />
            <Route path="compare" element={<Navigate to="/lab/work/compare" replace />} />
            <Route path="tester" element={<Navigate to="/lab/work/tester" replace />} />

            <Route path="*" element={<Navigate to="/" replace />} />
          </Route>
        </Routes>
      </BrowserRouter>
    </AppStateProvider>
  );
}
