/* ============================================================
   HLS Anti-Ads  ·  Chặn luồng quảng cáo trong file .m3u8
   ------------------------------------------------------------
   1. Làm sạch playlist (media + master): loại segment QC,
      cue-out/in, DATERANGE/interstitial, variant QC.
   2. Chặn request tới URL quảng cáo ngay tại loader (hls.js).
   3. Đếm & báo lại cho UI ("Đã chặn N luồng quảng cáo").
   ============================================================ */

import type Hls from 'hls.js';

/* ── Stats ────────────────────────────────────────────────── */

export type AdBlockStats = {
  /** Số "luồng" quảng cáo bị chặn (mỗi đợt QC chèn vào playlist / mỗi playlist QC). */
  blockedStreams: number;
  /** Số đoạn quảng cáo (segment) bị loại khỏi playlist. */
  blockedSegments: number;
  /** Số request quảng cáo bị chặn ở tầng mạng. */
  blockedRequests: number;
};

let stats: AdBlockStats = { blockedStreams: 0, blockedSegments: 0, blockedRequests: 0 };
const listeners = new Set<(s: AdBlockStats) => void>();

export const getAdBlockStats = () => ({ ...stats });

export const subscribeAdBlockStats = (fn: (s: AdBlockStats) => void) => {
  listeners.add(fn);
  fn({ ...stats });
  return () => { listeners.delete(fn); };
};

export const resetAdBlockStats = () => {
  stats = { blockedStreams: 0, blockedSegments: 0, blockedRequests: 0 };
  listeners.forEach(fn => fn({ ...stats }));
};

const bump = (patch: Partial<AdBlockStats>) => {
  stats = { ...stats, ...patch };
  listeners.forEach(fn => fn({ ...stats }));
};

/* ── Ad URL detection ─────────────────────────────────────── */

const AD_PATH_RE =
  /(^|\/)(ads?|qc|quangcao|quang-cao|advert(ise|ising|isement)?|banner|preroll|midroll|postroll|pre-roll|mid-roll|post-roll|commercial|popunder|interstitial|vast|adtag|ad-tag|ad_unit|ad-unit)(\/|\.|[?#]|[-_]|$)/i;

const AD_FILE_RE =
  /[-_.](ad|ads|qc|quangcao|preroll|midroll|postroll|vast)[-_.][^/]*\.(ts|m4s|mp4|m3u8|aac|vtt)([?#]|$)/i;

const AD_QUERY_RE = /[?&](ad|ads|adunit|ad_unit|adunit_id|ad_tag|adtag|vast|vast_url|tag_url|preroll|midroll)=/i;

const AD_HOST_RE =
  /(^|\.)(ads?|adserv(er|ice)?|adnxs|adtech|adform|doubleclick|googlesyndication|googleadservices|popads|popcash|clickadu|adbreak|casalemedia|rubiconproject|openx|pubmatic|smartadserver|adsterra|monetag|exoclick|propellerads|trafficjunky|quangcao|quang-cao|qc|banner|ads-cdn|qc-cdn)(\.[a-z0-9-]+)+/i;

export const isAdUrl = (url: string): boolean => {
  if (!url) return false;
  let host = '';
  let path = url;
  try {
    const u = new URL(url, 'https://adcheck.invalid/');
    host = u.hostname.toLowerCase();
    path = u.pathname + u.search;
    if (host === 'adcheck.invalid') host = '';
  } catch { /* keep raw */ }
  if (host && AD_HOST_RE.test(host)) return true;
  if (host && /(^|\.)(ads?|qc|quangcao|quang-cao|banner|preroll|midroll|postroll|vast)\./i.test(host)) return true;
  return AD_PATH_RE.test(path) || AD_FILE_RE.test(path) || AD_QUERY_RE.test(path);
};

/* ── URL utils ────────────────────────────────────────────── */

const hostOf = (uri: string, base?: string): string => {
  try {
    if (/^https?:\/\//i.test(uri)) return new URL(uri).hostname.toLowerCase();
    if (uri.startsWith('//')) return new URL(`https:${uri}`).hostname.toLowerCase();
    if (base) return new URL(base).hostname.toLowerCase();
  } catch { /* ignore */ }
  return '';
};

const extOf = (uri: string): string => {
  const clean = uri.split(/[?#]/)[0];
  const m = clean.match(/\.([a-z0-9]{2,5})$/i);
  return m ? m[1].toLowerCase() : '';
};

const AD_DATERANGE_RE = /(CLASS="?[^"]*(ad|interstitial)[^"]*"?|X-ASSET-URI|X-ASSET-LIST|X-AD)/i;
const AD_TAG_PREFIXES = ['#EXT-X-CUE-', '#EXT-OATCLS', '#EXT-X-SCTE35', '#EXT-X-PLACEMENT-OPPORTUNITY', '#EXT-X-VMAP'];

/* ── Playlist sanitizer ───────────────────────────────────── */

export type SanitizeResult = {
  text: string;
  changed: boolean;
  removedSegments: number;
  removedStreams: number;
};

type Seg = {
  lines: string[];   // tags + uri, in original order
  uri: string;
  ad: boolean;
  discBefore: boolean;
};

/**
 * Làm sạch một file .m3u8:
 *  - Bỏ segment QC (pattern URL, cue-out/in, marker QC, DATERANGE interstitial).
 *  - Bỏ "luồng" QC chèn bằng #EXT-X-DISCONTINUITY (khác host / khác đuôi file).
 *  - Gộp timeline: giữ 1 DISCONTINUITY giữa các đoạn nội dung liền nhau.
 *  - Master playlist: bỏ variant / media / image-stream QC.
 */
export const sanitizeM3u8 = (text: string, baseUrl?: string): SanitizeResult => {
  const result: SanitizeResult = { text, changed: false, removedSegments: 0, removedStreams: 0 };
  if (!text || !text.includes('#EXTM3U')) return result;

  const lines = text.split(/\r?\n/);
  const isMaster = lines.some(l => l.trim().startsWith('#EXT-X-STREAM-INF'));

  /* ---- MASTER PLAYLIST ---- */
  if (isMaster) {
    const out: string[] = [];
    let pendingStreamInf: string | null = null;
    for (const raw of lines) {
      const line = raw.trim();

      if (line.startsWith('#EXT-X-DATERANGE')) {
        if (AD_DATERANGE_RE.test(line)) {
          result.removedStreams++;
          result.changed = true;
          continue;
        }
      }
      if (AD_TAG_PREFIXES.some(p => line.startsWith(p))) {
        result.removedStreams++;
        result.changed = true;
        continue;
      }

      if (line.startsWith('#EXT-X-STREAM-INF')) {
        pendingStreamInf = raw;
        continue;
      }
      if (pendingStreamInf && line && !line.startsWith('#')) {
        if (isAdUrl(line)) {
          result.removedStreams++;
          result.changed = true;
        } else {
          out.push(pendingStreamInf, raw);
        }
        pendingStreamInf = null;
        continue;
      }
      if (line.startsWith('#EXT-X-MEDIA') || line.startsWith('#EXT-X-IMAGE-STREAM-INF')) {
        const uriMatch = line.match(/URI="([^"]+)"/i);
        if (uriMatch && isAdUrl(uriMatch[1])) {
          result.removedStreams++;
          result.changed = true;
          continue;
        }
      }
      out.push(raw);
    }
    result.text = out.join('\n');
    return result;
  }

  /* ---- MEDIA PLAYLIST ---- */

  // Pass 1: parse into header + segments + trailer.
  const header: string[] = [];
  const trailer: string[] = [];
  const segs: Seg[] = [];
  let cur: Seg | null = null;
  let started = false;      // seen first segment-ish line
  let discPending = false;  // a DISCONTINUITY applies to the next segment
  let cueOut = false;
  let markerPending = false;
  let pendingTags: string[] = [];

  const newSeg = (): Seg => {
    const s: Seg = { lines: [], uri: '', ad: false, discBefore: discPending };
    discPending = false;
    s.lines.push(...pendingTags);
    // tags that force ad-ness ride along
    s.ad = markerPending || cueOut;
    markerPending = false;
    return s;
  };

  for (const raw of lines) {
    const line = raw.trim();
    if (!line) {
      if (cur) cur.lines.push(raw);
      else if (!started) header.push(raw);
      else trailer.push(raw);
      continue;
    }

    if (line === '#EXT-X-DISCONTINUITY') {
      if (cur) { segs.push(cur); cur = null; }
      discPending = true;
      started = true;
      continue;
    }
    if (line === '#EXT-X-ENDLIST') {
      if (cur) { segs.push(cur); cur = null; }
      trailer.push(raw);
      continue;
    }

    if (line.startsWith('#EXTINF')) {
      if (cur) { segs.push(cur); cur = null; }
      cur = newSeg();
      cur.lines.push(raw);
      started = true;
      continue;
    }

    if (line && !line.startsWith('#')) {
      // URI line
      if (!cur) cur = newSeg();
      cur.lines.push(raw);
      cur.uri = line;
      if (isAdUrl(line)) cur.ad = true;
      started = true;
      continue;
    }

    // ── tag lines ──
    if (line.startsWith('#EXT-X-CUE-OUT')) cueOut = true;
    else if (line.startsWith('#EXT-X-CUE-IN')) cueOut = false;
    else if (
      line.startsWith('#EXT-OATCLS') ||
      line.startsWith('#EXT-X-SCTE35') ||
      line.startsWith('#EXT-X-PLACEMENT-OPPORTUNITY')
    ) {
      markerPending = true;
    } else if (line.startsWith('#EXT-X-DATERANGE') && AD_DATERANGE_RE.test(line)) {
      // interstitial / ad break reference — remove + count as blocked stream
      if (/X-ASSET-URI|X-ASSET-LIST/i.test(line)) {
        // External ad playlist ("luồng QC") — chặn tại đây, nội dung phía sau vẫn là phim
        result.removedStreams++;
      } else {
        // Ad break chèn inline — các segment phía sau là QC
        markerPending = true;
      }
      result.changed = true;
      continue;
    }

    if (cur) cur.lines.push(raw);
    else if (!started) header.push(raw);
    else pendingTags.push(raw);
  }
  if (cur) segs.push(cur);

  // Pass 2: mark "ad runs" — discontinuity-bounded runs that are entirely
  // foreign (different host / different media extension) vs. dominant content.
  const contentSegs = segs.filter(s => s.uri && !s.ad);
  const hostCount = new Map<string, number>();
  const extCount = new Map<string, number>();
  for (const s of contentSegs) {
    const h = hostOf(s.uri, baseUrl);
    if (h) hostCount.set(h, (hostCount.get(h) || 0) + 1);
    const e = extOf(s.uri);
    if (e) extCount.set(e, (extCount.get(e) || 0) + 1);
  }
  const dominantHost = [...hostCount.entries()].sort((a, b) => b[1] - a[1])[0]?.[0] || '';
  const dominantExt = [...extCount.entries()].sort((a, b) => b[1] - a[1])[0]?.[0] || '';

  // group into runs at discontinuity boundaries
  type Run = { segs: Seg[]; boundary: boolean };
  const runs: Run[] = [{ segs: [], boundary: false }];
  for (const s of segs) {
    if (s.discBefore) runs.push({ segs: [], boundary: true });
    runs[runs.length - 1].segs.push(s);
  }

  runs.forEach((run, i) => {
    const withUri = run.segs.filter(s => s.uri);
    if (withUri.length === 0) return;
    const hosts = new Set(withUri.map(s => hostOf(s.uri, baseUrl)).filter(Boolean));
    const exts = new Set(withUri.map(s => extOf(s.uri)).filter(Boolean));
    const foreignHost = dominantHost !== '' && [...hosts].every(h => h !== dominantHost);
    const foreignExt = dominantExt !== '' && [...exts].every(e => e !== dominantExt);
    const bounded = run.boundary || i < runs.length - 1;
    if (foreignHost || (foreignExt && bounded)) {
      withUri.forEach(s => { s.ad = true; });
    }
  });

  // Pass 3: rebuild the playlist without ad segments.
  const out: string[] = [...header];
  let removedSegments = 0;
  let removedStreams = result.removedStreams; // may already count DATERANGE assets
  let removedAny = result.changed;
  let lastWasContent = false;
  let removedSinceLastContent = false;

  runs.forEach(run => {
    const kept = run.segs.filter(s => !s.ad);
    const removed = run.segs.filter(s => s.ad && s.uri);
    removedSegments += removed.length;
    if (removed.length > 0) {
      removedAny = true;
      removedSinceLastContent = true;
      if (kept.length === 0) removedStreams++;
    }
    if (kept.length === 0) return;

    if (lastWasContent && (run.boundary || removedSinceLastContent)) {
      if (out[out.length - 1]?.trim() !== '#EXT-X-DISCONTINUITY') {
        out.push('#EXT-X-DISCONTINUITY');
      }
    }

    for (const s of kept) {
      for (const l of s.lines) {
        const t = l.trim();
        if (
          AD_TAG_PREFIXES.some(p => t.startsWith(p)) ||
          (t.startsWith('#EXT-X-DATERANGE') && AD_DATERANGE_RE.test(t))
        ) {
          removedAny = true;
          continue;
        }
        out.push(l);
      }
    }
    lastWasContent = true;
    removedSinceLastContent = false;
  });

  out.push(...trailer);

  result.changed = removedAny;
  result.removedSegments = removedSegments;
  result.removedStreams = removedStreams;
  result.text = out.join('\n');
  return result;
};

/** Sanitize + cập nhật thống kê (dùng cho player & download). */
export const cleanPlaylist = (text: string, baseUrl?: string): SanitizeResult => {
  const r = sanitizeM3u8(text, baseUrl);
  if (r.changed) {
    bump({
      blockedSegments: stats.blockedSegments + r.removedSegments,
      blockedStreams: stats.blockedStreams + (r.removedStreams || (r.removedSegments > 0 ? 1 : 0)),
    });
  }
  return r;
};

/* ── hls.js guarded loader ────────────────────────────────── */

/**
 * Loader thay thế cho hls.js:
 *  - Playlist (.m3u8) → làm sạch trước khi hls.js parse.
 *  - Mọi request dính URL QC → chặn, không tải.
 */
export const createAdGuardedLoader = (BaseLoader: any): any => {
  return class AdGuardedLoader extends BaseLoader {
    load(context: any, config: any, callbacks: any) {
      const url: string = context?.url || '';

      if (isAdUrl(url)) {
        bump({ blockedRequests: stats.blockedRequests + 1, blockedStreams: stats.blockedStreams + 1 });
        setTimeout(() => {
          try {
            callbacks.onError(
              { code: 410, text: '[Anti-Ads] Blocked ad request' },
              context,
              { url },
              'ad-blocked'
            );
          } catch { /* noop */ }
        }, 0);
        return;
      }

      const wrapped = {
        ...callbacks,
        onSuccess: (response: any, respStats: any, ctx: any, networkDetails: any) => {
          try {
            const data = response?.data;
            const asText = typeof data === 'string' ? data : '';
            if (asText.includes('#EXTM3U')) {
              const cleaned = cleanPlaylist(asText, url);
              if (cleaned.changed) {
                response = { ...response, data: cleaned.text };
              }
            }
          } catch { /* never break playback */ }
          callbacks.onSuccess(response, respStats, ctx, networkDetails);
        },
      };
      super.load(context, config, wrapped);
    }
  };
};

/** Config hls.js đã bật Anti-Ads. */
export const adGuardedHlsConfig = (hlsJs: typeof Hls): Record<string, any> => ({
  loader: createAdGuardedLoader((hlsJs as any).DefaultConfig.loader),
});
