import "./ChessPiece.css";

const PIECE_NAMES = {
  k: "king",
  q: "queen",
  r: "rook",
  b: "bishop",
  n: "knight",
  p: "pawn",
};

/**
 * Shared marble chess piece used by all Fiona Gambit boards.
 *
 * Pass the chess.js piece object:
 * <ChessPiece piece={piece} />
 */
export default function ChessPiece({ piece, className = "" }) {
  if (!piece || !PIECE_NAMES[piece.type] || !["w", "b"].includes(piece.color)) {
    return null;
  }

  const colorName = piece.color === "w" ? "white" : "black";
  const pieceName = PIECE_NAMES[piece.type];
  const baseUrl = import.meta.env.BASE_URL || "/";

  return (
    <img
      className={`chess-piece-art ${className}`.trim()}
      src={`${baseUrl}chess-pieces/${colorName}-${pieceName}.png`}
      alt={`${colorName} ${pieceName}`}
      draggable={false}
      decoding="async"
    />
  );
}
