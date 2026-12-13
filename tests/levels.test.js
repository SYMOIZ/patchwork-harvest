// Every one of the 20 levels of every game must be winnable and harder than the first.
import test from 'node:test';
import assert from 'node:assert/strict';
import * as harvest from '../src/logic/harvest.js';

const seeded = (seed) => () => (seed = (seed * 16807) % 2147483647) / 2147483647;
const each = (levels, play) => {
  assert.equal(levels.length, 20);
  for (const level of levels) assert.equal(play(level), 'won', `level ${level.number} could not be won`);
};

test('harvest: driving to the nearest crop wins every level', () => {
  each(harvest.LEVELS, (level) => {
    const field = harvest.createField(level, seeded(level.number + 7));
    while (!field.result) {
      const near = field.plants.filter((p) => !p.picked).sort((a, b) => Math.hypot(a.x - field.x, a.z - field.z) - Math.hypot(b.x - field.x, b.z - field.z))[0];
      harvest.step(field, 1 / 60, near.x - field.x, near.z - field.z);
    }
    return field.result;
  });
});
