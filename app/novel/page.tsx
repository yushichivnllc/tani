'use client';

import React, { Suspense, useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Sidebar } from '@/components/Sidebar';
import { Header } from '@/components/Header';
import { MobileNav } from '@/components/MobileNav';
import {
  ArrowLeft,
  BookOpen,
  ChevronLeft,
  ChevronRight,
  ExternalLink,
  Languages,
  List,
  RefreshCw,
  Search,
  Star,
} from 'lucide-react';
import {
  ChapterInfo,
  NA_ORIGIN,
  NovelDetail,
  NovelSummary,
  fetchChapterContent,
  fetchNovelDetail,
  fetchNovelList,
  translateChapter,
} from '@/lib/novel';

type View = 'browse' | 'detail' | 'reader';
type Lang = 'orig' | 'vi';

interface AsyncState<T> {
  loading: boolean;
  error?: string;
  data?: T;
}

const fmt = (n: number) => n.toLocaleString('vi-VN');

// --------------------------------------------------------------------------
// Browse
// --------------------------------------------------------------------------

const TABS = [
  { id: 'recent', label: 'Mới cập nhật', sort: 'recent', status: 'all' },
  { id: 'popular', label: 'Phổ biến', sort: 'popular', status: 'all' },
  { id: 'completed', label: 'Hoàn thành', sort: 'recent', status: 'completed' },
  { id: 'ongoing', label: 'Đang ra', sort: 'recent', status: 'ongoing' },
] as const;

const BrowseView = ({ onOpen }: { onOpen: (id: string) => void }) => {
  const [tab, setTab] = useState<string>('recent');
  const [query, setQuery] = useState('');
  const [searchInput, setSearchInput] = useState('');
  const [state, setState] = useState<AsyncState<NovelSummary[]> & { key?: string }>({
    loading: true,
  });
  const [pagination, setPagination] = useState<{ page: number; hasNext: boolean; total: number }>({
    page: 1,
    hasNext: false,
    total: 0,
  });
  const [loadingMore, setLoadingMore] = useState(false);
  const cache = useRef<
    Record<string, { items: NovelSummary[]; page: number; hasNext: boolean; total: number }>
  >({});
  const itemsRef = useRef<NovelSummary[]>([]);
  const pageRef = useRef(1);

  const key = `${tab}|${query}`;

  const load = useCallback(
    (reset: boolean) => {
      const active = TABS.find((t) => t.id === tab) || TABS[0];
      const k = key;
      if (reset && cache.current[k]) {
        const c = cache.current[k];
        itemsRef.current = c.items;
        pageRef.current = c.page;
        setState({ loading: false, data: c.items, key: k });
        setPagination({ page: c.page, hasNext: c.hasNext, total: c.total });
        return;
      }
      const page = reset ? 1 : pageRef.current + 1;
      if (!reset) setLoadingMore(true);

      fetchNovelList({
        search: query || undefined,
        page,
        sort: active.sort,
        status: active.status,
      })
        .then((res) => {
          const merged = reset ? res.novels : [...itemsRef.current, ...res.novels];
          itemsRef.current = merged;
          pageRef.current = res.pagination.page;
          cache.current[k] = {
            items: merged,
            page: res.pagination.page,
            hasNext: res.pagination.hasNext,
            total: res.pagination.total,
          };
          setState({ loading: false, data: merged, key: k });
          setPagination({
            page: res.pagination.page,
            hasNext: res.pagination.hasNext,
            total: res.pagination.total,
          });
        })
        .catch((e) => {
          if (reset) setState({ loading: false, error: e?.message || 'Không tải được danh sách', key: k });
        })
        .finally(() => setLoadingMore(false));
    },
    [key, query, tab],
  );

  useEffect(() => {
    load(true);
  }, [load]);

  const items = state.data || [];
  const stale = state.key !== key;

  return (
    <div>
      <div className="flex flex-wrap items-end justify-between gap-4 mb-8">
        <div>
          <p className="text-[11px] uppercase tracking-[3px] text-[var(--terminal-green)] font-semibold mb-3">
            novelarchive.st
          </p>
          <h1 className="text-[40px] font-bold text-[var(--terminal-ink)] leading-[1.05]">
            Tiểu thuyết
          </h1>
          <p className="text-[15px] text-[var(--terminal-ink-muted)] mt-2 max-w-[560px]">
            Kho web novel hơn 280.000 tựa — đọc nguyên bản hoặc dịch sang tiếng Việt ngay trong lúc đọc.
          </p>
        </div>
        <a
          href={NA_ORIGIN}
          target="_blank"
          rel="noopener noreferrer"
          className="flex items-center gap-2 text-[12px] font-semibold text-[var(--terminal-ink-muted)] hover:text-[var(--terminal-ink)] transition-colors border border-[var(--terminal-border)] rounded-full px-4 py-2"
        >
          Mở Novel Archive <ExternalLink size={13} />
        </a>
      </div>

      <div className="flex flex-wrap items-center gap-3 mb-6">
        <form
          className="flex items-center gap-2 bg-[var(--terminal-panel-2)] border border-[var(--terminal-border)] rounded-full px-4 py-2.5 min-w-[280px] flex-1 max-w-[440px]"
          onSubmit={(e) => {
            e.preventDefault();
            setQuery(searchInput.trim());
          }}
        >
          <Search size={16} className="text-[var(--terminal-ink-faint)]" />
          <input
            value={searchInput}
            onChange={(e) => setSearchInput(e.target.value)}
            placeholder="Tìm truyện (tiếng Anh)..."
            className="bg-transparent outline-none text-[13px] text-[var(--terminal-ink)] w-full placeholder:text-[var(--terminal-ink-faint)]"
          />
          {query && (
            <button
              type="button"
              onClick={() => {
                setSearchInput('');
                setQuery('');
              }}
              className="text-[11px] text-[var(--terminal-ink-faint)] hover:text-[var(--terminal-ink)]"
            >
              Xóa
            </button>
          )}
        </form>
      </div>

      <div className="flex flex-wrap gap-2 mb-8">
        {TABS.map((t) => (
          <button
            key={t.id}
            onClick={() => {
              setTab(t.id);
              setQuery('');
              setSearchInput('');
            }}
            className={`px-5 py-2.5 rounded-full text-[12px] font-semibold transition-all ${
              tab === t.id && !query
                ? 'bg-[#c6f432] text-[#111211] shadow-[0_10px_24px_rgba(198,244,50,0.35)]'
                : 'bg-[var(--terminal-panel-2)] text-[var(--terminal-ink-muted)] hover:text-[var(--terminal-ink)]'
            }`}
          >
            {t.label}
          </button>
        ))}
        {query && (
          <span className="px-5 py-2.5 rounded-full text-[12px] font-semibold bg-[#c6f432] text-[#111211]">
            Kết quả: “{query}”
          </span>
        )}
      </div>

      {state.error && !stale ? (
        <ErrorPanel message={state.error} onRetry={() => load(true)} />
      ) : state.loading || stale ? (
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
          Không tìm thấy truyện nào — thử từ khóa khác nhé.
        </p>
      ) : (
        <>
          <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 xl:grid-cols-5 gap-5">
            {items.map((c) => (
              <button key={c.id} onClick={() => onOpen(c.id)} className="text-left group">
                <div className="aspect-[3/4] rounded-[18px] overflow-hidden bg-[var(--terminal-panel-2)] border border-[var(--terminal-border)] group-hover:border-[var(--terminal-green)] transition-colors">
                  {c.coverUrl ? (
                    <img
                      src={c.coverUrl}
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
                <p className="text-[10.5px] text-[var(--terminal-ink-faint)] mt-1 line-clamp-1">
                  {c.author} · {c.totalChapters > 0 ? `${fmt(c.totalChapters)} chương` : 'đang cập nhật'}
                </p>
              </button>
            ))}
          </div>

          <div className="flex justify-center mt-10">
            {pagination.hasNext ? (
              <button
                onClick={() => load(false)}
                disabled={loadingMore}
                className="flex items-center gap-2 pl-6 pr-2 py-2 rounded-full bg-[#c6f432] text-[#111211] text-[12px] font-semibold shadow-[0_12px_28px_rgba(198,244,50,0.4)] hover:bg-[#b5e02a] transition-colors disabled:opacity-60"
              >
                {loadingMore ? 'Đang tải...' : 'Xem thêm'}
                <span className="w-9 h-9 rounded-full bg-[#111211] flex items-center justify-center">
                  <RefreshCw size={14} className={`text-[#c6f432] ${loadingMore ? 'animate-spin' : ''}`} />
                </span>
              </button>
            ) : (
              <p className="text-[11px] text-[var(--terminal-ink-faint)]">
                {fmt(pagination.total)} truyện
              </p>
            )}
          </div>
        </>
      )}
    </div>
  );
};

// --------------------------------------------------------------------------
// Detail
// --------------------------------------------------------------------------

const DetailView = ({
  state,
  onBack,
  onRead,
  onRetry,
}: {
  state: AsyncState<NovelDetail>;
  onBack: () => void;
  onRead: (n: number) => void;
  onRetry: () => void;
}) => {
  const [chapterFilter, setChapterFilter] = useState('');
  const [chapterLimit, setChapterLimit] = useState(300);

  const d = state.data;
  const filtered = useMemo(() => {
    if (!d) return [];
    const q = chapterFilter.trim().toLowerCase();
    if (!q) return d.chapters;
    return d.chapters.filter((c: ChapterInfo) => c.name.toLowerCase().includes(q));
  }, [d, chapterFilter]);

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
                {d.coverUrl ? (
                  <img src={d.coverUrl} alt={d.title} className="w-full h-full object-cover" />
                ) : (
                  <div className="w-full h-full flex items-center justify-center">
                    <BookOpen size={30} className="text-[var(--terminal-ink-faint)]" />
                  </div>
                )}
              </div>
            </div>

            <div className="flex-1 min-w-0">
              <p className="text-[11px] uppercase tracking-[3px] text-[var(--terminal-green)] font-semibold mb-3">
                Web novel · novelarchive.st
              </p>
              <h1 className="text-[32px] font-bold text-[var(--terminal-ink)] leading-[1.15]">
                {d.title}
              </h1>

              <div className="flex flex-wrap items-center gap-x-5 gap-y-2 mt-4 text-[13px] text-[var(--terminal-ink-muted)]">
                <span>
                  Tác giả: <b className="text-[var(--terminal-ink)]">{d.author}</b>
                </span>
                <span>
                  <b className="text-[var(--terminal-ink)]">{fmt(d.totalChapters)}</b> chương
                </span>
                {d.rating > 0 && (
                  <span className="flex items-center gap-1.5">
                    <Star size={13} className="text-[#c6f432]" fill="#c6f432" />
                    <b className="text-[var(--terminal-ink)]">{d.rating.toFixed(1)}</b>
                    <span className="text-[11px]">({fmt(d.ratingCount)})</span>
                  </span>
                )}
                <span>{fmt(d.views)} lượt đọc</span>
                <span
                  className={`px-2.5 py-1 rounded-full text-[10px] font-bold uppercase tracking-[1px] ${
                    d.status === 'completed'
                      ? 'bg-[var(--terminal-green-soft)] text-[var(--terminal-green)]'
                      : 'bg-[var(--terminal-panel-2)] text-[var(--terminal-ink-muted)]'
                  }`}
                >
                  {d.status === 'completed' ? 'Hoàn thành' : 'Đang ra'}
                </span>
                <a
                  href={`${NA_ORIGIN}/novel?id=${d.id}`}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="flex items-center gap-1.5 text-[var(--terminal-green)] hover:underline"
                >
                  Mở trên Novel Archive <ExternalLink size={12} />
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

              {d.description && (
                <div className="mt-6 p-5 rounded-[16px] bg-[var(--terminal-panel)] border border-[var(--terminal-border)] text-[14px] leading-[1.8] text-[var(--terminal-ink-soft)] whitespace-pre-line">
                  {d.description}
                </div>
              )}
            </div>
          </div>

          <div className="mt-12">
            <div className="flex flex-wrap items-center justify-between gap-4 mb-6">
              <h2 className="text-[20px] font-bold text-[var(--terminal-ink)]">
                Danh sách chương{' '}
                <span className="text-[12px] font-normal text-[var(--terminal-ink-faint)]">
                  ({fmt(d.chapters.length)})
                </span>
              </h2>
              <div className="flex items-center gap-2 bg-[var(--terminal-panel-2)] border border-[var(--terminal-border)] rounded-full px-4 py-2">
                <Search size={14} className="text-[var(--terminal-ink-faint)]" />
                <input
                  value={chapterFilter}
                  onChange={(e) => {
                    setChapterFilter(e.target.value);
                    setChapterLimit(300);
                  }}
                  placeholder="Lọc theo tên chương..."
                  className="bg-transparent outline-none text-[12px] text-[var(--terminal-ink)] w-[200px] placeholder:text-[var(--terminal-ink-faint)]"
                />
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2">
              {filtered.slice(0, chapterLimit).map((c: ChapterInfo) => (
                <button
                  key={c.number}
                  onClick={() => onRead(c.number)}
                  className="text-left px-4 py-3 rounded-[12px] bg-[var(--terminal-panel-2)] hover:bg-[var(--terminal-panel)] border border-[var(--terminal-border)] hover:border-[var(--terminal-green)] text-[12.5px] text-[var(--terminal-ink-soft)] hover:text-[var(--terminal-ink)] transition-colors line-clamp-1"
                >
                  {c.name}
                </button>
              ))}
            </div>

            {filtered.length > chapterLimit && (
              <div className="flex justify-center mt-6">
                <button
                  onClick={() => setChapterLimit((l) => l + 300)}
                  className="px-6 py-3 rounded-full border border-[var(--terminal-border)] text-[12px] font-semibold text-[var(--terminal-ink-muted)] hover:text-[var(--terminal-ink)]"
                >
                  Xem thêm ({fmt(filtered.length - chapterLimit)} chương còn lại)
                </button>
              </div>
            )}
            {d.chapters.length === 0 && (
              <p className="text-[13px] text-[var(--terminal-ink-muted)]">
                Truyện này chưa có chương nào.
              </p>
            )}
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
  novelId,
  chapterNum,
  totalChapters,
  chapters,
  onBack,
  onNavigate,
}: {
  novelId: string;
  chapterNum: number;
  totalChapters: number;
  chapters: ChapterInfo[];
  onBack: () => void;
  onNavigate: (n: number) => void;
}) => {
  const [state, setState] = useState<
    AsyncState<{ name: string; content: string; novelTitle: string }> & { num?: number }
  >({ loading: true });
  const [lang, setLang] = useState<Lang>('orig');
  const [vi, setVi] = useState<{ num: number; name: string; body: string } | null>(null);
  const [viProgress, setViProgress] = useState<{ num: number; done: number; total: number } | null>(
    null,
  );
  const [viError, setViError] = useState<{ num: number; message: string } | null>(null);
  const translatingRef = useRef(0);

  // nạp chapter
  useEffect(() => {
    let cancelled = false;
    fetchChapterContent(novelId, chapterNum)
      .then((data) => {
        if (!cancelled) setState({ loading: false, num: chapterNum, data });
      })
      .catch((e) => {
        if (!cancelled)
          setState({ loading: false, num: chapterNum, error: e?.message || 'Không tải được chương' });
      });
    return () => {
      cancelled = true;
    };
  }, [novelId, chapterNum]);

  useEffect(() => {
    window.scrollTo({ top: 0 });
  }, [chapterNum]);

  // dịch khi bật tiếng Việt — chỉ setState trong callback bất đồng bộ
  useEffect(() => {
    if (lang !== 'vi' || state.num !== chapterNum || !state.data) return;
    if (translatingRef.current === chapterNum) return;
    translatingRef.current = chapterNum;
    const d = state.data;
    translateChapter(novelId, chapterNum, d.name, d.content, (done, total) => {
      queueMicrotask(() => setViProgress({ num: chapterNum, done, total }));
    })
      .then((res) => {
        setVi({ num: chapterNum, name: res.name, body: res.body });
        setViProgress(null);
      })
      .catch((e) => {
        translatingRef.current = 0;
        setViError({ num: chapterNum, message: e?.message || 'Dịch thất bại' });
        setViProgress(null);
      });
  }, [lang, chapterNum, novelId, state.num, state.data]);

  const retry = () => {
    setState({ loading: true, num: chapterNum });
    fetchChapterContent(novelId, chapterNum)
      .then((data) => setState({ loading: false, num: chapterNum, data }))
      .catch((e) =>
        setState({ loading: false, num: chapterNum, error: e?.message || 'Không tải được chương' }),
      );
  };

  const idx = chapters.findIndex((c) => c.number === chapterNum);
  const prev = chapterNum > 1 ? chapterNum - 1 : undefined;
  const next = chapterNum < totalChapters ? chapterNum + 1 : undefined;

  const data = state.num === chapterNum ? state.data : undefined;
  const viHere = vi && vi.num === chapterNum ? vi : null;
  const progressHere = viProgress && viProgress.num === chapterNum ? viProgress : null;
  const errorHere = viError && viError.num === chapterNum ? viError : null;
  const title = lang === 'vi' && viHere ? viHere.name : data?.name || `Chương ${chapterNum}`;
  const body = lang === 'vi' && viHere ? viHere.body : data?.content || '';
  const paragraphs = body.split('\n').map((p) => p.trim()).filter(Boolean);

  return (
    <div className="max-w-[760px] mx-auto">
      <div className="flex items-center justify-between gap-3 mb-6">
        <button
          onClick={onBack}
          className="flex items-center gap-2 text-[12px] font-semibold text-[var(--terminal-ink-muted)] hover:text-[var(--terminal-ink)] transition-colors"
        >
          <span className="w-9 h-9 rounded-full border border-[var(--terminal-border)] flex items-center justify-center">
            <ArrowLeft size={16} />
          </span>
          <span className="hidden sm:inline">Danh sách chương</span>
        </button>

        <div className="flex items-center gap-1 bg-[var(--terminal-panel-2)] border border-[var(--terminal-border)] rounded-full p-1">
          <button
            onClick={() => {
              setLang('orig');
              translatingRef.current = 0;
            }}
            className={`px-3.5 py-1.5 rounded-full text-[11px] font-semibold transition-colors ${
              lang === 'orig' ? 'bg-[var(--terminal-panel)] text-[var(--terminal-ink)]' : 'text-[var(--terminal-ink-muted)]'
            }`}
          >
            Nguyên bản
          </button>
          <button
            onClick={() => {
              setLang('vi');
              translatingRef.current = 0;
              setViError(null);
            }}
            className={`flex items-center gap-1.5 px-3.5 py-1.5 rounded-full text-[11px] font-semibold transition-colors ${
              lang === 'vi' ? 'bg-[#c6f432] text-[#111211]' : 'text-[var(--terminal-ink-muted)]'
            }`}
          >
            <Languages size={12} /> Tiếng Việt
          </button>
        </div>

        {totalChapters > 0 && (
          <span className="text-[11px] text-[var(--terminal-ink-faint)] tracking-[1.5px] uppercase">
            {chapterNum} / {totalChapters}
          </span>
        )}
      </div>

      {state.error && state.num === chapterNum ? (
        <ErrorPanel message={state.error} onRetry={retry} />
      ) : state.loading || state.num !== chapterNum || !state.data ? (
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
          <h1 className="text-[24px] font-bold text-[var(--terminal-ink)] leading-[1.35] text-center mb-3">
            {title}
          </h1>
          {data?.novelTitle && (
            <p className="text-[11px] text-[var(--terminal-ink-faint)] text-center mb-2 tracking-[1.5px] uppercase">
              {data.novelTitle}
            </p>
          )}

          {progressHere && (
            <div className="flex items-center justify-center gap-2.5 mb-6 text-[11px] text-[var(--terminal-green)]">
              <RefreshCw size={12} className="animate-spin" />
              Đang dịch sang tiếng Việt...{' '}
              {Math.round((progressHere.done / progressHere.total) * 100)}%
            </div>
          )}
          {errorHere && (
            <p className="text-center text-[11px] text-[var(--terminal-orange)] mb-6">
              {errorHere.message}
            </p>
          )}

          <div className="text-[16.5px] leading-[2] text-[var(--terminal-ink-soft)]">
            {paragraphs.map((p, i) => (
              <p key={i} className="my-4">
                {p}
              </p>
            ))}
          </div>

          <div className="flex items-center justify-between gap-3 mt-14 pt-8 border-t border-[var(--terminal-border)]">
            {prev ? (
              <button
                onClick={() => onNavigate(prev)}
                className="flex items-center gap-2 px-5 py-3 rounded-full border border-[var(--terminal-border)] text-[12px] font-semibold text-[var(--terminal-ink-muted)] hover:text-[var(--terminal-ink)] hover:border-[var(--terminal-green)] transition-colors max-w-[45%]"
              >
                <ChevronLeft size={15} />
                <span className="truncate">
                  {chapters.find((c) => c.number === prev)?.name || `Chương ${prev}`}
                </span>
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
                onClick={() => onNavigate(next)}
                className="flex items-center gap-2 pl-7 pr-2 py-2 rounded-full bg-[#c6f432] text-[#111211] text-[12px] font-semibold shadow-[0_12px_28px_rgba(198,244,50,0.4)] hover:bg-[#b5e02a] transition-colors max-w-[45%]"
              >
                <span className="truncate">
                  {chapters.find((c) => c.number === next)?.name || `Chương ${next}`}
                </span>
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
      {message}. Nguồn có thể đang bảo trì hoặc chặn kết nối từ mạng của bạn — thử lại sau,
      hoặc đọc trực tiếp trên novelarchive.st.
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
        href={NA_ORIGIN}
        target="_blank"
        rel="noopener noreferrer"
        className="flex items-center gap-2 px-5 py-3 rounded-full border border-[var(--terminal-border)] text-[12px] font-semibold text-[var(--terminal-ink-muted)] hover:text-[var(--terminal-ink)]"
      >
        Mở Novel Archive <ExternalLink size={13} />
      </a>
    </div>
  </div>
);

// --------------------------------------------------------------------------
// Page
// --------------------------------------------------------------------------

const MainContent = () => {
  const [view, setView] = useState<View>('browse');
  const [novelId, setNovelId] = useState('');
  const [detail, setDetail] = useState<AsyncState<NovelDetail>>({ loading: false });
  const [chapterNum, setChapterNum] = useState(1);

  const loadDetail = useCallback((id: string) => {
    setNovelId(id);
    setDetail({ loading: true });
    fetchNovelDetail(id)
      .then((data) => setDetail({ loading: false, data }))
      .catch((e) => setDetail({ loading: false, error: e?.message || 'Không tải được truyện' }));
  }, []);

  const openDetail = useCallback(
    (id: string) => {
      loadDetail(id);
      setView('detail');
      window.scrollTo({ top: 0 });
    },
    [loadDetail],
  );

  const openReader = useCallback((n: number) => {
    setChapterNum(n);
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
              onRetry={() => loadDetail(novelId)}
            />
          )}
          {view === 'reader' && (
            <ReaderView
              novelId={novelId}
              chapterNum={chapterNum}
              totalChapters={detail.data?.totalChapters || 0}
              chapters={detail.data?.chapters || []}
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
