'use client';

import React, { Suspense, useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Sidebar } from '@/components/Sidebar';
import { Header } from '@/components/Header';
import { MobileNav } from '@/components/MobileNav';
import {
  ArrowLeft,
  BookOpen,
  ExternalLink,
  List,
  RefreshCw,
  ChevronLeft,
  ChevronRight,
} from 'lucide-react';
import {
  ChapterItem,
  HAKO_LISTS,
  HAKO_ORIGIN,
  NovelDetail,
  SeriesCard,
  fetchChapter,
  fetchSeriesDetail,
  fetchSeriesList,
  toHakoUrl,
} from '@/lib/hako';

type View = 'browse' | 'detail' | 'reader';

interface AsyncState<T> {
  loading: boolean;
  error?: string;
  data?: T;
}

// --------------------------------------------------------------------------
// Browse
// --------------------------------------------------------------------------

const BrowseView = ({ onOpen }: { onOpen: (url: string) => void }) => {
  const [tab, setTab] = useState(HAKO_LISTS[0].id);
  const [state, setState] = useState<AsyncState<SeriesCard[]>>({ loading: true });
  const cache = useRef<Record<string, SeriesCard[]>>({});

  const load = useCallback((id: string) => {
    const list = HAKO_LISTS.find((l) => l.id === id);
    if (!list) return;
    if (cache.current[id]) {
      setState({ loading: false, data: cache.current[id] });
      return;
    }
    setState({ loading: true });
    fetchSeriesList(list.path)
      .then((items) => {
        cache.current[id] = items;
        setState({ loading: false, data: items });
      })
      .catch((e) =>
        setState({ loading: false, error: e?.message || 'Không tải được danh sách' }),
      );
  }, []);

  useEffect(() => {
    load(tab);
  }, [tab, load]);

  const items = state.data || [];

  return (
    <div>
      <div className="flex flex-wrap items-end justify-between gap-4 mb-8">
        <div>
          <p className="text-[11px] uppercase tracking-[3px] text-[var(--terminal-green)] font-semibold mb-3">
            ln.hako.vn
          </p>
          <h1 className="text-[40px] font-bold text-[var(--terminal-ink)] leading-[1.05]">
            Tiểu thuyết
          </h1>
          <p className="text-[15px] text-[var(--terminal-ink-muted)] mt-2 max-w-[520px]">
            Kho light novel — truyện dịch, AI dịch và sáng tác, đọc ngay trên pilo.
          </p>
        </div>
        <a
          href={HAKO_ORIGIN}
          target="_blank"
          rel="noopener noreferrer"
          className="flex items-center gap-2 text-[12px] font-semibold text-[var(--terminal-ink-muted)] hover:text-[var(--terminal-ink)] transition-colors border border-[var(--terminal-border)] rounded-full px-4 py-2"
        >
          Mở ln.hako.vn <ExternalLink size={13} />
        </a>
      </div>

      <div className="flex flex-wrap gap-2 mb-8">
        {HAKO_LISTS.map((l) => (
          <button
            key={l.id}
            onClick={() => setTab(l.id)}
            className={`px-5 py-2.5 rounded-full text-[12px] font-semibold transition-all ${
              tab === l.id
                ? 'bg-[#c6f432] text-[#111211] shadow-[0_10px_24px_rgba(198,244,50,0.35)]'
                : 'bg-[var(--terminal-panel-2)] text-[var(--terminal-ink-muted)] hover:text-[var(--terminal-ink)]'
            }`}
          >
            {l.label}
          </button>
        ))}
      </div>

      {state.error ? (
        <ErrorPanel message={state.error} onRetry={() => load(tab)} />
      ) : state.loading ? (
        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 xl:grid-cols-5 gap-5">
          {Array.from({ length: 10 }).map((_, i) => (
            <div key={i} className="animate-pulse">
              <div className="aspect-[3/4] rounded-[18px] bg-[var(--terminal-panel-2)]" />
              <div className="h-3.5 rounded bg-[var(--terminal-panel-2)] mt-3 w-4/5" />
              <div className="h-3 rounded bg-[var(--terminal-panel-2)] mt-2 w-2/5" />
            </div>
          ))}
        </div>
      ) : items.length === 0 ? (
        <p className="text-[14px] text-[var(--terminal-ink-muted)]">
          Chưa có truyện nào trong danh sách này.
        </p>
      ) : (
        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 xl:grid-cols-5 gap-5">
          {items.map((c) => (
            <button key={c.url} onClick={() => onOpen(c.url)} className="text-left group">
              <div className="aspect-[3/4] rounded-[18px] overflow-hidden bg-[var(--terminal-panel-2)] border border-[var(--terminal-border)] group-hover:border-[var(--terminal-green)] transition-colors">
                {c.cover ? (
                  <img
                    src={c.cover}
                    alt={c.title}
                    loading="lazy"
                    className="w-full h-full object-cover group-hover:scale-[1.03] transition-transform duration-300"
                  />
                ) : (
                  <div className="w-full h-full flex items-center justify-center">
                    <BookOpen size={28} className="text-[var(--terminal-ink-faint)]" />
                  </div>
                )}
              </div>
              <p className="text-[13px] font-semibold text-[var(--terminal-ink)] mt-3 leading-[1.45] line-clamp-2 group-hover:text-[var(--terminal-green)] transition-colors">
                {c.title}
              </p>
              <p className="text-[10px] text-[var(--terminal-ink-faint)] mt-1 tracking-[1.5px] uppercase">
                Light novel
              </p>
            </button>
          ))}
        </div>
      )}
    </div>
  );
};

// --------------------------------------------------------------------------
// Detail (presentational — data is loaded by MainContent)
// --------------------------------------------------------------------------

const DetailView = ({
  state,
  onBack,
  onRead,
  onRetry,
}: {
  state: AsyncState<NovelDetail>;
  onBack: () => void;
  onRead: (chapterUrl: string) => void;
  onRetry: () => void;
}) => {
  const d = state.data;
  const totalChapters = useMemo(
    () => d?.volumes.reduce((n, v) => n + v.chapters.length, 0) || 0,
    [d],
  );

  return (
    <div>
      <button
        onClick={onBack}
        className="flex items-center gap-2 text-[12px] font-semibold text-[var(--terminal-ink-muted)] hover:text-[var(--terminal-ink)] transition-colors mb-8"
      >
        <span className="w-9 h-9 rounded-full border border-[var(--terminal-border)] flex items-center justify-center">
          <ArrowLeft size={16} />
        </span>
        Quay lại khám phá
      </button>

      {state.error ? (
        <ErrorPanel message={state.error} onRetry={onRetry} />
      ) : state.loading || !d ? (
        <div className="flex flex-col sm:flex-row gap-8 animate-pulse">
          <div className="w-[220px] shrink-0 aspect-[3/4] rounded-[18px] bg-[var(--terminal-panel-2)]" />
          <div className="flex-1 space-y-4">
            <div className="h-8 rounded bg-[var(--terminal-panel-2)] w-3/4" />
            <div className="h-4 rounded bg-[var(--terminal-panel-2)] w-1/3" />
            <div className="h-24 rounded bg-[var(--terminal-panel-2)]" />
          </div>
        </div>
      ) : (
        <div>
          <div className="flex flex-col sm:flex-row gap-8">
            <div className="w-[220px] shrink-0">
              <div className="aspect-[3/4] rounded-[18px] overflow-hidden bg-[var(--terminal-panel-2)] border border-[var(--terminal-border)]">
                {d.cover ? (
                  <img src={d.cover} alt={d.title} className="w-full h-full object-cover" />
                ) : (
                  <div className="w-full h-full flex items-center justify-center">
                    <BookOpen size={30} className="text-[var(--terminal-ink-faint)]" />
                  </div>
                )}
              </div>
            </div>

            <div className="flex-1 min-w-0">
              <p className="text-[11px] uppercase tracking-[3px] text-[var(--terminal-green)] font-semibold mb-3">
                Light novel · ln.hako.vn
              </p>
              <h1 className="text-[32px] font-bold text-[var(--terminal-ink)] leading-[1.15]">
                {d.title}
              </h1>

              <div className="flex flex-wrap items-center gap-x-5 gap-y-2 mt-4 text-[13px] text-[var(--terminal-ink-muted)]">
                {d.author && (
                  <span>
                    Tác giả: <b className="text-[var(--terminal-ink)]">{d.author}</b>
                  </span>
                )}
                <span>
                  <b className="text-[var(--terminal-ink)]">{totalChapters}</b> chương
                </span>
                <a
                  href={toHakoUrl(d.url)}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="flex items-center gap-1.5 text-[var(--terminal-green)] hover:underline"
                >
                  Mở trên Hako <ExternalLink size={12} />
                </a>
              </div>

              {d.genres.length > 0 && (
                <div className="flex flex-wrap gap-2 mt-4">
                  {d.genres.map((g) => (
                    <span
                      key={g}
                      className="px-3 py-1.5 rounded-full bg-[var(--terminal-panel-2)] text-[11px] font-semibold text-[var(--terminal-ink-muted)]"
                    >
                      {g}
                    </span>
                  ))}
                </div>
              )}

              {d.summaryHtml && (
                <div
                  className="mt-6 p-5 rounded-[16px] bg-[var(--terminal-panel)] border border-[var(--terminal-border)] text-[14px] leading-[1.8] text-[var(--terminal-ink-soft)] hako-prose"
                  dangerouslySetInnerHTML={{ __html: d.summaryHtml }}
                />
              )}
            </div>
          </div>

          <div className="mt-12">
            <h2 className="text-[20px] font-bold text-[var(--terminal-ink)] mb-6">
              Danh sách chương
            </h2>
            {d.volumes.map((v, vi) => (
              <div key={`${v.name}-${vi}`} className="mb-8">
                <div className="flex items-center gap-3 mb-4">
                  <span className="px-3 py-1.5 rounded-full bg-[#c6f432] text-[#111211] text-[10px] font-bold uppercase tracking-[1.5px]">
                    {v.name}
                  </span>
                  <span className="text-[11px] text-[var(--terminal-ink-faint)]">
                    {v.chapters.length} chương
                  </span>
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2">
                  {v.chapters.map((c: ChapterItem) => (
                    <button
                      key={c.url}
                      onClick={() => onRead(c.url)}
                      className="text-left px-4 py-3 rounded-[12px] bg-[var(--terminal-panel-2)] hover:bg-[var(--terminal-panel)] border border-[var(--terminal-border)] hover:border-[var(--terminal-green)] text-[12.5px] text-[var(--terminal-ink-soft)] hover:text-[var(--terminal-ink)] transition-colors line-clamp-1"
                    >
                      {c.name}
                    </button>
                  ))}
                </div>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
};

// --------------------------------------------------------------------------
// Reader
// --------------------------------------------------------------------------

const ReaderView = ({
  url,
  chapters,
  onBack,
  onNavigate,
}: {
  url: string;
  chapters: ChapterItem[];
  onBack: () => void;
  onNavigate: (chapterUrl: string) => void;
}) => {
  const [state, setState] = useState<
    AsyncState<{ title: string; contentHtml: string }> & { url?: string }
  >({ loading: true });

  const load = useCallback(() => {
    let cancelled = false;
    fetchChapter(url)
      .then((data) => {
        if (!cancelled) setState({ loading: false, data, url });
      })
      .catch((e) => {
        if (!cancelled)
          setState({ loading: false, error: e?.message || 'Không tải được chương', url });
      });
    return () => {
      cancelled = true;
    };
  }, [url]);

  useEffect(() => load(), [load]);

  const retry = () => {
    setState({ loading: true, url });
    load();
  };

  useEffect(() => {
    window.scrollTo({ top: 0 });
  }, [url]);

  const idx = useMemo(() => {
    const target = new URL(url, HAKO_ORIGIN).pathname;
    return chapters.findIndex((c) => new URL(c.url, HAKO_ORIGIN).pathname === target);
  }, [chapters, url]);
  const prev = idx > 0 ? chapters[idx - 1] : undefined;
  const next = idx >= 0 && idx < chapters.length - 1 ? chapters[idx + 1] : undefined;

  return (
    <div className="max-w-[760px] mx-auto">
      <div className="flex items-center justify-between gap-3 mb-8">
        <button
          onClick={onBack}
          className="flex items-center gap-2 text-[12px] font-semibold text-[var(--terminal-ink-muted)] hover:text-[var(--terminal-ink)] transition-colors"
        >
          <span className="w-9 h-9 rounded-full border border-[var(--terminal-border)] flex items-center justify-center">
            <ArrowLeft size={16} />
          </span>
          <span className="hidden sm:inline">Danh sách chương</span>
        </button>
        {idx >= 0 && chapters.length > 0 && (
          <span className="text-[11px] text-[var(--terminal-ink-faint)] tracking-[1.5px] uppercase">
            Chương {idx + 1} / {chapters.length}
          </span>
        )}
      </div>

      {state.error && state.url === url ? (
        <ErrorPanel message={state.error} onRetry={retry} />
      ) : state.loading || state.url !== url || !state.data ? (
        <div className="space-y-4 animate-pulse">
          <div className="h-7 rounded bg-[var(--terminal-panel-2)] w-3/4 mx-auto" />
          <div className="h-4 rounded bg-[var(--terminal-panel-2)]" />
          <div className="h-4 rounded bg-[var(--terminal-panel-2)]" />
          <div className="h-4 rounded bg-[var(--terminal-panel-2)] w-5/6" />
          <div className="h-4 rounded bg-[var(--terminal-panel-2)]" />
          <div className="h-4 rounded bg-[var(--terminal-panel-2)] w-2/3" />
        </div>
      ) : (
        <div>
          <h1 className="text-[24px] font-bold text-[var(--terminal-ink)] leading-[1.35] text-center mb-10">
            {state.data.title}
          </h1>
          <div
            className="text-[16.5px] leading-[2] text-[var(--terminal-ink-soft)] hako-prose"
            dangerouslySetInnerHTML={{ __html: state.data.contentHtml }}
          />

          <div className="flex items-center justify-between gap-3 mt-14 pt-8 border-t border-[var(--terminal-border)]">
            {prev ? (
              <button
                onClick={() => onNavigate(prev.url)}
                className="flex items-center gap-2 px-5 py-3 rounded-full border border-[var(--terminal-border)] text-[12px] font-semibold text-[var(--terminal-ink-muted)] hover:text-[var(--terminal-ink)] hover:border-[var(--terminal-green)] transition-colors max-w-[45%]"
              >
                <ChevronLeft size={15} />
                <span className="truncate">{prev.name}</span>
              </button>
            ) : (
              <span />
            )}
            <button
              onClick={onBack}
              className="w-11 h-11 rounded-full border border-[var(--terminal-border)] flex items-center justify-center text-[var(--terminal-ink-muted)] hover:text-[var(--terminal-ink)] transition-colors"
              title="Danh sách chương"
            >
              <List size={17} />
            </button>
            {next ? (
              <button
                onClick={() => onNavigate(next.url)}
                className="flex items-center gap-2 pl-7 pr-2 py-2 rounded-full bg-[#c6f432] text-[#111211] text-[12px] font-semibold shadow-[0_12px_28px_rgba(198,244,50,0.4)] hover:bg-[#b5e02a] transition-colors max-w-[45%]"
              >
                <span className="truncate">{next.name}</span>
                <span className="w-9 h-9 rounded-full bg-[#111211] flex items-center justify-center shrink-0">
                  <ChevronRight size={15} className="text-[#c6f432]" />
                </span>
              </button>
            ) : (
              <span />
            )}
          </div>
        </div>
      )}
    </div>
  );
};

// --------------------------------------------------------------------------
// Shared
// --------------------------------------------------------------------------

const ErrorPanel = ({ message, onRetry }: { message: string; onRetry: () => void }) => (
  <div className="p-8 rounded-[18px] border border-[var(--terminal-border)] bg-[var(--terminal-panel)] text-center">
    <p className="text-[14px] text-[var(--terminal-ink-muted)] max-w-[420px] mx-auto leading-[1.7]">
      {message}. Hako có thể đang bảo trì hoặc chặn kết nối từ mạng của bạn — thử lại sau,
      hoặc đọc trực tiếp trên ln.hako.vn.
    </p>
    <div className="flex items-center justify-center gap-3 mt-6">
      <button
        onClick={onRetry}
        className="flex items-center gap-2 pl-6 pr-2 py-2 rounded-full bg-[#c6f432] text-[#111211] text-[12px] font-semibold"
      >
        Thử lại
        <span className="w-9 h-9 rounded-full bg-[#111211] flex items-center justify-center">
          <RefreshCw size={14} className="text-[#c6f432]" />
        </span>
      </button>
      <a
        href={HAKO_ORIGIN}
        target="_blank"
        rel="noopener noreferrer"
        className="flex items-center gap-2 px-5 py-3 rounded-full border border-[var(--terminal-border)] text-[12px] font-semibold text-[var(--terminal-ink-muted)] hover:text-[var(--terminal-ink)]"
      >
        Mở ln.hako.vn <ExternalLink size={13} />
      </a>
    </div>
  </div>
);

// --------------------------------------------------------------------------
// Page
// --------------------------------------------------------------------------

const MainContent = () => {
  const [view, setView] = useState<View>('browse');
  const [seriesUrl, setSeriesUrl] = useState('');
  const [detail, setDetail] = useState<AsyncState<NovelDetail>>({ loading: false });
  const [chapters, setChapters] = useState<ChapterItem[]>([]);
  const [chapterUrl, setChapterUrl] = useState('');

  const loadDetail = useCallback((url: string) => {
    setSeriesUrl(url);
    setDetail({ loading: true });
    fetchSeriesDetail(url)
      .then((d) => {
        setDetail({ loading: false, data: d });
        setChapters(d.volumes.flatMap((v) => v.chapters));
      })
      .catch((e) => setDetail({ loading: false, error: e?.message || 'Không tải được truyện' }));
  }, []);

  const openDetail = useCallback(
    (url: string) => {
      loadDetail(url);
      setView('detail');
      window.scrollTo({ top: 0 });
    },
    [loadDetail],
  );

  const openReader = useCallback((url: string) => {
    setChapterUrl(url);
    setView('reader');
    window.scrollTo({ top: 0 });
  }, []);

  const backToBrowse = useCallback(() => {
    setView('browse');
    window.scrollTo({ top: 0 });
  }, []);

  const backToDetail = useCallback(() => {
    setView('detail');
    window.scrollTo({ top: 0 });
  }, []);

  return (
    <div className="min-h-screen w-full flex bg-[var(--terminal-bg-2)]">
      <Sidebar />
      <main className="ml-[100px] max-lg:ml-0 flex-1 flex flex-col min-h-screen relative w-[calc(100%-100px)] max-lg:w-full max-lg:pb-[90px]">
        <Header />
        <div className="pt-[100px] px-10 max-lg:px-5 pb-[60px] max-w-[1600px] mx-auto w-full">
          {view === 'browse' && <BrowseView onOpen={openDetail} />}
          {view === 'detail' && (
            <DetailView
              state={detail}
              onBack={backToBrowse}
              onRead={openReader}
              onRetry={() => loadDetail(seriesUrl)}
            />
          )}
          {view === 'reader' && (
            <ReaderView
              url={chapterUrl}
              chapters={chapters}
              onBack={backToDetail}
              onNavigate={openReader}
            />
          )}
        </div>
        <MobileNav />
      </main>
    </div>
  );
};

export default function NovelPage() {
  return (
    <Suspense fallback={null}>
      <MainContent />
    </Suspense>
  );
}
