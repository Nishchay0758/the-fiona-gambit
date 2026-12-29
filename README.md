# The Fiona Gambit 3.0

### Think Deeper. Play Bolder.

The Fiona Gambit is a personal chess analysis and study studio built with React, FastAPI, and Stockfish. It brings game analysis, opening exploration, position editing, and chess study tools together in one application.

## Features

### Game Study
- Import chess games using PGN and FEN.
- Navigate moves and study alternate variations.
- Analyse individual moves and complete games.
- Review move classifications, engine suggestions, and evaluation changes.
- Toggle engine assistance while studying.

### Analysis Board
- Analyse chess positions using Stockfish.
- Explore candidate moves and variations.
- Construct and examine chess positions.

### Opening Explorer
- Explore opening statistics and master-game data.
- Navigate opening lines interactively.
- Support for Polyglot opening books supplied locally by the user.

### Game Reports
- Review analysed games.
- Examine move classifications and critical positions.
- Identify important moments in a game.

### Board Editor
- Set up custom chess positions.
- Edit positions and work with FEN.

### Saved Library
- Explicitly save selected games and positions.
- Organise saved material.
- Saved Library currently uses browser local storage. Cloud synchronisation is not implemented.

## Technology Stack

**Frontend**
- React
- Vite
- React Router
- chess.js
- Lucide React

**Backend**
- Python
- FastAPI
- Uvicorn
- python-chess
- python-dotenv

**Chess Engine**
- Stockfish 19
- Polyglot opening book support

## Requirements

- Windows 10 or later for the currently configured Stockfish executable.
- Python 3.12 recommended.
- Node.js 20.19+ or 22.12+.
- npm.
- Git.

The current backend configuration expects a Windows Stockfish executable. Other operating systems require a compatible engine binary and corresponding backend path configuration.

## Installation

### 1. Clone the repository

```powershell
git clone https://github.com/Nishchay0758/the-fiona-gambit.git
cd the-fiona-gambit
```

### 2. Set up the Python environment

```powershell
python -m venv .venv
.\.venv\Scripts\Activate.ps1
python -m pip install --upgrade pip
python -m pip install -r backend/requirements.txt
```

### 3. Configure environment variables

Create your local environment file:

```powershell
Copy-Item .env.example .env
```

Open `.env` and add your own Lichess API token:

```dotenv
LICHESS_API_TOKEN=YOUR_TOKEN_HERE
```

A token is needed for the authenticated Lichess Opening Explorer integration. Never commit your actual `.env` file or publish your token.

### 4. Install Stockfish

Stockfish is not included in this repository.

Download a compatible Windows build from:

https://stockfishchess.org/download/

Place the executable at:

```text
stockfish/stockfish-windows-x86-64-universal.exe
```

The current backend configuration expects this exact filename. Rename the downloaded executable if necessary.

### 5. Start the backend

From the project root, with the Python virtual environment activated:

```powershell
python -m uvicorn backend.main:app --reload --host 127.0.0.1 --port 8000
```

The backend API will be available at:

```text
http://127.0.0.1:8000
```

### 6. Install and start the frontend

Open a second terminal:

```powershell
cd frontend
npm install
npm run dev
```

Open the local address printed by Vite, normally:

```text
http://localhost:5173
```

## Optional Opening Book

A Polyglot opening book is not included in this repository because its redistribution permissions have not been verified.

To use the local opening-book functionality, obtain a book that you are legally permitted to use and place it at:

```text
books/gm2001.bin
```

The opening book remains a local file and is excluded from Git.

## Production Build

From the frontend directory:

```powershell
npm run build
```

The production frontend files are generated in `frontend/dist`.

## Configuration and Privacy

- Keep API tokens in `.env`.
- `.env` is excluded from Git.
- Stockfish binaries are installed separately.
- Opening-book files are not distributed with this repository.
- Saved Library data is stored in the browser and is not synchronised to a cloud account.

## Artwork

The chess-piece artwork and hero image were provided through ChatGPT as AI-generated assets for this project. AI-generated output may not be unique.

## License

The project code is released under the GNU Affero General Public License version 3.0 only. See [LICENSE](LICENSE).

Third-party dependencies retain their respective licences. See [THIRD_PARTY_NOTICES.md](THIRD_PARTY_NOTICES.md).