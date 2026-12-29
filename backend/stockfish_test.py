
import chess
import chess.engine
from pathlib import Path

# Locate Stockfish
STOCKFISH_PATH = (
    Path(__file__).resolve().parent.parent
    / "stockfish"
    / "stockfish-windows-x86-64-universal.exe"
)

# Create a chessboard
board = chess.Board()

# Connect Python to Stockfish
engine = chess.engine.SimpleEngine.popen_uci(
    str(STOCKFISH_PATH)
)

try:
    print("Connected to Stockfish 19!")
    print("\nAnalysing starting position...")

    # Ask Stockfish to analyse for 2 seconds
    info = engine.analyse(
        board,
        chess.engine.Limit(time=2)
    )

    # Display results
    best_move = info["pv"][0]

    print("\nBest move:", board.san(best_move))
    print("Evaluation:", info["score"].white())
    print("Search depth:", info["depth"])
    print("Best variation:", board.variation_san(info["pv"]))

finally:
    engine.quit()
    print("\nStockfish connection closed.")
