import {songs,shelves,findSongs,lyricVersion,normalized} from './catalog.js';
import {videoId,parseLyrics,kkboxLink} from './core.js';
const $=id=>document.getElementById(id);
let player, ytReady, currentVideo, lyrics='', timed=[], active=-1, source='youtube', searchController, loadSerial=0;
const apiReady=new Promise(resolve=>{ytReady=resolve;window.onYouTubeIframeAPIReady=resolve;});
function status(text){$('notice').textContent=text;}
const script=document.createElement('script');script.src='https://www.youtube.com/iframe_api';script.onerror=()=>status('YouTube 播放器未載入，可使用「在 YouTube 開啟」。');document.head.append(script);
function stopVideo(){try{player?.pauseVideo();}catch{}}
let kkboxWidget;
function stopKKBOX() {
 const frame=$('kkboxPlayer').querySelector('iframe');
 if(frame) frame.src='about:blank';
}
function showKKBOX(link) {
 stopVideo();searchController?.abort();
 delete document.body.dataset.catalogSong;source='kkbox';
 setLyrics('');
 $('results').replaceChildren();
 $('lyricStatus').textContent='';
 $('query').value='';
 $('videoSection').hidden=true;
 $('emptyMedia').hidden=true;
 $('kkboxSection').hidden=false;
 $('kkboxLyricNote').hidden=false;
 $('kkboxLaunch').href=link.url;
 $('kkboxType').textContent={song:'歌曲',album:'專輯',playlist:'歌單',share:'分享連結'}[link.type];
 kkboxWidget=link.widget;
 $('kkboxPlayer').replaceChildren();
 $('kkboxPlayer').hidden=true;
 $('kkboxPreview').hidden=!link.widget;
 $('kkboxPreviewNote').textContent=link.widget?'內嵌試聽的可用性依 KKBOX 服務而定。':'這是短分享連結，請按「在 KKBOX 開啟」收聽。';
 status('已加入 KKBOX 連結。按「在 KKBOX 開啟」收聽。');
}
$('kkboxPreview').onclick=()=>{
 if(!kkboxWidget)return;
 stopVideo();source='kkbox';
 const frame=document.createElement('iframe');
 frame.title='KKBOX 官方播放器';
 frame.src=kkboxWidget;
 frame.allow='autoplay; encrypted-media';
 frame.referrerPolicy='strict-origin-when-cross-origin';
 $('kkboxPlayer').replaceChildren(frame);
 $('kkboxPlayer').hidden=false;
 $('kkboxPreviewNote').textContent='如果播放區空白或出現錯誤，請按「在 KKBOX 開啟」。';
};
$('kkboxLaunch').onclick=()=>{stopVideo();stopKKBOX();};
$('youtube').onsubmit=async event=>{
 event.preventDefault();const serial=++loadSerial;delete document.body.dataset.videoLyrics;
 try{
  const input=$('url').value.trim();
  const host=new URL(input).hostname;
  if(host==='music.apple.com'){
   const track=appleTracks.get(input);
   if(!track)throw Error('請從點歌搜尋選擇 Apple Music 歌曲。');
   showApple(track,serial);return;
  }
  if(['www.kkbox.com','kkbox.com','play.kkbox.com','kkbox.fm','www.kkbox.fm'].includes(host)) {
   const link=kkboxLink(input);closeApple();showKKBOX(link);return;
  }
  const id=videoId(input);closeApple();
  const catalogSong=findVideoSong(id);document.body.toggleAttribute('data-catalog-song',Boolean(catalogSong));searchController?.abort();
  stopKKBOX();$('kkboxSection').hidden=true;$('kkboxLyricNote').hidden=true;
  stopVideo();currentVideo=id;const calibrated=id==='XlaZ3-Jnmzs';
  const offsetKey=(calibrated?'lyrics-offset-v2:':'lyrics-offset:')+id;
  let offset=calibrated?7:0;
  try{const saved=localStorage.getItem(offsetKey);if(saved!==null&&Number.isFinite(Number(saved)))offset=Number(saved);}catch{}
  $('offset').dataset.key=offsetKey;$('offset').value=offset;
  source='youtube';setLyrics('');$('lyricStatus').textContent='';$('results').replaceChildren();
  $('videoSection').hidden=false;$('emptyMedia').hidden=true;$('watch').href='https://www.youtube.com/watch?v='+id;status('載入影片中…');
  $('title').textContent='歌曲影片';
  if(catalogSong){
   $('title').textContent=catalogSong.title+' · '+catalogSong.artist;
   $('query').value=catalogSong.title;
   if(catalogSong.lyricVideo && id===catalogSong.id) $('title').textContent+=' · 歌詞版';
   if(catalogSong.lyricVideo && id===catalogSong.id && !calibrated){
    document.body.dataset.videoLyrics='true';
    $('lyricStatus').textContent='跟著影片內的歌詞唱。若歌詞沒有出現，請開啟播放器的 CC 中文字幕。也可以按「找歌詞」另選文字版。';
   }else loadCatalogLyrics(catalogSong,serial);
   status('已載入歌曲；若未自動播放，請點播放器內的播放鍵。');
  }else fetch('https://www.youtube.com/oembed?url='+encodeURIComponent($('watch').href)+'&format=json',{signal:AbortSignal.timeout(12000)}).then(r=>{if(!r.ok)throw Error();return r.json();}).then(data=>{
   if(serial!==loadSerial)return;$('title').textContent=data.title;$('query').value=data.title.replace(/\([^)]*\)|\[[^\]]*\]|【[^】]*】/g,'').trim();
   status('影片已載入，按播放開始。可以用歌名搜尋歌詞。');
   $('search').requestSubmit();
  }).catch(()=>{if(serial===loadSerial)status('可播放影片，請手動輸入歌名搜尋歌詞。');});
  if(!player&&!document.querySelector('#video iframe')&&$('video')?.tagName!=='IFRAME'){
   const frame=document.createElement('iframe');frame.id='video';frame.title='YouTube 歌曲播放器';
   const params=new URLSearchParams({enablejsapi:'1',origin:location.origin,playsinline:'1',autoplay:'1',cc_load_policy:'1',cc_lang_pref:'zh-TW'});
   frame.src='https://www.youtube.com/embed/'+id+'?'+params;
   frame.allow='autoplay; encrypted-media; fullscreen';frame.allowFullscreen=true;$('video').replaceWith(frame);
  }else if(!player&&$('video')?.tagName==='IFRAME'){
   const embed=new URL($('video').src);embed.pathname='/embed/'+id;$('video').src=embed.href;
  }
  await apiReady;if(serial!==loadSerial)return;
  if(player?.loadVideoById)player.loadVideoById(id);
  else if(player){return;}
  else player=new YT.Player('video',{videoId:id,playerVars:{playsinline:1,origin:location.origin,cc_load_policy:1,cc_lang_pref:'zh-TW'},events:{onReady:e=>{if(source==='youtube'&&currentVideo!==id)e.target.loadVideoById(currentVideo);},onStateChange:e=>{if(e.data===1){stopKKBOX();source='youtube';}},onError:()=>status('這部影片無法內嵌播放，請使用「在 YouTube 開啟」。')}});
 }catch(error){status(error.message);}
};
$('search').onsubmit=async event=>{
 event.preventDefault();searchController?.abort();const controller=new AbortController();searchController=controller;
 $('results').replaceChildren();$('lyricStatus').textContent='搜尋歌詞中…';
 try{
  const response=await fetch('https://lrclib.net/api/search?q='+encodeURIComponent($('query').value),{signal:controller.signal});
  if(!response.ok)throw Error('歌詞服務暫時無法使用，請匯入或貼上歌詞。');
  const results=await response.json();
  if(searchController!==controller)return;
  const candidates=results.filter(item=>item.syncedLyrics||item.plainLyrics).slice(0,10);
  $('lyricStatus').textContent=candidates.length?'請選擇正確的歌曲版本。':'沒有找到歌詞，可以修改歌名或匯入歌詞。';
  for(const item of candidates){const button=document.createElement('button');button.textContent=item.trackName+' · '+item.artistName+(item.syncedLyrics?' · 同步歌詞':' · 純文字');button.onclick=()=>{setLyrics(item.syncedLyrics||item.plainLyrics);$('results').replaceChildren();$('lyricStatus').textContent='歌詞來源 LRCLIB · '+item.trackName+' / '+item.artistName;};$('results').append(button);}
 }catch(error){if(error.name!=='AbortError')$('lyricStatus').textContent=error.message;}
};
function setLyrics(text){
 if(text)delete document.body.dataset.videoLyrics;
 lyrics=text;timed=parseLyrics(text);active=-1;$('editor').value=text;$('lines').replaceChildren();
 const rows=timed.length?timed:text.split(/\r?\n/).map(text=>({text}));
 for(const row of rows){const p=document.createElement('p');p.textContent=row.text||'♪';
  if(row.time!==undefined){p.tabIndex=0;p.setAttribute('role','button');p.setAttribute('aria-label','跳到 '+row.text);const seek=()=>{const time=Math.max(0,row.time-Number($('offset').value||0));if(source==='youtube')player?.seekTo(time,true);
  else $('lyricStatus').textContent='請在歌曲播放器調整進度，這裡可手動捲動歌詞。';};p.onclick=seek;p.onkeydown=e=>{if(e.key==='Enter'||e.key===' '){e.preventDefault();seek();}};}
  $('lines').append(p);
 }
}
$('large').onclick=()=>{const big=$('lines').classList.toggle('big');$('large').textContent=big?'縮小':'放大';$('large').setAttribute('aria-label',big?'縮小歌詞':'放大歌詞');};
$('paste').onclick=()=>{$('editor').hidden=!$('editor').hidden;if(!$('editor').hidden)$('editor').focus();};
$('editor').oninput=()=>setLyrics($('editor').value);
$('lrc').onchange=async e=>{const file=e.target.files[0];if(file){setLyrics(await file.text());$('lyricStatus').textContent='已匯入 '+file.name;}};
$('saveLyrics').onclick=()=>{if(!lyrics){$('lyricStatus').textContent='請先載入歌詞。';return;}const url=URL.createObjectURL(new Blob([lyrics],{type:'text/plain;charset=utf-8'}));const a=document.createElement('a');a.href=url;a.download=timed.length?'歌詞.lrc':'歌詞.txt';a.click();setTimeout(()=>URL.revokeObjectURL(url),30000);};
function syncLyrics(){
 if(!timed.length||source!=='youtube'||!player?.getCurrentTime)return;
 const time=player.getCurrentTime()+Number($('offset').value||0);
 if(!Number.isFinite(time))return;
 let low=0,high=timed.length;
 while(low<high){
  const mid=Math.floor((low+high)/2);
  if(timed[mid].time<=time)low=mid+1;else high=mid;
 }
 const index=low-1;
 if(index===active)return;
 const box=$('lines'),rows=box.children;
 rows[active]?.classList.remove('active');active=index;rows[index]?.classList.add('active');
 if(checkedFollow()&&index>=0){
  const line=rows[index];
  box.scrollTop+=line.getBoundingClientRect().top-box.getBoundingClientRect().top+(line.offsetHeight-box.clientHeight)/2;
 }
}
function updateLyricsFrame(){
 requestAnimationFrame(updateLyricsFrame);
 if(!document.hidden)syncLyrics();
}
requestAnimationFrame(updateLyricsFrame);
$('offset').oninput=()=>{
 if(source==='youtube'&&currentVideo){
  try{localStorage.setItem($('offset').dataset.key,String(Number($('offset').value)||0));}catch{}
  syncLyrics();
 }
};
function checkedFollow(){return $('follow').checked;}
$('delayWords').onclick=()=>{
 const field=$('offset');field.value=(Number(field.value||0)-0.2).toFixed(1);field.dispatchEvent(new Event('input'));
};
const queueKey='sing-room.upcoming.v1';
function findVideoSong(id){
 const legacyCode=({'R2V9sHAlLuQ':'1001','6D79CYTxvOM':'1003'})[id];
 return songs.find(song=>song.id===id || song.originalId===id || song.code===legacyCode);
}
function songSource(url,code){
 try{return {url:kkboxLink(url).url,label:'KKBOX'};}catch{}
 const id=videoId(url);
 const track=(code && songs.find(song=>song.code===code)) || findVideoSong(id);
 return {url:'https://www.youtube.com/watch?v='+(track?.id||id),code:track?.code,label:track?track.title+' · '+track.artist:'YouTube · '+id};
}
const appleTracks=new Map();
let upcoming=[];
try{
 const saved=JSON.parse(localStorage.getItem(queueKey)||'[]');
 if(Array.isArray(saved))for(const item of saved){
  try{if(item.apple&&validApple(item)){appleTracks.set(item.url,item);upcoming.push(item);continue;}const song=songSource(item.url,item.code);upcoming.push({...song,name:String(item.name||song.label)});}catch{}
 }
}catch{}
function saveQueue(){
 try{localStorage.setItem(queueKey,JSON.stringify(upcoming));}
 catch{$('queueNote').textContent='目前可使用清單；此瀏覽器無法在關閉後保留。';}
 renderQueue();
}
function chooseQueued(index){
 const [song]=upcoming.splice(index,1);
 if(!song)return;
 saveQueue();
 $('url').value=song.url;$('youtube').requestSubmit();
 refreshStage();
}
function renderQueue(){
 $('queueCount').textContent=upcoming.length;
 $('stageNext').disabled=!upcoming.length;
 const list=$('queueList');list.replaceChildren();
 for(const [i,song] of upcoming.entries()){
  const row=document.createElement('li'),title=document.createElement('span');
  title.textContent=song.name;
  row.append(title);
  for(const [label,action] of [['點唱',()=>chooseQueued(i)],['移除',()=>{upcoming.splice(i,1);saveQueue();}]]){
   const button=document.createElement('button');button.textContent=label;
   button.setAttribute('aria-label',label+' '+song.name);button.onclick=action;row.append(button);
  }
  list.append(row);
 }
}
$('queueForm').onsubmit=event=>{
 event.preventDefault();
 try{
  const song=songSource($('queueUrl').value.trim());
  upcoming.push({...song,name:$('queueName').value.trim()||song.label});
  $('queueNote').textContent='已加入待唱清單。';saveQueue();event.target.reset();
 }catch{$('queueNote').textContent='請貼上有效的 YouTube 或 KKBOX 分享連結。';}
};
$('stageNext').onclick=()=>chooseQueued(0);
function refreshStage(){
 document.body.dataset.source=source;
 $('stageTitle').textContent=source==='apple'?$('appleTitle').textContent:source==='kkbox'?'KKBOX':currentVideo?$('title').textContent:'演唱歌詞';
}
function toggleStage(on){
 refreshStage();
 document.body.classList.toggle('onstage',on);
 $('stageToggle').setAttribute('aria-pressed',String(on));
 $('stageToggle').textContent=on?'返回工作室':'進入演唱模式';
 $('stageTools').hidden=!on;
 if(on&&!lyrics&&!document.body.dataset.videoLyrics)$('lyricStatus').textContent='返回工作室即可搜尋、貼上或匯入歌詞。';
 if(!on&&!lyrics&&$('lyricStatus').textContent.startsWith('返回工作室'))$('lyricStatus').textContent='';
 window.scrollTo(0,0);
}
$('stageToggle').onclick=()=>toggleStage(!document.body.classList.contains('onstage'));
document.addEventListener('keydown',e=>{if(e.key==='Escape'&&document.body.classList.contains('onstage'))toggleStage(false);});
new MutationObserver(refreshStage).observe($('title'),{childList:true,subtree:true});
renderQueue();

async function loadCatalogLyrics(song,serial){
 const controller=new AbortController();searchController=controller;
 const timeout=setTimeout(()=>controller.abort(),14000);
 const current=()=>serial===loadSerial&&searchController===controller;
 $('lyricStatus').textContent='正在配對「'+song.title+'」的歌詞…';
 try{
  const params=new URLSearchParams({track_name:song.title});
  const pinned=source==='youtube'&&currentVideo==='XlaZ3-Jnmzs';
  const response=await fetch(pinned?'https://lrclib.net/api/get/6478155':'https://lrclib.net/api/search?'+params,{signal:controller.signal});
  if(!response.ok)throw Error();
  const data=await response.json();
  const match=pinned?data:lyricVersion(data,song);
  if(!current())return;
  if(!match && song.lyricVideo && currentVideo===song.id && source==='youtube'){$('lyricStatus').textContent='請跟著影片內的歌詞唱，有需要可點播放器的 CC 開啟中文字幕。';return;}
  if(!match){$('lyricStatus').textContent='尚未找到相符版本。可按「找歌詞」選其他版本，或匯入 LRC。';return;}
  setLyrics(match.syncedLyrics||match.plainLyrics);
  $('lyricStatus').textContent=(match.syncedLyrics?'同步歌詞':'純文字歌詞')+' · '+match.artistName+' · LRCLIB';
 }catch{if(current())$('lyricStatus').textContent='暫時無法載入歌詞，可按「找歌詞」重試或匯入 LRC。';}
 finally{clearTimeout(timeout);}
}
let online=[], visibleCount=16, searchNumber=0, debounce;
const resultCache=new Map();
let selectedShelf=shelves[0];
for(const shelf of shelves){
 const button=document.createElement('button');
 button.textContent=shelf.name;
 button.onclick=()=>{
  selectedShelf=shelf;clearTimeout(debounce);searchNumber++;online=[];visibleCount=16;
  $('catalogQuery').value='';$('onlineNote').textContent='';drawCatalog();
 };
 $('shelves').append(button);
}
function drawCatalog(){
 const list=$('catalogList');list.replaceChildren();
 const term=$('catalogQuery').value.trim();
 const local=term?findSongs(term):songs.filter(selectedShelf.accept);
 local.sort((a,b)=>Number(b.lyricVideo)-Number(a.lyricVideo));
 Array.from($('shelves').children).forEach((button,i)=>button.setAttribute('aria-pressed',String(!term&&shelves[i]===selectedShelf)));
 const seen=new Set(local.map(s=>normalized(s.title)+'|'+normalized(s.artist)));
 const matches=[...local,...online.filter(s=>{const key=normalized(s.title)+'|'+normalized(s.artist);if(seen.has(key))return false;seen.add(key);return true;})];
 $('shelfCount').textContent=(term?'搜尋結果':selectedShelf.name)+' · '+matches.length+' 首';
 $('moreSongs').hidden=matches.length<=visibleCount;
 $('moreSongs').textContent='再看 '+Math.min(24,Math.max(0,matches.length-visibleCount))+' 首';
 $('catalogNote').textContent='';
 for(const song of matches.slice(0,visibleCount)){
  const row=document.createElement('div'),info=document.createElement('div');
  const title=document.createElement('strong'),by=document.createElement('small');
  title.textContent=song.title;by.textContent=(song.apple?'Apple Music 試聽':song.code)+' · '+song.artist+(song.apple?'':song.lyricVideo?' · 歌詞版':' · 歌詞版待補');info.append(title,by);
  const url=song.url||'https://www.youtube.com/watch?v='+song.id;
  const play=document.createElement('button');play.textContent=song.apple?'試聽':song.lyricVideo?'立即點唱':'播放原版';
  play.onclick=()=>{
   $('url').value=url;$('youtube').requestSubmit();
   $('catalog').open=false;
   document.querySelector('.workspace').scrollIntoView({block:'start'});
  };
  const queue=document.createElement('button');queue.textContent=song.apple?'加入試聽':song.lyricVideo?'加入待唱':'原版待唱';
  queue.onclick=()=>{upcoming.push({...song.apple?song:songSource(url),name:song.title+' · '+song.artist});saveQueue();$('catalogNote').textContent='已將「'+song.title+'」加入待唱清單。';};
  row.append(info,play,queue);list.append(row);
 }
}

function validApple(song){
 return typeof song.title==='string'&&typeof song.artist==='string'&&/^https:\/\/music\.apple\.com\/tw\/song\/\d+$/.test(song.url);
}
function closeApple(){
 $('appleSection').hidden=true;$('applePlayer').replaceChildren();
}
function showApple(song,serial){
 stopVideo();stopKKBOX();searchController?.abort();source='apple';
 $('videoSection').hidden=true;$('kkboxSection').hidden=true;$('emptyMedia').hidden=true;$('kkboxLyricNote').hidden=true;
 document.body.setAttribute('data-catalog-song','');
 const frame=document.createElement('iframe');
 frame.title=song.title+' · Apple Music';frame.allow='autoplay; encrypted-media';
 frame.src=song.url.replace('music.apple.com','embed.music.apple.com');frame.style.cssText='width:100%;height:175px;border:0';
 $('applePlayer').replaceChildren(frame);$('appleLink').href=song.url;$('appleSection').hidden=false;
 $('appleTitle').textContent=song.title+' · '+song.artist;refreshStage();
 $('results').replaceChildren();setLyrics('');$('query').value=song.title;loadCatalogLyrics(song,serial);
 status('請點 Apple Music 播放鍵。');
}
function appleSearch(params,number){
 return new Promise((resolve,reject)=>{
  const callback='singRoomAppleSearch'+number;
  const script=document.createElement('script');
  const finish=()=>{clearTimeout(timeout);script.remove();delete window[callback];};
  const fail=()=>{finish();reject(Error('搜尋服務無法連線'));};
  const timeout=setTimeout(fail,12000);
  window[callback]=data=>{finish();resolve(data);};
  params.set('callback',callback);
  script.onerror=fail;script.src='https://itunes.apple.com/search?'+params;
  document.head.append(script);
 });
}
async function searchOnline(term,number){
 try{
  let tracks=resultCache.get(term);
  if(!tracks){
   const params=new URLSearchParams({term,country:'TW',media:'music',entity:'song',limit:'200'});
   const data=await appleSearch(params,number);tracks=[];
   for(const item of data.results){
    if(item.kind!=='song'||!Number.isSafeInteger(item.trackId))continue;
    const track={apple:true,url:'https://music.apple.com/tw/song/'+item.trackId,title:item.trackName,artist:item.artistName};
    if(validApple(track)){tracks.push(track);appleTracks.set(track.url,track);}
   }
   resultCache.set(term,tracks);
  }
  if(number!==searchNumber)return;
  online=tracks;drawCatalog();$('onlineNote').textContent=tracks.length?'已加入 Apple Music 台灣曲庫搜尋結果。':'線上曲庫沒有找到相符歌曲。';
 }catch{if(number===searchNumber)$('onlineNote').textContent='暫時連不上線上曲庫。可點選本房歌曲，或稍後重新搜尋。';}
}
$('catalogQuery').oninput=event=>{
 const term=event.target.value.trim(),number=++searchNumber;
 clearTimeout(debounce);online=[];visibleCount=16;drawCatalog();
 const shouldSearch=term&&!/^\d{4}$/.test(term);
 $('onlineNote').textContent=shouldSearch?'搜尋線上曲庫中…':'';
 if(shouldSearch)debounce=setTimeout(()=>searchOnline(term,number),550);
};
$('moreSongs').onclick=()=>{visibleCount+=24;drawCatalog();};
drawCatalog();
