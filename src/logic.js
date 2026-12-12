export const FIELD_SECONDS = 20;
export const CROPS = ['corn', 'potato', 'tomato', 'strawberry'];
export const HALF = 5;
export const SPEED = 6;

export function fieldPlants() {
  const plants = [];
  for (let col = 0; col < 5; col++) for (let row = 0; row < 4; row++) {
    plants.push({ x: -3.6 + col * 1.8, z: -3 + row * 2, picked: false });
  }
  return plants;
}

export function createRun() {
  return { field: 0, time: FIELD_SECONDS, x: 0, z: 4.6, score: 0, chain: 0, sinceLast: 9, plants: fieldPlants(), done: false };
}

/** Advance by dt while driving in direction (dx, dz). Returns event names. */
export function step(run, dt, dx, dz) {
  const events = [];
  if (run.done) return events;
  const length = Math.hypot(dx, dz) || 1;
  run.x = Math.max(-HALF, Math.min(HALF, run.x + (dx / length) * SPEED * dt));
  run.z = Math.max(-HALF, Math.min(HALF, run.z + (dz / length) * SPEED * dt));
  run.sinceLast += dt;
  run.time -= dt;
  for (const plant of run.plants) {
    if (plant.picked || Math.hypot(plant.x - run.x, plant.z - run.z) > 0.7) continue;
    plant.picked = true;
    run.chain = run.sinceLast < 1.2 ? run.chain + 1 : 1;
    run.sinceLast = 0;
    run.score += 10 + Math.min(run.chain - 1, 5) * 2;
    events.push('pick');
  }
  const cleared = run.plants.every((p) => p.picked);
  if (cleared || run.time <= 0) {
    if (cleared) run.score += Math.ceil(run.time) * 5;
    if (run.field === CROPS.length - 1) {
      run.done = true;
      run.time = 0;
      events.push('done');
    } else {
      Object.assign(run, { field: run.field + 1, time: FIELD_SECONDS, x: 0, z: 4.6, chain: 0, plants: fieldPlants() });
      events.push('field');
    }
  }
  return events;
}
