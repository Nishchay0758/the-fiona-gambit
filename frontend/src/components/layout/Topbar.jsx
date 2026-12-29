import { useLocation } from "react-router-dom";
import {
  Settings2,
  PanelLeftClose,
  PanelLeftOpen,
} from "lucide-react";

const pageNames = {
  "/": "Dashboard",
  "/study": "Game Study",
  "/import": "Import Game",
  "/reports": "Game Reports",
  "/explorer": "Opening Explorer",
};

export default function Topbar({
  sidebarOpen,
  onToggleSidebar,
  onOpenBackgroundStudio,
}) {
  const location = useLocation();
  const title = pageNames[location.pathname] || "The Fiona Gambit";

  return (
    <header className="topbar">
      <div className="topbar-left">
        <button
          className="sidebar-toggle"
          onClick={onToggleSidebar}
          title={sidebarOpen ? "Hide sidebar" : "Show sidebar"}
          aria-label={sidebarOpen ? "Hide sidebar" : "Show sidebar"}
          aria-expanded={sidebarOpen}
        >
          {sidebarOpen ? (
            <PanelLeftClose size={20} />
          ) : (
            <PanelLeftOpen size={20} />
          )}
        </button>

        <div>
          <span className="topbar-eyebrow">THE FIONA GAMBIT</span>
          <h2>{title}</h2>
        </div>
      </div>

      <div className="topbar-right">
        <div className="topbar-status">
          <span className="engine-indicator" />
          <span>ENGINE WORKSPACE</span>
        </div>

        <button
          className="topbar-icon"
          onClick={onOpenBackgroundStudio}
          title="Background Studio"
          aria-label="Open Background Studio"
        >
          <Settings2 size={19} />
        </button>
      </div>
    </header>
  );
}