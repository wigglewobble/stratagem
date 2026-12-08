from typing import Hashable
import random

class Strategy:
    def choose_action(
        self,
        opponent_last_action: Hashable | None=None
    )->Hashable:
        raise NotImplementedError(
            "Each strategy must implement choose_action()"
        )

class AlwaysChoose(Strategy):
    def __init__(self,action:Hashable):
        self.action=action

    def choose_action(self,opponent_last_action=None)->Hashable:
        return self.action


class RandomStrategy(Strategy):
    def __init__(self, actions: list[Hashable] | None = None):
        self.actions = (
            actions if actions is not None
            else ["cooperate", "defect"]
        )

        if not self.actions:
            raise ValueError("Actions cannot be empty")

    def choose_action(self, opponent_last_action=None) -> Hashable:
        return random.choice(self.actions)

class TitForTat(Strategy):
    def __init__(self, initial_action: Hashable = "cooperate"):
        self.initial_action = initial_action

    def choose_action(self, opponent_last_action=None) -> Hashable:
        if opponent_last_action is None:
            return self.initial_action

        return opponent_last_action

class AlwaysCooperate(AlwaysChoose):
    def __init__(self):
        super().__init__("cooperate")

class AlwaysDefect(AlwaysChoose):
    def __init__(self):
        super().__init__("defect")