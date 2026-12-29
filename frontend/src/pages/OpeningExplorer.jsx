
import { useEffect, useMemo, useRef, useState } from "react";
import { Chess } from "chess.js";
import ChessPiece from "../shared/ChessPiece";

import {
  BookOpen,
  Search,
  ChevronLeft,
  ChevronRight,
  Home,
  Database,
  TrendingUp,
  LoaderCircle,
  X,
  RotateCcw,
} from "lucide-react";

const API_BASE = import.meta.env.DEV
  ? "http://127.0.0.1:8000"
  : "";

const PROMOTION_PIECES = ["q", "r", "b", "n"];

const PROMOTION_NAMES = {
  q: "Queen",
  r: "Rook",
  b: "Bishop",
  n: "Knight",
};

const OPENINGS = [
  {
    name: "Sicilian Defense: Accelerated Dragon",
    eco: "B34",
    moves: ["e4", "c5", "Nf3", "Nc6", "d4", "cxd4", "Nxd4", "g6"],
  },
  {
    name: "Sicilian Defense: Hyperaccelerated Dragon",
    eco: "B27",
    moves: ["e4", "c5", "Nf3", "g6"],
  },
  {
    name: "Sicilian Defense: Dragon Variation",
    eco: "B70",
    moves: ["e4", "c5", "Nf3", "d6", "d4", "cxd4", "Nxd4", "Nf6", "Nc3", "g6"],
  },
  {
    name: "Sicilian Defense: Najdorf Variation",
    eco: "B90",
    moves: ["e4", "c5", "Nf3", "d6", "d4", "cxd4", "Nxd4", "Nf6", "Nc3", "a6"],
  },
  {
    name: "Sicilian Defense: Sveshnikov Variation",
    eco: "B33",
    moves: ["e4", "c5", "Nf3", "Nc6", "d4", "cxd4", "Nxd4", "Nf6", "Nc3", "e5"],
  },
  {
    name: "Sicilian Defense: Taimanov Variation",
    eco: "B46",
    moves: ["e4", "c5", "Nf3", "e6", "d4", "cxd4", "Nxd4", "Nc6"],
  },
  {
    name: "Sicilian Defense: Kan Variation",
    eco: "B41",
    moves: ["e4", "c5", "Nf3", "e6", "d4", "cxd4", "Nxd4", "a6"],
  },
  {
    name: "Sicilian Defense: Classical Variation",
    eco: "B56",
    moves: ["e4", "c5", "Nf3", "d6", "d4", "cxd4", "Nxd4", "Nf6", "Nc3", "Nc6"],
  },
  {
    name: "Sicilian Defense: Closed Variation",
    eco: "B23",
    moves: ["e4", "c5", "Nc3"],
  },
  {
    name: "Sicilian Defense: Alapin Variation",
    eco: "B22",
    moves: ["e4", "c5", "c3"],
  },
  {
    name: "Sicilian Defense",
    eco: "B20",
    moves: ["e4", "c5"],
  },
  {
    name: "French Defense: Advance Variation",
    eco: "C02",
    moves: ["e4", "e6", "d4", "d5", "e5"],
  },
  {
    name: "French Defense: Exchange Variation",
    eco: "C01",
    moves: ["e4", "e6", "d4", "d5", "exd5"],
  },
  {
    name: "French Defense: Winawer Variation",
    eco: "C15",
    moves: ["e4", "e6", "d4", "d5", "Nc3", "Bb4"],
  },
  {
    name: "French Defense",
    eco: "C00",
    moves: ["e4", "e6"],
  },
  {
    name: "Caro-Kann Defense: Advance Variation",
    eco: "B12",
    moves: ["e4", "c6", "d4", "d5", "e5"],
  },
  {
    name: "Caro-Kann Defense: Exchange Variation",
    eco: "B13",
    moves: ["e4", "c6", "d4", "d5", "exd5"],
  },
  {
    name: "Caro-Kann Defense",
    eco: "B10",
    moves: ["e4", "c6"],
  },
  {
    name: "Ruy Lopez: Berlin Defense",
    eco: "C65",
    moves: ["e4", "e5", "Nf3", "Nc6", "Bb5", "Nf6"],
  },
  {
    name: "Ruy Lopez: Exchange Variation",
    eco: "C68",
    moves: ["e4", "e5", "Nf3", "Nc6", "Bb5", "a6", "Bxc6"],
  },
  {
    name: "Ruy Lopez",
    eco: "C60",
    moves: ["e4", "e5", "Nf3", "Nc6", "Bb5"],
  },
  {
    name: "Italian Game: Giuoco Piano",
    eco: "C50",
    moves: ["e4", "e5", "Nf3", "Nc6", "Bc4", "Bc5"],
  },
  {
    name: "Italian Game: Two Knights Defense",
    eco: "C55",
    moves: ["e4", "e5", "Nf3", "Nc6", "Bc4", "Nf6"],
  },
  {
    name: "Italian Game",
    eco: "C50",
    moves: ["e4", "e5", "Nf3", "Nc6", "Bc4"],
  },
  {
    name: "Queen's Gambit Accepted",
    eco: "D20",
    moves: ["d4", "d5", "c4", "dxc4"],
  },
  {
    name: "Queen's Gambit Declined",
    eco: "D30",
    moves: ["d4", "d5", "c4", "e6"],
  },
  {
    name: "Queen's Gambit",
    eco: "D06",
    moves: ["d4", "d5", "c4"],
  },
  {
    name: "King's Indian Defense",
    eco: "E60",
    moves: ["d4", "Nf6", "c4", "g6", "Nc3", "Bg7"],
  },
  {
    name: "English Opening",
    eco: "A10",
    moves: ["c4"],
  },
  {
    name: "Scandinavian Defense",
    eco: "B01",
    moves: ["e4", "d5"],
  },
  {
    name: "Pirc Defense",
    eco: "B07",
    moves: ["e4", "d6", "d4", "Nf6", "Nc3", "g6"],
  },
  {
    name: "Nimzo-Indian Defense",
    eco: "E20",
    moves: ["d4", "Nf6", "c4", "e6", "Nc3", "Bb4"],
  },
  {
    name: "Slav Defense",
    eco: "D10",
    moves: ["d4", "d5", "c4", "c6"],
  },
];

function buildPosition(path) {
  const game = new Chess();

  for (const san of path) {
    game.move(san);
  }

  return game;
}

function formatNumber(value) {
  return Number(value || 0).toLocaleString("en-IN");
}

function percentage(value, total) {
  return total > 0
    ? ((Number(value || 0) / total) * 100).toFixed(1)
    : "0.0";
}

function identifyOpening(path) {
  const matches = OPENINGS.filter((opening) =>
    opening.moves.every((move, index) => path[index] === move)
  );

  if (matches.length === 0) {
    return {
      name: path.length === 0 ? "Starting Position" : "Unclassified Position",
      eco: "",
    };
  }

  return matches.reduce((best, current) =>
    current.moves.length > best.moves.length ? current : best
  );
}

function getMoveDetails(fen, move) {
  if (!fen || !move) return null;

  try {
    const position = new Chess(fen);
    let result;

    // UCI format, for example e2e4.
    if (/^[a-h][1-8][a-h][1-8][qrbn]?$/i.test(move)) {
      result = position.move({
        from: move.slice(0, 2),
        to: move.slice(2, 4),
        promotion: move[4] || "q",
      });
    } else {
      // SAN format, for example Nf3.
      result = position.move(move);
    }

    if (!result) return null;

    return {
      from: result.from,
      to: result.to,
    };
  } catch {
    return null;
  }
}

function getClassificationMarker(classification) {
  const markers = {
    brilliant: "!!",
    best: "⭐",
    excellent: "!",
    good: "✓",
    inaccuracy: "?!",
    mistake: "?",
    blunder: "??",
    miss: "×",
  };

  return markers[(classification || "").toLowerCase()] || "•";
}

function getSquarePoint(square) {
  const file = square.charCodeAt(0) - 97;
  const rank = Number(square[1]);

  return {
    x: file * 100 + 50,
    y: (8 - rank) * 100 + 50,
  };
}

export default function OpeningExplorer() {

  const [database, setDatabase] = useState("lichess");
  const [path, setPath] = useState([]);
  const [redoPath, setRedoPath] = useState([]);
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [isFlipped, setIsFlipped] = useState(false);

  const [selectedSquare, setSelectedSquare] = useState(null);
  const [promotion, setPromotion] = useState(null);
  const [searchText, setSearchText] = useState("");
  const [showSearchResults, setShowSearchResults] = useState(false);

  // Latest played-move analysis.
 const [moveAnalysis, setMoveAnalysis] = useState(null);
const [moveAnalysisLoading, setMoveAnalysisLoading] = useState(false);
const [moveAnalysisError, setMoveAnalysisError] = useState("");
// Full-game analysis report.
const [fullGameAnalysis, setFullGameAnalysis] = useState(null);
const [fullGameAnalysisLoading, setFullGameAnalysisLoading] = useState(false);
const [fullGameAnalysisError, setFullGameAnalysisError] = useState("");

// Preserve the analysis of every move we've reviewed.
const [moveAnalysisCache, setMoveAnalysisCache] = useState({});
const moveAnalysisCacheRef = useRef({});

 // Identify the most recently played move.
  const lastMove = useMemo(() => {
    if (path.length === 0) return null;

    const previousPosition = buildPosition(path.slice(0, -1));
    const lastMoveUci = path[path.length - 1];

    try {
      const move = previousPosition.move({
        from: lastMoveUci.slice(0, 2),
        to: lastMoveUci.slice(2, 4),
        promotion: lastMoveUci[4] || "q",
      });

      return {
        from: move.from,
        to: move.to,
      };
    } catch {
      return null;
    }
  }, [path]);

const analysisRequestId = useRef(0);

  const game = useMemo(() => buildPosition(path), [path]);

const fen = game.fen();
// Identify the source and destination of the last move
// in the currently reviewed position.
const lastMoveSquares = useMemo(() => {
  if (path.length === 0) return null;

  try {
    const previousGame = buildPosition(path.slice(0, -1));
    const lastMove = previousGame.move(path[path.length - 1]);

    if (!lastMove) return null;

    return {
      from: lastMove.from,
      to: lastMove.to,
    };
  } catch {
    return null;
  }
}, [path]);
// The complete line includes moves after the current review position.
const fullPath = useMemo(
  () => [...path, ...redoPath],
  [path, redoPath]
);

// Reconstruct every move and attach its saved analysis.
const moveHistory = useMemo(() => {
  const replayGame = new Chess();
  const records = [];

  for (let index = 0; index < fullPath.length; index++) {
    const previousFen = replayGame.fen();

    let move;

    try {
      move = replayGame.move(fullPath[index]);
    } catch {
      break;
    }

    if (!move) break;

    const moveUci =
      move.from +
      move.to +
      (move.promotion || "");

    const cacheKey = `${previousFen}|${moveUci}`;

    records.push({
      index,
      san: move.san,
      moveNumber: Math.floor(index / 2) + 1,
      isWhiteMove: index % 2 === 0,
      key: cacheKey,
      analysis: moveAnalysisCache[cacheKey] || null,
    });
  }

  return records;
}, [fullPath, moveAnalysisCache]);

const playedMoveSquare = moveAnalysis?.move_uci?.slice(2, 4) || "";

const playedMoveMarker = getClassificationMarker(
  moveAnalysis?.classification
);

const bestMoveDetails = useMemo(() => {
  if (!moveAnalysis || moveAnalysis.is_book_move) {
    return null;
  }

  const bestMove = getMoveDetails(
    moveAnalysis.previous_fen,
    moveAnalysis.best_move_uci || moveAnalysis.best_move
  );

  if (!bestMove) return null;

  const playedUci = moveAnalysis.move_uci || "";

  if (playedUci.slice(0, 4) === bestMove.from + bestMove.to) {
    return null;
  }

  return bestMove;
}, [moveAnalysis]);


  const currentOpening = useMemo(
    () => identifyOpening(path),
    [path]
  );

  const filteredOpenings = OPENINGS.filter((opening) =>
    opening.name.toLowerCase().includes(searchText.trim().toLowerCase())
  );

  const legalMoves = selectedSquare
    ? game.moves({
        square: selectedSquare,
        verbose: true,
      })
    : [];

  const legalDestinations = legalMoves.map((move) => move.to);

  // Fetch opening database statistics for the current position.
  useEffect(() => {
    const controller = new AbortController();

    async function fetchOpeningData() {
      setLoading(true);
      setError("");

      try {
        const response = await fetch(`${API_BASE}/opening-explorer`, {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
          },
          body: JSON.stringify({
            fen,
            database,
            moves: 12,
          }),
          signal: controller.signal,
        });

        const result = await response.json();

        if (!response.ok) {
          throw new Error(
            result.detail || "Unable to retrieve opening data."
          );
        }

        setData(result);
      } catch (err) {
        if (err.name !== "AbortError") {
          setError(err.message || "Opening database unavailable.");
          setData(null);
        }
      } finally {
        if (!controller.signal.aborted) {
          setLoading(false);
        }
      }
    }

    fetchOpeningData();

    return () => controller.abort();
  }, [fen, database]);

  // Analyse the current move, or retrieve its saved analysis.
useEffect(() => {
  const requestId = ++analysisRequestId.current;

  if (path.length === 0) {
    setMoveAnalysis(null);
    setMoveAnalysisError("");
    setMoveAnalysisLoading(false);
    return;
  }

  const controller = new AbortController();

  async function analyseLastMove() {
    try {
      // Reconstruct the position before the last move.
      const previousGame = buildPosition(path.slice(0, -1));

      const previousFen = previousGame.fen();

      const playedMove = previousGame.move(
        path[path.length - 1]
      );

      if (!playedMove) {
        throw new Error(
          "Could not reconstruct the last played move."
        );
      }

      const moveUci =
        playedMove.from +
        playedMove.to +
        (playedMove.promotion || "");

      const cacheKey = `${previousFen}|${moveUci}`;

      // Use previously saved analysis when available.
      const cachedAnalysis =
        moveAnalysisCacheRef.current[cacheKey];

      if (cachedAnalysis) {
        if (requestId === analysisRequestId.current) {
          setMoveAnalysis(cachedAnalysis);
          setMoveAnalysisError("");
          setMoveAnalysisLoading(false);
        }

        return;
      }

      setMoveAnalysis(null);
      setMoveAnalysisError("");
      setMoveAnalysisLoading(true);

      // Ask Stockfish to evaluate the move.
      const analysisResponse = await fetch(
        `${API_BASE}/analyze-move`,
        {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
          },
          body: JSON.stringify({
            fen: previousFen,
            move_uci: moveUci,
            time_limit: 0.4,
          }),
          signal: controller.signal,
        }
      );

      const analysisData = await analysisResponse.json();

      if (!analysisResponse.ok) {
        throw new Error(
          analysisData.detail ||
          "Stockfish move analysis failed."
        );
      }

      // Check whether the move belongs to the opening book.
      const bookResponse = await fetch(
        `${API_BASE}/opening-book`,
        {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
          },
          body: JSON.stringify({
            fen: previousFen,
          }),
          signal: controller.signal,
        }
      );

      let isBookMove = false;

      if (bookResponse.ok) {
        const bookData = await bookResponse.json();

        isBookMove = (bookData.moves || []).some((item) => {
          const bookUci =
            typeof item === "string"
              ? item
              : item.uci || item.move_uci || item.move;

          return bookUci === moveUci;
        });
      }

      if (requestId !== analysisRequestId.current) {
        return;
      }

      const analysisResult = {
        ...analysisData,
        is_book_move: isBookMove,
        move_uci: moveUci,
        previous_fen: previousFen,
      };

      // Save the result so it remains available during navigation.
      moveAnalysisCacheRef.current = {
        ...moveAnalysisCacheRef.current,
        [cacheKey]: analysisResult,
      };

      setMoveAnalysisCache((previous) => ({
        ...previous,
        [cacheKey]: analysisResult,
      }));

      setMoveAnalysis(analysisResult);
    } catch (err) {
      if (
        err.name !== "AbortError" &&
        requestId === analysisRequestId.current
      ) {
        setMoveAnalysisError(
          err.message || "Could not analyse the played move."
        );
      }
    } finally {
      if (requestId === analysisRequestId.current) {
        setMoveAnalysisLoading(false);
      }
    }
  }

  analyseLastMove();

  return () => {
    controller.abort();
  };
}, [path]);

  const totalGames = data
    ? Number(data.white || 0) +
      Number(data.draws || 0) +
      Number(data.black || 0)
    : 0;

  // Any new move creates a new branch and clears the old forward history.
  function updatePosition(nextPath) {
    setPath(nextPath);
    setRedoPath([]);
    setSelectedSquare(null);
    setError("");
    setPromotion(null);
  }

  function playMove(from, to, promotionPiece = null) {
  try {
    const nextGame = new Chess(fen);

    // Find the legal move before attempting to play it.
    const legalMove = nextGame.moves({
      square: from,
      verbose: true,
    }).find((move) => move.to === to);

    if (!legalMove) return false;

    // Ask the player to choose when a pawn reaches the last rank.
    if (legalMove.promotion && !promotionPiece) {
      setPromotion({
        from,
        to,
        color: nextGame.turn(),
      });

      setSelectedSquare(null);
      return true;
    }

    // Only allow the four legal promotion choices.
    if (
      legalMove.promotion &&
      !PROMOTION_PIECES.includes(promotionPiece)
    ) {
      return false;
    }

    const moveInput = { from, to };

    if (legalMove.promotion) {
      moveInput.promotion = promotionPiece;
    }

    const move = nextGame.move(moveInput);

    if (!move) return false;

    updatePosition([...path, move.san]);

    setPromotion(null);
    return true;
  } catch {
    return false;
  }
}
function choosePromotion(type) {
  if (!promotion || !PROMOTION_PIECES.includes(type)) {
    return;
  }

  const pendingMove = promotion;

  setPromotion(null);

  const moved = playMove(
    pendingMove.from,
    pendingMove.to,
    type
  );

  if (!moved) {
    setError("Unable to complete the promotion.");
  }
}

  function handleSquareClick(square) {
    const piece = game.get(square);

    if (!selectedSquare) {
      if (piece && piece.color === game.turn()) {
        setSelectedSquare(square);
      }
      return;
    }

    if (selectedSquare === square) {
      setSelectedSquare(null);
      return;
    }

    if (piece && piece.color === game.turn()) {
      setSelectedSquare(square);
      return;
    }

    const moved = playMove(selectedSquare, square);

    if (!moved) {
      setSelectedSquare(null);
    }
  }

  // Drag-and-drop support.
  function handleDragStart(event, square) {
    const piece = game.get(square);

    if (!piece || piece.color !== game.turn()) {
      event.preventDefault();
      return;
    }

    event.dataTransfer.setData("text/plain", square);
    event.dataTransfer.effectAllowed = "move";
    setSelectedSquare(square);
  }

  function handleDragOver(event) {
    event.preventDefault();
    event.dataTransfer.dropEffect = "move";
  }

  function handleDrop(event, targetSquare) {
    event.preventDefault();

    const fromSquare = event.dataTransfer.getData("text/plain");

    if (!fromSquare || fromSquare === targetSquare) {
      setSelectedSquare(null);
      return;
    }

    const moved = playMove(fromSquare, targetSquare);

    if (!moved) {
      setSelectedSquare(null);
    }
  }

  function playVariation(uci) {
  if (!uci || uci.length < 4) return;

  const promotionPiece = uci[4]
    ? uci[4].toLowerCase()
    : null;

  const moved = playMove(
    uci.slice(0, 2),
    uci.slice(2, 4),
    promotionPiece
  );

  if (!moved) {
    setError("This continuation could not be played.");
  }
}
  // Analyse the complete move history with Stockfish.
async function analyzeEntireLine() {
  if (fullPath.length === 0) {
    setFullGameAnalysisError("Play or load some moves before analysing.");
    return;
  }

  setFullGameAnalysisLoading(true);
  setFullGameAnalysisError("");
  setFullGameAnalysis(null);

  try {
    const response = await fetch(`${API_BASE}/analyze-game`, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        moves: fullPath,
        time_limit: 0.25,
      }),
    });

    const result = await response.json();

    if (!response.ok) {
      throw new Error(
        result.detail || "Full-game analysis failed."
      );
    }

    if (!result.success || !Array.isArray(result.results)) {
      throw new Error("The engine returned an invalid analysis report.");
    }

    setFullGameAnalysis(result);
  } catch (err) {
    setFullGameAnalysisError(
      err.message || "Unable to analyse the complete game."
    );
  } finally {
    setFullGameAnalysisLoading(false);
  }
}

  // Move backward one ply and preserve it for Redo.
  function undoMove() {
    if (path.length === 0) return;

    const lastMove = path[path.length - 1];

    setRedoPath((previous) => [lastMove, ...previous]);
    setPath((previous) => previous.slice(0, -1));
    setSelectedSquare(null);
    setError("");
  }

  // Jump to a particular position without deleting the remaining moves.
function reviewPosition(ply) {
  const completeLine = [...path, ...redoPath];

  const safePly = Math.max(
    0,
    Math.min(ply, completeLine.length)
  );

  setPath(completeLine.slice(0, safePly));
  setRedoPath(completeLine.slice(safePly));

  setSelectedSquare(null);
  setError("");
}

  // Replay the next move from the saved forward history.
  function redoMove() {
    if (redoPath.length === 0) return;

    const nextMove = redoPath[0];

    setPath((previous) => [...previous, nextMove]);
    setRedoPath((previous) => previous.slice(1));
    setSelectedSquare(null);
    setError("");
  }

  // Return directly to the initial chess position.
 function resetPosition() {
  reviewPosition(0);
}
  function selectOpening(opening) {
    try {
      const nextGame = new Chess();

      for (const san of opening.moves) {
        nextGame.move(san);
      }

      setPath(opening.moves);
      setRedoPath([]);
      setSelectedSquare(null);
      setSearchText(opening.name);
      setShowSearchResults(false);
      setError("");
    } catch {
      setError("Unable to load this opening.");
    }
  }

  function clearSearch() {
    setSearchText("");
    setShowSearchResults(false);
  }

  // Keyboard navigation: left, right and Home.
  useEffect(() => {
    function handleKeyboardNavigation(event) {
      const target = event.target;

      if (
        target instanceof HTMLElement &&
        (
          target.tagName === "INPUT" ||
          target.tagName === "TEXTAREA" ||
          target.tagName === "SELECT" ||
          target.isContentEditable
        )
      ) {
        return;
      }

      if (event.key === "ArrowLeft") {
        event.preventDefault();
        undoMove();
      }

      if (event.key === "ArrowRight") {
        event.preventDefault();
        redoMove();
      }

      if (event.key === "Home") {
        event.preventDefault();
        resetPosition();
      }
    }

    window.addEventListener("keydown", handleKeyboardNavigation);

    return () => {
      window.removeEventListener("keydown", handleKeyboardNavigation);
    };
  }, [path, redoPath]);

  const moves = data?.moves || [];
  // Full-game report calculations.
const fullGameResults = fullGameAnalysis?.results || [];

const gameReport = useMemo(() => {
  if (fullGameResults.length === 0) {
    return null;
  }

  const getAccuracy = (results) => {
    if (results.length === 0) return 0;

    const total = results.reduce((sum, move) => {
      const loss = Math.max(
        0,
        Number(move.centipawn_loss || 0)
      );

      // Fiona's custom accuracy estimate.
      return sum + 100 * Math.exp(-0.004 * loss);
    }, 0);

    return total / results.length;
  };

  const whiteMoves = fullGameResults.filter(
    (move) => move.color === "white" || move.color === "w"
  );

  const blackMoves = fullGameResults.filter(
    (move) => move.color === "black" || move.color === "b"
  );

  const classifications = [
    "Brilliant",
    "Best",
    "Excellent",
    "Good",
    "Inaccuracy",
    "Mistake",
    "Blunder",
    "Miss",
  ];

  const breakdown = Object.fromEntries(
    classifications.map((classification) => [
      classification,
      fullGameResults.filter(
        (move) =>
          (move.classification || "").toLowerCase() ===
          classification.toLowerCase()
      ).length,
    ])
  );

  const sortedByLoss = [...fullGameResults].sort(
    (a, b) =>
      Number(b.centipawn_loss || 0) -
      Number(a.centipawn_loss || 0)
  );

  return {
    whiteAccuracy: getAccuracy(whiteMoves),
    blackAccuracy: getAccuracy(blackMoves),
    whiteMoves: whiteMoves.length,
    blackMoves: blackMoves.length,
    breakdown,
    bestMove: [...fullGameResults].sort(
      (a, b) =>
        Number(a.centipawn_loss || 0) -
        Number(b.centipawn_loss || 0)
    )[0],
    worstMove: sortedByLoss[0],
  };
}, [fullGameResults]);

  return (
    <div className="page-content explorer-page">
      <div className="page-intro">
        <span className="section-eyebrow">
          CHESS THEORY · POSITION DATABASE
        </span>

        <h1>Opening Explorer</h1>

        <p>
          Explore established chess theory through real game
          statistics and opening variations.
        </p>
      </div>

      <div className="explorer-toolbar">
  <div className="explorer-player-mode">
    <div className="explorer-player-mode-heading">
      <Database size={19} />

      <div>
        <span className="section-eyebrow">PLAYER DATABASE</span>
        <small>Choose whose games shape the statistics</small>
      </div>
    </div>

    <div
      className="explorer-player-toggle"
      role="group"
      aria-label="Select player database"
    >
      <button
        type="button"
        className={database === "lichess" ? "active" : ""}
        onClick={() => setDatabase("lichess")}
        aria-pressed={database === "lichess"}
      >
        All Players
      </button>

      <button
        type="button"
        className={database === "masters" ? "active" : ""}
        onClick={() => setDatabase("masters")}
        aria-pressed={database === "masters"}
      >
        Elite Players
      </button>
    </div>
  </div>

  <p className="explorer-player-mode-description">
    {database === "lichess"
      ? "Statistics from Lichess rated games across rating levels."
      : "Statistics from the Lichess Masters game database."}
  </p>
</div>

      <div className="explorer-search-section">
        <div className="explorer-search-box">
          <Search size={19} />

          <input
            type="text"
            value={searchText}
            placeholder="Search openings... e.g. Sicilian Defense"
            onChange={(event) => {
              setSearchText(event.target.value);
              setShowSearchResults(true);
            }}
            onFocus={() => setShowSearchResults(true)}
            onKeyDown={(event) => {
              if (event.key === "Enter" && filteredOpenings.length > 0) {
                selectOpening(filteredOpenings[0]);
              }

              if (event.key === "Escape") {
                setShowSearchResults(false);
              }
            }}
          />

          {searchText && (
            <button
              className="explorer-search-clear"
              onClick={clearSearch}
              aria-label="Clear search"
            >
              <X size={17} />
            </button>
          )}
        </div>

        {showSearchResults && searchText.trim() && (
          <div className="explorer-search-results">
            {filteredOpenings.length > 0 ? (
              filteredOpenings.map((opening) => (
                <button
                  key={`${opening.name}-${opening.eco}`}
                  onClick={() => selectOpening(opening)}
                >
                  <span>
                    <strong>{opening.name}</strong>
                    <small>ECO {opening.eco}</small>
                  </span>

                  <BookOpen size={17} />
                </button>
              ))
            ) : (
              <div className="explorer-search-empty">
                No matching opening in the built-in catalogue.
              </div>
            )}
          </div>
        )}
      </div>

      <div className="explorer-layout">
        <section className="explorer-main">
          <div className="explorer-position-card">
            <div className="explorer-card-heading">
              <div>
                <span className="section-eyebrow">
                  CURRENT POSITION
                </span>

                <h2>{currentOpening.name}</h2>

                {currentOpening.eco && (
                  <span className="explorer-eco">
                    ECO {currentOpening.eco}
                  </span>
                )}
              </div>

              <BookOpen size={24} />
            </div>


<div className="explorer-board">
  <div className="explorer-board-grid">
    {Array.from({ length: 8 }, (_, row) =>
  Array.from({ length: 8 }, (_, col) => {
    const actualFile = isFlipped ? 7 - col : col;
    const actualRank = isFlipped ? row + 1 : 8 - row;

    const square = "abcdefgh"[actualFile] + actualRank;

        const piece = game.get(square);
        const isLight = (row + col) % 2 === 0;
const isSelected = selectedSquare === square;

const isLastMoveFrom =
  lastMoveSquares?.from === square;

const isLastMoveTo =
  lastMoveSquares?.to === square;

const isLegalDestination =
  legalDestinations.includes(square);
        const isBookMoveSquare =
          Boolean(moveAnalysis?.is_book_move) &&
          playedMoveSquare === square;

        const isPlayedMoveSquare =
          !moveAnalysis?.is_book_move &&
          Boolean(moveAnalysis) &&
          playedMoveSquare === square;

        return (
          <button
            type="button"
            key={square}
            draggable={Boolean(
              piece && piece.color === game.turn()
            )}
            onDragStart={(event) =>
              handleDragStart(event, square)
            }
            onDragOver={handleDragOver}
            onDrop={(event) =>
              handleDrop(event, square)
            }
            onDragEnd={() => setSelectedSquare(null)}
            className={[
  "explorer-square",
  isLight ? "light" : "dark",
  isSelected ? "selected-square" : "",
  isLastMoveFrom ? "last-move-from" : "",
  isLastMoveTo ? "last-move-to" : "",
  isLegalDestination ? "legal-destination" : "",
].join(" ")}

style={{
  background: isSelected
    ? "rgba(196, 164, 106, 0.62)"
    : isLight
      ? "rgba(146, 164, 184, 0.42)"
      : "rgba(34, 48, 65, 0.52)",
}}
            onClick={() => handleSquareClick(square)}
            aria-label={`${square}${
              piece
                ? ` ${piece.color === "w" ? "white" : "black"} ${piece.type}`
                : ""
            }`}
          >
            {col === 0 && (
  <span className="rank-coordinate">
    {actualRank}
  </span>
)}

            {row === 7 && (
  <span className="file-coordinate">
    {"abcdefgh"[actualFile]}
  </span>
)}

            {piece && (
  <span
    className={`explorer-piece ${
      piece.color === "w"
        ? "white-piece"
        : "black-piece"
    }`}
  >
    <ChessPiece piece={piece} />
  </span>
)}

            {/* Opening book move: only this marker */}
            {isBookMoveSquare && (
              <span
                className="board-move-marker book-move-marker"
                title="Opening Book Move"
              >
                📖
              </span>
            )}

            {/* Actual classification of the played move */}
            {isPlayedMoveSquare && (
              <span
                className="board-move-marker classification-move-marker"
                title={`Played move: ${moveAnalysis.classification}`}
              >
                {playedMoveMarker}
              </span>
            )}

            {isLegalDestination && !piece && (
              <span className="legal-move-dot" />
            )}

            {isLegalDestination && piece && (
              <span className="legal-capture-ring" />
            )}
          </button>
        );
      })
    )}

    {/* Stockfish recommended move arrow */}
    {bestMoveDetails && (
      <svg
  className="best-move-arrow"
  viewBox="0 0 800 800"
  style={{
    transform: isFlipped ? "rotate(180deg)" : "none",
  }}
        preserveAspectRatio="none"
        aria-hidden="true"
      >
        <defs>
          <marker
            id="bestMoveArrowHead"
            markerWidth="7"
            markerHeight="7"
            refX="5"
            refY="3"
            orient="auto"
            markerUnits="strokeWidth"
          >
            <path
              d="M0,0 L0,6 L6,3 z"
              fill="#f0c76a"
            />
          </marker>
        </defs>

        <line
          x1={getSquarePoint(bestMoveDetails.from).x}
          y1={getSquarePoint(bestMoveDetails.from).y}
          x2={getSquarePoint(bestMoveDetails.to).x}
          y2={getSquarePoint(bestMoveDetails.to).y}
          stroke="#f0c76a"
          strokeWidth="9"
          strokeLinecap="round"
          markerEnd="url(#bestMoveArrowHead)"
        />
      </svg>
    )}
  </div>
  {promotion && (
  <div
    className="explorer-promotion-backdrop"
    onMouseDown={(event) => {
      if (event.target === event.currentTarget) {
        setPromotion(null);
        setSelectedSquare(null);
      }
    }}
  >
    <div
      className="explorer-promotion-dialog"
      role="dialog"
      aria-modal="true"
      aria-label="Choose promotion piece"
    >
      <span className="explorer-promotion-title">
        CHOOSE YOUR PROMOTION
      </span>

      <div className="explorer-promotion-options">
        {PROMOTION_PIECES.map((type) => (
          <button
            key={type}
            type="button"
            onClick={() => choosePromotion(type)}
            aria-label={`Promote to ${PROMOTION_NAMES[type]}`}
            title={`Promote to ${PROMOTION_NAMES[type]}`}
          >
            <span className="explorer-promotion-piece">
              <ChessPiece
                piece={{
                  color: promotion.color,
                  type,
                }}
              />
            </span>

            <small>{PROMOTION_NAMES[type]}</small>
          </button>
        ))}
      </div>

      <button
        type="button"
        className="explorer-promotion-cancel"
        onClick={() => {
          setPromotion(null);
          setSelectedSquare(null);
        }}
      >
        Cancel
      </button>
    </div>
  </div>
)}
</div>

            <div className="explorer-controls">
              <button onClick={undoMove} disabled={path.length === 0}>
                <ChevronLeft size={16} />
                Undo
              </button>

              <button onClick={redoMove} disabled={redoPath.length === 0}>
                Redo
                <ChevronRight size={16} />
              </button>

              <button
  type="button"
  onClick={() => setIsFlipped((previous) => !previous)}
  aria-pressed={isFlipped}
  title="Flip board orientation"
>
  <RotateCcw size={16} />
  {isFlipped ? "White View" : "Flip Board"}
</button>

              <button onClick={resetPosition} disabled={path.length === 0}>
                <Home size={16} />
                Start Position
              </button>
            </div>

            <div className="explorer-board-hint">
              Drag a piece to move it, or click a piece and then its destination.
            </div>

            <div className="explorer-move-history">

  <div className="explorer-history-heading">
    <span>MOVE HISTORY</span>
    <small>Click any move to review it</small>
  </div>

  <div className="explorer-history-list">

    {moveHistory.length === 0 ? (
      <span className="explorer-history-empty">
        Starting position — no moves played yet.
      </span>
    ) : (
      moveHistory.map((item) => (
        <div
          key={item.key}
          className="explorer-history-entry"
        >

          {item.isWhiteMove && (
            <span className="explorer-history-number">
              {item.moveNumber}.
            </span>
          )}

          <button
            type="button"
            className={[
              "explorer-history-move",
              item.index < path.length ? "played" : "future",
              item.index === path.length - 1 ? "current" : "",
            ].join(" ")}
            onClick={() => reviewPosition(item.index + 1)}
            title={`Review position after ${item.san}`}
          >

            <span>{item.san}</span>

            {item.analysis ? (
              <span
                className={[
                  "explorer-history-marker",
                  item.analysis.is_book_move
                    ? "book"
                    : (item.analysis.classification || "").toLowerCase(),
                ].join(" ")}
                title={
                  item.analysis.is_book_move
                    ? "Opening Book Move"
                    : item.analysis.classification || "Analysed"
                }
              >
                {item.analysis.is_book_move
                  ? "📖"
                  : getClassificationMarker(
                      item.analysis.classification
                    )}
              </span>
            ) : (
              item.index === path.length - 1 &&
              moveAnalysisLoading && (
                <span className="explorer-history-pending">
                  ...
                </span>
              )
            )}

          </button>

        </div>
      ))
    )}

  </div>

  <div className="explorer-history-footer">
    <span>
      Position {path.length} of {fullPath.length}
    </span>

    {path.length < fullPath.length && (
      <button
        type="button"
        onClick={() => reviewPosition(fullPath.length)}
      >
        Jump to latest <ChevronRight size={14} />
      </button>
    )}
  </div>

</div>
          </div>

          {/* STOCKFISH MOVE ANALYSIS */}
          <div className="explorer-move-analysis">
            <div className="explorer-card-heading">
              <div>
                <span className="section-eyebrow">
                  ENGINE EVALUATION
                </span>

                <h2>Move Analysis</h2>
              </div>

              <span
                className={`analysis-engine-dot ${
                  moveAnalysisLoading ? "engine-thinking" : ""
                }`}
              />
            </div>

            {path.length === 0 && (
              <p className="analysis-placeholder">
                Play a move to receive Stockfish analysis and opening-book
                classification.
              </p>
            )}

            {moveAnalysisLoading && (
              <p className="analysis-placeholder">
                <LoaderCircle size={16} className="spin" />
                Stockfish is evaluating your move...
              </p>
            )}

            {moveAnalysisError && (
              <p className="analysis-error">
                {moveAnalysisError}
              </p>
            )}


{moveAnalysis && (
  <>
    <div className="move-analysis-badges">

      {/* Book move takes priority over every classification */}
      {moveAnalysis.is_book_move ? (
        <span className="move-analysis-badge book">
          📖 BOOK MOVE
        </span>
      ) : (
        <span
          className={`move-analysis-badge ${
            (moveAnalysis.classification || "").toLowerCase()
          }`}
        >
          {(moveAnalysis.classification || "ANALYSED").toUpperCase()}
        </span>
      )}

    </div>

    <div className="move-analysis-grid">
      <div className="result-item">
        <span className="result-label">PLAYED MOVE</span>
        <strong>{moveAnalysis.played_move || "—"}</strong>
      </div>

      <div className="result-item">
        <span className="result-label">BEST MOVE</span>
        <strong>{moveAnalysis.best_move || "—"}</strong>
      </div>

      <div className="result-item">
        <span className="result-label">CENTIPAWN LOSS</span>
        <strong>
          {moveAnalysis.centipawn_loss ?? "—"}
        </strong>
      </div>

      <div className="result-item">
        <span className="result-label">ENGINE DEPTH</span>
        <strong>
          {moveAnalysis.depth_after ?? "—"}
        </strong>
      </div>
    </div>

    {moveAnalysis.possible_sacrifice && (
      <p className="analysis-placeholder">
        Possible sacrifice detected by the engine.
      </p>
    )}

    {moveAnalysis.game_over && (
      <p className="game-over-message">
        This game has ended.
      </p>
    )}
  </>
)}

          </div>
                    {/* COMPLETE GAME ANALYSIS */}
          <div className="explorer-full-analysis">
            <div className="explorer-card-heading">
              <div>
                <span className="section-eyebrow">
                  COMPLETE GAME REVIEW
                </span>

                <h2>Analyze Entire Line</h2>
              </div>

              <TrendingUp size={23} />
            </div>

            <p className="analysis-placeholder">
              Let Stockfish review every move and identify the
              strongest and weakest decisions in this game.
            </p>

            <button
              type="button"
              className="explorer-analyze-game-button"
              onClick={analyzeEntireLine}
              disabled={
                fullPath.length === 0 ||
                fullGameAnalysisLoading
              }
            >
              {fullGameAnalysisLoading ? (
                <>
                  <LoaderCircle size={17} className="spin" />
                  Analysing complete game...
                </>
              ) : (
                <>
                  <TrendingUp size={17} />
                  Analyze Entire Line ({fullPath.length} moves)
                </>
              )}
            </button>

            {fullGameAnalysisError && (
              <p className="analysis-error">
                {fullGameAnalysisError}
              </p>
            )}

            {gameReport && (
              <div className="explorer-game-report">
                <div className="explorer-report-heading">
                  <span className="section-eyebrow">
                    FIONA GAME REPORT
                  </span>

                  <h3>Performance Overview</h3>
                </div>

                <div className="explorer-report-accuracy">
                  <div>
                    <span>WHITE ACCURACY</span>
                    <strong>
                      {gameReport.whiteAccuracy.toFixed(1)}%
                    </strong>
                    <small>{gameReport.whiteMoves} moves</small>
                  </div>

                  <div>
                    <span>BLACK ACCURACY</span>
                    <strong>
                      {gameReport.blackAccuracy.toFixed(1)}%
                    </strong>
                    <small>{gameReport.blackMoves} moves</small>
                  </div>
                </div>

                <div className="explorer-report-section">
                  <h3>Move Classification</h3>

                  <div className="explorer-report-breakdown">
                    {Object.entries(gameReport.breakdown).map(
                      ([classification, count]) => (
                        <div key={classification}>
                          <span>{classification}</span>
                          <strong>{count}</strong>
                        </div>
                      )
                    )}
                  </div>
                </div>

                <div className="explorer-report-highlights">
                  <div>
                    <span>LOWEST CENTIPAWN LOSS</span>
                    <strong>
                      {gameReport.bestMove?.played_move || "—"}
                    </strong>
                  </div>

                  <div>
                    <span>HIGHEST CENTIPAWN LOSS</span>
                    <strong>
                      {gameReport.worstMove?.played_move || "—"}
                    </strong>
                    <small>
                      {gameReport.worstMove
                        ? `${gameReport.worstMove.centipawn_loss} CPL`
                        : ""}
                    </small>
                  </div>
                </div>

                <div className="explorer-report-section">
                  <h3>Move-by-Move Review</h3>
                  <p className="analysis-placeholder">
                    Select a move to jump to that position on the board.
                  </p>

                  <div className="explorer-report-moves">
                    {fullGameResults.map((move, index) => {
                      const ply = Number(move.ply || index + 1);

                      return (
                        <button
                          type="button"
                          key={`${ply}-${move.played_move}`}
                          onClick={() => reviewPosition(ply)}
                          className="explorer-report-move"
                        >
                          <span>
                            {move.move_number || Math.ceil(ply / 2)}
                            {move.color === "black" || move.color === "b"
                              ? "..."
                              : "."}
                          </span>

                          <strong>
                            {move.played_move || "—"}
                          </strong>

                          <span
                            className={`explorer-history-marker ${
                              (move.classification || "").toLowerCase()
                            }`}
                          >
                            {getClassificationMarker(move.classification)}
                          </span>

                          <small>
                            {move.classification || "Analysed"}
                          </small>

                          <small>
                            {Number(move.centipawn_loss || 0)} CPL
                          </small>
                        </button>
                      );
                    })}
                  </div>
                </div>

                <p className="explorer-report-disclaimer">
                  Fiona Accuracy is a custom estimate based on
                  Stockfish centipawn loss. It is not equivalent
                  to Chess.com accuracy.
                </p>
              </div>
            )}
          </div>

          <div className="explorer-statistics">
            <div className="explorer-card-heading">
              <div>
                <span className="section-eyebrow">
                  DATABASE STATISTICS
                </span>

                <h2>Game outcomes</h2>
              </div>

              <TrendingUp size={23} />
            </div>

            <div className="explorer-total">
              <span>Total games</span>
              <strong>{formatNumber(totalGames)}</strong>
            </div>

            <div className="outcome-bar">
              <span
                className="white-outcome"
                style={{
                  width: `${percentage(data?.white, totalGames)}%`,
                }}
              />

              <span
                className="draw-outcome"
                style={{
                  width: `${percentage(data?.draws, totalGames)}%`,
                }}
              />

              <span
                className="black-outcome"
                style={{
                  width: `${percentage(data?.black, totalGames)}%`,
                }}
              />
            </div>

            <div className="outcome-grid">
              <div>
                <span className="outcome-dot white-dot" />
                <span>White wins</span>
                <strong>{percentage(data?.white, totalGames)}%</strong>
                <small>{formatNumber(data?.white)}</small>
              </div>

              <div>
                <span className="outcome-dot draw-dot" />
                <span>Draws</span>
                <strong>{percentage(data?.draws, totalGames)}%</strong>
                <small>{formatNumber(data?.draws)}</small>
              </div>

              <div>
                <span className="outcome-dot black-dot" />
                <span>Black wins</span>
                <strong>{percentage(data?.black, totalGames)}%</strong>
                <small>{formatNumber(data?.black)}</small>
              </div>
            </div>
          </div>
        </section>

        <aside className="explorer-variations">
          <div className="explorer-card-heading">
            <div>
              <span className="section-eyebrow">
                CONTINUATIONS
              </span>

              <h2>Explore moves</h2>
            </div>

            <Search size={21} />
          </div>

          {loading && (
            <div className="explorer-message">
              <LoaderCircle className="spin" size={22} />
              <span>Searching opening database...</span>
            </div>
          )}

          {error && (
            <div className="explorer-error">
              {error}
            </div>
          )}

          {!loading && !error && moves.length === 0 && (
            <div className="explorer-message">
              No opening continuations found for this position.
            </div>
          )}

          {!loading && moves.length > 0 && (
            <div className="variation-list">
              {moves.map((move, index) => {
                const moveTotal =
                  Number(move.white || 0) +
                  Number(move.draws || 0) +
                  Number(move.black || 0);

                return (
                  <button
                    key={move.uci}
                    className="variation-item"
                    onClick={() => playVariation(move.uci)}
                  >
                    <div className="variation-top">
                      <span className="variation-number">
                        {String(index + 1).padStart(2, "0")}
                      </span>

                      <strong>{move.san}</strong>

                      <span className="variation-games">
                        {formatNumber(moveTotal)} games
                      </span>
                    </div>

                    <div className="variation-bar">
                      <span
                        className="white-outcome"
                        style={{
                          width: `${percentage(move.white, moveTotal)}%`,
                        }}
                      />

                      <span
                        className="draw-outcome"
                        style={{
                          width: `${percentage(move.draws, moveTotal)}%`,
                        }}
                      />

                      <span
                        className="black-outcome"
                        style={{
                          width: `${percentage(move.black, moveTotal)}%`,
                        }}
                      />
                    </div>

                    <div className="variation-bottom">
                      <span>
                        White {percentage(move.white, moveTotal)}%
                      </span>

                      <span>
                        Draw {percentage(move.draws, moveTotal)}%
                      </span>

                      <span>
                        Black {percentage(move.black, moveTotal)}%
                      </span>
                    </div>
                  </button>
                );
              })}
            </div>
          )}
        </aside>
      </div>
    </div>
  );
}