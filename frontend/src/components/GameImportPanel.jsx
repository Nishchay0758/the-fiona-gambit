
import { useState } from "react";

export default function GameImportPanel({
  onImportPGN,
  onImportFEN,
}) {
  const [mode, setMode] = useState("pgn");
  const [content, setContent] = useState("");
  const [error, setError] = useState("");

  function handleImport() {
    setError("");

    if (!content.trim()) {
      setError("Please paste a PGN or FEN first.");
      return;
    }

    try {
      if (mode === "pgn") {
        onImportPGN(content);
      } else {
        onImportFEN(content.trim());
      }

      setContent("");
    } catch (err) {
      setError(err.message || "Import failed.");
    }
  }

  return (
    <div className="game-import-panel">
      <div className="move-history-heading">
        <span>IMPORT GAME</span>
        <span>PGN / FEN</span>
      </div>

      <div className="import-tabs">
        <button
          className={mode === "pgn" ? "active-move" : ""}
          onClick={() => {
            setMode("pgn");
            setError("");
          }}
        >
          PGN Game
        </button>

        <button
          className={mode === "fen" ? "active-move" : ""}
          onClick={() => {
            setMode("fen");
            setError("");
          }}
        >
          FEN Position
        </button>
      </div>

      <textarea
        value={content}
        onChange={(event) => {
          setContent(event.target.value);
          setError("");
        }}
        placeholder={
          mode === "pgn"
            ? "Paste your complete Chess.com or Lichess PGN here..."
            : "Paste your FEN position here..."
        }
        rows={mode === "pgn" ? 7 : 3}
      />

      {error && (
        <p className="import-error">
          {error}
        </p>
      )}

      <button
        className="import-game-button"
        onClick={handleImport}
        disabled={!content.trim()}
      >
        {mode === "pgn" ? "Import Game" : "Load Position"}
      </button>

      <p className="import-help">
        PGN imports the complete game. FEN loads a single
        position without its previous move history.
      </p>
    </div>
  );
}
