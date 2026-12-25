from fastapi import FastAPI, HTTPException
from pydantic import BaseModel,Field

from game_engine.games import(
    create_prisoners_dilemma,
    create_matching_pennies,
)
from game_engine.strategies import(
    AlwaysChoose,
    RandomStrategy,
    TitForTat,
)
from game_engine.simulation import run_simulation
from game_engine.statistics import calculate_statistics
from game_engine.nash_equilibrium import find_pure_nash_equilibria
from game_engine.mixed_nash import find_mixed_nash_equilibrium
app=FastAPI(
    title="Stratagem API",
    description="Backend API for the Stratagem Game Theory Simulator",
    version="0.1.0",
)

class SimulationRequest(BaseModel):
    game: str="prisoners_dilemma"
    strategy_a:str
    strategy_b:str
    rounds:int =Field(gt=0,le=10000)

@app.get("/")
def root():
    return {
        "message":"Welcome to Stratagem",
        "status":"running",
    }

@app.get("/health")
def health_check():
    return {
        "status":"healthy",
    }
@app.get("/games")
def get_games():
    games={
        "prisoners_dilemma": create_prisoners_dilemma(),
        "matching_pennies": create_matching_pennies(),
    }
    return [
        {
            "id": game_id,
            "name": game.name,
            "actions": game.actions,
        }
        for game_id,game in games.items()
    ]
@app.get("/strategies")
def get_strategies():
    games={
        "prisoners_dilemma":create_prisoners_dilemma(),
        "matching_pennies": create_matching_pennies(),
    }
    result={}
    for game_id,game in games.items():
        strategies=[
            {
                "id": str(action),
                "name": str(action).replace("_"," ").title(),
            }
            for action in game.actions
        ]
        strategies.extend([
            {
                "id":  "random",
                "name": "Random",
            },
            {
                "id":"tit_for_tat",
                "name":"Tit for Tat",
            },
        ])
        result[game_id]=strategies
    return result
@app.post("/simulate")
def simulate(request: SimulationRequest):
    games={
        "prisoners_dilemma": create_prisoners_dilemma,
        "matching_pennies": create_matching_pennies,
    }
    game_factory=games.get(request.game)
    if game_factory is None:
        raise HTTPException(
            status_code=400,
            detail="Invalid game. Use prisoners_dilemma or matching_pennies."
        )
    game=game_factory()
    strategies={
        str(action):AlwaysChoose(action)
        for action in game.actions
    }

    strategies["random"]=RandomStrategy(list(game.actions))
    strategies["tit_for_tat"]=TitForTat(game.actions[0])

    strategy_a=strategies.get(request.strategy_a)
    strategy_b=strategies.get(request.strategy_b)

    if strategy_a is None or strategy_b is None:
        raise HTTPException(
            status_code=400,
            detail="Invalid strategy for the selected game."
        )

    result=run_simulation(
        game,
        strategy_a,
        strategy_b,
        request.rounds,
    )

    statistics=calculate_statistics(result)

    return{
        "game":game.name,
        "strategy_a":request.strategy_a,
        "strategy_b":request.strategy_b,
        "simulation":result,
        "statistics":statistics,
        "pure_nash_equilibria":find_pure_nash_equilibria(game),
        "mixed_nash_equilibrium": find_mixed_nash_equilibrium(game),
    }