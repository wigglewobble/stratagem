import pytest
from fastapi.testclient import TestClient

from app.main import app
from game_engine.game import Game
from game_engine.mixed_nash import find_mixed_nash_equilibrium
from game_engine.payoff import PayoffMatrix

client = TestClient(app)


def test_indifference_uses_both_players_payoffs():
    game = Game("Asymmetric", ("x", "y"), PayoffMatrix({
        ("x", "x"): (2, 3), ("x", "y"): (0, 0),
        ("y", "x"): (0, 0), ("y", "y"): (1, 1),
    }))
    result = find_mixed_nash_equilibrium(game)
    assert result["player_a"]["x"] == 0.25
    assert result["player_b"]["x"] == pytest.approx(1 / 3)


def test_catalog_matches_simulation_and_tournament():
    catalog = client.get("/strategies").json()
    for game in client.get("/games").json():
        names = [s["id"] for s in catalog[game["id"]]]
        assert names == game["actions"] + ["random", "tit_for_tat"]
        params = {"game": game["id"], "rounds": 3}
        for name in names:
            data = client.post("/simulate", json=dict(params, strategy_a=name, strategy_b=names[1])).json()
            history = data["simulation"]["history"]
            for row in history:
                i = game["actions"].index(row["action_a"])
                assert [row["payoff_a"], row["payoff_b"]] == game["payoffs"][i][1]
            if name == "tit_for_tat":
                assert [row["action_a"] for row in history] == [names[0], names[1], names[1]]
        result = client.post("/tournament", json=dict(params, strategies=names)).json()
        assert result["total_matches"] == (10 if game["id"] == "prisoners_dilemma" else 16)
        assert {entry["strategy"] for entry in result["leaderboard"]} == set(names)


@pytest.mark.parametrize("names", [["heads", "tails"], ["tails", "heads"]])
def test_matching_pennies_balances_seats(names):
    result = client.post("/tournament", json={
        "game": "matching_pennies", "strategies": names, "rounds": 10,
    }).json()
    assert result["total_matches"] == 4
    assert [row["total_score"] for row in result["leaderboard"]] == [0, 0]


@pytest.mark.parametrize("changes,status", [
    ({"game": "unknown"}, 400), ({"strategies": ["heads", "tails"]}, 400),
    ({"strategies": ["random", "random"]}, 400), ({"strategies": ["random"]}, 422),
    ({"rounds": 0}, 422), ({"rounds": True}, 422), ({"rounds": 10001}, 422),
])
def test_tournament_validation(changes, status):
    body = {"rounds": 1, "strategies": ["cooperate", "defect"], **changes}
    assert client.post("/tournament", json=body).status_code == status
