from game_engine.games import create_matching_pennies
from game_engine.mixed_nash import find_mixed_nash_equilibrium

def test_matching_pennies_mixed_equilibrium():
    game=create_matching_pennies()

    equilibrium=find_mixed_nash_equilibrium(game)
    assert equilibrium["player_a"]["heads"]==0.5
    assert equilibrium["player_a"]["tails"]==0.5
    assert equilibrium["player_b"]["heads"]==0.5
    assert equilibrium["player_b"]["tails"]==0.5