import * as THREE from 'https://cdn.jsdelivr.net/npm/three@0.160.0/build/three.module.js';

const canvas = document.getElementById('scene');
const THEMES = {
  orbit: { a:0x38e8ff, b:0x7a5cff, c:0xff2d55, fog:0x05070d, part:0xa8eaff, win:0xdff8ff },
  blood: { a:0xff2d55, b:0xff6b3d, c:0x38e8ff, fog:0x0a0306, part:0xff9aa8, win:0xffd6dc },
  abyss: { a:0x19d3c5, b:0x2f7dff, c:0x7affd1, fog:0x02090e, part:0x8bffe4, win:0xd6fff6 }
};
let renderer, scene, camera, station, ringGroup, ring, spire, halo, planet, atmo, particles, stars, clock;
let world = 'orbit';
const cur = { a:new THREE.Color(), b:new THREE.Color(), c:new THREE.Color(), part:new THREE.Color(), fog:new THREE.Color(), win:new THREE.Color() };
const tgt = { a:new THREE.Color(), b:new THREE.Color(), c:new THREE.Color(), part:new THREE.Color(), fog:new THREE.Color(), win:new THREE.Color() };
let pointer={x:0,y:0}, scrollY=0, running=true, T=0, windows=[];
const ctl = {lights:true, shield:true, grav:true, sonar:false, alarm:false};
const alarmCol = new THREE.Color(0x3d0710);

function setT(t, instant){
  tgt.a.setHex(t.a); tgt.b.setHex(t.b); tgt.c.setHex(t.c);
  tgt.part.setHex(t.part); tgt.fog.setHex(t.fog); tgt.win.setHex(t.win);
  if (instant){ cur.a.copy(tgt.a); cur.b.copy(tgt.b); cur.c.copy(tgt.c); cur.part.copy(tgt.part); cur.fog.copy(tgt.fog); cur.win.copy(tgt.win); }
}

function init(){
  renderer = new THREE.WebGLRenderer({ canvas, antialias:(window.devicePixelRatio||1)<2, alpha:true, powerPreference:'high-performance' });
  renderer.setPixelRatio(Math.min(window.devicePixelRatio||1, 2));
  renderer.setSize(innerWidth, innerHeight, false);
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.25;

  scene = new THREE.Scene();
  scene.fog = new THREE.FogExp2(THEMES.orbit.fog, 0.012);
  camera = new THREE.PerspectiveCamera(48, innerWidth/innerHeight, 0.1, 400);
  camera.position.set(0, 0.9, 10.5);
  clock = new THREE.Clock();
  setT(THEMES.orbit, true);

  scene.add(new THREE.AmbientLight(0xdff2ff, 0.9));
  const key = new THREE.DirectionalLight(0xcfeaff, 3.0); key.position.set(6, 7, 8); scene.add(key);
  const rim = new THREE.DirectionalLight(0xff2d55, 1.6); rim.position.set(-8, -1, -6); scene.add(rim);
  const fill = new THREE.DirectionalLight(0x7a5cff, 1.4); fill.position.set(2, -8, 4); scene.add(fill);

  /* ---------- the station ---------- */
  station = new THREE.Group();
  station.position.set(0, -2.75, 0);
  station.scale.setScalar(0.66);
  scene.add(station);

  const hull = new THREE.MeshStandardMaterial({ color:0x93a9c4, metalness:0.75, roughness:0.42, emissive:new THREE.Color(0x1d3c56), emissiveIntensity:1.1 });
  const hullDark = new THREE.MeshStandardMaterial({ color:0x3f5772, metalness:0.8, roughness:0.5, emissive:new THREE.Color(0x0f2436), emissiveIntensity:0.9 });
  const glowMat = new THREE.MeshBasicMaterial({ color:THEMES.orbit.a });
  const winMat = new THREE.MeshBasicMaterial({ color:THEMES.orbit.win });

  // big habitat ring
  ringGroup = new THREE.Group();
  ringGroup.rotation.x = 1.02;
  ringGroup.rotation.z = 0.22;
  station.add(ringGroup);

  ring = new THREE.Mesh(new THREE.TorusGeometry(3.25, 0.42, 16, 90), hull);
  ringGroup.add(ring);

  // lit windows around the ring
  for (let i=0;i<36;i++){
    const a = i/36*Math.PI*2;
    const w = new THREE.Mesh(new THREE.BoxGeometry(0.30, 0.11, 0.11), winMat.clone());
    w.position.set(Math.cos(a)*3.25, Math.sin(a)*3.25, 0.40);
    w.lookAt(0,0,0.4);
    w.rotation.z = a;
    ringGroup.add(w);
    windows.push(w);
  }
  // ring inner rail
  const rail = new THREE.Mesh(new THREE.TorusGeometry(2.78, 0.06, 8, 80), hullDark);
  ringGroup.add(rail);

  // spokes from ring to hub
  for (let i=0;i<4;i++){
    const a = i*Math.PI/2 + Math.PI/4;
    const sp = new THREE.Mesh(new THREE.BoxGeometry(2.4, 0.16, 0.16), hullDark);
    sp.position.set(Math.cos(a)*1.6, Math.sin(a)*1.6, 0);
    sp.rotation.z = a;
    ringGroup.add(sp);
  }

  // central hub (spire)
  spire = new THREE.Group();
  station.add(spire);
  const hub = new THREE.Mesh(new THREE.CylinderGeometry(0.62, 0.78, 1.5, 18), hull);
  spire.add(hub);
  const cap = new THREE.Mesh(new THREE.SphereGeometry(0.72, 24, 16), hullDark);
  cap.position.y = 0.78; spire.add(cap);
  const neck = new THREE.Mesh(new THREE.CylinderGeometry(0.16, 0.24, 1.5, 12), hullDark);
  neck.position.y = 1.7; spire.add(neck);
  const beacon = new THREE.Mesh(new THREE.SphereGeometry(0.20, 14, 14), glowMat.clone());
  beacon.position.y = 2.5; spire.add(beacon);
  const collar = new THREE.Mesh(new THREE.TorusGeometry(0.82, 0.09, 8, 32), glowMat.clone());
  collar.rotation.x = Math.PI/2; collar.position.y = -0.72; spire.add(collar);

  // solar arms
  [-1,1].forEach(d=>{
    const arm = new THREE.Mesh(new THREE.BoxGeometry(1.5, 0.1, 0.1), hullDark);
    arm.position.set(d*1.35, -0.4, 0); arm.rotation.z = d*0.18; station.add(arm);
    const panel = new THREE.Mesh(new THREE.BoxGeometry(1.7, 0.05, 0.9), new THREE.MeshStandardMaterial({ color:0x2a6f9e, metalness:0.6, roughness:0.35, emissive:new THREE.Color(0x3f9fd6), emissiveIntensity:1.3 }));
    panel.position.set(d*2.6, -0.62, 0); panel.rotation.z = d*0.1; station.add(panel);
  });

  // docking pods
  for (let i=0;i<3;i++){
    const a = i/3*Math.PI*2;
    const pod = new THREE.Mesh(new THREE.SphereGeometry(0.22, 12, 10), hullDark);
    pod.position.set(Math.cos(a)*1.55, -1.05, Math.sin(a)*1.55);
    station.add(pod);
  }

  // station glow halo
  halo = new THREE.Mesh(new THREE.SphereGeometry(1.5, 24, 18), new THREE.MeshBasicMaterial({ color:THEMES.orbit.a, transparent:true, opacity:0.10, blending:THREE.AdditiveBlending, depthWrite:false }));
  halo.position.y = -0.2; station.add(halo);

  /* ---------- horizon: planet + atmosphere ---------- */
  planet = new THREE.Mesh(new THREE.SphereGeometry(18, 48, 32), new THREE.MeshStandardMaterial({ color:0x123048, metalness:0.1, roughness:0.95, emissive:new THREE.Color(0x0d2a40), emissiveIntensity:1.0 }));
  planet.position.set(0, -21.5, -4);
  scene.add(planet);

  atmo = new THREE.Mesh(new THREE.SphereGeometry(18.6, 48, 32), new THREE.MeshBasicMaterial({ color:THEMES.orbit.a, transparent:true, opacity:0.10, side:THREE.BackSide, blending:THREE.AdditiveBlending, depthWrite:false }));
  atmo.position.copy(planet.position);
  scene.add(atmo);

  /* ---------- particles ---------- */
  const COUNT = innerWidth < 700 ? 900 : 1700;
  const geo = new THREE.BufferGeometry();
  const pos = new Float32Array(COUNT*3), seed = new Float32Array(COUNT);
  for (let i=0;i<COUNT;i++){
    const r = 4 + Math.random()*20, th = Math.random()*Math.PI*2, ph = Math.acos(2*Math.random()-1);
    pos[i*3] = r*Math.sin(ph)*Math.cos(th);
    pos[i*3+1] = r*Math.cos(ph)*0.65;
    pos[i*3+2] = r*Math.sin(ph)*Math.sin(th);
    seed[i] = Math.random();
  }
  geo.setAttribute('position', new THREE.BufferAttribute(pos,3));
  geo.setAttribute('seed', new THREE.BufferAttribute(seed,1));
  particles = new THREE.Points(geo, new THREE.PointsMaterial({ color:THEMES.orbit.part, size:0.09, transparent:true, opacity:0.9, depthWrite:false, blending:THREE.AdditiveBlending }));
  scene.add(particles);

  const sgeo = new THREE.BufferGeometry();
  const spos = new Float32Array(900*3);
  for (let i=0;i<900;i++){
    spos[i*3]=(Math.random()-0.5)*140; spos[i*3+1]=(Math.random()-0.2)*90; spos[i*3+2]=-30-Math.random()*80;
  }
  sgeo.setAttribute('position', new THREE.BufferAttribute(spos,3));
  stars = new THREE.Points(sgeo, new THREE.PointsMaterial({ color:0xffffff, size:0.18, transparent:true, opacity:0.75, depthWrite:false }));
  scene.add(stars);

  addEventListener('resize', ()=>{
    camera.aspect = innerWidth/innerHeight; camera.updateProjectionMatrix();
    renderer.setSize(innerWidth, innerHeight, false);
  }, { passive:true });
  addEventListener('pointermove', e=>{ pointer.x=(e.clientX/innerWidth-0.5)*2; pointer.y=(e.clientY/innerHeight-0.5)*2; }, { passive:true });
  addEventListener('scroll', ()=>{ scrollY = window.scrollY; }, { passive:true });
  document.addEventListener('visibilitychange', ()=>{ running=!document.hidden; if(running) loop(); });
  loop();
}

function setWorld(name){
  const t = THEMES[name]; if (!t) return;
  world = name; setT(t, false);
}
window.__setWorld = setWorld;
window.__stationControl = function(s){ if(!s) return; Object.keys(ctl).forEach(k=>{ if(k in s) ctl[k] = !!s[k]; }); };

function loop(){
  if (!running) return;
  requestAnimationFrame(loop);
  const dt = Math.min(clock.getDelta(), 0.05); T += dt;

  cur.a.lerp(tgt.a,0.06); cur.b.lerp(tgt.b,0.06); cur.c.lerp(tgt.c,0.06);
  cur.part.lerp(tgt.part,0.06); cur.fog.lerp(tgt.fog,0.05); cur.win.lerp(tgt.win,0.06);
  scene.fog.color.copy(cur.fog);
  document.body.style.backgroundColor = '#'+cur.fog.getHexString();
  particles.material.color.copy(cur.part);
  particles.material.size = ctl.sonar ? 0.15 : 0.09;
  if (ctl.alarm){ scene.fog.color.lerp(alarmCol, 0.35 + 0.18*Math.sin(T*3)); atmo.material.color.copy(new THREE.Color(0xff3b52)); }
  stars.material.color.copy(cur.win);
  atmo.material.color.copy(cur.a);
  halo.material.color.copy(cur.a);
  ring.material.emissive.copy(cur.b).multiplyScalar(0.4);
  windows.forEach(w=>w.material.color.copy(cur.win).multiplyScalar(ctl.lights ? 1 : 0.12));
  spire.children.forEach(c=>{ if (c.material && c.material.type === 'MeshBasicMaterial') c.material.color.copy(cur.a); });

  const spin = ctl.grav ? 1 : 0.12;
  station.rotation.y += dt*0.10*spin;
  ringGroup.rotation.z += dt*0.055*spin;
  spire.rotation.y -= dt*0.18;
  station.position.y = -2.75 + Math.sin(T*0.55)*0.08;
  const blink = 0.6 + Math.abs(Math.sin(T*1.7))*0.8;
  halo.scale.setScalar(1 + Math.sin(T*1.3)*0.05);
  halo.material.opacity = (0.07 + Math.abs(Math.sin(T*1.7))*0.05) * (ctl.shield ? 1 : 0.2);
  if (spire.children[3]) spire.children[3].scale.setScalar(blink);

  const p = particles.geometry.attributes.position, sd = particles.geometry.attributes.seed;
  for (let i=0;i<p.count;i++){
    let y = p.getY(i);
    if (world==='abyss' || ctl.sonar){ y += dt*(0.5+sd.getX(i)*1.1); if (y>18) y=-18; }
    else if (world==='blood'){ y += dt*(0.1+sd.getX(i)*0.25); if (y>18) y=-18; }
    else { y += Math.sin(T*0.4+sd.getX(i)*6)*dt*0.18; }
    p.setY(i,y);
  }
  p.needsUpdate = true;
  particles.rotation.y += dt*0.012;
  stars.rotation.y += dt*0.004;

  const tx = pointer.x*0.5, ty = 0.9 - pointer.y*0.3 - Math.min(scrollY/innerHeight,4)*0.25;
  camera.position.x += (tx-camera.position.x)*0.05;
  camera.position.y += (ty-camera.position.y)*0.05;
  camera.lookAt(0, -1.9, 0);
  renderer.render(scene, camera);
}

try { init(); } catch(e){ console.warn('scene unavailable', e); if (canvas) canvas.style.display='none'; }
