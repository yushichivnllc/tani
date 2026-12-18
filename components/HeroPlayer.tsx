'use client';

import React, { useState, useEffect, useRef, useCallback } from 'react';
import { PlayCircle, Heart, Download, Share2, Star, Clock, MonitorPlay, Cast, Play, Pause, Volume2, VolumeX, Maximize, Minimize, Settings, Subtitles, SkipForward, Users, RotateCcw, RotateCw, Check, Shield, ShieldAlert, AlertTriangle, RefreshCw, Calendar, Globe, Layers, X } from 'lucide-react';
import { useAppContext } from '@/lib/store';
import { fetchMovieDetails, resolveImage, FALLBACK_POSTER, type Server } from '@/lib/api';
import { adGuardedHlsConfig, cleanPlaylist, subscribeAdBlockStats, resetAdBlockStats, isAdUrl, type AdBlockStats } from '@/lib/hlsAdBlock';
import Hls from 'hls.js';

const EP_CHUNK_SIZE = 100;

export const HeroPlayer = () => {
 const { currentMovieSlug, setCurrentMovieSlug, favorites, toggleFavorite, history, addToHistory, updateHistoryProgress, updateHistorySnapshot, addDownload, setIsWatchPartyOpen, roomId, sendP2PMessage, setVideoSyncCallback, unreadCount } = useAppContext();
 const [movieData, setMovieData] = useState<any>(null);
 const [servers, setServers] = useState<Server[]>([]);
 const [activeServerIdx, setActiveServerIdx] = useState(0);
 const [episodes, setEpisodes] = useState<any[]>([]);
 const [activeEpisode, setActiveEpisode] = useState<any>(null);
 const [currentEpChunk, setCurrentEpChunk] = useState(0);
 const [isLoading, setIsLoading] = useState(false);
 const [loadError, setLoadError] = useState<string | null>(null);
 const [isDownloading, setIsDownloading] = useState(false);
 const [downloadProgress, setDownloadProgress] = useState(0);
 const [isAutoPlay, setIsAutoPlay] = useState(true);
 const [isShareCopied, setIsShareCopied] = useState(false);
 const [isExpanded, setIsExpanded] = useState(false);
 const [adStats, setAdStats] = useState<AdBlockStats>({ blockedStreams: 0, blockedSegments: 0, blockedRequests: 0 });
 const [adToast, setAdToast] = useState(false);
 const adToastShownRef = useRef(false);

 const handleShare = () => {
 const url = window.location.href;
 navigator.clipboard.writeText(url);
 setIsShareCopied(true);
 setTimeout(() => setIsShareCopied(false), 2000);
 };

 // Custom Video Player States
 const videoRef = useRef<HTMLVideoElement>(null);
 const playerContainerRef = useRef<HTMLDivElement>(null);
 const controlsTimeoutRef = useRef<NodeJS.Timeout | null>(null);
 const hlsRef = useRef<Hls | null>(null);
 
 const [isPlaying, setIsPlaying] = useState(false);
 const [progress, setProgress] = useState(0);
 const [duration, setDuration] = useState(0);
 const [volume, setVolume] = useState(1);
 const [isMuted, setIsMuted] = useState(false);
 const [playbackRate, setPlaybackRate] = useState(1);
 const [isFullscreen, setIsFullscreen] = useState(false);
 const [showControls, setShowControls] = useState(true);
 const [showSpeedMenu, setShowSpeedMenu] = useState(false);
 const [isBuffering, setIsBuffering] = useState(false);
 const lastSnapshotTimeRef = useRef(0);
 const movieSlugRef = useRef<string | null>(null);

 // Keep movieSlugRef in sync
 useEffect(() => {
 movieSlugRef.current = movieData?.slug || null;
 }, [movieData]);

 // Capture a frame from the video element as base64 JPEG
 const captureSnapshot = useCallback(() => {
 const video = videoRef.current;
 const slug = movieSlugRef.current;
 if (!video || !slug || video.readyState < 2 || video.videoWidth === 0) return;
 try {
 const canvas = document.createElement('canvas');
 const scale = Math.min(1, 400 / video.videoWidth);
 canvas.width = video.videoWidth * scale;
 canvas.height = video.videoHeight * scale;
 const ctx = canvas.getContext('2d');
 if (!ctx) return;
 ctx.drawImage(video, 0, 0, canvas.width, canvas.height);
 const dataUrl = canvas.toDataURL('image/jpeg', 0.7);
 updateHistorySnapshot(slug, dataUrl);
 } catch (e) {
 // CORS or tainted canvas — silently ignore
 }
 }, [updateHistorySnapshot]);

 // Synchronous snapshot save (for beforeunload where state updates don't work)
 const captureSnapshotSync = useCallback(() => {
 const video = videoRef.current;
 const slug = movieSlugRef.current;
 if (!video || !slug || video.readyState < 2 || video.videoWidth === 0) return;
 try {
 const canvas = document.createElement('canvas');
 const scale = Math.min(1, 400 / video.videoWidth);
 canvas.width = video.videoWidth * scale;
 canvas.height = video.videoHeight * scale;
 const ctx = canvas.getContext('2d');
 if (!ctx) return;
 ctx.drawImage(video, 0, 0, canvas.width, canvas.height);
 const dataUrl = canvas.toDataURL('image/jpeg', 0.7);
 // Write directly to localStorage (React state won't flush during beforeunload)
 const raw = localStorage.getItem('tanime_history');
 if (raw) {
 const hist = JSON.parse(raw);
 const updated = hist.map((h: any) => h.slug === slug ? { ...h, snapshot: dataUrl } : h);
 localStorage.setItem('tanime_history', JSON.stringify(updated));
 }
 } catch (e) { /* ignore */ }
 }, []);

 // Capture snapshot on page leave / tab hide
 useEffect(() => {
 const handleBeforeUnload = () => captureSnapshotSync();
 const handleVisibilityChange = () => {
 if (document.visibilityState === 'hidden') captureSnapshotSync();
 };
 window.addEventListener('beforeunload', handleBeforeUnload);
 document.addEventListener('visibilitychange', handleVisibilityChange);
 return () => {
 window.removeEventListener('beforeunload', handleBeforeUnload);
 document.removeEventListener('visibilitychange', handleVisibilityChange);
 };
 }, [captureSnapshotSync]);

 // Capture snapshot before switching to a different movie
 useEffect(() => {
 return () => {
 captureSnapshotSync();
 };
 }, [currentMovieSlug, captureSnapshotSync]);
 
 // Subtitle States
 const [subtitleTracks, setSubtitleTracks] = useState<any[]>([]);
 const [currentSubtitleIdx, setCurrentSubtitleIdx] = useState<number>(-1);
 const [showSubMenu, setShowSubMenu] = useState(false);

 // Skip Control Setup
 const lastTapRef = useRef<{ time: number } | null>(null);
 const [doubleTapSide, setDoubleTapSide] = useState<'left' | 'right' | null>(null);

 const skipTime = (amount: number) => {
 if (videoRef.current) {
 let nextTime = videoRef.current.currentTime + amount;
 nextTime = Math.max(0, Math.min(nextTime, duration));
 videoRef.current.currentTime = nextTime;
 setProgress(nextTime);
 if (roomId) sendP2PMessage('VIDEO_SYNC', { action: 'SEEK', time: nextTime });
 
 setDoubleTapSide(amount > 0 ? 'right' : 'left');
 setTimeout(() => setDoubleTapSide(null), 500);
 }
 };

 const handleVideoTouchStart = (e: React.TouchEvent) => {
 const now = Date.now();
 const touch = e.touches[0];
 if (lastTapRef.current && now - lastTapRef.current.time < 300) {
 const rect = e.currentTarget.getBoundingClientRect();
 const xPos = touch.clientX - rect.left;
 if (xPos > rect.width / 2) skipTime(10);
 else skipTime(-10);
 lastTapRef.current = null;
 } else {
 lastTapRef.current = { time: now };
 }
 };

 const handleDoubleClick = (e: React.MouseEvent) => {
 const rect = e.currentTarget.getBoundingClientRect();
 const xPos = e.clientX - rect.left;
 if (xPos > rect.width / 2) skipTime(10);
 else skipTime(-10);
 };

 // Sync P2P Setup
 useEffect(() => {
 setVideoSyncCallback((data: any) => {
 if (!videoRef.current) return;
 if (data.action === 'PLAY') {
 videoRef.current.currentTime = data.time;
 videoRef.current.play().catch(() => {});
 } else if (data.action === 'PAUSE') {
 videoRef.current.currentTime = data.time;
 videoRef.current.pause();
 } else if (data.action === 'SEEK') {
 videoRef.current.currentTime = data.time;
 setProgress(data.time);
 }
 });
 }, [setVideoSyncCallback]);

 // Anti-Ads stats subscription (per-episode)
 useEffect(() => {
 const unsub = subscribeAdBlockStats((s) => {
 setAdStats(s);
 if (s.blockedStreams > 0 && !adToastShownRef.current) {
 adToastShownRef.current = true;
 setAdToast(true);
 setTimeout(() => setAdToast(false), 5000);
 }
 });
 return unsub;
 }, [activeEpisode]);

 useEffect(() => {
 const loadMovie = async () => {
 if (!currentMovieSlug) return;
 setIsLoading(true);
 setLoadError(null);
 try {
 const { movie, episodes: serverList } = await fetchMovieDetails(currentMovieSlug);
 if (movie && serverList.length > 0) {
 setMovieData(movie);
 setServers(serverList);
 
 const historyItem = history.find(h => h.slug === currentMovieSlug);
 let targetServerIdx = 0;
 let targetEpIndex = 0;
 
 if (historyItem && historyItem.epName) {
 outer: for (let s = 0; s < serverList.length; s++) {
 const foundIdx = serverList[s].server_data.findIndex((e: any) => e.name === historyItem.epName);
 if (foundIdx !== -1) {
 targetServerIdx = s;
 targetEpIndex = foundIdx;
 break outer;
 }
 }
 }
 
 setActiveServerIdx(targetServerIdx);
 const eps = serverList[targetServerIdx].server_data;
 setEpisodes(eps);
 setActiveEpisode(eps[targetEpIndex] || eps[0] || null);
 setCurrentEpChunk(Math.floor(targetEpIndex / EP_CHUNK_SIZE));

 const fallbackEpisodeName = eps[targetEpIndex]?.name || eps[0]?.name || 'Tập 1';
 const alreadyInHistory = history.some(h => h.slug === currentMovieSlug);
 if (!alreadyInHistory) {
 addToHistory(movie, fallbackEpisodeName, 0);
 }
 } else if (movie) {
 setMovieData(movie);
 setServers([]);
 setEpisodes([]);
 setActiveEpisode(null);
 setLoadError('Phim này chưa có tập phim để phát.');
 } else {
 setLoadError('Không tìm thấy thông tin phim.');
 }
 } catch (error) {
 console.error(error);
 setLoadError('Không thể tải dữ liệu phim. Kiểm tra kết nối mạng và thử lại.');
 } finally {
 setIsLoading(false);
 }
 };
 loadMovie();
 }, [currentMovieSlug]); // Intentionally not including history to avoid reloading when history changes

 // Đổi server (Vietsub / Lồng tiếng / ...)
 const handleSelectServer = (idx: number) => {
 if (idx === activeServerIdx || !servers[idx]) return;
 const eps = servers[idx].server_data;
 setActiveServerIdx(idx);
 setEpisodes(eps);
 setActiveEpisode(eps[0] || null);
 setCurrentEpChunk(0);
 if (movieData && eps[0]) addToHistory(movieData, eps[0].name);
 };

 const handleSelectEpisode = (idx: number) => {
 const ep = episodes[idx];
 setActiveEpisode(ep);
 setCurrentEpChunk(Math.floor(idx / EP_CHUNK_SIZE));
 if (movieData) addToHistory(movieData, ep.name);
 
 const offset = window.innerWidth <= 1024 ? 80 : 0;
 const mainCol = document.querySelector('.main-column');
 if (mainCol) {
 const topPos = mainCol.getBoundingClientRect().top + window.scrollY - offset;
 window.scrollTo({ top: topPos, behavior: 'smooth' });
 }
 };

 const playNextEpisode = () => {
 if (!activeEpisode || episodes.length === 0) return;
 
 const currentIndex = episodes.indexOf(activeEpisode);
 if (currentIndex !== -1 && currentIndex < episodes.length - 1) {
 handleSelectEpisode(currentIndex + 1);
 }
 };

 // --- Custom Video Player Logic ---
 useEffect(() => {
 if (!activeEpisode?.link_m3u8 || !videoRef.current) return;
 const video = videoRef.current;
 let hls: Hls | null = null;
 let revokedBlobUrl: string | null = null;
 
 setIsPlaying(false);
 setProgress(0);
 setIsBuffering(true);
 setSubtitleTracks([]);
 setCurrentSubtitleIdx(-1);
 // Anti-Ads: thống kê riêng cho từng tập phim
 adToastShownRef.current = false;
 resetAdBlockStats();

 if (Hls.isSupported()) {
 hls = new Hls({ maxBufferLength: 30, maxMaxBufferLength: 60, ...adGuardedHlsConfig(Hls) });
 hlsRef.current = hls; // Store ref to interact later
 
 hls.loadSource(activeEpisode.link_m3u8);
 hls.attachMedia(video);
 
 hls.on(Hls.Events.MANIFEST_PARSED, () => {
 setIsBuffering(false);
 video.play().catch(e => console.log('Auto-play prevented:', e));
 });
 
 // Manage Subtitles from Hls.js
 hls.on(Hls.Events.SUBTITLE_TRACKS_UPDATED, (_, data) => {
 setSubtitleTracks(data.subtitleTracks || []);
 });
 hls.on(Hls.Events.SUBTITLE_TRACK_SWITCH, (_, data) => {
 setCurrentSubtitleIdx(data.id);
 });

 hls.on(Hls.Events.ERROR, (event, data) => {
 // Anti-Ads: request QC bị chặn — bỏ qua, không hồi phục/tải lại
 const err: any = data.error;
 if (err?.code === 410 || err?.adBlocked) return;
 if (data.fatal) {
 switch (data.type) {
 case Hls.ErrorTypes.NETWORK_ERROR: hls?.startLoad(); break;
 case Hls.ErrorTypes.MEDIA_ERROR: hls?.recoverMediaError(); break;
 default: hls?.destroy(); break;
 }
 }
 });
 } else if (video.canPlayType('application/vnd.apple.mpegurl')) {
 // Safari native HLS — làm sạch playlist trước khi phát (chặn QC trong m3u8)
 (async () => {
 try {
 const res = await fetch(activeEpisode.link_m3u8);
 let manifest = await res.text();
 const cleaned = cleanPlaylist(manifest, activeEpisode.link_m3u8);
 manifest = cleaned.text;
 // Tuyệt đối hoá URI để blob URL hoạt động
 const base = activeEpisode.link_m3u8;
 manifest = manifest.split('\n').map((line: string) => {
 const t = line.trim();
 if (t && !t.startsWith('#')) {
 try { return new URL(t, base).href; } catch { return line; }
 }
 return line;
 }).join('\n');
 const blobUrl = URL.createObjectURL(new Blob([manifest], { type: 'application/vnd.apple.mpegurl' }));
 revokedBlobUrl = blobUrl;
 video.src = blobUrl;
 } catch {
 video.src = activeEpisode.link_m3u8;
 }
 })();
 video.addEventListener('loadedmetadata', () => {
 setIsBuffering(false);
 video.play().catch(e => console.log('Auto-play prevented:', e));
 
 // Fallback for native Safari
 const tracks = Array.from(video.textTracks || []);
 if (tracks.length > 0) {
 setSubtitleTracks(tracks.map((t, idx) => ({ id: idx, name: t.label || t.language || `Phụ đề ${idx+1}` })));
 const activeIndex = tracks.findIndex(t => t.mode === 'showing');
 setCurrentSubtitleIdx(activeIndex);
 }
 });
 }

 return () => {
 if (hls) {
 hls.destroy();
 }
 if (revokedBlobUrl) URL.revokeObjectURL(revokedBlobUrl);
 };
 }, [activeEpisode]);

 const changeSubtitle = (idx: number) => {
 if (hlsRef.current) {
 hlsRef.current.subtitleTrack = idx;
 } else if (videoRef.current) {
 Array.from(videoRef.current.textTracks).forEach((track, i) => {
 track.mode = i === idx ? 'showing' : 'disabled';
 });
 }
 setCurrentSubtitleIdx(idx);
 setShowSubMenu(false);
 };

 const handleTimeUpdate = () => {
 if (!videoRef.current) return;
 const currentTime = videoRef.current.currentTime;
 setProgress(currentTime);

 if (movieData && duration > 0) {
 const percent = Math.min(100, Math.max(0, Math.floor((currentTime / duration) * 100)));
 const epName = activeEpisode?.name || 'Tập 1';

 const hasHistory = history.some(h => h.slug === movieData.slug);
 if (!hasHistory) {
 addToHistory(movieData, epName, percent);
 } else {
 updateHistoryProgress(movieData.slug, percent);
 }

 const now = Date.now();
 if (now - lastSnapshotTimeRef.current > 15000) {
 lastSnapshotTimeRef.current = now;
 captureSnapshot();
 }
 }
 };

 const handleVideoEnded = () => {
 setIsPlaying(false);
 if (movieData) updateHistoryProgress(movieData.slug, 100);
 if (isAutoPlay) playNextEpisode();
 };

 const togglePlay = () => {
 if (videoRef.current) {
 if (videoRef.current.paused) {
 videoRef.current.play().catch(e => console.log('Play prevented:', e));
 if (roomId) sendP2PMessage('VIDEO_SYNC', { action: 'PLAY', time: videoRef.current.currentTime });
 } else {
 videoRef.current.pause();
 captureSnapshot();
 if (roomId) sendP2PMessage('VIDEO_SYNC', { action: 'PAUSE', time: videoRef.current.currentTime });
 }
 }
 };

 const handleSeek = (e: React.ChangeEvent<HTMLInputElement>) => {
 const time = Number(e.target.value);
 if (videoRef.current) {
 videoRef.current.currentTime = time;
 setProgress(time);
 if (roomId) sendP2PMessage('VIDEO_SYNC', { action: 'SEEK', time });
 }
 };

 const handleVolumeChange = (e: React.ChangeEvent<HTMLInputElement>) => {
 const vol = Number(e.target.value);
 if (videoRef.current) {
 videoRef.current.volume = vol;
 setVolume(vol);
 setIsMuted(vol === 0);
 }
 };

 const toggleMute = () => {
 if (videoRef.current) {
 const newMuted = !isMuted;
 videoRef.current.muted = newMuted;
 setIsMuted(newMuted);
 if (newMuted) setVolume(0);
 else setVolume(videoRef.current.volume > 0 ? videoRef.current.volume : 1);
 }
 };

 const changeSpeed = (rate: number) => {
 if (videoRef.current) {
 videoRef.current.playbackRate = rate;
 setPlaybackRate(rate);
 setShowSpeedMenu(false);
 }
 };

 const toggleFullscreen = () => {
 if (!playerContainerRef.current) return;
 if (!document.fullscreenElement) {
 playerContainerRef.current.requestFullscreen().catch((err) => console.log(err));
 } else {
 document.exitFullscreen().catch(err => console.log(err));
 }
 };

 // Sync Fullscreen State with ESC key
 useEffect(() => {
 const handleFsChange = () => setIsFullscreen(!!document.fullscreenElement);
 document.addEventListener('fullscreenchange', handleFsChange);
 return () => document.removeEventListener('fullscreenchange', handleFsChange);
 }, []);

 // Keyboard Navigation
 useEffect(() => {
 const handleKeyDown = (e: KeyboardEvent) => {
 if (document.activeElement?.tagName === 'INPUT' || document.activeElement?.tagName === 'TEXTAREA') return;
 if (!videoRef.current) return;

 switch (e.key) {
 case ' ':
 case 'Spacebar':
 e.preventDefault();
 togglePlay();
 setShowControls(true);
 break;
 case 'ArrowRight':
 e.preventDefault();
 {
 const next = Math.min(videoRef.current.currentTime + 10, videoRef.current.duration || 0);
 videoRef.current.currentTime = next;
 setProgress(next);
 setShowControls(true);
 }
 break;
 case 'ArrowLeft':
 e.preventDefault();
 {
 const prev = Math.max(videoRef.current.currentTime - 10, 0);
 videoRef.current.currentTime = prev;
 setProgress(prev);
 setShowControls(true);
 }
 break;
 case 'f':
 case 'F':
 e.preventDefault();
 toggleFullscreen();
 break;
 }
 };

 window.addEventListener('keydown', handleKeyDown);
 return () => window.removeEventListener('keydown', handleKeyDown);
 }, []);

 // Hide controls on idle
 const handleMouseMove = () => {
 setShowControls(true);
 if (controlsTimeoutRef.current) clearTimeout(controlsTimeoutRef.current);
 controlsTimeoutRef.current = setTimeout(() => {
 if (!videoRef.current?.paused) setShowControls(false);
 }, 3000);
 };
 
 const handleMouseLeave = () => {
 if (!videoRef.current?.paused) setShowControls(false);
 };

 const formatTime = (seconds: number) => {
 const h = Math.floor(seconds / 3600);
 const m = Math.floor((seconds % 3600) / 60);
 const s = Math.floor(seconds % 60);
 if (h > 0) return `${h}:${m < 10 ? '0' : ''}${m}:${s < 10 ? '0' : ''}${s}`;
 return `${m}:${s < 10 ? '0' : ''}${s}`;
 };

 const SKIP_INTRO_AMOUNT = 85; 
 const showSkipIntro = progress > 15 && progress < 180;

 const handleSkipIntro = () => {
 if (videoRef.current) {
 const nextTime = Math.min(videoRef.current.currentTime + SKIP_INTRO_AMOUNT, duration);
 videoRef.current.currentTime = nextTime;
 setProgress(nextTime);
 if (roomId) sendP2PMessage('VIDEO_SYNC', { action: 'SEEK', time: nextTime });
 }
 };
 // --- End Custom Player Logic ---

 const handleDownload = async () => {
 if (!movieData || !activeEpisode || isDownloading) return;
 const m3u8Link = activeEpisode.link_m3u8;
 if (!m3u8Link) { alert("Lỗi tải video!"); return; }

 setIsDownloading(true);
 setDownloadProgress(0);
 try {
 const fetchText = async (url: string) => { const res = await fetch(url); return await res.text(); };
 let manifest = await fetchText(m3u8Link);
 let baseUrl = m3u8Link.substring(0, m3u8Link.lastIndexOf('/') + 1);
 // Anti-Ads: loại luồng QC khỏi manifest trước khi tải
 manifest = cleanPlaylist(manifest, m3u8Link).text;

 if (manifest.includes('#EXT-X-STREAM-INF')) {
 const lines = manifest.split('\n'); let bestUrl = '';
 for (let i = 0; i < lines.length; i++) {
 if (lines[i].includes('#EXT-X-STREAM-INF')) { let n = lines[i+1].trim(); if(n) bestUrl = n; }
 }
 if (bestUrl) {
 if (!bestUrl.startsWith('http')) bestUrl = new URL(bestUrl, m3u8Link).href;
 manifest = await fetchText(bestUrl);
 manifest = cleanPlaylist(manifest, bestUrl).text;
 baseUrl = bestUrl.substring(0, bestUrl.lastIndexOf('/') + 1);
 }
 }

 const tsUrls = [];
 for (let line of manifest.split('\n')) {
 line = line.trim();
 if (line && !line.startsWith('#')) {
 const full = line.startsWith('http') ? line : new URL(line, baseUrl).href;
 if (!isAdUrl(full)) tsUrls.push(full); // Anti-Ads: bỏ segment QC
 }
 }
 if (tsUrls.length === 0) throw new Error("No TS");

 const chunks = new Array(tsUrls.length); let dlCount = 0;
 for (let i = 0; i < tsUrls.length; i += 5) {
 const batch = tsUrls.slice(i, i + 5);
 const promises = batch.map(async (url, idx) => {
 const res = await fetch(url); const buffer = await res.arrayBuffer();
 return { index: i + idx, buffer };
 });
 const results = await Promise.all(promises);
 for (const r of results) chunks[r.index] = r.buffer;
 dlCount += batch.length;
 setDownloadProgress(Math.floor((dlCount / tsUrls.length) * 100));
 }

 const blob = new Blob(chunks, { type: 'video/mp2t' });
 const url = window.URL.createObjectURL(blob);
 
 const a = document.createElement('a'); a.style.display = 'none'; a.href = url;
 a.download = `${movieData.slug}-tap-${activeEpisode.name}.ts`;
 document.body.appendChild(a); a.click(); window.URL.revokeObjectURL(url); document.body.removeChild(a);
 
 addDownload(movieData, activeEpisode.name);
 } catch (error) {
 if (confirm("Lỗi mạng/CORS. Mở link gốc để tải bằng phần mềm thứ 3?")) {
 const a = document.createElement('a'); a.href = m3u8Link; a.target = '_blank'; document.body.appendChild(a); a.click(); document.body.removeChild(a);
 }
 } finally {
 setIsDownloading(false);
 }
 };

 const handleCast = async () => {
 if (!activeEpisode?.link_m3u8) {
 alert("Không tìm thấy link video để cast!");
 return;
 }

 const loadCastApi = (): Promise<void> => {
 if ((window as any).cast) return Promise.resolve();
 return new Promise((resolve) => {
 (window as any).__onGCastApiAvailable = (isAvailable: boolean) => {
 if (isAvailable) {
 const cast = (window as any).cast;
 const chrome = (window as any).chrome;
 cast.framework.CastContext.getInstance().setOptions({
 receiverApplicationId: chrome.cast.media.DEFAULT_MEDIA_RECEIVER_APP_ID,
 autoJoinPolicy: chrome.cast.AutoJoinPolicy.ORIGIN_SCOPED
 });
 resolve();
 }
 };
 const script = document.createElement('script');
 script.src = 'https://www.gstatic.com/cv/js/sender/v1/cast_sender.js?loadCastFramework=1';
 document.body.appendChild(script);
 });
 };

 try {
 await loadCastApi();
 const cast = (window as any).cast;
 const chrome = (window as any).chrome;
 const context = cast.framework.CastContext.getInstance();
 
 let session = context.getCurrentSession();
 if (!session) {
 await context.requestSession();
 session = context.getCurrentSession();
 }

 if (session && activeEpisode.link_m3u8) {
 const mediaInfo = new chrome.cast.media.MediaInfo(activeEpisode.link_m3u8, 'application/x-mpegurl');
 
 // Add metadata for the cast screen
 const metadata = new chrome.cast.media.GenericMediaMetadata();
 metadata.title = movieData?.name ? `${movieData.name} - Tập ${activeEpisode.name}` : `Tập ${activeEpisode.name}`;
 if (movieData?.thumb_url) {
 metadata.images = [new chrome.cast.Image(resolveImage(movieData.thumb_url) || FALLBACK_POSTER)];
 }
 mediaInfo.metadata = metadata;

 const request = new chrome.cast.media.LoadRequest(mediaInfo);
 await session.loadMedia(request);
 alert('Đang cast lên thiết bị!');
 }
 } catch (e) {
 console.error('Cast error:', e);
 alert('Không thể cast. Vui lòng thử lại hoặc kiểm tra thiết bị của bạn (chỉ hỗ trợ trên trình duyệt Chrome/Edge có hỗ trợ Cast).');
 }
 };

 const isLiked = movieData ? favorites.some(f => f.slug === movieData.slug) : false;

 const totalChunks = Math.ceil(episodes.length / EP_CHUNK_SIZE);
 const startIdx = currentEpChunk * EP_CHUNK_SIZE;
 const endIdx = startIdx + EP_CHUNK_SIZE;
 const epsToRender = episodes.slice(startIdx, endIdx);

 return (
 <div className="flex flex-col lg:flex-row gap-8 items-stretch w-full max-md:gap-4 max-md:p-0">
 {/* Left: Video Player & Info */}
 <div className="flex-1 flex flex-col min-w-0 w-full">
  <div 
  ref={playerContainerRef}
  className="relative w-full aspect-video bg-[var(--terminal-panel)] rounded-[20px] border-2 border-[var(--terminal-border-strong)] overflow-hidden shadow-[0_18px_40px_rgba(0,0,0,0.28)] z-[2] max-md:border max-md:shadow-[0_8px_24px_rgba(0,0,0,0.28)] group"
 onMouseMove={handleMouseMove}
 onMouseLeave={handleMouseLeave}
 >
 {isLoading ? (
 <div className="flex items-center justify-center w-full h-full absolute inset-0 z-10">
 <div className="w-12 h-12 border-4 border-[var(--terminal-border)] border-t-[var(--terminal-cyan)] rounded-[12px] animate-spin"></div>
 </div>
 ) : activeEpisode ? (
 <>
 {/* Native Video Element */}
 <video 
 ref={videoRef}
 crossOrigin="anonymous"
 className="w-full h-full absolute top-0 left-0 object-contain cursor-pointer"
 onClick={togglePlay}
 onTimeUpdate={handleTimeUpdate}
 onLoadedMetadata={(e) => setDuration(e.currentTarget.duration)}
 onEnded={handleVideoEnded}
 onPlay={() => setIsPlaying(true)}
 onPause={() => { setIsPlaying(false); captureSnapshot(); }}
 onWaiting={() => setIsBuffering(true)}
 onPlaying={() => setIsBuffering(false)}
 playsInline
 onTouchStart={handleVideoTouchStart}
 onDoubleClick={handleDoubleClick}
 />

 {/* Double tap ripple effect */}
  {doubleTapSide && (
  <div className={`absolute top-0 bottom-0 w-[45%] flex flex-col items-center justify-center bg-[var(--terminal-green)]/10 animate-in fade-in zoom-in duration-300 pointer-events-none z-10 ${doubleTapSide === 'left' ? 'left-0 rounded-r-[100%]' : 'right-0 rounded-l-[100%]'}`}>
  <div className="bg-[var(--terminal-panel)]/80 backdrop-blur-md rounded-full p-4 mb-2 animate-bounce border border-[var(--terminal-border)]">
  {doubleTapSide === 'left' ? <RotateCcw size={40} className="text-[var(--terminal-green)]" /> : <RotateCw size={40} className="text-[var(--terminal-green)]" />}
  </div>
  <span className="text-[var(--terminal-green)] font-black text-xl drop-shadow-[0_0_12px_rgba(126,247,199,0.3)]">{doubleTapSide === 'left' ? '-10 giây' : '+10 giây'}</span>
  </div>
  )}

 {/* Buffering Indicator */}
  {isBuffering && (
  <div className="absolute inset-0 flex items-center justify-center pointer-events-none z-20">
  <div className="w-16 h-16 border-4 border-[var(--terminal-border)] border-t-[var(--terminal-cyan)] rounded-[12px] animate-spin shadow-[0_0_30px_rgba(126,247,199,0.3)]"></div>
  </div>
  )}

 {/* Skip Intro Button */}
  {showSkipIntro && (
  <button 
  onClick={handleSkipIntro}
  className="absolute bottom-24 right-5 z-40 bg-[var(--terminal-green)] text-[var(--terminal-bg-2)] border border-[var(--terminal-border-strong)] px-5 py-2.5 rounded-[14px] font-bold font-mono transition-all shadow-[0_0_24px_rgba(126,247,199,0.18)] flex items-center gap-2 hover:-translate-y-0.5 hover:shadow-[0_0_28px_rgba(126,247,199,0.22)] animate-in slide-in-from-right-8 fade-in uppercase tracking-widest"
  >
  <SkipForward size={18} className="fill-[var(--terminal-bg-2)]" /> [ SKIP INTRO ]
  </button>
  )}

 {/* Custom Controls Overlay */}
  <div 
  className={`absolute bottom-0 left-0 w-full px-5 pb-5 pt-12 bg-gradient-to-t from-[var(--terminal-overlay-strong)] via-[var(--terminal-overlay-strong)] to-transparent transition-opacity duration-300 z-30 flex flex-col gap-3
  ${showControls || !isPlaying ? 'opacity-100' : 'opacity-0 pointer-events-none'}`}
  >
 {/* Seek Bar */}
 <div className="w-full flex items-center gap-3">
  <span className="text-[var(--terminal-ink-soft)] text-[0.8rem] font-medium font-mono min-w-[45px]">{formatTime(progress)}</span>
  <div className="relative flex-1 h-1.5 group/seekbar cursor-pointer flex items-center">
  <input 
  type="range" 
  min="0" 
  max={duration || 100} 
  value={progress} 
  onChange={handleSeek}
  className="absolute inset-0 w-full h-full opacity-0 cursor-pointer z-10"
  />
  <div className="w-full h-1.5 bg-[var(--terminal-border)] rounded-none overflow-hidden transition-all group-hover/seekbar:h-2.5">
  <div 
  className="h-full bg-[var(--terminal-green)] relative"
  style={{ width: `${(progress / (duration || 1)) * 100}%` }}
  >
  <div className="absolute right-0 top-1/2 -translate-y-1/2 w-2.5 h-2.5 bg-[var(--terminal-ink)] rounded-full shadow-[0_0_10px_rgba(255,255,255,0.8)] opacity-0 group-hover/seekbar:opacity-100 transition-opacity"></div>
  </div>
  </div>
  </div>
  <span className="text-[var(--terminal-muted)] text-[0.8rem] font-medium font-mono min-w-[45px] text-right">{formatTime(duration)}</span>
 </div>

 {/* Bottom Controls */}
 <div className="flex items-center justify-between w-full">
 <div className="flex items-center gap-4">
  {/* Play/Pause Area */}
  <div className="flex items-center gap-2 md:gap-4">
  <button onClick={() => skipTime(-10)} className="text-[var(--terminal-ink-soft)] hover:text-[var(--terminal-green)] transition-colors focus:outline-none max-md:hidden">
  <RotateCcw size={22} />
  </button>
  <button onClick={togglePlay} className="text-[var(--terminal-ink)] hover:text-[var(--terminal-green)] transition-colors hover:scale-110 active:scale-95">
  {isPlaying ? <Pause size={28} className="fill-[var(--terminal-ink)] group-hover:fill-[var(--terminal-green)]" /> : <Play size={28} className="fill-[var(--terminal-ink)] group-hover:fill-[var(--terminal-green)]" />}
  </button>
  <button onClick={() => skipTime(10)} className="text-[var(--terminal-ink-soft)] hover:text-[var(--terminal-green)] transition-colors focus:outline-none max-md:hidden">
  <RotateCw size={22} />
  </button>
  </div>
 
  {/* Volume */}
  <div className="flex items-center gap-2 group/vol relative">
  <button onClick={toggleMute} className="text-[var(--terminal-ink-soft)] hover:text-[var(--terminal-green)] transition-colors">
  {isMuted || volume === 0 ? <VolumeX size={24} /> : <Volume2 size={24} />}
  </button>
  <div className="w-0 overflow-hidden group-hover/vol:w-24 transition-all duration-300 flex items-center h-8">
  <input 
  type="range" 
  min="0" max="1" step="0.05" 
  value={isMuted ? 0 : volume} 
  onChange={handleVolumeChange}
  className="w-20 h-1.5 bg-[var(--terminal-border)] rounded-none appearance-none cursor-pointer accent-[var(--terminal-green)]"
  style={{ background: `linear-gradient(to right, var(--terminal-green) ${(isMuted ? 0 : volume) * 100}%, var(--terminal-border) ${(isMuted ? 0 : volume) * 100}%)` }}
  />
  </div>
  </div>
  </div>

 <div className="flex items-center gap-4">
  {/* Subtitle Menu */}
  {subtitleTracks.length > 0 && (
  <div className="relative">
  <button 
  onClick={() => { setShowSubMenu(!showSubMenu); setShowSpeedMenu(false); }} 
  className={`text-[var(--terminal-ink-soft)] hover:text-[var(--terminal-green)] transition-colors flex items-center justify-center gap-1 group/sub ${currentSubtitleIdx !== -1 ? 'text-[var(--terminal-green)]' : ''}`}
  title="Phụ đề (Subtitles)"
  >
  <Subtitles size={24} className="max-md:w-5 max-md:h-5" />
  <span className="text-[0.8rem] font-bold bg-[var(--terminal-bg-2)]/50 px-1.5 py-0.5 rounded-[8px] min-w-[28px] text-center max-md:hidden uppercase">
  {currentSubtitleIdx !== -1 && subtitleTracks[currentSubtitleIdx] ? (subtitleTracks[currentSubtitleIdx].name || 'CC').substring(0,3) : 'TẮT'}
  </span>
  </button>
  
  {/* Dropdown Subtitles */}
  {showSubMenu && (
  <div className="absolute bottom-full right-0 mb-4 bg-[var(--terminal-panel)] border border-[var(--terminal-border-strong)] rounded-[16px] flex flex-col p-2 shadow-[0_10px_40px_rgba(0,0,0,0.55)] z-40 max-h-[220px] overflow-y-auto custom-scrollbar transition-all scale-100 origin-bottom">
  <button 
  onClick={() => changeSubtitle(-1)}
  className={`px-5 py-2.5 rounded-[12px] font-bold font-mono text-[0.9rem] transition-colors whitespace-nowrap text-left border-b border-[var(--terminal-border)]
  ${currentSubtitleIdx === -1 ? 'bg-[var(--terminal-green)] text-[var(--terminal-bg-2)]' : 'text-[var(--terminal-ink-soft)] hover:bg-[var(--terminal-bg-2)] hover:text-[var(--terminal-green)]'}`}
  >
  Tắt Phụ Đề
  </button>
  <div className="w-full h-px bg-[var(--terminal-border)] my-1"></div>
  {subtitleTracks.map((track, idx) => (
  <button 
  key={idx}
  onClick={() => changeSubtitle(idx)}
  className={`px-5 py-2.5 rounded-[12px] font-bold font-mono text-[0.9rem] transition-colors whitespace-nowrap text-left
  ${currentSubtitleIdx === idx ? 'bg-[var(--terminal-green)] text-[var(--terminal-bg-2)]' : 'text-[var(--terminal-ink-soft)] hover:bg-[var(--terminal-bg-2)] hover:text-[var(--terminal-green)]'}`}
  >
  {track.name || `Phụ đề ${idx + 1}`}
  </button>
  ))}
  </div>
  )}
  </div>
)}
 
 {/* Speed Menu */}
 <div className="relative">
 <button 
 onClick={() => { setShowSpeedMenu(!showSpeedMenu); setShowSubMenu(false); }} 
  className="text-[var(--terminal-ink-soft)] hover:text-[var(--terminal-green)] transition-colors flex items-center justify-center gap-1 group/speed"
 >
 <Settings size={22} className={`transition-transform duration-500 max-md:w-5 max-md:h-5 ${showSpeedMenu ? 'rotate-90' : ''}`} />
 <span className="text-[0.85rem] font-bold w-12 max-md:w-9 text-center bg-[var(--terminal-bg-2)]/50 px-2 max-md:px-1 py-0.5 rounded-[8px] max-md:text-[0.75rem] text-[var(--terminal-ink-soft)]">{playbackRate}x</span>
 </button>
 
 {/* Dropdown Speed */}
 {showSpeedMenu && (
 <div className="absolute bottom-full right-0 mb-4 bg-[var(--terminal-panel)] border border-[var(--terminal-border-strong)] rounded-[16px] flex flex-col p-2 shadow-[0_10px_40px_rgba(0,0,0,0.55)] z-40 max-h-[160px] overflow-y-auto custom-scrollbar transition-all scale-100 origin-bottom">
 {[0.5, 0.75, 1, 1.25, 1.5, 2].map((rate) => (
 <button 
 key={rate}
 onClick={() => changeSpeed(rate)}
 className={`px-6 py-2 rounded-[12px] font-mono font-bold text-[0.9rem] transition-colors whitespace-nowrap
 ${playbackRate === rate ? 'bg-[var(--terminal-green)] text-[var(--terminal-bg-2)]' : 'text-[var(--terminal-ink-soft)] hover:bg-[var(--terminal-bg-2)] hover:text-[var(--terminal-green)]'}`}
 >
 {rate === 1 ? 'Chẩn (1x)' : `${rate}x`}
 </button>
 ))}
 </div>
 )}
 </div>

 {/* Fullscreen */}
 <button onClick={toggleFullscreen} className="text-[var(--terminal-ink-soft)] hover:text-[var(--terminal-green)] transition-colors hover:scale-110 active:scale-95">
 {isFullscreen ? <Minimize size={24} /> : <Maximize size={24} />}
 </button>
 </div>
 </div>
 </div>
 </>
 ) : (
 <div className="flex flex-col items-center justify-center w-full h-full text-[var(--terminal-muted)] gap-4 px-8 text-center">
 {loadError ? (
 <>
 <AlertTriangle size={44} className="text-[var(--terminal-cyan)]" />
 <p className="font-mono font-bold text-[0.95rem] max-w-[420px] leading-relaxed">{loadError}</p>
 <button
 onClick={() => {
 setLoadError(null);
 const slug = currentMovieSlug;
 setCurrentMovieSlug(null);
 setTimeout(() => setCurrentMovieSlug(slug), 60);
 }}
 className="flex items-center gap-2 px-6 py-3 rounded-[14px] bg-[var(--terminal-green)] text-[var(--terminal-bg-2)] font-black font-mono uppercase tracking-widest hover:-translate-y-0.5 transition-all shadow-[0_0_24px_rgba(126,247,199,0.18)]"
 >
 <RefreshCw size={18} /> [ THỬ LẠI ]
 </button>
 </>
 ) : (
 <>
 <MonitorPlay size={48} />
 <p className="font-mono font-bold text-[0.9rem] uppercase tracking-widest">[ CHỌN MỘT TẬP ĐỂ BẮT ĐẦU ]</p>
 </>
 )}
 </div>
 )}

 {/* Anti-Ads badge — trạng thái bảo vệ / số luồng QC đã chặn */}
 <div className={`absolute top-4 left-4 z-40 flex items-center gap-2 px-3.5 py-2 rounded-[12px] border font-mono font-black text-[0.72rem] uppercase tracking-widest backdrop-blur-md transition-all duration-500 pointer-events-none ${adStats.blockedStreams > 0 ? 'bg-[var(--terminal-green)] text-[var(--terminal-bg-2)] border-[var(--terminal-green)] shadow-[0_0_24px_rgba(126,247,199,0.35)]' : 'bg-[var(--terminal-panel)]/85 text-[var(--terminal-green)] border-[var(--terminal-border)]'}`}>
 {adStats.blockedStreams > 0 ? <ShieldAlert size={15} /> : <Shield size={15} />}
 {adStats.blockedStreams > 0
 ? `ĐÃ CHẶN ${adStats.blockedStreams} LUỒNG QC`
 : 'ANTI-ADS · ĐANG BẢO VỆ'}
 </div>

 {/* Anti-Ads toast khi vừa chặn được quảng cáo */}
 {adToast && (
 <div className="absolute top-16 left-1/2 -translate-x-1/2 z-50 flex items-center gap-2.5 px-5 py-3 rounded-[14px] bg-[var(--terminal-panel)] border border-[var(--terminal-green)] shadow-[0_0_30px_rgba(126,247,199,0.3)] font-mono font-black text-[0.82rem] text-[var(--terminal-green)] uppercase tracking-widest animate-in slide-in-from-top-4 fade-in duration-300 pointer-events-none">
 <ShieldAlert size={18} />
 Đã chặn {adStats.blockedStreams} luồng quảng cáo trong luồng phát
 <button className="pointer-events-auto text-[var(--terminal-muted)] hover:text-[var(--terminal-ink)] transition-colors" onClick={() => setAdToast(false)}>
 <X size={16} />
 </button>
 </div>
 )}
 </div>
 
 <div className="relative z-[20] mx-auto w-full max-w-[100%] md:max-w-[95%] xl:max-w-full mt-0 md:mt-6 pt-6 md:pt-8 px-5 md:px-10 pb-8 bg-[var(--terminal-panel)] border border-[var(--terminal-border-strong)] rounded-[var(--terminal-radius)] shadow-[0_18px_60px_rgba(0,0,0,0.42)] flex flex-col gap-4 md:gap-5 items-center md:items-start transition-all">
 
 {/* Drag handle (aesthetic) */}
 <div className="w-12 h-2 bg-[var(--terminal-border)] rounded-[6px] mb-1 md:hidden"></div>

 {/* Title Area */}
 <div className="text-center md:text-left w-full flex flex-col items-center md:items-start">
 <h1 className="text-[1.8rem] md:text-[3.5rem] font-black font-mono tracking-tighter uppercase text-[var(--terminal-ink)] leading-[1.1] flex items-center justify-center md:justify-start gap-2.5 md:gap-3 flex-wrap">
 {isLoading ? (
 <div className="w-[80%] md:w-[400px] h-10 bg-[var(--terminal-border-soft)] border border-[var(--terminal-border)] rounded-[8px] animate-pulse"></div>
 ) : (movieData?.name || 'CHỌN MỘT BỘ PHIM')}
 {movieData?.quality && <span className="text-[0.65rem] md:text-[0.75rem] px-2.5 py-1 border border-[var(--terminal-border)] rounded-[10px] font-black font-mono bg-[var(--terminal-bg-2)] text-[var(--terminal-ink)] uppercase shadow-[0_0_12px_rgba(126,247,199,0.08)]">{movieData.quality}</span>}
 </h1>
 <p className="text-[var(--terminal-muted)] mt-1 md:mt-2 text-sm md:text-base font-mono font-bold tracking-wide uppercase">
 {movieData?.origin_name || 'Let there be carnage'}
 </p>
 </div>
 
 {/* Badges & Action Bar */}
 <div className="flex flex-col md:flex-row items-center justify-between w-full mt-1 gap-3 md:gap-4">
 <div className="flex gap-2 md:gap-2.5 flex-wrap justify-center md:justify-start">
 {movieData?.year ? (
 <span className="bg-[var(--terminal-bg-2)] text-[var(--terminal-ink)] px-3 md:px-4 py-1.5 md:py-2 border border-[var(--terminal-border)] rounded-[10px] text-[0.75rem] md:text-sm font-black font-mono uppercase shadow-[0_0_12px_rgba(126,247,199,0.08)] flex items-center gap-1.5"><Calendar size={13} /> {movieData.year}</span>
 ) : null}
 {movieData?.time ? (
 <span className="bg-[var(--terminal-bg-2)] text-[var(--terminal-ink)] px-3 md:px-4 py-1.5 md:py-2 border border-[var(--terminal-border)] rounded-[10px] text-[0.75rem] md:text-sm font-black font-mono uppercase shadow-[0_0_12px_rgba(126,247,199,0.08)] flex items-center gap-1.5"><Clock size={13} /> {movieData.time}</span>
 ) : null}
 {(movieData?.category || []).slice(0, 2).map((c: any) => (
 <span key={c.slug || c.name} className="bg-[var(--terminal-bg-2)] text-[var(--terminal-ink)] px-3 md:px-4 py-1.5 md:py-2 border border-[var(--terminal-border)] rounded-[10px] text-[0.75rem] md:text-sm font-black font-mono uppercase shadow-[0_0_12px_rgba(126,247,199,0.08)] flex items-center gap-1.5"><Layers size={13} /> {c.name}</span>
 ))}
 {movieData?.country?.[0]?.name ? (
 <span className="bg-[var(--terminal-bg-2)] text-[var(--terminal-ink)] px-3 md:px-4 py-1.5 md:py-2 border border-[var(--terminal-border)] rounded-[10px] text-[0.75rem] md:text-sm font-black font-mono uppercase shadow-[0_0_12px_rgba(126,247,199,0.08)] flex items-center gap-1.5"><Globe size={13} /> {movieData.country[0].name}</span>
 ) : null}
 <span className="bg-[var(--terminal-bg-2)] text-[var(--terminal-ink)] px-3 md:px-5 py-1.5 md:py-2 border border-[var(--terminal-border)] rounded-[10px] text-[0.75rem] md:text-sm font-black font-mono uppercase shadow-[0_0_12px_rgba(126,247,199,0.08)] flex items-center gap-1.5">
 <Star size={14} className="fill-[var(--terminal-green)] text-[var(--terminal-green)]" />
 {(movieData?.tmdb?.vote_average || movieData?.imdb?.vote_average)
 ? Number(movieData?.tmdb?.vote_average || movieData?.imdb?.vote_average).toFixed(1)
 : '—'}
 </span>
 </div>
 
 <div className="flex items-center gap-4 md:gap-5">
 <div className="relative">
 <button onClick={handleShare} className="w-10 h-10 border border-[var(--terminal-border-strong)] bg-[var(--terminal-bg-2)] shadow-[0_0_12px_rgba(0,0,0,0.22)] hover:shadow-[0_0_24px_rgba(126,247,199,0.18)] hover:translate-y-[-2px] hover:bg-[var(--terminal-green)] hover:text-[var(--terminal-bg-2)] text-[var(--terminal-ink)] flex items-center justify-center transition-all rounded-[14px]">
 {isShareCopied ? <Check size={20} className="font-bold" /> : <Share2 size={20} className="font-bold" />}
 </button>
 {isShareCopied && (
 <span className="absolute -top-10 left-1/2 -translate-x-1/2 bg-[var(--terminal-panel)] text-[var(--terminal-green)] px-3 py-1.5 text-[0.75rem] font-black font-mono whitespace-nowrap border border-[var(--terminal-border-strong)] shadow-[0_0_16px_rgba(126,247,199,0.18)] z-50 uppercase tracking-widest">
 [ ĐÃ COPY LINK ]
 </span>
 )}
 </div>
 <button className={`w-10 h-10 border border-[var(--terminal-border-strong)] bg-[var(--terminal-panel)] shadow-[0_0_12px_rgba(0,0,0,0.22)] hover:translate-y-[-2px] hover:bg-[var(--terminal-green)] hover:text-[var(--terminal-bg-2)] flex items-center justify-center transition-all rounded-[14px] ${isLiked ? 'text-[var(--terminal-green)]' : 'text-[var(--terminal-ink)]'}`} onClick={() => movieData && toggleFavorite(movieData)}>
 <Heart size={20} className={isLiked ? 'fill-current' : 'font-bold'} />
 </button>
 </div>
 </div>
 
 {/* Story Line */}
 <div className="w-full text-left mt-2">
<h2 className="text-[var(--terminal-green)] font-black font-mono tracking-widest uppercase text-[1.2rem] mb-2">[ STORY LINE ]</h2>
<p className="text-[var(--terminal-muted)] font-mono font-bold text-[0.95rem] leading-[1.6]">
 {isLoading ? (
 <span className="block w-full h-16 bg-[var(--terminal-border-soft)] border border-[var(--terminal-border)] animate-pulse rounded-[10px]"></span>
 ) : (
 <>
 {(movieData?.content || '').replace(/<[^>]*>?/gm, '').trim()
 ? (isExpanded
 ? (movieData.content.replace(/<[^>]*>?/gm, '').trim() + ' ')
 : (movieData.content.replace(/<[^>]*>?/gm, '').trim().substring(0, 180) + ((movieData.content.replace(/<[^>]*>?/gm, '').trim().length > 180) ? '... ' : ' ')))
 : 'ĐANG CẬP NHẬT NỘI DUNG PHIM... '}
 {movieData?.content && (movieData.content.replace(/<[^>]*>?/gm, '').trim().length > 180) && (
 <button
 onClick={() => setIsExpanded(v => !v)}
 className="text-[var(--terminal-green)] font-black underline cursor-pointer hover:bg-[var(--terminal-border-soft)] hover:text-[var(--terminal-ink)] px-1"
 >
 {isExpanded ? '[ THU GỌN ]' : '[ MORE ]'}
 </button>
 )}
 </>
 )}
 </p>
 </div>

 {/* Action Buttons */}
 <div className="flex max-md:flex-col w-full gap-3 mt-2 md:mt-4">
 <button className="flex-1 flex max-md:w-full items-center justify-center gap-2 px-6 py-3.5 md:py-4 bg-[var(--terminal-green)] text-[var(--terminal-bg-2)] border border-[var(--terminal-border-strong)] rounded-[14px] font-black font-mono tracking-widest uppercase shadow-[0_0_24px_rgba(126,247,199,0.18)] hover:translate-y-[-2px] hover:shadow-[0_0_28px_rgba(126,247,199,0.22)] hover:brightness-110 transition-all text-[0.95rem] md:text-[1rem]" onClick={() => episodes.length > 0 && handleSelectEpisode(0)}>
 <PlayCircle size={22} className="font-bold" /> [ PLAY ]
 </button>
 <div className="flex w-full gap-3">
 <button className="flex-[2] flex items-center justify-center gap-2 px-6 py-3.5 md:py-4 bg-[var(--terminal-bg-2)] text-[var(--terminal-ink)] rounded-[14px] font-black font-mono tracking-widest uppercase border border-[var(--terminal-border-strong)] shadow-[0_0_12px_rgba(0,0,0,0.22)] hover:translate-y-[-2px] hover:shadow-[0_0_24px_rgba(126,247,199,0.12)] hover:bg-[var(--terminal-green)] hover:text-[var(--terminal-bg-2)] transition-all text-[0.9rem] md:text-[1rem] relative" onClick={() => setIsWatchPartyOpen(true)}>
 {unreadCount > 0 && (
 <span className="absolute -top-2 -right-2 bg-[var(--terminal-panel)] border border-[var(--terminal-border-strong)] text-[var(--terminal-green)] text-[10px] font-black w-6 h-6 rounded-[10px] flex items-center justify-center shadow-[0_0_12px_rgba(126,247,199,0.18)] animate-bounce z-10">
 {unreadCount}
 </span>
 )}
 <Users size={20} className="font-bold" /> [ WATCH PARTY ]
 </button>
<button className="flex-1 flex items-center justify-center px-6 py-3.5 md:py-4 bg-[var(--terminal-bg-2)] text-[var(--terminal-ink)] rounded-[14px] font-black font-mono border border-[var(--terminal-border-strong)] shadow-[0_0_12px_rgba(0,0,0,0.22)] hover:translate-y-[-2px] hover:shadow-[0_0_24px_rgba(126,247,199,0.12)] hover:bg-[var(--terminal-green)] hover:text-[var(--terminal-bg-2)] transition-all relative overflow-hidden group" onClick={handleDownload} title="Tải Về" disabled={isDownloading}>
{isDownloading ? (
<>
<div className="absolute inset-0 bg-[rgba(126,247,199,0.15)] origin-left transition-transform duration-300" style={{ transform: `scaleX(${downloadProgress / 100})` }}></div>
<span className="relative z-10 whitespace-nowrap text-[0.85rem] group-hover:text-[var(--terminal-bg-2)] transition-colors">[ {downloadProgress}% ]</span>
</>
) : (
<Download size={20} className="font-bold relative z-10" />
)}
 </button>
 </div>
 </div>
 </div>
 </div>

 {/* Right: Episodes Panel */}
 <div className="w-full lg:w-[320px] xl:w-[360px] lg:sticky lg:top-[100px] lg:max-h-[calc(100vh-120px)] flex flex-col bg-[var(--terminal-panel)] border border-[var(--terminal-border-strong)] rounded-[var(--terminal-radius)] p-6 shadow-[0_18px_60px_rgba(0,0,0,0.42)] max-md:relative max-md:top-0 max-md:min-h-[350px] max-md:max-h-none">
 <div className="flex flex-col mb-6 gap-4">
 <div className="text-[1.4rem] font-black font-mono tracking-widest uppercase text-[var(--terminal-green)] flex items-center gap-2.5">
 <MonitorPlay size={24} className="font-bold" /> [ CHỌN TẬP ]
 </div>
 {servers.length > 1 && (
 <div className="flex gap-2 flex-wrap">
 {servers.map((s, idx) => (
 <button
 key={`${s.server_name}-${idx}`}
 onClick={() => handleSelectServer(idx)}
 title={`Chuyển sang server ${s.server_name}`}
 className={`px-3.5 py-2 rounded-[10px] border text-[0.75rem] font-black font-mono uppercase tracking-wider transition-all flex items-center gap-1.5 ${idx === activeServerIdx ? 'bg-[var(--terminal-green)] text-[var(--terminal-bg-2)] border-[var(--terminal-green)] shadow-[0_0_16px_rgba(126,247,199,0.18)]' : 'bg-[var(--terminal-bg-2)] text-[var(--terminal-ink)] border-[var(--terminal-border)] hover:border-[var(--terminal-border-strong)] hover:text-[var(--terminal-green)]'}`}
 >
 <Layers size={12} />
 {s.server_name}
 {s.is_ai && <span className="text-[0.6rem] px-1.5 py-0.5 rounded-[6px] bg-[var(--terminal-cyan)]/20 text-[var(--terminal-cyan)]">AI</span>}
 </button>
 ))}
 </div>
 )}
 <div className="flex gap-3 items-center w-full justify-between">
 <span className="text-[0.85rem] font-black font-mono uppercase bg-[var(--terminal-bg-2)] border border-[var(--terminal-border)] px-4 py-2.5 rounded-[10px] shadow-[0_0_12px_rgba(0,0,0,0.22)] text-[var(--terminal-ink)] whitespace-nowrap">
 [ {episodes.length} TẬP ]
 </span>
 <div className="flex items-center gap-2 ml-auto mr-2">
 <span className="text-[0.8rem] font-black font-mono uppercase text-[var(--terminal-muted)]">AUTO CHUYỂN TẬP</span>
 <button 
 className={`w-12 h-6 rounded-full border border-[var(--terminal-border-strong)] relative transition-colors ${isAutoPlay ? 'bg-[var(--terminal-green)]' : 'bg-[var(--terminal-bg-2)]'}`}
 onClick={() => setIsAutoPlay(!isAutoPlay)}
 >
 <div className={`w-4 h-4 rounded-full border border-[var(--terminal-border-strong)] bg-[var(--terminal-ink)] absolute top-[2px] transition-transform ${isAutoPlay ? 'left-[26px]' : 'left-[2px]'}`}></div>
 </button>
 </div>
 {totalChunks > 1 && (
 <select 
 className="bg-[var(--terminal-bg-2)] border border-[var(--terminal-border-strong)] text-[var(--terminal-ink)] rounded-[12px] px-4 py-2.5 text-[15px] font-black font-mono uppercase shadow-[0_0_12px_rgba(126,247,199,0.08)] outline-none cursor-pointer transition-all focus:shadow-[0_0_20px_rgba(126,247,199,0.18)]"
 value={currentEpChunk}
 onChange={(e) => setCurrentEpChunk(parseInt(e.target.value))}
 >
 {Array.from({length: totalChunks}).map((_, i) => {
 const start = i * EP_CHUNK_SIZE + 1;
 const end = Math.min((i + 1) * EP_CHUNK_SIZE, episodes.length);
 return <option key={i} value={i} className="font-mono font-bold">[ {start} - {end} ]</option>;
 })}
 </select>
 )}
 </div>
 </div>
 <div className="flex-1 overflow-y-auto grid grid-cols-[repeat(auto-fill,minmax(56px,1fr))] gap-2.5 content-start pr-2 custom-scrollbar">
 {epsToRender.map((ep, idx) => {
 const realIdx = startIdx + idx;
 const isActive = activeEpisode && activeEpisode === ep;
 return (
 <button 
 key={`${ep.slug}-${realIdx}`}
 className={`px-1 py-3 rounded-[12px] border text-[0.9rem] font-black font-mono transition-all block text-center whitespace-nowrap overflow-hidden text-ellipsis w-full ${isActive ? 'bg-[var(--terminal-green)] text-[var(--terminal-bg-2)] border-[var(--terminal-border-strong)] shadow-[0_0_16px_rgba(126,247,199,0.12)] -translate-y-[1px]' : 'bg-[var(--terminal-bg-2)] text-[var(--terminal-ink)] border-[var(--terminal-border)] shadow-[0_2px_8px_rgba(0,0,0,0.22)] hover:translate-y-[-2px] hover:shadow-[0_0_16px_rgba(126,247,199,0.12)] hover:bg-[var(--terminal-green)] hover:text-[var(--terminal-bg-2)]'}`}
 title={ep.name}
 onClick={() => handleSelectEpisode(realIdx)}
 >
 {ep.name}
 </button>
 );
 })}
 </div>
 </div>
 </div>
 );
};
