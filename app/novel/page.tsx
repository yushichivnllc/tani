"use client";

import { Suspense, useCallback, useEffect, useRef, useState } from "react";
import { useSearchParams, useRouter } from "next/navigation";
import { Sidebar } from "@/components/Sidebar";
import { Header } from "@/components/Header";
import { MobileNav } from "@/components/MobileNav";
import {
  fetchNovelList,
  fetchNovelDetail,
  readerFrameUrl,
  readerDirectUrl,
  searchFrameUrl,
  novelWebUrl,
  type NovelListItem,
  type NovelDetail,
  type NovelChapter,
} from "@/lib/novel";
import { ArrowLeft, BookOpen, ChevronLeft, ChevronRight, ExternalLink, Globe, Play, RotateCw, Star } from "lucide-react";

const SORTS = [
  { key: "recent", label: "Mới cập nhật" },
  { key: "views", label: "Phổ biến" },
  { key: "rating", label: "Đánh giá cao" },
] as const;
type SortKey = (typeof SORTS)[number]["key"];

const STATUS_FILTERS = [
  { key: "all", label: "Tất cả" },
  { key: "releasing", label: "Đang ra" },
  { key: "completed", label: "Hoàn thành" },
] as const;
type StatusKey = (typeof STATUS_FILTERS)[number]["key"];

const PAGE_SIZE = 24;

// ---------- helpers ----------

function fmtViews(n: number): string {
  return n.toLocaleString("vi-VN");
}

function fmtChapter(n: number): string {
  return Number.isInteger(n) ? String(n) : String(n);
}

function ratingText(r: number): string {
  return r > 0 ? `${r.toFixed(1)}/10` : "Chưa đánh giá";
}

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

function ErrorPanel({ message, onRetry, children }: { message: string; onRetry: () => void; children?: React.ReactNode }) {
  return (
    <div className="space-y-4">
      <div className="rounded-[20px] border border-[var(--terminal-border-soft)] bg-[var(--terminal-bg-3)]/50 p-8 text-center max-w-[560px] mx-auto">
        <div className="mx-auto mb-4 grid place-items-center w-12 h-12 rounded-full bg-[#ff4d4f]/10 text-[#ff4d4f]">
          <RotateCw size={22} />
        </div>
        <p className="text-[15px] text-[var(--terminal-fg-2)]">{message}</p>
        <p className="text-[12px] text-[var(--terminal-fg-3)] mt-2 leading-relaxed">
          Nguồn chikari.moe chặn truy cập trực tiếp từ trình duyệt (CORS/Cloudflare). Bạn vẫn có thể đọc qua khung nhúng bên dưới.
        </p>
        <button
          onClick={onRetry}
          className="mt-5 inline-flex items-center gap-2 rounded-full bg-[#c6f432] text-[#111211] px-6 py-3 text-[13px] font-bold hover:brightness-110 transition"
        >
          <RotateCw size={15} /> Thử lại
        </button>
      </div>
      {children}
    </div>
  );
}

/** Embedded chikari view (translate.goog vi/en) — needs no CORS. */
function EmbeddedFrame({ url, vi, onToggleVi, height = "h-[70vh]", caption }: {
  url: string;
  vi: boolean;
  onToggleVi: (v: boolean) => void;
  height?: string;
  caption?: string;
}) {
  return (
    <div className="space-y-3">
      <div className="flex flex-wrap items-center gap-3">
        <div className="inline-flex rounded-full border border-[var(--terminal-border-strong)] bg-[var(--terminal-bg-3)]/60 p-1">
          <button
            onClick={() => onToggleVi(false)}
            className={`px-4 py-2 rounded-full text-[12px] font-semibold transition ${!vi ? "bg-[#c6f432] text-[#111211]" : "text-[var(--terminal-fg-2)]"}`}
          >
            Nguyên bản
          </button>
          <button
            onClick={() => onToggleVi(true)}
            className={`px-4 py-2 rounded-full text-[12px] font-semibold transition ${vi ? "bg-[#c6f432] text-[#111211]" : "text-[var(--terminal-fg-2)]"}`}
          >
            Tiếng Việt
          </button>
        </div>
        {caption ? <p className="text-[11px] text-[var(--terminal-fg-3)]">{caption}</p> : null}
      </div>
      <div className="rounded-[18px] overflow-hidden border border-[var(--terminal-border-soft)] bg-[var(--terminal-bg-3)]/40">
        <iframe
          key={url}
          src={url}
          title="chikari.moe"
          className={`w-full ${height} min-h-[380px] bg-[var(--terminal-bg-2)]`}
        />
      </div>
    </div>
  );
}

// ---------- Browse ----------

function BrowseView({
  query,
  onQueryChange,
  onOpenDetail,
  cache,
  setCache,
}: {
  query: string;
  onQueryChange: (q: string) => void;
  onOpenDetail: (id: string) => void;
  cache: Record<string, NovelListItem[]>;
  setCache: (fn: (c: Record<string, NovelListItem[]>) => Record<string, NovelListItem[]>) => void;
}) {
  const [state, setState] = useState<{ key: string; status: "loading" | "ok" | "error"; data?: { items: NovelListItem[] }; error?: string }>({
    key: query,
    status: "loading",
  });
  const [sortKey, setSortKey] = useState<SortKey>("recent");
  const [statusKey, setStatusKey] = useState<StatusKey>("all");
  const [visible, setVisible] = useState(PAGE_SIZE);
  const [embedded, setEmbedded] = useState(false);
  const [vi, setVi] = useState(true);
  const cacheRef = useRef(cache);

  useEffect(() => {
    cacheRef.current = cache;
  }, [cache]);

  const load = useCallback(
    (q: string) => {
      if (cacheRef.current[q]) {
        setState({ key: q, status: "ok", data: { items: cacheRef.current[q] } });
        return;
      }
      setState({ key: q, status: "loading" });
      fetchNovelList(q)
        .then((res) => {
          const items = res.items;
          setCache((c) => ({ ...c, [q]: items }));
          setState((prev) => (prev.key === q ? { key: q, status: "ok", data: { items } } : prev));
        })
        .catch((err) => {
          setState((prev) =>
            prev.key === q ? { key: q, status: "error", error: err instanceof Error ? err.message : "Có lỗi khi tải dữ liệu" } : prev,
          );
        });
    },
    [setCache],
  );

  useEffect(() => {
    load(query);
  }, [query, load]);

  // Client-side sort + status filter (chikari exposes one search list only).
  const shown = (state.data?.items ?? [])
    .filter((it) => (statusKey === "all" ? true : it.status === statusKey))
    .sort((a, b) => {
      if (sortKey === "views") return b.views - a.views;
      if (sortKey === "rating") return b.rating - a.rating;
      return (b.updatedAt ?? "").localeCompare(a.updatedAt ?? "");
    });
  const visibleItems = shown.slice(0, visible);

  return (
    <section className="space-y-8">
      <header className="space-y-4">
        <div>
          <h1 className="text-[32px] font-bold leading-tight max-lg:text-[26px]">Tiểu thuyết</h1>
          <p className="text-[13px] text-[var(--terminal-fg-2)] mt-1">
            Kho tiểu thuyết Anh–Việt từ chikari.moe — đọc bản gốc hoặc bản dịch tiếng Việt.
          </p>
        </div>
        <form
          onSubmit={(e) => {
            e.preventDefault();
            const el = (e.currentTarget.elements.namedItem("q") as HTMLInputElement | null)?.value ?? "";
            onQueryChange(el.trim() || "a");
            setVisible(PAGE_SIZE);
          }}
          className="flex gap-2 max-w-[560px]"
        >
          <input
            name="q"
            defaultValue={query === "a" ? "" : query}
            placeholder="Tìm tiểu thuyết (Shadow Slave, Lord of the Mysteries...)"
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

      <div className="flex flex-wrap items-center gap-x-6 gap-y-3">
        <div className="flex items-center gap-2 overflow-x-auto">
          {SORTS.map((s) => (
            <button
              key={s.key}
              onClick={() => {
                setSortKey(s.key);
                setVisible(PAGE_SIZE);
              }}
              className={`shrink-0 rounded-full px-4 py-2 text-[12px] font-semibold transition ${
                sortKey === s.key
                  ? "bg-[#c6f432] text-[#111211]"
                  : "bg-[var(--terminal-bg-3)]/60 text-[var(--terminal-fg-2)] hover:bg-[var(--terminal-bg-3)]"
              }`}
            >
              {s.label}
            </button>
          ))}
        </div>
        <div className="flex items-center gap-2">
          {STATUS_FILTERS.map((s) => (
            <button
              key={s.key}
              onClick={() => {
                setStatusKey(s.key);
                setVisible(PAGE_SIZE);
              }}
              className={`shrink-0 rounded-full px-4 py-2 text-[12px] font-semibold transition ${
                statusKey === s.key
                  ? "bg-[#c6f432] text-[#111211]"
                  : "bg-[var(--terminal-bg-3)]/60 text-[var(--terminal-fg-2)] hover:bg-[var(--terminal-bg-3)]"
              }`}
            >
              {s.label}
            </button>
          ))}
        </div>
      </div>

      {state.status === "loading" && <SkeletonGrid />}

      {state.status === "error" && (
        <ErrorPanel message={state.error ?? "Không tải được danh sách"} onRetry={() => load(state.key)}>
          <div className="pt-2">
            <EmbeddedFrame url={searchFrameUrl(vi)} vi={vi} onToggleVi={setVi} height="h-[64vh]" caption="Danh sách tiểu thuyết trên chikari.moe (dịch máy)" />
          </div>
        </ErrorPanel>
      )}

      {state.status === "ok" && (
        <>
          {visibleItems.length === 0 ? (
            <div className="rounded-[20px] border border-dashed border-[var(--terminal-border-soft)] p-10 text-center">
              <p className="text-[14px] text-[var(--terminal-fg-2)]">Chưa tìm thấy tiểu thuyết phù hợp.</p>
            </div>
          ) : (
            <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 xl:grid-cols-5 gap-x-6 gap-y-8">
              {visibleItems.map((item) => (
                <button key={item.id} onClick={() => onOpenDetail(item.id)} className="group text-left space-y-3">
                  <div className="relative aspect-[3/4] rounded-[18px] overflow-hidden bg-[var(--terminal-bg-3)]">
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img
                      src={item.cover}
                      alt={item.title}
                      className="w-full h-full object-cover transition duration-500 group-hover:scale-[1.04]"
                      referrerPolicy="no-referrer"
                    />
                    <div className="absolute inset-x-0 bottom-0 p-2.5 bg-gradient-to-t from-[#111211]/85 to-transparent opacity-0 group-hover:opacity-100 transition">
                      <p className="text-[11px] text-white/90 line-clamp-1">{item.title}</p>
                    </div>
                    {item.rating > 0 && (
                      <div className="absolute top-2 left-2 rounded-full bg-[#111211]/80 px-2.5 py-1 flex items-center gap-1">
                        <Star size={11} className="text-[#c6f432]" fill="currentColor" />
                        <span className="text-[10px] text-white font-semibold">{item.rating.toFixed(1)}</span>
                      </div>
                    )}
                  </div>
                  <div>
                    <p className="text-[13px] font-semibold leading-snug line-clamp-2">{item.title}</p>
                    <p className="text-[11px] text-[var(--terminal-fg-3)] mt-1">
                      Ch. {fmtChapter(item.chapterCount)} · {item.status === "completed" ? "Hoàn thành" : item.status === "releasing" ? "Đang ra" : "Không rõ"}
                    </p>
                    <p className="text-[11px] text-[var(--terminal-fg-3)]">{fmtViews(item.views)} lượt đọc</p>
                  </div>
                </button>
              ))}
            </div>
          )}
          {shown.length > visibleItems.length && (
            <div className="flex justify-center pt-2">
              <button
                onClick={() => setVisible((v) => v + PAGE_SIZE)}
                className="rounded-full border border-[var(--terminal-border-strong)] px-8 py-3 text-[13px] font-semibold hover:bg-[var(--terminal-bg-3)]/60 transition"
              >
                Xem thêm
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
  cache,
  setCache,
}: {
  id: string;
  onBack: () => void;
  onRead: (chapter: number) => void;
  cache: Record<string, NovelDetail>;
  setCache: (fn: (c: Record<string, NovelDetail>) => Record<string, NovelDetail>) => void;
}) {
  const [state, setState] = useState<{ status: "loading" | "ok" | "error"; data?: NovelDetail; error?: string }>({ status: "loading" });
  const cacheRef = useRef(cache);
  useEffect(() => {
    cacheRef.current = cache;
  }, [cache]);

  const load = useCallback(
    (nid: string) => {
      if (cacheRef.current[nid]) {
        setState({ status: "ok", data: cacheRef.current[nid] });
        return;
      }
      setState({ status: "loading" });
      fetchNovelDetail(nid)
        .then((d) => {
          setCache((c) => ({ ...c, [nid]: d }));
          setState({ status: "ok", data: d });
        })
        .catch((err) => {
          setState({ status: "error", error: err instanceof Error ? err.message : "Có lỗi khi tải dữ liệu" });
        });
    },
    [setCache],
  );

  useEffect(() => {
    load(id);
  }, [id, load]);

  return (
    <section className="space-y-8">
      <button
        onClick={onBack}
        className="inline-flex items-center gap-2 text-[13px] text-[var(--terminal-fg-2)] hover:text-[var(--terminal-fg)] transition"
      >
        <ArrowLeft size={15} /> Quay lại danh sách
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

      {state.status === "error" && <ErrorPanel message={state.error ?? "Không tải được chi tiết"} onRetry={() => load(id)} />}

      {state.status === "ok" && state.data && (
        <>
          <div className="flex gap-8 max-lg:flex-col">
            <div className="w-[240px] max-lg:w-full shrink-0">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                src={state.data.cover}
                alt={state.data.title}
                className="w-full aspect-[3/4] object-cover rounded-[20px] border border-[var(--terminal-border-soft)]"
                referrerPolicy="no-referrer"
              />
            </div>
            <div className="flex-1 space-y-4">
              <h1 className="text-[30px] font-bold leading-tight max-lg:text-[24px]">{state.data.title}</h1>
              <div className="flex flex-wrap items-center gap-x-5 gap-y-2 text-[12px] text-[var(--terminal-fg-2)]">
                {state.data.authors.length > 0 && <span>Tác giả: {state.data.authors.join(", ")}</span>}
                <span>Đánh giá: {ratingText(state.data.rating)}</span>
                <span>{fmtViews(state.data.views)} lượt đọc</span>
                <span>
                  Trạng thái:{" "}
                  {state.data.status === "completed" ? "Hoàn thành" : state.data.status === "releasing" ? "Đang ra" : "Không rõ"}
                </span>
              </div>
              {state.data.genres.length > 0 && (
                <div className="flex flex-wrap gap-2">
                  {state.data.genres.map((g) => (
                    <span key={g} className="rounded-full bg-[var(--terminal-bg-3)]/60 border border-[var(--terminal-border-soft)] px-3 py-1 text-[11px] text-[var(--terminal-fg-2)]">
                      {g}
                    </span>
                  ))}
                </div>
              )}
              <p className="text-[13px] text-[var(--terminal-fg-2)] leading-[1.8] max-w-[720px] whitespace-pre-line">
                {state.data.description}
              </p>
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
                {state.data.latestNumber > 1 && (
                  <button
                    onClick={() => onRead(state.data!.latestNumber)}
                    className="inline-flex items-center gap-2 rounded-full border border-[var(--terminal-border-strong)] px-6 py-3.5 text-[13px] font-semibold hover:bg-[var(--terminal-bg-3)]/60 transition"
                  >
                    Chương mới nhất
                  </button>
                )}
                <a
                  href={novelWebUrl(state.data.id)}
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
            <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-3">
              {state.data.chapters.map((c: NovelChapter) => (
                <button
                  key={c.number}
                  onClick={() => onRead(c.number)}
                  className="rounded-[14px] border border-[var(--terminal-border-soft)] bg-[var(--terminal-bg-3)]/40 px-4 py-3 text-left hover:border-[#c6f432]/50 hover:bg-[var(--terminal-bg-3)] transition"
                >
                  <p className="text-[12px] font-semibold">Chương {fmtChapter(c.number)}</p>
                  {c.title ? <p className="text-[11px] text-[var(--terminal-fg-3)] mt-1 line-clamp-1">{c.title}</p> : null}
                </button>
              ))}
            </div>
            {state.data.chapterCount > state.data.chapters.length && (
              <p className="text-[11px] text-[var(--terminal-fg-3)]">
                Hiển thị {state.data.chapters.length}/{fmtChapter(state.data.chapterCount)} chương đầu–cuối — trong trình đọc, bạn có thể chuyển tiếp/liên tục bất kỳ chương nào.
              </p>
            )}
          </div>
        </>
      )}
    </section>
  );
}

// ---------- Reader (embedded chikari — works without CORS) ----------

function ReaderView({
  novelId,
  initialChapter,
  embedded,
  onClose,
  onState,
}: {
  novelId: string;
  initialChapter: number;
  embedded: boolean;
  onClose?: () => void;
  onState?: (v: { chapter: number; embedded: boolean }) => void;
}) {
  const [chapter, setChapter] = useState(initialChapter);
  const [vi, setVi] = useState(true);
  const [source, setSource] = useState<"translated" | "direct">("translated");

  useEffect(() => {
    setChapter(initialChapter);
  }, [initialChapter]);

  const go = (n: number) => {
    const next = Math.max(1, n);
    setChapter(next);
    onState?.({ chapter: next, embedded });
    window.scrollTo({ top: 0, behavior: "smooth" });
  };

  const url = source === "translated" ? readerFrameUrl(novelId, chapter, vi) : readerDirectUrl(novelId, chapter);

  return (
    <section className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-4">
        {embedded && onClose ? (
          <button
            onClick={onClose}
            className="inline-flex items-center gap-2 rounded-full border border-[var(--terminal-border-strong)] px-5 py-2.5 text-[12px] font-semibold hover:bg-[var(--terminal-bg-3)]/60 transition"
          >
            <ArrowLeft size={14} /> Quay lại chi tiết
          </button>
        ) : (
          <div className="inline-flex items-center gap-2 text-[12px] text-[var(--terminal-fg-2)]">
            <Globe size={14} /> <span className="truncate max-w-[280px]">{novelId}</span>
          </div>
        )}
        <div className="flex items-center gap-3">
          <button
            onClick={() => {
              setSource("translated");
              setVi(false);
            }}
            className={`rounded-full px-4 py-2 text-[12px] font-semibold transition ${
              source === "translated" && !vi
                ? "bg-[#c6f432] text-[#111211]"
                : "bg-[var(--terminal-bg-3)]/60 text-[var(--terminal-fg-2)] hover:bg-[var(--terminal-bg-3)]"
            }`}
          >
            Nguyên bản
          </button>
          <button
            onClick={() => {
              setSource("translated");
              setVi(true);
            }}
            className={`rounded-full px-4 py-2 text-[12px] font-semibold transition ${
              source === "translated" && vi
                ? "bg-[#c6f432] text-[#111211]"
                : "bg-[var(--terminal-bg-3)]/60 text-[var(--terminal-fg-2)] hover:bg-[var(--terminal-bg-3)]"
            }`}
          >
            Tiếng Việt
          </button>
          <a
            href={readerDirectUrl(novelId, chapter)}
            target="_blank"
            rel="noreferrer"
            className="inline-flex items-center gap-2 rounded-full border border-[var(--terminal-border-strong)] px-5 py-2.5 text-[12px] font-semibold hover:bg-[var(--terminal-bg-3)]/60 transition"
          >
            <ExternalLink size={13} /> Mở tab mới
          </a>
        </div>
      </div>

      <div className="flex items-center justify-between gap-4">
        <button
          onClick={() => go(chapter - 1)}
          disabled={chapter <= 1}
          className="inline-flex items-center gap-2 rounded-full border border-[var(--terminal-border-strong)] px-5 py-2.5 text-[12px] font-semibold hover:bg-[var(--terminal-bg-3)]/60 transition disabled:opacity-40 disabled:cursor-not-allowed"
        >
          <ChevronLeft size={14} /> Chương trước
        </button>
        <p className="text-[13px] font-semibold">Chương {fmtChapter(chapter)}</p>
        <button
          onClick={() => go(chapter + 1)}
          className="group inline-flex items-center gap-2 rounded-full bg-[#c6f432] text-[#111211] pl-5 pr-2 py-2 text-[12px] font-bold hover:brightness-110 transition"
        >
          Chương sau
          <span className="w-6 h-6 rounded-full bg-[#111211] grid place-items-center text-[#c6f432]">
            <ChevronRight size={12} />
          </span>
        </button>
      </div>

      <div className="rounded-[18px] overflow-hidden border border-[var(--terminal-border-soft)] bg-[var(--terminal-bg-3)]/40">
        <iframe key={url} src={url} title={`Chương ${fmtChapter(chapter)}`} className="w-full h-[calc(100vh-320px)] min-h-[420px] bg-white" />
      </div>

      <div className="flex flex-wrap items-center justify-between gap-3">
        <p className="text-[11px] text-[var(--terminal-fg-3)]">
          Nội dung hiển thị qua khung nhúng chikari.moe{source === "translated" ? " (dịch máy Google)" : " (bản gốc)"}.
        </p>
        <button
          onClick={() => setSource((s) => (s === "translated" ? "direct" : "translated"))}
          className="inline-flex items-center gap-2 rounded-full border border-[var(--terminal-border-soft)] px-4 py-2 text-[11px] text-[var(--terminal-fg-2)] hover:bg-[var(--terminal-bg-3)]/60 transition"
        >
          <RotateCw size={12} /> {source === "translated" ? "Không thấy nội dung? Thử bản gốc" : "Quay lại bản dịch"}
        </button>
      </div>
    </section>
  );
}

// ---------- page ----------

function NovelContent() {
  const router = useRouter();
  const params = useSearchParams();
  const view = params.get("view");
  const query = params.get("q") ?? "a";
  const id = params.get("id");
  const chapter = Math.max(1, Number(params.get("chapter") ?? "1") || 1);

  const [detailCache, setDetailCache] = useState<Record<string, NovelDetail>>({});
  const [listCache, setListCache] = useState<Record<string, NovelListItem[]>>({});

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
        embedded={false}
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
        cache={detailCache}
        setCache={setDetailCache}
      />
    );
  }

  return (
    <BrowseView
      query={query}
      onQueryChange={(q) => pushParams({ view: undefined, id: undefined, chapter: undefined, q })}
      onOpenDetail={(nid) => pushParams({ view: "detail", id: nid, chapter: undefined })}
      cache={listCache}
      setCache={setListCache}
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
