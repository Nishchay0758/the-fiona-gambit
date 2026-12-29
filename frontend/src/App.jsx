import { useState } from "react";
import { BrowserRouter, Routes, Route, Outlet } from "react-router-dom";

import Sidebar from "./components/layout/Sidebar";
import Topbar from "./components/layout/Topbar";
import BackgroundStudio, {
  BackgroundProvider,
  useBackgroundStudio,
} from "./components/layout/BackgroundStudio";

import Home from "./pages/Home";
import GameStudy from "./pages/GameStudy";
import ImportGame from "./pages/ImportGame";
import GameReports from "./pages/GameReports";
import OpeningExplorer from "./pages/OpeningExplorer";
import BoardEditor from "./pages/BoardEditor";
import AnalysisBoard from "./pages/AnalysisBoard";
import SavedLibrary from "./pages/SavedLibrary";

import "./App.css";

function AppLayout() {
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const { setStudioOpen } = useBackgroundStudio();

  function toggleSidebar() {
    setSidebarOpen((previous) => !previous);
  }

  function openBackgroundStudio() {
    setStudioOpen(true);
  }

  return (
    <div
      className={`app-shell ${
        sidebarOpen ? "sidebar-open" : "sidebar-closed"
      }`}
    >
      <Sidebar collapsed={!sidebarOpen} />

      <main className="main-area">
        <Topbar
          sidebarOpen={sidebarOpen}
          onToggleSidebar={toggleSidebar}
          onOpenBackgroundStudio={openBackgroundStudio}
        />

        <div className="page-container">
          <Outlet />
        </div>

        <footer className="app-footer">
          THE FIONA GAMBIT <span>·</span> THINK DEEPER. PLAY BOLDER.
        </footer>
      </main>

      <BackgroundStudio />
    </div>
  );
}

export default function App() {
  return (
    <BackgroundProvider>
      <BrowserRouter>
        <Routes>
          <Route element={<AppLayout />}>
            <Route path="/" element={<Home />} />
            <Route path="/study" element={<GameStudy />} />
            <Route path="/import" element={<ImportGame />} />
            <Route path="/reports" element={<GameReports />} />
            <Route path="/editor" element={<BoardEditor />} />
            <Route path="/analysis" element={<AnalysisBoard />} />
            <Route path="/explorer" element={<OpeningExplorer />} />
            <Route path="/library" element={<SavedLibrary />} />
          </Route>
        </Routes>
      </BrowserRouter>
    </BackgroundProvider>
  );
}