
import GameReportPanel from "./GameReportPanel";
import { useLocation, useNavigate } from "react-router-dom";
import { useState, useEffect, useMemo, useRef  } from "react";
import { Chess } from "chess.js";
import AnalysisPanel from "./AnalysisPanel";
import EvaluationGraph from "./EvaluationGraph";
import {
  createVariationTree,
  addVariationMove,
  buildVariationTreeFromGame,
  buildGameAtNode,
  findNode,
  getMainlinePathFromNode,
  saveVariationTree,
  loadVariationTree,
} from "../utils/variationTree";
import {
  BookmarkPlus,
  Save,
  RotateCw,
  Plus,
  ListOrdered,
  Lightbulb,
  FileText,
} from "lucide-react";
import { saveLibraryItem } from "../utils/savedLibrary";
import ChessPiece from "../shared/ChessPiece";

const API_BASE = import.meta.env.DEV ? "http://127.0.0.1:8000" : "";

const files = ["a", "b", "c", "d", "e", "f", "g", "h"];

const pieceSymbols = {
  wK: "♔", wQ: "♕", wR: "♖", wB: "♗", wN: "♘", wP: "♙",
  bK: "♚", bQ: "♛", bR: "♜", bB: "♝", bN: "♞", bP: "♟",
};

const pieceValues = { p: 1, n: 3, b: 3, r: 5, q: 9 };

const qualityColors = {
  Brilliant: "#26a69a",
  Great: "#36a66a",
  Best: "#36a66a",
  Excellent: "#36a66a",
  Good: "#75a85a",
  Inaccuracy: "#d6a23d",
  Mistake: "#e58a36",
  Blunder: "#d9534f",
  Error: "#999999",
};

const qualitySymbols = {
  Brilliant: "!!",
  Great: "!",
  Best: "★",
  Excellent: "👍",
  Good: "✓",
  Book: "📖",
  Inaccuracy: "?!",
  Mistake: "?",
  Blunder: "??",
  Miss: "✕",
  Error: "⚠",
};
function getPathToVariationNode(tree, nodeId) {
  if (!tree?.root || !nodeId || nodeId === "root") {
    return [];
  }

  const path = [];
  let current = findNode(tree.root, nodeId);

  while (current && current.id !== "root") {
    path.unshift(current.id);

    current = current.parentId
      ? findNode(tree.root, current.parentId)
      : null;
  }

  // Return an empty path if the node is not connected to the root.
  if (current?.id !== "root") {
    return [];
  }

  return path;
}

export default function ChessBoard() {
  const location = useLocation();
  const navigate = useNavigate();
  const boardColumnRef = useRef(null);

  const [savedStudy] = useState(() => loadVariationTree());

const savedPath = savedStudy?.tree
  ? getPathToVariationNode(
      savedStudy.tree,
      savedStudy.activeNodeId || "root"
    )
  : [];

const [variationTree, setVariationTree] = useState(
  () => savedStudy?.tree || createVariationTree()
);

const [activePath, setActivePath] = useState(
  () => savedPath
);

const [game, setGame] = useState(() => {
  if (!savedStudy?.tree) {
    return new Chess();
  }

  const activeNodeId = savedPath[savedPath.length - 1];

  return activeNodeId
    ? buildGameAtNode(savedStudy.tree, activeNodeId)
    : new Chess(savedStudy.tree.initialFen);
});

const [gameHeaders, setGameHeaders] = useState(
  () => savedStudy?.headers || {}
);

const [baseFen, setBaseFen] = useState(
  () => savedStudy?.tree?.initialFen || new Chess().fen()
);

const [cursor, setCursor] = useState(() =>
  Math.min(
    savedStudy?.cursor ?? 0,
    savedPath.length
  )
);
  const [selected, setSelected] = useState(null);
  const [legalMoves, setLegalMoves] = useState([]);
  const [message, setMessage] = useState("White to move");
  const [promotion, setPromotion] = useState(null);
  const [analysis, setAnalysis] = useState(null);
const [moveQuality, setMoveQuality] = useState({});

const [engineAssistance, setEngineAssistance] = useState(true);

const engineAssistanceRef = useRef(true);
const engineRequestControllersRef = useRef(new Set());
  const [arrows, setArrows] = useState([]);
  const [drawingFrom, setDrawingFrom] = useState(null);
  const [drawingTo, setDrawingTo] = useState(null);
  const [boardFlipped, setBoardFlipped] = useState(false);
  const [activeStudyTab, setActiveStudyTab] = useState("moves");
  // SAVED LIBRARY
const [saveDialogOpen, setSaveDialogOpen] = useState(false);
const [saveDialogType, setSaveDialogType] = useState("game");
const [saveName, setSaveName] = useState("");
const [saveTags, setSaveTags] = useState("");
const [saveError, setSaveError] = useState("");

  const [openingBook, setOpeningBook] = useState({
    status: "loading",
    moves: [],
    message: "Checking opening book...",
    fen: null,
  });

  const [bookMoveKeys, setBookMoveKeys] = useState(() => new Set());
    // Track the next move to inspect in each Key Insights category.
  const [insightCycles, setInsightCycles] = useState({
  w: {
    Brilliant: 0,
    Mistake: 0,
    Blunder: 0,
  },
  b: {
    Brilliant: 0,
    Mistake: 0,
    Blunder: 0,
  },
});

  // RECONSTRUCT A POSITION FROM THE GAME HISTORY
  function buildPosition(source, ply, initialFen = baseFen) {
    const copy = new Chess(initialFen);

    source.history({ verbose: true }).slice(0, ply).forEach((move) => {
      copy.move({
        from: move.from,
        to: move.to,
        promotion: move.promotion,
      });
    });

    return copy;
  }

  const displayedGame = useMemo(
    () => buildPosition(game, cursor, baseFen),
    [game, cursor, baseFen]
  );

  const moveHistory = game.history();

  // BUILD MOVE RECORDS WITH THE POSITION BEFORE EACH MOVE
  const moveRecords = useMemo(() => {
    const replay = new Chess(baseFen);

    return game.history({ verbose: true }).map((move, index) => {
      const beforeFen = replay.fen();
      const moveUci = move.from + move.to + (move.promotion || "");
      const key = `${beforeFen}|${moveUci}`;

      replay.move({
        from: move.from,
        to: move.to,
        promotion: move.promotion,
      });

      return {
  ply: index + 1,
  san: move.san,
  color: move.color,
  from: move.from,
  to: move.to,
  uci: moveUci,
  key,
};
    });
  }, [game, baseFen]);
   // AUTOMATICALLY SAVE THE VARIATION TREE
  useEffect(() => {
    saveVariationTree(
      variationTree,
      gameHeaders,
      activePath[activePath.length - 1] || "root",
      cursor
    );
  }, [variationTree, gameHeaders, activePath, cursor]);

  // MATERIAL BALANCE
  const materialBalance = useMemo(() => {
    const board = displayedGame.board();
    let whiteMaterial = 0;
    let blackMaterial = 0;

    board.forEach((rank) => {
      rank.forEach((piece) => {
        if (!piece || piece.type === "k") return;

        const value = pieceValues[piece.type] || 0;

        if (piece.color === "w") whiteMaterial += value;
        else blackMaterial += value;
      });
    });

    return {
      white: whiteMaterial,
      black: blackMaterial,
      difference: whiteMaterial - blackMaterial,
    };
  }, [displayedGame]);

  function formatMaterialBalance() {
    const difference = materialBalance.difference;

    if (difference === 0) return "Equal";

    return `${difference > 0 ? "White" : "Black"} +${Math.abs(difference).toFixed(1)}`;
  }

  function getMaterialColor() {
    if (materialBalance.difference > 0) return "#36a66a";
    if (materialBalance.difference < 0) return "#d9534f";
    return "#999999";
  }
  // BUILD A COMPLETE PGN FOR THE CURRENT ACTIVE GAME LINE
function buildStudyPGN() {
  const pgnGame = new Chess(baseFen);

  // Preserve imported game headers.
  Object.entries(gameHeaders || {}).forEach(([key, value]) => {
    if (value !== undefined && value !== null && String(value).trim()) {
      pgnGame.header(key, String(value));
    }
  });

  // Preserve custom starting positions.
  const standardFen = new Chess().fen();

  if (baseFen !== standardFen) {
    pgnGame.header("SetUp", "1");
    pgnGame.header("FEN", baseFen);
  }

  // Reconstruct the complete active line, not just the visible cursor.
  game.history({ verbose: true }).forEach((move) => {
    pgnGame.move({
      from: move.from,
      to: move.to,
      promotion: move.promotion,
    });
  });

  return pgnGame.pgn({ maxWidth: 80 });
}

// OPEN THE SAVE DIALOG
function openLibrarySaveDialog(type) {
  const defaultName =
    type === "position"
      ? `${displayedGame.turn() === "w" ? "White" : "Black"} to move - Study Position`
      : `${gameHeaders.White || "White"} vs ${gameHeaders.Black || "Black"}`;

  setSaveDialogType(type);
  setSaveName(defaultName);
  setSaveTags("");
  setSaveError("");
  setSaveDialogOpen(true);
}

// SAVE THE SELECTED ITEM
function handleStudyLibrarySave(event) {
  event.preventDefault();

  try {
    const content =
      saveDialogType === "position"
        ? displayedGame.fen()
        : buildStudyPGN();

    saveLibraryItem({
      type: saveDialogType,
      content,
      name: saveName,
      tags: saveTags.split(","),
    });

    setSaveDialogOpen(false);
    setSaveError("");

    setMessage(
      saveDialogType === "position"
        ? "Position saved to Saved Library."
        : "Game saved to Saved Library."
    );
  } catch (error) {
    setSaveError(
      error.message || "Unable to save this item."
    );
  }
}

  // TOGGLE ENGINE ASSISTANCE
function toggleEngineAssistance() {
  const nextEnabled = !engineAssistanceRef.current;

  // Update the ref immediately so in-flight operations
  // can detect the change before React finishes rendering.
  engineAssistanceRef.current = nextEnabled;

  setEngineAssistance(nextEnabled);

  if (!nextEnabled) {
    // Cancel pending move and full-game analysis requests.
    engineRequestControllersRef.current.forEach((controller) => {
      controller.abort();
    });

    engineRequestControllersRef.current.clear();

    // Remove the current position's evaluation.
    setAnalysis(null);

    // Retain completed results but discard unfinished requests.
    setMoveQuality((current) =>
      Object.fromEntries(
        Object.entries(current).filter(
          ([, result]) => result?.status === "complete"
        )
      )
    );

    setOpeningBook({
      status: "disabled",
      moves: [],
      message: "Engine assistance is off.",
      fen: displayedGame.fen(),
    });
  }
}

  // ANALYSE A PLAYED MOVE
async function analyzePlayedMove(beforeFen, moveUci) {
  if (!engineAssistanceRef.current) return;

  const key = `${beforeFen}|${moveUci}`;
  const controller = new AbortController();

  engineRequestControllersRef.current.add(controller);

  setMoveQuality((current) => ({
    ...current,
    [key]: { status: "loading" },
  }));

  try {
    const response = await fetch(`${API_BASE}/analyze-move`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        fen: beforeFen,
        move_uci: moveUci,
        time_limit: 0.5,
      }),
      signal: controller.signal,
    });

    const data = await response.json();

    if (controller.signal.aborted || !engineAssistanceRef.current) {
      return;
    }

    if (!response.ok) {
      throw new Error(data.detail || "Move analysis failed.");
    }

    setMoveQuality((current) => ({
      ...current,
      [key]: { status: "complete", ...data },
    }));
  } catch (error) {
    if (error.name === "AbortError" || controller.signal.aborted) {
      return;
    }

    console.error("Move analysis error:", error);

    setMoveQuality((current) => ({
      ...current,
      [key]: {
        status: "error",
        message: error.message,
      },
    }));
  } finally {
    engineRequestControllersRef.current.delete(controller);
  }
}
  // CHECK THE OPENING BOOK FOR THE CURRENT POSITION
  // This remains active even though the book panel is no longer displayed.
  useEffect(() => {
    const fen = displayedGame.fen();
    const controller = new AbortController();
    if (!engineAssistance) {
  setOpeningBook({
    status: "disabled",
    moves: [],
    message: "Engine assistance is off.",
    fen,
  });

  return () => controller.abort();
}

    if (displayedGame.isGameOver()) {
      setOpeningBook({
        status: "complete",
        moves: [],
        message: "The game is over.",
        fen,
      });

      return () => controller.abort();
    }

    setOpeningBook({
      status: "loading",
      moves: [],
      message: "Checking opening book...",
      fen,
    });

    async function fetchOpeningBook() {
      try {
        const response = await fetch(`${API_BASE}/opening-book`, {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ fen }),
          signal: controller.signal,
        });

        const data = await response.json();

        if (!response.ok) {
          throw new Error(data.detail || "Opening book request failed.");
        }

        setOpeningBook({
          status: "complete",
          moves: data.moves || [],
          message: data.message || "Opening book checked.",
          fen,
        });
      } catch (error) {
        if (error.name === "AbortError") return;

        console.error("Opening book error:", error);

        setOpeningBook({
          status: "error",
          moves: [],
          message: error.message || "Could not access opening book.",
          fen,
        });
      }
    }

    fetchOpeningBook();

    return () => controller.abort();
  }, [displayedGame, engineAssistance]);

  // IMPORT A PGN GAME
  function handleImportPGN(pgn) {
    const importedGame = new Chess();


    try {
  importedGame.loadPgn(pgn, { strict: false });
} catch (error) {
  setMessage(`PGN import failed: ${error.message}`);
  return;
}

setInsightCycles({
  w: {
    Brilliant: 0,
    Mistake: 0,
    Blunder: 0,
  },
  b: {
    Brilliant: 0,
    Mistake: 0,
    Blunder: 0,
  },
});

    const moves = importedGame.history({ verbose: true });
    const startingFen = importedGame.header().FEN || new Chess().fen();

    setBookMoveKeys(new Set());
    setBaseFen(startingFen);
    setGameHeaders(importedGame.header());
    setGame(importedGame);
    setCursor(moves.length);
    setSelected(null);
    setLegalMoves([]);
    setPromotion(null);
    setAnalysis(null);
    setMoveQuality({});
    setArrows([]);
    setDrawingFrom(null);
    setDrawingTo(null);

    setMessage(`Imported game — analysing ${moves.length} moves`);

    void (async () => {
  const replay = new Chess(startingFen);
  const moveKeys = [];
  const importedTree = buildVariationTreeFromGame(
  importedGame,
  startingFen
);

const importedPath =
  getMainlinePathFromNode(importedTree, "root") || [];

setVariationTree(importedTree);
setActivePath(importedPath);
if (!engineAssistanceRef.current) {
  setMessage(
    `Imported game — ${moves.length} moves ready for independent study.`
  );
  return;
}

  // Reconstruct the position before every imported move.
  for (const move of moves) {
    const beforeFen = replay.fen();

    const moveUci =
      move.from + move.to + (move.promotion || "");

    moveKeys.push(`${beforeFen}|${moveUci}`);

    replay.move({
      from: move.from,
      to: move.to,
      promotion: move.promotion,
    });
  }

  // Mark all moves as waiting for batch analysis.

  setMoveQuality((current) => {
    const updated = { ...current };

    moveKeys.forEach((key) => {
      updated[key] = { status: "loading" };
    });

    return updated;
  });

  const controller = new AbortController();

engineRequestControllersRef.current.add(controller);

try {
  const response = await fetch(`${API_BASE}/analyze-game`, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
    },
    body: JSON.stringify({
      moves: moves.map((move) => move.san),
      initial_fen: startingFen,
      time_limit: 0.20,
    }),
    signal: controller.signal,
  });

  const data = await response.json();
  console.log("BATCH ANALYSIS FIRST RESULT:", data.results?.[0]);

console.log(
  "EVALUATION FIELD CHECK:",
  data.results?.slice(0, 5).map((result, index) => ({
    move: index + 1,
    beforeWhite: result.evaluation_before_white,
    afterWhite: result.evaluation_after_white,
    availableFields: Object.keys(result),
  }))
);

  if (controller.signal.aborted || !engineAssistanceRef.current) {
    return;
  }

  if (!response.ok) {
    throw new Error(data.detail || "Game analysis failed.");
  }

  if (
    !Array.isArray(data.results) ||
    data.results.length !== moves.length
  ) {
    throw new Error(
      "The analysis response does not match the imported game."
    );
  }

  setMoveQuality((current) => {
    const updated = { ...current };

    data.results.forEach((result, index) => {
      const key = moveKeys[index];

      updated[key] = {
        status: "complete",
        ...result,
      };
    });

    return updated;
  });

  setMessage(
    `Game analysis complete — ${data.total_moves} moves`
  );

} catch (error) {
  if (controller.signal.aborted || error.name === "AbortError") {
    return;
  }

  console.error("Batch game analysis error:", error);

  setMoveQuality((current) => {
    const updated = { ...current };

    moveKeys.forEach((key) => {
      updated[key] = {
        status: "error",
        message: error.message,
      };
    });

    return updated;
  });

  setMessage(`Game analysis failed: ${error.message}`);

} finally {
  engineRequestControllersRef.current.delete(controller);
}
})();
  }

 // IMPORT A FEN POSITION
function handleImportFEN(fen) {
  try {
    const importedPosition = new Chess(fen);

    // Create a fresh variation tree for this position.
    const newTree = createVariationTree(importedPosition.fen());

    setVariationTree(newTree);
    setActivePath([]);

    setBookMoveKeys(new Set());
    setGameHeaders({});
    setBaseFen(importedPosition.fen());
    setGame(importedPosition);
    setCursor(0);

    setSelected(null);
    setLegalMoves([]);
    setPromotion(null);
    setAnalysis(null);
    setMoveQuality({});
    setArrows([]);
    setDrawingFrom(null);
    setDrawingTo(null);

    setInsightCycles({
      w: {
        Brilliant: 0,
        Mistake: 0,
        Blunder: 0,
      },
      b: {
        Brilliant: 0,
        Mistake: 0,
        Blunder: 0,
      },
    });

    setMessage("FEN position loaded");
  } catch (error) {
    setMessage(`FEN import failed: ${error.message}`);
  }
}
  // RECEIVE AN IMPORT REQUEST FROM THE IMPORT GAME PAGE
  useEffect(() => {
    const request = location.state?.importRequest;

    if (!request) return;

    if (request.type === "pgn") {
      handleImportPGN(request.content);
    } else if (request.type === "fen") {
      handleImportFEN(request.content);
    }

    navigate(location.pathname, {
      replace: true,
      state: null,
    });
  }, [location.state, location.pathname, navigate]);

  // UPDATE GAME STATUS
  useEffect(() => {
    if (displayedGame.isCheckmate()) {
      setMessage(
        `Checkmate! ${displayedGame.turn() === "w" ? "Black" : "White"} wins.`
      );
    } else if (displayedGame.isDraw()) {
      setMessage("Game drawn.");
    } else if (displayedGame.isCheck()) {
      setMessage(
        `${displayedGame.turn() === "w" ? "White" : "Black"} is in check.`
      );
    } else {
      setMessage(
        `${displayedGame.turn() === "w" ? "White" : "Black"} to move`
      );
    }
  }, [displayedGame]);

  // KEYBOARD NAVIGATION
  useEffect(() => {
    function handleKeyDown(event) {
      const tag = event.target.tagName;

      if (
        tag === "INPUT" ||
        tag === "TEXTAREA" ||
        tag === "SELECT" ||
        event.target.isContentEditable
      ) return;

      if (event.key === "ArrowLeft") {
        event.preventDefault();
        setCursor((current) => Math.max(0, current - 1));
      }

      if (event.key === "ArrowRight") {
        event.preventDefault();
        setCursor((current) =>
          Math.min(game.history().length, current + 1)
        );
      }

      if (event.key === "Home") {
        event.preventDefault();
        setCursor(0);
      }

      if (event.key === "End") {
        event.preventDefault();
        setCursor(game.history().length);
      }

      if (["ArrowLeft", "ArrowRight", "Home", "End"].includes(event.key)) {
        setSelected(null);
        setLegalMoves([]);
        setPromotion(null);
        setArrows([]);
        setDrawingFrom(null);
        setDrawingTo(null);
      }
    }

    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [game]);

  // EVALUATION BAR
  function getWhiteAdvantage() {
    if (!engineAssistance || !analysis) return 50;

    const score = String(analysis.evaluation ?? "0");

    if (score.startsWith("-#")) return 0;
    if (score.startsWith("#")) return 100;

    const centipawns = Number(score);
    if (!Number.isFinite(centipawns)) return 50;

    return 50 + 50 * Math.tanh(centipawns / 400);
  }

  function formatEvaluation() {
    if (!engineAssistance || !analysis) return "—";

    const score = String(analysis.evaluation ?? "0");

    if (score.startsWith("-#") || score.startsWith("#")) return score;

    const value = Number(score) / 100;
    if (!Number.isFinite(value)) return "—";

    return `${value > 0 ? "+" : ""}${value.toFixed(2)}`;
  }

  const whiteAdvantage = getWhiteAdvantage();
  const blackAdvantage = 100 - whiteAdvantage;

  // KEY INSIGHTS
  const completedMoveRecords = moveRecords.filter(
  (record) => moveQuality[record.key]?.status === "complete"
);

const whiteMoveRecords = moveRecords.filter(
  (record) => record.color === "w"
);

const blackMoveRecords = moveRecords.filter(
  (record) => record.color === "b"
);

const whiteAnalysedMoves = whiteMoveRecords.filter(
  (record) => moveQuality[record.key]?.status === "complete"
).length;

const blackAnalysedMoves = blackMoveRecords.filter(
  (record) => moveQuality[record.key]?.status === "complete"
).length;

const countClassification = (records, classification) =>
  records.filter(
    (record) =>
      moveQuality[record.key]?.status === "complete" &&
      moveQuality[record.key].classification === classification
  ).length;

const whiteBrilliantMoves = countClassification(
  whiteMoveRecords,
  "Brilliant"
);

const whiteMistakes = countClassification(
  whiteMoveRecords,
  "Mistake"
);

const whiteBlunders = countClassification(
  whiteMoveRecords,
  "Blunder"
);

const blackBrilliantMoves = countClassification(
  blackMoveRecords,
  "Brilliant"
);

const blackMistakes = countClassification(
  blackMoveRecords,
  "Mistake"
);

const blackBlunders = countClassification(
  blackMoveRecords,
  "Blunder"
);

const analysedMoves = completedMoveRecords.length;

const brilliantMoves = countClassification(
  completedMoveRecords,
  "Brilliant"
);

const mistakes = countClassification(
  completedMoveRecords,
  "Mistake"
);

const blunders = countClassification(
  completedMoveRecords,
  "Blunder"
);


    // Navigate through important moves, one at a time.
  function goToInsight(color, classification) {
  const matchingMoves = moveRecords.filter((record) => {
    const result = moveQuality[record.key];

    return (
      record.color === color &&
      result?.status === "complete" &&
      result.classification === classification
    );
  });

  if (matchingMoves.length === 0) return;

  const currentIndex = insightCycles[color][classification] || 0;

  const selectedMove =
    matchingMoves[currentIndex % matchingMoves.length];

  // Show the position immediately after the selected move.
  goToMove(selectedMove.ply);

  // Cycle independently for each player and classification.
  setInsightCycles((current) => ({
    ...current,
    [color]: {
      ...current[color],
      [classification]:
        (currentIndex + 1) % matchingMoves.length,
    },
  }));
}
  // BEST MOVE ARROW
  const bestMove =
  engineAssistance &&
  analysis?.analyzedFen === displayedGame.fen()
    ? analysis.best_move_uci
    : null;

  const arrowFrom = bestMove?.slice(0, 2);
  const arrowTo = bestMove?.slice(2, 4);

  const displayedMoveRecord =
    cursor > 0 ? moveRecords[cursor - 1] : null;

  const displayedMoveQuality = displayedMoveRecord
    ? moveQuality[displayedMoveRecord.key]
    : null;
    const isLastMoveFrom = (square) =>
  displayedMoveRecord?.from === square;

const isLastMoveTo = (square) =>
  displayedMoveRecord?.to === square;


    // BEST ALTERNATIVE TO THE MOVE JUST PLAYED
const alternativeMove =
  engineAssistance && displayedMoveQuality?.status === "complete"
    ? displayedMoveQuality.best_move_uci
    : null;

const showAlternativeMove =
  typeof alternativeMove === "string" &&
  alternativeMove.length >= 4 &&
  displayedMoveRecord?.uci &&
  alternativeMove.toLowerCase() !==
    displayedMoveRecord.uci.toLowerCase();

const alternativeArrowFrom = showAlternativeMove
  ? alternativeMove.slice(0, 2)
  : null;

const alternativeArrowTo = showAlternativeMove
  ? alternativeMove.slice(2, 4)
  : null;

  // BOARD ARROW COORDINATES
  function squareCoordinates(square) {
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

  function getArrowPath(from, to) {
    const start = squareCoordinates(from);
    const end = squareCoordinates(to);

    if (!start || !end) return "";

    const dx = end.x - start.x;
    const dy = end.y - start.y;

    const horizontalDistance = Math.abs(dx);
    const verticalDistance = Math.abs(dy);

    const isKnightShape =
      (horizontalDistance === 1 && verticalDistance === 2) ||
      (horizontalDistance === 2 && verticalDistance === 1);

    if (isKnightShape) {
      const corner = { x: end.x, y: start.y };
      const radius = 0.22;
      const horizontalDirection = Math.sign(dx);
      const verticalDirection = Math.sign(dy);

      const beforeCorner = {
        x: corner.x - horizontalDirection * radius,
        y: corner.y,
      };

      const afterCorner = {
        x: corner.x,
        y: corner.y + verticalDirection * radius,
      };

      return [
        `M ${start.x} ${start.y}`,
        `L ${beforeCorner.x} ${beforeCorner.y}`,
        `Q ${corner.x} ${corner.y} ${afterCorner.x} ${afterCorner.y}`,
        `L ${end.x} ${end.y}`,
      ].join(" ");
    }

    return `M ${start.x} ${start.y} L ${end.x} ${end.y}`;
  }

  // DRAW ARROWS WITH THE RIGHT MOUSE BUTTON
  function startArrow(event, square) {
    if (event.button !== 2 || promotion) return;

    event.preventDefault();
    setDrawingFrom(square);
    setDrawingTo(square);
  }

  function finishArrow(event) {
    if (event.button !== 2 || !drawingFrom || !drawingTo) return;

    event.preventDefault();

    if (drawingFrom !== drawingTo) {
      setArrows((current) => {
        const alreadyExists = current.some(
          (arrow) =>
            arrow.from === drawingFrom && arrow.to === drawingTo
        );

        if (alreadyExists) {
          return current.filter(
            (arrow) =>
              !(arrow.from === drawingFrom && arrow.to === drawingTo)
          );
        }

        return [...current, { from: drawingFrom, to: drawingTo }];
      });
    }

    setDrawingFrom(null);
    setDrawingTo(null);
  }

  // SELECT A SQUARE
  function selectSquare(square) {
    if (displayedGame.isGameOver() || promotion) return;

    const piece = displayedGame.get(square);

    if (selected) {
      const moves = displayedGame.moves({
        square: selected,
        verbose: true,
      });

      const move = moves.find((item) => item.to === square);

      if (move) {
        if (move.flags.includes("p")) {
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
      setSelected(null);
      setLegalMoves([]);
    }
  }

  // MAKE A MOVE AND CHECK THE OPENING BOOK
  async function makeMove(from, to, promotionPiece = "q", isBookMove = false) {
    const nextGame = buildPosition(game, cursor);

    try {
      const beforeFen = nextGame.fen();

      const playedMove = nextGame.move({
        from,
        to,
        promotion: promotionPiece,
      });

      const moveUci =
        playedMove.from +
        playedMove.to +
        (playedMove.promotion || "");

      const key = `${beforeFen}|${moveUci}`;

      let availableBookMoves = [];

if (engineAssistanceRef.current) {
  if (openingBook.fen === beforeFen) {
    availableBookMoves = openingBook.moves;
  } else {
    try {
      const response = await fetch(`${API_BASE}/opening-book`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ fen: beforeFen }),
      });

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.detail || "Opening book request failed.");
      }

      availableBookMoves = data.moves || [];

      // The user may have switched assistance off while waiting.
      if (engineAssistanceRef.current) {
        setOpeningBook({
          status: "complete",
          moves: availableBookMoves,
          message: data.message || "Opening book checked.",
          fen: beforeFen,
        });
      }
    } catch (error) {
      console.error("Automatic opening book check failed:", error);
    }
  }
}

const isActuallyBookMove =
  engineAssistanceRef.current &&
  (
    isBookMove ||
    availableBookMoves.some(
      (bookMove) =>
        String(bookMove.uci).toLowerCase() === moveUci.toLowerCase()
    )
  );

if (engineAssistanceRef.current && isActuallyBookMove) {
  setBookMoveKeys((current) => {
    const updated = new Set(current);
    updated.add(key);
    return updated;
  });
}

      if (engineAssistanceRef.current) {
  void analyzePlayedMove(beforeFen, moveUci);
}

const parentId =
  cursor === 0 ? "root" : activePath[cursor - 1];

const branchResult = addVariationMove(
  variationTree,
  parentId,
  {
    from,
    to,
    promotion: playedMove.promotion,
  }
);

// Build the path only up to the newly played move.
const newPath = getPathToVariationNode(
  branchResult.tree,
  branchResult.nodeId
);

if (newPath.length === 0) {
  throw new Error("Could not construct the selected variation.");
}

// Reconstruct the game at exactly this move.
const updatedGame = buildGameAtNode(
  branchResult.tree,
  branchResult.nodeId
);

setVariationTree(branchResult.tree);
setActivePath(newPath);
setGame(updatedGame);
setCursor(newPath.length);
      setSelected(null);
      setLegalMoves([]);
      setPromotion(null);
      setArrows([]);
      setDrawingFrom(null);
      setDrawingTo(null);
    } catch (error) {
      console.error("Move error:", error);
      setMessage("Illegal move.");
    }
  }

  // DRAG AND DROP
  function handleDrop(event, square) {
    event.preventDefault();

    if (displayedGame.isGameOver() || promotion) return;

    const from = event.dataTransfer.getData("square");
    if (!from) return;

    const moves = displayedGame.moves({
      square: from,
      verbose: true,
    });

    const move = moves.find((item) => item.to === square);
    if (!move) return;

    if (move.flags.includes("p")) {
      setPromotion({
        from,
        to: square,
        color: displayedGame.turn(),
      });
      return;
    }

    makeMove(from, square);
  }

  // MOVE HISTORY NAVIGATION
  function goToMove(ply) {
  const safePly = Math.max(0, Math.min(game.history().length, ply));

  setCursor(safePly);
  setSelected(null);
  setLegalMoves([]);
  setPromotion(null);
  setArrows([]);
  setDrawingFrom(null);
  setDrawingTo(null);

  requestAnimationFrame(() => {
    boardColumnRef.current?.scrollIntoView({
      behavior: "smooth",
      block: "start",
      inline: "nearest",
    });
  });
}
function selectVariation(nodeId) {
  const newPath = getPathToVariationNode(
    variationTree,
    nodeId
  );

  if (newPath.length === 0) return;

  const updatedGame = buildGameAtNode(
    variationTree,
    nodeId
  );

  setActivePath(newPath);
  setGame(updatedGame);
  setCursor(newPath.length);

  setSelected(null);
  setLegalMoves([]);
  setPromotion(null);
  setAnalysis(null);
  setArrows([]);
  setDrawingFrom(null);
  setDrawingTo(null);
}

  // RESTART GAME
function restartGame() {
  const newGame = new Chess();
  const newTree = createVariationTree(newGame.fen());

  setBookMoveKeys(new Set());
  setGameHeaders({});
  setGame(newGame);
  setBaseFen(newGame.fen());
  setCursor(0);

  setVariationTree(newTree);
  setActivePath([]);

  setSelected(null);
  setLegalMoves([]);
  setPromotion(null);
  setAnalysis(null);
  setMoveQuality({});
  setArrows([]);
  setDrawingFrom(null);
  setDrawingTo(null);

  setMessage("White to move");

  setInsightCycles({
    w: {
      Brilliant: 0,
      Mistake: 0,
      Blunder: 0,
    },
    b: {
      Brilliant: 0,
      Mistake: 0,
      Blunder: 0,
    },
  });
}

  // DISPLAY MOVE QUALITY IN HISTORY
  function renderMoveQuality(record) {
    if (!engineAssistance) return null;
    if (bookMoveKeys.has(record.key)) {
      return (
        <span
          title="Played from the opening book"
          style={{
            marginLeft: "6px",
            fontSize: "13px",
            verticalAlign: "middle",
          }}
        >
          📖
        </span>
      );
    }

    const result = moveQuality[record.key];
    if (!result) return null;

    if (result.status === "loading") {
      return <span title="Stockfish is analyzing this move">…</span>;
    }

    if (result.status === "error") {
      return <span title={result.message || "Move analysis failed"}>⚠</span>;
    }

    const classification = result.classification;

    const importantMoves = [
      "Brilliant",
      "Great",
      "Inaccuracy",
      "Mistake",
      "Blunder",
    ];

    if (!importantMoves.includes(classification)) return null;

    return (
      <span
        title={`${classification} — Evaluation loss: ${result.centipawn_loss} centipawns`}
        style={{
          display: "inline-block",
          marginLeft: "6px",
          fontSize: "12px",
          fontWeight: 800,
          color: qualityColors[classification] || "#999999",
          whiteSpace: "nowrap",
          verticalAlign: "middle",
        }}
      >
        {qualitySymbols[classification]}
      </span>
    );
  }

  // DISPLAY MOVE MARKER ON THE BOARD
  function renderBoardMoveMarker(square) {
    if (!engineAssistance) return null;
    if (!displayedMoveRecord || displayedMoveRecord.to !== square) {
      return null;
    }

    const isBookMove = bookMoveKeys.has(displayedMoveRecord.key);
    const result = displayedMoveQuality;

    let symbol = "…";
    let color = "#999999";
    let tooltip = "Stockfish is analyzing this move";

    if (isBookMove) {
      symbol = "📖";
      color = "#e3a83b";
      tooltip = "Played from the opening book";
    } else if (result?.status === "complete") {
      const classification = result.classification;
      symbol = qualitySymbols[classification] || "·";
      color = qualityColors[classification] || "#999999";
      tooltip = classification;
    } else if (result?.status === "error") {
      symbol = "!";
      tooltip = result.message || "Analysis failed";
    } else if (!result) {
      return null;
    }

    return (
      <span
        title={tooltip}
        style={{
          position: "absolute",
          top: "3px",
          right: "3px",
          zIndex: 5,
          minWidth: "17px",
          height: "17px",
          padding: "0 3px",
          display: "flex",
          alignItems: "center",
          justifyContent: "center",
          borderRadius: "4px",
          background: "rgba(20, 24, 30, 0.88)",
          color,
          fontSize: "12px",
          lineHeight: 1,
          fontWeight: 900,
          pointerEvents: "none",
          boxShadow: "0 1px 4px rgba(0,0,0,0.35)",
        }}
      >
        {symbol}
      </span>
    );
  }

  // PROMOTION CHOOSER
  function renderPromotionChooser(square) {
    if (!promotion || promotion.to !== square) return null;

    const pieces = ["q", "r", "b", "n"];

    return (
      <div
        className={`promotion-chooser ${
          promotion.color === "w" ? "promotion-white" : "promotion-black"
        }`}
        onClick={(event) => event.stopPropagation()}
        onMouseDown={(event) => event.stopPropagation()}
        onContextMenu={(event) => event.preventDefault()}
      >
        {pieces.map((type) => (
          <button
            key={type}
            type="button"
            title={`Promote to ${
              { q: "Queen", r: "Rook", b: "Bishop", n: "Knight" }[type]
            }`}
            onClick={() => makeMove(promotion.from, promotion.to, type)}
          >
            {pieceSymbols[promotion.color + type.toUpperCase()]}
          </button>
        ))}
      </div>
    );
  }

  // BUILD THE MAIN LINE FROM THE VARIATION TREE
  const mainlineNodeIds =
    getMainlinePathFromNode(variationTree, "root") || [];

  const mainlineNodes = mainlineNodeIds
    .map((id) => findNode(variationTree.root, id))
    .filter(Boolean);

  // Follow the preferred continuation of a variation.
  function getPreferredVariationLine(firstNode) {
    const line = [firstNode];
    let current = firstNode;

    while (current?.mainChildId) {
      const next = current.children.find(
        (child) => child.id === current.mainChildId
      );

      if (!next) break;

      line.push(next);
      current = next;
    }

    return line;
  }

  // Render alternative lines directly underneath their branching move.
  function renderInlineAlternatives(mainNode, ply) {
    const parent = findNode(
      variationTree.root,
      mainNode.parentId
    );

    const alternatives = (parent?.children || []).filter(
      (child) => child.id !== mainNode.id
    );

    if (alternatives.length === 0) return null;

    return (
      <div className="inline-variation-list">
        {alternatives.map((firstNode, variationIndex) => {
          const branchLine =
            getPreferredVariationLine(firstNode);

          return (
            <div
              className="inline-variation"
              key={firstNode.id}
            >
              <span className="inline-variation-marker">
                ↳
              </span>

              <span className="inline-variation-label">
                {variationIndex + 1}
              </span>

              <div className="inline-variation-moves">
                {branchLine.map((branchNode, offset) => {
                  const branchPly = ply + offset;

                  const branchParent = findNode(
                    variationTree.root,
                    branchNode.parentId
                  );

                  const moveKey =
                    `${branchParent?.fen || ""}|${branchNode.move.uci}`;

                  const moveNumber =
                    Math.ceil(branchPly / 2);

                  const notation =
                    branchNode.move.color === "w"
                      ? `${moveNumber}.`
                      : `${moveNumber}...`;

                  const isActive =
                    activePath[cursor - 1] === branchNode.id;

                  return (
                    <button
                      type="button"
                      key={branchNode.id}
                      className={
                        isActive
                          ? "inline-variation-move active-move"
                          : "inline-variation-move"
                      }
                      onClick={() =>
                        selectVariation(branchNode.id)
                      }
                      title="Go to this variation position"
                    >
                      <span className="variation-move-number">
                        {notation}
                      </span>

                      {branchNode.move.san}

                      {renderMoveQuality({ key: moveKey })}
                    </button>
                  );
                })}
              </div>
            </div>
          );
        })}
      </div>
    );
  }


  // RENDER
  return (
    <div className="chess-container">

      {/* LEFT COLUMN: BOARD AND MOVE HISTORY */}
      <div className="study-board-column" ref={boardColumnRef}>

        <div className="board-heading">
          <span>THE FIONA GAMBIT</span>
          <span className="game-status">{message}</span>
        </div>

        <div className="board-area">
          <div className={`board-evaluation-bar ${boardFlipped ? "evaluation-flipped" : ""}`}>
  <span className="bar-label">
    {boardFlipped ? "W" : "B"}
  </span>

  <div className="evaluation-bar">
    {boardFlipped ? (
      <>
        <div
          className="evaluation-bar-white"
          style={{ height: `${whiteAdvantage}%` }}
        />
        <div
          className="evaluation-bar-black"
          style={{ height: `${blackAdvantage}%` }}
        />
      </>
    ) : (
      <>
        <div
          className="evaluation-bar-black"
          style={{ height: `${blackAdvantage}%` }}
        />
        <div
          className="evaluation-bar-white"
          style={{ height: `${whiteAdvantage}%` }}
        />
      </>
    )}
  </div>

  <span className="bar-label">
    {boardFlipped ? "B" : "W"}
  </span>

  <span className="evaluation-score">
    {formatEvaluation()}
  </span>
</div>

          <div
            className={`chess-board ${promotion ? "promotion-active" : ""}`}
            onMouseUp={finishArrow}
            onContextMenu={(event) => event.preventDefault()}
          >
            {Array.from({ length: 8 }, (_, rowIndex) => {
  const rank = boardFlipped ? rowIndex + 1 : 8 - rowIndex;

  const displayedFiles = boardFlipped
    ? [...files].reverse()
    : files;

  return displayedFiles.map((file, fileIndex) => {
                const square = `${file}${rank}`;
                const piece = displayedGame.get(square);
                const actualFileIndex = file.charCodeAt(0) - 97;
const actualRankIndex = 8 - rank;
const light = (actualFileIndex + actualRankIndex) % 2 === 0;
                const isSelected = selected === square;
                const isLegal = legalMoves.includes(square);
                const isPromotionSquare = promotion?.to === square;

                return (
                  <div
                    key={square}
                    className={`square ${light ? "light" : "dark"} ${
  isSelected ? "selected" : ""
} ${
  isLastMoveFrom(square) ? "last-move-from" : ""
} ${
  isLastMoveTo(square) ? "last-move-to" : ""
}`}
                    style={{
                      position: "relative",
                      zIndex: isPromotionSquare ? 100 : undefined,
                      overflow: "visible",
                    }}
                    onMouseDown={(event) => startArrow(event, square)}
                    onMouseEnter={() => {
                      if (drawingFrom) setDrawingTo(square);
                    }}
                    onClick={() => {
                      if (!piece) setArrows([]);
                      selectSquare(square);
                    }}
                    onDragOver={(event) => event.preventDefault()}
                    onDrop={(event) => handleDrop(event, square)}
                  >
                    {piece && (
                      <span
                        className={`piece ${
                          piece.color === "w" ? "white-piece" : "black-piece"
                        }`}
                        draggable={
                          !displayedGame.isGameOver() &&
                          !promotion &&
                          piece.color === displayedGame.turn()
                        }
                        onDragStart={(event) => {
                          event.dataTransfer.setData("square", square);
                          setSelected(square);
                          setLegalMoves(
                            displayedGame.moves({
                              square,
                              verbose: true,
                            }).map((move) => move.to)
                          );
                        }}
                      >
                        <ChessPiece piece={piece} />
                      </span>
                    )}

                    {renderBoardMoveMarker(square)}
                    {renderPromotionChooser(square)}

                    {isLegal && (
                      <span
                        className={`move-indicator ${piece ? "capture" : ""}`}
                      />
                    )}

                    {fileIndex === 0 && (
                      <span className="rank-label">{rank}</span>
                    )}

                    {rowIndex === 7 && (
                      <span className="file-label">{file}</span>
                    )}
                  </div>
                );
              });
            })}


<svg
  className="best-move-arrow"
  viewBox="0 0 8 8"
  preserveAspectRatio="none"
>
  <defs>
    {/* Orange arrowhead: current-position best move */}
    <marker
      id="best-move-arrowhead"
      markerWidth="5"
      markerHeight="5"
      refX="3"
      refY="2.5"
      orient="auto"
    >
      <path d="M0,0 L5,2.5 L0,5 Z" fill="#e3a83b" />
    </marker>

    {/* Red arrowhead: alternative to the move just played */}
    <marker
      id="alternative-move-arrowhead"
      markerWidth="5"
      markerHeight="5"
      refX="3"
      refY="2.5"
      orient="auto"
    >
      <path d="M0,0 L5,2.5 L0,5 Z" fill="#e05252" />
    </marker>

    {/* Green arrowhead: manually drawn arrows */}
    <marker
      id="idea-arrowhead"
      markerWidth="5"
      markerHeight="5"
      refX="3"
      refY="2.5"
      orient="auto"
    >
      <path d="M0,0 L5,2.5 L0,5 Z" fill="#269b55" />
    </marker>
  </defs>

  {/* Orange: best move in the current position */}
  {bestMove && (
    <path
      d={getArrowPath(arrowFrom, arrowTo)}
      fill="none"
      stroke="#e3a83b"
      strokeWidth="0.13"
      strokeLinecap="round"
      markerEnd="url(#best-move-arrowhead)"
    />
  )}

  {/* Red: best alternative to the move just played */}
  {showAlternativeMove && (
    <path
      d={getArrowPath(alternativeArrowFrom, alternativeArrowTo)}
      fill="none"
      stroke="#e05252"
      strokeWidth="0.13"
      strokeLinecap="round"
      strokeDasharray="0.22 0.12"
      markerEnd="url(#alternative-move-arrowhead)"
    />
  )}

  {/* Green: manually drawn arrows */}
  {arrows.map((arrow, index) => (
    <path
      key={`${arrow.from}-${arrow.to}-${index}`}
      d={getArrowPath(arrow.from, arrow.to)}
      fill="none"
      stroke="#269b55"
      strokeWidth="0.13"
      strokeLinecap="round"
      markerEnd="url(#idea-arrowhead)"
    />
  ))}

  {/* Green: arrow currently being drawn */}
  {drawingFrom && drawingTo && drawingFrom !== drawingTo && (
    <path
      d={getArrowPath(drawingFrom, drawingTo)}
      fill="none"
      stroke="#269b55"
      strokeWidth="0.13"
      strokeDasharray="0.2 0.12"
      strokeLinecap="round"
      markerEnd="url(#idea-arrowhead)"
    />
  )}
</svg>

          </div>
          <div className="board-floating-tools">

  {/* FLIP BOARD */}
  <button
    type="button"
    className="board-floating-tool"
    onClick={() =>
      setBoardFlipped((current) => !current)
    }
    title="Flip board"
    aria-label="Flip board"
  >
    <RotateCw size={17} />
  </button>

  {/* SAVE GAME */}
  <button
    type="button"
    className="board-floating-tool"
    onClick={() => openLibrarySaveDialog("game")}
    title="Save game"
    aria-label="Save game"
  >
    <Save size={17} />
  </button>

  {/* NEW GAME */}
  <button
    type="button"
    className="board-floating-tool"
    onClick={restartGame}
    title="New game"
    aria-label="New game"
  >
    <Plus size={19} />
  </button>

</div>
        </div>

        {/* MATERIAL BALANCE */}
        <div className="study-material-balance">
          <span>MATERIAL BALANCE</span>
          <strong style={{ color: getMaterialColor() }}>
            {formatMaterialBalance()}
          </strong>
        </div>

        {/* BOARD CONTROLS */}
        <div className="board-controls">

  <button
    onClick={() => goToMove(cursor - 1)}
    disabled={cursor === 0}
  >
    ← Previous
  </button>

  <button
    onClick={() => goToMove(cursor + 1)}
    disabled={cursor === moveHistory.length}
  >
    Next →
  </button>

</div>
        {/* EVALUATION GRAPH */}
{engineAssistance && (
  <EvaluationGraph
    moveRecords={moveRecords}
    moveQuality={moveQuality}
    currentPly={cursor}
    onSelectPly={goToMove}
  />
)}


{!engineAssistance && (
  <div className="engine-assistance-paused">
    Evaluation graph paused during independent practice.
  </div>
)}



</div>     {/* closes study-board-column */}

  {/* RIGHT COLUMN: ANALYSIS AND GAME INFORMATION */}
  <aside className="analysis-sidebar">

        {/* ENGINE ASSISTANCE SWITCH */}
<div className="engine-assistance-control">
  <div className="engine-assistance-copy">
    <span className="engine-assistance-eyebrow">
      STUDY MODE
    </span>

    <strong>Engine Assistance</strong>

    <small>
      {engineAssistance
        ? "Suggestions and move analysis are active."
        : "Independent practice — no engine hints."}
    </small>
  </div>

  <button
    type="button"
    role="switch"
    aria-checked={engineAssistance}
    aria-label="Toggle engine assistance"
    className={`engine-assistance-switch ${
      engineAssistance ? "is-on" : "is-off"
    }`}
    onClick={toggleEngineAssistance}
  >
    <span className="engine-assistance-switch-thumb" />
  </button>
</div>

{/* STOCKFISH ANALYSIS */}
<AnalysisPanel
  fen={displayedGame.fen()}
  onAnalysis={setAnalysis}
  enabled={engineAssistance}
/>
                {/* ADDITIONAL STUDY PANELS */}

        <div
  className="study-sidebar-tabs"
  role="tablist"
  aria-label="Game Study workspace"
>
  <button
    type="button"
    role="tab"
    className={`study-sidebar-tab ${
      activeStudyTab === "moves" ? "active" : ""
    }`}
    aria-selected={activeStudyTab === "moves"}
    onClick={() => setActiveStudyTab("moves")}
  >
    <ListOrdered size={19} />
    <span>Move History</span>
  </button>

  <button
    type="button"
    role="tab"
    className={`study-sidebar-tab ${
      activeStudyTab === "insights" ? "active" : ""
    }`}
    aria-selected={activeStudyTab === "insights"}
    onClick={() => setActiveStudyTab("insights")}
  >
    <Lightbulb size={19} />
    <span>Key Insights</span>
  </button>

  <button
    type="button"
    role="tab"
    className={`study-sidebar-tab ${
      activeStudyTab === "review" ? "active" : ""
    }`}
    aria-selected={activeStudyTab === "review"}
    onClick={() => setActiveStudyTab("review")}
  >
    <FileText size={19} />
    <span>Review</span>
  </button>
</div>
{activeStudyTab === "moves" && (
  <>
    {/* MOVE HISTORY */}
    <div className="move-history move-history-below-board">

    <div className="move-history-heading">
      <span>MOVE HISTORY</span>
      <span>{mainlineNodes.length} plies</span>
    </div>

    <div className="move-history-columns">
      <span>WHITE</span>
      <span>BLACK</span>
    </div>

    <div className="move-history-list">

      {Array.from(
        { length: Math.ceil(mainlineNodes.length / 2) },
        (_, index) => {
          const whitePly = index * 2 + 1;
          const blackPly = index * 2 + 2;

          const whiteNode = mainlineNodes[whitePly - 1];
          const blackNode = mainlineNodes[blackPly - 1];

          const whiteParent = whiteNode
            ? findNode(variationTree.root, whiteNode.parentId)
            : null;

          const blackParent = blackNode
            ? findNode(variationTree.root, blackNode.parentId)
            : null;

          const whiteKey = whiteNode
            ? `${whiteParent.fen}|${whiteNode.move.uci}`
            : null;

          const blackKey = blackNode
            ? `${blackParent.fen}|${blackNode.move.uci}`
            : null;

          return (
            <div
              className="move-history-entry"
              key={whiteNode?.id || index}
            >

              {/* MAIN LINE */}
              <div className="move-history-row">

                <span className="move-number">
                  {index + 1}.
                </span>

                {whiteNode ? (
                  <button
                    type="button"
                    className={
                      activePath[cursor - 1] === whiteNode.id
                        ? "active-move"
                        : ""
                    }
                    onClick={() => selectVariation(whiteNode.id)}
                  >
                    {whiteNode.move.san}
                    {renderMoveQuality({ key: whiteKey })}
                  </button>
                ) : (
                  <span />
                )}

                {blackNode ? (
                  <button
                    type="button"
                    className={
                      activePath[cursor - 1] === blackNode.id
                        ? "active-move"
                        : ""
                    }
                    onClick={() => selectVariation(blackNode.id)}
                  >
                    {blackNode.move.san}
                    {renderMoveQuality({ key: blackKey })}
                  </button>
                ) : (
                  <span />
                )}

              </div>

              {/* ALTERNATIVES UNDER WHITE'S MOVE */}
              {whiteNode &&
                renderInlineAlternatives(whiteNode, whitePly)}

              {/* ALTERNATIVES UNDER BLACK'S MOVE */}
              {blackNode &&
                renderInlineAlternatives(blackNode, blackPly)}

            </div>
          );
        }
      )}

            {mainlineNodes.length === 0 && (
        <p className="empty-move-history">
          Your moves will appear here.
        </p>
      )}

    </div> {/* closes move-history-list */}
      </div>
  </>
)}


          <section className="study-info-card">
          <div className="study-card-heading">
            <span className="study-card-eyebrow">GAME CONTEXT</span>
            <h3>Opening Information</h3>
          </div>

          <div className="study-opening-name">
            {gameHeaders.Opening || "Opening not identified"}
          </div>

          <div className="study-opening-details">
            <div>
              <span>ECO CODE</span>
              <strong>{gameHeaders.ECO || "—"}</strong>
            </div>

            <div>
              <span>EVENT</span>
              <strong>{gameHeaders.Event || "Casual game"}</strong>
            </div>

            <div>
              <span>DATE</span>
              <strong>{gameHeaders.Date || "—"}</strong>
            </div>

            <div>
              <span>RESULT</span>
              <strong>{gameHeaders.Result || "*"}</strong>
            </div>
          </div>

          <p className="study-card-footnote">
            Opening details are taken from the imported game's PGN headers.
          </p>
                  </section>


                {activeStudyTab === "insights" && engineAssistance && (
          <section className="study-info-card">
          <div className="study-card-heading">
            <span className="study-card-eyebrow">ENGINE OBSERVATIONS</span>
            <h3>Key Insights</h3>
          </div>

                   <div className="study-insights-grid">

  {/* Overall analysis progress */}
  <div className="study-insight">
    <span>Moves analysed</span>
    <strong>
      {analysedMoves}/{moveRecords.length}
    </strong>
  </div>

  {/* White player */}
  <div className="study-player-insights">
    <div className="study-player-insights-heading">
      <span className="study-player-piece">♔</span>
      <h4>White</h4>
      <span>
        {whiteAnalysedMoves}/{whiteMoveRecords.length} analysed
      </span>
    </div>

    <div className="study-player-insights-grid">

      <button
        type="button"
        className="study-insight study-insight-button"
        disabled={whiteBrilliantMoves === 0}
        onClick={() => goToInsight("w", "Brilliant")}
        title="Inspect White's next brilliant move"
      >
        <span>Brilliant</span>
        <strong className="insight-positive">
          {whiteBrilliantMoves}
        </strong>
        <small>Click to inspect ↗</small>
      </button>

      <button
        type="button"
        className="study-insight study-insight-button"
        disabled={whiteMistakes === 0}
        onClick={() => goToInsight("w", "Mistake")}
        title="Inspect White's next mistake"
      >
        <span>Mistakes</span>
        <strong className="insight-warning">
          {whiteMistakes}
        </strong>
        <small>Click to inspect ↗</small>
      </button>

      <button
        type="button"
        className="study-insight study-insight-button"
        disabled={whiteBlunders === 0}
        onClick={() => goToInsight("w", "Blunder")}
        title="Inspect White's next blunder"
      >
        <span>Blunders</span>
        <strong className="insight-negative">
          {whiteBlunders}
        </strong>
        <small>Click to inspect ↗</small>
      </button>

    </div>
  </div>

  {/* Black player */}
  <div className="study-player-insights">
    <div className="study-player-insights-heading">
      <span className="study-player-piece">♚</span>
      <h4>Black</h4>
      <span>
        {blackAnalysedMoves}/{blackMoveRecords.length} analysed
      </span>
    </div>

    <div className="study-player-insights-grid">

      <button
        type="button"
        className="study-insight study-insight-button"
        disabled={blackBrilliantMoves === 0}
        onClick={() => goToInsight("b", "Brilliant")}
        title="Inspect Black's next brilliant move"
      >
        <span>Brilliant</span>
        <strong className="insight-positive">
          {blackBrilliantMoves}
        </strong>
        <small>Click to inspect ↗</small>
      </button>

      <button
        type="button"
        className="study-insight study-insight-button"
        disabled={blackMistakes === 0}
        onClick={() => goToInsight("b", "Mistake")}
        title="Inspect Black's next mistake"
      >
        <span>Mistakes</span>
        <strong className="insight-warning">
          {blackMistakes}
        </strong>
        <small>Click to inspect ↗</small>
      </button>

      <button
        type="button"
        className="study-insight study-insight-button"
        disabled={blackBlunders === 0}
        onClick={() => goToInsight("b", "Blunder")}
        title="Inspect Black's next blunder"
      >
        <span>Blunders</span>
        <strong className="insight-negative">
          {blackBlunders}
        </strong>
        <small>Click to inspect ↗</small>
      </button>

    </div>
  </div>

</div>

<p className="study-card-footnote">
  Player insights update as Stockfish completes move analysis.
  Click a classification to jump to that player's move.
</p>
                 </section>

        )}
        {activeStudyTab === "insights" && !engineAssistance && (
  <section className="study-info-card">
    <div className="study-card-heading">
      <span className="study-card-eyebrow">
        INDEPENDENT PRACTICE
      </span>

      <h3>Engine Insights Paused</h3>
    </div>

    <p className="study-card-footnote">
      Fiona is not evaluating your moves or identifying mistakes.
      Turn Engine Assistance back on when you want to review your play.
    </p>
  </section>
)}

        {/* WHITE AND BLACK GAME REPORT */}
                {activeStudyTab === "review" && engineAssistance && (
          <GameReportPanel
            moveRecords={moveRecords}
            moveQuality={moveQuality}
            totalMoves={moveHistory.length}
            headers={gameHeaders}
            analysedMoves={analysedMoves}
            brilliantMoves={brilliantMoves}
            mistakes={mistakes}
            blunders={blunders}
            onSelectMove={goToMove}
          />

        )}
        {activeStudyTab === "review" && !engineAssistance && (
  <section className="study-info-card">
    <div className="study-card-heading">
      <span className="study-card-eyebrow">
        INDEPENDENT PRACTICE
      </span>

      <h3>Game Review Paused</h3>
    </div>

    <p className="study-card-footnote">
      Move classifications, accuracy estimates and engine evaluations
      are hidden while Engine Assistance is off.
    </p>
  </section>
)}
           </aside>

      {/* SAVED LIBRARY DIALOG */}
      {saveDialogOpen && (
        <div
          className="study-library-backdrop"
          onMouseDown={(event) => {
            if (event.target === event.currentTarget) {
              setSaveDialogOpen(false);
            }
          }}
        >
          <section
            className="study-library-dialog"
            role="dialog"
            aria-modal="true"
            aria-labelledby="study-library-title"
          >
            <div className="study-library-dialog-heading">
              <div>
                <span className="study-card-eyebrow">
                  YOUR PERSONAL COLLECTION
                </span>

                <h2 id="study-library-title">
                  {saveDialogType === "position"
                    ? "Save Position"
                    : "Save Game"}
                </h2>
              </div>

              <button
                type="button"
                onClick={() => setSaveDialogOpen(false)}
                aria-label="Close dialog"
              >
                ×
              </button>
            </div>

            <form onSubmit={handleStudyLibrarySave}>
              <label htmlFor="study-library-name">
                {saveDialogType === "position"
                  ? "Position name"
                  : "Game name"}
              </label>

              <input
                id="study-library-name"
                type="text"
                value={saveName}
                onChange={(event) =>
                  setSaveName(event.target.value)
                }
                placeholder="Give it a memorable name"
                maxLength={80}
                required
                autoFocus
              />

              <label htmlFor="study-library-tags">
                Tags <span>(optional)</span>
              </label>

              <input
                id="study-library-tags"
                type="text"
                value={saveTags}
                onChange={(event) =>
                  setSaveTags(event.target.value)
                }
                placeholder="Opening, Tactics, Endgame"
              />

              <p className="study-library-hint">
                Separate multiple tags with commas.
              </p>

              <p className="study-library-description">
                {saveDialogType === "position"
                  ? "The exact position currently displayed on the board will be saved."
                  : "The complete active game line, including its available PGN headers, will be saved."}
              </p>

              {saveError && (
                <p className="study-library-error">
                  {saveError}
                </p>
              )}

              <div className="study-library-dialog-actions">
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
