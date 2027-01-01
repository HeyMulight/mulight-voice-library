let mlVoiceChoice='C';
function voiceRoom(seed=''){
  voiceStop();
  const subs=doc.words.filter(w=>w.kind==='captions').sort((a,b)=>a.at-b.at)
    .map(w=>'['+tc(w.at)+' · '+w.d.toFixed(2)+'s] '+w.text).join('\n');
  panel('我的配音','<style>'+mlLibraryCSS+'</style><div id="ml-root"></div>');
  const box=$('toolbox');
  const stop=mountMulight($('ml-root'),ML_VOICES,{
    audio:mlAudio, originals:mlLocal, seed:seed||subs, subs, key:mlVoiceChoice,
    remember(k){mlVoiceChoice=k},
    other(text,id){
      clean();
      voiceLast=id.includes('-')?id:'zh-m';
      voiceRoomStock(text);
      const back=document.createElement('button');
      back.id='pvReturn'; back.textContent='← 返回试听台';
      back.onclick=()=>voiceRoom($('vscript').value);
      $('toolbody').prepend(back);
    },
    import(hint){
      if(doc.tracks[1].lock||busy)return hint('请解锁 A1 或等待任务结束。');
      closeTool();choose(1);
    },
    async sample(v,url,original,hint){
      if(doc.tracks[1].lock||busy)return hint('请解锁 A1 或等待任务结束。');
      const bytes=Uint8Array.from(atob(url.split(',')[1]),c=>c.charCodeAt(0));
      const file=new File([bytes],v.title+(original?'-原片.wav':'-试听.mp3'),{type:original?'audio/wav':'audio/mpeg'});
      closeTool();await addFiles([file],1);
    }
  });
  function clean(){stop();box.removeEventListener('close',clean)}
  voiceStop=clean;box.addEventListener('close',clean);
}
