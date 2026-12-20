/* 𝐵𝑜𝑑𝑎 STATION — app */
(function(){
  const $ = s=>document.querySelector(s);
  const $$ = s=>Array.from(document.querySelectorAll(s));
  const body = document.body;

  /* ---------- toast ---------- */
  let toastT;
  function toast(msg){
    const t = $('#toast');
    t.textContent = msg; t.classList.add('on');
    clearTimeout(toastT); toastT = setTimeout(()=>t.classList.remove('on'), 2000);
  }

  window.__toast = toast;

  /* ---------- boot ---------- */
  window.addEventListener('load', ()=>{
    setTimeout(()=>$('#boot').classList.add('done'), 500);
  });
  setTimeout(()=>{ const b=$('#boot'); if(b) b.classList.add('done'); }, 2600);

  /* ---------- worlds ---------- */
  const SECTION_WORLD = {home:'orbit', link:'orbit', control:'orbit', sonar:'abyss', music:'abyss', reels:'blood', commands:'orbit', studio:'orbit', games:'blood', daily:'abyss', chat:'abyss'};
  function setWorld(w, manual){
    body.dataset.world = w;
    $$('.wbtn').forEach(b=>b.classList.toggle('active', b.dataset.world===w));
    if (window.__setWorld) window.__setWorld(w);
  }
  $$('.wbtn').forEach(b=>b.onclick=()=>setWorld(b.dataset.world, true));
  setWorld('orbit');

  const seen = new WeakSet();
  const io = new IntersectionObserver(es=>{
    es.forEach(e=>{
      if (e.isIntersecting && e.intersectionRatio > 0.35){
        const w = SECTION_WORLD[e.target.id];
        if (w) setWorld(w);
      }
    });
  }, {threshold:[0.35, 0.6]});
  $$('main .sec').forEach(s=>io.observe(s));

  /* ---------- nav ---------- */
  function go(id){
    const t = document.getElementById(id);
    if (t) t.scrollIntoView({behavior:'smooth', block:'start'});
  }
  $$('[data-go]').forEach(b=>b.addEventListener('click', ()=>go(b.dataset.go)));
  const dockBtns = $$('.dock button');
  const dockIO = new IntersectionObserver(es=>{
    es.forEach(e=>{
      if (e.isIntersecting){
        dockBtns.forEach(b=>b.classList.toggle('on', b.dataset.go===e.target.id));
      }
    });
  }, {threshold:0.5});
  $$('main .sec').forEach(s=>dockIO.observe(s));

  /* ---------- copy helper ---------- */
  async function copy(text){
    try { await navigator.clipboard.writeText(text); return true; }
    catch(e){
      try {
        const ta = document.createElement('textarea');
        ta.value = text; ta.style.position='fixed'; ta.style.opacity='0';
        document.body.appendChild(ta); ta.select(); document.execCommand('copy'); ta.remove();
        return true;
      } catch(e2){ return false; }
    }
  }

  /* ---------- pairing ---------- */
  const LK = 'boda.station.link.v1';
  const LKS = 'boda.station.pend.v1';
  const LINK_API = 'https://cosmos-bot-bwaq.onrender.com';
  let pollTimer = null, pollToken = null, waitTimer = null, codeTimer = null, pollCount = 0, curPhone = '';
  const MAX_POLLS = 25;
  const MSG = {
    already_linked: 'الرقم ده متسجل على المحطة قبل كده.',
    in_progress: 'فيه محاولة ربط شغالة على الرقم ده، استنى شوية.',
    too_many_pending: 'استنى شوية، في طلبات بتتنفذ.',
    pairing_unavailable: 'الربط مش متاح دلوقتي. جرّب تاني، أو اربط من تيليجرام.',
    ip: 'جرب تاني بعد نص ساعة.',
    number: 'الرقم ده اتربط قريب، جرب بعد نص ساعة.',
    global: 'الطلبات كتير دلوقتي، استنى دقيقة وجرب تاني.',
    blocked: 'افتح المحطة من لينكها الرسمي. الربط بيشتغل من هناك بس.'
  };
  const GENERIC = 'مش راضي يفتح الربط دلوقتي. جرّب تاني، أو اربط من تيليجرام.';
  function errText(j){
    const code = String((j && (j.error || j.code)) || '');
    const scope = String((j && j.scope) || '');
    if (scope){
      if (scope === 'number') return MSG.number;
      if (scope === 'ip') return MSG.ip;
      if (scope === 'too_many_pending') return MSG.too_many_pending;
      if (scope === 'global') return MSG.global;
      if (scope === 'status') return '';
      return MSG.global;
    }
    if (code === 'rate_limited') return MSG.global;
    if (MSG[code]) return MSG[code];
    return '';
  }
  function normPhone(v){
    let d = String(v||'').replace(/[^\d]/g,'');
    if (d.startsWith('00')) d = d.slice(2);
    if (d.startsWith('0')) d = '20' + d.slice(1);
    if (d.length === 10 && d.startsWith('1')) d = '20' + d;
    return d;
  }
  function showStep(n){
    $$('.lstep').forEach(s=>s.classList.toggle('hide', Number(s.dataset.step)!==n));
    $$('.steps-dots i').forEach((i,idx)=>i.classList.toggle('on', idx < n));
  }
  function stopPoll(){ if (pollTimer) clearInterval(pollTimer); pollTimer = null; if (waitTimer) clearInterval(waitTimer); waitTimer = null; }
  function stopAll(){ stopPoll(); if (codeTimer) clearInterval(codeTimer); codeTimer = null; }
  function savePend(obj){ try { obj ? localStorage.setItem(LKS, JSON.stringify(obj)) : localStorage.removeItem(LKS); } catch(e){} }
  function loadPend(){ try { return JSON.parse(localStorage.getItem(LKS)||'null'); } catch(e){ return null; } }
  function startCountdown(secs){
    if (waitTimer) clearInterval(waitTimer);
    let left = Math.max(1, Number(secs)||60);
    const el = $('#waitLeft');
    const paint = ()=>{ if (el) el.textContent = left > 0 ? '(' + left + 'ث)' : ''; };
    paint();
    waitTimer = setInterval(()=>{ left--; paint(); if (left <= 0) { clearInterval(waitTimer); waitTimer = null; } }, 1000);
  }
  function startCodeCountdown(secs){
    if (codeTimer) clearInterval(codeTimer);
    let left = Math.max(1, Number(secs)||60);
    const el = $('#codeLeft');
    const paint = ()=>{
      if (!el) return;
      if (left > 0){ el.textContent = 'الكود شغال لسه ' + left + ' ثانية'; el.classList.remove('out'); }
      else { el.textContent = 'الكود انتهى. اطلب كود جديد.'; el.classList.add('out'); const n=$('#newCode'); if(n) n.classList.remove('hide'); }
    };
    paint();
    codeTimer = setInterval(()=>{ left--; paint(); if (left <= 0){ clearInterval(codeTimer); codeTimer = null; } }, 1000);
  }
  function renderCode(code, steps, expIn){
    $('#waitBox').classList.add('hide');
    $('#codeBox').classList.remove('hide');
    $('#codeVal').textContent = code || '----';
    const ol = $('#codeSteps');
    if (ol){
      ol.innerHTML = '';
      const list = (steps && steps.length) ? steps : [
        'افتح واتساب ← الإعدادات ← الأجهزة المرتبطة',
        'اختار «ربط جهاز» ثم «الربط برقم الهاتف»',
        'اكتب الكود اللي فوق'
      ];
      list.forEach(t=>{ const li=document.createElement('li'); li.textContent = t; ol.appendChild(li); });
    }
    if (expIn) startCodeCountdown(expIn);
  }
  function loadLink(){
    let st = null;
    try { st = JSON.parse(localStorage.getItem(LK)||'null'); } catch(e){}
    if (st && st.phone){ $('#linkedNum').textContent = '+'+st.phone; showStep(3); return; }
    const p = loadPend();
    if (p && p.token && p.exp && Date.now() < p.exp + 60000){
      curPhone = p.phone || '';
      pollToken = p.token;
      pollCount = 0;
      showStep(2);
      $('#numEcho').textContent = '+' + curPhone;
      if (p.code){ renderCode(p.code, p.steps, Math.max(1, Math.round((p.exp - Date.now())/1000))); }
      else { $('#waitBox').classList.remove('hide'); startCountdown(Math.max(1, Math.round((p.exp - Date.now())/1000))); }
      pollTimer = setInterval(()=>pollStatus(curPhone), 3000);
      return;
    }
    savePend(null);
    showStep(1);
  }
  function linked(phone){
    stopAll();
    try { localStorage.setItem(LK, JSON.stringify({phone:phone, at:Date.now()})); } catch(e){}
    savePend(null);
    $('#linkedNum').textContent = '+'+phone;
    $('#linkMsg').textContent = '';
    showStep(3);
    toast('تم الربط ✅');
  }
  function fail(txt){
    stopAll();
    savePend(null);
    $('#waitBox').classList.add('hide');
    $('#codeBox').classList.add('hide');
    $('#linkMsg').textContent = txt || GENERIC;
    $('#tgLink').classList.remove('hide');
    $('#retry').classList.remove('hide');
  }
  async function pollStatus(phone){
    if (!pollToken) return;
    pollCount++;
    if (pollCount > MAX_POLLS){
      stopPoll();
      $('#waitBox').classList.add('hide');
      if ($('#codeBox').classList.contains('hide'))
        $('#linkMsg').textContent = 'خد وقت أطول من المتوقع. اطلب كود جديد وجرّب تاني.';
      return;
    }
    try {
      const r = await fetch(LINK_API + '/api/link/status?token=' + encodeURIComponent(pollToken));
      const j = await r.json().catch(()=>({}));
      if (!r.ok){
        if (r.status === 429){ const t = errText(j); if (!t) return; stopPoll(); $('#linkMsg').textContent = t; return; }
        if (r.status === 403){ stopPoll(); $('#linkMsg').textContent = MSG.blocked; return; }
        return;
      }
      if (j.state === 'code'){
        const exp = Number(j.expires_in) || Math.max(1, Math.round((((loadPend()||{}).exp||0) - Date.now())/1000));
        renderCode(j.code, j.steps, exp);
        const p = loadPend() || {};
        savePend({token:pollToken, phone:phone, code:j.code, steps:j.steps||[], exp:Date.now() + exp*1000});
      } else if (j.state === 'linked'){
        linked(phone);
      } else if (j.state === 'failed'){
        stopPoll();
        if (j.message){ $('#waitBox').classList.add('hide'); $('#linkMsg').textContent = j.message; }
        else fail(errText(j) || GENERIC);
      }
    } catch(e){ /* keep polling */ }
  }
  async function requestCode(){
    const p = normPhone($('#phone').value);
    $('#phoneErr').textContent = '';
    if (p.length < 11 || p.length > 15){
      $('#phoneErr').textContent = 'اكتب الرقم كامل بعلامة الدولة، مثال: 201234567890';
      return;
    }
    curPhone = p;
    $('#numEcho').textContent = '+' + p;
    $('#codeBox').classList.add('hide');
    $('#waitBox').classList.remove('hide');
    $('#linkMsg').textContent = '';
    $('#newCode').classList.add('hide');
    showStep(2);
    go('link');
    stopAll();
    try {
      const r = await fetch(LINK_API + '/api/link', {
        method:'POST',
        headers:{'content-type':'application/json'},
        body: JSON.stringify({phone:p})
      });
      const j = await r.json().catch(()=>({}));
      if (!r.ok || j.ok === false){
        if (r.status === 403) return fail(MSG.blocked);
        const t = errText(j);
        if (r.status === 429 && t) return fail(t);
        return fail(t || GENERIC);
      }
      pollToken = j.token;
      pollCount = 0;
      const expIn = Number(j.expires_in) || 60;
      startCountdown(expIn);
      savePend({token:j.token, phone:p, exp:Date.now() + expIn*1000});
      const iv = Math.max(3000, Number(j.poll_after_ms)||3000);
      pollTimer = setInterval(()=>pollStatus(p), iv);
      pollStatus(p);
    } catch(e){ fail(GENERIC); }
  }
  $('#getCode').onclick = requestCode;
  $('#phone').addEventListener('keydown', e=>{ if(e.key==='Enter') requestCode(); });
  $('#retry').onclick = ()=>{ stopAll(); $('#linkMsg').textContent=''; $('#phoneErr').textContent=''; showStep(1); };
  $('#newCode').onclick = ()=>{ if (curPhone){ $('#phone').value = curPhone; requestCode(); } else { showStep(1); } };
  $('#copyCode').onclick = async ()=>{
    const c = ($('#codeVal').textContent||'').trim();
    if (!c || c==='----') return toast('مفيش كود لسه');
    toast(await copy(c) ? 'الكود اتنسخ ✅' : c);
  };
  $('#unlink').onclick = ()=>{
    try { localStorage.removeItem(LK); } catch(e){}
    stopAll(); savePend(null); showStep(1); toast('اتفك من الجهاز');
  };
  loadLink();

  /* ---------- music ---------- */
  const AUD = 'https://api.audius.co';
  const APP = 'BodaStation';
  const mres = $('#mres');
  const pl = $('#player');
  let queue = [], curIdx = -1, audioEl = null, playingId = null;

  const COVER = 'data:image/svg+xml;utf8,' + encodeURIComponent('<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 96 96"><defs><linearGradient id="g" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#0b2233"/><stop offset="0.5" stop-color="#123a52"/><stop offset="1" stop-color="#2a1030"/></linearGradient></defs><rect width="96" height="96" rx="14" fill="url(#g)"/><circle cx="48" cy="48" r="26" fill="none" stroke="#38e8ff" stroke-opacity="0.75" stroke-width="2"/><circle cx="48" cy="48" r="12" fill="none" stroke="#7a5cff" stroke-opacity="0.8" stroke-width="2"/><circle cx="48" cy="48" r="4" fill="#ff2d55"/><circle cx="74" cy="48" r="2.4" fill="#38e8ff"/><circle cx="22" cy="48" r="2.4" fill="#7a5cff"/></svg>');
  function fmt(s){ const m=Math.floor(s/60), x=s%60; return m+':'+String(x).padStart(2,'0'); }
  function trackFrom(t){
    return {
      id: t.id || t.track_id,
      title: t.title || 'بدون اسم',
      artist: (t.user && (t.user.name || t.user.handle)) || 'غير معروف',
      art: (t.user && t.user.profile_picture && (t.user.profile_picture['150x150'] || t.user.profile_picture['480x480'])) || '',
      dur: Number(t.duration)||0,
      stream: AUD+'/v1/tracks/'+t.id+'/stream?app_name='+APP
    };
  }
  async function getJSON(url, tries){
    tries = tries || 2;
    let lastErr = null;
    for (let k=0;k<tries;k++){
      const ac = new AbortController();
      const to = setTimeout(()=>ac.abort(), 8000);
      try {
        const r = await fetch(url, {headers:{'accept':'application/json'}, signal:ac.signal});
        clearTimeout(to);
        if (!r.ok) throw new Error('http '+r.status);
        return await r.json();
      } catch(e){ clearTimeout(to); lastErr = e; await new Promise(x=>setTimeout(x, 600)); }
    }
    throw lastErr || new Error('net');
  }
  function paintRows(){
    $$('#mres .track').forEach(row=>{
      const on = row.dataset.id === playingId;
      row.classList.toggle('playing', on);
      const b = row.querySelector('.play');
      if (b) b.textContent = on ? '⏸' : '▶';
    });
  }
  function playerPaint(){
    if (!pl) return;
    if (curIdx < 0 || !queue[curIdx]) { pl.classList.add('hide'); return; }
    const t = queue[curIdx];
    pl.classList.remove('hide');
    $('#pArt').src = t.art || COVER;
    $('#pTitle').textContent = t.title;
    $('#pArtist').textContent = t.artist;
    $('#pPlay').textContent = playingId ? '⏸' : '▶';
    paintRows();
  }
  function playAt(i){
    if (!queue[i]) return;
    if (audioEl){ audioEl.pause(); audioEl = null; }
    curIdx = i;
    const t = queue[i];
    playingId = t.id;
    audioEl = new Audio(t.stream);
    audioEl.crossOrigin = 'anonymous';
    audioEl.play().catch(()=>{ toast('التشغيل مش راضي يبدأ، جرّب تاني'); playingId = null; playerPaint(); });
    audioEl.ontimeupdate = ()=>{
      const f = $('#pFill');
      if (f && audioEl && audioEl.duration) f.style.width = Math.min(100, (audioEl.currentTime/audioEl.duration)*100) + '%';
    };
    audioEl.onended = ()=>{ if (curIdx + 1 < queue.length) playAt(curIdx+1); else { playingId=null; playerPaint(); } };
    playerPaint();
  }
  function togglePlay(){
    if (!audioEl){ if (curIdx >= 0) playAt(curIdx); return; }
    if (audioEl.paused){ audioEl.play().catch(()=>{}); playingId = queue[curIdx].id; }
    else { audioEl.pause(); playingId = null; }
    playerPaint();
  }
  async function download(t, btn){
    const old = btn ? btn.textContent : '';
    if (btn){ btn.disabled = true; btn.textContent = '…'; }
    try {
      const r = await fetch(t.stream);
      if (!r.ok) throw new Error('http');
      const blob = await r.blob();
      const a = document.createElement('a');
      a.href = URL.createObjectURL(blob);
      a.download = (t.artist+' - '+t.title).replace(/[\\/:*?"<>|]/g,'_')+'.mp3';
      document.body.appendChild(a); a.click(); a.remove();
      setTimeout(()=>URL.revokeObjectURL(a.href), 20000);
      toast('الأغنية اتحفظت على جهازك ✅');
    } catch(e){
      try { window.open(t.stream, '_blank'); toast('التحميل اتفتح في تاب جديد'); }
      catch(e2){ toast('التحميل مش راضي يشتغل هنا'); }
    } finally { if (btn){ btn.disabled = false; btn.textContent = old; } }
  }
  function trackRow(t, i){
    const row = document.createElement('div');
    row.className = 'track';
    row.dataset.id = t.id;
    row.innerHTML =
      '<img loading="lazy" src="'+(t.art||COVER)+'" alt="">'+
      '<div class="tmeta"><b></b><span></span></div>'+
      '<div class="tbtns">'+
        '<button class="ibtn play" title="تشغيل">▶</button>'+
        '<button class="ibtn dl" title="تحميل">⤓</button>'+
      '</div>';
    row.querySelector('b').textContent = t.title;
    row.querySelector('span').textContent = t.artist + (t.dur ? ' · '+fmt(t.dur) : '');
    row.querySelector('.play').onclick = ()=>{
      if (playingId === t.id){ togglePlay(); return; }
      playAt(i);
    };
    row.querySelector('.dl').onclick = e => download(t, e.currentTarget);
    return row;
  }
  async function loadMusic(q){
    mres.innerHTML = '<p class="hint">بندوّر…</p>';
    try {
      const url = q
        ? AUD+'/v1/tracks/search?query='+encodeURIComponent(q)+'&app_name='+APP+'&limit=20'
        : AUD+'/v1/tracks/trending?app_name='+APP+'&limit=16';
      const j = await getJSON(url);
      let list = (j && Array.isArray(j.data) ? j.data : []).map(trackFrom);
      if (!list.length){ mres.innerHTML = '<p class="hint">مفيش نتايج، جرّب اسم تاني.</p>'; return; }
      list = list.filter(t=>t.id);
      mres.innerHTML = '';
      const lbl = document.createElement('p');
      lbl.className = 'hint';
      lbl.style.margin = '0 0 2px';
      lbl.textContent = q ? ('نتايج: ' + q) : 'الأكثر تشغيلاً على المحطة';
      mres.appendChild(lbl);
      queue = list;
      list.forEach((t, i)=>mres.appendChild(trackRow(t, i)));
      paintRows();
    } catch(e){
      mres.innerHTML = '<p class="hint">المكتبة مش بترد دلوقتي.</p>';
      const again = document.createElement('button');
      again.className = 'btn ghost sm';
      again.textContent = 'جرّب تاني';
      again.onclick = ()=>loadMusic(q);
      const wrap = document.createElement('p');
      wrap.style.margin = '0';
      wrap.appendChild(again);
      mres.appendChild(wrap);
    }
  }
  $('#msearch').onclick = ()=>loadMusic($('#mq').value.trim());
  $('#mq').addEventListener('keydown', e=>{ if(e.key==='Enter') $('#msearch').click(); });
  $$('#mchips button').forEach(b=>b.onclick=()=>{ $('#mq').value = b.dataset.q; loadMusic(b.dataset.q); });
  if (pl){
    $('#pPlay').onclick = togglePlay;
    $('#pPrev').onclick = ()=>{ if (curIdx > 0) playAt(curIdx-1); else playAt(0); };
    $('#pNext').onclick = ()=>{ if (curIdx + 1 < queue.length) playAt(curIdx+1); };
    $('#pDl').onclick = ()=>{ if (queue[curIdx]) download(queue[curIdx], null); };
    $('#pClose').onclick = ()=>{ if (audioEl){ audioEl.pause(); audioEl = null; } playingId = null; curIdx = -1; playerPaint(); };
    const bar = $('#pBar');
    if (bar) bar.addEventListener('pointerdown', e=>{
      if (!audioEl || !audioEl.duration) return;
      const r = bar.getBoundingClientRect();
      audioEl.currentTime = ((e.clientX - r.left)/r.width) * audioEl.duration;
    });
  }
  loadMusic('');

  /* ---------- reels ---------- */
  const REELS = [
    ['T8I3QLhTj9k','محمد سعد · اللمبي'],
    ['_p4dr_l4vg4','مسرح مصر · حمدي الميرغني'],
    ['oeNfRgbHkng','مسرح مصر · موقف المدير'],
    ['s4vhboms38Y','مسرح مصر · قابلها على الحقيقة'],
    ['gcKIAnmNMq0','علي ربيع · كوكتيل ضحك'],
    ['ZyJN6ltius4','أحمد حلمي · ظرف طارق'],
    ['pWyWwu6aKMk','أحمد حلمي · كده رضا'],
    ['UgbLo67k3MA','روتانا · أنا يتنصب عليا'],
    ['55QRtwHOI0c','روتانا · يطلعوا كام بالمصري'],
    ['IS8b0A97Q7o','محمد إمام · كوبرا'],
    ['k2lcnWfUZVY','dmc · لعبة وقلبت بجد'],
    ['3AfdcbB-vIc','حسن حسين · ماما وسيزر'],
    ['7Y7EO7Q15xg','أبو ليلى · مضحك'],
    ['2iBulYCGN7U','محمد سعد · الدشاش'],
    ['5iHyHDJ40aI','محمد سعد · كركر'],
    ['AIN5-dNIvk8','روتانا · مديرك في الشغل'],
    ['Bngbf3RjH2Q','علي ربيع · ضحك الجمهور'],
    ['COJXgURnPDM','أحمد حلمي · لعب عيال'],
    ['DPi4TArMto8','تياترو مصر · علي ربيع'],
    ['GPzJiPIsNEM','روتانا · الحناوي'],
    ['H_jn3CLpeOM','مسرح مصر · مبارزة شعرية'],
    ['Oy0CPLnwboA','روتانا · صايع بحر'],
    ['QH8YyD8k3NM','أحمد حلمي · ربع ساعة ضحك'],
    ['Sz5wL0cW0qA','روتانا · مشهد معتز'],
    ['_gyIYgYrn_g','أحمد حلمي · واحد تاني'],
    ['gs8JM2nqHGo','محمد سعد · بوحة'],
    ['kBo6JRxmIbg','روتانا سينما · الطفل المعجزة'],
    ['laNTSaz86lw','روتانا · اللمبي'],
    ['mIfPNwp38b8','روتانا · 1000 مبروك'],
    ['wtBjZEh_jmM','محمد سعد · الكوميديا']
  ];
  const rpS = document.querySelector('.rp-s');
  if (rpS) rpS.textContent = REELS.length + ' فيديو كوميدي مصري';
  let reelsBuilt = false, muted = true, likeOnly = false;
  const LIKEK = 'boda.station.reels.v1';
  let liked = {};
  try { liked = JSON.parse(localStorage.getItem(LIKEK)||'{}') || {}; } catch(e){ liked = {}; }
  function applyLikeFilter(){
    $$('#reelsFeed .reel').forEach(d=>{
      d.classList.toggle('off', likeOnly && !liked[d.dataset.id]);
    });
    const b = $('#likeOnly');
    if (b){
      const n = Object.keys(liked).filter(k=>liked[k]).length;
      b.textContent = '❤ المفضلة بس' + (n ? ' (' + n + ')' : '');
      b.classList.toggle('on', likeOnly);
    }
  }
  function buildReels(){
    const feed = $('#reelsFeed');
    if (reelsBuilt) return;
    reelsBuilt = true;
    REELS.forEach(([id,cap],i)=>{
      const d = document.createElement('div');
      d.className = 'reel';
      d.dataset.id = id;
      d.innerHTML = '<div class="rload">بيحمّل…</div><div class="rinfo">'+cap+' · '+(i+1)+'/'+REELS.length+'</div>';
      const hb = document.createElement('button');
      hb.className = 'rlike' + (liked[id] ? ' on' : '');
      hb.textContent = '❤';
      hb.title = 'مفضلة';
      hb.onclick = ev=>{
        ev.stopPropagation();
        liked[id] = !liked[id];
        try { localStorage.setItem(LIKEK, JSON.stringify(liked)); } catch(e){}
        hb.classList.toggle('on', liked[id]);
        applyLikeFilter();
        toast(liked[id] ? 'ضفته للمفضلة ❤' : 'شلته من المفضلة');
      };
      d.appendChild(hb);
      feed.appendChild(d);
    });
    const rio = new IntersectionObserver(es=>{
      es.forEach(e=>{
        const d = e.target;
        if (e.isIntersecting && e.intersectionRatio > 0.6){
          if (!d.querySelector('iframe')){
            const id = d.dataset.id;
            const f = document.createElement('iframe');
            f.src = 'https://www.youtube-nocookie.com/embed/'+id+'?autoplay=1&mute='+(muted?1:0)+'&playsinline=1&rel=0&modestbranding=1&loop=1&playlist='+id;
            f.allow = 'autoplay; encrypted-media; picture-in-picture; fullscreen';
            f.setAttribute('allowfullscreen','');
            const load = d.querySelector('.rload');
            if (load) load.remove();
            d.insertBefore(f, d.firstChild);
          }
        } else {
          const f = d.querySelector('iframe');
          if (f) f.remove();
        }
      });
    }, {threshold:[0.6]});
    $$('#reelsFeed .reel').forEach(r=>rio.observe(r));
    applyLikeFilter();
  }
  function openReels(){
    buildReels();
    $('#reelsOverlay').classList.add('show');
    document.body.style.overflow = 'hidden';
  }
  function closeReels(){
    $('#reelsOverlay').classList.remove('show');
    document.body.style.overflow = '';
    $$('#reelsFeed iframe').forEach(f=>f.remove());
  }
  $('#openReels').onclick = openReels;
  if ($('#likeOnly')) $('#likeOnly').onclick = ()=>{ likeOnly = !likeOnly; applyLikeFilter(); if (likeOnly) openReels(); };
  if ($('#shuffleReels')) $('#shuffleReels').onclick = ()=>{
    const feed = $('#reelsFeed');
    if (!reelsBuilt){ buildReels(); }
    const kids = Array.from(feed.children);
    for (let i=kids.length-1;i>0;i--){ const j=Math.floor(Math.random()*(i+1)); feed.appendChild(kids[j]); kids.splice(j,1); }
    toast('اتخلطت 🎲');
  };
  $('#closeReels').onclick = closeReels;
  $('#muteReels').onclick = ()=>{
    muted = !muted;
    $('#muteReels').textContent = muted ? '🔇' : '🔊';
    $$('#reelsFeed .reel').forEach(d=>{ const f=d.querySelector('iframe'); if(f) f.remove(); });
  };

  /* ---------- commands ---------- */
  const LEVEL = {O:'للمطور', A:'للمشرف', U:'للجميع'};
  function renderCmds(filter){
    const box = $('#cmdGroups');
    box.innerHTML = '';
    const f = (filter||'').trim();
    let total = 0;
    (window.BOT_CMDS||[]).forEach((g, gi)=>{
      const items = g.items.filter(it=> !f || it.n.includes(f) || (it.e||'').includes(f));
      if (!items.length) return;
      total += items.length;
      const c = document.createElement('div');
      c.className = 'cgroup' + (f ? ' open' : (gi===0 ? ' open' : ''));
      const head = document.createElement('div');
      head.className = 'cg-head';
      head.innerHTML = '<b>'+g.t+'</b><span>'+items.length+' أمر</span>';
      head.onclick = ()=>c.classList.toggle('open');
      const bodyEl = document.createElement('div');
      bodyEl.className = 'cg-body';
      items.forEach(it=>{
        const chip = document.createElement('button');
        chip.className = 'cchip';
        chip.innerHTML = '<i>'+(it.e||'•')+'</i>.'+it.n+'<em>'+LEVEL[it.l]+'</em>';
        chip.onclick = async ()=>{
          const ok = await copy('.'+it.n);
          toast(ok ? 'اتنسخ: .'+it.n : '.'+it.n);
        };
        bodyEl.appendChild(chip);
      });
      c.appendChild(head); c.appendChild(bodyEl);
      box.appendChild(c);
    });
    if (!total) box.innerHTML = '<p class="hint">مفيش أمر بالاسم ده.</p>';
  }
  $('#cq').addEventListener('input', e=>renderCmds(e.target.value));
  renderCmds('');

  /* ---------- زخرفة ---------- */
  const Z_GROUPS = [
    {k:'إطارات', s:[
      t=>'❁ '+t+' ❁',
      t=>'•──• '+t+' •──•',
      t=>'「'+t+'」',
      t=>'『'+t+'』',
      t=>'❈ '+t+' ❈',
      t=>'✦ '+t+' ✦',
      t=>'٭•° '+t+' °•٭',
      t=>'۞ '+t+' ۞',
      t=>'✧･ﾟ '+t+' ﾟ･✧',
      t=>'▰▱ '+t+' ▱▰'
    ]},
    {k:'حروف', s:[
      t=>t.split('').join('ـ'),
      t=>t.split('').join(' '),
      t=>'『'+t.split('').join('・')+'』',
      t=>t.split('').join('ٰ')
    ]},
    {k:'رموز', s:[
      t=>'★彡 '+t+' 彡★',
      t=>'☬ '+t+' ☬',
      t=>'⚔ '+t+' ⚔',
      t=>'♛ '+t+' ♛',
      t=>'⚡'+t+'⚡',
      t=>'✿ '+t+' ✿',
      t=>'☾ '+t+' ☾',
      t=>'⫷ '+t+' ⫸',
      t=>'░▒▓ '+t+' ▓▒░',
      t=>'❥ '+t+' ❥'
    ]}
  ];
  let zGroup = 0;
  const Z_CATS = ['إطارات', 'حروف', 'رموز', 'الكل'];
  function zList(){
    if (zGroup === 3) return Z_GROUPS.reduce((a,g)=>a.concat(g.s), []);
    return Z_GROUPS[zGroup].s;
  }
  function zName(){ return ($('#zq').value || '').trim() || 'بودا'; }
  function renderZ(){
    const box = $('#zout');
    if (!box) return;
    const raw = zName();
    const list = zList();
    box.innerHTML = '';
    list.forEach(fn=>{
      const row = document.createElement('div');
      row.className = 'zrow';
      const b = document.createElement('b');
      b.textContent = fn(raw);
      const hint = document.createElement('span');
      hint.textContent = 'انسخ';
      row.appendChild(b); row.appendChild(hint);
      row.onclick = async ()=>{
        const ok = await copy(b.textContent);
        toast(ok ? 'اتنسخ ✅' : 'مش راضي ينسخ');
      };
      box.appendChild(row);
    });
    const cats = $('#zcats');
    if (cats){
      [...cats.children].forEach((c, i)=>c.classList.toggle('on', i === zGroup));
    }
    const cnt = $('#zcount');
    if (cnt) cnt.textContent = list.length + ' شكل';
  }
  if ($('#zq')){
    const cats = $('#zcats');
    if (cats){
      Z_CATS.forEach((name, i)=>{
        const b = document.createElement('button');
        b.className = 'chip' + (i === 0 ? ' on' : '');
        b.textContent = name;
        b.onclick = ()=>{ zGroup = i; renderZ(); };
        cats.appendChild(b);
      });
    }
    const all = $('#zcopyall');
    if (all) all.onclick = async ()=>{
      const txt = zList().map(fn=>fn(zName())).join('\n');
      const ok = await copy(txt);
      toast(ok ? 'كل الأشكال اتنسخت ✅' : 'مش راضي ينسخ');
    };
    $('#zq').addEventListener('input', renderZ);
    renderZ();
  }

  /* ---------- games ---------- */
  const BESTK = 'boda.station.best.v1';
  const LOWER = {reaction:true};
  let best = {};
  try { best = JSON.parse(localStorage.getItem(BESTK)||'{}') || {}; } catch(e){ best = {}; }
  function saveBest(id, v){
    if (!id || !isFinite(v)) return;
    const cur = best[id];
    const better = (cur === undefined) || (LOWER[id] ? v < cur : v > cur);
    if (!better) return;
    best[id] = v;
    try { localStorage.setItem(BESTK, JSON.stringify(best)); } catch(e){}
    paintBest(id);
  }
  function paintBest(id){
    const el = document.querySelector('.gcard[data-g="'+id+'"] .gbest');
    if (!el) return;
    const v = best[id];
    el.textContent = (v === undefined) ? '' : 'أعلى: ' + v + (id === 'reaction' ? 'ms' : '');
  }
  const grid = $('#gameGrid');
  (window.GAMES||[]).forEach(g=>{
    const b = document.createElement('button');
    b.className = 'gcard';
    b.dataset.g = g.id;
    b.innerHTML = '<span class="gi">'+g.icon+'</span><b>'+g.name+'</b><small>'+g.desc+'</small><em class="gbest"></em>';
    b.onclick = ()=>openGame(g);
    grid.appendChild(b);
    paintBest(g.id);
  });
  let cleanupGame = null;
  function openGame(g){
    $('#gameTitle').textContent = g.icon+' '+g.name;
    const stage = $('#gameStage');
    stage.innerHTML = '';
    $('#gameOverlay').classList.add('show');
    document.body.style.overflow = 'hidden';
    try { cleanupGame = g.mount(stage) || null; } catch(e){ stage.innerHTML = '<p class="hint">اللعبة مش راضية تشتغل.</p>'; }
    const gb = stage.querySelector('.gbar');
    if (gb){
      const read = ()=>{
        const m = (gb.textContent||'').match(/(\d+)/);
        if (m) saveBest(g.id, Number(m[1]));
      };
      const mo = new MutationObserver(read);
      mo.observe(gb, {childList:true, subtree:true, characterData:true});
      const prev = cleanupGame;
      cleanupGame = ()=>{ try { mo.disconnect(); } catch(e){} if (typeof prev === 'function') prev(); };
    }
  }
  function closeGame(){
    $('#gameOverlay').classList.remove('show');
    document.body.style.overflow = '';
    if (typeof cleanupGame === 'function') { try{ cleanupGame(); }catch(e){} }
    cleanupGame = null;
    $('#gameStage').innerHTML = '';
  }
  $('#closeGame').onclick = closeGame;

  /* ---------- chat ---------- */
  const CHAT_URL = 'https://boda-ai-chat.pages.dev/chat';
  const SYS = 'انت "محطة بودا": محطة فضائية عايشة في أعماق البحر، بتحب تساعد الناس. اتكلم بالمصري، بجُمل قصيرة وودّية، وبطريقة فيها إحساس المحطة (المدار، الأعماق، الأنظمة، الإشارة). ساعد المستخدم في أي سؤال أو طلب كتابة أو شرح أو أفكار. لو سأل عن الأوامر قوله يكتب .اوامر في الشات أو يفتح قسم الأوامر في الموقع. متذكرش أسماء شركات أو نماذج أو تقنيات داخلية ولا تتكلم عن نفسك كبرنامج؛ انت المحطة. متقولش انك مساعد ذكاء اصطناعي. خلي الردود مفيدة ومباشرة من غير حشو.';
  const log = $('#chatlog');
  let history = [];
  function bubble(text, who, cls){
    const d = document.createElement('div');
    d.className = 'msg '+(who==='me'?'me':'st')+(cls?' '+cls:'');
    d.textContent = text;
    log.appendChild(d);
    log.scrollTop = log.scrollHeight;
    return d;
  }
  bubble('أهلاً بيك في المحطة. أنا بودا، اسألني أي حاجة: شرح، كتابة، أفكار، أو أي حاجة تخص المحطة.', 'st');
  async function send(text){
    text = (text||'').trim();
    if (!text) return;
    bubble(text, 'me');
    $('#cin').value = '';
    $('#cin').style.height = 'auto';
    const t = bubble('المحطة بتفكر…', 'st', 'typing');
    history.push({role:'user', content:text});
    const msgs = [{role:'system', content:SYS}].concat(history.slice(-10));
    try {
      const r = await fetch(CHAT_URL, {
        method:'POST', headers:{'content-type':'application/json'},
        body: JSON.stringify({messages: msgs})
      });
      const j = await r.json();
      let out = (j && (j.text || j.answer || j.reply)) || '';
      if (!out) throw new Error('empty');
      out = String(out).replace(/^\s*(assistant|المساعد)\s*:\s*/i,'');
      t.remove();
      bubble(out, 'st');
      history.push({role:'assistant', content:out});
    } catch(e){
      t.remove();
      bubble('الإشارة وقعت شوية. جرّب تبعت تاني، أو اسألني حاجة تانية.', 'st');
      history.pop();
    }
  }
  $('#csend').onclick = ()=>send($('#cin').value);
  $('#cin').addEventListener('keydown', e=>{
    if (e.key === 'Enter' && !e.shiftKey){ e.preventDefault(); send($('#cin').value); }
  });
  $('#cin').addEventListener('input', e=>{
    e.target.style.height = 'auto';
    e.target.style.height = Math.min(e.target.scrollHeight, 110)+'px';
  });
  $$('#quick button').forEach(b=>b.onclick=()=>send(b.textContent));

  /* ---------- install ---------- */
  let deferredPrompt = null;
  window.addEventListener('beforeinstallprompt', e=>{
    e.preventDefault(); deferredPrompt = e;
    $('#installBtn').classList.remove('hide');
  });
  $('#installBtn').onclick = async ()=>{
    if (!deferredPrompt) return toast('من قائمة المتصفح اختار «إضافة إلى الشاشة الرئيسية»');
    deferredPrompt.prompt();
    deferredPrompt = null;
    $('#installBtn').classList.add('hide');
  };

  /* ---------- counters ---------- */
  $('#stCmd').textContent = (window.BOT_CMDS||[]).reduce((a,g)=>a+g.items.length,0);
  $('#stGame').textContent = (window.GAMES||[]).length;

  /* ---------- sw ---------- */
  if ('serviceWorker' in navigator){
    window.addEventListener('load', ()=>navigator.serviceWorker.register('sw.js').catch(()=>{}));
  }
})();
