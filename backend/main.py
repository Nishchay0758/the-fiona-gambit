
from pathlib import Path
from typing import Any, Literal, TypedDict, cast
from urllib.parse import urlencode
from urllib.request import Request, urlopen
from urllib.error import HTTPError, URLError

import json
import os
import sys
from dotenv import load_dotenv

import chess
import chess.engine
from chess import polyglot

from fastapi import FastAPI, HTTPException
from fastapi.middleware.cors import CORSMiddleware
from fastapi.staticfiles import StaticFiles
from pydantic import BaseModel, Field


# ==========================================
# THE FIONA GAMBIT 3.0
# ==========================================

APP_NAME = "The Fiona Gambit"
APP_VERSION = "3.0.0"
APP_TAGLINE = "Think Deeper. Play Bolder."

app = FastAPI(
    title=f"{APP_NAME} API",
    description=(
        "A personal chess studio powered by Stockfish, "
        "Polyglot and Lichess Opening Explorer."
    ),
    version=APP_VERSION,
)


# ==========================================
# TYPED LICHESS RESPONSE STRUCTURES
# ==========================================

class LichessOpening(TypedDict, total=False):
    eco: str
    name: str


class LichessMove(TypedDict, total=False):
    uci: str
    san: str
    white: int
    draws: int
    black: int
    averageRating: int


class LichessResponse(TypedDict, total=False):
    opening: LichessOpening | None
    white: int
    draws: int
    black: int
    moves: list[LichessMove]


# ==========================================
# CORS CONFIGURATION
# ==========================================

app.add_middleware(
    CORSMiddleware,
    allow_origins=[
        "http://localhost:5173",
        "http://127.0.0.1:5173",
    ],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)


# ==========================================
# PROJECT PATHS
# ==========================================

PROJECT_ROOT = (
    Path(sys.executable).resolve().parent
    if getattr(sys, "frozen", False)
    else Path(__file__).resolve().parent.parent
)
load_dotenv(PROJECT_ROOT / ".env")

STOCKFISH_PATH = (
    PROJECT_ROOT
    / "stockfish"
    / "stockfish-windows-x86-64-universal.exe"
)

OPENING_BOOK_PATH = (
    PROJECT_ROOT
    / "books"
    / "gm2001.bin"
)

FRONTEND_DIST = PROJECT_ROOT / "frontend" / "dist"


# ==========================================
# PIECE VALUES
# ==========================================

PIECE_VALUES: dict[int, int] = {
    chess.PAWN: 1,
    chess.KNIGHT: 3,
    chess.BISHOP: 3,
    chess.ROOK: 5,
    chess.QUEEN: 9,
}


# ==========================================
# REQUEST MODELS
# ==========================================

class AnalysisRequest(BaseModel):
    fen: str = chess.STARTING_FEN
    time_limit: float = Field(default=1.0, ge=0.1, le=10.0)


class MoveAnalysisRequest(BaseModel):
    fen: str
    move_uci: str
    time_limit: float = Field(default=0.5, ge=0.1, le=3.0)


class GameAnalysisRequest(BaseModel):
    moves: list[str] = Field(min_length=1, max_length=300)
    initial_fen: str | None = None
    time_limit: float = Field(default=0.20, ge=0.05, le=1.0)

class OpeningBookRequest(BaseModel):
    fen: str = chess.STARTING_FEN


class OpeningExplorerRequest(BaseModel):
    fen: str = chess.STARTING_FEN
    database: Literal["lichess", "masters"] = "lichess"
    moves: int = Field(default=12, ge=1, le=30)


# ==========================================
# ENGINE HELPERS
# ==========================================

def check_stockfish() -> None:
    if not STOCKFISH_PATH.is_file():
        raise HTTPException(
            status_code=500,
            detail="Stockfish executable not found.",
        )


def start_engine() -> chess.engine.SimpleEngine:
    check_stockfish()

    try:
        return chess.engine.SimpleEngine.popen_uci(
            str(STOCKFISH_PATH),
            timeout=20.0,
        )
    except chess.engine.EngineError as error:
        raise HTTPException(
            status_code=500,
            detail=f"Could not start Stockfish: {error}",
        ) from error


def get_numeric_evaluation(
    score: chess.engine.PovScore,
    color: chess.Color,
) -> int:
    return score.pov(color).score(mate_score=100000) or 0


def get_analysis_score(
    info: chess.engine.InfoDict,
) -> chess.engine.PovScore:

    score = info.get("score")

    if score is None:
        raise HTTPException(
            status_code=500,
            detail="Stockfish did not return a position score.",
        )

    return score


def get_game_over_score(
    board: chess.Board,
    moving_color: chess.Color,
) -> int:

    outcome = board.outcome(claim_draw=True)

    if outcome is None or outcome.winner is None:
        return 0

    return 100000 if outcome.winner == moving_color else -100000


def close_engine(
    engine: chess.engine.SimpleEngine | None,
) -> None:

    if engine is None:
        return

    try:
        engine.quit()
    except Exception:
        try:
            engine.close()
        except Exception:
            pass


# ==========================================
# OFFLINE POLYGLOT OPENING BOOK
# ==========================================

def check_opening_book() -> None:

    if not OPENING_BOOK_PATH.is_file():
        raise HTTPException(
            status_code=500,
            detail="Opening book not found. Expected books/gm2001.bin.",
        )


def get_opening_book_moves(
    board: chess.Board,
) -> list[dict[str, Any]]:

    check_opening_book()

    try:
        with polyglot.open_reader(OPENING_BOOK_PATH) as reader:
            entries = list(reader.find_all(board))

        entries.sort(
            key=lambda entry: entry.weight,
            reverse=True,
        )

        return [
            {
                "san": board.san(entry.move),
                "uci": entry.move.uci(),
                "weight": entry.weight,
            }
            for entry in entries
        ]

    except (OSError, ValueError, IndexError) as error:
        raise HTTPException(
            status_code=500,
            detail=f"Could not read opening book: {error}",
        ) from error


# ==========================================
# LICHESS OPENING EXPLORER
# ==========================================

def validate_lichess_response(
    raw_data: Any,
) -> LichessResponse:

    if not isinstance(raw_data, dict):
        raise ValueError("Unexpected response from Lichess.")

    data: dict[str, Any] = cast(
        dict[str, Any],
        raw_data,
    )

    # OPENING INFORMATION

    raw_opening: Any = data.get("opening")

    opening: LichessOpening | None = None

    if isinstance(raw_opening, dict):

        opening_data: dict[str, Any] = cast(
            dict[str, Any],
            raw_opening,
        )

        opening = {}

        eco: Any = opening_data.get("eco")
        name: Any = opening_data.get("name")

        if isinstance(eco, str):
            opening["eco"] = eco

        if isinstance(name, str):
            opening["name"] = name

    # MOVE INFORMATION

    raw_moves: Any = data.get("moves", [])

    moves: list[LichessMove] = []

    if isinstance(raw_moves, list):

        for raw_item in cast(list[Any], raw_moves):

            if not isinstance(raw_item, dict):
                continue

            item: dict[str, Any] = cast(
                dict[str, Any],
                raw_item,
            )

            move: LichessMove = {}

            uci: Any = item.get("uci")
            san: Any = item.get("san")

            if isinstance(uci, str):
                move["uci"] = uci

            if isinstance(san, str):
                move["san"] = san

            white: Any = item.get("white")
            draws: Any = item.get("draws")
            black: Any = item.get("black")
            average_rating: Any = item.get("averageRating")

            if isinstance(white, int):
                move["white"] = white

            if isinstance(draws, int):
                move["draws"] = draws

            if isinstance(black, int):
                move["black"] = black

            if isinstance(average_rating, int):
                move["averageRating"] = average_rating

            moves.append(move)

    # FINAL RESPONSE

    result: LichessResponse = {
        "opening": opening,
        "moves": moves,
    }

    white_total: Any = data.get("white")
    draws_total: Any = data.get("draws")
    black_total: Any = data.get("black")

    if isinstance(white_total, int):
        result["white"] = white_total

    if isinstance(draws_total, int):
        result["draws"] = draws_total

    if isinstance(black_total, int):
        result["black"] = black_total

    return result


def get_online_opening_data(
    board: chess.Board,
    database: str,
    move_count: int,
) -> dict[str, Any]:

    token = os.getenv("LICHESS_API_TOKEN")

    if not token:
        raise HTTPException(
            status_code=503,
            detail=(
                "Lichess API token is missing. "
                "Set the LICHESS_API_TOKEN environment variable."
            ),
        )

    if database == "masters":
        endpoint = "https://explorer.lichess.org/masters"
    else:
        endpoint = "https://explorer.lichess.org/lichess"

    params: dict[str, str | int] = {
        "variant": "standard",
        "fen": board.fen(),
        "moves": move_count,
        "topGames": 0,
        "recentGames": 0,
    }

    url = f"{endpoint}?{urlencode(params)}"

    request = Request(
        url,
        headers={
            "Accept": "application/json",
            "Authorization": f"Bearer {token}",
            "User-Agent": "TheFionaGambit/3.0",
        },
    )

    try:
        with urlopen(request, timeout=15) as response:
            response_text = response.read().decode("utf-8")

        raw_data: Any = json.loads(response_text)
        data = validate_lichess_response(raw_data)

        return {
            "online_available": True,
            "database": database,
            "opening": data.get("opening"),
            "white": data.get("white", 0),
            "draws": data.get("draws", 0),
            "black": data.get("black", 0),
            "moves": data.get("moves", []),
        }

    except HTTPError as error:

        if error.code == 401:
            message = (
                "Lichess rejected authentication. "
                "Check the token and its permissions."
            )

        elif error.code == 403:
            message = (
                "Lichess denied access to this endpoint."
            )

        elif error.code == 429:
            message = (
                "Lichess rate limit reached. Please wait and retry."
            )

        else:
            message = f"Lichess returned HTTP {error.code}."

        raise HTTPException(
            status_code=error.code,
            detail=message,
        ) from error

    except (TimeoutError, URLError, OSError, ValueError) as error:

        raise HTTPException(
            status_code=503,
            detail=f"Online opening explorer unavailable: {error}",
        ) from error


# ==========================================
# SACRIFICE DETECTION
# ==========================================

def is_sound_sacrifice(
    board_before: chess.Board,
    board_after: chess.Board,
    move: chess.Move,
    after_info: chess.engine.InfoDict,
    is_best_move: bool,
    centipawn_loss: int,
    after_score: int,
) -> bool:

    if not is_best_move:
        return False

    moving_piece = board_before.piece_at(move.from_square)

    if moving_piece is None:
        return False

    if moving_piece.piece_type not in (
        chess.KNIGHT,
        chess.BISHOP,
        chess.ROOK,
        chess.QUEEN,
    ):
        return False

    if board_before.piece_at(move.to_square) is not None:
        return False

    if board_after.is_game_over(claim_draw=True):
        return False

    opponent_pv = after_info.get("pv") or []

    if not opponent_pv:
        return False

    opponent_reply = opponent_pv[0]

    if opponent_reply.to_square != move.to_square:
        return False

    if not board_after.is_capture(opponent_reply):
        return False

    capture_position = board_after.copy(stack=False)

    if opponent_reply not in capture_position.legal_moves:
        return False

    capture_position.push(opponent_reply)

    for recapture in capture_position.legal_moves:

        if (
            recapture.to_square == move.to_square
            and capture_position.is_capture(recapture)
        ):
            return False

    return centipawn_loss <= 50 and after_score >= -50


# ==========================================
# MOVE CLASSIFICATION
# ==========================================


def get_move_classification(
    centipawn_loss: int,
    is_best_move: bool,
    before_score: int,
    after_score: int,
    possible_sacrifice: bool,
) -> str:
    """
    Classify a move from the perspective of the player
    who made it.

    All evaluations and centipawn losses are in centipawns.
    """

    # A verified sound sacrifice receives the highest classification.
    if possible_sacrifice:
        return "Brilliant"

    # Detect a lost forced mate or a substantial winning advantage.
    missed_forced_mate = (
        before_score >= 99000
        and after_score < 99000
    )

    missed_winning_advantage = (
        before_score >= 300
        and after_score < 100
    )

    if (
        not is_best_move
        and (missed_forced_mate or missed_winning_advantage)
    ):
        return "Miss"

    # The engine's exact top choice.
    if is_best_move:
        return "Best"

    # Very close to the engine's top choice.
    if centipawn_loss <= 10:
        return "Great"

    # Remaining classifications.
    if centipawn_loss <= 20:
        return "Excellent"

    if centipawn_loss <= 50:
        return "Good"

    if centipawn_loss <= 150:
        return "Inaccuracy"

    if centipawn_loss <= 300:
        return "Mistake"

    return "Blunder"


# ==========================================
# HOME / APPLICATION INFORMATION
# ==========================================

@app.get("/api")
def home() -> dict[str, Any]:

    return {
        "application": APP_NAME,
        "tagline": APP_TAGLINE,
        "status": "Running",
        "engine": "Stockfish 19",
        "opening_book": (
            "available" if OPENING_BOOK_PATH.is_file() else "missing"
        ),
        "online_explorer": "Lichess",
        "version": APP_VERSION,
    }


# ==========================================
# HEALTH CHECK
# ==========================================

@app.get("/health")
def health_check() -> dict[str, Any]:

    stockfish_available = STOCKFISH_PATH.is_file()
    opening_book_available = OPENING_BOOK_PATH.is_file()

    return {
        "application": APP_NAME,
        "backend": "online",
        "stockfish": (
            "available" if stockfish_available else "missing"
        ),
        "opening_book": (
            "available" if opening_book_available else "missing"
        ),
        "online_explorer": (
            "configured" if bool(os.getenv("LICHESS_API_TOKEN"))
            else "token_missing"
        ),
        "ready": stockfish_available,
    }


# ==========================================
# OFFLINE OPENING BOOK API
# ==========================================

@app.post("/opening-book")
def opening_book(
    request: OpeningBookRequest,
) -> dict[str, Any]:

    try:
        board = chess.Board(request.fen)

    except ValueError as error:
        raise HTTPException(
            status_code=400,
            detail="Invalid FEN format.",
        ) from error

    if not board.is_valid():
        raise HTTPException(
            status_code=400,
            detail="Invalid chess position.",
        )

    if board.is_game_over(claim_draw=True):

        return {
            "book_available": OPENING_BOOK_PATH.is_file(),
            "is_book_position": False,
            "move_count": 0,
            "moves": [],
            "message": "Game over.",
        }

    moves = get_opening_book_moves(board)

    return {
        "book_available": True,
        "is_book_position": len(moves) > 0,
        "move_count": len(moves),
        "moves": moves,
        "message": (
            "Opening book moves found."
            if moves
            else "No moves found in the opening book for this position."
        ),
    }


# ==========================================
# ONLINE OPENING EXPLORER API
# ==========================================

@app.post("/opening-explorer")
def opening_explorer(
    request: OpeningExplorerRequest,
) -> dict[str, Any]:

    try:
        board = chess.Board(request.fen)

    except ValueError as error:
        raise HTTPException(
            status_code=400,
            detail="Invalid FEN format.",
        ) from error

    if not board.is_valid():
        raise HTTPException(
            status_code=400,
            detail="Invalid chess position.",
        )

    if board.is_game_over(claim_draw=True):

        return {
            "online_available": True,
            "database": request.database,
            "opening": None,
            "white": 0,
            "draws": 0,
            "black": 0,
            "moves": [],
            "message": "Game over.",
        }

    return get_online_opening_data(
        board=board,
        database=request.database,
        move_count=request.moves,
    )



# ==========================================
# POSITION ANALYSIS
# ==========================================

@app.post("/analyze")
def analyze_position(
    request: AnalysisRequest,
) -> dict[str, Any]:

    check_stockfish()

    try:
        board = chess.Board(request.fen)

    except ValueError as error:
        raise HTTPException(
            status_code=400,
            detail="Invalid FEN format.",
        ) from error

    if not board.is_valid():
        raise HTTPException(
            status_code=400,
            detail="Invalid chess position.",
        )

    if board.is_game_over(claim_draw=True):

        return {
            "best_move": None,
            "best_move_uci": None,
            "evaluation": "0",
            "depth": 0,
            "seldepth": 0,
            "nodes": 0,
            "nps": 0,
            "search_time": 0.0,
            "principal_variation": "Game over.",
            "game_over": True,
        }

    engine = start_engine()

    try:
        info = engine.analyse(
            board,
            chess.engine.Limit(time=request.time_limit),
        )

        pv = info.get("pv") or []

        if not pv:
            raise HTTPException(
                status_code=500,
                detail="Stockfish returned no analysis variation.",
            )

        best_move = pv[0]
        score = get_analysis_score(info)

        return {
            "best_move": board.san(best_move),
            "best_move_uci": best_move.uci(),
            "evaluation": str(score.white()),

            # STOCKFISH SEARCH METRICS
            "depth": info.get("depth"),
            "seldepth": info.get("seldepth"),
            "nodes": info.get("nodes"),
            "nps": info.get("nps"),
            "search_time": info.get("time"),

            # PRINCIPAL VARIATION
            "principal_variation": board.variation_san(pv),

            "game_over": False,
        }

    except chess.engine.EngineError as error:

        raise HTTPException(
            status_code=500,
            detail=f"Stockfish error: {error}",
        ) from error

    finally:
        close_engine(engine)


# ==========================================
# MOVE QUALITY ANALYSIS
# ==========================================

@app.post("/analyze-move")
def analyze_move(
    request: MoveAnalysisRequest,
) -> dict[str, Any]:

    try:
        board = chess.Board(request.fen)

    except ValueError as error:
        raise HTTPException(
            status_code=400,
            detail="Invalid FEN format.",
        ) from error

    if not board.is_valid():
        raise HTTPException(
            status_code=400,
            detail="Invalid chess position.",
        )

    if board.is_game_over(claim_draw=True):
        raise HTTPException(
            status_code=400,
            detail="Cannot analyze a move in a finished game.",
        )

    try:
        move = chess.Move.from_uci(request.move_uci)

    except ValueError as error:
        raise HTTPException(
            status_code=400,
            detail="Invalid UCI move format.",
        ) from error

    print("\n========== MOVE ANALYSIS DEBUG ==========")
    print("Received FEN:", request.fen)
    print("Received UCI:", request.move_uci)
    print(
        "Board turn:",
        "White" if board.turn == chess.WHITE else "Black",
    )
    print(
        "Legal moves:",
        [m.uci() for m in list(board.legal_moves)[:15]],
    )
    print("=========================================\n")

    if move not in board.legal_moves:
        raise HTTPException(
            status_code=400,
            detail="This move is not legal in the given position.",
        )

    moving_color = board.turn
    played_move_san = board.san(move)

    engine = start_engine()

    try:
        # ANALYSE POSITION BEFORE THE MOVE
        before_info = engine.analyse(
            board,
            chess.engine.Limit(time=request.time_limit),
        )

        before_score = get_numeric_evaluation(
            get_analysis_score(before_info),
            moving_color,
        )

        # Always store a White-perspective evaluation for the graph.
        before_white_score = get_numeric_evaluation(
            get_analysis_score(before_info),
            chess.WHITE,
        )

        before_pv = before_info.get("pv") or []

        if not before_pv:
            raise HTTPException(
                status_code=500,
                detail="Stockfish returned no best move.",
            )

        best_move = before_pv[0]
        best_move_san = board.san(best_move)
        is_best_move = move == best_move

        # PLAY THE ACTUAL MOVE
        board_before = board.copy(stack=True)
        board.push(move)

        after_info: chess.engine.InfoDict | None = None

        # ANALYSE POSITION AFTER THE MOVE
        if board.is_game_over(claim_draw=True):

            after_score = get_game_over_score(
                board,
                moving_color,
            )

            after_white_score = get_game_over_score(
                board,
                chess.WHITE,
            )

            after_depth = 0

        else:

            after_info = engine.analyse(
                board,
                chess.engine.Limit(time=request.time_limit),
            )

            after_score = get_numeric_evaluation(
                get_analysis_score(after_info),
                moving_color,
            )

            # Always store a White-perspective evaluation for the graph.
            after_white_score = get_numeric_evaluation(
                get_analysis_score(after_info),
                chess.WHITE,
            )

            after_depth = after_info.get("depth")

        # CALCULATE CENTIPAWN LOSS
        centipawn_loss = max(
            0,
            before_score - after_score,
        )

        # SACRIFICE DETECTION
        possible_sacrifice = False

        if after_info is not None:

            possible_sacrifice = is_sound_sacrifice(
                board_before=board_before,
                board_after=board,
                move=move,
                after_info=after_info,
                is_best_move=is_best_move,
                centipawn_loss=centipawn_loss,
                after_score=after_score,
            )

        # CLASSIFY THE MOVE
        classification = get_move_classification(
            centipawn_loss=centipawn_loss,
            is_best_move=is_best_move,
            before_score=before_score,
            after_score=after_score,
            possible_sacrifice=possible_sacrifice,
        )

        # RETURN ANALYSIS
        return {
            "played_move": played_move_san,
            "played_move_uci": move.uci(),
            "best_move": best_move_san,
            "best_move_uci": best_move.uci(),
            "is_best_move": is_best_move,

            "evaluation_before": before_score,
            "evaluation_after": after_score,

            # Consistent White-perspective evaluations for the graph.
            "evaluation_before_white": before_white_score,
            "evaluation_after_white": after_white_score,

            "centipawn_loss": centipawn_loss,
            "classification": classification,
            "possible_sacrifice": possible_sacrifice,
            "depth_before": before_info.get("depth"),
            "depth_after": after_depth,
            "game_over": board.is_game_over(claim_draw=True),
        }

    except chess.engine.EngineError as error:

        raise HTTPException(
            status_code=500,
            detail=f"Stockfish error: {error}",
        ) from error

    finally:
        close_engine(engine)


# ==========================================
# FULL GAME ANALYSIS
# ==========================================

@app.post("/analyze-game")
def analyze_game(
    request: GameAnalysisRequest,
) -> dict[str, Any]:

    # RECONSTRUCT AND VALIDATE THE GAME

    try:
        board = chess.Board(request.initial_fen) if request.initial_fen else chess.Board()

    except ValueError as error:
        raise HTTPException(
            status_code=400,
            detail="Invalid starting FEN.",
        ) from error

    if not board.is_valid():
        raise HTTPException(
            status_code=400,
            detail="Invalid starting chess position.",
        )

    positions: list[tuple[chess.Board, chess.Move]] = []

    for index, san in enumerate(request.moves):

        if board.is_game_over(claim_draw=True):
            raise HTTPException(
                status_code=400,
                detail=f"Game ended before move {index + 1}.",
            )

        try:
            move = board.parse_san(san)

        except ValueError as error:
            raise HTTPException(
                status_code=400,
                detail=f"Invalid move at position {index + 1}: {san}",
            ) from error

        positions.append(
            (board.copy(stack=True), move)
        )

        board.push(move)

    # START STOCKFISH ONLY ONCE

    engine = start_engine()

    results: list[dict[str, Any]] = []

    try:

        for index, (board_before, move) in enumerate(positions):

            moving_color = board_before.turn

            played_move_san = board_before.san(move)

            # ANALYSE POSITION BEFORE THE MOVE

            before_info = engine.analyse(
                board_before,
                chess.engine.Limit(time=request.time_limit),
            )

            before_score = get_numeric_evaluation(
                get_analysis_score(before_info),
                moving_color,
            )

            before_white_score = get_numeric_evaluation(
                get_analysis_score(before_info),
                chess.WHITE,
            )

            before_pv = before_info.get("pv") or []

            if not before_pv:
                raise HTTPException(
                    status_code=500,
                    detail=f"Stockfish returned no best move at position {index + 1}.",
                )

            best_move = before_pv[0]
            best_move_san = board_before.san(best_move)
            is_best_move = move == best_move

            # PLAY THE ACTUAL MOVE

            board_after = board_before.copy(stack=True)
            board_after.push(move)

            after_info: chess.engine.InfoDict | None = None

            if board_after.is_game_over(claim_draw=True):

                after_score = get_game_over_score(
                    board_after,
                    moving_color,
                )

                after_white_score = get_game_over_score(
                    board_after,
                    chess.WHITE,
                )

                after_depth = 0

            else:

                after_info = engine.analyse(
                    board_after,
                    chess.engine.Limit(time=request.time_limit),
                )

                after_score = get_numeric_evaluation(
                    get_analysis_score(after_info),
                    moving_color,
                )

                after_white_score = get_numeric_evaluation(
                    get_analysis_score(after_info),
                    chess.WHITE,
                )

                after_depth = after_info.get("depth")

            # CALCULATE CENTIPAWN LOSS

            centipawn_loss = max(
                0,
                before_score - after_score,
            )

            # SACRIFICE DETECTION

            possible_sacrifice = False

            if after_info is not None:

                possible_sacrifice = is_sound_sacrifice(
                    board_before=board_before,
                    board_after=board_after,
                    move=move,
                    after_info=after_info,
                    is_best_move=is_best_move,
                    centipawn_loss=centipawn_loss,
                    after_score=after_score,
                )

            # CLASSIFY THE MOVE

            classification = get_move_classification(
                centipawn_loss=centipawn_loss,
                is_best_move=is_best_move,
                before_score=before_score,
                after_score=after_score,
                possible_sacrifice=possible_sacrifice,
            )

            # SAVE THE RESULT

            results.append({
                "ply": index + 1,
                "move_number": (index // 2) + 1,
                "color": (
                    "white"
                    if moving_color == chess.WHITE
                    else "black"
                ),
                "played_move": played_move_san,
                "played_move_uci": move.uci(),
                "best_move": best_move_san,
                "best_move_uci": best_move.uci(),
                "is_best_move": is_best_move,
                "evaluation_before": before_score,
                "evaluation_after": after_score,
                "evaluation_before_white": before_white_score,
                "evaluation_after_white": after_white_score,
                "centipawn_loss": centipawn_loss,
                "classification": classification,
                "possible_sacrifice": possible_sacrifice,
                "depth_before": before_info.get("depth"),
                "depth_after": after_depth,
                "game_over": board_after.is_game_over(
                    claim_draw=True
                ),
            })

        return {
            "success": True,
            "total_moves": len(results),
            "time_limit": request.time_limit,
            "results": results,
        }

    except chess.engine.EngineError as error:

        raise HTTPException(
            status_code=500,
            detail=f"Stockfish error: {error}",
        ) from error

    finally:
        close_engine(engine)

# ==========================================
# FRONTEND HOSTING
# ==========================================

if FRONTEND_DIST.is_dir():

    app.mount(
        "/",
        StaticFiles(
            directory=FRONTEND_DIST,
            html=True,
        ),
        name="frontend",
    )


# ==========================================
# DEVELOPMENT SERVER
# ==========================================

# Run from the project root:
# python -m uvicorn backend.main:app --reload
