export enum Game {
  CREATE = 'GAME_CREATE',
  MOVE   = 'GAME_MOVE',
  RESET  = 'GAME_RESET',
}

export const gameCreate = () =>
  ({ type: Game.CREATE } as const)

export const gameMove = (position: number) =>
  ({ type: Game.MOVE, payload: { position } } as const)

export const gameReset = () =>
  ({ type: Game.RESET } as const)

export type GameAction =
  | ReturnType<typeof gameCreate>
  | ReturnType<typeof gameMove>
  | ReturnType<typeof gameReset>
