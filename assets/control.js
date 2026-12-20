/* 𝐵𝑜𝑑𝑎 STATION — control room */
(function(){
  const grid = document.getElementById('sysGrid');
  if (!grid) return;
  const tile = id => document.getElementById(id);
  const say = m => { if (typeof window.__toast === 'function') window.__toast(m); };
  const SYS = [
    {k:'lights', icon:'💡', name:'الأضواء', load:8,  on:true},
    {k:'shield', icon:'🛡', name:'الدرع',   load:14, on:true},
    {k:'grav',   icon:'🌀', name:'الجاذبية', load:9,  on:true},
    {k:'sonar',  icon:'📡', name:'السونار', load:6,  on:false},
    {k:'alarm',  icon:'🚨', name:'الإنذار', load:3,  on:false}
  ];
  const state = {};
  SYS.forEach(s=>state[s.k] = s.on);

  const row = document.createElement('div');
  row.className = 'sysrow';
  SYS.forEach(s=>{
    const b = document.createElement('button');
    b.className = 'sysbtn' + (s.on ? ' on' : '');
    b.innerHTML = '<i class="dot"></i>' + s.icon + ' ' + s.name;
    b.onclick = ()=>{
      state[s.k] = !state[s.k];
      b.classList.toggle('on', state[s.k]);
      push();
      say(s.name + (state[s.k] ? ' اتشغّل' : ' اتقفل'));
    };
    row.appendChild(b);
  });
  const host = document.getElementById('sysSwitches');
  if (host) host.appendChild(row);

  function push(){
    if (typeof window.__stationControl === 'function') window.__stationControl(state);
    const load = SYS.reduce((a,s)=> a + (state[s.k] ? s.load : 0), 0);
    const e = tile('telPower');
    if (e) e.textContent = (load + 4).toFixed(1);
  }

  const t0 = Date.now();
  const pad = n => String(n).padStart(2,'0');
  function tick(){
    const secs = Math.floor((Date.now() - t0)/1000);
    const T = secs;
    const load = SYS.reduce((a,s)=> a + (state[s.k] ? s.load : 0), 0);
    const depth = 4180 + Math.sin(T/47)*5.4 + Math.sin(T/11)*0.8;
    const press = 1 + depth/10;
    const temp = 17.8 + (state.alarm ? 6.9 : 0) + (state.shield ? 0 : 2.6) + Math.sin(T/23)*0.6 + load*0.02;
    const oxy = Math.max(58, 97.4 - (T/60)*0.35 - (state.alarm ? (T/60)*0.5 : 0) - (load-31)*0.02);
    const sig = Math.max(41, 88 + Math.sin(T/9)*4 - (state.sonar ? 11 : 0) - (state.alarm ? 7 : 0));
    const set = (id,v)=>{ const el=tile(id); if (el) el.textContent = v; };
    set('telDepth', Math.round(depth).toLocaleString('en-US'));
    set('telPress', press.toFixed(1));
    set('telTemp', temp.toFixed(1));
    set('telOxy', oxy.toFixed(1));
    set('telSig', Math.round(sig));
    const pw = tile('telPower'); if (pw) pw.textContent = (load + 4).toFixed(1);
    const clk = tile('telClock');
    if (clk) clk.textContent = 'T+ ' + pad(Math.floor(secs/3600)) + ':' + pad(Math.floor(secs/60)%60) + ':' + pad(secs%60);
  }
  push();
  tick();
  setInterval(tick, 1000);
})();
