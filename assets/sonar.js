/* 𝐵𝑜𝑑𝑎 STATION — sonar */
(function(){
  const cv = document.getElementById('sonarCv');
  if (!cv) return;
  const ctx = cv.getContext('2d');
  const logEl = document.getElementById('sonarLog');
  const scoreEl = document.getElementById('sonarScore');
  const KEY = 'boda.station.sonar.v1';
  const TYPES = [
    {e:'🐋', n:'حوت أزرق',      rare:2},
    {e:'🦈', n:'قرش أعماق',     rare:1},
    {e:'🐙', n:'أخطبوط عملاق',  rare:1},
    {e:'🐠', n:'سرب سمك',       rare:0},
    {e:'🦑', n:'حبار عميق',     rare:1},
    {e:'🐢', n:'سلحفاة بحرية',  rare:0},
    {e:'⚓', n:'حطام سفينة',    rare:1},
    {e:'🛸', n:'كبسولة مجهولة', rare:3},
    {e:'🪨', n:'صخرة بركانية',  rare:0},
    {e:'📦', n:'صندوق معدني',   rare:1},
    {e:'🐡', n:'سمكة منتفخة',   rare:0},
    {e:'🦐', n:'قريدس عميق',    rare:0}
  ];
  let found = {};
  try { found = JSON.parse(localStorage.getItem(KEY) || '{}') || {}; } catch(e){ found = {}; }
  let muted = false;

  let W = 300, H = 300, R = 140, sweep = -Math.PI/2, blips = [], t0 = performance.now();
  function resize(){
    const box = cv.parentElement;
    const size = Math.max(220, Math.min(box.clientWidth, 340));
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    W = H = size;
    cv.style.width = size + 'px'; cv.style.height = size + 'px';
    cv.width = size * dpr; cv.height = size * dpr;
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    R = size/2 - 12;
  }
  window.addEventListener('resize', resize, {passive:true});
  resize();

  function pick(){
    let tot = 0; TYPES.forEach((t,i)=>{ tot += 6 - t.rare; t._w = 6 - t.rare; });
    let r = Math.random()*tot;
    for (let i=0;i<TYPES.length;i++){ r -= TYPES[i]._w; if (r <= 0) return i; }
    return 0;
  }
  function spawn(){
    const i = pick();
    return { a: Math.random()*Math.PI*2, d: 0.18 + Math.random()*0.78, t: i, ping: -99, born: 0 };
  }
  for (let i=0;i<9;i++){ const b = spawn(); b.ping = Math.random()*6 - 6; blips.push(b); }

  function total(){ return Object.values(found).reduce((a,b)=>a+b,0); }
  function paintLog(){
    if (scoreEl) scoreEl.textContent = total() + ' / ' + TYPES.length;
    if (!logEl) return;
    logEl.innerHTML = '';
    TYPES.forEach((t,i)=>{
      const c = found[i] || 0;
      const d = document.createElement('div');
      d.className = 'sitem' + (c ? ' got' : '');
      d.innerHTML = '<b>' + (c ? t.e : '؟') + '</b><span>' + (c ? t.n : 'مجهول') + '</span>' + (c ? '<i>' + c + '</i>' : '');
      logEl.appendChild(d);
    });
  }
  paintLog();

  let ac = null;
  function ping(freq){
    if (muted) return;
    try {
      ac = ac || new (window.AudioContext || window.webkitAudioContext)();
      const o = ac.createOscillator(), g = ac.createGain();
      o.type = 'sine'; o.frequency.value = freq || 760;
      g.gain.setValueAtTime(0.0001, ac.currentTime);
      g.gain.exponentialRampToValueAtTime(0.12, ac.currentTime + 0.02);
      g.gain.exponentialRampToValueAtTime(0.0001, ac.currentTime + 0.45);
      o.connect(g); g.connect(ac.destination); o.start(); o.stop(ac.currentTime + 0.5);
    } catch(e){}
  }
  const muteBtn = document.getElementById('sonarMute');
  if (muteBtn) muteBtn.onclick = ()=>{ muted = !muted; muteBtn.textContent = muted ? '🔇' : '🔊'; };

  const resetBtn = document.getElementById('sonarReset');
  if (resetBtn) resetBtn.onclick = ()=>{
    found = {}; try{ localStorage.removeItem(KEY); }catch(e){}
    paintLog();
    if (window.__toast) window.__toast('السجل اتفضى، ابدأ من جديد');
  };

  function hit(x, y){
    const cx = W/2, cy = H/2;
    const dx = x - cx, dy = y - cy;
    const dist = Math.hypot(dx, dy);
    if (dist > R) return;
    let best = -1, bestD = 26;
    const now = (performance.now() - t0)/1000;
    blips.forEach((b, i)=>{
      if (now - b.ping > 3.2) return;
      const ba = b.a, bd = b.d * R;
      const px = cx + Math.cos(ba)*bd, py = cy + Math.sin(ba)*bd;
      const d = Math.hypot(x - px, y - py);
      if (d < bestD){ bestD = d; best = i; }
    });
    if (best < 0) return;
    const b = blips[best];
    found[b.t] = (found[b.t] || 0) + 1;
    try { localStorage.setItem(KEY, JSON.stringify(found)); } catch(e){}
    paintLog();
    ping(520 + TYPES[b.t].rare * 140);
    blips.splice(best, 1);
    setTimeout(()=>{ if (blips.length < 9) blips.push(spawn()); }, 700);
    if (window.__toast) window.__toast(TYPES[b.t].e + ' ' + TYPES[b.t].n + ' — سجلته');
  }
  cv.addEventListener('pointerdown', e=>{
    const r = cv.getBoundingClientRect();
    hit(e.clientX - r.left, e.clientY - r.top);
  });

  function draw(now){
    const t = (now - t0)/1000;
    const dt = Math.min(0.05, (now - (draw.last || now))/1000);
    draw.last = now;
    sweep += dt * 1.35;
    const cx = W/2, cy = H/2;

    ctx.clearRect(0,0,W,H);
    const g = ctx.createRadialGradient(cx, cy, 4, cx, cy, R);
    g.addColorStop(0, 'rgba(56,232,255,0.10)');
    g.addColorStop(0.7, 'rgba(20,60,80,0.16)');
    g.addColorStop(1, 'rgba(4,10,18,0.55)');
    ctx.fillStyle = g;
    ctx.beginPath(); ctx.arc(cx, cy, R, 0, Math.PI*2); ctx.fill();

    ctx.strokeStyle = 'rgba(56,232,255,0.16)';
    ctx.lineWidth = 1;
    for (let i=1;i<=3;i++){ ctx.beginPath(); ctx.arc(cx, cy, R*i/3, 0, Math.PI*2); ctx.stroke(); }
    ctx.beginPath(); ctx.moveTo(cx-R, cy); ctx.lineTo(cx+R, cy); ctx.moveTo(cx, cy-R); ctx.lineTo(cx, cy+R); ctx.stroke();

    // sweep
    const grad = ctx.createConicGradient ? null : null;
    for (let i=0;i<26;i++){
      const a = sweep - i*0.028;
      ctx.beginPath();
      ctx.moveTo(cx, cy);
      ctx.arc(cx, cy, R, a, a + 0.03);
      ctx.closePath();
      ctx.fillStyle = 'rgba(56,232,255,' + (0.16 * (1 - i/26)).toFixed(3) + ')';
      ctx.fill();
    }
    ctx.beginPath(); ctx.moveTo(cx, cy);
    ctx.lineTo(cx + Math.cos(sweep)*R, cy + Math.sin(sweep)*R);
    ctx.strokeStyle = 'rgba(120,255,240,0.75)'; ctx.lineWidth = 1.6; ctx.stroke();

    // blips
    blips.forEach(b=>{
      if (sweep >= b.a && sweep - b.a < 0.12) b.ping = t;
      const age = t - b.ping;
      if (age > 3.4) return;
      const alpha = Math.max(0, 1 - age/3.4);
      const px = cx + Math.cos(b.a)*b.d*R, py = cy + Math.sin(b.a)*b.d*R;
      ctx.beginPath(); ctx.arc(px, py, 3 + (1-alpha)*1.5, 0, Math.PI*2);
      ctx.fillStyle = 'rgba(120,255,240,' + (0.85*alpha).toFixed(2) + ')';
      ctx.fill();
      ctx.beginPath(); ctx.arc(px, py, 10 + (1-alpha)*8, 0, Math.PI*2);
      ctx.strokeStyle = 'rgba(56,232,255,' + (0.35*alpha).toFixed(2) + ')';
      ctx.lineWidth = 1; ctx.stroke();
    });

    ctx.beginPath(); ctx.arc(cx, cy, 3, 0, Math.PI*2);
    ctx.fillStyle = 'rgba(200,255,250,0.9)'; ctx.fill();

    requestAnimationFrame(draw);
  }
  requestAnimationFrame(draw);
})();
