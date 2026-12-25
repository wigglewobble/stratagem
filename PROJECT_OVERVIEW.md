# Stratagem project overview

Stratagem is an interactive game theory simulator for two players. A user can inspect a payoff matrix, choose decision rules, run a repeated game, replay individual rounds and compare strategies in a round robin. The same game definitions drive the API, the lessons and the visualizations.

**The problem.** A payoff table explains one decision. It is much harder to see how a player who remembers the last move behaves over time, why a stable outcome can leave both players worse off, or how tournament rules affect a ranking. Stratagem connects each claim to something the user can inspect, from a single matrix cell to a complete match history.

**The design in one sentence.** Python computes the match once, FastAPI returns the observations and React lets the user inspect those observations from several coordinated views. Three.js visualizes the results. Moving the camera cannot change a score.

[Interview demo](#a-two-minute-interview-demo) · [History](#how-the-project-evolved) · [Game theory](#mathematical-model) · [Engine](#engine-execution) · [Architecture](#architecture-and-data-flow) · [API](#backend-contract) · [Frontend](#frontend-architecture) · [Setup](#running-and-deploying-stratagem) · [Verification](#testing-and-verification) · [Roadmap](#limits-and-next-steps)

## A two-minute interview demo

1. Open **Library** and switch the Prisoner’s Dilemma preview between A and B. Explain why a payoff pair has an order.
2. Open **Explore payoffs**. Starting at mutual cooperation, switch A alone, then B alone. A gains two points on the first switch. B gains one on the second. Both players now earn less than they did initially.
3. Choose **Simulate**, set A to Tit for Tat, B to Defect and rounds to 5. Run and inspect rounds 1 and 2. The opponent’s previous action explains the change. The final score is 4–9.
4. Open **Analytics**. Show why B won only 20% of rounds even though B won the match. Filter for ties and explain why the CSV still has five rows of data.
5. Open **Tournament** for Matching Pennies. Select only Heads and Tails, set 10 rounds and run. Trace a participant, inspect reversed matchups and explain the tied leaderboard. Return to the library lesson to connect this example to the 50/50 equilibrium.

## How the project evolved

The following milestones come from Git history. They describe what the commits introduced. The initial scaffold contains no product brief.

| Period | Commits | What changed |
| --- | --- | --- |
| 23–24 Nov 2026 | `18df4f2`, `f250b57`, `0400e3e`, `7344399`, `96f206e` | A Vite starter and Python package skeleton gained a game model, payoff lookup, simulation, statistics, tests, a validated HTTP interface and Tit for Tat. |
| 1–8 Dec | `5535845`, `e3c1422`, `ae74ac5` | Reusable game factories and game-specific actions allowed one engine and API to serve multiple games. |
| 12–21 Dec | `1ecfec8`, `d11376c`, `cd0a021`, `2926e17` | The engine and API gained pure and mixed equilibrium analysis and a game catalog. |
| 25 Dec | `2ae614f`, `9b82c66`, `adfcc86` | Tournament support and strategy discovery arrived. The API exposed payoff matrices and tournaments, balanced asymmetric seats and corrected the mixed solver. |
| 25 Dec | `64c1425`, `ab56234` | The React lab gained browser tests and FastAPI static hosting. Setup and scoring documentation followed. This is the branch point for the UI work. |
| 25 Dec, UI branch | `fd39779` through `1e460bc` | Interactive charts, reduced motion, dedicated pages and shared replay connected the analytical views. |
| 25 Dec, UI branch | `70747c8`, `087d9ff`, `7636feb`, `8d62676` | Three.js scenes, tournament progression, a library-first route, interactive payoff surfaces and local typography established the current presentation. |

The current library also announces planned games. The artwork in that announcement is illustrative. Only games returned by `GET /games` are playable.

## Mathematical model

### One round and repeated play

This is a finite, simultaneous-move, two-player normal-form game. Each player chooses one action from the same ordered action list. The ordered pair of actions maps to two utilities. A **strategy** is the rule for choosing an action. A **realized outcome** is the pair actually chosen. Repeating the stage game allows a strategy to respond to previous play.

In every table below, rows belong to A, columns to B and each cell is **(A’s points, B’s points)**. The exact values and action order are defined in [games.py](backend/game_engine/games.py). Changing order also changes the opening move of Tit for Tat.

### Prisoner’s Dilemma

ID `prisoners_dilemma`. Actions in order are `cooperate` and `defect`.

| A ↓ / B → | Cooperate | Defect |
| --- | --- | --- |
| Cooperate | (3, 3) | (0, 5) |
| Defect | (5, 0) | (1, 1) |

Defect strictly dominates Cooperate for each player. Against cooperation, defecting earns 5 instead of 3. Against defection, it earns 1 instead of 0. The unique pure Nash equilibrium is **(Defect, Defect)**. Mutual cooperation gives both players 3 rather than 1, but either can profit by breaking it. This is the distinction between collective welfare and individual incentives.

### Matching Pennies

ID `matching_pennies`. Actions in order are `heads` and `tails`.

| A ↓ / B → | Heads | Tails |
| --- | --- | --- |
| Heads | (1, −1) | (−1, 1) |
| Tails | (−1, 1) | (1, −1) |

A wants a match and B wants a mismatch. Every cell sums to zero, so the two cumulative scores must also sum to zero. The losing player can always improve by switching. There is no pure equilibrium. The unique interior equilibrium is **50% Heads and 50% Tails for each player**, with expected payoff zero for each.

### Decision rules

[The API catalog](backend/app/main.py) constructs instances of the [strategy classes](backend/game_engine/strategies.py) for the selected game. Each game has four public strategies.

| Public ID | Decision rule | Memory |
| --- | --- | --- |
| `cooperate` or `defect` | `AlwaysChoose` returns the named Prisoner’s Dilemma action on every call. | None |
| `heads` or `tails` | `AlwaysChoose` returns the named Matching Pennies action. | None |
| `random` | `RandomStrategy` calls Python’s `random.choice` on the game’s actions each round. Each choice has probability 1/2 here. | None |
| `tit_for_tat` | `TitForTat` plays the first action on round 1, then copies the opponent’s preceding action. | One opponent move, supplied by the engine |

The Python module also exposes `AlwaysCooperate` and `AlwaysDefect` convenience classes. The public catalog builds its fixed strategies generically. Random happens to implement the equilibrium distribution in Matching Pennies. It does not solve for a distribution, and finite samples need not have equal counts.

### How equilibrium is computed

**Pure strategies.** [nash_equilibrium.py](backend/game_engine/nash_equilibrium.py) enumerates every pair. At cell `(i,j)`, keep B fixed and check every alternative row for a strictly larger A payoff. Then keep A fixed and check every alternative column for a strictly larger B payoff. Keep the cell if both checks fail. Equal payoffs are allowed. For two players with `k` actions each, the worst case is `O(k³)` payoff lookups. The implemented games have `k = 2`.

**Mixed strategies.** [mixed_nash.py](backend/game_engine/mixed_nash.py) uses indifference for exactly two actions. Write the four payoff pairs as follows.

| A ↓ / B → | x | y |
| --- | --- | --- |
| x | (a, e) | (b, f) |
| y | (c, g) | (d, h) |

Let `p` be A’s probability of x and `q` be B’s probability of x. In a fully mixed equilibrium, neither player prefers one pure action over the other.

```text
A indifferent: q·a + (1−q)·b = q·c + (1−q)·d
B indifferent: p·e + (1−p)·g = p·f + (1−p)·h

q = (d−b) / (a−b−c+d)
p = (h−g) / (e−f−g+h)
```

A’s payoffs determine **B’s** probability and vice versa. This is easy to reverse accidentally. The asymmetric fixture in [test_integration.py](backend/tests/test_integration.py) expects `p = 1/4` and `q = 1/3`, which catches a swap that a symmetric 50/50 example would miss.

The solver returns `player_a` and `player_b` distributions only when both denominators are nonzero and both probabilities are strictly between 0 and 1. Otherwise it returns Python `None`, serialized as JSON `null`. For Prisoner’s Dilemma the candidate probabilities are negative. A null result says that this method found no unique interior solution. Pure equilibria are reported separately, and the method does not enumerate degenerate families. Other action counts raise `ValueError`.

All equilibrium results describe **one round**. The application does not solve a repeated-game equilibrium, optimize a discounted objective or infer equilibrium from observed frequencies.

## Engine execution

[Game](backend/game_engine/game.py) validates the two actions. [PayoffMatrix](backend/game_engine/payoff.py) looks up their ordered tuple in a dictionary and raises `ValueError` for a missing combination. The game factories contain the rules. The simulation loop has no branches for specific games.

[run_simulation](backend/game_engine/simulation.py) starts both scores at zero and both last actions at `None`. For rounds 1 through R, it does the following.

1. Ask A for a move using B’s previous move, then ask B using A’s previous move. Neither last-action variable has been updated yet. This preserves simultaneous choice even though Python evaluates the calls sequentially.
2. Look up the pair once and accumulate both payoffs without discounting.
3. If `record_history` is enabled, append a row with `round`, `action_a`, `action_b`, `payoff_a` and `payoff_b`.
4. Replace both last actions for the next iteration.

For the current constant-time strategies, one match costs `O(R)` time. Recorded history takes `O(R)` space. With recording disabled the loop retains constant working state. The engine rejects nonpositive rounds. The API supplies the strict type and upper bound.

[calculate_statistics](backend/game_engine/statistics.py) makes a second pass over the full history. Average score is total points divided by R. A round win means a strictly higher payoff than the opponent. Win rate is `100 × wins / R`, so ties remain in the denominator. A useful invariant is `wins_a + wins_b + ties = R`. The statistics function needs a recorded history.

### Worked match

| Rounds | A uses Tit for Tat | B always defects | Payoff per round | Cumulative score at end of interval |
| --- | --- | --- | --- | --- |
| 1 | Cooperate | Defect | (0, 5) | (0, 5) |
| 2–5 | Defect | Defect | (1, 1) | (4, 9) |

A averages 0.8, B averages 1.8. B wins once and the other four rounds tie. A’s win rate is 0% and B’s is 20%. This deterministic case tests opening behavior, the timing of memory, payoff order and the statistics denominator in one run.

### Round-robin scheduling

[run_tournament](backend/game_engine/tournament.py) checks whether swapping the actions and reversing the payoff tuple preserves every cell. This seat-symmetry check determines the schedule.

| Rule for n entrants | Distinct pairs | Self-play | Total matches | Four entrants |
| --- | --- | --- | --- | --- |
| Symmetric, Prisoner’s Dilemma | Each pair once | Once each | n(n+1)/2 | 10 |
| Asymmetric, Matching Pennies | Both seat orders | Once each | n² | 16 |

Matching Pennies is zero-sum but seat-asymmetric. Two fixed strategies playing opposite faces always give the B seat a win. Reversing roles prevents the input order from deciding which strategy gets that advantage.

The implementation iterates in request order, deep-copies both strategies for each match and runs the same loop with `record_history=False`. Both scores accumulate by strategy ID, including both seats in self-play. The leaderboard sorts by total points descending. The UI assigns tied scores the same rank by looking up the first matching score. Compare totals within a tournament because entrant count, game and rounds per match change the scale.

With M scheduled matches the simulation cost is `O(MR)`, plus the symmetry check and `O(n log n)` sorting. The response holds `O(M+n)` summaries and standings. At the API limits the largest current schedule executes 16 × 10,000 = 160,000 rounds. The response cannot reconstruct individual tournament rounds.

## Architecture and data flow

```mermaid
flowchart LR
    UI[React pages] -->|JSON over HTTP| API[FastAPI and Pydantic]
    API --> Catalog[Game factories and strategies]
    API --> Nash[Pure and mixed solvers]
    API --> Match[Simulation loop]
    API --> Tournament[Round robin]
    Tournament -->|No round history| Match
    Match --> Matrix[Game and PayoffMatrix]
    Match -->|Recorded rounds| Stats[Statistics]
    Stats --> API
    Tournament --> API
    Nash --> API
    API -->|Catalog or completed result| State[React experiment state]
    State --> Replay[Indexed replay]
    Replay --> Charts[Chart, history and matrix]
    Replay --> Duel[Three.js duel]
    State --> Network[Tournament network and leaderboard]
```

### Repository map

```text
Stratagem/
├── README.md                        Quick start
├── PROJECT_OVERVIEW.md              Architecture and interview guide
├── backend/
│   ├── app/main.py                  App assembly, catalog, models and routes
│   ├── game_engine/
│   │   ├── game.py, games.py        Game abstraction and concrete factories
│   │   ├── payoff.py, strategies.py Lookup and decision rules
│   │   ├── simulation.py            Repeated play and optional history
│   │   ├── statistics.py            Per-match metrics
│   │   ├── nash_equilibrium.py      Pure best-response search
│   │   ├── mixed_nash.py            Interior 2×2 solution
│   │   └── tournament.py            Scheduling and scoring
│   ├── tests/                       pytest unit and HTTP integration tests
│   └── requirements.txt             Pinned Python packages
└── frontend/
    ├── index.html, public/           Entry document and static assets
    ├── package.json, package-lock.json
    ├── vite.config.js               React plugin, relative base, dev proxy
    ├── src/                         Components, hooks, CSS and renderer
    ├── tests/lab.test.js            Node tests driving installed Chrome
    └── dist/                        Generated by Vite, excluded from Git
```

### Technology choices and trade-offs

These are engineering reasons the stack fits the implementation. The repository does not record a formal selection process.

| Layer | Technology | What it contributes |
| --- | --- | --- |
| Domain | Python 3.13, classes, tuples, dictionaries | The engine can run directly under pytest without HTTP or a browser. Two-action indifference needs only scalar arithmetic. NumPy is pinned but the solvers do not require a numerical optimizer. |
| HTTP | FastAPI 0.165, Pydantic 2, Uvicorn | Request schemas, generated OpenAPI docs, ordinary Python route handlers and an ASGI server that can serve the built UI. Simulation work is synchronous and CPU-bound. |
| Interface | React 19, JavaScript/JSX, CSS | Components share a selected game and replay cursor through hooks and props. Browser-native controls provide keyboard access. Local DM Sans and JetBrains Mono assets avoid remote font requests. |
| Toolchain | Vite 8 and npm | Fast development server, API proxy, production asset bundling, dynamic imports and a locked dependency tree. |
| Visualization | Three.js 0.188, WebGL2, SVG and HTML | Three.js handles depth, projection and shading. SVG handles chart lines and selectable paths. HTML labels and controls stay readable and focusable. |
| Verification | pytest, FastAPI TestClient, Node test runner, Playwright Core, Oxlint | Unit tests isolate math, integration tests check the HTTP contract and real browser tests exercise the built client against a running API. |

### Backend contract

[backend/app/main.py](backend/app/main.py) defines **Stratagem API 0.2.0**. `GAMES` holds the two game instances. Each request resolves a game ID and creates the requested strategy instances. Clients send IDs, not executable strategies or arbitrary payoff matrices.

| Method and path | Result |
| --- | --- |
| `GET /` | Welcome message and `status: running` |
| `GET /health` | `{"status":"healthy"}`. This is a process check. |
| `GET /games` | Array with `id`, `name`, `actions`, `payoffs`, `pure_nash_equilibria` and `mixed_nash_equilibrium`. Index `payoffs[i][j][0]` is A’s payoff. |
| `GET /strategies` | Object keyed by game ID. Each value is an array of `{id, name}` entries. |
| `POST /simulate` | Display name in `game`, requested strategy IDs, `simulation`, `statistics` and both equilibrium fields. |
| `POST /tournament` | Display name in `game`, `rounds_per_match`, `total_matches`, `matches` and `leaderboard`. |
| `GET /docs`, `GET /redoc`, `GET /openapi.json` | FastAPI’s generated API documentation and schema. |
| `GET /lab/` | React client when the build exists at backend startup. |

`RunRequest` defaults `game` to `prisoners_dilemma`. The required `rounds` field is a strict integer from 1 to 10,000 inclusive. The limits apply per match. `SimulationRequest` requires string fields `strategy_a` and `strategy_b`. The same strategy can occupy both seats. `TournamentRequest` requires a `strategies` list of two through four strings.

- **422** covers schema errors such as a missing field, a boolean or string for rounds, 10,001 rounds or a one-entry tournament.
- **400** covers unknown game IDs, a strategy unavailable in the selected game or duplicate tournament IDs. The route raises `HTTPException` with a string `detail`.
- The engine has its own checks for invalid actions, missing pairs, nonpositive rounds and too few entrants. Direct callers should not assume all HTTP bounds apply to Python functions.

### Follow a request

```mermaid
sequenceDiagram
    participant U as User
    participant R as React
    participant F as FastAPI
    participant E as Python engine
    R->>F: GET /games and GET /strategies
    F-->>R: Rules, equilibria and selectable IDs
    U->>R: Choose game, strategies and rounds
    R->>F: POST /simulate
    F->>F: Validate fields and resolve strategies
    F->>E: run_simulation(game, A, B, rounds)
    E-->>F: Scores and ordered history
    F->>E: Calculate statistics and stage equilibria
    E-->>F: Metrics and solutions
    F-->>R: One completed JSON response
    R->>R: Index history into frames and outcomes
    U->>R: Seek, inspect a cell or change playback speed
    R->>R: Read the same result at another round
```

Try both verified examples in PowerShell with the API running. Change the port if needed.

```powershell
$base = 'http://127.0.0.1:8000'
$match = Invoke-RestMethod "$base/simulate" -Method Post -ContentType 'application/json' -Body '{"strategy_a":"tit_for_tat","strategy_b":"defect","rounds":5}'
$match.simulation.history | Format-Table
$match.statistics
$cup = Invoke-RestMethod "$base/tournament" -Method Post -ContentType 'application/json' -Body '{"game":"matching_pennies","strategies":["heads","tails"],"rounds":10}'
$cup.matches | Format-Table
$cup.leaderboard
```

The first example omits `game` to exercise the default. Its `simulation` object contains `rounds`, `score_a`, `score_b` and `history`. The statistics keys are `average_score_a`, `average_score_b`, `wins_a`, `wins_b`, `ties`, `win_rate_a` and `win_rate_b`. The returned pure equilibrium is `[["defect","defect"]]` and the mixed field is `null`.

For the second example, each match row contains `strategy_a`, `strategy_b`, `score_a` and `score_b`. Self-play contributes +10 and −10 to the same entrant. Both different-face matches award −10 to A and +10 to B. Reversal lets each entrant take each role once, so both `{strategy, total_score}` rows finish at zero.

## Frontend architecture

### State ownership

[main.jsx](frontend/src/main.jsx) mounts React in Strict Mode with an error boundary. [App.jsx](frontend/src/App.jsx) owns the catalog, visited pages, current hash and game choices. It fetches both catalog endpoints concurrently. The bare URL and unknown hashes open `#library`. The other hashes are `#simulate`, `#analytics` and `#tournament`. No routing or global state library is required.

The `Experiment` component owns form values, request snapshots, results, errors, inspection and playback. Simulate and Analytics share one experiment. Tournament has a separate one. Visited experiments can remain mounted while returning no visible UI. Switching tabs can therefore retain results. Changing an experiment’s game changes its React key and initializes fresh state. Tournament follows the simulation game until a tournament selection or run pins its own game. Refreshing the browser loses the in-memory results.

- Library alone does not post a simulation. The first visit to Simulate or Analytics initializes a 50-round Tit for Tat versus Random match. Tournament waits for explicit submission.
- A submitted request captures its own strategy IDs and round count. Changing the form can prepare the next run while the previous result remains visible. The result retains the submitted request so the UI can distinguish those states.
- The fetch helper uses root-relative paths, a 30-second timeout and an abort signal. Effect cleanup aborts superseded requests and the result commit checks for cancellation. This guards against stale browser updates. Aborting a client fetch does not guarantee that Python has stopped computing.
- On navigation, inspections close and replay pauses. A catalog failure offers retry. A run failure lets the user resubmit the configuration.

### Pages and components

| Page | Implementation and interaction |
| --- | --- |
| Library | [Library.jsx](frontend/src/Library.jsx) maps catalog games to cards and links to the chosen experiment. [PayoffAtlas.jsx](frontend/src/PayoffAtlas.jsx) switches the preview between players. [Lessons.jsx](frontend/src/Lessons.jsx) compares unilateral changes and includes an adjustable Matching Pennies probability example. |
| Simulate | [Duel.jsx](frontend/src/Duel.jsx) connects two players, the current round and four outcomes. [Replay.jsx](frontend/src/Replay.jsx) implements transport and player inspection. The matrix and scene share selected and hovered outcome state. |
| Analytics | [Results.jsx](frontend/src/Results.jsx) presents scores, win rates, averages, frequencies, the equilibrium explanation, filters and paginated history. [Chart.jsx](frontend/src/Chart.jsx) reads the shared replay frames. |
| Tournament | [Surface.jsx](frontend/src/Surface.jsx) draws entrants and match links. [TournamentReplay.jsx](frontend/src/TournamentReplay.jsx) and [tournamentLayout.js](frontend/src/tournamentLayout.js) derive intermediate totals from a prefix of the match list. Results also renders the final leaderboard and inspectable breakdown. |

The library surface uses an SVG projection. For a player’s four payoffs `Pij`, let `u` and `v` denote the probabilities that A and B independently choose their **second** actions. Its plotted height is scaled from the expected value

```text
(1−u)(1−v)P00 + (1−u)vP01 + u(1−v)P10 + uvP11
```

The corners reproduce the four pure outcomes. This is a mathematical preview of a single stage. A frequency observed during repeated play has a different meaning.

### Replay, charts and exports

[useReplay.js](frontend/src/useReplay.js) indexes each returned history once. Frame 0 is the initial zero score. Frame `r` carries the row, cumulative scores, wins, counts and outcome index after round `r`. The current two-action encoding is `2 × rowIndex + columnIndex`. Each outcome also holds its ordered list of occurrence rounds. Index construction costs linear time and space. Looking up a precomputed frame by round is constant time, though drawing and filtering a complete chart can still cost linear time.

The player can step, scrub, enter a round, pause, resume and replay. A timer advances the cursor at a nominal `500 / speed` milliseconds per round, with speeds from 0.5× through 16×. Manual seeking pauses. The initial match opens at its final frame. Explicit simulation runs can autoplay unless reduced motion is requested. Replay reuses the exact recorded random choices. A new run can produce different ones.

The chart starts at zero and scales to both players’ extrema, including negative scores. A solid line represents A and a dashed line B. A range input supports pointer and keyboard inspection. A ribbon encodes the round winner or tie. Selecting an outcome filters the ribbon and can narrow the history. Full-match statistics and outcome percentages remain distinct from the selected frame’s running totals.

History displays ten rows per page. Filters include the selected cell, A wins, B wins and ties. The browser serializes the full history into `round-history.csv` and full tournament summaries into `match-breakdown.csv` via a Blob and temporary object URL. Neither export needs another HTTP endpoint. Filtering does not discard records from the CSV.

### Three.js and accessibility

[useUniverse.js](frontend/src/useUniverse.js) manages the lazy import, WebGL2 availability, scene lifetime and flat fallback. [universe3d.js](frontend/src/universe3d.js) shares the camera, meshes, lighting shaders and projection machinery across both scenes. It projects world positions into the same coordinates used for HTML buttons and SVG hit areas. The controls remain accessible to keyboard users while the camera moves.

- **Duel.** The center shows the inspected round. The two larger bodies identify players, and their rings reflect the configured strategies. An outcome’s radius grows with the square root of its full-match frequency. Connection width also reflects frequency. A selected cell or preview can override the current round’s highlight. A diamond marks a pure equilibrium. A mixed solution is shown as distributions because no single Matching Pennies cell is stable.
- **Tournament.** Each returned match generates a path. Self-play uses loops. Opposite seat orders curve in different directions. Link width reflects absolute score margin relative to the largest margin. Selecting a match shows its two participants and scores. Earlier positions in the sequence use cumulative totals through that match, with later paths dashed. Final leaders share the winner indication when tied. Sequence playback is an inspection of completed match summaries.
- **Input.** [camera.js](frontend/src/camera.js) handles drag rotation, Shift-drag or secondary-button pan, wheel zoom, touch rotation and two-finger pinch/pan. Arrow keys orbit, Shift plus arrows pans, plus/minus zoom and Home resets. Camera interpolation and inertia run outside React.
- **Rendering cost.** The renderer caps resolution, can reduce it after slow camera frames, and uses visibility and resize observers. It schedules frames on demand, during motion and during active visual playback. Cleanup cancels pending frames, removes listeners, disconnects observers and disposes GPU resources. The fallback keeps inspection available when WebGL2 cannot be used. Reduced motion suppresses automatic motion while retaining direct controls.

## Running and deploying Stratagem

### Fresh checkout

Use Python 3.13, Node.js 24 and npm for the verified toolchain. The UI branch contains the features described here. From the repository root in PowerShell, install dependencies and build before starting the backend.

```powershell
python -m venv backend/.venv
backend/.venv/Scripts/python.exe -m pip install -r backend/requirements.txt
npm.cmd --prefix frontend ci
npm.cmd --prefix frontend run build
backend/.venv/Scripts/python.exe -m uvicorn app.main:app --app-dir backend --host 127.0.0.1 --port 8000
```

On macOS or Linux use `python3` to create the environment, `backend/.venv/bin/python` for the interpreter and `npm` in place of `npm.cmd`. Open [the lab](http://127.0.0.1:8000/lab/), [the health endpoint](http://127.0.0.1:8000/health) or [interactive API docs](http://127.0.0.1:8000/docs). Opening `/` shows the API welcome JSON.

For frontend development keep Uvicorn running on port 8000 and run `npm.cmd --prefix frontend run dev` in another terminal. Open the URL Vite prints. [vite.config.js](frontend/vite.config.js) proxies the catalog, run endpoints, docs and OpenAPI schema to FastAPI. Use the backend port directly for `/health`. Changes to backend modules require a server restart unless Uvicorn is started with `--reload`.

### Serving model and branches

```mermaid
flowchart LR
    Source[React source] -->|Vite build| Dist[frontend/dist]
    Dist -->|StaticFiles at /lab/| Server[Uvicorn and FastAPI]
    Browser[Browser] -->|GET /lab/ and assets| Server
    Browser -->|Root-relative API requests| Server
    Dev[Development browser] --> Vite[Vite dev server]
    Vite -->|Proxy API paths| Server
```

- The Vite build uses a relative asset base. FastAPI checks for `frontend/dist/index.html` when importing the app. If `/health` works but `/lab/` returns 404, build the frontend and restart Uvicorn. Hash navigation stays client-side.
- For deployment, preserve the relative `backend/` and `frontend/dist/` locations and route the UI and root-level API paths through the same origin. Serving just the static bundle does not provide the simulation endpoints. A reverse proxy must preserve these paths or explicitly map them.
- At review, `main` and `origin/main` pointed to `ab56234`. The implementation reviewed here descends from that commit on `ui/visual-refinement`. Its previous tip was `8d62676`. The backend directories were identical across those tips. Use `git log --oneline --reverse` to follow the milestones and `git diff main...HEAD -- backend` to check backend scope.
- The working branch is separate from `main`. A normal branch push publishes source to GitHub. The tracked tree contains no deployment workflow, container definition or hosted environment configuration. No production URL or automatic deployment is assumed.

## Testing and verification

Run these from the root with the dependencies installed. Keep the built app running for the browser suite. For a first build, start or restart the server after building.

```powershell
backend/.venv/Scripts/python.exe -m pytest -q backend/tests
npm.cmd --prefix frontend run lint
npm.cmd --prefix frontend run build
npm.cmd --prefix frontend test
```

The browser suite uses Playwright Core and an installed Chrome browser. Its default target is `http://127.0.0.1:8000/lab/`. Set `$env:LAB_URL = 'http://127.0.0.1:8012/lab/'` to use the verification port below. Include the trailing slash. `$env:BROWSER_CHANNEL = 'msedge'` selects an installed Edge browser.

### Verification snapshot for the library announcement

The following checks ran in the existing Windows workspace with Python 3.13.5, Node 24.15.0, npm 11.12.1 and FastAPI serving the Vite build on port 8012.

| Check | Observed result |
| --- | --- |
| [Backend tests](backend/tests) | **35 passed**. Coverage includes payoff validation, statistics, Tit for Tat, solvers, API validation, catalog consistency, scheduling and balanced seats. |
| Oxlint | Passed without diagnostics. |
| Vite production build | Passed. The bundled 3D chunk was about 563 kB minified and 141 kB gzip. Vite reported its existing 500 kB chunk-size warning. |
| [Chrome browser suite](frontend/tests/lab.test.js) | **9 passed**. Exercises both games, failure recovery, maximum round count, replay and chart synchronization, history and CSV, keyboard controls, reduced motion, camera controls, simulated touch, flat fallback, library routing and tournament interactions. |
| Direct HTTP checks | `/health` reported healthy. The five-round match returned 4 and 9. The two-entrant Matching Pennies example returned four matches and zero total points each. |
| Library visual check | Reviewed the announcement at 1200 px and 340 px in Chrome. The measured page widths matched the viewports. The announcement contained no links, buttons or inputs. Also checked placement below an expanded lesson during development. |

This is a snapshot of executed checks. It does not establish physical-device coverage, browser compatibility beyond the tested environment, production capacity or a clean install on another machine.

## Limits and next steps

**Planned product direction.** More game theory simulations are planned. The repository currently exposes only the two games above. No release dates or additional playable titles are specified.

**Engineering options for future work** are listed below. These are suggestions, not shipped features.

| Current constraint | Sensible next step |
| --- | --- |
| The game factories and catalog are extensible, but the lessons contain game-specific explanations and the UI assumes four outcomes. | For another 2×2 game, add a factory and catalog entry, verify action order and seat symmetry, add game-specific teaching text and test catalog-to-UI consistency. Check existing ID-based UI branches before shipping. |
| Mixed equilibrium assumes exactly two shared actions. Replay indexing, outcome geometry and probability previews also assume a 2×2 game. | Generalize these together before supporting larger matrices. Include tests for multiple equilibria and degenerate games. |
| There is no request seed. Random runs can differ, even with identical inputs. | If reproducibility across runs is required, introduce an explicit seed and per-run random generator. Today, retain the exported observations for analysis. |
| Results are in memory. No accounts, database or saved experiment service are present. | Consider a versioned local experiment export before introducing server persistence. |
| Tournament summaries omit histories. A fresh stochastic duel cannot recover a past matchup exactly. | Consider opt-in recording or a reproducible replay contract if round-level tournament inspection becomes necessary. |
| A full duel sends all rounds. CPU work and chart data grow with the run length. | Measure response size, latency and browser memory under realistic load before increasing limits or adding background processing. |

### Questions worth rehearsing

**How can I trust the visualization?** Pick a history row, find its ordered action pair in `/games`, compare both payoffs and subtract consecutive cumulative chart values. These should agree. Camera position is independent of this check.

**Why might a tournament winner differ from a Nash prediction?** A Nash equilibrium describes incentives for a single action profile. A tournament scores decision rules against a chosen set of opponents across many rounds, including self-play. The objectives differ.

**Why use a complete response instead of streaming?** The existing limits permit direct replay, random access and CSV export with one request. The trade-off is waiting for the run to finish and retaining the full duel history. The pause button controls playback after execution.

**Where would you investigate a wrong ranking?** First check seat symmetry and the number of matches. Rebuild each total by crediting both sides of every match, including self-play. Compare that sum to the API leaderboard, then check whether the network is showing a partial sequence or final results.
