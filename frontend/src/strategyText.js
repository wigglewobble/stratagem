export function strategyText({ id, name }, strategies) {
  if (id === 'random') return 'Chooses an action at random each round.'
  if (id === 'tit_for_tat')
    return 'Starts with ' + strategies[0].name + ', then repeats the opponent’s previous action.'
  return 'Plays ' + name + ' every round, regardless of the opponent’s moves.'
}
