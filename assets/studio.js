/* 𝐵𝑜𝑑𝑎 STATION — studio: crew card + bio maker */
(function(){
  const cv = document.getElementById('cardCv');
  if (!cv) return;
  const WORLD = {
    orbit: ['#38e8ff', '#7a5cff', '#ff2d55', '#05070d'],
    blood: ['#ff2d55', '#ff6b3d', '#38e8ff', '#0a0306'],
    abyss: ['#19d3c5', '#2f7dff', '#7affd1', '#02090e']
  };
  const ROLES = ['قائد المحطة', 'مهندس أعماق', 'ملاح مداري', 'باحث بحري', 'ضيف شرف'];
  let role = ROLES[0];
  const nameEl = document.getElementById('cardName');
  const roleBox = document.getElementById('cardRoles');
  const idEl = document.getElementById('cardId');
  let crewId = String(1000 + Math.floor(Math.random()*8999));

  ROLES.forEach((r, i)=>{
    const b = document.createElement('button');
    b.className = 'chip' + (i === 0 ? ' on' : '');
    b.textContent = r;
    b.onclick = ()=>{
      role = r;
      [...roleBox.children].forEach(c=>c.classList.toggle('on', c === b));
      paint();
    };
    roleBox.appendChild(b);
  });

  function fit(ctx, text, max, size, family){
    let s = size;
    do { ctx.font = '900 ' + s + 'px ' + family; s -= 4; } while (ctx.measureText(text).width > max && s > 22);
    return s + 4;
  }

  function paint(){
    const W = 720, H = 1020;
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    cv.width = W * dpr; cv.height = H * dpr;
    cv.style.width = '100%';
    const ctx = cv.getContext('2d');
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    const w = (document.body.dataset.world || 'orbit');
    const [a, b, c, dark] = WORLD[w] || WORLD.orbit;
    const name = (nameEl.value || 'بودا').trim().slice(0, 22);

    const bg = ctx.createLinearGradient(0, 0, W, H);
    bg.addColorStop(0, dark); bg.addColorStop(0.55, '#0a1420'); bg.addColorStop(1, '#05080f');
    ctx.fillStyle = bg; ctx.fillRect(0, 0, W, H);

    // faint rings
    ctx.save();
    ctx.translate(W/2, 470);
    ctx.strokeStyle = a + '22'; ctx.lineWidth = 2;
    for (let i = 1; i <= 5; i++){ ctx.beginPath(); ctx.arc(0, 0, 120 + i*46, 0, Math.PI*2); ctx.stroke(); }
    ctx.restore();

    // glow
    const gl = ctx.createRadialGradient(W/2, 470, 10, W/2, 470, 380);
    gl.addColorStop(0, a + '3a'); gl.addColorStop(1, 'transparent');
    ctx.fillStyle = gl; ctx.fillRect(0, 0, W, H);

    // emblem
    ctx.save();
    ctx.translate(W/2, 400);
    ctx.strokeStyle = a; ctx.lineWidth = 7;
    ctx.beginPath(); ctx.arc(0, 0, 132, 0, Math.PI*2); ctx.stroke();
    ctx.strokeStyle = b + 'cc'; ctx.lineWidth = 4;
    ctx.beginPath(); ctx.arc(0, 0, 104, 0, Math.PI*2); ctx.stroke();
    ctx.rotate(-0.4);
    ctx.strokeStyle = a + 'aa'; ctx.lineWidth = 10;
    ctx.beginPath(); ctx.ellipse(0, 0, 168, 58, 0, 0, Math.PI*2); ctx.stroke();
    ctx.rotate(0.4);
    ctx.fillStyle = c;
    ctx.beginPath(); ctx.arc(0, 0, 26, 0, Math.PI*2); ctx.fill();
    for (let i=0;i<12;i++){
      const ang = i/12*Math.PI*2;
      ctx.fillStyle = '#eafcff';
      ctx.beginPath(); ctx.arc(Math.cos(ang)*104, Math.sin(ang)*104, 5, 0, Math.PI*2); ctx.fill();
    }
    ctx.restore();

    ctx.textAlign = 'center';
    ctx.fillStyle = '#9fc0d8';
    ctx.font = '900 26px Orbitron, Cairo, sans-serif';
    ctx.fillText('BODA STATION', W/2, 96);
    ctx.fillStyle = a;
    ctx.font = '700 24px Cairo, sans-serif';
    ctx.fillText('بطاقة طاقم', W/2, 134);

    const size = fit(ctx, name, W - 120, 78, 'Cairo, sans-serif');
    ctx.fillStyle = '#ffffff';
    ctx.font = '900 ' + size + 'px Cairo, sans-serif';
    ctx.fillText(name, W/2, 700);

    ctx.fillStyle = a;
    ctx.font = '700 30px Cairo, sans-serif';
    ctx.fillText(role, W/2, 756);

    // id + date row
    ctx.fillStyle = 'rgba(255,255,255,.06)';
    ctx.fillRect(70, 812, W - 140, 2);
    ctx.fillStyle = '#8fb2c9';
    ctx.font = '600 24px Cairo, sans-serif';
    ctx.textAlign = 'right';
    ctx.fillText('رقم الطاقم', W - 90, 862);
    ctx.textAlign = 'left';
    ctx.fillText('تاريخ الانضمام', 90, 862);

    ctx.fillStyle = '#eafcff';
    ctx.font = '900 40px ui-monospace, Menlo, monospace';
    ctx.textAlign = 'right';
    ctx.fillText('BDA-' + crewId, W - 90, 910);
    const d = new Date();
    const ds = String(d.getDate()).padStart(2,'0') + '.' + String(d.getMonth()+1).padStart(2,'0') + '.' + d.getFullYear();
    ctx.textAlign = 'left';
    ctx.fillText(ds, 90, 910);

    ctx.textAlign = 'center';
    ctx.fillStyle = '#5d7d96';
    ctx.font = '600 20px Cairo, sans-serif';
    ctx.fillText('محطة بين المدار وأعماق البحر', W/2, 972);
  }

  let raf = null;
  function later(){ if (raf) cancelAnimationFrame(raf); raf = requestAnimationFrame(paint); }
  nameEl.addEventListener('input', later);
  const reroll = document.getElementById('cardReroll');
  if (reroll) reroll.onclick = ()=>{ crewId = String(1000 + Math.floor(Math.random()*8999)); paint(); };
  const dl = document.getElementById('cardDl');
  if (dl) dl.onclick = ()=>{
    const url = cv.toDataURL('image/png');
    const aEl = document.createElement('a');
    aEl.href = url;
    aEl.download = 'boda-card-' + crewId + '.png';
    document.body.appendChild(aEl); aEl.click(); aEl.remove();
    if (window.__toast) window.__toast('البطاقة اتحفظت على جهازك ✅');
  };

  if (document.fonts && document.fonts.ready) document.fonts.ready.then(paint);
  paint();
  setTimeout(paint, 900);

  /* ---------- bio maker ---------- */
  const bioEl = document.getElementById('bioOut');
  const bioName = document.getElementById('bioName');
  if (!bioEl || !bioName) return;
  const T = [
    n => 'أنا ' + n + '، ساكن في محطة بين المدار وأعماق البحر. الكلام القليل والصدق الكتير.',
    n => n + ' · من طاقم المحطة. بشتغل في الهدوء، وبظهر لما يلزم.',
    n => 'بين النجوم والضغط والعمق، ' + n + ' بيفضل ثابت. متكلمنيش وانا بسمع موسيقى.',
    n => 'اسمي ' + n + '. مسافر دايم، وحاطط المحطة بيتي التاني.',
    n => n + ' — أهدى واحد في المحطة، وأول واحد ينزل للأعماق.',
    n => 'مش كل من في المحطة فضائي، بس كلهم بيعرفوا ' + n + '.'
  ];
  function paintBio(){
    const n = (bioName.value || 'بودا').trim().slice(0, 18);
    bioEl.innerHTML = '';
    T.forEach(f=>{
      const row = document.createElement('div');
      row.className = 'zrow';
      const b = document.createElement('b');
      b.textContent = f(n);
      const hint = document.createElement('span');
      hint.textContent = 'انسخ';
      row.appendChild(b); row.appendChild(hint);
      row.onclick = async ()=>{
        try { await navigator.clipboard.writeText(b.textContent); if (window.__toast) window.__toast('اتنسخ ✅'); }
        catch(e){ if (window.__toast) window.__toast('اضغط مطوّل وانسخ'); }
      };
      bioEl.appendChild(row);
    });
  }
  bioName.addEventListener('input', paintBio);
  paintBio();
})();
