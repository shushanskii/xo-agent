export const WIN_PATTERNS = [
  [0, 1, 2], [3, 4, 5], [6, 7, 8],
  [0, 3, 6], [1, 4, 7], [2, 5, 8],
  [0, 4, 8], [2, 4, 6],
];

export const checkWinner = (board: string[]) => {
  for (const [a, b, c] of WIN_PATTERNS) {
    if (board[a] && board[a] === board[b] && board[a] === board[c]) {
      return board[a];
    }
  }
  return null;
}

export const renderBoard = (board: string[]) => {
  const cells = board.map((v, i) => (v === "" ? i.toString() : v));

  return `
 ${cells[0]} | ${cells[1]} | ${cells[2]}
---+---+---
 ${cells[3]} | ${cells[4]} | ${cells[5]}
---+---+---
 ${cells[6]} | ${cells[7]} | ${cells[8]}
`.trim();
}
