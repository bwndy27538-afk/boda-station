import * as THREE from 'https://cdn.jsdelivr.net/npm/three@0.160.0/build/three.module.js';

const canvas = document.getElementById('scene');
const THEMES = {
  orbit: { a:0x38e8ff, b:0x7a5cff, c:0xff2d55, fog:0x05070d, part:0xa8eaff, amb:0.75, grid:0x1c3b55 },
  blood: { a:0xff2d55, b:0xff6b3d, c:0x38e8ff, fog:0x0a0306, part:0xff9aa8, amb:0.6, grid:0x3a1220 },
  abyss: { a:0x19d3c5, b:0x2f7dff, c:0x7affd1, fog:0x02090e, part:0x8bffe4, amb:0.7, grid:0x0f3a3d }
};

let renderer, scene, camera, station, core, ring, ring2, dome, planet, grid, particles, stars, clock;
let world = 'orbit';
const cur = { a:new THREE.Color(), b:new THREE.Color(), c:new THREE.Color(), part:new THREE.Color(), fog:new THREE.Color(), grid:new THREE.Color() };
const tgt = { a:new THREE.Color(), b:new THREE.Color(), c:new THREE.Color(), part:new THREE.Color(), fog:new THREE.Color(), grid:new THREE.Color() };
let pointer = { x:0, y:0 }, scrollY = 0, running = true, T = 0;

function applyTheme(t, instant){
  tgt.a.setHex(t.a); tgt.b.setHex(t.b); tgt.c.setHex(t.c);
  tgt.part.setHex(t.part); tgt.fog.setHex(t.fog); tgt.grid.setHex(t.grid);
  if (instant){
    cur.a.copy(tgt.a); cur.b.copy(tgt.b); cur.c.copy(tgt.c);
    cur.part.copy(tgt.part); cur.fog.copy(tgt.fog); cur.grid.copy(tgt.grid);
  }
}

function init(){
  renderer = new THREE.WebGLRenderer({ canvas, antialias:(window.devicePixelRatio||1) < 2, alpha:true, powerPreference:'high-performance' });
  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
  renderer.setSize(window.innerWidth, window.innerHeight, false);
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.6;

  scene = new THREE.Scene();
  scene.fog = new THREE.FogExp2(THEMES.orbit.fog, 0.011);

  camera = new THREE.PerspectiveCamera(50, window.innerWidth/window.innerHeight, 0.1, 300);
  camera.position.set(0, 1.9, 10.2);

  clock = new THREE.Clock();
  applyTheme(THEMES.orbit, true);

  scene.add(new THREE.AmbientLight(0xdfefff, 1.1));
  const key = new THREE.DirectionalLight(0xbfe9ff, 2.4); key.position.set(6, 8, 6); scene.add(key);
  const rim = new THREE.DirectionalLight(0xff2d55, 1.6); rim.position.set(-7, -2, -5); scene.add(rim);
  const fill = new THREE.DirectionalLight(0x7a5cff, 1.1); fill.position.set(0, -6, 3); scene.add(fill);
  core = new THREE.PointLight(THEMES.orbit.a, 9, 22, 2); core.position.set(0, -3.4, 0); scene.add(core);

  /* station as a horizon object */
  station = new THREE.Group();
  station.position.set(0, -3.5, 0);
  station.scale.setScalar(1.15);
  scene.add(station);

  const metal = new THREE.MeshStandardMaterial({ color:0x86a3c4, metalness:0.6, roughness:0.4, emissive:new THREE.Color(0x2a5f86), emissiveIntensity:1.9 });
  const metalB = new THREE.MeshStandardMaterial({ color:0x6b8cb8, metalness:0.85, roughness:0.22, emissive:new THREE.Color(0x2a5580), emissiveIntensity:1.6 });

  const hub = new THREE.Mesh(new THREE.SphereGeometry(1.2, 32, 24), metal);
  station.add(hub);

  const band = new THREE.Mesh(new THREE.TorusGeometry(1.24, 0.055, 8, 64), new THREE.MeshBasicMaterial({ color:0xd8f6ff }));
  band.rotation.x = Math.PI/2.2;
  station.add(band);
  station.userData.band = band;

  const cage = new THREE.Mesh(new THREE.IcosahedronGeometry(1.62, 1), new THREE.MeshBasicMaterial({ color:0x7fd8ff, wireframe:true, transparent:true, opacity:0.28 }));
  station.add(cage);
  station.userData.cage = cage;

  const coreMesh = new THREE.Mesh(
    new THREE.SphereGeometry(0.62, 26, 26),
    new THREE.MeshBasicMaterial({ color:THEMES.orbit.a })
  );
  station.add(coreMesh);
  station.userData.coreMesh = coreMesh;

  const halo = new THREE.Mesh(
    new THREE.SphereGeometry(1.0, 22, 22),
    new THREE.MeshBasicMaterial({ color:THEMES.orbit.a, transparent:true, opacity:0.16, blending:THREE.AdditiveBlending, depthWrite:false })
  );
  station.add(halo);
  station.userData.halo = halo;

  ring = new THREE.Mesh(
    new THREE.TorusGeometry(3.1, 0.14, 12, 110),
    new THREE.MeshStandardMaterial({ color:0xbfd6ee, metalness:0.8, roughness:0.22, emissive:new THREE.Color(THEMES.orbit.a), emissiveIntensity:2.8 })
  );
  ring.rotation.x = 0.38; ring.rotation.z = 0.15;
  station.add(ring);

  ring2 = new THREE.Mesh(
    new THREE.TorusGeometry(2.25, 0.055, 8, 90),
    new THREE.MeshStandardMaterial({ color:0xc6d4f2, metalness:0.8, roughness:0.2, emissive:new THREE.Color(THEMES.orbit.b), emissiveIntensity:3.0 })
  );
  ring2.rotation.x = -0.55; ring2.rotation.z = 0.4;
  station.add(ring2);

  // ring nodes
  const nodeMat = new THREE.MeshBasicMaterial({ color:THEMES.orbit.b });
  for (let i=0;i<8;i++){
    const n = new THREE.Mesh(new THREE.SphereGeometry(0.085, 8, 8), nodeMat);
    const a = i/8*Math.PI*2;
    n.position.set(Math.cos(a)*3.1, Math.sin(a)*3.1*Math.cos(Math.PI/2.25)*0.0 + Math.sin(a)*0.0, Math.sin(a)*3.1);
    n.position.y = 0;
    const g = new THREE.Group();
    g.rotation.x = Math.PI/2.25;
    const nn = new THREE.Mesh(new THREE.SphereGeometry(0.085, 8, 8), nodeMat);
    nn.position.set(Math.cos(a)*3.1, Math.sin(a)*3.1, 0);
    g.add(nn);
    station.add(g);
  }
  station.userData.nodes = nodeMat;

  // spokes
  for (let i=0;i<4;i++){
    const s = new THREE.Mesh(new THREE.BoxGeometry(0.07, 0.07, 1.7), metal);
    const a = i * Math.PI/2;
    s.position.set(Math.cos(a)*1.35, 0, Math.sin(a)*1.35);
    s.rotation.y = -a;
    station.add(s);
  }

  // solar panels
  [-1,1].forEach(dir=>{
    const p = new THREE.Mesh(new THREE.BoxGeometry(1.9, 0.035, 1.0), new THREE.MeshStandardMaterial({ color:0x2f6f9e, metalness:0.6, roughness:0.32, emissive:new THREE.Color(0x3a9ad0), emissiveIntensity:1.9 }));
    p.position.set(dir*2.9, 0.62, 0);
    p.rotation.z = dir*0.14;
    station.add(p);
    const arm = new THREE.Mesh(new THREE.BoxGeometry(1.1, 0.04, 0.04), metalB);
    arm.position.set(dir*2.0, 0.3, 0);
    arm.rotation.z = dir*0.28;
    station.add(arm);
  });

  // antenna
  const ant = new THREE.Mesh(new THREE.CylinderGeometry(0.018, 0.018, 1.4, 6), metalB);
  ant.position.set(0, 1.8, 0); station.add(ant);
  const antTip = new THREE.Mesh(new THREE.SphereGeometry(0.085, 10, 10), new THREE.MeshBasicMaterial({ color:0xff2d55 }));
  antTip.position.set(0, 2.5, 0); station.add(antTip);
  station.userData.antTip = antTip;

  // glass dome (abyss)
  dome = new THREE.Mesh(
    new THREE.SphereGeometry(4.2, 36, 24, 0, Math.PI*2, 0, Math.PI/1.65),
    new THREE.MeshPhysicalMaterial({ color:0x8ff5ff, transparent:true, opacity:0.07, roughness:0.06, metalness:0, side:THREE.DoubleSide })
  );
  dome.position.y = -0.6;
  dome.visible = false;
  station.add(dome);

  // distant planet / seafloor
  planet = new THREE.Mesh(
    new THREE.SphereGeometry(16, 32, 24),
    new THREE.MeshStandardMaterial({ color:0x14314a, metalness:0.15, roughness:0.95, emissive:new THREE.Color(0x123a52), emissiveIntensity:1.1 })
  );
  planet.position.set(-6, -17, -6);
  scene.add(planet);

  // deck grid
  grid = new THREE.GridHelper(60, 30, THEMES.orbit.grid, THEMES.orbit.grid);
  grid.position.y = -6.2;
  grid.material.transparent = true;
  grid.material.opacity = 0.35;
  scene.add(grid);

  // particles
  const COUNT = window.innerWidth < 700 ? 850 : 1600;
  const geo = new THREE.BufferGeometry();
  const pos = new Float32Array(COUNT*3);
  const seed = new Float32Array(COUNT);
  for (let i=0;i<COUNT;i++){
    const r = 5 + Math.random()*18;
    const th = Math.random()*Math.PI*2;
    const ph = Math.acos(2*Math.random()-1);
    pos[i*3] = r*Math.sin(ph)*Math.cos(th);
    pos[i*3+1] = r*Math.cos(ph)*0.7;
    pos[i*3+2] = r*Math.sin(ph)*Math.sin(th);
    seed[i] = Math.random();
  }
  geo.setAttribute('position', new THREE.BufferAttribute(pos,3));
  geo.setAttribute('seed', new THREE.BufferAttribute(seed,1));
  particles = new THREE.Points(geo, new THREE.PointsMaterial({ color:THEMES.orbit.part, size:0.085, transparent:true, opacity:0.9, depthWrite:false, blending:THREE.AdditiveBlending }));
  scene.add(particles);

  // stars
  const sgeo = new THREE.BufferGeometry();
  const spos = new Float32Array(800*3);
  for (let i=0;i<800;i++){
    spos[i*3] = (Math.random()-0.5)*110;
    spos[i*3+1] = (Math.random()-0.2)*80;
    spos[i*3+2] = -25 - Math.random()*70;
  }
  sgeo.setAttribute('position', new THREE.BufferAttribute(spos,3));
  stars = new THREE.Points(sgeo, new THREE.PointsMaterial({ color:0xffffff, size:0.16, transparent:true, opacity:0.7, depthWrite:false }));
  scene.add(stars);

  window.addEventListener('resize', onResize, { passive:true });
  window.addEventListener('pointermove', e=>{ pointer.x = (e.clientX/window.innerWidth-0.5)*2; pointer.y = (e.clientY/window.innerHeight-0.5)*2; }, { passive:true });
  window.addEventListener('scroll', ()=>{ scrollY = window.scrollY; }, { passive:true });
  document.addEventListener('visibilitychange', ()=>{ running = !document.hidden; if (running) loop(); });
  loop();
}

function onResize(){
  if (!renderer) return;
  camera.aspect = window.innerWidth/window.innerHeight;
  camera.updateProjectionMatrix();
  renderer.setSize(window.innerWidth, window.innerHeight, false);
}

function setWorld(name){
  const t = THEMES[name];
  if (!t) return;
  world = name;
  applyTheme(t, false);
  if (dome) dome.visible = name === 'abyss';
  if (core) core.intensity = name === 'blood' ? 7 : 9;
}
window.__setWorld = setWorld;

function loop(){
  if (!running) return;
  requestAnimationFrame(loop);
  const dt = Math.min(clock.getDelta(), 0.05);
  T += dt;

  cur.a.lerp(tgt.a, 0.06); cur.b.lerp(tgt.b, 0.06); cur.c.lerp(tgt.c, 0.06);
  cur.part.lerp(tgt.part, 0.06); cur.fog.lerp(tgt.fog, 0.05); cur.grid.lerp(tgt.grid, 0.06);
  scene.fog.color.copy(cur.fog);
  document.body.style.backgroundColor = '#' + cur.fog.getHexString();
  if (particles) particles.material.color.copy(cur.part);
  if (core) core.color.copy(cur.a);
  if (ring) ring.material.emissive.copy(cur.a);
  if (ring2) ring2.material.emissive.copy(cur.b);
  if (grid) grid.material.color.copy(cur.grid);
  if (station){
    station.userData.coreMesh.material.color.copy(cur.a);
    station.userData.halo.material.color.copy(cur.a);
    station.userData.nodes.color.copy(cur.b);
    station.userData.antTip.material.color.copy(cur.c);
    if (station.userData.cage) station.userData.cage.material.color.copy(cur.a);
    if (station.userData.band) station.userData.band.material.color.copy(cur.part);
  }

  if (station){
    station.rotation.y += dt * 0.14;
    station.rotation.z = Math.sin(T*0.25)*0.03;
    station.position.y = -3.5 + Math.sin(T*0.6)*0.12;
  }
  if (ring) ring.rotation.z += dt*0.2;
  if (ring2) ring2.rotation.z -= dt*0.35;
  if (station){
    const s = 0.85 + Math.sin(T*2.6)*0.35;
    station.userData.antTip.scale.setScalar(s);
    station.userData.halo.scale.setScalar(1 + Math.sin(T*1.6)*0.06);
    if (station.userData.cage){ station.userData.cage.rotation.y -= dt*0.25; station.userData.cage.rotation.x += dt*0.1; }
  }
  if (particles){
    const p = particles.geometry.attributes.position;
    const sd = particles.geometry.attributes.seed;
    for (let i=0;i<p.count;i++){
      let y = p.getY(i);
      if (world === 'abyss'){ y += dt*(0.5 + sd.getX(i)*1.2); if (y > 16) y = -16; }
      else if (world === 'blood'){ y += dt*(0.12 + sd.getX(i)*0.25); if (y > 16) y = -16; }
      else { y += Math.sin(T*0.4 + sd.getX(i)*6)*dt*0.2; }
      p.setY(i, y);
    }
    p.needsUpdate = true;
    particles.rotation.y += dt*0.015;
  }
  if (stars) stars.rotation.y += dt*0.005;
  if (planet) planet.rotation.y += dt*0.01;

  const targetX = pointer.x * 0.55;
  const targetY = 1.9 - pointer.y * 0.35 - Math.min(scrollY/window.innerHeight, 4)*0.3;
  camera.position.x += (targetX - camera.position.x) * 0.05;
  camera.position.y += (targetY - camera.position.y) * 0.05;
  camera.lookAt(0, -2.3, 0);

  renderer.render(scene, camera);
}

try { init(); }
catch (e) {
  console.warn('scene unavailable', e);
  if (canvas) canvas.style.display = 'none';
}
