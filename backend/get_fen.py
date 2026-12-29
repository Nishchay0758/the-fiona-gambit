
import chess
import chess.pgn
import io

# ==========================================
# FIONA CHESS - POSITION RECONSTRUCTION
# ==========================================

pgn_text = """
1. Nf3 c5 2. g3 d6 3. Bg2 Nc6 4. O-O Nf6
5. e3 g6 6. Re1 Bg7 7. c3 O-O 8. d4 cxd4
9. exd4 e6 10. Bg5 e5 11. d5 Nb8 12. b4 Bg4
13. Qb3 Bxf3 14. Bxf3 h6 15. Be3 e4 16. Bg2
Ng4 17. Bf4 Qf6 18. Bxe4 g5 19. Be3 Nd7
20. Bd4 Qe7 21. Bh7+
"""

game = chess.pgn.read_game(io.StringIO(pgn_text))

if game is None:
    raise ValueError("Could not read the PGN game.")

if game.errors:
    raise ValueError(f"PGN errors: {game.errors}")

board = game.board()
found = False

for move in game.mainline_moves():

    if board.fullmove_number == 21 and board.turn == chess.WHITE:

        print("\nPOSITION BEFORE 21.Bh7+")
        print("--------------------------------")

        print("FEN:")
        print(board.fen())

        print("\nExpected move:")
        print(board.san(move))

        print("\nUCI:")
        print(move.uci())

        print("\nIs move legal?")
        print(move in board.legal_moves)

        found = True
        break

    board.push(move)

if not found:
    print("Could not find the position before 21.Bh7+.")
