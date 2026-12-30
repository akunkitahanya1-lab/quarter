// Tetris.js
// Titik masuk utama. Berisi mesin gameplay (papan, balok, rotasi, tabrakan, gravitasi, skor, level)
// lalu menjalankan UI melalui initUI() dari Game.js.

import { initUI } from './Game.js';

export const COLS = 10;
export const ROWS = 20;

export const COLORS = {
  I: '#00d8ff',
  O: '#ffe600',
  T: '#c04dff',
  S: '#2fe85c',
  Z: '#ff2d4b',
  J: '#2f6bff',
  L: '#ff8a00'
};

export const SHAPES = {
  I: [
    [0, 0, 0, 0],
    [1, 1, 1, 1],
    [0, 0, 0, 0],
    [0, 0, 0, 0]
  ],
  O: [
    [1, 1],
    [1, 1]
  ],
  T: [
    [0, 1, 0],
    [1, 1, 1],
    [0, 0, 0]
  ],
  S: [
    [0, 1, 1],
    [1, 1, 0],
    [0, 0, 0]
  ],
  Z: [
    [1, 1, 0],
    [0, 1, 1],
    [0, 0, 0]
  ],
  J: [
    [1, 0, 0],
    [1, 1, 1],
    [0, 0, 0]
  ],
  L: [
    [0, 0, 1],
    [1, 1, 1],
    [0, 0, 0]
  ]
};

const PIECE_TYPES = ['I', 'O', 'T', 'S', 'Z', 'J', 'L'];
const LINE_POINTS = [0, 100, 300, 500, 800];
const WALL_KICKS = [0, -1, 1, -2, 2];

function createBoard() {
  return Array.from({ length: ROWS }, () => Array(COLS).fill(null));
}

export function createGameState(startLevel = 1) {
  return {
    status: 'menu',
    startLevel,
    level: startLevel,
    score: 0,
    lines: 0,
    board: createBoard(),
    bag: [],
    current: null,
    nextType: null,
    holdType: null,
    canHold: true,
    dropCounter: 0,
    lastTime: 0,
    events: []
  };
}

function emit(game, event) {
  game.events.push(event);
}

function refillBag(game) {
  const types = [...PIECE_TYPES];
  for (let i = types.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [types[i], types[j]] = [types[j], types[i]];
  }
  game.bag.push(...types);
}

function pullPieceType(game) {
  if (game.bag.length < 3) refillBag(game);
  return game.bag.shift();
}

function makePiece(type) {
  const matrix = SHAPES[type].map((row) => [...row]);
  return {
    type,
    matrix,
    color: COLORS[type],
    x: Math.floor((COLS - matrix[0].length) / 2),
    y: type === 'I' ? -1 : 0
  };
}

function collides(board, piece, offsetX = 0, offsetY = 0, testMatrix = piece.matrix) {
  for (let r = 0; r < testMatrix.length; r++) {
    for (let c = 0; c < testMatrix[r].length; c++) {
      if (!testMatrix[r][c]) continue;
      const nx = piece.x + c + offsetX;
      const ny = piece.y + r + offsetY;
      if (nx < 0 || nx >= COLS || ny >= ROWS) return true;
      if (ny >= 0 && board[ny][nx]) return true;
    }
  }
  return false;
}

function rotateMatrixCW(matrix) {
  const N = matrix.length;
  return matrix.map((row, r) => row.map((_, c) => matrix[N - 1 - c][r]));
}

function spawnNextPiece(game) {
  const type = game.nextType || pullPieceType(game);
  game.nextType = pullPieceType(game);
  game.current = makePiece(type);
}

export function resetGame(game) {
  game.board = createBoard();
  game.bag = [];
  game.score = 0;
  game.lines = 0;
  game.level = game.startLevel;
  game.holdType = null;
  game.nextType = null;
  game.canHold = true;
  game.dropCounter = 0;
  game.current = null;
  game.events = [];
  game.status = 'playing';
  spawnNextPiece(game);
}

export function movePiece(game, dx) {
  if (game.status !== 'playing' || !game.current) return false;
  if (collides(game.board, game.current, dx, 0)) return false;
  game.current.x += dx;
  emit(game, { type: 'move' });
  return true;
}

export function softDrop(game) {
  if (game.status !== 'playing' || !game.current) return;
  if (!collides(game.board, game.current, 0, 1)) {
    game.current.y++;
    game.score += 1;
    game.dropCounter = 0;
  } else {
    lockPiece(game);
  }
}

export function hardDrop(game) {
  if (game.status !== 'playing' || !game.current) return;
  let distance = 0;
  while (!collides(game.board, game.current, 0, 1)) {
    game.current.y++;
    distance++;
  }
  game.score += distance * 2;
  emit(game, { type: 'drop' });
  lockPiece(game);
}

export function tryRotate(game) {
  if (game.status !== 'playing' || !game.current) return;
  const rotated = rotateMatrixCW(game.current.matrix);
  for (const k of WALL_KICKS) {
    if (!collides(game.board, game.current, k, 0, rotated)) {
      game.current.matrix = rotated;
      game.current.x += k;
      emit(game, { type: 'rotate' });
      return;
    }
  }
}

export function holdPiece(game) {
  if (game.status !== 'playing' || !game.current || !game.canHold) return;
  emit(game, { type: 'hold' });
  const currentType = game.current.type;
  if (game.holdType) {
    const swap = game.holdType;
    game.holdType = currentType;
    game.current = makePiece(swap);
  } else {
    game.holdType = currentType;
    spawnNextPiece(game);
  }
  game.canHold = false;
}

function clearLines(game) {
  const rows = [];
  for (let r = ROWS - 1; r >= 0; r--) {
    if (game.board[r].every((cell) => cell !== null)) {
      rows.push(r);
      game.board.splice(r, 1);
      game.board.unshift(Array(COLS).fill(null));
      r++;
    }
  }
  const cleared = rows.length;
  if (cleared > 0) {
    const points = LINE_POINTS[cleared] || 800;
    game.score += points * game.level;
    game.lines += cleared;
    game.level = Math.max(game.startLevel, Math.floor(game.lines / 10) + game.startLevel);
    emit(game, { type: 'clear', count: cleared, rows });
  }
  return cleared;
}

function endGame(game) {
  game.status = 'gameover';
  emit(game, { type: 'gameover' });
}

function lockPiece(game) {
  const piece = game.current;
  for (let r = 0; r < piece.matrix.length; r++) {
    for (let c = 0; c < piece.matrix[r].length; c++) {
      if (!piece.matrix[r][c]) continue;
      const by = piece.y + r;
      const bx = piece.x + c;
      if (by < 0) {
        endGame(game);
        return;
      }
      game.board[by][bx] = piece.color;
    }
  }
  clearLines(game);
  game.canHold = true;
  spawnNextPiece(game);
  if (collides(game.board, game.current, 0, 0)) {
    endGame(game);
  }
}

function getDropInterval(game) {
  return Math.max(90, 850 - (game.level - 1) * 75);
}

export function stepGravity(game, time) {
  const delta = time - game.lastTime;
  game.lastTime = time;
  game.dropCounter += delta;

  if (game.dropCounter >= getDropInterval(game)) {
    if (!collides(game.board, game.current, 0, 1)) {
      game.current.y++;
    } else {
      lockPiece(game);
    }
    game.dropCounter = 0;
  }
}

// ================== BOOT ==================
const game = createGameState(1);

initUI({
  game,
  COLS,
  ROWS,
  COLORS,
  SHAPES,
  resetGame,
  movePiece,
  softDrop,
  hardDrop,
  tryRotate,
  holdPiece,
  stepGravity
});