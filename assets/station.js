import * as THREE from 'https://cdn.jsdelivr.net/npm/three@0.160.0/build/three.module.js';

const canvas = document.getElementById('scene');
const THEMES = {
  orbit: { a:0x38e8ff, b:0x7a5cff, fog:0x05070d, part:0x9fe8ff, amb:0.45 },
  blood: { a:0xff2d55, b:0xff6b3d, fog:0x0a0306, part:0xff8a9b, amb:0.35 },
  abyss: { a:0x19d3c5, b:0x2f7dff, fog:0x02090e, part:0x7affd1, amb:0.4 }
};

let renderer, scene, camera, station, core, ring, dome, particles, stars, clock;
let world = 'orbit';
const cur = { a:new THREE.Color(THEMES.orbit.a), b:new THREE.Color(THEMES.orbit.b), part:new THREE.Color(THEMES.orbit.part), fog:new THREE.Color(THEMES.orbit.fog), amb:THEMES.orbit.amb };
const target = { a:new THREE.Color(THEMES.orbit.a), b:new THREE.Color(THEMES.orbit.b), part:new THREE.Color(THEMES.orbit.part), fog:new THREE.Color(THEMES.orbit.fog), amb:THEMES.orbit.amb };
let pointer = { x:0, y:0 }, scrollY = 0, running = true;

function init(){
  renderer = new THREE.WebGLRenderer({ canvas, antialias:window.devicePixelRatio < 2, alpha:true, powerPreference:'high-performance' });
  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
  renderer.setSize(window.innerWidth, window.innerHeight, false);

  scene = new THREE.Scene();
  scene.fog = new THREE.FogExp2(THEMES.orbit.fog, 0.016);

  camera = new THREE.PerspectiveCamera(52, window.innerWidth/window.innerHeight, 0.1, 200);
  camera.position.set(0, 2.4, 11.5);

  clock = new THREE.Clock();

  // lights
  scene.add(new THREE.AmbientLight(0xffffff, 0.7));
  const key = new THREE.DirectionalLight(0x9fe8ff, 2.2); key.position.set(5, 6, 4); scene.add(key);
  const rim = new THREE.DirectionalLight(0xff2d55, 1.3); rim.position.set(-6, -3, -4); scene.add(rim);
  core = new THREE.PointLight(THEMES.orbit.a, 6, 18, 2); scene.add(core);

  station = new THREE.Group();
  station.position.y = -1.9;
  station.scale.setScalar(1.05);
  scene.add(station);

  // hub
  const hubMat = new THREE.MeshStandardMaterial({ color:0x2a3a52, metalness:0.85, roughness:0.3, emissive:new THREE.Color(0x0d2233), emissiveIntensity:1.6 });
  const hub = new THREE.Mesh(new THREE.IcosahedronGeometry(1.15, 1), hubMat);
  station.add(hub);

  // glowing core sphere
  const coreMesh = new THREE.Mesh(
    new THREE.SphereGeometry(0.55, 24, 24),
    new THREE.MeshBasicMaterial({ color:THEMES.orbit.a, transparent:true, opacity:0.85 })
  );
  station.add(coreMesh);
  station.userData.coreMesh = coreMesh;

  // main ring
  ring = new THREE.Mesh(
    new THREE.TorusGeometry(2.55, 0.11, 10, 90),
    new THREE.MeshStandardMaterial({ color:0x3d5473, metalness:0.95, roughness:0.22, emissive:new THREE.Color(THEMES.orbit.a), emissiveIntensity:1.1 })
  );
  ring.rotation.x = Math.PI/2.15;
  station.add(ring);

  // inner ring
  const ring2 = new THREE.Mesh(
    new THREE.TorusGeometry(1.85, 0.045, 8, 70),
    new THREE.MeshStandardMaterial({ color:0x5a7398, metalness:1, roughness:0.18, emissive:new THREE.Color(THEMES.orbit.b), emissiveIntensity:1.4 })
  );
  ring2.rotation.x = Math.PI/1.7; ring2.rotation.z = 0.4;
  station.add(ring2);
  station.userData.ring2 = ring2;

  // spokes
  const spokeMat = new THREE.MeshStandardMaterial({ color:0x243247, metalness:0.9, roughness:0.35 });
  for (let i=0;i<4;i++){
    const s = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.06, 1.5), spokeMat);
    const a = i * Math.PI/2;
    s.position.set(Math.cos(a)*1.2, 0, Math.sin(a)*1.2);
    s.rotation.y = -a;
    station.add(s);
  }

  // solar panels
  const panelMat = new THREE.MeshStandardMaterial({ color:0x14314f, metalness:0.7, roughness:0.3, emissive:new THREE.Color(0x1a4a72), emissiveIntensity:0.9 });
  [-1,1].forEach(dir=>{
    const p = new THREE.Mesh(new THREE.BoxGeometry(1.5, 0.03, 0.85), panelMat);
    p.position.set(dir*2.35, 0.5, 0);
    p.rotation.z = dir*0.12;
    station.add(p);
    const arm = new THREE.Mesh(new THREE.BoxGeometry(0.9, 0.035, 0.035), spokeMat);
    arm.position.set(dir*1.6, 0.25, 0);
    arm.rotation.z = dir*0.25;
    station.add(arm);
  });

  // antenna
  const ant = new THREE.Mesh(new THREE.CylinderGeometry(0.015, 0.015, 1.1, 6), spokeMat);
  ant.position.set(0, 1.5, 0); station.add(ant);
  const antTip = new THREE.Mesh(new THREE.SphereGeometry(0.07, 10, 10), new THREE.MeshBasicMaterial({ color:0xff2d55 }));
  antTip.position.set(0, 2.05, 0); station.add(antTip);
  station.userData.antTip = antTip;

  // glass dome (shown in abyss)
  dome = new THREE.Mesh(
    new THREE.SphereGeometry(3.5, 32, 24, 0, Math.PI*2, 0, Math.PI/1.7),
    new THREE.MeshPhysicalMaterial({ color:0x8ff5ff, transparent:true, opacity:0.06, roughness:0.05, metalness:0, side:THREE.DoubleSide })
  );
  dome.position.y = -0.4;
  dome.visible = false;
  station.add(dome);

  // particles
  const COUNT = window.innerWidth < 700 ? 900 : 1700;
  const geo = new THREE.BufferGeometry();
  const pos = new Float32Array(COUNT*3);
  const seed = new Float32Array(COUNT);
  for (let i=0;i<COUNT;i++){
    const r = 6 + Math.random()*16;
    const th = Math.random()*Math.PI*2;
    const ph = Math.acos(2*Math.random()-1);
    pos[i*3] = r*Math.sin(ph)*Math.cos(th);
    pos[i*3+1] = r*Math.cos(ph)*0.75;
    pos[i*3+2] = r*Math.sin(ph)*Math.sin(th);
    seed[i] = Math.random();
  }
  geo.setAttribute('position', new THREE.BufferAttribute(pos,3));
  geo.setAttribute('seed', new THREE.BufferAttribute(seed,1));
  const pmat = new THREE.PointsMaterial({ color:THEMES.orbit.part, size:0.075, transparent:true, opacity:0.85, depthWrite:false, blending:THREE.AdditiveBlending });
  particles = new THREE.Points(geo, pmat);
  scene.add(particles);

  // star field far
  const sgeo = new THREE.BufferGeometry();
  const spos = new Float32Array(700*3);
  for (let i=0;i<700;i++){
    spos[i*3] = (Math.random()-0.5)*90;
    spos[i*3+1] = (Math.random()-0.5)*70;
    spos[i*3+2] = -20 - Math.random()*60;
  }
  sgeo.setAttribute('position', new THREE.BufferAttribute(spos,3));
  stars = new THREE.Points(sgeo, new THREE.PointsMaterial({ color:0xffffff, size:0.13, transparent:true, opacity:0.55, depthWrite:false }));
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
  if (!THEMES[name]) return;
  world = name;
  const t = THEMES[name];
  target.a.setHex(t.a); target.b.setHex(t.b); target.part.setHex(t.part); target.fog.setHex(t.fog); target.amb = t.amb;
  if (dome) dome.visible = name === 'abyss';
  if (station && station.userData.coreMesh) station.userData.coreMesh.material.color.setHex(t.a);
}
window.__setWorld = setWorld;

const clock2 = { t:0 };
function loop(){
  if (!running) return;
  requestAnimationFrame(loop);
  const dt = Math.min(clock.getDelta(), 0.05);
  clock2.t += dt;
  const t = clock2.t;

  // ease theme
  cur.a.lerp(target.a, 0.05); cur.b.lerp(target.b, 0.05);
  cur.part.lerp(target.part, 0.05); cur.fog.lerp(target.fog, 0.05);
  if (scene.fog) scene.fog.color.copy(cur.fog);
  document.body.style.backgroundColor = '#' + cur.fog.getHexString();
  if (particles) particles.material.color.copy(cur.part);
  if (core) core.color.copy(cur.a);
  if (ring) ring.material.emissive.copy(cur.a);
  if (station && station.userData.ring2) station.userData.ring2.material.emissive.copy(cur.b);
  if (station && station.userData.coreMesh) station.userData.coreMesh.material.color.lerp(cur.a, 0.08);

  // motion
  if (station){
    station.rotation.y += dt * 0.16;
    station.rotation.x = Math.sin(t*0.35)*0.06;
    station.position.y = -1.9 + Math.sin(t*0.7)*0.12;
  }
  if (ring) ring.rotation.z += dt*0.25;
  if (station && station.userData.antTip){
    const s = 0.8 + Math.sin(t*3)*0.4;
    station.userData.antTip.scale.setScalar(s);
  }
  if (particles){
    const p = particles.geometry.attributes.position;
    const sd = particles.geometry.attributes.seed;
    for (let i=0;i<p.count;i++){
      let y = p.getY(i);
      if (world === 'abyss') { y += dt*(0.35 + sd.getX(i)*0.9); if (y > 14) y = -14; }
      else if (world === 'blood') { y += dt*(0.08 + sd.getX(i)*0.18); if (y > 14) y = -14; }
      else { y += Math.sin(t*0.4 + sd.getX(i)*6)*dt*0.15; }
      p.setY(i, y);
    }
    p.needsUpdate = true;
    particles.rotation.y += dt*0.02;
  }
  if (stars) stars.rotation.y += dt*0.006;

  // camera parallax + scroll drift
  const targetX = pointer.x * 0.7;
  const targetY = 2.4 - pointer.y * 0.5 - Math.min(scrollY/window.innerHeight, 4)*0.35;
  camera.position.x += (targetX - camera.position.x) * 0.045;
  camera.position.y += (targetY - camera.position.y) * 0.045;
  camera.lookAt(0, -0.6, 0);

  renderer.render(scene, camera);
}

try {
  init();
} catch (e) {
  console.warn('scene unavailable', e);
  if (canvas) canvas.style.display = 'none';
}
