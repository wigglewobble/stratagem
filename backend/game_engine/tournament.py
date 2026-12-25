from copy import deepcopy
from game_engine.game import Game
from game_engine.strategies import Strategy
from game_engine.simulation import run_simulation


def run_tournament(
    game: Game,
    strategies: dict[str, Strategy],
    rounds: int
) -> dict:

    if rounds <= 0:
        raise ValueError("Rounds must be greater than zero")

    if len(strategies) < 2:
        raise ValueError("At least two strategies are required")

    scores = {
        name: 0
        for name in strategies
    }

    matches = []

    strategy_names = list(strategies.keys())

    # Asymmetric games require both seat orders for each distinct pair.
    symmetric = all(
        game.get_payoff(a, b) == game.get_payoff(b, a)[::-1]
        for a in game.actions for b in game.actions
    )
    for i in range(len(strategy_names)):
        for j in range(i if symmetric else 0, len(strategy_names)):

            name_a = strategy_names[i]
            name_b = strategy_names[j]

            result = run_simulation(
                game,
                deepcopy(strategies[name_a]),
                deepcopy(strategies[name_b]),
                rounds,
                record_history=False,
            )

            scores[name_a] += result["score_a"]
            scores[name_b] += result["score_b"]

            matches.append({
                "strategy_a": name_a,
                "strategy_b": name_b,
                "score_a": result["score_a"],
                "score_b": result["score_b"],
            })

    leaderboard = sorted(
        [
            {
                "strategy": name,
                "total_score": score
            }
            for name, score in scores.items()
        ],
        key=lambda item: item["total_score"],
        reverse=True
    )

    return {
        "game": game.name,
        "rounds_per_match": rounds,
        "total_matches": len(matches),
        "matches": matches,
        "leaderboard": leaderboard,
    }
