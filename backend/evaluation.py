
import chess

def evaluate_center(board):
    """
    Evaluates control of the four central squares.
    Positive score favours White.
    Negative score favours Black.
    """

    center_squares = [
        chess.D4,
        chess.E4,
        chess.D5,
        chess.E5
    ]

    score = 0

    for square in center_squares:
        white_attackers = len(board.attackers(chess.WHITE, square))
        black_attackers = len(board.attackers(chess.BLACK, square))

        score += (white_attackers - black_attackers) * 10

    return score

if __name__ == "__main__":
    board = chess.Board()

    print("Starting position:", evaluate_center(board))

    board.push_san("e4")

    print("After 1. e4:", evaluate_center(board))
def evaluate_position(board):
    from engine import evaluate_material

    material_score = evaluate_material(board)
    center_score = evaluate_center(board)

    total_score = material_score + center_score

    return total_score

& .\.venv\Scripts\python.exe .\backend\evaluation.py