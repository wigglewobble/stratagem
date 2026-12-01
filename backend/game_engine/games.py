
from game_engine.game import Game
from game_engine.payoff import PayoffMatrix


def create_prisoners_dilemma() -> Game:
    payoff_matrix = PayoffMatrix({
        ("cooperate", "cooperate"): (3, 3),
        ("cooperate", "defect"): (0, 5),
        ("defect", "cooperate"): (5, 0),
        ("defect", "defect"): (1, 1),
    })

    return Game(
        name="Prisoner's Dilemma",
        actions=["cooperate", "defect"],
        payoff_matrix=payoff_matrix,
    )


def create_matching_pennies() -> Game:
    payoff_matrix = PayoffMatrix({
        ("heads", "heads"): (1, -1),
        ("heads", "tails"): (-1, 1),
        ("tails", "heads"): (-1, 1),
        ("tails", "tails"): (1, -1),
    })

    return Game(
        name="Matching Pennies",
        actions=["heads", "tails"],
        payoff_matrix=payoff_matrix,
    )
