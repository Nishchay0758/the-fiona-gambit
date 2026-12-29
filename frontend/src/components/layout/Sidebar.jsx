import { NavLink } from "react-router-dom";
import {
  House,
  ChessKnight,
  FileUp,
  LayoutGrid,
  BookOpen,
  Bookmark,
  Crown,
} from "lucide-react";

const navigation = [
  { label: "Home", path: "/", icon: House },
  { label: "Game Study", path: "/study", icon: ChessKnight },
  { label: "Import Game", path: "/import", icon: FileUp },
  { label: "Board Editor", path: "/editor", icon: LayoutGrid },
  { label: "Saved Library", path: "/library", icon: Bookmark },
  { label: "Opening Explorer", path: "/explorer", icon: BookOpen },
];

export default function Sidebar({ collapsed = false }) {
  return (
    <aside
      className={`sidebar ${
        collapsed ? "sidebar-collapsed" : "sidebar-expanded"
      }`}
      aria-label="Main navigation"
    >
      <div className="sidebar-brand">
        <div
          className="brand-icon"
          title="The Fiona Gambit"
        >
          <Crown size={23} />
        </div>

        {!collapsed && (
          <div className="sidebar-brand-text">
            <h1>THE FIONA</h1>
            <span>GAMBIT</span>
          </div>
        )}
      </div>

      {!collapsed && (
        <div className="sidebar-label">WORKSPACE</div>
      )}

      <nav className="sidebar-nav">
        {navigation.map(({ label, path, icon: Icon }) => (
          <NavLink
            key={path}
            to={path}
            end={path === "/"}
            title={label}
            aria-label={label}
            className={({ isActive }) =>
              `nav-link ${isActive ? "active" : ""}`
            }
          >
            <Icon size={20} strokeWidth={1.8} />

            {!collapsed && (
              <span className="nav-link-label">{label}</span>
            )}
          </NavLink>
        ))}
      </nav>

      <div className="sidebar-bottom">
        <div
          className="sidebar-engine"
          title="Stockfish Engine — Analysis workstation"
        >
          <span className="engine-indicator" />

          {!collapsed && (
            <div>
              <strong>Stockfish Engine</strong>
              <span>Analysis workstation</span>
            </div>
          )}
        </div>

        {!collapsed && (
          <>
            <p>THINK DEEPER. PLAY BOLDER.</p>
            <span className="sidebar-version">VERSION 3.0</span>
          </>
        )}
      </div>
    </aside>
  );
}