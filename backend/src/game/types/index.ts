export enum Player {
    TIC = 'X',
    TAC = 'O'
}

export type Game = {
    board: string[]
    currentPlayer: Player
    reasoning?: string
    tokens?: number
};
