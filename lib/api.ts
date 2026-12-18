/* ============================================================
   KKPhim API client  ·  https://kkphim.com/
   Base URL: https://phimapi.com  (RESTful, JSON, UTF-8)
   Docs:     https://kkphim.com/api-document
   ============================================================ */

import type React from 'react';

export const API_BASE = 'https://phimapi.com';
export const IMG_CDN = 'https://phimimg.com';
export const API_SOURCE = 'KKPHIM';

/* ── Types ────────────────────────────────────────────────── */

export type ApiCategory = { name: string; slug: string; id?: string };

export type Movie = {
  _id?: string;
  slug: string;
  name: string;
  origin_name?: string;
  content?: string;
  type?: string;
  status?: string;
  thumb_url: string;
  poster_url: string;
  time?: string;
  episode_current?: string;
  episode_total?: number;
  quality?: string;
  lang?: string;
  year?: number;
  view?: number;
  actor?: string[];
  director?: string[];
  trailer_url?: string;
  category?: ApiCategory[];
  country?: ApiCategory[];
  tmdb?: { id?: string | null; type?: string | null; vote_average?: number; vote_count?: number };
  imdb?: { id?: string | null; vote_average?: number; vote_count?: number };
  modified?: { time?: string };
  [key: string]: any;
};

export type Episode = {
  name: string;
  slug: string;
  filename?: string;
  link_embed?: string;
  link_m3u8?: string;
  server_name?: string;
};

export type Server = {
  server_name: string;
  is_ai?: boolean;
  server_data: Episode[];
};

export type MovieDetail = {
  movie: Movie;
  episodes: Server[];
};

export type Pagination = {
  totalItems: number;
  totalItemsPerPage: number;
  currentPage: number;
  totalPages?: number;
  pageRanges?: number;
};

/* ── Response helpers ─────────────────────────────────────── */

export const isApiSuccess = (payload: any) => {
  if (!payload || typeof payload !== 'object') return false;
  return payload.status === 'success' || payload.status === true;
};

/** Works with both v1 shape (`data.items`) and classic shape (top-level `items`). */
export const getApiItems = (payload: any): any[] => {
  if (!payload || typeof payload !== 'object') return [];
  const items = payload?.data?.items ?? payload?.items;
  return Array.isArray(items) ? items : [];
};

export const getPagination = (payload: any): Pagination | null => {
  if (!payload || typeof payload !== 'object') return null;
  const pag = payload?.data?.params?.pagination ?? payload?.data?.pagination ?? payload?.pagination;
  return pag && typeof pag === 'object' ? pag : null;
};

/* ── Image resolution ─────────────────────────────────────── */

/**
 * KKPhim returns images as absolute URLs (`https://phimimg.com/upload/vod/...`)
 * or CDN-relative paths (`uploads/movies/20261218/...`). Normalize to absolute.
 */
export const resolveImage = (url?: string | null): string => {
  if (!url) return '';
  const trimmed = String(url).trim();
  if (!trimmed) return '';
  if (/^https?:\/\//i.test(trimmed)) return trimmed;
  if (trimmed.startsWith('//')) return `https:${trimmed}`;
  return `${IMG_CDN}/${trimmed.replace(/^\/+/, '')}`;
};

/** Inline SVG placeholder — no external image service needed. */
export const FALLBACK_POSTER =
  'data:image/svg+xml;utf8,' +
  encodeURIComponent(
    `<svg xmlns="http://www.w3.org/2000/svg" width="300" height="450" viewBox="0 0 300 450">
      <defs>
        <linearGradient id="g" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0%" stop-color="#0b1a16"/>
          <stop offset="55%" stop-color="#0f2620"/>
          <stop offset="100%" stop-color="#12352b"/>
        </linearGradient>
      </defs>
      <rect width="300" height="450" fill="url(#g)"/>
      <circle cx="150" cy="185" r="52" fill="none" stroke="#7ef7c7" stroke-opacity="0.35" stroke-width="3"/>
      <path d="M133 158 L186 185 L133 212 Z" fill="#7ef7c7" fill-opacity="0.5"/>
      <text x="150" y="290" text-anchor="middle" font-family="monospace" font-size="17" letter-spacing="3" fill="#7ef7c7" fill-opacity="0.55">T-ANIME</text>
      <text x="150" y="318" text-anchor="middle" font-family="monospace" font-size="11" letter-spacing="2" fill="#9abeb2" fill-opacity="0.6">NO IMAGE</text>
    </svg>`
  );

export const onImgError = (e: React.SyntheticEvent<HTMLImageElement>) => {
  const img = e.currentTarget;
  if (img.dataset.fallback === '1') return;
  img.dataset.fallback = '1';
  img.src = FALLBACK_POSTER;
};

/* ── Normalizers ──────────────────────────────────────────── */

export const normalizeMovie = (raw: any): Movie => {
  if (!raw || typeof raw !== 'object') {
    return { slug: '', name: '', thumb_url: FALLBACK_POSTER, poster_url: FALLBACK_POSTER };
  }
  return {
    ...raw,
    slug: raw.slug ?? raw._id ?? '',
    name: raw.name ?? raw.origin_name ?? 'Không rõ',
    origin_name: raw.origin_name ?? '',
    thumb_url: resolveImage(raw.thumb_url) || resolveImage(raw.poster_url) || FALLBACK_POSTER,
    poster_url: resolveImage(raw.poster_url) || resolveImage(raw.thumb_url) || FALLBACK_POSTER,
  };
};

export const normalizeMovies = (list: any[]): Movie[] =>
  (Array.isArray(list) ? list : []).filter(Boolean).map(normalizeMovie);

/* ── Fetch core ───────────────────────────────────────────── */

const apiGet = async (path: string): Promise<any> => {
  const res = await fetch(`${API_BASE}${path}`, {
    headers: { accept: 'application/json' },
  });
  if (!res.ok) throw new Error(`KKPhim API ${res.status}: ${path}`);
  return res.json();
};

/* ── Endpoints ────────────────────────────────────────────── */

/** Trang chủ — phim cập nhật hôm nay (v1). */
export const fetchHome = async (page = 1) => {
  return apiGet(`/v1/api/home?page=${page}`);
};

/** Danh sách phim mới cập nhật (cổ điển, kèm pathImage). */
export const fetchNewMovies = async (page = 1) => {
  return apiGet(`/danh-sach/phim-moi-cap-nhat?page=${page}`);
};

export type ListType = 'phim-le' | 'phim-bo' | 'hoat-hinh' | 'tv-shows' | 'phim-chieu-rap';

/** Danh sách theo loại: phim-le | phim-bo | hoat-hinh | tv-shows | phim-chieu-rap. */
export const fetchMovies = async (type: ListType | string = 'phim-bo', page = 1, limit?: number) => {
  const qs = new URLSearchParams({ page: String(page) });
  if (limit) qs.set('limit', String(limit));
  return apiGet(`/v1/api/danh-sach/${type}?${qs}`);
};

/** Chi tiết phim + danh sách tập (mỗi tập có link_m3u8 / link_embed). */
export const fetchMovieDetails = async (slug: string): Promise<MovieDetail> => {
  const data = await apiGet(`/phim/${encodeURIComponent(slug)}`);
  const servers: Server[] = (Array.isArray(data?.episodes) ? data.episodes : []).map((s: any) => ({
    server_name: s?.server_name || 'Server',
    is_ai: !!s?.is_ai,
    server_data: (Array.isArray(s?.server_data) ? s.server_data : []).map((e: any) => ({
      name: e?.name ?? '1',
      slug: e?.slug ?? e?.name ?? '1',
      filename: e?.filename,
      link_embed: e?.link_embed,
      link_m3u8: e?.link_m3u8,
      server_name: s?.server_name || 'Server',
    })),
  }));
  return {
    movie: normalizeMovie(data?.movie),
    episodes: servers.filter(s => s.server_data.length > 0),
  };
};

export const searchMovies = async (keyword: string, page = 1, limit = 24) => {
  const qs = new URLSearchParams({ keyword, page: String(page), limit: String(limit) });
  return apiGet(`/v1/api/tim-kiem?${qs}`);
};

export const fetchMoviesByGenre = async (genre: string, page = 1, limit = 24) => {
  const qs = new URLSearchParams({ page: String(page), limit: String(limit) });
  return apiGet(`/v1/api/the-loai/${encodeURIComponent(genre)}?${qs}`);
};

export const fetchMoviesByCountry = async (country: string, page = 1, limit = 24) => {
  const qs = new URLSearchParams({ page: String(page), limit: String(limit) });
  return apiGet(`/v1/api/quoc-gia/${encodeURIComponent(country)}?${qs}`);
};

export const fetchMoviesByYear = async (year: string | number, page = 1, limit = 24) => {
  const qs = new URLSearchParams({ page: String(page), limit: String(limit) });
  return apiGet(`/v1/api/nam/${encodeURIComponent(String(year))}?${qs}`);
};

export const fetchGenres = async () => apiGet('/the-loai');
export const fetchCountries = async () => apiGet('/quoc-gia');
