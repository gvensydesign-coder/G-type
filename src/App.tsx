import { BrowserRouter, Navigate, Route, Routes } from "react-router-dom";
import { Shell } from "./components/Shell";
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

export default function App() {
  return (
    <AppStateProvider>
      <BrowserRouter>
        <Routes>
          <Route element={<Shell />}>
            <Route index element={<Home />} />
            <Route path="library" element={<Library />} />
            <Route path="favorites" element={<Favorites />} />
            <Route path="editor" element={<Editor />} />
            <Route path="check" element={<Check />} />
            <Route path="kerning" element={<Kerning />} />
            <Route path="compare" element={<Compare />} />
            <Route path="tester" element={<Tester />} />
            <Route path="lab" element={<Lab />} />
            <Route path="community" element={<Community />} />
            <Route path="profile" element={<Profile />} />
            <Route path="*" element={<Navigate to="/" replace />} />
          </Route>
        </Routes>
      </BrowserRouter>
    </AppStateProvider>
  );
}
