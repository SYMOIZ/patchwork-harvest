import { LEVELS, createField, step, starsFor } from '../logic/harvest.js';

export default {
  id: 'harvest', name: 'Patchwork Harvest', icon: '🚜', levels: LEVELS,
  about: 'Drive the tractor and bring in every crop',
  describe: (l) => `${l.goal} ${l.crop}${l.rocks ? ' · rocks' : ''}`,
  mount(s) {
    const { THREE, paint, mesh } = s;
    const scene = s.scene();
    const camera = s.camera(48);
    const box = (...a) => s.box(...a);
    box(40, 0.2, 40, paint.weedA, scene, 0, -0.35, 0);
    box(11, 0.2, 11, paint.sand, scene, 0, -0.1, 0);
    for (let i = -6; i <= 6; i += 1.5) for (const [x, z] of [[i, -6], [-6, i], [6, i]]) box(0.15, 0.8, 0.15, paint.white, scene, x, 0.3, z);
    box(3, 2.2, 2, paint.jelly, scene, -5, 0.9, -8.5);
    mesh(new THREE.ConeGeometry(2.4, 1.4, 4), paint.dark, scene, -5, 2.7, -8.5).rotation.y = Math.PI / 4;
    const tractor = new THREE.Group();
    box(0.8, 0.45, 1.2, paint.fish, tractor, 0, 0.55, 0);
    box(0.6, 0.55, 0.55, paint.fin, tractor, 0, 1, 0.25);
    for (const x of [-0.5, 0.5]) for (const [z, r] of [[-0.4, 0.22], [0.35, 0.33]]) mesh(new THREE.CylinderGeometry(r, r, 0.18, 12), paint.dark, tractor, x, r, z).rotation.z = Math.PI / 2;
    scene.add(tractor);

    const group = () => new THREE.Group();
    const looks = {
      corn: () => { const g = group(); box(0.14, 0.9, 0.14, '#4f9a3a', g, 0, 0.45, 0); mesh(new THREE.ConeGeometry(0.17, 0.5, 8), '#ffd23d', g, 0.14, 0.7, 0); return g; },
      potato: () => { const g = group(); mesh(new THREE.DodecahedronGeometry(0.28), '#4c8b3f', g, 0, 0.35, 0); mesh(new THREE.DodecahedronGeometry(0.17), '#c9a15f', g, 0.28, 0.1, 0.1); return g; },
      tomato: () => { const g = group(); mesh(new THREE.ConeGeometry(0.32, 0.7, 7), '#3f8f3a', g, 0, 0.35, 0); for (const x of [-0.2, 0.2]) mesh(new THREE.SphereGeometry(0.14, 10, 8), '#e5412d', g, x, 0.3, 0.2); return g; },
      strawberry: () => { const g = group(); mesh(new THREE.SphereGeometry(0.3, 8, 6), '#4a9d45', g, 0, 0.15, 0).scale.y = 0.5; for (const x of [-0.18, 0.18]) mesh(new THREE.ConeGeometry(0.11, 0.24, 8), '#e2274c', g, x, 0.25, 0.22).rotation.x = Math.PI; return g; },
    };
    let field;
    let props = [];
    let plants = [];
    let drag = null;
    const ground = new THREE.Plane(new THREE.Vector3(0, 1, 0), 0);
    const ray = new THREE.Raycaster();
    const hit = new THREE.Vector3();

    function plant() {
      for (const p of props) scene.remove(p);
      plants = field.plants.map((p) => {
        const view = looks[field.level.crop]();
        view.position.set(p.x, 0, p.z);
        scene.add(view);
        return view;
      });
      props = [...plants, ...field.rocks.map((r) => mesh(new THREE.DodecahedronGeometry(0.45), paint.stone, scene, r.x, 0.25, r.z))];
    }
    const start = (level) => { field = createField(level); drag = null; plant(); tractor.rotation.y = 0; };

    return {
      scene,
      camera,
      resize(aspect) {
        const d = Math.max(1, 0.92 / aspect);
        camera.position.set(0, 12 * d, 11 * d);
        camera.lookAt(0, 0, 0);
      },
      preview() { start(LEVELS[0]); },
      start,
      advance(level) {
        const { x, z } = field;
        field = createField(level);
        Object.assign(field, { x, z });
        for (const rock of field.rocks) rock.cooldown = 1.5;
        plant();
      },
      update(dt, keys) {
        let dx = (keys.has('ArrowRight') || keys.has('KeyD')) - (keys.has('ArrowLeft') || keys.has('KeyA'));
        let dz = (keys.has('ArrowDown') || keys.has('KeyS')) - (keys.has('ArrowUp') || keys.has('KeyW'));
        if (!dx && !dz && drag && Math.hypot(drag.x - field.x, drag.z - field.z) > 0.2) { dx = drag.x - field.x; dz = drag.z - field.z; }
        if (dx || dz) tractor.rotation.y = Math.atan2(-dx, -dz);
        return step(field, dt, dx, dz);
      },
      pointer(type, x, y) {
        if (type === 'down' || (type === 'move' && drag)) {
          ray.setFromCamera({ x: (x / innerWidth) * 2 - 1, y: 1 - (y / innerHeight) * 2 }, camera);
          drag = ray.ray.intersectPlane(ground, hit) ? { x: hit.x, z: hit.z } : null;
        } else if (type !== 'move') drag = null;
      },
      draw() {
        tractor.position.set(field.x, 0, field.z);
        field.plants.forEach((p, i) => { plants[i].visible = !p.picked; });
      },
      hud: () => ({ goal: `🌱 ${field.picked}/${field.plants.length}`, extra: `⏱ ${Math.ceil(field.time)}`, progress: field.picked / field.plants.length, hint: field.level.number === 1 && field.picked === 0 ? 'Hold where you want to drive' : '' }),
      stars: () => starsFor(field),
      score: () => field.score,
      info: () => {
        const next = field.plants.filter((p) => !p.picked).sort((a, b) => Math.hypot(a.x - field.x, a.z - field.z) - Math.hypot(b.x - field.x, b.z - field.z))[0];
        return { target: next ? [next.x - field.x, next.z - field.z] : null };
      },
    };
  },
};
