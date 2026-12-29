
import { useNavigate } from "react-router-dom";
import { Chess } from "chess.js";
import { FileUp } from "lucide-react";
import GameImportPanel from "../components/GameImportPanel";

export default function ImportGame() {
  const navigate = useNavigate();

  function importPGN(pgn) {
    const testGame = new Chess();
    testGame.loadPgn(pgn, { strict: false });

    if (testGame.history().length === 0) {
      throw new Error("This PGN does not contain any playable moves.");
    }

    navigate("/study", {
      state: {
        importRequest: {
          type: "pgn",
          content: pgn,
        },
      },
    });
  }

  function importFEN(fen) {
    // Validate the FEN before navigating.
    new Chess(fen);

    navigate("/study", {
      state: {
        importRequest: {
          type: "fen",
          content: fen,
        },
      },
    });
  }

  return (
    <div className="page-content import-game-page">
      <div className="page-intro">
        <span className="section-eyebrow">GAME REVIEW</span>
        <h1>Import a Game</h1>
        <p>
          Import a PGN game or load a FEN position into your
          personal analysis workstation.
        </p>
      </div>

      <section className="import-workspace">
        <div className="import-workspace-heading">
          <FileUp size={28} />
          <div>
            <h2>Game Import Workspace</h2>
            <p>Bring your games into The Fiona Gambit.</p>
          </div>
        </div>

        <GameImportPanel
          onImportPGN={importPGN}
          onImportFEN={importFEN}
        />
      </section>
    </div>
  );
}
