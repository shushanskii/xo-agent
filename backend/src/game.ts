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

const games = new Map<string, Game>();

export const newGame = () => ({
    board: Array(9).fill(""),
    currentPlayer: Player.TIC,
})

export const createGame = (initialState: Game) => {
    const id = crypto.randomUUID();
    games.set(`${id}`, initialState);
    return id;
}

export const getGame = (id: string) => {
    return games.get(id);
}

export const saveGame = (id: string, state: Game) => {
    games.set(id, state);
}