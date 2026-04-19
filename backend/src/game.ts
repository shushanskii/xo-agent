type GameState = any;

const games = new Map<string, GameState>();

export function createGame(initialState: GameState) {
    const id = crypto.randomUUID();
    games.set(`${id}`, initialState);
    return id;
}

export function getGame(id: string) {
    return games.get(id);
}

export function saveGame(id: string, state: GameState) {
    games.set(id, state);
}