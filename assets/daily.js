/* 𝐵𝑜𝑑𝑎 STATION — daily puzzle */
(function(){
  const box = document.getElementById('dailyBox');
  if (!box) return;
  const Q = [
    {q:'حاجة كل ما تاخد منها كبرت. إيه هي؟', a:['حفرة','حفره','الحفرة'], h:'افتكر الأرض اللي بتتشال.'},
    {q:'بيمشي بلا رجلين وبيعيط بلا عينين. مين ده؟', a:['سحاب','سحابة','السحاب'], h:'بتلاقيه في السما قبل المطر.'},
    {q:'له سنان كتير وما بيعضش. إيه هو؟', a:['مشط','المشط'], h:'بتمشط بيه شعرك.'},
    {q:'كل ما مشى خطوة شال بيته معاه. مين؟', a:['سلحفاة','السلحفاة','حلزون','الحلزون'], h:'بطيء وبيشيل بيته.'},
    {q:'أخضر في الأرض، أسود في السوق، أحمر في البيت. إيه ده؟', a:['شاي','الشاي','شاى'], h:'بنتشربه سخن.'},
    {q:'له عين واحدة وما بيشوفش. إيه هو؟', a:['إبرة','ابرة','الإبرة'], h:'بتخيط بيها.'},
    {q:'بياكل ولا بيشبع أبداً. مين؟', a:['نار','النار'], h:'لو قربت منها هتولّع.'},
    {q:'بيتكلم من غير لسان وبيسمع من غير ودان. إيه ده؟', a:['تليفون','التليفون','هاتف','الهاتف'], h:'في جيبك.'},
    {q:'بيت ملهوش أبواب ولا شبابيك، ولو كسرته ميقدرش يتصلح. إيه هو؟', a:['بيضة','البيضة','بيضه'], h:'الدجاجة بتحطه.'},
    {q:'بيغرق في المية وما بيتبلش. إيه هو؟', a:['نور','النور','ضوء','الضوء'], h:'بيغرق كل حاجة وهو مش بيتبل.'},
    {q:'كل ما تاخد منه كبر، وبيزيد لما تحط فيه مية. إيه هو؟', a:['بئر','البئر','بير'], h:'في الصحراء بيدوروا عليه.'},
    {q:'عنده أوراق كتير وما بيزرعش. إيه ده؟', a:['كتاب','الكتاب'], h:'بتقرا فيه.'},
    {q:'بيتشوف في المية وما بيتبلش، وفي السما وقت المطر. إيه ده؟', a:['قوس قزح','قزح'], h:'سبع ألوان.'},
    {q:'بيعدي النهر وهو ناشف. مين؟', a:['كوبري','الكوبري','جسر','الجسر'], h:'العربيات بتمشي عليه.'},
    {q:'بينور من غير شمعة، وبيطفي من غير مية. إيه هو؟', a:['كهربا','الكهربا','كهرباء','لمبة','اللمبة'], h:'في البيت.'},
    {q:'في السما بيلف حوالينا كل يوم وما بيتعبش. إيه ده؟', a:['قمر','القمر'], h:'بيظهر بالليل.'},
    {q:'لو كسرته ما بيتصلحش، ولو بنيته ما بيتشالش. إيه ده؟', a:['وعد','الوعد','كلمة','الكلمة'], h:'بتقوله لبنت الناس.'},
    {q:'بيشيل أتنين وما بيشيل واحد. إيه ده؟', a:['الشبشب','شبشب','الحزام'], h:'في رجلك.'},
    {q:'كل ما تاخد منه، كل ما كبر، ولو حاولت تمسكه بيضيع. إيه ده؟', a:['وقت','الوقت'], h:'بتقيسه بالساعة.'},
    {q:'بيدخل المية وما بيدوب، وبيكسر الحجر من غير مطرقة. إيه ده؟', a:['مية','ماء','المية'], h:'بتشربه كل يوم.'}
  ];
  const KEY = 'boda.station.daily.v1';
  function norm(s){
    return String(s||'')
      .replace(/[\u064B-\u0652\u0670]/g,'')
      .replace(/[أإآ]/g,'ا').replace(/ى/g,'ي').replace(/ة/g,'ه')
      .replace(/[^\u0621-\u064A0-9]/g,'')
      .toLowerCase().trim();
  }
  function today(){ const d = new Date(); return d.getFullYear()+'-'+String(d.getMonth()+1).padStart(2,'0')+'-'+String(d.getDate()).padStart(2,'0'); }
  const dayIdx = Math.floor(Date.now()/86400000) % Q.length;
  let st = {last:'', streak:0, best:0, tries:{}};
  try { st = Object.assign(st, JSON.parse(localStorage.getItem(KEY)||'{}')||{}); } catch(e){}
  const q = Q[dayIdx];

  function save(){ try { localStorage.setItem(KEY, JSON.stringify(st)); } catch(e){} }
  function paint(){
    const solved = st.last === today();
    box.innerHTML = '';
    const head = document.createElement('div');
    head.className = 'mclock';
    head.innerHTML = '<span>سلسلتك</span><b class="mono">🔥 ' + (st.streak||0) + ' يوم</b>';
    box.appendChild(head);

    const p = document.createElement('p');
    p.className = 'dq';
    p.textContent = q.q;
    box.appendChild(p);

    if (solved){
      const ok = document.createElement('div');
      ok.className = 'ok-big';
      ok.style.fontSize = '20px';
      ok.textContent = 'حليتها النهاردة ✅';
      box.appendChild(ok);
      const f = document.createElement('p');
      f.className = 'fine';
      f.textContent = 'لغز جديد بيوصلك بكرة. سلسلتك: ' + st.streak + ' يوم' + (st.best ? ' · أطول سلسلة: ' + st.best : '');
      box.appendChild(f);
      return;
    }

    const row = document.createElement('div');
    row.className = 'row';
    const inp = document.createElement('input');
    inp.className = 'inp';
    inp.placeholder = 'اكتب الحل هنا…';
    inp.id = 'dailyIn';
    const btn = document.createElement('button');
    btn.className = 'btn primary sm';
    btn.textContent = 'تحقّق';
    row.appendChild(inp); row.appendChild(btn);
    box.appendChild(row);

    const msg = document.createElement('p');
    msg.className = 'hint';
    box.appendChild(msg);

    const hintBtn = document.createElement('button');
    hintBtn.className = 'btn ghost sm';
    hintBtn.textContent = 'هينت';
    hintBtn.onclick = ()=>{ msg.textContent = 'هينت: ' + q.h; };
    box.appendChild(hintBtn);

    function check(){
      const v = norm(inp.value);
      if (!v) return;
      const good = q.a.some(a=>norm(a) === v);
      if (good){
        const prev = st.last;
        const y = new Date(Date.now()-86400000);
        const yKey = y.getFullYear()+'-'+String(y.getMonth()+1).padStart(2,'0')+'-'+String(y.getDate()).padStart(2,'0');
        st.streak = (prev === yKey) ? (st.streak||0) + 1 : 1;
        st.best = Math.max(st.best||0, st.streak);
        st.last = today();
        save();
        if (window.__toast) window.__toast('صح ✅ سلسلتك ' + st.streak + ' يوم');
        paint();
      } else {
        st.tries = st.tries || {};
        st.tries[today()] = (st.tries[today()]||0) + 1;
        save();
        msg.textContent = st.tries[today()] >= 2 ? 'مش هي. خد الهينت وجرّب تاني.' : 'مش هي، جرّب تاني.';
        inp.value = '';
        inp.focus();
      }
    }
    btn.onclick = check;
    inp.addEventListener('keydown', e=>{ if (e.key === 'Enter') check(); });
  }
  paint();
})();
