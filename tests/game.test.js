import test from 'node:test';
import assert from 'node:assert/strict';
import { createRun, step, FIELD_SECONDS } from '../src/logic.js';

test('driving over a crop harvests it once', () => {
  const run = createRun();
  Object.assign(run, { x: run.plants[0].x, z: run.plants[0].z });
  assert.deepEqual(step(run, 0.01, 0, 0), ['pick']);
  assert.deepEqual(step(run, 0.01, 0, 0), []);
  assert.equal(run.score, 10);
});

test('the clock moves through four fields and ends the run', () => {
  const run = createRun();
  for (let i = 0; i < 4; i++) step(run, FIELD_SECONDS + 1, 0, 0);
  assert.equal(run.done, true);
  assert.equal(run.field, 3);
});

test('clearing a field pays a time bonus and advances', () => {
  const run = createRun();
  run.plants.slice(1).forEach((p) => { p.picked = true; });
  Object.assign(run, { x: run.plants[0].x, z: run.plants[0].z });
  assert.ok(step(run, 0.5, 0, 0).includes('field'));
  assert.ok(run.score > 90);
});

test('the tractor stays inside the fence', () => {
  const run = createRun();
  step(run, 10, 1, 0);
  assert.equal(run.x, 5);
});
