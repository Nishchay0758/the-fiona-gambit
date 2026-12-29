# Third-Party Notices

The Fiona Gambit uses third-party open-source software. The entries below are a preliminary inventory of the direct dependencies listed in the project manifests. Each component remains subject to its own licence and copyright notices.

## Python dependencies

| Component | Version pinned in requirements | Licence identifier |
|---|---:|---|
| FastAPI | 0.168.3 | MIT |
| Uvicorn | 0.58.0 | BSD-3-Clause |
| python-chess | 1.999 | GPL-3.0-or-later |
| python-dotenv | 1.2.4 | BSD-3-Clause |

Project repositories:
- FastAPI: https://github.com/fastapi/fastapi
- Uvicorn: https://github.com/Kludex/uvicorn
- python-chess: https://github.com/niklasf/python-chess
- python-dotenv: https://github.com/theskumar/python-dotenv

## Frontend dependencies

| Component | Version range in package.json | Licence identifier |
|---|---:|---|
| React | ^19.3.1 | MIT |
| React DOM | ^19.3.1 | MIT |
| React Router DOM | ^7.18.8 | MIT |
| chess.js | ^1.4.0 | BSD-2-Clause |
| Lucide React | ^1.95.0 | ISC |
| Vite | ^8.4.3 | MIT |
| @vitejs/plugin-react | ^6.3.1 | MIT |

This is not a complete licence bill of materials. Development dependencies and transitive dependencies may have additional licence terms. Consult the lockfiles and installed package metadata for a complete inventory, and retain each distributed package's required notices.

## Stockfish

Stockfish is distributed under the GNU General Public License version 3. The Stockfish executable is intentionally not included in this repository. Users must obtain a compatible binary separately:

- Downloads: https://stockfishchess.org/download/
- Source repository: https://github.com/official-stockfish/Stockfish

Any separate redistribution of Stockfish must comply with its applicable licence, including the corresponding-source requirements.

## Lichess

The application can communicate with the Lichess Opening Explorer service. Lichess is an independent third-party service and is not affiliated with or endorsing The Fiona Gambit.

- Website: https://lichess.org/
- API documentation: https://lichess.org/api

Users must comply with Lichess's applicable API terms and usage policies.

## Polyglot Opening Book

The optional `gm2001.bin` opening-book file is not included in this repository. Its redistribution permission has not been established. Users must obtain their own legally permitted Polyglot opening book.

## Project Artwork

The chess-piece PNG files and `hero.png` were provided through ChatGPT as AI-generated artwork for this project. AI-generated output may not be unique. No external stock-art source or third-party artist attribution is asserted here.