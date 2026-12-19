/* العاب المحطة */
(function(){
  const el = (t,c,h)=>{const e=document.createElement(t); if(c)e.className=c; if(h!=null)e.innerHTML=h; return e;};
  const rnd=(a,b)=>a+Math.random()*(b-a);
  const cssVar=n=>getComputedStyle(document.body).getPropertyValue(n).trim()||'#38e8ff';

  function panel(root,title,desc){
    const p=el('div','gpanel');
    if(title)p.appendChild(el('h3',null,title));
    if(desc)p.appendChild(el('p',null,desc));
    root.appendChild(p); return p;
  }
  function bar(root){ const b=el('div','gbar'); root.appendChild(b); return {b,set(h){b.innerHTML=h;}}; }
  function canvasGame(root,w,h){
    const c=el('canvas','gc'); const dpr=Math.min(window.devicePixelRatio||1,2);
    c.width=w*dpr; c.height=h*dpr; c.style.height='auto';
    root.appendChild(c);
    const ctx=c.getContext('2d'); ctx.scale(dpr,dpr);
    return {c,ctx,w,h};
  }

  /* 1 فقاعات الأعماق */
  function bubbles(root){
    const p=panel(root,'فقاعات الأعماق','اضرب الفقاعات قبل ما تطلع. عندك ٣٠ ثانية.');
    const ui=bar(root); let score=0,time=30,bubbles=[],raf,over=false;
    const {c,ctx,w,h}=canvasGame(root,340,460);
    const spawn=()=>bubbles.push({x:rnd(28,w-28),y:h+20,r:rnd(14,30),v:rnd(0.7,2.1)});
    const tick=setInterval(spawn,520);
    function draw(){
      if(over)return;
      ctx.clearRect(0,0,w,h);
      const g=ctx.createLinearGradient(0,0,0,h); g.addColorStop(0,'#02121a'); g.addColorStop(1,'#021018');
      ctx.fillStyle=g; ctx.fillRect(0,0,w,h);
      bubbles.forEach(b=>{
        b.y-=b.v;
        const gr=ctx.createRadialGradient(b.x-b.r*.3,b.y-b.r*.3,1,b.x,b.y,b.r);
        gr.addColorStop(0,'rgba(255,255,255,.85)'); gr.addColorStop(1,'rgba(25,211,197,.25)');
        ctx.beginPath(); ctx.arc(b.x,b.y,b.r,0,7); ctx.fillStyle=gr; ctx.fill();
        ctx.strokeStyle='rgba(122,255,209,.7)'; ctx.stroke();
      });
      bubbles=bubbles.filter(b=>b.y>-40);
      raf=requestAnimationFrame(draw);
    }
    function hit(ev){
      const r=c.getBoundingClientRect(); const pt=ev.touches?ev.touches[0]:ev;
      const x=(pt.clientX-r.left)*(w/r.width), y=(pt.clientY-r.top)*(h/r.height);
      for(let i=bubbles.length-1;i>=0;i--){
        const b=bubbles[i];
        if(Math.hypot(b.x-x,b.y-y)<b.r+10){ score++; bubbles.splice(i,1); ui.set('النقط: <b>'+score+'</b> · الوقت: <b>'+time+'</b>'); break; }
      }
    }
    c.addEventListener('pointerdown',hit);
    const t=setInterval(()=>{
      time--; ui.set('النقط: <b>'+score+'</b> · الوقت: <b>'+time+'</b>');
      if(time<=0){
        over=true; clearInterval(t); clearInterval(tick); cancelAnimationFrame(raf);
        p.appendChild(el('p',null,'خلصت! نقطك: <b style="color:var(--a1)">'+score+'</b>'));
        const a=el('button','btn primary sm','العب تاني'); a.onclick=()=>{root.innerHTML='';bubbles(root);}; p.appendChild(a);
      }
    },1000);
    ui.set('النقط: <b>0</b> · الوقت: <b>30</b>'); draw();
    return ()=>{over=true;clearInterval(t);clearInterval(tick);cancelAnimationFrame(raf);};
  }

  /* 2 صاروخ المدار */
  function rocket(root){
    const p=panel(root,'صاروخ المدار','حرّك الصاروخ بإصبعك واهرب من الصخور.');
    const ui=bar(root); let score=0,over=false,raf,rocks=[],ship={x:170,y:390,vx:0};
    const {c,ctx,w,h}=canvasGame(root,340,460);
    function draw(){
      if(over)return;
      ctx.fillStyle='#04060d'; ctx.fillRect(0,0,w,h);
      ctx.fillStyle='rgba(255,255,255,.35)';
      for(let i=0;i<40;i++) ctx.fillRect((i*97+score*3)%w,(i*61+score*7)%h,1.6,1.6);
      if(Math.random()<0.035) rocks.push({x:rnd(20,w-20),y:-20,r:rnd(11,20),v:rnd(1.9,3.6)+score*0.02});
      rocks.forEach(r=>{
        r.y+=r.v;
        ctx.beginPath(); ctx.arc(r.x,r.y,r.r,0,7); ctx.fillStyle='#4b3a52'; ctx.fill();
        ctx.strokeStyle='rgba(255,45,85,.7)'; ctx.stroke();
        if(Math.hypot(r.x-ship.x,r.y-ship.y)<r.r+11) over=true;
      });
      rocks=rocks.filter(r=>r.y<h+30);
      ship.x+=(ship.vx-ship.x)*0.18; ship.x=Math.max(16,Math.min(w-16,ship.x));
      ctx.beginPath(); ctx.moveTo(ship.x,ship.y-16); ctx.lineTo(ship.x-11,ship.y+12); ctx.lineTo(ship.x+11,ship.y+12); ctx.closePath();
      ctx.fillStyle=cssVar('--a1'); ctx.fill();
      ctx.fillStyle=cssVar('--a3'); ctx.fillRect(ship.x-3,ship.y+12,6,10);
      score++; ui.set('المسافة: <b>'+Math.floor(score/6)+'</b> م');
      if(over){
        cancelAnimationFrame(raf);
        p.appendChild(el('p',null,'ارتطمت! وصلت <b style="color:var(--a1)">'+Math.floor(score/6)+'</b> متر'));
        const b=el('button','btn primary sm','حاول تاني'); b.onclick=()=>{root.innerHTML='';rocket(root);}; p.appendChild(b);
        return;
      }
      raf=requestAnimationFrame(draw);
    }
    const move=ev=>{ const r=c.getBoundingClientRect(); const pt=ev.touches?ev.touches[0]:ev; ship.vx=(pt.clientX-r.left)*(w/r.width); };
    c.addEventListener('pointermove',move); c.addEventListener('pointerdown',move);
    ui.set('المسافة: <b>0</b> م'); draw();
    return ()=>{over=true;cancelAnimationFrame(raf);};
  }

  /* 3 سمكة وقرش */
  function shark(root){
    const p=panel(root,'سمكة وقرش','اجمع الأسماك الصغيرة واهرب من القرش.');
    const ui=bar(root); let score=0,lives=3,over=false,raf,items=[],sx=170,dir=0;
    const {c,ctx,w,h}=canvasGame(root,340,460);
    function draw(){
      if(over)return;
      ctx.fillStyle='#02121a'; ctx.fillRect(0,0,w,h);
      if(Math.random()<0.05) items.push({x:rnd(20,w-20),y:-15,good:Math.random()>0.42,r:rnd(7,13),v:rnd(1.4,2.6)});
      items.forEach(it=>{
        it.y+=it.v;
        ctx.beginPath(); ctx.arc(it.x,it.y,it.r,0,7);
        ctx.fillStyle=it.good?'#7affd1':'#ff2d55'; ctx.fill();
        if(Math.abs(it.x-sx)<16&&it.y>h-46&&it.y<h-8){ if(it.good) score+=10; else lives--; it.y=h+99; }
      });
      items=items.filter(i=>i.y<h+40);
      sx+=(dir-sx)*0.2;
      ctx.beginPath(); ctx.ellipse(sx,h-26,17,11,0,0,7); ctx.fillStyle=cssVar('--a1'); ctx.fill();
      ctx.beginPath(); ctx.moveTo(sx+15,h-26); ctx.lineTo(sx+27,h-33); ctx.lineTo(sx+27,h-19); ctx.closePath(); ctx.fill();
      ui.set('النقط: <b>'+score+'</b> · القلوب: <b>'+'❤'.repeat(Math.max(0,lives))+'</b>');
      if(lives<=0||score>=300){
        over=true; cancelAnimationFrame(raf);
        p.appendChild(el('p',null,score>=300?'كسبت! المحطة فخورة بيك':'خلصت القلوب! نقطك: <b>'+score+'</b>'));
        const b=el('button','btn primary sm','العب تاني'); b.onclick=()=>{root.innerHTML='';shark(root);}; p.appendChild(b);
        return;
      }
      raf=requestAnimationFrame(draw);
    }
    const move=ev=>{ const r=c.getBoundingClientRect(); const pt=ev.touches?ev.touches[0]:ev; dir=(pt.clientX-r.left)*(w/r.width); };
    c.addEventListener('pointermove',move); c.addEventListener('pointerdown',move);
    ui.set('النقط: <b>0</b> · القلوب: <b>❤❤❤</b>'); draw();
    return ()=>{over=true;cancelAnimationFrame(raf);};
  }

  /* 4 2048 */
  function g2048(root){
    const p=panel(root,'2048 بحري','اسحب أو استخدم الأسهم لتجميع الأرقام.');
    const ui=bar(root);
    let g=Array.from({length:16},()=>0), dead=false;
    const grid=el('div','grid2048'); p.appendChild(grid);
    const colors={0:'rgba(255,255,255,.05)',2:'#7affd1',4:'#38e8ff',8:'#2f7dff',16:'#7a5cff',32:'#ff2d55',64:'#ff6b3d',128:'#ffd166',256:'#ff8a9b',512:'#a0ffdd',1024:'#c4b5fd',2048:'#ffffff'};
    function add(){
      const empty=g.map((v,i)=>v===0?i:-1).filter(i=>i>=0);
      if(!empty.length)return;
      g[empty[Math.floor(Math.random()*empty.length)]]=Math.random()<0.9?2:4;
    }
    function render(){
      grid.innerHTML='';
      g.forEach(v=>{
        const d=el('div',null,v||'');
        d.style.background=colors[v]||'#fff';
        d.style.color='#04060b';
        d.style.fontSize=v>999?'14px':v>99?'17px':'19px';
        grid.appendChild(d);
      });
      ui.set('أعلى رقم: <b>'+Math.max.apply(null,g)+'</b>');
    }
    function slide(row){
      const a=row.filter(v=>v);
      for(let i=0;i<a.length-1;i++) if(a[i]===a[i+1]){ a[i]*=2; a.splice(i+1,1); }
      while(a.length<4) a.push(0);
      return a;
    }
    function move(dr){
      if(dead)return;
      const before=g.join(',');
      for(let i=0;i<4;i++){
        let line;
        if(dr==='left') line=[0,1,2,3].map(j=>g[i*4+j]);
        if(dr==='right') line=[3,2,1,0].map(j=>g[i*4+j]);
        if(dr==='up') line=[0,1,2,3].map(j=>g[j*4+i]);
        if(dr==='down') line=[3,2,1,0].map(j=>g[j*4+i]);
        line=slide(line);
        if(dr==='right') line.reverse();
        if(dr==='down') line.reverse();
        line.forEach((v,k)=>{ if(dr==='left'||dr==='right') g[i*4+k]=v; else g[k*4+i]=v; });
      }
      if(g.join(',')!==before){ add(); render(); }
      if(g.indexOf(2048)>=0){ dead=true; ui.set('وصلت 2048! 🎉'); }
    }
    add(); add(); render();
    const onKey=e=>{
      const map={ArrowLeft:'left',ArrowRight:'right',ArrowUp:'up',ArrowDown:'down'};
      if(map[e.key]){ e.preventDefault(); move(map[e.key]); }
    };
    document.addEventListener('keydown',onKey);
    let sx0=0,sy0=0;
    grid.addEventListener('pointerdown',e=>{sx0=e.clientX;sy0=e.clientY;});
    grid.addEventListener('pointerup',e=>{
      const dx=e.clientX-sx0, dy=e.clientY-sy0;
      if(Math.max(Math.abs(dx),Math.abs(dy))<24)return;
      move(Math.abs(dx)>Math.abs(dy)?(dx>0?'right':'left'):(dy>0?'down':'up'));
    });
    const again=el('button','btn ghost sm','لعبة جديدة'); again.style.marginTop='12px';
    again.onclick=()=>{ g=Array.from({length:16},()=>0); dead=false; add(); add(); render(); };
    p.appendChild(again);
    return ()=>document.removeEventListener('keydown',onKey);
  }

  /* 5 الذاكرة */
  function memory(root){
    const p=panel(root,'لعبة الذاكرة','افتح كرتين متشابهتين. عندك ١٨ حركة.');
    const ui=bar(root);
    const icons=['🚀','🐙','🩸','🌊','🛰️','🐟','⭐','🔱'];
    let deck=[...icons,...icons].sort(()=>Math.random()-0.5).map(i=>({i,up:false,done:false}));
    let open=[], moves=18, lock=false;
    const grid=el('div','memgrid'); p.appendChild(grid);
    function render(){
      grid.innerHTML='';
      deck.forEach((cd,idx)=>{
        const b=el('button',(cd.up||cd.done)?'up':null,cd.i);
        b.onclick=()=>flip(idx);
        grid.appendChild(b);
      });
      ui.set('الحركات: <b>'+moves+'</b> · خلصت: <b>'+(deck.filter(d=>d.done).length/2)+'</b>/8');
    }
    function flip(i){
      if(lock||deck[i].up||deck[i].done)return;
      deck[i].up=true; open.push(i); render();
      if(open.length===2){
        lock=true;
        const a=open[0],b=open[1];
        if(deck[a].i===deck[b].i){
          deck[a].done=deck[b].done=true; open=[]; lock=false; render();
          if(deck.every(d=>d.done)) p.appendChild(el('p',null,'خلصتها! 🎉'));
        } else {
          moves--; render();
          setTimeout(()=>{
            deck[a].up=deck[b].up=false; open=[]; lock=false; render();
            if(moves<=0) p.appendChild(el('p',null,'خلصت الحركات! العب تاني.'));
          },650);
        }
      }
    }
    render();
    const b=el('button','btn primary sm','العب تاني'); b.style.marginTop='12px';
    b.onclick=()=>{root.innerHTML='';memory(root);}; p.appendChild(b);
  }

  /* 6 تيك تاك تو */
  function ttt(root){
    const p=panel(root,'تيك تاك تو','انت ✦ والمحطة ◈. المحطة بتحاول تكسب.');
    const ui=bar(root);
    let b=Array(9).fill(''), over=false;
    const grid=el('div','ttt'); p.appendChild(grid);
    const lines=[[0,1,2],[3,4,5],[6,7,8],[0,3,6],[1,4,7],[2,5,8],[0,4,8],[2,4,6]];
    const win=x=>lines.some(l=>l.every(i=>b[i]===x));
    const full=()=>b.every(v=>v);
    function render(){
      grid.innerHTML='';
      b.forEach((v,i)=>{
        const btn=el('button',null,v==='X'?'✦':v==='O'?'◈':'');
        btn.onclick=()=>play(i); grid.appendChild(btn);
      });
    }
    function ai(){
      for(const l of lines){ const vals=l.map(i=>b[i]); if(vals.filter(v=>v==='O').length===2&&vals.indexOf('')>=0){ b[l[vals.indexOf('')]]='O'; return; } }
      for(const l of lines){ const vals=l.map(i=>b[i]); if(vals.filter(v=>v==='X').length===2&&vals.indexOf('')>=0){ b[l[vals.indexOf('')]]='O'; return; } }
      if(!b[4]){ b[4]='O'; return; }
      const free=b.map((v,i)=>v?null:i).filter(i=>i!==null);
      b[free[Math.floor(Math.random()*free.length)]]='O';
    }
    function play(i){
      if(over||b[i])return;
      b[i]='X';
      if(win('X')){ over=true; render(); ui.set('كسبت! 🎉'); return; }
      if(full()){ over=true; render(); ui.set('تعادل'); return; }
      ai(); render();
      if(win('O')){ over=true; ui.set('المحطة كسبت ◈'); return; }
      if(full()){ over=true; ui.set('تعادل'); }
    }
    render(); ui.set('دورك ✦');
    const again=el('button','btn primary sm','لعبة جديدة'); again.style.marginTop='12px';
    again.onclick=()=>{root.innerHTML='';ttt(root);}; p.appendChild(again);
  }

  /* 7 اختبار */
  function quiz(root){
    const p=panel(root,'اختبار المحطة','١٠ أسئلة عن الفضاء والبحر والدم.');
    const ui=bar(root);
    const base=[
      ['إيه أكبر محيط في العالم؟','المحيط الهادي','المحيط الأطلسي','المحيط الهندي'],
      ['كم يستغرق ضوء الشمس للوصول للأرض؟','٨ دقايق تقريباً','ثانية واحدة','ساعة'],
      ['إيه أعمق نقطة في البحر؟','تشالنجر ديب','البحر الأحمر','خليج المكسيك'],
      ['أنهي كوكب ليه أطول يوم؟','الزهرة','المريخ','عطارد'],
      ['الدم بيبقى غامق ليه؟','نقص الأكسجين','زيادة الماء','البروتين'],
      ['أول طبقة في الغلاف الجوي؟','التروبوسفير','الستراتوسفير','الأيونوسفير'],
      ['القرش بيتنفس بـ؟','الخياشيم','الرئة','الجلد'],
      ['إيه اللي بيدور حوالين الأرض؟','القمر','المشتري','زحل'],
      ['ضغط الماء بيزيد كل كام متر؟','كل ١٠ متر','كل ١٠٠ متر','كل متر'],
      ['أكبر حيوان على الأرض؟','الحوت الأزرق','الفيل','القرش الأبيض']
    ].map(q=>({q:q[0],opts:[q[1],q[2],q[3]].sort(()=>Math.random()-0.5),a:q[1]}));
    let idx=0, score=0;
    function render(){
      p.querySelectorAll('.qwrap').forEach(n=>n.remove());
      if(idx>=base.length){
        p.appendChild(el('p','qwrap','خلصت! نقطك <b style="color:var(--a1)">'+score+'</b> من ١٠'));
        const b=el('button','btn primary sm','العب تاني'); b.style.marginTop='10px';
        b.onclick=()=>{root.innerHTML='';quiz(root);}; p.appendChild(b);
        return;
      }
      const q=base[idx];
      const wrap=el('div','qwrap');
      wrap.appendChild(el('p',null,'<b>سؤال '+(idx+1)+'/'+base.length+'</b> · '+q.q));
      q.opts.forEach(o=>{
        const btn=el('button','quizopt',o);
        btn.onclick=()=>{
          if(o===q.a){ score++; btn.classList.add('good'); } else btn.classList.add('bad');
          wrap.querySelectorAll('button').forEach(x=>x.disabled=true);
          setTimeout(()=>{ idx++; render(); },500);
        };
        wrap.appendChild(btn);
      });
      p.appendChild(wrap);
      ui.set('النقط: <b>'+score+'</b>');
    }
    render();
  }

  /* 8 ردة الفعل */
  function reaction(root){
    const p=panel(root,'ردة الفعل','استنى اللون يبقى أخضر واضغط بأسرع ما يمكن.');
    const ui=bar(root);
    const box=el('div','rxbox','اضغط عشان تبدأ');
    box.style.background='rgba(255,255,255,.05)';
    p.appendChild(box);
    let state='idle', t0=0, timer;
    box.onclick=()=>{
      if(state==='idle'){
        state='wait'; box.textContent='استنى…'; box.style.background='rgba(255,45,85,.18)';
        timer=setTimeout(()=>{ state='go'; box.textContent='اضغط دلوقتي!'; box.style.background='rgba(122,255,209,.35)'; t0=performance.now(); }, rnd(1200,4200));
      } else if(state==='wait'){
        clearTimeout(timer); state='idle'; box.textContent='بدري! اضغط تبدأ من جديد'; box.style.background='rgba(255,255,255,.05)';
      } else if(state==='go'){
        const ms=Math.round(performance.now()-t0);
        state='idle'; box.textContent='زمنك: '+ms+' مللي ثانية'; box.style.background='rgba(56,232,255,.18)';
        ui.set('أحسن زمن: <b>'+ms+'</b> ms');
      }
    };
    return ()=>clearTimeout(timer);
  }

  /* 9 حجر ورقة مقص */
  function rps(root){
    const p=panel(root,'حجر ورقة مقص','العب ضد المحطة.');
    const ui=bar(root);
    const out=el('p',null,'اختار سلاحك:');
    p.appendChild(out);
    let w=0,l=0,d=0;
    const names={rock:'حجر ✊',paper:'ورق ✋',scissors:'مقص ✌'};
    ['rock','paper','scissors'].forEach(k=>{
      const b=el('button','quizopt',names[k]);
      b.onclick=()=>{
        const ai=['rock','paper','scissors'][Math.floor(Math.random()*3)];
        let res;
        if(ai===k){ d++; res='تعادل'; }
        else if((k==='rock'&&ai==='scissors')||(k==='paper'&&ai==='rock')||(k==='scissors'&&ai==='paper')){ w++; res='كسبت!'; }
        else { l++; res='المحطة كسبت'; }
        out.innerHTML='انت '+names[k]+' · المحطة '+names[ai]+' → <b style="color:var(--a1)">'+res+'</b>';
        ui.set('فوز: <b>'+w+'</b> · تعادل: <b>'+d+'</b> · خسارة: <b>'+l+'</b>');
      };
      p.appendChild(b);
    });
  }

  /* 10 حاسبة سريعة */
  function math(root){
    const p=panel(root,'حاسبة سريعة','جاوب ١٢ سؤال حسابي في أقل وقت.');
    const ui=bar(root);
    let n=0, right=0, start=Date.now();
    const q=el('h3',null,'');
    const inp=el('input','inp'); inp.type='number'; inp.inputMode='numeric'; inp.placeholder='الإجابة';
    inp.style.maxWidth='220px'; inp.style.margin='10px auto'; inp.style.display='block';
    const fb=el('p',null,'');
    p.appendChild(q); p.appendChild(inp); p.appendChild(fb);
    let a=0,b=0,op='+';
    function next(){
      if(n>=12){
        const secs=Math.round((Date.now()-start)/1000);
        q.textContent='خلصت!';
        fb.innerHTML='صح: <b style="color:var(--a1)">'+right+'</b>/12 · الوقت: <b>'+secs+'</b> ثانية';
        inp.style.display='none';
        return;
      }
      a=Math.floor(rnd(2,20)); b=Math.floor(rnd(2,15)); op=Math.random()<0.5?'+':'-';
      q.textContent=a+' '+op+' '+b+' = ?';
      inp.value=''; inp.focus();
    }
    inp.addEventListener('keydown',e=>{
      if(e.key!=='Enter')return;
      const val=Number(inp.value);
      if(val===(op==='+'?a+b:a-b)) right++;
      else fb.textContent='غلط، الإجابة '+(op==='+'?a+b:a-b);
      n++; ui.set('السؤال <b>'+n+'</b>/12'); next();
    });
    ui.set('السؤال <b>0</b>/12'); next();
  }

  window.GAMES=[
    {id:'bubbles',icon:'🫧',name:'فقاعات الأعماق',desc:'اضرب أكبر عدد في ٣٠ ثانية',mount:bubbles},
    {id:'rocket',icon:'🚀',name:'صاروخ المدار',desc:'اهرب من الصخور',mount:rocket},
    {id:'shark',icon:'🦈',name:'سمكة وقرش',desc:'اجمع واهرب',mount:shark},
    {id:'2048',icon:'🔢',name:'2048 بحري',desc:'اسحب وجمّع',mount:g2048},
    {id:'memory',icon:'🧠',name:'لعبة الذاكرة',desc:'افتح الكروت المتشابهة',mount:memory},
    {id:'ttt',icon:'✖',name:'تيك تاك تو',desc:'ضد المحطة',mount:ttt},
    {id:'quiz',icon:'❓',name:'اختبار المحطة',desc:'١٠ أسئلة',mount:quiz},
    {id:'reaction',icon:'⚡',name:'ردة الفعل',desc:'أسرع ضغطة',mount:reaction},
    {id:'rps',icon:'✌',name:'حجر ورقة مقص',desc:'العب ضد المحطة',mount:rps},
    {id:'math',icon:'➗',name:'حاسبة سريعة',desc:'١٢ سؤال',mount:math}
  ];
})();
