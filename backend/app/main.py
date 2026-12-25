from pathlib import Path

from fastapi import FastAPI, HTTPException
from fastapi.staticfiles import StaticFiles
from pydantic import BaseModel, Field

from game_engine.games import create_matching_pennies, create_prisoners_dilemma
from game_engine.mixed_nash import find_mixed_nash_equilibrium
from game_engine.nash_equilibrium import find_pure_nash_equilibria
from game_engine.simulation import run_simulation
from game_engine.statistics import calculate_statistics
from game_engine.strategies import AlwaysChoose, RandomStrategy, TitForTat
from game_engine.tournament import run_tournament

app = FastAPI(title="Stratagem API", description="Game Theory Simulator", version="0.2.0")
frontend = Path(__file__).resolve().parents[2] / "frontend" / "dist"
if (frontend / "index.html").is_file():
    app.mount("/lab", StaticFiles(directory=frontend, html=True), name="lab")

GAMES = {
    "prisoners_dilemma": create_prisoners_dilemma(),
    "matching_pennies": create_matching_pennies(),
}


class RunRequest(BaseModel):
    game: str = "prisoners_dilemma"
    rounds: int = Field(gt=0, le=10000, strict=True)


class SimulationRequest(RunRequest):
    strategy_a: str
    strategy_b: str


class TournamentRequest(RunRequest):
    strategies: list[str] = Field(min_length=2, max_length=4)


def get_game(game_id):
    if game_id not in GAMES:
        raise HTTPException(400, "Invalid game.")
    return GAMES[game_id]


def strategy_catalog(game):
    return {
        **{str(a): (str(a).replace("_", " ").title(), AlwaysChoose(a)) for a in game.actions},
        "random": ("Random", RandomStrategy(list(game.actions))),
        "tit_for_tat": ("Tit for Tat", TitForTat(game.actions[0])),
    }


def select_strategy(game, name):
    try:
        return strategy_catalog(game)[name][1]
    except KeyError:
        raise HTTPException(400, "Invalid strategy for the selected game.") from None


@app.get("/")
def root():
    return {"message": "Welcome to Stratagem", "status": "running"}


@app.get("/health")
def health_check():
    return {"status": "healthy"}


@app.get("/games")
def get_games():
    return [
        {
            "id": key,
            "name": game.name,
            "actions": game.actions,
            "payoffs": [[game.get_payoff(a, b) for b in game.actions] for a in game.actions],
            "pure_nash_equilibria": find_pure_nash_equilibria(game),
            "mixed_nash_equilibrium": find_mixed_nash_equilibrium(game),
        }
        for key, game in GAMES.items()
    ]


@app.get("/strategies")
def get_strategies():
    return {
        key: [{"id": name, "name": label} for name, (label, _) in strategy_catalog(game).items()]
        for key, game in GAMES.items()
    }


@app.post("/simulate")
def simulate(request: SimulationRequest):
    game = get_game(request.game)
    result = run_simulation(
        game,
        select_strategy(game, request.strategy_a),
        select_strategy(game, request.strategy_b),
        request.rounds,
    )
    return {
        "game": game.name,
        "strategy_a": request.strategy_a,
        "strategy_b": request.strategy_b,
        "simulation": result,
        "statistics": calculate_statistics(result),
        "pure_nash_equilibria": find_pure_nash_equilibria(game),
        "mixed_nash_equilibrium": find_mixed_nash_equilibrium(game),
    }


@app.post("/tournament")
def tournament(request: TournamentRequest):
    game = get_game(request.game)
    if len(set(request.strategies)) != len(request.strategies):
        raise HTTPException(400, "Choose distinct tournament strategies.")
    entrants = {name: select_strategy(game, name) for name in request.strategies}
    return run_tournament(game, entrants, request.rounds)
