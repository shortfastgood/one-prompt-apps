// Tetromino geometry, colors, and randomizer.

export const SHAPES = {
  I: { color: '#31c5f4', rotations: [
    [[0, 1], [1, 1], [2, 1], [3, 1]],
    [[2, 0], [2, 1], [2, 2], [2, 3]],
    [[0, 2], [1, 2], [2, 2], [3, 2]],
    [[1, 0], [1, 1], [1, 2], [1, 3]],
  ] },
  J: { color: '#5a6bf3', rotations: [
    [[0, 1], [0, 2], [1, 2], [2, 2]],
    [[1, 1], [2, 1], [1, 2], [1, 3]],
    [[0, 1], [1, 1], [2, 1], [2, 2]],
    [[1, 1], [1, 2], [1, 3], [0, 3]],
  ] },
  L: { color: '#f3a23a', rotations: [
    [[2, 1], [0, 2], [1, 2], [2, 2]],
    [[1, 1], [1, 2], [1, 3], [2, 1]],
    [[0, 1], [1, 1], [2, 1], [0, 2]],
    [[0, 2], [1, 2], [1, 3], [1, 1]],
  ] },
  O: { color: '#f4d03f', rotations: [
    [[1, 1], [2, 1], [1, 2], [2, 2]],
    [[1, 1], [2, 1], [1, 2], [2, 2]],
    [[1, 1], [2, 1], [1, 2], [2, 2]],
    [[1, 1], [2, 1], [1, 2], [2, 2]],
  ] },
  S: { color: '#5ad45f', rotations: [
    [[1, 1], [2, 1], [0, 2], [1, 2]],
    [[1, 1], [1, 2], [2, 2], [2, 3]],
    [[1, 1], [2, 1], [3, 2], [2, 2]],
    [[0, 1], [0, 2], [1, 2], [1, 3]],
  ] },
  T: { color: '#b05ae0', rotations: [
    [[1, 1], [0, 2], [1, 2], [2, 2]],
    [[1, 1], [1, 2], [2, 2], [1, 3]],
    [[0, 1], [1, 1], [2, 1], [1, 2]],
    [[1, 1], [0, 2], [1, 2], [1, 3]],
  ] },
  Z: { color: '#f4503f', rotations: [
    [[0, 1], [1, 1], [1, 2], [2, 2]],
    [[2, 1], [1, 2], [2, 2], [1, 3]],
    [[0, 2], [1, 2], [1, 1], [2, 1]],
    [[1, 1], [0, 2], [1, 2], [2, 3]],
  ] },
};

export const TYPES = Object.keys(SHAPES);

// SRS wall/floor kick tables: key is [from][to], value is a list of
// [x, y] offsets in cells (y grows downward).
const KICKS_JLSTZ = {
  '0>1': [[0, 0], [-1, 0], [-1, -1], [0, 2], [-1, 2]],
  '1>0': [[0, 0], [1, 0], [1, 1], [0, -2], [1, -2]],
  '1>2': [[0, 0], [1, 0], [1, 1], [0, -2], [1, -2]],
  '2>1': [[0, 0], [-1, 0], [-1, -1], [0, 2], [-1, 2]],
  '2>3': [[0, 0], [-1, 0], [-1, -1], [0, 2], [-1, 2]],
  '3>2': [[0, 0], [1, 0], [1, 1], [0, -2], [1, -2]],
  '3>0': [[0, 0], [1, 0], [1, 1], [0, -2], [1, -2]],
  '0>3': [[0, 0], [-1, 0], [-1, -1], [0, 2], [-1, 2]],
};

const KICKS_I = {
  '0>1': [[0, 0], [-2, 0], [1, 0], [-2, -1], [1, 2]],
  '1>0': [[0, 0], [2, 0], [-1, 0], [2, 1], [-1, -2]],
  '1>2': [[0, 0], [-2, 0], [1, 0], [-2, -1], [1, 2]],
  '2>1': [[0, 0], [2, 0], [-1, 0], [2, 1], [-1, -2]],
  '2>3': [[0, 0], [-2, 0], [1, 0], [-2, -1], [1, 2]],
  '3>2': [[0, 0], [2, 0], [-1, 0], [2, 1], [-1, -2]],
  '3>0': [[0, 0], [2, 0], [-1, 0], [2, 1], [-1, -2]],
  '0>3': [[0, 0], [-2, 0], [1, 0], [-2, -1], [1, 2]],
};

export function kicksFor(type, fromRotation, toRotation) {
  if (type === 'O') return [[0, 0]];
  const table = type === 'I' ? KICKS_I : KICKS_JLSTZ;
  return table[`${fromRotation}>${toRotation}`];
}

export function cellsOf(type, rotation) {
  return SHAPES[type].rotations[((rotation % 4) + 4) % 4];
}

// Seeded randomizer (mulberry32) returning pieces in seven-piece bags.
export function bagRandomizer(seed) {
  let state = seed >>> 0;
  let bag = [];
  return function next() {
    if (bag.length === 0) {
      bag = TYPES.slice();
      for (let i = bag.length - 1; i > 0; i--) {
        state = (state + 0x6d2b79f5) >>> 0;
        let t = state;
        t = Math.imul(t ^ (t >>> 15), t | 1);
        t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
        const j = (t >>> 14) >>> 0;
        const k = j % (i + 1);
        [bag[i], bag[k]] = [bag[k], bag[i]];
      }
    }
    return bag.pop();
  };
}