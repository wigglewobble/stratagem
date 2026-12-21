from game_engine.game import Game
def find_mixed_nash_equilibrium(game:Game):
    if len(game.actions)!=2:
        raise ValueError("Game must have exactly two actions per player")
    action_a1,action_a2=game.actions
    action_b1,action_b2=game.actions

    a=game.get_payoff(action_a1,action_b1)[0]
    b=game.get_payoff(action_a1,action_b2)[0]
    c=game.get_payoff(action_a2,action_b1)[0]
    d=game.get_payoff(action_a2,action_b2)[0]

    denominator=a-b-c+d
    if denominator==0:
        return None
    probability_a1=(d-c)/denominator
    probability_b1=(d-b)/denominator

    if not(
        0<probability_a1<1
        and 0<probability_b1<1
    ):
        return None

    return {
        "player_a":{
            str(action_a1):probability_a1,
            str(action_a2):1-probability_a1,
        },
        "player_b":{
            str(action_b1):probability_b1,
            str(action_b2):1-probability_b1,
        },
    }