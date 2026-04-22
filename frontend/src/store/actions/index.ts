export const Game = {
  CREATE: 'GAME_CREATE',
  MOVE:   'GAME_MOVE',
  RESET:  'GAME_RESET',
} as const

export type Game = typeof Game[keyof typeof Game]

export const gameCreate = () =>
  ({ type: Game.CREATE } as const)

export const gameMove = (position: number) =>
  ({ type: Game.MOVE, payload: { position } } as const)

export const gameReset = () =>
  ({ type: Game.RESET } as const)

export type GameCreateAction = ReturnType<typeof gameCreate>
export type GameMoveAction   = ReturnType<typeof gameMove>
export type GameResetAction  = ReturnType<typeof gameReset>

export type GameAction = GameCreateAction | GameMoveAction | GameResetAction
