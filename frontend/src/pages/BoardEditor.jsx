import { useMemo, useState } from "react";
import { useNavigate } from "react-router-dom";
import { Chess } from "chess.js";
import {
  RotateCcw,
  Trash2,
  FlipHorizontal2,
  Move,
  Eraser,
  Copy,
  Crown,
  Sparkles,
} from "lucide-react";

import "./BoardEditor.css";
import ChessPiece from "../shared/ChessPiece";

const FILES = ["a", "b", "c", "d", "e", "f", "g", "h"];

const PIECES = [
  { type: "k", name: "King", symbol: "♔", black: "♚" },
  { type: "q", name: "Queen", symbol: "♕", black: "♛" },
  { type: "r", name: "Rook", symbol: "♖", black: "♜" },
  { type: "b", name: "Bishop", symbol: "♗", black: "♝" },
  { type: "n", name: "Knight", symbol: "♘", black: "♞" },
  { type: "p", name: "Pawn", symbol: "♙", black: "♟" },
];

function getStartingPieces() {
  const game = new Chess();
  const pieces = {};

  game.board().forEach((rank, rowIndex) => {
    rank.forEach((piece, fileIndex) => {
      if (!piece) return;

      const square = `${FILES[fileIndex]}${8 - rowIndex}`;

      pieces[square] =
        piece.color + piece.type.toUpperCase();
    });
  });

  return pieces;
}

function createFen(pieces, turn) {
  const ranks = [];

  for (let rank = 8; rank >= 1; rank--) {
    let fenRank = "";
    let emptySquares = 0;

    for (const file of FILES) {
      const piece = pieces[`${file}${rank}`];

      if (!piece) {
        emptySquares++;
        continue;
      }

      if (emptySquares > 0) {
        fenRank += emptySquares;
        emptySquares = 0;
      }

      const color = piece[0];
      const type = piece[1].toLowerCase();

      fenRank +=
        color === "w" ? type.toUpperCase() : type;
    }

    if (emptySquares > 0) {
      fenRank += emptySquares;
    }

    ranks.push(fenRank);
  }

  return `${ranks.join("/")} ${turn} - - 0 1`;
}

export default function BoardEditor() {
  const navigate = useNavigate();

  const [pieces, setPieces] = useState(getStartingPieces);
  const [turn, setTurn] = useState("w");
  const [boardFlipped, setBoardFlipped] = useState(false);

  const [tool, setTool] = useState("place");
  const [pieceColor, setPieceColor] = useState("w");
  const [pieceType, setPieceType] = useState("p");

  const [selectedSquare, setSelectedSquare] = useState(null);
  const [draggedSquare, setDraggedSquare] = useState(null);
  const [error, setError] = useState("");
  const [message, setMessage] = useState(
    "Choose a piece or move an existing piece."
  );

  const selectedPiece = useMemo(
    () => pieceColor + pieceType.toUpperCase(),
    [pieceColor, pieceType]
  );

  const fen = useMemo(
    () => createFen(pieces, turn),
    [pieces, turn]
  );

  const displayedRanks = boardFlipped
    ? [1, 2, 3, 4, 5, 6, 7, 8]
    : [8, 7, 6, 5, 4, 3, 2, 1];

  const displayedFiles = boardFlipped
    ? [...FILES].reverse()
    : FILES;

  function clearSelection() {
    setSelectedSquare(null);
    setDraggedSquare(null);
  }

  function updateSquare(square, piece) {
    setPieces((current) => {
      const updated = { ...current };

      if (piece) {
        updated[square] = piece;
      } else {
        delete updated[square];
      }

      return updated;
    });

    setError("");
  }

  function handleSquareClick(square) {
    setError("");

    if (tool === "erase") {
      updateSquare(square, null);
      clearSelection();
      setMessage(`Removed the piece from ${square}.`);
      return;
    }

    if (tool === "place") {
      updateSquare(square, selectedPiece);
      setMessage(
        `Placed ${pieceColor === "w" ? "White" : "Black"} ${
          PIECES.find((piece) => piece.type === pieceType)?.name
        } on ${square}.`
      );
      return;
    }

    if (tool === "move") {
      if (!selectedSquare) {
        if (!pieces[square]) {
          setMessage("Select a square containing a piece first.");
          return;
        }

        setSelectedSquare(square);
        setMessage(`Selected ${square}. Choose its destination.`);
        return;
      }

      if (selectedSquare === square) {
        clearSelection();
        return;
      }

      const movingPiece = pieces[selectedSquare];

      setPieces((current) => {
        const updated = { ...current };

        delete updated[selectedSquare];
        updated[square] = movingPiece;

        return updated;
      });

      clearSelection();
      setMessage(`Moved the piece to ${square}.`);
    }
  }

  function handleDragStart(event, square) {
    if (tool !== "move") {
      event.preventDefault();
      return;
    }

    setDraggedSquare(square);
    event.dataTransfer.effectAllowed = "move";
    event.dataTransfer.setData("text/plain", square);
  }

  function handleDrop(event, targetSquare) {
    event.preventDefault();

    if (tool === "erase") {
      updateSquare(targetSquare, null);
      return;
    }

    if (tool === "place") {
      updateSquare(targetSquare, selectedPiece);
      setMessage(`Placed a piece on ${targetSquare}.`);
      return;
    }

    const sourceSquare =
      event.dataTransfer.getData("text/plain") ||
      draggedSquare;

    if (!sourceSquare || sourceSquare === targetSquare) {
      clearSelection();
      return;
    }

    const movingPiece = pieces[sourceSquare];

    if (!movingPiece) return;

    setPieces((current) => {
      const updated = { ...current };

      delete updated[sourceSquare];
      updated[targetSquare] = movingPiece;

      return updated;
    });

    clearSelection();
    setMessage(`Moved the piece to ${targetSquare}.`);
  }

  function resetBoard() {
    setPieces(getStartingPieces());
    setTurn("w");
    setTool("place");
    setSelectedSquare(null);
    setDraggedSquare(null);
    setError("");
    setMessage("Starting position restored.");
  }

  function clearBoard() {
    setPieces({});
    setSelectedSquare(null);
    setDraggedSquare(null);
    setError("");
    setMessage("Board cleared. Place your pieces.");
  }

  function flipBoard() {
    setBoardFlipped((current) => !current);
  }

  async function copyFen() {
    try {
      await navigator.clipboard.writeText(fen);
      setMessage("FEN copied to clipboard.");
    } catch {
      setError("Unable to copy FEN. You can select and copy it manually.");
    }
  }

  function analyzePosition() {
    setError("");

    const whiteKings = Object.values(pieces).filter(
      (piece) => piece === "wK"
    ).length;

    const blackKings = Object.values(pieces).filter(
      (piece) => piece === "bK"
    ).length;

    if (whiteKings !== 1 || blackKings !== 1) {
      setError(
        "A valid analysis position needs exactly one White king and one Black king."
      );
      return;
    }

    try {
      const position = new Chess(fen);

      navigate("/analysis", {
        state: {
          fen: position.fen(),
          source: "board-editor",
        },
      });
    } catch (validationError) {
      setError(
        validationError.message ||
          "This position is not valid for chess analysis."
      );
    }
  }
  function openGameStudy() {
  setError("");

  const whiteKings = Object.values(pieces).filter(
    (piece) => piece === "wK"
  ).length;

  const blackKings = Object.values(pieces).filter(
    (piece) => piece === "bK"
  ).length;

  if (whiteKings !== 1 || blackKings !== 1) {
    setError(
      "A valid position needs exactly one White king and one Black king."
    );
    return;
  }

  try {
    const position = new Chess(fen);

    navigate("/study", {
      state: {
        importRequest: {
          type: "fen",
          content: position.fen(),
        },
      },
    });
  } catch (error) {
    setError(error.message || "Unable to load this position.");
  }
}

  // RENDER SHARED MARBLE CHESS PIECES
function renderPiece(square) {
  const piece = pieces[square];

  if (!piece) return null;

  const color = piece[0];
  const type = piece[1].toLowerCase();

  return (
    <span
      className={`editor-piece ${
        color === "w"
          ? "editor-white-piece"
          : "editor-black-piece"
      }`}
      draggable={tool === "move"}
      onDragStart={(event) =>
        handleDragStart(event, square)
      }
      onDragEnd={() => setDraggedSquare(null)}
    >
      <ChessPiece piece={{ color, type }} />
    </span>
  );
}

  return (
    <div className="page-content board-editor-page">

      <div className="board-editor-heading">
        <div>
          <span className="section-eyebrow">
            POSITION CREATION · ANALYSIS WORKSPACE
          </span>

          <h1>Board Editor</h1>

          <p>
            Build any chess position and send it directly to
            the analysis board.
          </p>
        </div>

        <div className="board-editor-status">
          <span className="editor-status-dot" />
          Position Editor
        </div>
      </div>

      <div className="board-editor-workspace">

        {/* LEFT: CHESSBOARD */}

        <section className="editor-board-panel">

          <div className="editor-board-topbar">
            <div>
              <span className="editor-eyebrow">THE FIONA GAMBIT</span>
              <strong>Position Setup</strong>
            </div>

            <span className="editor-turn-label">
              {turn === "w" ? "White to move" : "Black to move"}
            </span>
          </div>

          <div className="editor-board-layout">

            <div className="editor-board-evaluation">
              <span>B</span>
              <div className="editor-empty-evaluation" />
              <span>W</span>
            </div>

            <div className="editor-chess-board">
              {displayedRanks.flatMap((rank, rowIndex) =>
                displayedFiles.map((file, fileIndex) => {
                  const square = `${file}${rank}`;
                  const piece = pieces[square];

                  const light =
                    (FILES.indexOf(file) + (8 - rank)) % 2 === 0;

                  const isSelected = selectedSquare === square;

                  return (
                    <button
                      key={square}
                      type="button"
                      className={`editor-square ${
                        light ? "editor-light-square" : "editor-dark-square"
                      } ${isSelected ? "editor-selected-square" : ""}`}
                      onClick={() => handleSquareClick(square)}
                      onDragOver={(event) => event.preventDefault()}
                      onDrop={(event) => handleDrop(event, square)}
                      onContextMenu={(event) => {
                        event.preventDefault();
                        updateSquare(square, null);
                        clearSelection();
                      }}
                      aria-label={`${square}${piece ? `, ${piece}` : ""}`}
                    >
                      {piece && renderPiece(square)}

                      {fileIndex === 0 && (
                        <span className="editor-rank-coordinate">
                          {rank}
                        </span>
                      )}

                      {rowIndex === 7 && (
                        <span className="editor-file-coordinate">
                          {file}
                        </span>
                      )}
                    </button>
                  );
                })
              )}
            </div>

          </div>

          <div className="editor-board-controls">
            <button type="button" onClick={resetBoard}>
              <RotateCcw size={16} />
              Starting Position
            </button>

            <button type="button" onClick={clearBoard}>
              <Trash2 size={16} />
              Clear Board
            </button>

            <button type="button" onClick={flipBoard}>
              <FlipHorizontal2 size={16} />
              Flip Board
            </button>
          </div>

          <div className="editor-board-message">
            {message}
          </div>

        </section>

        {/* RIGHT: EDITING TOOLS */}

        <aside className="editor-tools-panel">

          <div className="editor-tools-heading">
            <span className="editor-eyebrow">EDIT POSITION</span>
            <h2>Board Tools</h2>
          </div>

          <div className="editor-tool-selector">

            <button
              type="button"
              className={tool === "place" ? "editor-tool-active" : ""}
              onClick={() => {
                setTool("place");
                clearSelection();
              }}
            >
              <Crown size={16} />
              Place
            </button>

            <button
              type="button"
              className={tool === "move" ? "editor-tool-active" : ""}
              onClick={() => {
                setTool("move");
                clearSelection();
              }}
            >
              <Move size={16} />
              Move
            </button>

            <button
              type="button"
              className={tool === "erase" ? "editor-tool-active" : ""}
              onClick={() => {
                setTool("erase");
                clearSelection();
              }}
            >
              <Eraser size={16} />
              Erase
            </button>

          </div>

          <div className="editor-tool-section">

            <span className="editor-section-label">
              PIECE COLOR
            </span>

            <div className="editor-color-selector">
              <button
                type="button"
                className={pieceColor === "w" ? "selected" : ""}
                onClick={() => {
                  setPieceColor("w");
                  setTool("place");
                  clearSelection();
                }}
              >
                ♔ White
              </button>

              <button
                type="button"
                className={pieceColor === "b" ? "selected" : ""}
                onClick={() => {
                  setPieceColor("b");
                  setTool("place");
                  clearSelection();
                }}
              >
                ♚ Black
              </button>
            </div>

          </div>

          <div className="editor-tool-section">

            <span className="editor-section-label">
              SELECT A PIECE
            </span>

            <div className="editor-piece-palette">
              {PIECES.map((piece) => (
                <button
                  key={piece.type}
                  type="button"
                  className={
                    pieceType === piece.type && tool === "place"
                      ? "editor-palette-piece selected"
                      : "editor-palette-piece"
                  }
                  onClick={() => {
                    setPieceType(piece.type);
                    setTool("place");
                    clearSelection();
                  }}
                  title={`${pieceColor === "w" ? "White" : "Black"} ${piece.name}`}
                >
                  <span className="editor-palette-art">
  <ChessPiece
    piece={{
      color: pieceColor,
      type: piece.type,
    }}
  />
</span>

                  <small>{piece.name}</small>
                </button>
              ))}
            </div>

          </div>

          <div className="editor-tool-section">

            <span className="editor-section-label">
              SIDE TO MOVE
            </span>

            <div className="editor-turn-selector">
              <button
                type="button"
                className={turn === "w" ? "selected" : ""}
                onClick={() => setTurn("w")}
              >
                ♔ White
              </button>

              <button
                type="button"
                className={turn === "b" ? "selected" : ""}
                onClick={() => setTurn("b")}
              >
                ♚ Black
              </button>
            </div>

          </div>

          <div className="editor-tool-tip">
            <Sparkles size={17} />
            <p>
              Right-click any square to remove its piece.
              You can also drag pieces when Move mode is active.
            </p>
          </div>

          <div className="editor-fen-section">
            <div className="editor-fen-heading">
              <span className="editor-section-label">POSITION FEN</span>

              <button
                type="button"
                onClick={copyFen}
                title="Copy FEN"
              >
                <Copy size={15} />
                Copy
              </button>
            </div>

            <textarea
              value={fen}
              readOnly
              rows={3}
              aria-label="Position FEN"
            />
          </div>

          {error && (
            <div className="editor-error">
              {error}
            </div>
          )}

          <button
            type="button"
            className="editor-analyze-button"
            onClick={analyzePosition}
          >
            <Sparkles size={18} />
            Analyze Position
          </button>
          <button
  type="button"
  className="editor-study-button"
  onClick={openGameStudy}
>
  <Crown size={18} />
  Open in Game Study
</button>

        </aside>

      </div>
    </div>
  );
}