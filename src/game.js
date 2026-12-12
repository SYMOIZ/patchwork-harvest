import { createRun, step, CROPS } from './logic.js';

export function createGame(ctx) {
  const { THREE, scene, camera, box, mesh, keys } = ctx;
  const soils = ['#8c6239', '#7a5230', '#94663d', '#845a35'];
  box(40, 0.2, 40, '#8cbf5a', scene, 0, -0.35, 0);
  const soil = box(11, 0.2, 11, soils[0], scene, 0, -0.1, 0);
  for (let i = -6; i <= 6; i += 1.5) {
    for (const [x, z] of [[i, -6], [-6, i], [6, i]]) box(0.15, 0.8, 0.15, '#c99a62', scene, x, 0.3, z);
  }
  box(3, 2.2, 2, '#b8432f', scene, -5, 0.9, -8.5);
  const roof = mesh(new THREE.ConeGeometry(2.4, 1.4, 4), '#5d3a2a', scene, -5, 2.7, -8.5);
  roof.rotation.y = Math.PI / 4;

  const tractor = new THREE.Group();
  box(0.8, 0.45, 1.2, '#d93f2b', tractor, 0, 0.55, 0);
  box(0.6, 0.55, 0.55, '#f2c14e', tractor, 0, 1.0, 0.25);
  for (const x of [-0.5, 0.5]) for (const [z, r] of [[-0.4, 0.22], [0.35, 0.33]]) {
    const wheel = mesh(new THREE.CylinderGeometry(r, r, 0.18, 12), '#2d2a28', tractor, x, r, z);
    wheel.rotation.z = Math.PI / 2;
  }
  scene.add(tractor);

  const looks = {
    corn: () => { const g = new THREE.Group(); box(0.14, 0.9, 0.14, '#4f9a3a', g, 0, 0.45, 0); mesh(new THREE.ConeGeometry(0.17, 0.5, 8), '#ffd23d', g, 0.14, 0.7, 0); return g; },
    potato: () => { const g = new THREE.Group(); mesh(new THREE.DodecahedronGeometry(0.28), '#4c8b3f', g, 0, 0.35, 0); mesh(new THREE.DodecahedronGeometry(0.17), '#c9a15f', g, 0.28, 0.1, 0.1); return g; },
    tomato: () => { const g = new THREE.Group(); mesh(new THREE.ConeGeometry(0.32, 0.7, 7), '#3f8f3a', g, 0, 0.35, 0); for (const x of [-0.2, 0.2]) mesh(new THREE.SphereGeometry(0.14, 10, 8), '#e5412d', g, x, 0.3, 0.2); return g; },
    strawberry: () => { const g = new THREE.Group(); mesh(new THREE.SphereGeometry(0.3, 8, 6), '#4a9d45', g, 0, 0.15, 0).scale.y = 0.5; for (const x of [-0.18, 0.18]) mesh(new THREE.ConeGeometry(0.11, 0.24, 8), '#e2274c', g, x, 0.25, 0.22).rotation.x = Math.PI; return g; },
  };
  let run = createRun();
  let views = [];
  let drag = null;

  function plantField() {
    for (const v of views) scene.remove(v);
    views = run.plants.map((p) => {
      const view = looks[CROPS[run.field]]();
      view.position.set(p.x, 0, p.z);
      scene.add(view);
      return view;
    });
    soil.material.color.set(soils[run.field]);
  }
  const sync = () => {
    tractor.position.set(run.x, 0, run.z);
    run.plants.forEach((p, i) => { views[i].visible = !p.picked; });
    ctx.score(run.score);
    ctx.status(`Field ${run.field + 1}/4 · ${CROPS[run.field]} · ${Math.ceil(run.time)}s`);
  };
  plantField();
  tractor.position.set(0, 0, 4.6);

  const ground = new THREE.Plane(new THREE.Vector3(0, 1, 0), 0);
  const ray = new THREE.Raycaster();
  const hit = new THREE.Vector3();

  return {
    reset() { run = createRun(); drag = null; plantField(); sync(); },
    resize(aspect) {
      const d = Math.max(1, 1.15 / aspect);
      camera.position.set(0, 12 * d, 11 * d);
      camera.lookAt(0, 0, 0);
    },
    pointer(type, x, y) {
      if (type === 'down' || (type === 'move' && drag)) {
        ray.setFromCamera({ x: (x / innerWidth) * 2 - 1, y: 1 - (y / innerHeight) * 2 }, camera);
        drag = ray.ray.intersectPlane(ground, hit) ? { x: hit.x, z: hit.z } : null;
      } else if (type !== 'move') drag = null;
    },
    update(dt) {
      let dx = (keys.has('ArrowRight') || keys.has('KeyD')) - (keys.has('ArrowLeft') || keys.has('KeyA'));
      let dz = (keys.has('ArrowDown') || keys.has('KeyS')) - (keys.has('ArrowUp') || keys.has('KeyW'));
      if (!dx && !dz && drag && Math.hypot(drag.x - run.x, drag.z - run.z) > 0.2) { dx = drag.x - run.x; dz = drag.z - run.z; }
      if (dx || dz) tractor.rotation.y = Math.atan2(-dx, -dz);
      for (const event of step(run, dt, dx, dz)) {
        if (event === 'pick') ctx.tone(520 + run.chain * 60);
        if (event === 'field') { ctx.tone(880, 0.4); plantField(); }
        if (event === 'done') { sync(); ctx.over('Harvest complete', 'All four fields are in.'); }
      }
      sync();
    },
    info() {
      const next = run.plants.filter((p) => !p.picked).sort((a, b) => Math.hypot(a.x - run.x, a.z - run.z) - Math.hypot(b.x - run.x, b.z - run.z))[0];
      return { field: run.field, target: next ? [next.x - run.x, next.z - run.z] : null };
    },
  };
}
