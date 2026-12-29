
import chess

# Piece values are measured in centipawns.
# 100 centipawns = 1 pawn.

PIECE_VALUES = {
    chess.PAWN: 100,
    chess.KNIGHT: 320,
    chess.BISHOP: 330,
    chess.ROOK: 500,
    chess.QUEEN: 900,
    chess.KING: 0
}


def evaluate_material(board):
    """
    Evaluate material balance from White's perspective.

    Positive score = White is better.
    Negative score = Black is better.
    """

    if board.is_checkmate():
        return -100000 if board.turn == chess.WHITE else 100000

    if board.is_game_over():
        return 0

    score = 0

    for piece_type, value in PIECE_VALUES.items():

        white_pieces = len(
            board.pieces(piece_type, chess.WHITE)
        )

        black_pieces = len(
            board.pieces(piece_type, chess.BLACK)
        )

        score += (white_pieces - black_pieces) * value

    return score


if __name__ == "__main__":

    board = chess.Board()

    print("CHESS ENGINE - MATERIAL EVALUATION")
    print("----------------------------------")

    print(board)
    print("\nStarting position evaluation:", evaluate_material(board))

    board.push_san("e4")

    print("\nAfter 1. e4:")
    print(board)
    print("Evaluation:", evaluate_material(board))
