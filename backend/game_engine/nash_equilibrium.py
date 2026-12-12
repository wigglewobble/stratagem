from game_engine.game import Game
def find_pure_nash_equilibria(game: Game)->list[tuple]:
    equilibria=[]

    for action_a in game.actions:
        for action_b in game.actions:
            payoff_a,payoff_b=game.get_payoff(
                action_a,
                action_b
            )
            player_a_can_improve=any(
                game.get_payoff(other_a,action_b)[0]>payoff_a
                for other_a in game.actions
            )
            player_b_can_improve=any(
                game.get_payoff(action_a,other_b)[1]>payoff_b
                for other_b in game.actions
            )
            if not player_a_can_improve and not player_b_can_improve:
                equilibria.append((action_a,action_b))
    return equilibria