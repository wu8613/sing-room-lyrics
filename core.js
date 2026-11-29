export function videoId(text) {
  const url = new URL(text);
  const host = url.hostname.toLowerCase();
  if (!['youtube.com','www.youtube.com','m.youtube.com','music.youtube.com','youtu.be','www.youtu.be'].includes(host)) throw Error('請貼上有效的 YouTube 連結。');
  const parts = url.pathname.split('/');
  const id = host.endsWith('youtu.be') ? parts[1] : parts[1] === 'watch' ? url.searchParams.get('v') : ['shorts','embed','live'].includes(parts[1]) ? parts[2] : null;
  if (!/^[\w-]{11}$/.test(id ?? '')) throw Error('連結裡沒有找到影片編號。');
  return id;
}
export function parseLyrics(text) {
  let offset = Number(text.match(/\[offset:([+-]?\d+)\]/i)?.[1] ?? 0)/1000;
  const lines=[];
  for (const line of text.split(/\r?\n/)) {
    const matches=[...line.matchAll(/\[(\d+):(\d{2}(?:\.\d+)?)\]/g)];
    if(matches.length) for(const match of matches) lines.push({time:Number(match[1])*60+Number(match[2])-offset,text:line.replace(/\[[^\]]*\]/g,'').trim()});
  }
  return lines.sort((a,b)=>a.time-b.time);
}

export function kkboxLink(text) {
  const url = new URL(text);
  if (!['https:', 'http:'].includes(url.protocol)) throw Error('請使用 KKBOX 的 HTTPS 分享連結。');
  if (url.hostname === 'kkbox.fm' || url.hostname === 'www.kkbox.fm') {
    url.protocol = 'https:';
    url.username = '';
    url.password = '';
    url.port = '';
    return {type:'share', id:null, widget:null, url:url.href};
  }
  if (!['www.kkbox.com', 'kkbox.com', 'play.kkbox.com'].includes(url.hostname)) {
    throw Error('請貼上 YouTube 或 KKBOX 的歌曲連結。');
  }
  const match = url.pathname.match(/\/(song|album|playlist)\/([A-Za-z0-9_-]+)(?:\.html)?\/?$/);
  if (!match || match[2].length < 6) throw Error('請使用 KKBOX 歌曲、專輯或歌單的完整分享連結。');
  const [, type, id] = match;
  const widget = new URL('https://widget.kkbox.com/v1/');
  widget.searchParams.set('id', id);
  widget.searchParams.set('type', type);
  url.protocol = 'https:';
  url.username = '';
  url.password = '';
  url.port = '';
  return {type, id, widget:widget.href, url:url.href};
}
