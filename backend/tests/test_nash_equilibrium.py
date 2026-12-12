from game_engine.games import (
    create_matching_pennies,
    create_prisoners_dilemma,
)
from game_engine.nash_equilibrium import find_pure_nash_equilibria

def test_prisoners_dilemma_nash_equilibrium():
    game=create_prisoners_dilemma()
    equilibria=find_pure_nash_equilibria(game)
    assert equilibria==[("defect","defect")]

def test_matching_pennies_has_no_pure_nash_equilibrium():
    game=create_matching_pennies()
    equilibria=find_pure_nash_equilibria(game)
    assert equilibria==[]