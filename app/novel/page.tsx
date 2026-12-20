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
import { ArrowLeft, BookOpen, ChevronLeft, ChevronRight, ExternalLink, Play, RotateCw } from "lucide-react";

const SORTS = [
  { key: "popular", label: "Phổ biến" },
  { key: "title", label: "A–Z" },
  { key: "author", label: "Tác giả" },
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

function SkeletonGrid() {
  return (
    <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 xl:grid-cols-5 gap-x-6 gap-y-8">
      {Array.from({ length: 10 }).map((_, i) => (
        <div key={i} className="space-y-3">
          <div className="aspect-[3/4] rounded-[18px] bg-[var(--terminal-bg-3)] animate-pulse" />
          <div className="h-4 w-4/5 rounded bg-[var(--terminal-bg-3)] animate-pulse" />
          <div className="h-3 w-2/5 rounded bg-[var(--terminal-bg-3)] animate-pulse" />
        </div>
      ))}
    </div>
  );
}

function ErrorPanel({ message, onRetry, hintUrl }: { message: string; onRetry: () => void; hintUrl?: string }) {
  return (
    <div className="rounded-[20px] border border-[var(--terminal-border-soft)] bg-[var(--terminal-bg-3)]/50 p-8 text-center max-w-[560px] mx-auto">
      <div className="mx-auto mb-4 grid place-items-center w-12 h-12 rounded-full bg-[#ff4d4f]/10 text-[#ff4d4f]">
        <RotateCw size={22} />
      </div>
      <p className="text-[15px] text-[var(--terminal-fg-2)]">{message}</p>
      <div className="mt-5 flex flex-wrap items-center justify-center gap-3">
        <button
          onClick={onRetry}
          className="inline-flex items-center gap-2 rounded-full bg-[#c6f432] text-[#111211] px-6 py-3 text-[13px] font-bold hover:brightness-110 transition"
        >
          <RotateCw size={15} /> Thử lại
        </button>
        {hintUrl ? (
          <a
            href={hintUrl}
            target="_blank"
            rel="noreferrer"
            className="inline-flex items-center gap-2 rounded-full border border-[var(--terminal-border-strong)] px-6 py-3 text-[13px] font-semibold hover:bg-[var(--terminal-bg-3)]/60 transition"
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
      <p key={idx} className="text-[12px] text-[var(--terminal-fg-3)] italic text-center my-6 whitespace-pre-line">
        {text.trim()}
      </p>
    );
  }
  const parts = text.split(/(_[^_]+_)/g);
  return (
    <p key={idx} className="text-[15px] leading-[1.9] text-[var(--terminal-fg)] my-4 whitespace-pre-line">
      {parts.map((s, i) =>
        s.length > 2 && s.startsWith("_") && s.endsWith("_") ? (
          <em key={i}>{s.slice(1, -1)}</em>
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
      <header className="space-y-4">
        <div>
          <h1 className="text-[32px] font-bold leading-tight max-lg:text-[26px]">Thư viện sách</h1>
          <p className="text-[13px] text-[var(--terminal-fg-2)] mt-1">
            Hơn 78.000 tác phẩm thuộc phạm vi công cộng từ Project Gutenberg (Gutendex) — đọc bản gốc hoặc bản dịch tiếng Việt.
          </p>
        </div>
        <form
          onSubmit={(e) => {
            e.preventDefault();
            const el = (e.currentTarget.elements.namedItem("q") as HTMLInputElement | null)?.value ?? "";
            onQueryChange(el.trim());
          }}
          className="flex gap-2 max-w-[560px]"
        >
          <input
            name="q"
            defaultValue={query}
            placeholder="Tìm theo tên sách, tác giả, chủ đề (Sherlock, Austen...)"
            className="flex-1 h-11 rounded-full bg-[var(--terminal-bg-3)]/60 border border-[var(--terminal-border-soft)] px-5 text-[13px] outline-none focus:border-[#c6f432] transition"
          />
          <button
            type="submit"
            className="inline-flex items-center gap-2 rounded-full bg-[#c6f432] text-[#111211] px-6 h-11 text-[13px] font-bold hover:brightness-110 transition"
          >
            <BookOpen size={15} /> Tìm
          </button>
        </form>
      </header>

      <div className="flex flex-wrap items-center gap-2">
        {SORTS.map((s) => (
          <button
            key={s.key}
            onClick={() => setSortKey(s.key)}
            className={`shrink-0 rounded-full px-4 py-2 text-[12px] font-semibold transition ${
              sortKey === s.key
                ? "bg-[#c6f432] text-[#111211]"
                : "bg-[var(--terminal-bg-3)]/60 text-[var(--terminal-fg-2)] hover:bg-[var(--terminal-bg-3)]"
            }`}
          >
            {s.label}
          </button>
        ))}
        {state.data ? (
          <span className="text-[11px] text-[var(--terminal-fg-3)] ml-2">
            {fmtNum(state.data.total)} kết quả{query ? ` cho “${query}”` : ""}
          </span>
        ) : null}
      </div>

      {state.status === "loading" && <SkeletonGrid />}

      {state.status === "error" && <ErrorPanel message={state.error ?? "Không tải được danh sách"} onRetry={() => load(state.key, 1, false)} />}

      {state.status === "ok" && (
        <>
          {shown.length === 0 ? (
            <div className="rounded-[20px] border border-dashed border-[var(--terminal-border-soft)] p-10 text-center">
              <p className="text-[14px] text-[var(--terminal-fg-2)]">Chưa tìm thấy sách phù hợp.</p>
            </div>
          ) : (
            <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 xl:grid-cols-5 gap-x-6 gap-y-8">
              {shown.map((item) => (
                <button key={item.id} onClick={() => onOpenDetail(item.id)} className="group text-left space-y-3">
                  <div className="relative aspect-[3/4] rounded-[18px] overflow-hidden bg-[var(--terminal-bg-3)]">
                    {item.cover ? (
                      // eslint-disable-next-line @next/next/no-img-element
                      <img
                        src={item.cover}
                        alt={item.title}
                        className="w-full h-full object-cover transition duration-500 group-hover:scale-[1.04]"
                        referrerPolicy="no-referrer"
                        onError={(e) => {
                          e.currentTarget.style.display = "none";
                        }}
                      />
                    ) : (
                      <div className="w-full h-full grid place-items-center text-[var(--terminal-fg-3)]">
                        <BookOpen size={28} />
                      </div>
                    )}
                    <div className="absolute inset-x-0 bottom-0 p-2.5 bg-gradient-to-t from-[#111211]/85 to-transparent opacity-0 group-hover:opacity-100 transition">
                      <p className="text-[11px] text-white/90 line-clamp-1">{item.title}</p>
                    </div>
                  </div>
                  <div>
                    <p className="text-[13px] font-semibold leading-snug line-clamp-2">{item.title}</p>
                    <p className="text-[11px] text-[var(--terminal-fg-3)] mt-1 line-clamp-1">{item.authors[0] ?? "Không rõ tác giả"}</p>
                    <p className="text-[11px] text-[var(--terminal-fg-3)]">
                      {[
                        item.downloads > 0 ? `${fmtNum(item.downloads)} lượt tải` : "",
                        item.languages.length > 0 ? item.languages.map(langLabel).join(", ") : "",
                      ]
                        .filter(Boolean)
                        .join(" · ")}
                    </p>
                  </div>
                </button>
              ))}
            </div>
          )}
          {state.data?.hasMore && (
            <div className="flex justify-center pt-2">
              <button
                onClick={() => load(state.key, state.data!.page + 1, true)}
                disabled={loadingMore}
                className="rounded-full border border-[var(--terminal-border-strong)] px-8 py-3 text-[13px] font-semibold hover:bg-[var(--terminal-bg-3)]/60 transition disabled:opacity-50"
              >
                {loadingMore ? "Đang tải..." : "Xem thêm"}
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
        className="inline-flex items-center gap-2 text-[13px] text-[var(--terminal-fg-2)] hover:text-[var(--terminal-fg)] transition"
      >
        <ArrowLeft size={15} /> Quay lại thư viện
      </button>

      {state.status === "loading" && (
        <div className="space-y-6">
          <div className="flex gap-8 max-lg:flex-col">
            <div className="w-[240px] max-lg:w-full aspect-[3/4] rounded-[20px] bg-[var(--terminal-bg-3)] animate-pulse" />
            <div className="flex-1 space-y-4">
              <div className="h-8 w-2/3 rounded bg-[var(--terminal-bg-3)] animate-pulse" />
              <div className="h-4 w-1/3 rounded bg-[var(--terminal-bg-3)] animate-pulse" />
              <div className="h-20 w-full rounded bg-[var(--terminal-bg-3)] animate-pulse" />
            </div>
          </div>
          <SkeletonGrid />
        </div>
      )}

      {state.status === "error" && (
        <ErrorPanel
          message={state.error ?? "Không tải được chi tiết"}
          onRetry={() => load(id)}
          hintUrl={`https://www.gutenberg.org/ebooks/${id}`}
        />
      )}

      {state.status === "ok" && state.data && (
        <>
          <div className="flex gap-8 max-lg:flex-col">
            <div className="w-[240px] max-lg:w-full shrink-0">
              {state.data.cover ? (
                // eslint-disable-next-line @next/next/no-img-element
                <img
                  src={state.data.cover}
                  alt={state.data.title}
                  className="w-full aspect-[3/4] object-cover rounded-[20px] border border-[var(--terminal-border-soft)]"
                  referrerPolicy="no-referrer"
                  onError={(e) => {
                    e.currentTarget.style.display = "none";
                  }}
                />
              ) : (
                <div className="w-full aspect-[3/4] rounded-[20px] border border-[var(--terminal-border-soft)] grid place-items-center text-[var(--terminal-fg-3)]">
                  <BookOpen size={34} />
                </div>
              )}
            </div>
            <div className="flex-1 space-y-4">
              <h1 className="text-[30px] font-bold leading-tight max-lg:text-[24px]">{state.data.title}</h1>
              <div className="flex flex-wrap items-center gap-x-5 gap-y-2 text-[12px] text-[var(--terminal-fg-2)]">
                {state.data.authors.length > 0 && <span>Tác giả: {state.data.authors.join(", ")}</span>}
                <span>{fmtNum(state.data.downloads)} lượt tải</span>
                <span>Ngôn ngữ: {state.data.languages.map(langLabel).join(", ")}</span>
                <span>{state.data.isPublicDomain ? "Phạm vi công cộng" : "Bản quyền"}</span>
              </div>
              {(state.data.subjects.length > 0 || state.data.bookshelves.length > 0) && (
                <div className="flex flex-wrap gap-2">
                  {[...state.data.subjects.slice(0, 6), ...state.data.bookshelves.slice(0, 3)].map((g) => (
                    <span
                      key={g}
                      className="rounded-full bg-[var(--terminal-bg-3)]/60 border border-[var(--terminal-border-soft)] px-3 py-1 text-[11px] text-[var(--terminal-fg-2)]"
                    >
                      {g}
                    </span>
                  ))}
                </div>
              )}
              {state.data.description && (
                <p className="text-[13px] text-[var(--terminal-fg-2)] leading-[1.8] max-w-[720px] whitespace-pre-line">
                  {state.data.description}
                </p>
              )}
              <div className="flex flex-wrap gap-3 pt-1">
                <button
                  onClick={() => onRead(1)}
                  className="group inline-flex items-center gap-2 rounded-full bg-[#c6f432] text-[#111211] px-7 py-3.5 text-[13px] font-bold hover:brightness-110 transition"
                >
                  <span className="w-7 h-7 rounded-full bg-[#111211] grid place-items-center text-[#c6f432]">
                    <Play size={12} fill="currentColor" />
                  </span>
                  Đọc từ đầu
                </button>
                <a
                  href={state.data.webUrl}
                  target="_blank"
                  rel="noreferrer"
                  className="inline-flex items-center gap-2 rounded-full border border-[var(--terminal-border-strong)] px-6 py-3.5 text-[13px] font-semibold hover:bg-[var(--terminal-bg-3)]/60 transition"
                >
                  <ExternalLink size={14} /> Trang nguồn
                </a>
              </div>
            </div>
          </div>

          <div className="space-y-4">
            <h2 className="text-[18px] font-semibold">Danh sách chương</h2>
            {chapters === null ? (
              <p className="text-[12px] text-[var(--terminal-fg-3)]">Đang tải nội dung để tách chương…</p>
            ) : chapters.length === 0 ? (
              <button
                onClick={() => onRead(1)}
                className="rounded-[14px] border border-[var(--terminal-border-soft)] bg-[var(--terminal-bg-3)]/40 px-4 py-3 text-left hover:border-[#c6f432]/50 transition text-[12px] font-semibold"
              >
                Đọc toàn bộ sách →
              </button>
            ) : (
              <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-3">
                {chapters.map((c) => (
                  <button
                    key={c.number}
                    onClick={() => onRead(c.number)}
                    className="rounded-[14px] border border-[var(--terminal-border-soft)] bg-[var(--terminal-bg-3)]/40 px-4 py-3 text-left hover:border-[#c6f432]/50 hover:bg-[var(--terminal-bg-3)] transition"
                  >
                    <p className="text-[12px] font-semibold line-clamp-1">{c.title || `Chương ${c.number}`}</p>
                    <p className="text-[11px] text-[var(--terminal-fg-3)] mt-1">{c.paragraphs.length} đoạn</p>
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

  const go = (n: number) => {
    onState?.({ chapter: Math.max(1, n) });
    window.scrollTo({ top: 0, behavior: "smooth" });
  };

  const showBody = vi && transHere?.status === "done" && transHere.body != null ? transHere.body.split(/\n+/) : (current?.paragraphs ?? []);

  return (
    <section className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-4">
        {onClose ? (
          <button
            onClick={onClose}
            className="inline-flex items-center gap-2 rounded-full border border-[var(--terminal-border-strong)] px-5 py-2.5 text-[12px] font-semibold hover:bg-[var(--terminal-bg-3)]/60 transition"
          >
            <ArrowLeft size={14} /> Quay lại chi tiết
          </button>
        ) : (
          <div className="inline-flex items-center gap-2 text-[12px] text-[var(--terminal-fg-2)] min-w-0">
            <BookOpen size={14} /> <span className="truncate max-w-[320px]">{detail?.title ?? novelId}</span>
          </div>
        )}
        <div className="flex items-center gap-3">
          <div className="inline-flex rounded-full border border-[var(--terminal-border-strong)] bg-[var(--terminal-bg-3)]/60 p-1">
            <button
              onClick={() => setVi(false)}
              className={`px-4 py-2 rounded-full text-[12px] font-semibold transition ${
                !vi ? "bg-[#c6f432] text-[#111211]" : "text-[var(--terminal-fg-2)]"
              }`}
            >
              Nguyên bản
            </button>
            <button
              onClick={() => {
                setVi(true);
                void ensureTranslation();
              }}
              className={`px-4 py-2 rounded-full text-[12px] font-semibold transition ${
                vi ? "bg-[#c6f432] text-[#111211]" : "text-[var(--terminal-fg-2)]"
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
              className="inline-flex items-center gap-2 rounded-full border border-[var(--terminal-border-strong)] px-5 py-2.5 text-[12px] font-semibold hover:bg-[var(--terminal-bg-3)]/60 transition"
            >
              <ExternalLink size={13} /> Mở tab mới
            </a>
          )}
        </div>
      </div>

      {vi && transHere?.status === "running" && (
        <div className="flex items-center gap-3">
          <div className="h-1.5 flex-1 max-w-[240px] rounded-full bg-[var(--terminal-bg-3)] overflow-hidden">
            <div
              className="h-full rounded-full bg-[#c6f432] transition-all"
              style={{ width: `${Math.round(transHere.progress * 100)}%` }}
            />
          </div>
          <p className="text-[11px] text-[var(--terminal-fg-3)]">Đang dịch... {Math.round(transHere.progress * 100)}%</p>
        </div>
      )}
      {vi && transHere?.status === "error" && (
        <p className="text-[11px] text-[#ff4d4f]">
          {transHere.error ?? "Dịch thất bại"} —{" "}
          <button onClick={() => void ensureTranslation()} className="underline">
            thử lại
          </button>
        </p>
      )}

      <div className="flex items-center justify-between gap-4">
        <button
          onClick={() => go(chapter - 1)}
          disabled={!current || current.number <= 1}
          className="inline-flex items-center gap-2 rounded-full border border-[var(--terminal-border-strong)] px-5 py-2.5 text-[12px] font-semibold hover:bg-[var(--terminal-bg-3)]/60 transition disabled:opacity-40 disabled:cursor-not-allowed"
        >
          <ChevronLeft size={14} /> Chương trước
        </button>
        <div className="flex items-center gap-2 min-w-0">
          {chapters && chapters.length > 1 ? (
            <select
              value={current?.number ?? chapter}
              onChange={(e) => go(Number(e.target.value))}
              className="rounded-full bg-[var(--terminal-bg-3)]/60 border border-[var(--terminal-border-soft)] px-4 py-2 text-[12px] outline-none focus:border-[#c6f432] transition"
            >
              {chapters.map((c) => (
                <option key={c.number} value={c.number}>
                  {c.title || `Chương ${c.number}`}
                </option>
              ))}
            </select>
          ) : (
            <p className="text-[13px] font-semibold">{current?.title ?? `Chương ${chapter}`}</p>
          )}
        </div>
        <button
          onClick={() => go((current?.number ?? chapter) + 1)}
          disabled={!current || (chapters ? current.number >= chapters[chapters.length - 1].number : false)}
          className="group inline-flex items-center gap-2 rounded-full bg-[#c6f432] text-[#111211] pl-5 pr-2 py-2 text-[12px] font-bold hover:brightness-110 transition disabled:opacity-40 disabled:cursor-not-allowed"
        >
          Chương sau
          <span className="w-6 h-6 rounded-full bg-[#111211] grid place-items-center text-[#c6f432]">
            <ChevronRight size={12} />
          </span>
        </button>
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
        <div className="rounded-[18px] border border-[var(--terminal-border-soft)] bg-[var(--terminal-bg-3)]/40 p-10 space-y-3">
          <div className="h-4 w-1/3 rounded bg-[var(--terminal-bg-3)] animate-pulse" />
          <div className="h-4 w-full rounded bg-[var(--terminal-bg-3)] animate-pulse" />
          <div className="h-4 w-5/6 rounded bg-[var(--terminal-bg-3)] animate-pulse" />
          <div className="h-4 w-2/3 rounded bg-[var(--terminal-bg-3)] animate-pulse" />
          <p className="text-[11px] text-[var(--terminal-fg-3)] pt-2">Đang tải nội dung sách…</p>
        </div>
      ) : (
        <article className="rounded-[18px] border border-[var(--terminal-border-soft)] bg-[var(--terminal-bg-3)]/25 p-8 max-w-[760px] mx-auto max-lg:p-5">
          <h1 className="text-[24px] font-semibold text-center mb-8">{current?.title ?? `Chương ${chapter}`}</h1>
          {showBody.map((p, i) => (
            <Paragraph key={i} text={p} idx={i} />
          ))}
          {vi && transHere?.status === "running" && showBody.length === 0 && (
            <p className="text-[12px] text-[var(--terminal-fg-3)] text-center">Đang dịch chương…</p>
          )}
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
      <div className="min-h-screen w-full flex bg-[var(--terminal-bg-2)]">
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
