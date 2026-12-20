"use client";

import { Suspense, useCallback, useEffect, useMemo, useRef, useState } from "react";
import { useSearchParams, useRouter } from "next/navigation";
import { Sidebar } from "@/components/Sidebar";
import { Header } from "@/components/Header";
import { MobileNav } from "@/components/MobileNav";
import {
  fetchNovelList,
  fetchNovelDetail,
  fetchBookText,
  splitBookIntoChapters,
  translateChapter,
  type NovelListItem,
  type NovelDetail,
  type NovelChapter,
} from "@/lib/novel";
import {
  AlignLeft,
  ArrowLeft,
  BookOpen,
  ChevronLeft,
  ChevronRight,
  Download,
  ExternalLink,
  Globe,
  Languages,
  Play,
  Quote,
  RotateCw,
  Search,
  Sparkles,
  TrendingUp,
  User,
} from "lucide-react";

const SORTS = [
  { key: "popular", label: "Phổ biến", Icon: TrendingUp },
  { key: "title", label: "A–Z", Icon: AlignLeft },
  { key: "author", label: "Tác giả", Icon: User },
] as const;
type SortKey = (typeof SORTS)[number]["key"];

const LANG_LABELS: Record<string, string> = {
  en: "Anh", fr: "Pháp", de: "Đức", es: "Tây Ban Nha", it: "Ý", nl: "Hà Lan",
  pt: "Bồ Đào Nha", fi: "Phần Lan", ru: "Nga", la: "Latin", da: "Đan Mạch",
  sv: "Thụy Điển", hu: "Hungary", el: "Hy Lạp", tl: "Tagalog", cs: "Séc", pl: "Ba Lan",
};

function langLabel(code: string): string {
  return LANG_LABELS[code] ?? code.toUpperCase();
}

function fmtNum(n: number): string {
  return n.toLocaleString("vi-VN");
}

// ---------- shared book loading (text + chapter parsing, promise-cached) ----------

const chaptersCache = new Map<string, Promise<NovelChapter[]>>();

function loadChapters(id: string, hintUrl: string): Promise<NovelChapter[]> {
  let p = chaptersCache.get(id);
  if (!p) {
    p = (async () => {
      const text = await fetchBookText(id, hintUrl);
      return splitBookIntoChapters(text);
    })();
    chaptersCache.set(id, p);
    p.catch(() => chaptersCache.delete(id));
  }
  return p;
}

// ---------- small views ----------

function SectionTitle({ children, sub, right }: { children: React.ReactNode; sub?: string; right?: React.ReactNode }) {
  return (
    <div className="flex flex-wrap items-end justify-between gap-3">
      <div>
        <h2 className="pixel-title text-[1.55rem] leading-none flex items-center gap-3">
          <span className="w-2.5 h-2.5 rounded-[5px] bg-[#c6f432] shadow-[0_0_14px_rgba(198,244,50,0.7)] inline-block" />
          {children}
        </h2>
        {sub ? <p className="text-[0.9rem] text-[var(--terminal-ink-muted)] font-semibold mt-2">{sub}</p> : null}
      </div>
      {right}
    </div>
  );
}

function SkeletonGrid() {
  return (
    <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 xl:grid-cols-5 gap-x-6 gap-y-8">
      {Array.from({ length: 10 }).map((_, i) => (
        <div key={i} className="space-y-3">
          <div className="aspect-[3/4] rounded-[18px] shimmer" />
          <div className="h-4 w-4/5 rounded-full shimmer" />
          <div className="h-3 w-2/5 rounded-full shimmer" />
        </div>
      ))}
    </div>
  );
}

function ErrorPanel({ message, onRetry, hintUrl }: { message: string; onRetry: () => void; hintUrl?: string }) {
  return (
    <div className="rounded-[24px] border border-[var(--terminal-border)] bg-[var(--terminal-panel)] shadow-[0_14px_34px_rgba(0,0,0,0.08)] p-10 text-center max-w-[560px] mx-auto">
      <div className="mx-auto mb-5 grid place-items-center w-14 h-14 rounded-full bg-[#ff4d4f]/10 text-[#ff4d4f]">
        <RotateCw size={24} />
      </div>
      <p className="text-[15px] font-bold text-[var(--terminal-ink)]">{message}</p>
      <p className="text-[12px] text-[var(--terminal-ink-muted)] mt-2 leading-relaxed font-semibold">
        Kết nối tới Project Gutenberg gặp sự cố — thử lại hoặc đọc trực tiếp trên trang nguồn nhé.
      </p>
      <div className="mt-6 flex flex-wrap items-center justify-center gap-3">
        <button
          onClick={onRetry}
          className="inline-flex items-center gap-2 rounded-full bg-[#c6f432] text-[#111211] px-6 py-3 text-[13px] font-extrabold hover:brightness-110 hover:shadow-[0_10px_28px_rgba(198,244,50,0.45)] transition"
        >
          <RotateCw size={15} /> Thử lại
        </button>
        {hintUrl ? (
          <a
            href={hintUrl}
            target="_blank"
            rel="noreferrer"
            className="inline-flex items-center gap-2 rounded-full border border-[var(--terminal-border-strong)] px-6 py-3 text-[13px] font-bold text-[var(--terminal-ink)] hover:bg-[var(--terminal-panel-2)] transition"
          >
            <ExternalLink size={14} /> Mở trên gutenberg.org
          </a>
        ) : null}
      </div>
    </div>
  );
}

function Paragraph({ text, idx }: { text: string; idx: number }) {
  if (/^\[illustration/i.test(text.trim()) || /^\[.*\]$/.test(text.trim())) {
    return (
      <p className="text-[12px] text-[var(--terminal-ink-faint)] italic text-center my-7 whitespace-pre-line">
        {text.trim()}
      </p>
    );
  }
  const parts = text.split(/(_[^_]+_)/g);
  return (
    <p
      className={`text-[15.5px] leading-[1.95] text-[var(--terminal-ink)] my-5 whitespace-pre-line ${
        idx === 0
          ? "first-letter:text-[34px] first-letter:font-extrabold first-letter:leading-[0.9] first-letter:float-left first-letter:mr-2.5 first-letter:mt-1.5 first-letter:text-[var(--terminal-ink)]"
          : ""
      }`}
    >
      {parts.map((s, i) =>
        s.length > 2 && s.startsWith("_") && s.endsWith("_") ? (
          <em key={i} className="text-[var(--terminal-ink)]">
            {s.slice(1, -1)}
          </em>
        ) : (
          <span key={i}>{s}</span>
        ),
      )}
    </p>
  );
}

// ---------- Browse ----------

function BrowseView({
  query,
  onQueryChange,
  onOpenDetail,
}: {
  query: string;
  onQueryChange: (q: string) => void;
  onOpenDetail: (id: string) => void;
}) {
  const [state, setState] = useState<{
    key: string;
    status: "loading" | "ok" | "error";
    data?: { items: NovelListItem[]; page: number; hasMore: boolean; total: number };
    error?: string;
  }>({ key: query, status: "loading" });
  const [sortKey, setSortKey] = useState<SortKey>("popular");
  const [loadingMore, setLoadingMore] = useState(false);

  const load = useCallback(async (q: string, page: number, append: boolean) => {
    await Promise.resolve(); // keep effect-driven calls async (no sync setState in effects)
    if (append) setLoadingMore(true);
    else setState({ key: q, status: "loading" });
    try {
      const res = await fetchNovelList(q, page);
      setState((prev) => {
        if (prev.key !== q) return prev;
        const items = append ? [...(prev.data?.items ?? []), ...res.items] : res.items;
        return { key: q, status: "ok", data: { items, page: res.page, hasMore: res.hasMore, total: res.total } };
      });
    } catch (err) {
      setState((prev) =>
        prev.key !== q
          ? prev
          : append && prev.data
            ? prev
            : { key: q, status: "error", error: err instanceof Error ? err.message : "Có lỗi khi tải dữ liệu" },
      );
    } finally {
      if (append) setLoadingMore(false);
    }
  }, []);

  useEffect(() => {
    void load(query, 1, false);
  }, [query, load]);

  const shown = useMemo(() => {
    const items = [...(state.data?.items ?? [])];
    items.sort((a, b) => {
      if (sortKey === "title") return a.title.localeCompare(b.title);
      if (sortKey === "author") return (a.authors[0] ?? "").localeCompare(b.authors[0] ?? "");
      return b.downloads - a.downloads;
    });
    return items;
  }, [state.data?.items, sortKey]);

  return (
    <section className="space-y-8">
      {/* Hero */}
      <header className="relative overflow-hidden rounded-[28px] border border-[var(--terminal-border)] bg-[var(--terminal-panel)] shadow-[0_18px_44px_rgba(0,0,0,0.09)]">
        <div className="absolute inset-0 bg-[radial-gradient(circle_at_88%_-10%,rgba(198,244,50,0.22),transparent_46%)]" />
        <div className="relative px-8 py-9 max-lg:px-6 max-lg:py-7 flex items-center justify-between gap-6 max-lg:flex-col max-lg:items-start">
          <div className="space-y-3">
            <p className="inline-flex items-center gap-2 rounded-full bg-[#c6f432]/15 border border-[#c6f432]/40 px-3.5 py-1.5 text-[11px] font-extrabold text-[var(--terminal-ink)]">
              <Sparkles size={12} className="text-[#7d9414]" /> Project Gutenberg · Gutendex
            </p>
            <h1 className="pixel-title text-[2.35rem] leading-[1.05] max-lg:text-[1.85rem]">
              Thư viện sách
              <br />
              <span className="text-[var(--terminal-ink-muted)]">dịch tiếng Việt</span>
            </h1>
            <p className="text-[0.95rem] text-[var(--terminal-ink-muted)] font-semibold max-w-[520px] leading-relaxed">
              Hơn 78.000 tác phẩm văn học kinh điển thuộc phạm vi công cộng — đọc bản gốc hoặc bản dịch máy tiếng Việt ngay trên web.
            </p>
            <div className="flex flex-wrap items-center gap-2.5 pt-1">
              {[
                { Icon: BookOpen, t: "78.000+ tác phẩm" },
                { Icon: Languages, t: "Nguyên bản · Tiếng Việt" },
                { Icon: Globe, t: "Miễn phí, công cộng" },
              ].map(({ Icon, t }) => (
                <span
                  key={t}
                  className="inline-flex items-center gap-1.5 rounded-full bg-[var(--terminal-panel)]/80 border border-[var(--terminal-border)] px-3.5 py-1.5 text-[11px] font-bold text-[var(--terminal-ink)]"
                >
                  <Icon size={12} className="text-[#7d9414]" /> {t}
                </span>
              ))}
            </div>
          </div>
          <div className="shrink-0 max-lg:hidden">
            <div className="w-[132px] h-[132px] rounded-[36px] bg-[#c6f432] grid place-items-center shadow-[0_18px_50px_rgba(198,244,50,0.5)] floaty">
              <BookOpen size={52} className="text-[#111211]" />
            </div>
          </div>
        </div>
      </header>

      {/* Search */}
      <form
        onSubmit={(e) => {
          e.preventDefault();
          const el = (e.currentTarget.elements.namedItem("q") as HTMLInputElement | null)?.value ?? "";
          onQueryChange(el.trim());
        }}
        className="flex items-center gap-2 rounded-full bg-[var(--terminal-panel)] border border-[var(--terminal-border)] shadow-[0_10px_28px_rgba(0,0,0,0.09)] pl-6 pr-2 py-2 max-w-[680px] transition focus-within:border-[#c6f432] focus-within:shadow-[0_12px_32px_rgba(198,244,50,0.28)]"
      >
        <Search size={18} className="text-[#7d9414] shrink-0" />
        <input
          name="q"
          defaultValue={query}
          placeholder="Tìm theo tên sách, tác giả, chủ đề (Sherlock, Austen, Dracula...)"
          className="flex-1 h-11 bg-transparent text-[13.5px] font-semibold text-[var(--terminal-ink)] outline-none placeholder:text-[var(--terminal-ink-faint)]"
        />
        <button
          type="submit"
          className="inline-flex items-center gap-2 rounded-full bg-[#c6f432] text-[#111211] px-6 h-11 text-[13px] font-extrabold hover:brightness-110 hover:shadow-[0_10px_28px_rgba(198,244,50,0.45)] transition"
        >
          Tìm
          <span className="w-5 h-5 rounded-full bg-[#111211] grid place-items-center">
            <Search size={11} className="text-[#c6f432]" />
          </span>
        </button>
      </form>

      {/* Sort chips */}
      <div className="flex flex-wrap items-center gap-2.5">
        {SORTS.map(({ key, label, Icon }) => (
          <button
            key={key}
            onClick={() => setSortKey(key)}
            className={`inline-flex items-center gap-2 shrink-0 rounded-full px-4.5 py-2.5 text-[12px] font-extrabold transition ${
              sortKey === key
                ? "bg-[#c6f432] text-[#111211] shadow-[0_8px_22px_rgba(198,244,50,0.4)]"
                : "bg-[var(--terminal-panel)] border border-[var(--terminal-border)] text-[var(--terminal-ink-muted)] hover:-translate-y-0.5 hover:text-[var(--terminal-ink)]"
            }`}
          >
            <Icon size={13} /> {label}
          </button>
        ))}
        {state.data ? (
          <span className="text-[11px] text-[var(--terminal-ink-faint)] font-semibold ml-1">
            {fmtNum(state.data.total)} kết quả{query ? ` cho “${query}”` : ""}
          </span>
        ) : null}
      </div>

      {state.status === "loading" && <SkeletonGrid />}

      {state.status === "error" && <ErrorPanel message={state.error ?? "Không tải được danh sách"} onRetry={() => void load(state.key, 1, false)} />}

      {state.status === "ok" && (
        <>
          {shown.length === 0 ? (
            <div className="rounded-[24px] border border-dashed border-[var(--terminal-border-strong)] bg-[var(--terminal-panel)]/60 p-12 text-center">
              <div className="mx-auto mb-4 grid place-items-center w-14 h-14 rounded-full bg-[var(--terminal-panel-2)] text-[#7d9414]">
                <Search size={24} />
              </div>
              <p className="text-[16px] font-extrabold text-[var(--terminal-ink)]">Chưa tìm thấy sách phù hợp</p>
              <p className="text-[12.5px] text-[var(--terminal-ink-muted)] font-semibold mt-2">
                Thử từ khóa khác bằng tiếng Anh nhé — kho sách chủ yếu là nguyên bản tiếng Anh.
              </p>
            </div>
          ) : (
            <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 xl:grid-cols-5 gap-x-6 gap-y-8">
              {shown.map((item, i) => (
                <button
                  key={item.id}
                  onClick={() => onOpenDetail(item.id)}
                  className="group text-left space-y-3 novel-enter"
                  style={{ animationDelay: `${Math.min(i, 11) * 45}ms` }}
                >
                  <div className="relative aspect-[3/4] rounded-[18px] overflow-hidden bg-[var(--terminal-panel-2)] ring-1 ring-[var(--terminal-border)] shadow-[0_10px_26px_rgba(0,0,0,0.12)] transition duration-300 group-hover:-translate-y-1.5 group-hover:shadow-[0_22px_46px_rgba(0,0,0,0.2)] group-hover:ring-2 group-hover:ring-[#c6f432]">
                    {item.cover ? (
                      // eslint-disable-next-line @next/next/no-img-element
                      <img
                        src={item.cover}
                        alt={item.title}
                        className="w-full h-full object-cover transition duration-500 group-hover:scale-[1.06]"
                        referrerPolicy="no-referrer"
                        onError={(e) => {
                          e.currentTarget.style.display = "none";
                        }}
                      />
                    ) : (
                      <div className="w-full h-full grid place-items-center text-[var(--terminal-ink-faint)]">
                        <BookOpen size={28} />
                      </div>
                    )}
                    {item.downloads > 0 && (
                      <div className="absolute top-2.5 right-2.5 rounded-full bg-[#111211]/70 backdrop-blur px-2.5 py-1 flex items-center gap-1">
                        <Download size={9} className="text-[#c6f432]" />
                        <span className="text-[10px] text-white font-extrabold">{fmtNum(item.downloads)}</span>
                      </div>
                    )}
                    <div className="absolute inset-x-0 bottom-0 p-3 bg-gradient-to-t from-[#111211]/92 via-[#111211]/30 to-transparent opacity-0 translate-y-2 group-hover:opacity-100 group-hover:translate-y-0 transition duration-300">
                      <p className="text-[11px] text-white/90 line-clamp-2 leading-snug font-semibold">
                        {item.authors[0] ?? "Không rõ tác giả"}
                      </p>
                    </div>
                  </div>
                  <div className="space-y-1">
                    <p className="text-[13px] font-extrabold leading-snug line-clamp-2 text-[var(--terminal-ink)]">{item.title}</p>
                    <p className="text-[11px] text-[var(--terminal-ink-muted)] font-semibold line-clamp-1">{item.authors[0] ?? "Không rõ tác giả"}</p>
                    {item.languages.length > 0 && (
                      <p className="text-[10.5px] text-[var(--terminal-ink-faint)] font-semibold">
                        {item.languages.map(langLabel).join(", ")}
                      </p>
                    )}
                  </div>
                </button>
              ))}
            </div>
          )}
          {state.data?.hasMore && (
            <div className="flex justify-center pt-3">
              <button
                onClick={() => void load(state.key, state.data!.page + 1, true)}
                disabled={loadingMore}
                className="inline-flex items-center gap-2.5 rounded-full border border-[var(--terminal-border-strong)] bg-[var(--terminal-panel)] px-9 py-3.5 text-[13px] font-extrabold text-[var(--terminal-ink)] hover:border-[#c6f432] hover:-translate-y-0.5 hover:shadow-[0_12px_30px_rgba(198,244,50,0.3)] transition disabled:opacity-50"
              >
                {loadingMore ? (
                  <>
                    <span className="w-4 h-4 border-2 border-[var(--terminal-border)] border-t-[#c6f432] rounded-full animate-spin" /> Đang tải...
                  </>
                ) : (
                  <>
                    Xem thêm <ChevronRight size={15} />
                  </>
                )}
              </button>
            </div>
          )}
        </>
      )}
    </section>
  );
}

// ---------- Detail ----------

function DetailView({
  id,
  onBack,
  onRead,
  detailCache,
  setDetailCache,
}: {
  id: string;
  onBack: () => void;
  onRead: (chapter: number) => void;
  detailCache: Record<string, NovelDetail>;
  setDetailCache: (fn: (c: Record<string, NovelDetail>) => Record<string, NovelDetail>) => void;
}) {
  const [state, setState] = useState<{ status: "loading" | "ok" | "error"; data?: NovelDetail; error?: string }>({ status: "loading" });
  const cacheRef = useRef(detailCache);
  useEffect(() => {
    cacheRef.current = detailCache;
  }, [detailCache]);

  const load = useCallback(
    async (nid: string) => {
      await Promise.resolve(); // keep effect-driven calls async (no sync setState in effects)
      if (cacheRef.current[nid]) {
        setState({ status: "ok", data: cacheRef.current[nid] });
        return;
      }
      setState({ status: "loading" });
      try {
        const d = await fetchNovelDetail(nid);
        setDetailCache((c) => ({ ...c, [nid]: d }));
        setState({ status: "ok", data: d });
      } catch (err) {
        setState({ status: "error", error: err instanceof Error ? err.message : "Có lỗi khi tải dữ liệu" });
      }
    },
    [setDetailCache],
  );

  useEffect(() => {
    void load(id);
  }, [id, load]);

  // Chapter list needs the book text — load it after the metadata renders.
  // Keyed state avoids synchronous setState inside the effect.
  const detail = state.data;
  const [chapState, setChapState] = useState<{ id: string; chapters: NovelChapter[] | null }>({ id: "", chapters: null });
  useEffect(() => {
    if (!detail) return;
    let alive = true;
    loadChapters(detail.id, detail.textUrl)
      .then((chs) => {
        if (alive) setChapState({ id: detail.id, chapters: chs });
      })
      .catch(() => {
        if (alive) setChapState({ id: detail.id, chapters: [] });
      });
    return () => {
      alive = false;
    };
  }, [detail]);
  const chapters = detail && chapState.id === detail.id ? chapState.chapters : null;

  return (
    <section className="space-y-8">
      <button
        onClick={onBack}
        className="inline-flex items-center gap-2 rounded-full border border-[var(--terminal-border-strong)] bg-[var(--terminal-panel)] px-5 py-2.5 text-[12px] font-extrabold text-[var(--terminal-ink)] hover:-translate-y-0.5 hover:border-[#c6f432] transition"
      >
        <ArrowLeft size={14} /> Quay lại thư viện
      </button>

      {state.status === "loading" && (
        <div className="space-y-6">
          <div className="rounded-[24px] border border-[var(--terminal-border)] bg-[var(--terminal-panel)] p-8 flex gap-8 max-lg:flex-col">
            <div className="w-[220px] max-lg:w-full aspect-[3/4] rounded-[20px] shimmer" />
            <div className="flex-1 space-y-4">
              <div className="h-8 w-2/3 rounded-full shimmer" />
              <div className="h-4 w-1/3 rounded-full shimmer" />
              <div className="h-20 w-full rounded-[16px] shimmer" />
            </div>
          </div>
          <SkeletonGrid />
        </div>
      )}

      {state.status === "error" && (
        <ErrorPanel
          message={state.error ?? "Không tải được chi tiết"}
          onRetry={() => void load(id)}
          hintUrl={`https://www.gutenberg.org/ebooks/${id}`}
        />
      )}

      {state.status === "ok" && state.data && (
        <>
          {/* Hero */}
          <div className="relative overflow-hidden rounded-[24px] border border-[var(--terminal-border)] bg-[var(--terminal-panel)] shadow-[0_18px_44px_rgba(0,0,0,0.09)]">
            <div className="absolute inset-0 bg-[radial-gradient(circle_at_92%_-14%,rgba(198,244,50,0.18),transparent_44%)]" />
            <div className="relative p-8 max-lg:p-6 flex gap-8 max-lg:flex-col">
              <div className="w-[220px] max-lg:w-[180px] shrink-0">
                {state.data.cover ? (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img
                    src={state.data.cover}
                    alt={state.data.title}
                    className="w-full aspect-[3/4] object-cover rounded-[20px] ring-1 ring-[var(--terminal-border)] shadow-[0_18px_40px_rgba(0,0,0,0.22)]"
                    referrerPolicy="no-referrer"
                    onError={(e) => {
                      e.currentTarget.style.display = "none";
                    }}
                  />
                ) : (
                  <div className="w-full aspect-[3/4] rounded-[20px] bg-[var(--terminal-panel-2)] ring-1 ring-[var(--terminal-border)] grid place-items-center text-[var(--terminal-ink-faint)]">
                    <BookOpen size={34} />
                  </div>
                )}
              </div>
              <div className="flex-1 space-y-4 min-w-0">
                <div className="flex flex-wrap items-center gap-2">
                  <span className="inline-flex items-center gap-1.5 rounded-full bg-[#c6f432] text-[#111211] px-3.5 py-1.5 text-[10.5px] font-extrabold">
                    <Globe size={11} /> {state.data.isPublicDomain ? "Phạm vi công cộng" : "Bản quyền"}
                  </span>
                  {state.data.downloads > 0 && (
                    <span className="inline-flex items-center gap-1.5 rounded-full bg-[#c6f432]/15 border border-[#c6f432]/40 px-3.5 py-1.5 text-[10.5px] font-extrabold text-[var(--terminal-ink)]">
                      <Download size={11} className="text-[#7d9414]" /> {fmtNum(state.data.downloads)} lượt tải
                    </span>
                  )}
                  <span className="inline-flex items-center gap-1.5 rounded-full bg-[#c6f432]/15 border border-[#c6f432]/40 px-3.5 py-1.5 text-[10.5px] font-extrabold text-[var(--terminal-ink)]">
                    <Languages size={11} className="text-[#7d9414]" /> {state.data.languages.map(langLabel).join(", ")}
                  </span>
                </div>
                <h1 className="pixel-title text-[2rem] leading-[1.12] max-lg:text-[1.55rem]">{state.data.title}</h1>
                {state.data.authors.length > 0 && (
                  <p className="inline-flex items-center gap-2 text-[13px] font-bold text-[var(--terminal-ink-muted)]">
                    <User size={14} className="text-[#7d9414]" /> {state.data.authors.join(", ")}
                  </p>
                )}
                {(state.data.subjects.length > 0 || state.data.bookshelves.length > 0) && (
                  <div className="flex flex-wrap gap-2">
                    {[...state.data.subjects.slice(0, 6), ...state.data.bookshelves.slice(0, 3)].map((g) => (
                      <span
                        key={g}
                        className="rounded-full bg-[#c6f432]/12 border border-[#c6f432]/35 px-3.5 py-1.5 text-[11px] font-bold text-[var(--terminal-ink)]"
                      >
                        {g}
                      </span>
                    ))}
                  </div>
                )}
                {state.data.description && (
                  <div className="relative rounded-[18px] bg-[var(--terminal-panel-2)]/70 border border-[var(--terminal-border-soft)] p-5">
                    <Quote size={15} className="text-[#7d9414] mb-2" />
                    <p className="text-[13px] text-[var(--terminal-ink-muted)] leading-[1.85] whitespace-pre-line font-semibold">
                      {state.data.description}
                    </p>
                  </div>
                )}
                <div className="flex flex-wrap gap-3 pt-1">
                  <button
                    onClick={() => onRead(1)}
                    className="group inline-flex items-center gap-2.5 rounded-full bg-[#c6f432] text-[#111211] px-7 py-3.5 text-[13px] font-extrabold hover:brightness-110 hover:shadow-[0_12px_32px_rgba(198,244,50,0.5)] transition"
                  >
                    <span className="w-7 h-7 rounded-full bg-[#111211] grid place-items-center text-[#c6f432] transition group-hover:scale-110">
                      <Play size={12} fill="currentColor" />
                    </span>
                    Đọc từ đầu
                  </button>
                  <a
                    href={state.data.webUrl}
                    target="_blank"
                    rel="noreferrer"
                    className="inline-flex items-center gap-2 rounded-full border border-[var(--terminal-border-strong)] bg-[var(--terminal-panel)] px-6 py-3.5 text-[13px] font-bold text-[var(--terminal-ink)] hover:-translate-y-0.5 hover:border-[#c6f432] transition"
                  >
                    <ExternalLink size={14} /> Trang nguồn
                  </a>
                </div>
              </div>
            </div>
          </div>

          {/* Chapters */}
          <div className="space-y-5">
            <SectionTitle
              sub={
                chapters === null
                  ? "Đang tải nội dung để tách chương…"
                  : `${chapters.length} chương · nội dung nguyên bản tiếng Anh`
              }
            >
              Danh sách chương
            </SectionTitle>
            {chapters === null ? (
              <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-3">
                {Array.from({ length: 8 }).map((_, i) => (
                  <div key={i} className="h-[68px] rounded-[14px] shimmer" />
                ))}
              </div>
            ) : chapters.length === 0 ? (
              <button
                onClick={() => onRead(1)}
                className="w-full rounded-[18px] border border-[var(--terminal-border)] bg-[var(--terminal-panel)] px-6 py-5 text-left hover:border-[#c6f432] hover:-translate-y-0.5 transition shadow-[0_10px_26px_rgba(0,0,0,0.07)]"
              >
                <p className="text-[13px] font-extrabold text-[var(--terminal-ink)]">Đọc toàn bộ sách →</p>
                <p className="text-[11px] text-[var(--terminal-ink-muted)] font-semibold mt-1">Không tách được chương — hiển thị theo phần đọc liên tục.</p>
              </button>
            ) : (
              <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-3">
                {chapters.map((c) => (
                  <button
                    key={c.number}
                    onClick={() => onRead(c.number)}
                    className="rounded-[14px] border border-[var(--terminal-border)] bg-[var(--terminal-panel)] px-4 py-3.5 text-left hover:border-[#c6f432] hover:-translate-y-0.5 hover:shadow-[0_12px_28px_rgba(198,244,50,0.22)] transition"
                  >
                    <div className="flex items-center gap-2">
                      <span className="shrink-0 grid place-items-center min-w-[26px] h-[26px] rounded-full bg-[#c6f432]/18 border border-[#c6f432]/40 text-[10px] font-extrabold text-[var(--terminal-ink)]">
                        {c.number}
                      </span>
                      <p className="text-[12px] font-extrabold text-[var(--terminal-ink)] line-clamp-1">{c.title || `Chương ${c.number}`}</p>
                    </div>
                    <p className="text-[10.5px] text-[var(--terminal-ink-faint)] font-semibold mt-1.5">{c.paragraphs.length} đoạn</p>
                  </button>
                ))}
              </div>
            )}
          </div>
        </>
      )}
    </section>
  );
}

// ---------- Reader ----------

type TransState = {
  key: string;
  status: "idle" | "running" | "done" | "error";
  progress: number;
  body?: string;
  error?: string;
};

function ReaderView({
  novelId,
  initialChapter,
  onClose,
  onState,
}: {
  novelId: string;
  initialChapter: number;
  onClose?: () => void;
  onState?: (v: { chapter: number }) => void;
}) {
  const [detail, setDetail] = useState<NovelDetail | null>(null);
  const [chapters, setChapters] = useState<NovelChapter[] | null>(null);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [vi, setVi] = useState(true);
  const [trans, setTrans] = useState<TransState>({ key: "", status: "idle", progress: 0 });
  const translatingRef = useRef(false);
  const barRef = useRef<HTMLDivElement>(null);
  const articleRef = useRef<HTMLElement>(null);

  const chapter = Math.max(1, initialChapter);
  const current = chapters?.find((c) => c.number === chapter) ?? (chapters && chapters.length > 0 ? chapters[0] : undefined);
  const transKey = `${novelId}:${current ? current.number : chapter}`;
  const transHere = trans.key === transKey ? trans : null;

  useEffect(() => {
    let alive = true;
    (async () => {
      await Promise.resolve(); // keep effect-driven state updates async
      if (!alive) return;
      setLoadError(null);
      try {
        const d = await fetchNovelDetail(novelId);
        if (!alive) return;
        setDetail(d);
        const chs = await loadChapters(novelId, d.textUrl);
        if (!alive) return;
        setChapters(chs);
      } catch (e) {
        if (alive) setLoadError(e instanceof Error ? e.message : "Không tải được sách");
      }
    })();
    return () => {
      alive = false;
    };
  }, [novelId]);

  const ensureTranslation = useCallback(async () => {
    if (!current || translatingRef.current) return;
    if (trans.key === transKey && (trans.status === "done" || trans.status === "running")) return;
    translatingRef.current = true;
    setTrans({ key: transKey, status: "running", progress: 0 });
    try {
      const body = await translateChapter(novelId, `ch${current.number}`, current.paragraphs.join("\n"), (p) => {
        setTrans((prev) => (prev.key === transKey ? { ...prev, progress: p } : prev));
      });
      setTrans((prev) => (prev.key === transKey ? { key: transKey, status: "done", progress: 1, body } : prev));
    } catch (e) {
      setTrans((prev) =>
        prev.key === transKey
          ? { key: transKey, status: "error", progress: 0, error: e instanceof Error ? e.message : "Dịch thất bại" }
          : prev,
      );
    } finally {
      translatingRef.current = false;
    }
  }, [current, trans.key, trans.status, transKey, novelId]);

  // auto-translate when reading in Vietnamese and the chapter changes
  useEffect(() => {
    if (vi && current) {
      queueMicrotask(() => {
        void ensureTranslation();
      });
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [vi, transKey]);

  // reading progress bar (ref-only updates, no re-render)
  useEffect(() => {
    const onScroll = () => {
      const el = articleRef.current;
      const bar = barRef.current;
      if (!el || !bar) return;
      const rect = el.getBoundingClientRect();
      const total = rect.height + rect.top - window.innerHeight;
      const passed = -rect.top;
      const pct = total > 0 ? Math.min(1, Math.max(0, passed / total)) : 0;
      bar.style.width = `${pct * 100}%`;
    };
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, [chapter, vi, chapters]);

  const go = (n: number) => {
    onState?.({ chapter: Math.max(1, n) });
    window.scrollTo({ top: 0, behavior: "smooth" });
  };

  const showBody = vi && transHere?.status === "done" && transHere.body != null ? transHere.body.split(/\n+/) : (current?.paragraphs ?? []);

  return (
    <section className="space-y-5">
      {/* toolbar */}
      <div className="flex flex-wrap items-center justify-between gap-3 rounded-[20px] border border-[var(--terminal-border)] bg-[var(--terminal-panel)] shadow-[0_10px_28px_rgba(0,0,0,0.08)] px-4 py-3">
        {onClose ? (
          <button
            onClick={onClose}
            className="inline-flex items-center gap-2 rounded-full border border-[var(--terminal-border-strong)] px-4.5 py-2.5 text-[12px] font-extrabold text-[var(--terminal-ink)] hover:border-[#c6f432] hover:-translate-y-0.5 transition"
          >
            <ArrowLeft size={14} /> Chi tiết
          </button>
        ) : (
          <div className="inline-flex items-center gap-2 text-[12px] font-bold text-[var(--terminal-ink-muted)] min-w-0">
            <BookOpen size={14} className="text-[#7d9414]" /> <span className="truncate max-w-[320px]">{detail?.title ?? novelId}</span>
          </div>
        )}
        <div className="flex items-center gap-2.5">
          <div className="inline-flex rounded-full border border-[var(--terminal-border)] bg-[var(--terminal-panel-2)]/70 p-1">
            <button
              onClick={() => setVi(false)}
              className={`px-4 py-2 rounded-full text-[11.5px] font-extrabold transition ${
                !vi ? "bg-[#c6f432] text-[#111211] shadow-[0_6px_18px_rgba(198,244,50,0.4)]" : "text-[var(--terminal-ink-muted)] hover:text-[var(--terminal-ink)]"
              }`}
            >
              Nguyên bản
            </button>
            <button
              onClick={() => {
                setVi(true);
                void ensureTranslation();
              }}
              className={`px-4 py-2 rounded-full text-[11.5px] font-extrabold transition ${
                vi ? "bg-[#c6f432] text-[#111211] shadow-[0_6px_18px_rgba(198,244,50,0.4)]" : "text-[var(--terminal-ink-muted)] hover:text-[var(--terminal-ink)]"
              }`}
            >
              Tiếng Việt
            </button>
          </div>
          {detail && (
            <a
              href={detail.webUrl}
              target="_blank"
              rel="noreferrer"
              title="Mở trên gutenberg.org"
              className="inline-flex items-center gap-2 rounded-full border border-[var(--terminal-border-strong)] px-4 py-2.5 text-[12px] font-bold text-[var(--terminal-ink)] hover:border-[#c6f432] hover:-translate-y-0.5 transition"
            >
              <ExternalLink size={13} /> <span className="max-lg:hidden">Mở tab mới</span>
            </a>
          )}
        </div>
      </div>

      {/* translation progress */}
      {vi && transHere?.status === "running" && (
        <div className="flex items-center gap-3 rounded-full border border-[var(--terminal-border)] bg-[var(--terminal-panel)] px-4 py-2.5">
          <Languages size={13} className="text-[#7d9414] shrink-0" />
          <div className="h-1.5 flex-1 max-w-[280px] rounded-full bg-[var(--terminal-panel-2)] overflow-hidden">
            <div
              className="h-full rounded-full bg-[#c6f432] shadow-[0_0_10px_rgba(198,244,50,0.8)] transition-all"
              style={{ width: `${Math.round(transHere.progress * 100)}%` }}
            />
          </div>
          <p className="text-[11px] text-[var(--terminal-ink-muted)] font-extrabold">Đang dịch... {Math.round(transHere.progress * 100)}%</p>
        </div>
      )}
      {vi && transHere?.status === "error" && (
        <div className="flex items-center gap-2 rounded-full border border-[#ff4d4f]/35 bg-[#ff4d4f]/8 px-4 py-2.5">
          <RotateCw size={12} className="text-[#ff4d4f]" />
          <p className="text-[11px] text-[#ff4d4f] font-bold">
            {transHere.error ?? "Dịch thất bại"} —{" "}
            <button onClick={() => void ensureTranslation()} className="underline font-extrabold">
              thử lại
            </button>
          </p>
        </div>
      )}

      {/* chapter nav */}
      <div className="flex items-center justify-between gap-3">
        <button
          onClick={() => go(chapter - 1)}
          disabled={!current || current.number <= 1}
          className="inline-flex items-center gap-2 rounded-full border border-[var(--terminal-border-strong)] bg-[var(--terminal-panel)] px-5 py-2.5 text-[12px] font-extrabold text-[var(--terminal-ink)] hover:border-[#c6f432] hover:-translate-y-0.5 transition disabled:opacity-40 disabled:cursor-not-allowed disabled:hover:translate-y-0"
        >
          <ChevronLeft size={14} /> <span className="max-sm:hidden">Chương trước</span>
        </button>
        <div className="flex items-center gap-2 min-w-0">
          {chapters && chapters.length > 1 ? (
            <select
              value={current?.number ?? chapter}
              onChange={(e) => go(Number(e.target.value))}
              className="rounded-full bg-[var(--terminal-panel)] border border-[var(--terminal-border)] px-4 py-2.5 text-[12px] font-bold text-[var(--terminal-ink)] outline-none focus:border-[#c6f432] transition max-w-[280px]"
            >
              {chapters.map((c) => (
                <option key={c.number} value={c.number}>
                  {c.title || `Chương ${c.number}`}
                </option>
              ))}
            </select>
          ) : (
            <p className="text-[12.5px] font-extrabold text-[var(--terminal-ink)]">{current?.title ?? `Chương ${chapter}`}</p>
          )}
        </div>
        <button
          onClick={() => go((current?.number ?? chapter) + 1)}
          disabled={!current || (chapters ? current.number >= chapters[chapters.length - 1].number : false)}
          className="group inline-flex items-center gap-2 rounded-full bg-[#c6f432] text-[#111211] pl-5 pr-2 py-2 text-[12px] font-extrabold hover:brightness-110 hover:shadow-[0_10px_26px_rgba(198,244,50,0.45)] transition disabled:opacity-40 disabled:cursor-not-allowed"
        >
          <span className="max-sm:hidden">Chương sau</span>
          <span className="w-6 h-6 rounded-full bg-[#111211] grid place-items-center text-[#c6f432] transition group-hover:scale-110">
            <ChevronRight size={12} />
          </span>
        </button>
      </div>

      {/* reading progress bar */}
      <div className="sticky top-[104px] z-20 h-[3px] rounded-full bg-[var(--terminal-panel-2)]/60 overflow-hidden">
        <div ref={barRef} className="h-full w-0 rounded-full bg-[#c6f432] shadow-[0_0_10px_rgba(198,244,50,0.85)]" />
      </div>

      {loadError ? (
        <ErrorPanel
          message={loadError}
          onRetry={() => {
            setLoadError(null);
            setChapters(null);
            void (async () => {
              try {
                const d = await fetchNovelDetail(novelId);
                setDetail(d);
                setChapters(await loadChapters(novelId, d.textUrl));
              } catch (e) {
                setLoadError(e instanceof Error ? e.message : "Không tải được sách");
              }
            })();
          }}
          hintUrl={detail?.webUrl}
        />
      ) : chapters === null ? (
        <div className="rounded-[24px] border border-[var(--terminal-border)] bg-[var(--terminal-panel)] p-10 max-w-[760px] mx-auto space-y-4">
          <div className="h-5 w-1/3 rounded-full shimmer mx-auto" />
          <div className="h-4 w-full rounded-full shimmer" />
          <div className="h-4 w-5/6 rounded-full shimmer" />
          <div className="h-4 w-2/3 rounded-full shimmer" />
          <div className="flex items-center justify-center gap-3 pt-3">
            <div className="w-4 h-4 border-2 border-[var(--terminal-border)] border-t-[#c6f432] rounded-full animate-spin" />
            <p className="text-[11.5px] text-[var(--terminal-ink-muted)] font-extrabold">Đang tải nội dung sách…</p>
          </div>
        </div>
      ) : (
        <article
          ref={articleRef}
          className="rounded-[24px] border border-[var(--terminal-border)] bg-[var(--terminal-panel)] shadow-[0_18px_44px_rgba(0,0,0,0.08)] px-12 py-12 max-w-[780px] mx-auto max-lg:px-6 max-lg:py-8"
        >
          <header className="text-center mb-10">
            <p className="text-[10.5px] font-extrabold tracking-[0.18em] uppercase text-[var(--terminal-ink-faint)]">
              {detail?.title ?? ""}
            </p>
            <h1 className="pixel-title text-[1.75rem] leading-tight mt-3">{current?.title ?? `Chương ${chapter}`}</h1>
            <div className="flex items-center justify-center gap-2.5 mt-5">
              <span className="h-[2px] w-10 rounded-full bg-[var(--terminal-border-strong)]" />
              <span className="w-1.5 h-1.5 rounded-[3px] bg-[#c6f432] shadow-[0_0_10px_rgba(198,244,50,0.8)]" />
              <span className="h-[2px] w-10 rounded-full bg-[var(--terminal-border-strong)]" />
            </div>
          </header>
          {showBody.map((p, i) => (
            <Paragraph key={i} text={p} idx={i} />
          ))}
          {vi && transHere?.status === "running" && showBody.length === 0 && (
            <div className="flex items-center justify-center gap-3 py-6">
              <div className="w-4 h-4 border-2 border-[var(--terminal-border)] border-t-[#c6f432] rounded-full animate-spin" />
              <p className="text-[12px] text-[var(--terminal-ink-muted)] font-bold">Đang dịch chương…</p>
            </div>
          )}
          <footer className="flex items-center justify-between gap-3 pt-10 mt-10 border-t border-[var(--terminal-border-soft)]">
            <button
              onClick={() => go(chapter - 1)}
              disabled={!current || current.number <= 1}
              className="inline-flex items-center gap-2 rounded-full border border-[var(--terminal-border-strong)] px-5 py-3 text-[12px] font-extrabold text-[var(--terminal-ink)] hover:border-[#c6f432] transition disabled:opacity-40 disabled:cursor-not-allowed"
            >
              <ChevronLeft size={14} /> Chương trước
            </button>
            <button
              onClick={() => go((current?.number ?? chapter) + 1)}
              disabled={!current || (chapters ? current.number >= chapters[chapters.length - 1].number : false)}
              className="group inline-flex items-center gap-2 rounded-full bg-[#c6f432] text-[#111211] pl-5 pr-2 py-3 text-[12px] font-extrabold hover:brightness-110 transition disabled:opacity-40 disabled:cursor-not-allowed"
            >
              Chương sau
              <span className="w-6 h-6 rounded-full bg-[#111211] grid place-items-center text-[#c6f432] transition group-hover:scale-110">
                <ChevronRight size={12} />
              </span>
            </button>
          </footer>
        </article>
      )}
    </section>
  );
}

// ---------- page ----------

function NovelContent() {
  const router = useRouter();
  const params = useSearchParams();
  const view = params.get("view");
  const query = params.get("q") ?? "";
  const id = params.get("id");
  const chapter = Math.max(1, Number(params.get("chapter") ?? "1") || 1);

  const [detailCache, setDetailCache] = useState<Record<string, NovelDetail>>({});

  const pushParams = (next: Record<string, string | number | undefined>) => {
    const sp = new URLSearchParams(params.toString());
    for (const [k, v] of Object.entries(next)) {
      if (v === undefined || v === "") sp.delete(k);
      else sp.set(k, String(v));
    }
    router.push(`/novel?${sp.toString()}`, { scroll: false });
  };

  if (view === "reader" && id) {
    return (
      <ReaderView
        novelId={id}
        initialChapter={chapter}
        onClose={() => pushParams({ view: "detail", id, chapter: undefined })}
        onState={({ chapter: c }) => pushParams({ view: "reader", id, chapter: c })}
      />
    );
  }

  if (view === "detail" && id) {
    return (
      <DetailView
        id={id}
        onBack={() => pushParams({ view: undefined, id: undefined, chapter: undefined })}
        onRead={(c) => pushParams({ view: "reader", id, chapter: c })}
        detailCache={detailCache}
        setDetailCache={setDetailCache}
      />
    );
  }

  return (
    <BrowseView
      query={query}
      onQueryChange={(q) => pushParams({ view: undefined, id: undefined, chapter: undefined, q })}
      onOpenDetail={(nid) => pushParams({ view: "detail", id: nid, chapter: undefined })}
    />
  );
}

export default function NovelPage() {
  return (
    <Suspense fallback={null}>
      <div className="min-h-screen w-full flex bg-[var(--terminal-bg-2)] text-[var(--terminal-ink)] font-sans">
        <Sidebar />
        <main className="ml-[100px] max-lg:ml-0 flex-1 flex flex-col min-h-screen relative w-[calc(100%-100px)] max-lg:w-full max-lg:pb-[90px]">
          <Header />
          <div className="pt-[100px] px-10 max-lg:px-5 pb-[60px] max-w-[1600px] mx-auto w-full">
            <NovelContent />
          </div>
          <MobileNav />
        </main>
      </div>
    </Suspense>
  );
}
