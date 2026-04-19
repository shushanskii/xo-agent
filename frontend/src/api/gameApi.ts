export interface CreateGameResponse {
  gameId: string;
  state: { board: string[] };
}

export async function createGameApi(): Promise<CreateGameResponse> {
  const res = await fetch('/game', { method: 'POST' });
  if (!res.ok) throw new Error('Failed to create game');
  return res.json();
}

export async function makeMoveApi(gameId: string, position: number): Promise<string[]> {
  const res = await fetch(`/game/${gameId}/move`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ position }),
  });
  if (!res.ok) throw new Error('Failed to make move');
  return res.json();
}
