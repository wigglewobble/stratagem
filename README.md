# Stratagem

Explore repeated games in a React interface backed by FastAPI. Compare two strategies or run a round robin in Prisoner's Dilemma and Matching Pennies. The simulator is stateless. Results live in the current page and are replaced when you run again or switch modes or games.

## Run locally

Tested with Python 3.13, Node.js 24 and npm. From the repository root in PowerShell, run the following on a fresh checkout.

```powershell
python -m venv backend/.venv
backend/.venv/Scripts/python.exe -m pip install -r backend/requirements.txt
npm.cmd --prefix frontend ci
npm.cmd --prefix frontend run build
backend/.venv/Scripts/python.exe -m uvicorn app.main:app --app-dir backend
```

Open [the lab](http://127.0.0.1:8000/lab/) or [interactive API docs](http://127.0.0.1:8000/docs). On macOS and Linux use `backend/.venv/bin/python` and `npm`. FastAPI checks for `frontend/dist/index.html` at startup. Restart it after the first build. See the [frontend guide](frontend/README.md) for hot reload and browser testing.

## How scoring works

- Players choose simultaneously. Fixed strategies always play their named action. Random samples uniformly on each turn. Tit for Tat opens with Cooperate or Heads and then copies the opponent's preceding action.
- The matrix lists A's action by row and B's by column. Points are ordered A, B. Scores accumulate over the match. A round win means earning more points than the other player in that round. Win rates include tied rounds in the denominator.
- Nash results describe one round. Pure equilibria allow no profitable unilateral deviation. The mixed solver handles two actions and reports a unique interior solution when one exists.
- Each tournament includes self-play with both scores credited to that strategy. Prisoner's Dilemma plays each distinct pair once. In Matching Pennies, A wins on a match and B on a mismatch, so each distinct pair plays twice with reversed roles. The leaderboard ranks by total points and shares ranks for ties. Compare scores within the same tournament.

## API

`GET /games` lists actions, payoff matrices and equilibria. `GET /strategies` groups strategy IDs and display names by game. `GET /health` reports service status.

Send a JSON body to `POST /simulate` for history, scores, statistics and equilibria.

```json
{"game":"prisoners_dilemma","strategy_a":"tit_for_tat","strategy_b":"defect","rounds":5}
```

A earns 4 and B earns 9. For match summaries and standings, send a JSON body to `POST /tournament`.

```json
{"game":"matching_pennies","strategies":["heads","tails"],"rounds":10}
```

Both strategies finish on zero after four matches. Both endpoints accept 1–10,000 integer rounds per match and default to Prisoner's Dilemma. Choose two to four distinct tournament strategies. Unknown games, incompatible strategies and duplicate entrants return HTTP 400. Invalid request shapes and out-of-range rounds return HTTP 422.

## Verification

From the repository root, run the following with the built lab running for the browser test.

```powershell
backend/.venv/Scripts/python.exe -m pytest -q backend/tests
npm.cmd --prefix frontend run lint
npm.cmd --prefix frontend run build
npm.cmd --prefix frontend test
```

The engine lives in `backend/game_engine`. The API in `backend/app/main.py` supplies the catalog and validates runs. The React client reads game definitions and results from the API. No database, secrets or external services are required.
