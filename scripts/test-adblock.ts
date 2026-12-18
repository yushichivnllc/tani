/* Sanity tests for lib/hlsAdBlock.ts sanitizer (run: npx tsx scripts/test-adblock.ts) */
import { sanitizeM3u8, isAdUrl, cleanPlaylist } from '../lib/hlsAdBlock';

let passed = 0;
let failed = 0;
const check = (name: string, cond: boolean, extra?: string) => {
  if (cond) { passed++; console.log(`  ✓ ${name}`); }
  else { failed++; console.log(`  ✗ ${name}${extra ? ` — ${extra}` : ''}`); }
};

/* 1. isAdUrl detection */
console.log('\n[isAdUrl]');
check('blocks /qc/ path', isAdUrl('https://s6.kkphimplayer6.com/20260123/qc/ad-0.ts'));
check('blocks ads host label', isAdUrl('https://ads.example.com/vast.xml'));
check('blocks quangcao host', isAdUrl('https://quangcao.cdn-player.com/x.m3u8'));
check('blocks preroll naming', isAdUrl('https://cdn.com/video/preroll-1.mp4'));
check('allows normal segment', !isAdUrl('https://s6.kkphimplayer6.com/20260123/t2a4G3hc/1/seg-0.ts'));
check('allows normal playlist', !isAdUrl('https://s6.kkphimplayer6.com/20260123/t2a4G3hc/index.m3u8'));
check('allows relative segment', !isAdUrl('1/video-0.m4s'));
check('blocks ad query param', isAdUrl('https://cdn.com/seg.ts?ad_unit=123'));

/* 2. Media playlist: 2 ad streams spliced via DISCONTINUITY (the "2 luồng quảng cáo") */
console.log('\n[sanitizeM3u8 — 2 ad runs spliced in]');
const mediaPlaylist = `#EXTM3U
#EXT-X-VERSION:4
#EXT-X-TARGETDURATION:5
#EXT-X-MEDIA-SEQUENCE:0
#EXT-X-PLAYLIST-TYPE:VOD
#EXTINF:5.000,
https://s6.kkphimplayer6.com/movie/seg-0.ts
#EXTINF:5.000,
https://s6.kkphimplayer6.com/movie/seg-1.ts
#EXT-X-DISCONTINUITY
#EXTINF:5.000,
https://qc.cdn-player.com/ads/ad-0.ts
#EXTINF:5.000,
https://qc.cdn-player.com/ads/ad-1.ts
#EXT-X-DISCONTINUITY
#EXTINF:5.000,
https://s6.kkphimplayer6.com/movie/seg-2.ts
#EXTINF:5.000,
https://s6.kkphimplayer6.com/movie/seg-3.ts
#EXT-X-DISCONTINUITY
#EXTINF:5.000,
https://ads.example.com/preroll/mid-0.ts
#EXTINF:5.000,
https://ads.example.com/preroll/mid-1.ts
#EXT-X-DISCONTINUITY
#EXTINF:5.000,
https://s6.kkphimplayer6.com/movie/seg-4.ts
#EXT-X-ENDLIST`;

const r1 = sanitizeM3u8(mediaPlaylist, 'https://s6.kkphimplayer6.com/movie/index.m3u8');
check('changed = true', r1.changed);
check('removed 4 ad segments', r1.removedSegments === 4, `got ${r1.removedSegments}`);
check('removed 2 ad streams', r1.removedStreams === 2, `got ${r1.removedStreams}`);
check('keeps all 5 content segments', (r1.text.match(/seg-\d\.ts/g) || []).length === 5, r1.text);
check('no ad urls remain', !r1.text.includes('qc.cdn-player') && !r1.text.includes('ads.example'));
check('still valid m3u8', r1.text.startsWith('#EXTM3U') && r1.text.includes('#EXT-X-ENDLIST'));
check('single discontinuity kept between content', (r1.text.match(/#EXT-X-DISCONTINUITY/g) || []).length >= 1);

/* 3. CUE-OUT / CUE-IN ad markers */
console.log('\n[sanitizeM3u8 — CUE-OUT markers]');
const cuePlaylist = `#EXTM3U
#EXT-X-VERSION:4
#EXT-X-TARGETDURATION:5
#EXTINF:5.000,
seg-0.ts
#EXT-X-CUE-OUT:30
#EXTINF:5.000,
seg-ad-0.ts
#EXTINF:5.000,
seg-ad-1.ts
#EXT-X-CUE-IN
#EXTINF:5.000,
seg-1.ts
#EXT-X-ENDLIST`;
const r2 = sanitizeM3u8(cuePlaylist, 'https://cdn.com/movie/index.m3u8');
check('cue ad segments removed', r2.removedSegments === 2, `got ${r2.removedSegments}`);
check('content kept', r2.text.includes('seg-0.ts') && r2.text.includes('seg-1.ts'));
check('cue tags stripped', !r2.text.includes('CUE-OUT') && !r2.text.includes('CUE-IN'));

/* 4. DATERANGE interstitial (ad playlists = "luồng quảng cáo") */
console.log('\n[sanitizeM3u8 — DATERANGE interstitials]');
const interstitialPlaylist = `#EXTM3U
#EXT-X-VERSION:4
#EXT-X-TARGETDURATION:5
#EXT-X-DATERANGE:ID="ad-1",CLASS="com.apple.hls.interstitial",X-ASSET-URI="https://ads.example.com/break1.m3u8"
#EXTINF:5.000,
seg-0.ts
#EXT-X-DATERANGE:ID="ad-2",CLASS="com.apple.hls.interstitial",X-ASSET-LIST="https://ads.example.com/break2.json"
#EXTINF:5.000,
seg-1.ts
#EXT-X-ENDLIST`;
const r3 = sanitizeM3u8(interstitialPlaylist, 'https://cdn.com/movie/index.m3u8');
check('interstitial refs removed', !r3.text.includes('DATERANGE'));
check('2 ad streams counted', r3.removedStreams === 2, `got ${r3.removedStreams}`);
check('content kept', r3.text.includes('seg-0.ts') && r3.text.includes('seg-1.ts'));

/* 5. Master playlist with an ad variant */
console.log('\n[sanitizeM3u8 — master playlist ad variant]');
const masterPlaylist = `#EXTM3U
#EXT-X-STREAM-INF:BANDWIDTH=2000000,RESOLUTION=1280x720
https://s6.kkphimplayer6.com/movie/720p/index.m3u8
#EXT-X-STREAM-INF:BANDWIDTH=500000,RESOLUTION=640x360
https://qc.cdn-player.com/ads/low.m3u8
#EXT-X-MEDIA:TYPE=AUDIO,GROUP-ID="ad",NAME="Ad audio",URI="https://qc.cdn-player.com/ads/audio.m3u8"`;
const r4 = sanitizeM3u8(masterPlaylist, 'https://s6.kkphimplayer6.com/movie/index.m3u8');
check('ad variant removed', !r4.text.includes('qc.cdn-player'));
check('content variant kept', r4.text.includes('720p/index.m3u8'));
check('2 ad streams counted (variant + media)', r4.removedStreams === 2, `got ${r4.removedStreams}`);

/* 6. Relative-segment playlist, .mp4 ad splice (foreign extension) */
console.log('\n[sanitizeM3u8 — foreign-ext .mp4 ad run]');
const mp4Playlist = `#EXTM3U
#EXT-X-VERSION:4
#EXT-X-TARGETDURATION:5
#EXTINF:5.000,
1/seg-0.ts
#EXTINF:5.000,
1/seg-1.ts
#EXT-X-DISCONTINUITY
#EXTINF:15.000,
https://s6.kkphimplayer6.com/20260123/qc/ad.mp4
#EXT-X-DISCONTINUITY
#EXTINF:5.000,
1/seg-2.ts
#EXT-X-ENDLIST`;
const r5 = sanitizeM3u8(mp4Playlist, 'https://s6.kkphimplayer6.com/20260123/t2a4G3hc/index.m3u8');
check('mp4 ad run removed', !r5.text.includes('ad.mp4'), r5.text);
check('1 ad stream counted', r5.removedStreams === 1, `got ${r5.removedStreams}`);

/* 7. Clean playlist untouched */
console.log('\n[sanitizeM3u8 — clean playlist untouched]');
const cleanPlaylistText = `#EXTM3U
#EXT-X-VERSION:4
#EXTINF:5.000,
seg-0.ts
#EXTINF:5.000,
seg-1.ts
#EXT-X-ENDLIST`;
const r6 = sanitizeM3u8(cleanPlaylistText, 'https://cdn.com/m/index.m3u8');
check('unchanged', !r6.changed);
check('text identical', r6.text.trim() === cleanPlaylistText.trim());

console.log(`\n${passed} passed, ${failed} failed`);
process.exit(failed > 0 ? 1 : 0);
