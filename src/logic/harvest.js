export const HALF = 5;
export const CROPS = ['corn', 'potato', 'tomato', 'strawberry'];

export const LEVELS = Array.from({ length: 20 }, (_, i) => ({
  number: i + 1,
  goal: Math.min(8 + i, 20),
  seconds: Math.max(20 - i * 0.3, 14),
  speed: 6 + i * 0.16,
  rocks: i < 3 ? 0 : Math.min(Math.ceil((i - 2) / 3), 5),
  crop: CROPS[i % CROPS.length],
}));

export function createField(level, random = Math.random) {
  const cells = [];
  for (let col = 0; col < 6; col++) for (let row = 0; row < 5; row++) cells.push({ x: -4 + col * 1.6, z: -3.4 + row * 1.7 });
  for (let i = cells.length - 1; i > 0; i--) {
    const j = Math.floor(random() * (i + 1));
    [cells[i], cells[j]] = [cells[j], cells[i]];
  }
  const plants = cells.slice(0, level.goal).map((c) => ({ ...c, picked: false }));
  const rocks = cells.slice(level.goal, level.goal + level.rocks).map((c) => ({ ...c, cooldown: 0 }));
  return { level, time: level.seconds, x: 0, z: 4.6, picked: 0, score: 0, plants, rocks, result: null };
}

export function step(field, dt, dx, dz) {
  const events = [];
  if (field.result) return events;
  const length = Math.hypot(dx, dz) || 1;
  field.x = Math.max(-HALF, Math.min(HALF, field.x + (dx / length) * field.level.speed * dt));
  field.z = Math.max(-HALF, Math.min(HALF, field.z + (dz / length) * field.level.speed * dt));
  field.time -= dt;
  for (const rock of field.rocks) {
    rock.cooldown = Math.max(0, rock.cooldown - dt);
    if (!rock.cooldown && Math.hypot(rock.x - field.x, rock.z - field.z) < 0.6) {
      rock.cooldown = 1.5;
      field.time -= 2;
      events.push('bad');
    }
  }
  for (const plant of field.plants) {
    if (plant.picked || Math.hypot(plant.x - field.x, plant.z - field.z) > 0.7) continue;
    plant.picked = true;
    field.picked += 1;
    field.score += 10;
    events.push('good');
  }
  if (field.picked === field.plants.length) {
    field.result = 'won';
    events.push('won');
  } else if (field.time <= 0) {
    field.time = 0;
    field.result = 'lost';
    events.push('lost');
  }
  return events;
}

export function starsFor(field) {
  if (field.result !== 'won') return 0;
  const left = field.time / field.level.seconds;
  return left > 0.35 ? 3 : left > 0.15 ? 2 : 1;
}
