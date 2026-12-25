
from game_engine.games import create_prisoners_dilemma
from game_engine.strategies import (
    AlwaysCooperate,
    AlwaysDefect,
    TitForTat,
)
from game_engine.tournament import run_tournament


def test_tournament_runs_all_matches():
    game = create_prisoners_dilemma()

    strategies = {
        "cooperate": AlwaysCooperate(),
        "defect": AlwaysDefect(),
        "tit_for_tat": TitForTat(),
    }

    result = run_tournament(
        game,
        strategies,
        rounds=10
    )

    # 3 strategies should generate 6 matches
    assert result["total_matches"] == 6

    # Every strategy should appear in leaderboard
    assert len(result["leaderboard"]) == 3

    # Each match should contain score information
    assert len(result["matches"]) == 6


def test_tournament_rejects_invalid_rounds():
    game = create_prisoners_dilemma()

    strategies = {
        "cooperate": AlwaysCooperate(),
        "defect": AlwaysDefect(),
    }

    try:
        run_tournament(game, strategies, rounds=0)
        assert False
    except ValueError:
        assert True
