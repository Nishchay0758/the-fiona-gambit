import { Link } from "react-router-dom";
import {
  ChessKnight,
  FileUp,
  LayoutGrid,
  BookOpen,
  ArrowUpRight,
} from "lucide-react";

const sections = [
  {
    title: "Game Study",
    description:
      "Play chess, explore positions and analyse your moves with Stockfish.",
    path: "/study",
    icon: ChessKnight,
    number: "01",
  },
  {
    title: "Import Game",
    description:
      "Import PGN games and review your decisions move by move.",
    path: "/import",
    icon: FileUp,
    number: "02",
  },
  {
    title: "Board Editor",
    description:
      "Create custom chess positions and send them directly for analysis.",
    path: "/editor",
    icon: LayoutGrid,
    number: "03",
  },
  {
    title: "Opening Explorer",
    description:
      "Discover opening variations, ECO codes and established chess theory.",
    path: "/explorer",
    icon: BookOpen,
    number: "04",
  },
];

export default function Home() {
  return (
    <div className="page-content home-page">
      <section className="workspace-section home-workspace-section">
        <div className="section-heading">
          <div>
            <span className="section-eyebrow">YOUR WORKSPACE</span>
            <h2>Explore your chess studio</h2>
          </div>

          <span className="section-count">04 MODULES</span>
        </div>

        <div className="feature-grid">
          {sections.map(
            ({ title, description, path, icon: Icon, number }) => (
              <Link
                to={path}
                className="feature-card"
                key={title}
              >
                <div className="feature-card-top">
                  <span className="feature-number">{number}</span>
                  <Icon size={23} strokeWidth={1.7} />
                </div>

                <div>
                  <h3>{title}</h3>
                  <p>{description}</p>
                </div>

                <div className="feature-card-footer">
                  <span>OPEN MODULE</span>
                  <ArrowUpRight size={17} />
                </div>
              </Link>
            )
          )}
        </div>
      </section>
    </div>
  );
}