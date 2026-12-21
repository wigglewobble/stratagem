from fastapi.testclient import TestClient
from app.main import app
client=TestClient(app)

def test_prisoners_dilemma_api():
    response=client.post(
        "/simulate",
        json={
            "game":"prisoners_dilemma",
            "strategy_a":"cooperate",
            "strategy_b":"defect",
            "rounds":5,
        },
    )

    assert response.status_code==200
    data=response.json()

    assert data["simulation"]["score_a"]==0
    assert data["simulation"]["score_b"]==25

def test_matching_pennies_api():
    response=client.post(
        "/simulate",
        json={
            "game":"matching_pennies",
            "strategy_a":"heads",
            "strategy_b":"tails",
            "rounds":5,
        },
    )
    assert response.status_code==200
    data=response.json()
    assert data["simulation"]["score_a"]==-5
    assert data["simulation"]["score_b"]==5

def test_default_game_is_prisoners_dilemma():
    response=client.post(
        "/simulate",
        json={
            "strategy_a": "cooperate",
            "strategy_b":"defect",
            "rounds":5,
        },
    )
    assert response.status_code==200
    assert response.json()["game"]=="Prisoner's Dilemma"

def test_invalid_game():
    response=client.post(
        "/simulate",
        json={
            "game":"invalid_game",
            "strategy_a":"heads",
            "strategy_b":"tails",
            "rounds":5,
        },
    )
    assert response.status_code==400

def test_get_games():
    response=client.get("/games")
    assert response.status_code==200
    data=response.json()
    assert len(data)==2

    assert data[0]["id"]=="prisoners_dilemma"
    assert data[0]["actions"]==["cooperate","defect"]
    assert data[1]["id"]=="matching_pennies"
    assert data[1]["actions"]==["heads","tails"]