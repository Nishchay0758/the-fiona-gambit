import { useEffect, useMemo, useRef, useState } from "react";
import { useLocation, useNavigate } from "react-router-dom";
import { Chess } from "chess.js";
import ChessPiece from "../shared/ChessPiece";
import {
  BookOpen,
  ChevronLeft,
  ChevronRight,
  ChevronsLeft,
  ChevronsRight,
  FlipHorizontal2,
  LoaderCircle,
  Sparkles,
  BookmarkPlus,
  Maximize2,
  Minimize2,
} from "lucide-react";
import "./AnalysisBoard.css";
import { saveLibraryItem } from "../utils/savedLibrary";
import {
  createAnalysisTree,
  addAnalysisMove,
  getAnalysisPath,
  getAnalysisLine,
  buildAnalysisGame,
  getAnalysisVariationGroups,
  getAnalysisVariationPreview,
} from "../utils/analysisVariationTree";

const API_BASE = import.meta.env.DEV
  ? "http://127.0.0.1:8000"
  : "";

const FILES = ["a", "b", "c", "d", "e", "f", "g", "h"];

const PIECE_SYMBOLS = {
  wK: "♔", wQ: "♕", wR: "♖", wB: "♗", wN: "♘", wP: "♙",
  bK: "♚", bQ: "♛", bR: "♜", bB: "♝", bN: "♞", bP: "♟",
};

const PROMOTION_PIECES = ["q", "r", "b", "n"];

function buildPosition(source, ply, initialFen) {
  const position = new Chess(initialFen);

  source.history({ verbose: true })
    .slice(0, ply)
    .forEach((move) => {
      position.move({
        from: move.from,
        to: move.to,
        promotion: move.promotion,
      });
    });

  return position;
}

function getEvaluationPercentage(evaluation) {
  if (evaluation === null || evaluation === undefined) return 50;

  const score = String(evaluation);

  if (score.startsWith("-#")) return 0;
  if (score.startsWith("#")) return 100;

  const centipawns = Number(score);

  if (!Number.isFinite(centipawns)) return 50;

  return 50 + 50 * Math.tanh(centipawns / 400);
}

function formatEvaluation(evaluation) {
  if (evaluation === null || evaluation === undefined) return "—";

  const score = String(evaluation);

  if (score.startsWith("#") || score.startsWith("-#")) {
    return score;
  }

  const value = Number(score) / 100;

  if (!Number.isFinite(value)) return "—";

  return `${value > 0 ? "+" : ""}${value.toFixed(2)}`;
}

export default function AnalysisBoard() {
  const location = useLocation();
  const navigate = useNavigate();

  const initialFen = useMemo(() => {
    try {
      return new Chess(location.state?.fen || undefined).fen();
    } catch {
      return new Chess().fen();
    }
  }, [location.key]);

  const [rootFen, setRootFen] = useState(initialFen);
  const [game, setGame] = useState(() => new Chess(initialFen));
const [cursor, setCursor] = useState(0);

// Analysis Board variation tree.
const [variationTree, setVariationTree] = useState(
  () => createAnalysisTree(initialFen)
);

const [activePath, setActivePath] = useState([]);
const [variationsExpanded, setVariationsExpanded] = useState(true);

  const [selected, setSelected] = useState(null);
  const [legalMoves, setLegalMoves] = useState([]);
  const [promotion, setPromotion] = useState(null);

  const [boardFlipped, setBoardFlipped] = useState(false);
  const [focusMode, setFocusMode] = useState(false);

  const [engineEnabled, setEngineEnabled] = useState(true);
  const [analysis, setAnalysis] = useState(null);
  const [analysisLoading, setAnalysisLoading] = useState(false);
  const [analysisError, setAnalysisError] = useState("");

  const [message, setMessage] = useState("Ready to analyze");
  const [saveDialogOpen, setSaveDialogOpen] = useState(false);
const [saveName, setSaveName] = useState("");
const [saveTags, setSaveTags] = useState("");
const [saveError, setSaveError] = useState("");

  const displayedFenRef = useRef(initialFen);
  const analysisRequestRef = useRef(0);
  const abortControllerRef = useRef(null);

  // Load a new position sent by another page.
  useEffect(() => {
    const nextFen = initialFen;

    abortControllerRef.current?.abort();
    analysisRequestRef.current += 1;

    setRootFen(nextFen);
setGame(new Chess(nextFen));
setCursor(0);

setVariationTree(createAnalysisTree(nextFen));
setActivePath([]);
setVariationsExpanded(true);
    setSelected(null);
    setLegalMoves([]);
    setPromotion(null);

    setAnalysis(null);
    setAnalysisError("");
    setAnalysisLoading(false);

    setMessage("Position loaded");
  }, [location.key, initialFen]);

  const displayedGame = useMemo(
    () => buildPosition(game, cursor, rootFen),
    [game, cursor, rootFen]
  );

  const history = game.history({ verbose: true });

  const currentFen = displayedGame.fen();

  displayedFenRef.current = currentFen;

  const analysisIsCurrent =
  analysis?.analyzedFen === currentFen;

const visibleAnalysis =
  engineEnabled && analysisIsCurrent
    ? analysis
    : null;

// Keep the previous evaluation visible while Stockfish
// calculates the newly displayed position.
const evaluationToDisplay =
  visibleAnalysis?.evaluation ??
  (engineEnabled && !analysisIsCurrent
    ? analysis?.evaluation
    : null);

const whiteAdvantage = getEvaluationPercentage(
  evaluationToDisplay
);

const blackAdvantage = 100 - whiteAdvantage;

const evaluationText = formatEvaluation(
  evaluationToDisplay
);

  const bestMove = visibleAnalysis?.best_move_uci || null;

  // Build move-history rows, including positions that start with Black to move.
  const initialFenParts = rootFen.split(" ");

  const startingMoveNumber = Number(initialFenParts[5]) || 1;
  const startingTurn = initialFenParts[1] || "w";

  const moveRows = [];

  history.forEach((move, index) => {
    const offset = startingTurn === "b" ? 1 : 0;
    const rowIndex = Math.floor((offset + index) / 2);

    if (!moveRows[rowIndex]) {
      moveRows[rowIndex] = {
        number: startingMoveNumber + rowIndex,
        white: null,
        black: null,
      };
    }

    const color = move.color === "w" ? "white" : "black";

    moveRows[rowIndex][color] = {
      ...move,
      ply: index + 1,
    };
  });

  const lastMove = cursor > 0 ? history[cursor - 1] : null;
  const variationGroups = useMemo(
  () => getAnalysisVariationGroups(variationTree, activePath),
  [variationTree, activePath]
);

  function clearBoardSelection() {
    setSelected(null);
    setLegalMoves([]);
    setPromotion(null);
  }

  function invalidateAnalysis() {
    abortControllerRef.current?.abort();
    abortControllerRef.current = null;

    analysisRequestRef.current += 1;

    setAnalysis(null);
    setAnalysisError("");
    setAnalysisLoading(false);
  }

  // Automatically analyse the displayed position while Engine Assistance is ON.
  useEffect(() => {
    if (!engineEnabled) {
      abortControllerRef.current?.abort();
      abortControllerRef.current = null;

      analysisRequestRef.current += 1;

      setAnalysis(null);
      setAnalysisError("");
      setAnalysisLoading(false);
      setMessage("Engine assistance is off");

      return;
    }

    if (displayedGame.isGameOver()) {
      invalidateAnalysis();
      setMessage("Game over");
      return;
    }

    const fen = currentFen;
    const requestId = ++analysisRequestRef.current;
    const controller = new AbortController();

    abortControllerRef.current?.abort();
    abortControllerRef.current = controller;

    setAnalysisError("");
setAnalysisLoading(true);
setMessage("Stockfish is analyzing...");

    async function analyzePosition() {
      try {
        const response = await fetch(`${API_BASE}/analyze`, {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
          },
          body: JSON.stringify({
            fen,
            time_limit: 1.0,
          }),
          signal: controller.signal,
        });

        let data;

        try {
          data = await response.json();
        } catch {
          throw new Error("The engine returned an invalid response.");
        }

        if (!response.ok) {
          throw new Error(
            data.detail || "Stockfish analysis failed."
          );
        }

        if (
          requestId !== analysisRequestRef.current ||
          displayedFenRef.current !== fen
        ) {
          return;
        }

        setAnalysis({
          ...data,
          analyzedFen: fen,
        });

        setMessage("Analysis complete");
      } catch (error) {
        if (
          error.name === "AbortError" ||
          requestId !== analysisRequestRef.current
        ) {
          return;
        }

        setAnalysisError(
          error.message || "Unable to analyze this position."
        );

        setMessage("Analysis failed");
      } finally {
        if (requestId === analysisRequestRef.current) {
          setAnalysisLoading(false);
        }
      }
    }

    analyzePosition();

    return () => {
      controller.abort();

      if (analysisRequestRef.current === requestId) {
        analysisRequestRef.current += 1;
      }
    };
  }, [engineEnabled, currentFen]);

  function toggleEngine() {
    setEngineEnabled((current) => !current);
  }
  // Exit Focus Mode using Escape.
useEffect(() => {
  if (!focusMode) return;

  function handleFocusShortcut(event) {
    if (
      event.key === "Escape" &&
      !promotion &&
      !saveDialogOpen
    ) {
      setFocusMode(false);
    }
  }

  window.addEventListener("keydown", handleFocusShortcut);

  return () => {
    window.removeEventListener("keydown", handleFocusShortcut);
  };
}, [focusMode, promotion, saveDialogOpen]);

  function makeMove(from, to, promotionPiece = "q") {
  try {
    // Reconstruct the position currently displayed.
    const nextGame = buildPosition(game, cursor, rootFen);

    const playedMove = nextGame.move({
      from,
      to,
      promotion: promotionPiece,
    });

    // Identify the position from which this move branches.
    const parentNodeId =
      cursor === 0
        ? "root"
        : activePath[cursor - 1];

    // Add the move without deleting other continuations.
    const result = addAnalysisMove(
      variationTree,
      parentNodeId,
      playedMove,
      nextGame.fen()
    );

    // Reconstruct the selected variation and its preferred continuation.
    const nextPath = getAnalysisLine(
      result.tree,
      result.nodeId
    );

    const updatedGame = buildAnalysisGame(
      result.tree,
      nextPath,
      rootFen
    );

    setVariationTree(result.tree);
    setActivePath(nextPath);

    setGame(updatedGame);
    setCursor(nextPath.length);

    clearBoardSelection();

    if (updatedGame.isCheckmate()) {
      setMessage("Checkmate!");
    } else if (updatedGame.isDraw()) {
      setMessage("Game drawn");
    } else if (updatedGame.isCheck()) {
      setMessage("Check!");
    } else {
      setMessage(
        `${updatedGame.turn() === "w" ? "White" : "Black"} to move`
      );
    }
  } catch (error) {
    console.error("Variation move error:", error);
    setMessage("Unable to add this move to the variation tree.");
  }
}

  function selectSquare(square) {
    if (displayedGame.isGameOver() || promotion) return;

    const piece = displayedGame.get(square);

    if (selected) {
      const possibleMoves = displayedGame.moves({
        square: selected,
        verbose: true,
      });

      const move = possibleMoves.find(
        (item) => item.to === square
      );

      if (move) {
        if (move.promotion) {
          setPromotion({
            from: selected,
            to: square,
            color: displayedGame.turn(),
          });
          return;
        }

        makeMove(selected, square);
        return;
      }
    }

    if (piece && piece.color === displayedGame.turn()) {
      setSelected(square);

      setLegalMoves(
        displayedGame.moves({
          square,
          verbose: true,
        }).map((move) => move.to)
      );
    } else {
      clearBoardSelection();
    }
  }

  function handleDragStart(event, square) {
    if (displayedGame.isGameOver() || promotion) {
      event.preventDefault();
      return;
    }

    const piece = displayedGame.get(square);

    if (!piece || piece.color !== displayedGame.turn()) {
      event.preventDefault();
      return;
    }

    event.dataTransfer.setData("text/plain", square);
    event.dataTransfer.effectAllowed = "move";

    setSelected(square);

    setLegalMoves(
      displayedGame.moves({
        square,
        verbose: true,
      }).map((move) => move.to)
    );
  }

  function handleDrop(event, targetSquare) {
    event.preventDefault();

    const sourceSquare = event.dataTransfer.getData("text/plain");

    if (!sourceSquare || sourceSquare === targetSquare) {
      clearBoardSelection();
      return;
    }

    const possibleMoves = displayedGame.moves({
      square: sourceSquare,
      verbose: true,
    });

    const move = possibleMoves.find(
      (item) => item.to === targetSquare
    );

    if (!move) {
      clearBoardSelection();
      return;
    }

    if (move.promotion) {
      setPromotion({
        from: sourceSquare,
        to: targetSquare,
        color: displayedGame.turn(),
      });
      return;
    }

    makeMove(sourceSquare, targetSquare);
  }

  function goToMove(ply) {
    const nextCursor = Math.max(
      0,
      Math.min(history.length, ply)
    );

    setCursor(nextCursor);
    clearBoardSelection();

    setMessage(
      nextCursor === 0
        ? "Starting position"
        : `Position after move ${nextCursor}`
    );
  }

  function firstMove() {
    goToMove(0);
  }

  function previousMove() {
    goToMove(cursor - 1);
  }

  function nextMove() {
    goToMove(cursor + 1);
  }

  function lastPosition() {
    goToMove(history.length);
  }
  // Select a branch and load its preferred continuation.
function selectVariation(nodeId) {
  try {
    const nextPath = getAnalysisLine(
      variationTree,
      nodeId
    );

    if (nextPath.length === 0) return;

    const updatedGame = buildAnalysisGame(
      variationTree,
      nextPath,
      rootFen
    );

    setActivePath(nextPath);
    setGame(updatedGame);
    setCursor(nextPath.length);

    clearBoardSelection();

    setMessage("Variation selected");
  } catch (error) {
    console.error("Unable to load variation:", error);
    setMessage("Could not load this variation.");
  }
}
  // Keyboard navigation: Left, Right, Home and End.
useEffect(() => {
  function handleKeyboardNavigation(event) {
    if (promotion) {
  if (event.key === "Escape") {
    event.preventDefault();
    setPromotion(null);
    setSelected(null);
    setLegalMoves([]);
  }

  return;
}

if (
  event.altKey ||
  event.ctrlKey ||
  event.metaKey ||
  event.shiftKey
) {
  return;
}

    const target = event.target;

    if (target instanceof HTMLElement) {
      if (
        ["INPUT", "TEXTAREA", "SELECT"].includes(target.tagName) ||
        target.isContentEditable
      ) {
        return;
      }
    }

    let nextCursor = cursor;

    if (event.key === "ArrowLeft") {
      nextCursor = Math.max(0, cursor - 1);
    } else if (event.key === "ArrowRight") {
      nextCursor = Math.min(history.length, cursor + 1);
    } else if (event.key === "Home") {
      nextCursor = 0;
    } else if (event.key === "End") {
      nextCursor = history.length;
    } else {
      return;
    }

    if (nextCursor === cursor) return;

    event.preventDefault();

    setCursor(nextCursor);
    setSelected(null);
    setLegalMoves([]);
    setPromotion(null);

    setMessage(
      nextCursor === 0
        ? "Starting position"
        : `Position after move ${nextCursor}`
    );
  }

  window.addEventListener("keydown", handleKeyboardNavigation);

  return () => {
    window.removeEventListener(
      "keydown",
      handleKeyboardNavigation
    );
  };
}, [cursor, history.length, promotion]);

  function getSquareCoordinates(square) {
    if (!square || square.length < 2) return null;

    const file = square.charCodeAt(0) - 97;
    const rank = Number(square[1]);

    if (file < 0 || file > 7 || rank < 1 || rank > 8) {
      return null;
    }

    return {
      x: boardFlipped ? 7.5 - file : file + 0.5,
      y: boardFlipped ? rank - 0.5 : 8 - rank + 0.5,
    };
  }

  function getBestMovePath() {
    if (!bestMove || bestMove.length < 4) return "";

    const from = getSquareCoordinates(bestMove.slice(0, 2));
    const to = getSquareCoordinates(bestMove.slice(2, 4));

    if (!from || !to) return "";

    return `M ${from.x} ${from.y} L ${to.x} ${to.y}`;
  }

  function renderPromotionChooser() {
  if (!promotion) return null;

  const promotionNames = {
    q: "Queen",
    r: "Rook",
    b: "Bishop",
    n: "Knight",
  };

  return (
    <div
      className="analysis-promotion-backdrop"
      onMouseDown={(event) => {
        if (event.target === event.currentTarget) {
          clearBoardSelection();
        }
      }}
    >
      <div
        className={`analysis-promotion-chooser ${
          promotion.color === "w"
            ? "analysis-promotion-white"
            : "analysis-promotion-black"
        }`}
        role="dialog"
        aria-modal="true"
        aria-label="Choose promotion piece"
      >
        <span className="analysis-promotion-title">
          CHOOSE YOUR PROMOTION
        </span>

        <div className="analysis-promotion-options">
          {PROMOTION_PIECES.map((type) => (
            <button
              key={type}
              type="button"
              onClick={() =>
                makeMove(promotion.from, promotion.to, type)
              }
              title={`Promote to ${promotionNames[type]}`}
            >
              <span className="analysis-promotion-piece">
                <ChessPiece
                  piece={{
                    color: promotion.color,
                    type,
                  }}
                />
              </span>

              <small>{promotionNames[type]}</small>
            </button>
          ))}
        </div>

        <button
          type="button"
          className="analysis-promotion-cancel"
          onClick={clearBoardSelection}
        >
          Cancel
        </button>
      </div>
    </div>
  );
}
  function openSaveDialog() {
  setSaveName(
    cursor === 0
      ? "Starting Position"
      : `Position after ${cursor} moves`
  );

  setSaveTags("");
  setSaveError("");
  setSaveDialogOpen(true);
}

function handleSavePosition(event) {
  event.preventDefault();

  try {
    saveLibraryItem({
      type: "position",
      content: displayedGame.fen(),
      name: saveName,
      tags: saveTags.split(","),
    });

    setSaveDialogOpen(false);
    setSaveError("");
    setMessage("Position saved to Saved Library");
  } catch (error) {
    setSaveError(
      error.message || "Unable to save this position."
    );
  }
}

  function openInGameStudy() {
    navigate("/study", {
      state: {
        importRequest: {
          type: "fen",
          content: displayedGame.fen(),
        },
      },
    });
  }

  const displayedRanks = boardFlipped
    ? [1, 2, 3, 4, 5, 6, 7, 8]
    : [8, 7, 6, 5, 4, 3, 2, 1];

  const displayedFiles = boardFlipped
    ? [...FILES].reverse()
    : FILES;

  return (
    <div
  className={`page-content analysis-board-page ${
    focusMode ? "analysis-focus-mode" : ""
  }`}
>
      <div className="analysis-page-heading">
        <div>
          <span className="section-eyebrow">
            STOCKFISH 19 · POSITION ANALYSIS
          </span>

          <h1>Analysis Board</h1>

          <p>
            Play through a position and explore the strongest
            continuations with Stockfish.
          </p>
        </div>

        <div className="analysis-engine-toggle-area">
          <div
            className={`analysis-engine-status ${
              engineEnabled ? "enabled" : "disabled"
            }`}
          >
            <span />
            {engineEnabled ? "Engine Active" : "Engine Paused"}
          </div>

          <button
            type="button"
            className={`analysis-engine-toggle ${
              engineEnabled ? "active" : ""
            }`}
            onClick={toggleEngine}
            role="switch"
            aria-checked={engineEnabled}
            aria-label="Engine Assistance"
          >
            <span className="analysis-toggle-track">
              <span className="analysis-toggle-thumb" />
            </span>

            <span className="analysis-toggle-label">
              Engine Assistance
            </span>
          </button>
        </div>
      </div>

      <div className="analysis-workspace">
        <section className="analysis-board-panel">
          <div className="analysis-board-heading">
            <div>
              <span className="analysis-small-label">
                THE FIONA GAMBIT
              </span>

              <strong>
                {displayedGame.turn() === "w"
                  ? "White to move"
                  : "Black to move"}
              </strong>
            </div>

            <div className="analysis-board-heading-actions">
  <span className="analysis-position-status">
    {displayedGame.isCheckmate()
      ? "Checkmate"
      : displayedGame.isDraw()
        ? "Draw"
        : displayedGame.isCheck()
          ? "King in check"
          : engineEnabled
            ? analysisLoading
              ? "Analyzing position..."
              : analysisError || message
            : "Engine assistance off"}
  </span>

  <button
    type="button"
    className="analysis-focus-toggle"
    onClick={() => setFocusMode((current) => !current)}
    aria-pressed={focusMode}
    title={focusMode ? "Exit Focus Mode (Esc)" : "Enter Focus Mode"}
  >
    {focusMode ? (
      <Minimize2 size={17} />
    ) : (
      <Maximize2 size={17} />
    )}

    {focusMode ? "Exit Focus" : "Focus Mode"}
  </button>
</div>
          </div>

          <div className="analysis-board-area">
            {engineEnabled && (
              <div className="analysis-evaluation-bar">
                <span className="analysis-bar-label">B</span>

                <div className="analysis-evaluation-track">
                  <div
                    className="analysis-evaluation-black"
                    style={{
                      height: `${blackAdvantage}%`,
                    }}
                  />

                  <div
                    className="analysis-evaluation-white"
                    style={{
                      height: `${whiteAdvantage}%`,
                    }}
                  />
                </div>

                <span className="analysis-bar-label">W</span>

                <span className="analysis-evaluation-score">
                  {analysisLoading && !visibleAnalysis
                    ? "..."
                    : evaluationText}
                </span>
              </div>
            )}

            <div className="analysis-chess-board">
              {displayedRanks.flatMap((rank, rowIndex) =>
                displayedFiles.map((file, fileIndex) => {
                  const square = `${file}${rank}`;
                  const piece = displayedGame.get(square);

                  const actualFile = FILES.indexOf(file);
                  const actualRank = 8 - rank;

                  const light =
                    (actualFile + actualRank) % 2 === 0;

                  const isSelected = selected === square;
                  const isLegal = legalMoves.includes(square);

                  const isLastMoveFrom =
                    lastMove?.from === square;

                  const isLastMoveTo =
                    lastMove?.to === square;

                  return (
                    <div
                      key={square}
                      role="button"
                      tabIndex={0}
                      className={`analysis-square ${
                        light
                          ? "analysis-light-square"
                          : "analysis-dark-square"
                      } ${
                        isSelected
                          ? "analysis-selected-square"
                          : ""
                      } ${
                        isLastMoveFrom || isLastMoveTo
                          ? "analysis-last-move-square"
                          : ""
                      }`}
                      onClick={() => selectSquare(square)}
                      onKeyDown={(event) => {
                        if (event.target !== event.currentTarget) return;

                        if (
                          event.key === "Enter" ||
                          event.key === " "
                        ) {
                          event.preventDefault();
                          selectSquare(square);
                        }
                      }}
                      onDragOver={(event) => event.preventDefault()}
                      onDrop={(event) => handleDrop(event, square)}
                      onContextMenu={(event) =>
                        event.preventDefault()
                      }
                      aria-label={`${square}${
                        piece
                          ? `, ${
                              piece.color === "w" ? "White" : "Black"
                            } ${piece.type}`
                          : ""
                      }`}
                    >
                      {piece && (
  <span
    className={`analysis-piece ${
      piece.color === "w"
        ? "analysis-white-piece"
        : "analysis-black-piece"
    }`}
    draggable={
      !displayedGame.isGameOver() &&
      !promotion &&
      piece.color === displayedGame.turn()
    }
    onDragStart={(event) =>
      handleDragStart(event, square)
    }
  >
    <ChessPiece piece={piece} />
  </span>
)}

                      {isLegal && (
                        <span
                          className={`analysis-legal-indicator ${
                            piece
                              ? "analysis-capture-indicator"
                              : ""
                          }`}
                        />
                      )}
                      {fileIndex === 0 && (
                        <span className="analysis-rank-coordinate">
                          {rank}
                        </span>
                      )}

                      {rowIndex === 7 && (
                        <span className="analysis-file-coordinate">
                          {file}
                        </span>
                      )}
                    </div>
                  );
                })
              )}

              {engineEnabled && bestMove && (
                <svg
                  className="analysis-best-move-overlay"
                  viewBox="0 0 8 8"
                  preserveAspectRatio="none"
                >
                  <defs>
                    <marker
                      id="analysis-best-arrowhead"
                      markerWidth="5"
                      markerHeight="5"
                      refX="3"
                      refY="2.5"
                      orient="auto"
                    >
                      <path
                        d="M0,0 L5,2.5 L0,5 Z"
                        fill="#e3a83b"
                      />
                    </marker>
                  </defs>

                  <path
                    d={getBestMovePath()}
                    fill="none"
                    stroke="#e3a83b"
                    strokeWidth="0.14"
                    strokeLinecap="round"
                    markerEnd="url(#analysis-best-arrowhead)"
                  />
                </svg>
              )}
            </div>
            {renderPromotionChooser()}
          </div>

          {engineEnabled && analysisError && (
            <p className="analysis-engine-error">
              {analysisError}
            </p>
          )}

          {engineEnabled && analysisLoading && (
            <div className="analysis-thinking-status">
              <LoaderCircle
                size={15}
                className="analysis-spin"
              />
              Stockfish is calculating the position...
            </div>
          )}

          <div className="analysis-board-controls">
            <div className="analysis-move-navigation">
              <button
                type="button"
                onClick={firstMove}
                disabled={cursor === 0}
                title="First position"
              >
                <ChevronsLeft size={17} />
              </button>

              <button
                type="button"
                onClick={previousMove}
                disabled={cursor === 0}
                title="Previous move"
              >
                <ChevronLeft size={18} />
              </button>

              <span>
                {cursor} / {history.length}
              </span>

              <button
                type="button"
                onClick={nextMove}
                disabled={cursor >= history.length}
                title="Next move"
              >
                <ChevronRight size={18} />
              </button>

              <button
                type="button"
                onClick={lastPosition}
                disabled={cursor >= history.length}
                title="Latest position"
              >
                <ChevronsRight size={17} />
              </button>
            </div>

            <button
              type="button"
              className="analysis-flip-button"
              onClick={() =>
                setBoardFlipped((current) => !current)
              }
            >
              <FlipHorizontal2 size={16} />
              Flip Board
            </button>
          </div>

          <div className="analysis-board-extra-actions">
  <button
    type="button"
    className="analysis-save-button"
    onClick={openSaveDialog}
  >
    <BookmarkPlus size={17} />
    Save Position
  </button>

  <button
    type="button"
    className="analysis-study-button"
    onClick={openInGameStudy}
  >
    <BookOpen size={17} />
    Open in Game Study
  </button>
</div>
        </section>

        <aside className="analysis-side-panel">
          <section className="analysis-history-card">
            <div className="analysis-card-heading">
              <div>
                <span className="analysis-small-label">
                  GAME RECORD
                </span>

                <h2>Move History</h2>
              </div>

              <span className="analysis-move-count">
                {history.length} moves
              </span>
            </div>

            <div className="analysis-history-columns">
              <span>MOVE</span>
              <span>WHITE</span>
              <span>BLACK</span>
            </div>

            <div className="analysis-history-list">
              {moveRows.map((row) => (
                <div
                  className="analysis-history-row"
                  key={row.number}
                >
                  <span className="analysis-history-number">
                    {row.number}.
                  </span>

                  {row.white ? (
                    <button
                      type="button"
                      className={
                        cursor === row.white.ply
                          ? "analysis-history-move active"
                          : "analysis-history-move"
                      }
                      onClick={() => goToMove(row.white.ply)}
                    >
                      {row.white.san}
                    </button>
                  ) : (
                    <span />
                  )}

                  {row.black ? (
                    <button
                      type="button"
                      className={
                        cursor === row.black.ply
                          ? "analysis-history-move active"
                          : "analysis-history-move"
                      }
                      onClick={() => goToMove(row.black.ply)}
                    >
                      {row.black.san}
                    </button>
                  ) : (
                    <span />
                  )}
                </div>
              ))}

              {history.length === 0 && (
                <div className="analysis-history-empty">
                  <span>♟</span>
                  <p>Your moves will appear here.</p>
                </div>
              )}
            </div>
          </section>
                    {/* VARIATIONS */}
          <section className="analysis-variations-card">
            <button
              type="button"
              className="analysis-variations-toggle"
              onClick={() =>
                setVariationsExpanded((current) => !current)
              }
              aria-expanded={variationsExpanded}
            >
              <div>
                <span className="analysis-small-label">
                  ALTERNATIVE LINES
                </span>

                <h2>Variations</h2>

                <span className="analysis-variation-count">
                  {variationGroups.reduce(
                    (total, group) => total + group.children.length,
                    0
                  )}{" "}
                  branch moves
                </span>
              </div>

              <span className="analysis-variation-chevron">
                {variationsExpanded ? "−" : "+"}
              </span>
            </button>

            {variationsExpanded && (
              <div className="analysis-variation-groups">
                {variationGroups.length === 0 ? (
                  <div className="analysis-variations-empty">
                    <span>♞</span>

                    <strong>No alternative lines yet</strong>

                    <p>
                      Go back to an earlier move and play a
                      different continuation. Your original line
                      will be preserved here.
                    </p>
                  </div>
                ) : (
                  variationGroups.map((group) => (
                    <div
                      className="analysis-variation-group"
                      key={group.id}
                    >
                      <div className="analysis-variation-group-heading">
                        <span>{group.label}</span>
                        <span>
                          {group.children.length} lines
                        </span>
                      </div>

                      <div className="analysis-variation-choices">
                        {group.children.map((child) => {
                          const isActive =
                            group.activeChildId === child.id;

                          const isMainLine =
                            group.mainChildId === child.id;

                          const preview =
                            getAnalysisVariationPreview(
                              variationTree,
                              child.id
                            );

                          return (
                            <button
                              type="button"
                              key={child.id}
                              className={`analysis-variation-choice ${
                                isActive ? "active" : ""
                              }`}
                              onClick={() =>
                                selectVariation(child.id)
                              }
                              aria-pressed={isActive}
                              title="Load this variation"
                            >
                              <div className="analysis-variation-choice-top">
                                <span className="analysis-variation-move">
                                  <span>{child.move.notation}</span>
                                  <strong>{child.move.san}</strong>
                                </span>

                                <span
                                  className={`analysis-variation-badge ${
                                    isMainLine ? "main" : "alternative"
                                  }`}
                                >
                                  {isMainLine
                                    ? "Main line"
                                    : "Alternative"}
                                </span>
                              </div>

                              <span className="analysis-variation-preview">
                                {preview || "No continuation yet"}
                              </span>
                            </button>
                          );
                        })}
                      </div>
                    </div>
                  ))
                )}
              </div>
            )}
          </section>
        </aside>
      </div>
      {saveDialogOpen && (
  <div
    className="analysis-save-backdrop"
    onMouseDown={(event) => {
      if (event.target === event.currentTarget) {
        setSaveDialogOpen(false);
      }
    }}
  >
    <section
      className="analysis-save-dialog"
      role="dialog"
      aria-modal="true"
      aria-labelledby="analysis-save-title"
    >
      <div className="analysis-save-dialog-heading">
        <div>
          <span className="analysis-small-label">
            YOUR PERSONAL COLLECTION
          </span>
          <h2 id="analysis-save-title">Save Position</h2>
        </div>

        <button
          type="button"
          onClick={() => setSaveDialogOpen(false)}
          aria-label="Close dialog"
        >
          ×
        </button>
      </div>

      <form onSubmit={handleSavePosition}>
        <label htmlFor="analysis-save-name">
          Position name
        </label>

        <input
          id="analysis-save-name"
          type="text"
          value={saveName}
          onChange={(event) => setSaveName(event.target.value)}
          placeholder="Give this position a name"
          maxLength={80}
          required
          autoFocus
        />

        <label htmlFor="analysis-save-tags">
          Tags <span>(optional)</span>
        </label>

        <input
          id="analysis-save-tags"
          type="text"
          value={saveTags}
          onChange={(event) => setSaveTags(event.target.value)}
          placeholder="Opening, Tactics, Endgame"
        />

        <p className="analysis-save-hint">
          Separate multiple tags with commas.
        </p>

        {saveError && (
          <p className="analysis-save-error">{saveError}</p>
        )}

        <div className="analysis-save-dialog-actions">
          <button
            type="button"
            onClick={() => setSaveDialogOpen(false)}
          >
            Cancel
          </button>

          <button type="submit">
            <BookmarkPlus size={16} />
            Save to Library
          </button>
        </div>
      </form>
    </section>
  </div>
)}
    </div>

  );
}