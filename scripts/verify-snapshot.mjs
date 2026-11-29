import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
import {readFileSync} from 'node:fs';
import {songs, shelves, findSongs, lyricVersion} from '../catalog.js';
import {lyricVideos} from '../lyric-videos.js';
import {parseLyrics, videoId, kkboxLink} from '../core.js';

const read=path=>readFileSync(new URL('../'+path,import.meta.url));
const json=path=>JSON.parse(read(path));
const manifest=json('backup/manifest.json');
const timeline=json('backup/timelines.json');
for(const [path,digest] of Object.entries(manifest.originalFileSha256)){
  assert.equal(createHash('sha256').update(read(path)).digest('hex'),digest,path);
}
assert.deepEqual(JSON.parse(JSON.stringify(songs)),json('backup/catalog.json'));
assert.equal(songs.length,manifest.counts.songs);
assert.equal(Object.keys(lyricVideos).length,manifest.counts.lyricVideos);
assert.equal(new Set(songs.map(s=>s.code)).size,songs.length);
assert.equal(new Set(songs.map(s=>s.id)).size,songs.length);
assert.equal(timeline.songs.length,songs.length);
assert.deepEqual(shelves.map(s=>[s.name,songs.filter(s.accept).length]),Object.entries(manifest.counts.shelves));
for(const [i,song] of songs.entries()){
  assert.equal(findSongs(song.code)[0],song);
  assert.equal(song.id,lyricVideos[song.code]||song.originalId);
  const row=timeline.songs[i];
  assert.equal(row.code,song.code);
  assert.equal(row.youtubeId,song.id);
  assert.equal(videoId('https://youtu.be/'+song.id),song.id);
  if(row.externalTimingSnapshot){
    const t=row.externalTimingSnapshot.lineTimesSeconds;
    assert(t.every((v,i)=>Number.isFinite(v)&&(!i||v>=t[i-1])));
  }
}
const pinned=timeline.songs.find(s=>s.code==='1003');
assert.equal(pinned.defaultTextOffsetSeconds,7);
assert.equal(pinned.lrclibId,6478155);
assert.equal(findSongs('1036')[0].title,'楓');
assert.equal(timeline.legacyVideoIds['1003'][0],'6D79CYTxvOM');
assert.deepEqual(parseLyrics('[offset:100]\n[00:01.20][00:02.20]測試').map(x=>Number(x.time.toFixed(2))),[1.1,2.1]);
const duet=songs.find(s=>s.duet&&s.artist.includes('、'));
const cue={trackName:duet.title,artistName:duet.artist.split('、').reverse().join(' / '),syncedLyrics:'[00:01]測試'};
assert.equal(lyricVersion([cue],duet),cue);
assert.equal(kkboxLink('https://www.kkbox.com/tw/tc/song/abcdef').type,'song');
console.log('快照驗證通過，共 '+songs.length+' 首、'+Object.keys(lyricVideos).length+' 筆歌詞版來源。');
