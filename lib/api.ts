/* Nguồn C public API: https://phim.nguonc.com/api-document */

import type React from 'react';
import { readJsonResponse } from '@/lib/http';

export const API_BASE = 'https://phim.nguonc.com/api';
export const IMG_CDN = 'https://img.nguonc.com';
export const API_SOURCE = 'NGUONC';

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
  const pag = payload?.paginate ?? payload?.data?.params?.pagination ?? payload?.data?.pagination ?? payload?.pagination;
  if (!pag || typeof pag !== 'object') return null;
  return { totalItems: Number(pag.total_items ?? pag.totalItems ?? 0), totalItemsPerPage: Number(pag.items_per_page ?? pag.totalItemsPerPage ?? 10), currentPage: Number(pag.current_page ?? pag.currentPage ?? 1), totalPages: Number(pag.total_page ?? pag.totalPages ?? 1) };

};

/* ── Image resolution ─────────────────────────────────────── */

/** Resolve image paths returned by Nguồn C. */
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

const categoryGroup = (raw: any, group: string): ApiCategory[] => {
  if (!raw || Array.isArray(raw) || typeof raw !== 'object') return [];
  const groups = Object.values(raw) as any[];
  const values = groups.find(item => item?.group?.name === group)?.list;
  return Array.isArray(values) ? values.filter(item => typeof item?.name === 'string').map(item => ({ name: item.name, slug: item.slug || item.name, id: item.id })) : [];
};
const people = (value: unknown): string[] => Array.isArray(value) ? value.filter((v): v is string => typeof v === 'string') : typeof value === 'string' ? value.split(',').map(v => v.trim()).filter(Boolean) : [];

export const normalizeMovie = (raw: any): Movie => {
  if (!raw || typeof raw !== 'object') return { slug: '', name: '', thumb_url: FALLBACK_POSTER, poster_url: FALLBACK_POSTER };
  return {
    ...raw,
    _id: raw.id ?? raw._id,
    slug: raw.slug ?? '',
    name: raw.name ?? raw.original_name ?? 'Không rõ',
    origin_name: raw.original_name ?? raw.origin_name ?? '',
    content: raw.description ?? raw.content ?? '',
    episode_current: raw.current_episode ?? raw.episode_current,
    episode_total: raw.total_episodes ?? raw.episode_total,
    lang: raw.language ?? raw.lang,
    actor: people(raw.casts ?? raw.actor),
    director: people(raw.director),
    year: Number(raw.year) || undefined,
    category: categoryGroup(raw.category, 'Thể loại'),
    country: categoryGroup(raw.category, 'Quốc gia'),
    thumb_url: resolveImage(raw.thumb_url || raw.thumb_url_webp || raw.poster_url) || FALLBACK_POSTER,
    poster_url: resolveImage(raw.poster_url || raw.poster_url_webp || raw.thumb_url) || FALLBACK_POSTER,
  };
};

export const normalizeMovies = (list: any[]): Movie[] =>
  (Array.isArray(list) ? list : []).filter(Boolean).map(normalizeMovie);

/* ── Fetch core ───────────────────────────────────────────── */

const apiGet = async (path: string): Promise<any> => {
  const res = await fetch(`${API_BASE}${path}`, {
    headers: { accept: 'application/json' },
  });
  return readJsonResponse(res, 'Không thể kết nối Nguồn C. Vui lòng thử lại sau.');
};

/* ── Endpoints ────────────────────────────────────────────── */

/** Nguồn C trả danh sách 10 phim mỗi trang. */
export const fetchHome = (page = 1) => apiGet(`/films/phim-moi-cap-nhat?page=${page}`);
export const fetchNewMovies = fetchHome;
export type ListType = 'phim-le' | 'phim-bo' | 'hoat-hinh' | 'tv-shows' | 'phim-chieu-rap';
export const fetchMovies = (type: ListType | string = 'phim-bo', page = 1, _limit?: number) => apiGet(`/films/danh-sach/${encodeURIComponent(type)}?page=${page}`);

const safeMediaUrl = (value: unknown): string | undefined => {
  if (typeof value !== 'string' || !value.trim()) return undefined;
  try { const url = new URL(value); return url.protocol === 'https:' || url.protocol === 'http:' ? url.href : undefined; } catch { return undefined; }
};

const directPlaylistUrl = (value: unknown): string | undefined => {
  const safe = safeMediaUrl(value);
  if (!safe) return undefined;
  try { return /\.m3u8$/i.test(new URL(safe).pathname) ? safe : undefined; } catch { return undefined; }
};

/** Chi tiết và tập được trả về trong movie.episodes; nhiều tập chỉ có embed. */
export const fetchMovieDetails = async (slug: string): Promise<MovieDetail> => {
  const data = await apiGet(`/film/${encodeURIComponent(slug)}`);
  if (!isApiSuccess(data) || !data.movie || typeof data.movie !== 'object') throw new Error('Không tìm thấy phim trên Nguồn C.');
  const servers: Server[] = (Array.isArray(data.movie.episodes) ? data.movie.episodes : []).map((s: any) => ({
    server_name: s?.server_name || 'Server',
    is_ai: !!s?.is_ai,
    server_data: (Array.isArray(s?.items) ? s.items : []).map((e: any) => ({
      name: String(e?.name ?? '1'),
      slug: String(e?.slug ?? e?.name ?? '1'),
      filename: e?.filename,
      link_embed: directPlaylistUrl(e?.embed) ? undefined : safeMediaUrl(e?.embed ?? e?.link_embed),
      link_m3u8: safeMediaUrl(e?.m3u8) || safeMediaUrl(e?.link_m3u8) || directPlaylistUrl(e?.file) || directPlaylistUrl(e?.url) || directPlaylistUrl(e?.embed),
      server_name: s?.server_name || 'Server',
    })).filter((e: Episode) => e.link_embed || e.link_m3u8),
  }));
  return { movie: normalizeMovie(data.movie), episodes: servers.filter(s => s.server_data.length > 0) };
};

export const searchMovies = (keyword: string, page = 1, _limit = 24) => {
  const qs = new URLSearchParams({ keyword, page: String(page) });
  return apiGet(`/films/search?${qs}`);
};
const genreAliases: Record<string, string> = { 'hai-huoc': 'phim-hai', 'am-nhac': 'phim-nhac' };
export const fetchMoviesByGenre = (genre: string, page = 1, _limit = 24) => apiGet(`/films/the-loai/${encodeURIComponent(genreAliases[genre] || genre)}?page=${page}`);
export const fetchMoviesByCountry = (country: string, page = 1, _limit = 24) => apiGet(`/films/quoc-gia/${encodeURIComponent(country)}?page=${page}`);
export const fetchMoviesByYear = (year: string | number, page = 1, _limit = 24) => apiGet(`/films/nam-phat-hanh/${encodeURIComponent(String(year))}?page=${page}`);
