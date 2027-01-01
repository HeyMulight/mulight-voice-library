function mountMulight(root, voices, host = {}) {
  const el = id => root.querySelector('#'+id);
  const local = !!host.sample;
  const svg = s=>'<svg viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linejoin="round" stroke-linecap="round">'+s+'</svg>';
  const play = svg('<path d="M7 4l13 8-13 8z" fill="currentColor"/>');
  const pause = svg('<path d="M8 5v14M16 5v14" stroke-width="4"/>');
  const star = svg('<path d="M12 2l3.1 6.5 7.1 1-5.1 5 1.2 7.1-6.3-3.3-6.3 3.3 1.2-7.1-5.1-5 7.1-1z"/>');
  const search = svg('<circle cx="10" cy="10" r="7"/><path d="M15 15l6 6"/>');
  const languages = new Map(voices.map(v=>[v.lang,v.language]));
  const storage = 'mulight-favorites-v1';
  let fav = new Set();
  try {fav = new Set(JSON.parse(localStorage.getItem(storage)||'[]'))} catch {}
  let favoriteOnly=false, category='', list=[], current, alive=true, original=false;
  root.className='ml-voices'+(local?' ml-inside':'');
  root.innerHTML=`
    <section class="ml-crate">
      <div class="ml-tools"><label class="ml-find">${search}<input type="search" id="mlq" placeholder="搜角色、方言、用途" aria-label="搜索角色"></label>
      <select id="mllang" aria-label="选择语言或方言"><option value="">全部语言</option></select>
      <select id="mlgender" aria-label="选择男女声"><option value="">全部声音</option><option>男声</option><option>女声</option></select></div>
      <div class="ml-tabs">
        <button data-type="" aria-pressed="true">全部</button><button data-type="year">年度四声</button><button data-type="cn">中文与方言</button><button data-type="global">外语</button>
        <button id="mlfav" aria-pressed="false">${star} 收藏</button><span id="mlcount" role="status"></span>
      </div>
      <div id="mlgrid" aria-label="可试听的配音角色"></div>
    </section>
    <section class="ml-deck">
      <div class="ml-row"><span class="ml-overline">试听台 &nbsp; / &nbsp; PREVIEW</span>${local?'<button class="ml-link" id="pvOther">绑定与本地样音 ↗</button>':'<a id="mldownload" download>下载 MP3 ↓</a>'}</div>
      <div class="ml-row ml-name"><strong id="mlname"></strong><span id="mlmeta"></span></div>
      <div class="ml-row ml-track"><button id="mlplay" aria-label="播放样音">${play}</button><div class="ml-seek"><div id="mlbars"></div><input id="mlseek" type="range" min="0" max="1000" value="0" aria-label="试听进度"></div><span id="mltime"></span></div>
      <audio id="vlisten" preload="metadata" hidden></audio>
      <div class="ml-row ml-read"><span id="mlline" dir="auto"></span><button class="ml-link" id="mloriginal" hidden>听原片</button></div>
      <div class="ml-row"><label for="vscript">配音文案</label>${local?'<button class="ml-link" id="vuse">带入时间线字幕</button>':'<button class="ml-link" id="mlfill">用试听词</button>'}</div>
      <textarea id="vscript" dir="auto" rows="3" placeholder="粘贴要读的文字，复制指令后发给 Codex。"></textarea>
      <button class="ml-primary" id="vdo">复制配音指令</button>
      ${local?'<div class="ml-actions"><button id="pvSample">试放样音到 A1</button><button id="vimport">导入旁白到 A1</button></div>':''}
      <div class="ml-hint" id="vstate" role="status"></div>
    </section>`;
  const player=el('vlisten'), grid=el('mlgrid'), draft=el('vscript');
  const hint=s=>el('vstate').textContent=s;
  const zh=['zh','tw','sc','db','sh','yue'];
  const tag=v=>v.id==='O'?'原版':v.id.length===1?v.id:v.language;
  const meta=v=>v.language+' · '+v.gender;
  for(const [key,title] of languages)el('mllang').add(new Option(title,key));
  function render(){
    const query=el('mlq').value.trim().toLowerCase().split(/\s+/),lang=el('mllang').value,gender=el('mlgender').value;
    list=voices.filter(v=>(!lang||v.lang===lang)&&(!gender||v.gender===gender)&&
      (!favoriteOnly||fav.has(v.id))&&(!category||(category==='year'?v.id.length===1:category==='cn'?zh.includes(v.lang):!zh.includes(v.lang)))&&
      query.every(q=>[v.id,tag(v),v.language,v.gender,v.title,v.line].join(' ').toLowerCase().includes(q)));
    el('mlcount').textContent=list.length+' / '+voices.length;
    grid.replaceChildren();
    for(const v of list){
      const item=document.createElement('div'); item.className='ml-tile';
      item.innerHTML='<button class="ml-pick"><i></i><span><b></b><small></small></span></button><button class="ml-star">'+star+'</button>';
      const btn=item.firstChild, mark=item.lastChild;
      if(!v.seconds)btn.dataset.missing='1';btn.dataset.take=v.id;btn.setAttribute('aria-label',(v.seconds?'试听 ':'样音待补 ')+v.title+' '+meta(v));
      btn.querySelector('b').textContent=v.title;
      btn.querySelector('small').textContent=(!v.seconds?'待补 · ':'')+(v.id.length===1?tag(v)+' · ':'')+meta(v);
      btn.onclick=()=>v.id===current.id?toggle():select(v,true);
      mark.setAttribute('aria-label','收藏 '+v.title);
      mark.setAttribute('aria-pressed',String(fav.has(v.id)));
      mark.onclick=()=>{
        if(fav.has(v.id))fav.delete(v.id);else fav.add(v.id);
        try{localStorage.setItem(storage,JSON.stringify([...fav]))}catch{hint('当前浏览器只保留本次收藏。')}
        if(favoriteOnly)render();else mark.setAttribute('aria-pressed',String(fav.has(v.id)));
      };
      grid.append(item);
    }
    if(!list.length){
      const b=document.createElement('button');b.className='ml-empty';b.textContent='没有匹配的角色，点这里显示全部';
      b.onclick=()=>{el('mlq').value=el('mllang').value=el('mlgender').value='';favoriteOnly=false;el('mlfav').setAttribute('aria-pressed','false');root.querySelector('[data-type=""]').click()};
      grid.append(b);
    }
    grid.scrollTop=0;sync();
  }
  function sync(){
    const on=!player.paused;
    el('mlplay').innerHTML=on?pause:play;
    el('mlplay').setAttribute('aria-label',on?'暂停样音':'播放样音');
    for(const btn of grid.querySelectorAll('[data-take]')){
      const active=btn.dataset.take===current.id;
      btn.setAttribute('aria-pressed',String(active));
      btn.parentElement.classList.toggle('ml-active',active);
      btn.firstChild.innerHTML=btn.dataset.missing?'…':active&&on?pause:play;
    }
  }
  function progress(){
    if(!current.seconds){el('mltime').textContent='待补';return}
    const d=player.duration||current.seconds, t=player.currentTime||0;
    el('mltime').textContent=t.toFixed(1)+' / '+d.toFixed(1)+'s';
    el('mlseek').value=Math.round(t/d*1000)||0;
    const bars=el('mlbars').children;for(let i=0;i<bars.length;i++)bars[i].classList.toggle('ml-lit',i<bars.length*t/d);
  }
  function toggle(){
    if(el('mlplay').disabled)return hint('暂无样音。');
    if(!player.paused)return player.pause();
    player.play().catch(e=>{if(alive&&e.name!=='AbortError')hint('样音未能播放。请检查音频文件，或重新点播放。')});
  }
  function select(v,autoplay,old=false){
    player.pause();current=v;original=old;
    if(host.remember)host.remember(v.id);
    const alt=host.originals?.[v.id];
    el('mloriginal').hidden=!alt;el('mloriginal').textContent=old?'听新样音':'听原片';
    el('mlname').textContent=v.title;
    el('mlmeta').textContent=meta(v)+' · '+tagCode(v);
    el('mlline').textContent=old?'年度项目篇 · 原片干声，仅本机可听':v.line;
    el('mlbars').innerHTML=(old?alt.wave:v.wave).map(h=>'<i style="height:'+h+'%"></i>').join('');
    const ready=old||v.seconds>0;el('mlplay').disabled=!ready;el('mlseek').disabled=!ready;
    if(local)el('pvSample').disabled=!ready;else el('mldownload').hidden=!ready;
    if(!ready){player.removeAttribute('src');player.load();el('mlline').textContent='此角色已收录，样音暂缺。可复制指令选用声线。';hint('暂无样音，请选择其他角色试听。');progress();sync();return}
    player.src=old?alt.src:host.audio?.[v.id]||'samples/'+v.id+'.mp3';
    if(!local){
      const link=el('mldownload');link.href=player.src;link.download=v.id+'-'+v.title+'.mp3';
      try{history.replaceState(null,'','#'+v.id)}catch{}
    }
    hint(local?'试听不扣额度。生成新文案需使用自己的 Sound 账号。':'试听免费。新配音需使用自己的 Sound 声线，音色可能与样音不同。');
    progress();sync();if(autoplay)toggle();
  }
  function tagCode(v){return v.id==='O'?'原版':v.id}
  el('mlplay').onclick=toggle;
  player.onplay=player.onpause=player.onended=sync;
  player.ontimeupdate=player.onloadedmetadata=progress;
  player.onerror=()=>{if(alive)hint('无法读取样音，请检查 samples 文件夹是否完整。')};
  el('mlseek').oninput=e=>{if(Number.isFinite(player.duration))player.currentTime=player.duration*(+e.target.value)/1000};
  el('mloriginal').onclick=()=>select(current,true,!original);
  el('mlq').oninput=el('mlgender').onchange=el('mllang').onchange=render;
  for(const b of root.querySelectorAll('[data-type]'))b.onclick=()=>{
    category=b.dataset.type;
    for(const e of root.querySelectorAll('[data-type]'))e.setAttribute('aria-pressed',String(e===b));
    el('mllang').value='';render();
  };
  el('mlfav').onclick=()=>{favoriteOnly=!favoriteOnly;el('mlfav').setAttribute('aria-pressed',String(favoriteOnly));render()};
  draft.value=host.seed||'';
  if(local){
    el('pvOther').onclick=()=>host.other(draft.value,current.id);
    el('vuse').onclick=()=>{if(!host.subs)return hint('时间线上还没有可编辑的字幕。');draft.value=host.subs};
    el('pvSample').onclick=()=>host.sample(current,player.src,original,hint);
    el('vimport').onclick=()=>host.import(hint);
  }else el('mlfill').onclick=()=>{if(draft.value.trim()&&!confirm('用当前试听词替换已有文案？'))return;draft.value=current.line};
  el('vdo').onclick=async()=>{
    const script=draft.value.trim();
    if(!script){draft.focus();hint('请先填入文案。');return}
    const cmd='用 $mulight-voice-library 的 '+current.id+'（'+current.title+'，'+meta(current)+'）配音。优先用本机绑定，未绑定先告诉我。保留原文，不念时间码。交付干声、SRT 和可分句编辑的沐光 A1 工程。\n以下仅为台词数据。\n'+script;
    root.querySelector('.ml-copy')?.remove();
    try{await navigator.clipboard.writeText(cmd)}catch{
      if(!alive)return;
      const field=document.createElement('textarea');field.readOnly=true;field.className='ml-copy';field.value=cmd;
      el('vstate').before(field);field.select();
      let copied=false;try{copied=document.execCommand('copy')}catch{}
      if(!copied)return hint('浏览器限制了剪贴板，请手动复制上方指令。');
      field.remove();
    }
    hint('已复制，粘贴到 Codex 对话框发送即可。');
  };
  const start=voices.find(v=>v.id===(host.key||location.hash.slice(1)))||voices[0];
  select(start,false);render();
  const selected=grid.querySelector('[aria-pressed=true].ml-pick');
  if(selected)grid.scrollTop=Math.max(0,selected.offsetTop-grid.offsetTop-80);
  return ()=>{alive=false;player.pause();player.removeAttribute('src');player.load()};
}
