export const SIZE = 15;
export const DIRECTIONS = { up: [0, -1], down: [0, 1], left: [-1, 0], right: [1, 0] };

export function createSnake(random = Math.random) {
  const game = { body: [[7, 7], [6, 7], [5, 7]], direction: "right", queue: [], food: null, over: false, random };
  placeFood(game);
  return game;
}

function placeFood(game) {
  const free = [];
  for (let x = 0; x < SIZE; x++) {
    for (let y = 0; y < SIZE; y++) if (!game.body.some(([a, b]) => a === x && b === y)) free.push([x, y]);
  }
  game.food = free.length ? free[Math.floor(game.random() * free.length)] : null;
}

/** Queues up to two turns, so quick corners are not lost. Reversing is ignored. */
export function turn(game, direction) {
  const [x] = DIRECTIONS[direction];
  const [previousX] = DIRECTIONS[game.queue.at(-1) ?? game.direction];
  // Only a change between horizontal and vertical is a turn.
  if (game.queue.length < 2 && (x === 0) !== (previousX === 0)) game.queue.push(direction);
}

/** Moves one cell. Returns true when the snake ate. */
export function step(game) {
  if (game.over) return false;
  game.direction = game.queue.shift() ?? game.direction;
  const [dx, dy] = DIRECTIONS[game.direction];
  const head = [game.body[0][0] + dx, game.body[0][1] + dy];
  const ate = game.food?.[0] === head[0] && game.food[1] === head[1];
  // The tail moves away in this same step, so its cell is free unless the snake grows.
  const solid = ate ? game.body : game.body.slice(0, -1);
  if (head.some((v) => v < 0 || v >= SIZE) || solid.some(([x, y]) => x === head[0] && y === head[1])) {
    game.over = true;
    return false;
  }
  game.body.unshift(head);
  if (ate) placeFood(game);
  else game.body.pop();
  if (!game.food) game.over = true;
  return ate;
}
