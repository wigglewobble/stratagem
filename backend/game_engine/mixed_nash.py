from game_engine.game import Game


def find_mixed_nash_equilibrium(game: Game):
    """Find a unique fully mixed equilibrium by making each opponent indifferent."""
    if len(game.actions) != 2:
        raise ValueError("Game must have exactly two actions per player")

    x, y = game.actions
    a, e = game.get_payoff(x, x)
    b, f = game.get_payoff(x, y)
    c, g = game.get_payoff(y, x)
    d, h = game.get_payoff(y, y)

    delta_a = a - b - c + d
    delta_b = e - f - g + h
    if not delta_a or not delta_b:
        return None

    p = (h - g) / delta_b
    q = (d - b) / delta_a
    if not (0 < p < 1 and 0 < q < 1):
        return None

    return {
        "player_a": {str(x): p, str(y): 1 - p},
        "player_b": {str(x): q, str(y): 1 - q},
    }
