"use client";

import { Suspense, useCallback, useEffect, useMemo, useRef, useState } from "react";
import Link from "next/link";
import { useSearchParams, useRouter } from "next/navigation";
import { Sidebar } from "@/components/Sidebar";
import { SidePanel } from "@/components/SidePanel";
import {
  fetchNovelList,
  fetchNovelDetail,
  fetchChapterParagraphs,
  translateChapter,
  type NovelListItem,
  type NovelDetail,
  type NovelChapter,
  toggleBookFav,
  loadBookFavs,
} from "@/lib/novel";
import {
  AlignLeft,
  ArrowLeft,
  BookOpen,
  ChevronRight,
  Clock,
  ExternalLink,
  Globe,
  House,
  Languages,
  MoreVertical,
  Pause,
  Play,
  Quote,
  RotateCw,
  Search,
  SkipBack,
  SkipForward,
  Sparkles,
  Square,
  Star,
  User,
} from "lucide-react";

const SORTS = [
  { key: "updated", label: "Mới cập nhật", Icon: Clock },
  { key: "title", label: "A–Z", Icon: AlignLeft },
  { key: "author", label: "Tác giả", Icon: User },
] as const;
type SortKey = (typeof SORTS)[number]["key"];

function fmtNum(n: number): string {
  return n.toLocaleString("vi-VN");
}

// ---------- small views ----------

function SectionTitle({ children, sub }: { children: React.ReactNode; sub?: string }) {
  return (
    <div className="flex flex-wrap items-end justify-between gap-3">
      <div>
        <h2 className="pixel-title text-[1.55rem] leading-none flex items-center gap-3">
          <span className="w-2.5 h-2.5 rounded-[5px] bg-[var(--terminal-accent)] shadow-[0_0_14px_rgba(var(--terminal-accent-rgb),0.7)] inline-block" />
          {children}
        </h2>
        {sub ? <p className="text-[0.9rem] text-[var(--terminal-ink-muted)] font-semibold mt-2">{sub}</p> : null}
      </div>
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
        Kết nối tới nguồn sách gặp sự cố — thử lại hoặc đọc trực tiếp trên trang nguồn nhé.
      </p>
      <div className="mt-6 flex flex-wrap items-center justify-center gap-3">
        <button
          onClick={onRetry}
          className="inline-flex items-center gap-2 rounded-full bg-[var(--terminal-accent)] text-[var(--terminal-accent-contrast)] px-6 py-3 text-[13px] font-extrabold hover:brightness-110 hover:shadow-[0_10px_28px_rgba(var(--terminal-accent-rgb),0.45)] transition"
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
            <ExternalLink size={14} /> Mở trang nguồn
          </a>
        ) : null}
      </div>
    </div>
  );
}

// ===== engine giọng đọc (module-level — chạy qua refs, không gây re-render) =====
type TtsChunk = { i: number; text: string; start: number; end: number };

type TtsEngine = {
  gen: number;
  queue: TtsChunk[];
  k: number;
  nextStart: number;
  queued: number;
  lastTick: number;
  retry: number;
  userPaused: boolean;
  voice: SpeechSynthesisVoice | null;
  lang: string;
  setActive: (c: TtsChunk | null) => void;
  setIdle: () => void;
};

function ttsPickVoice(want: "vi" | "en") {
  try {
    const voices = window.speechSynthesis?.getVoices() ?? [];
    const re = want === "vi" ? /^vi/i : /^en/i;
    const pool = voices.filter((v) => re.test(v.lang));
    if (pool.length === 0) return voices.find((v) => v.default) ?? voices[0] ?? null;
    // ưu tiên giọng hay: Google/natural-neural (giọng mạng) > giọng máy cục bộ
    const score = (v: SpeechSynthesisVoice) => {
      const n = v.name.toLowerCase();
      let s = 0;
      if (/google/.test(n)) s += 40;
      if (/neural|natural|premium|enhanced|aria|jenny|guy|sonia|ryan|davis|libby|siri/.test(n)) s += 30;
      if (/microsoft/.test(n)) s += 12;
      if (!v.localService) s += 18;
      if (v.default) s += 4;
      if (want === "vi" && /^vi-vn/i.test(v.lang)) s += 10;
      if (want === "en" && /^en-(us|gb)/i.test(v.lang)) s += 6;
      return s;
    };
    return [...pool].sort((a, b) => score(b) - score(a))[0] ?? null;
  } catch {
    return null;
  }
}

// tách văn bản thành các câu nhỏ kèm vị trí ký tự (mỗi câu một lần đọc): tránh Chrome
// treo sau ~15s, và để bôi màu đúng câu đang đọc
function ttsChunkRanges(t: string): { text: string; start: number; end: number }[] {
  const cuts: number[] = [];
  for (let idx = 0; idx < t.length; idx += 1) {
    if (/[.!?…]/.test(t[idx]) && (idx === t.length - 1 || /\s/.test(t[idx + 1]))) {
      cuts.push(idx + 1);
    }
  }
  const sentences: { text: string; start: number; end: number }[] = [];
  let s = 0;
  for (const c of cuts) {
    const raw = t.slice(s, c);
    const seg = raw.trim();
    if (seg) {
      const pad = raw.length - raw.trimStart().length;
      sentences.push({ text: seg, start: s + pad, end: s + pad + seg.length });
    }
    s = c;
  }
  const rawTail = t.slice(s);
  const tail = rawTail.trim();
  if (tail) {
    const pad = rawTail.length - rawTail.trimStart().length;
    sentences.push({ text: tail, start: s + pad, end: s + pad + tail.length });
  }
  const out: { text: string; start: number; end: number }[] = [];
  for (const sen of sentences) {
    if (sen.text.length <= 200) {
      out.push(sen);
      continue;
    }
    let pos = 0;
    while (pos < sen.text.length) {
      let rel = Math.min(sen.text.length, pos + 200);
      if (rel < sen.text.length) {
        const sp = sen.text.lastIndexOf(" ", rel);
        if (sp > pos + 60) rel = sp;
      }
      const raw = sen.text.slice(pos, rel);
      const seg = raw.trim();
      if (seg) {
        const pad = raw.length - raw.trimStart().length;
        out.push({ text: seg, start: sen.start + pos + pad, end: sen.start + pos + pad + seg.length });
      }
      pos = rel;
      while (pos < sen.text.length && /\s/.test(sen.text[pos])) pos += 1;
    }
  }
  return out;
}

// hàng đợi chạy trước 3 câu — chuyển câu gần như không có khoảng hở (mượt hơn)
const TTS_LOOKAHEAD = 3;

function ttsFill(E: TtsEngine) {
  const synth = window.speechSynthesis;
  if (!synth) return;
  const gen = E.gen;
  while (E.queued < TTS_LOOKAHEAD && E.k < E.queue.length) {
    const k = E.k;
    const chunk = E.queue[k];
    E.k += 1;
    E.queued += 1;
    const u = new SpeechSynthesisUtterance(chunk.text);
    if (E.voice) u.voice = E.voice;
    u.lang = E.voice?.lang ?? E.lang;
    u.rate = 1;
    u.onstart = () => {
      if (gen !== E.gen) return;
      E.retry = 0;
      E.lastTick = Date.now();
      E.nextStart = k + 1;
      E.setActive(chunk); // bôi màu câu đúng lúc nó bắt đầu phát
    };
    const finish = () => {
      if (gen !== E.gen) return;
      E.queued -= 1;
      E.lastTick = Date.now();
      if (E.k >= E.queue.length && E.queued <= 0) {
        E.queue = [];
        E.k = 0;
        E.nextStart = 0;
        E.setIdle();
        return;
      }
      ttsFill(E);
    };
    u.onend = finish;
    u.onerror = (ev) => {
      if (gen !== E.gen) return;
      // 'interrupted'/'canceled' do thao tác pause/cancel của mình — không nhảy cóc
      if (ev.error === "interrupted" || ev.error === "canceled") return;
      finish();
    };
    synth.speak(u);
  }
}

// đặt lại hàng đợi về câu `from` (dùng khi phục hồi lỗi)
function ttsResetTo(E: TtsEngine, from: number) {
  const synth = window.speechSynthesis;
  E.gen += 1;
  E.queued = 0;
  E.k = Math.max(0, Math.min(from, E.queue.length));
  E.nextStart = E.k;
  E.lastTick = Date.now();
  try {
    synth?.cancel();
  } catch {}
  if (E.k >= E.queue.length) {
    E.queue = [];
    E.k = 0;
    E.setIdle();
    return;
  }
  const gen = E.gen;
  window.setTimeout(() => {
    if (gen === E.gen) ttsFill(E);
  }, 60);
}

function ttsRecover(E: TtsEngine) {
  if (E.retry >= 2) {
    E.retry = 0;
    ttsResetTo(E, E.nextStart + 1); // bỏ qua câu bị treo
    return;
  }
  E.retry += 1;
  ttsResetTo(E, E.nextStart); // đọc lại câu đang dở
}

function Paragraph({ text, idx, active }: { text: string; idx: number; active?: { start: number; end: number } | null }) {
  if (/^\[illustration/i.test(text.trim()) || /^\[.*\]$/.test(text.trim())) {
    return (
      <p id={`tts-p-${idx}`} className="text-[12px] text-[var(--terminal-ink-faint)] italic text-center my-7 whitespace-pre-line">
        {text.trim()}
      </p>
    );
  }
  const withItalics = (s: string, keyBase: string) =>
    s.split(/(_[^_]+_)/g).map((p, i) =>
      p.length > 2 && p.startsWith("_") && p.endsWith("_") ? (
        <em key={`${keyBase}${i}`} className="text-[var(--terminal-ink)]">
          {p.slice(1, -1)}
        </em>
      ) : (
        <span key={`${keyBase}${i}`}>{p}</span>
      ),
    );
  return (
    <p
      id={`tts-p-${idx}`}
      className={`text-[15.5px] leading-[1.95] text-[var(--terminal-ink)] my-5 whitespace-pre-line ${
        idx === 0
          ? "first-letter:text-[34px] first-letter:font-extrabold first-letter:leading-[0.9] first-letter:float-left first-letter:mr-2.5 first-letter:mt-1.5 first-letter:text-[var(--terminal-ink)]"
          : ""
      }`}
    >
      {active ? (
        <>
          {withItalics(text.slice(0, active.start), "b")}
          <span className="rounded-[8px] bg-[var(--terminal-accent)]/35 px-1.5 font-bold shadow-[0_2px_16px_rgba(var(--terminal-accent-rgb),0.25)]">
            {withItalics(text.slice(active.start, active.end), "m")}
          </span>
          {withItalics(text.slice(active.end), "a")}
        </>
      ) : (
        withItalics(text, "f")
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
  const [sortKey, setSortKey] = useState<SortKey>("updated");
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
      return (b.updatedAt ?? "").localeCompare(a.updatedAt ?? "");
    });
    return items;
  }, [state.data?.items, sortKey]);

  return (
    <section className="space-y-8">
      {/* Hero */}
      <header className="relative overflow-hidden rounded-[28px] border border-[var(--terminal-border)] bg-[var(--terminal-panel)] shadow-[0_18px_44px_rgba(0,0,0,0.09)]">
        <div className="absolute inset-0 bg-[radial-gradient(circle_at_88%_-10%,rgba(var(--terminal-accent-rgb),0.22),transparent_46%)]" />
        <div className="relative px-8 py-9 max-lg:px-6 max-lg:py-7 flex items-center justify-between gap-6 max-lg:flex-col max-lg:items-start">
          <div className="space-y-3">
            <p className="inline-flex items-center gap-2 rounded-full bg-[var(--terminal-accent)]/15 border border-[var(--terminal-accent)]/40 px-3.5 py-1.5 text-[11px] font-extrabold text-[var(--terminal-ink)]">
              <Sparkles size={12} className="text-[#7d9414]" /> Standard Ebooks · Biên tập phi lợi nhuận
            </p>
            <h1 className="pixel-title text-[2.35rem] leading-[1.05] max-lg:text-[1.85rem]">
              Thư viện sách
              <br />
              <span className="text-[var(--terminal-ink-muted)]">dịch tiếng Việt</span>
            </h1>
            <p className="text-[0.95rem] text-[var(--terminal-ink-muted)] font-semibold max-w-[540px] leading-relaxed">
              Hơn 1.500 tác phẩm văn học kinh điển thuộc phạm vi công cộng, được Standard Ebooks biên tập và trình bày tuyệt đẹp — đọc bản gốc hoặc bản dịch máy tiếng Việt.
            </p>
            <div className="flex flex-wrap items-center gap-2.5 pt-1">
              {[
                { Icon: BookOpen, t: "1.500+ tác phẩm" },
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
            <div className="w-[132px] h-[132px] rounded-[36px] bg-[var(--terminal-accent)] grid place-items-center shadow-[0_18px_50px_rgba(var(--terminal-accent-rgb),0.5)] floaty">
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
        className="flex items-center gap-2 rounded-full bg-[var(--terminal-panel)] border border-[var(--terminal-border)] shadow-[0_10px_28px_rgba(0,0,0,0.09)] pl-6 pr-2 py-2 max-w-[680px] transition focus-within:border-[var(--terminal-accent)] focus-within:shadow-[0_12px_32px_rgba(var(--terminal-accent-rgb),0.28)]"
      >
        <Search size={18} className="text-[#7d9414] shrink-0" />
        <input
          name="q"
          defaultValue={query}
          placeholder="Tìm theo tên sách, tác giả (Austen, Dracula, Sherlock...)"
          className="flex-1 h-11 bg-transparent text-[13.5px] font-semibold text-[var(--terminal-ink)] outline-none placeholder:text-[var(--terminal-ink-faint)]"
        />
        <button
          type="submit"
          className="inline-flex items-center gap-2 rounded-full bg-[var(--terminal-accent)] text-[var(--terminal-accent-contrast)] px-6 h-11 text-[13px] font-extrabold hover:brightness-110 hover:shadow-[0_10px_28px_rgba(var(--terminal-accent-rgb),0.45)] transition"
        >
          Tìm
          <span className="w-5 h-5 rounded-full bg-[#111211] grid place-items-center">
            <Search size={11} className="text-[var(--terminal-accent)]" />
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
                ? "bg-[var(--terminal-accent)] text-[var(--terminal-accent-contrast)] shadow-[0_8px_22px_rgba(var(--terminal-accent-rgb),0.4)]"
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
                Thử từ khóa khác bằng tiếng Anh nhé — kho sách Standard Ebooks là nguyên bản tiếng Anh.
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
                  <div className="relative aspect-[3/4] rounded-[18px] overflow-hidden bg-[var(--terminal-panel-2)] ring-1 ring-[var(--terminal-border)] shadow-[0_10px_26px_rgba(0,0,0,0.12)] transition duration-300 group-hover:-translate-y-1.5 group-hover:shadow-[0_22px_46px_rgba(0,0,0,0.2)] group-hover:ring-2 group-hover:ring-[var(--terminal-accent)]">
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
                    {item.stars > 0 && (
                      <div className="absolute top-2.5 right-2.5 rounded-full bg-[#111211]/70 backdrop-blur px-2.5 py-1 flex items-center gap-1">
                        <Star size={9} className="text-[var(--terminal-accent)]" fill="currentColor" />
                        <span className="text-[10px] text-white font-extrabold">{fmtNum(item.stars)}</span>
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
                    <p className="text-[10.5px] text-[var(--terminal-ink-faint)] font-semibold">Standard Ebooks</p>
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
                className="inline-flex items-center gap-2.5 rounded-full border border-[var(--terminal-border-strong)] bg-[var(--terminal-panel)] px-9 py-3.5 text-[13px] font-extrabold text-[var(--terminal-ink)] hover:border-[var(--terminal-accent)] hover:-translate-y-0.5 hover:shadow-[0_12px_30px_rgba(var(--terminal-accent-rgb),0.3)] transition disabled:opacity-50"
              >
                {loadingMore ? (
                  <>
                    <span className="w-4 h-4 border-2 border-[var(--terminal-border)] border-t-[var(--terminal-accent)] rounded-full animate-spin" /> Đang tải...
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
  const [favOn, setFavOn] = useState(false);
  useEffect(() => {
    void Promise.resolve().then(() => setFavOn(loadBookFavs().some((f) => f.id === id)));
  }, [id]);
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

  return (
    <section className="space-y-8">
      <button
        onClick={onBack}
        className="inline-flex items-center gap-2 rounded-full border border-[var(--terminal-border-strong)] bg-[var(--terminal-panel)] px-5 py-2.5 text-[12px] font-extrabold text-[var(--terminal-ink)] hover:-translate-y-0.5 hover:border-[var(--terminal-accent)] transition"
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
          hintUrl={`https://standardebooks.org/ebooks/${id.replace("_", "/")}`}
        />
      )}

      {state.status === "ok" && state.data && (
        <>
          {/* Hero */}
          <div className="relative overflow-hidden rounded-[24px] border border-[var(--terminal-border)] bg-[var(--terminal-panel)] shadow-[0_18px_44px_rgba(0,0,0,0.09)]">
            <div className="absolute inset-0 bg-[radial-gradient(circle_at_92%_-14%,rgba(var(--terminal-accent-rgb),0.18),transparent_44%)]" />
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
                  <span className="inline-flex items-center gap-1.5 rounded-full bg-[var(--terminal-accent)] text-[var(--terminal-accent-contrast)] px-3.5 py-1.5 text-[10.5px] font-extrabold">
                    <Globe size={11} /> Phạm vi công cộng
                  </span>
                  {state.data.wordCount > 0 && (
                    <span className="inline-flex items-center gap-1.5 rounded-full bg-[var(--terminal-accent)]/15 border border-[var(--terminal-accent)]/40 px-3.5 py-1.5 text-[10.5px] font-extrabold text-[var(--terminal-ink)]">
                      <BookOpen size={11} className="text-[#7d9414]" /> {fmtNum(state.data.wordCount)} từ
                    </span>
                  )}
                  <span className="inline-flex items-center gap-1.5 rounded-full bg-[var(--terminal-accent)]/15 border border-[var(--terminal-accent)]/40 px-3.5 py-1.5 text-[10.5px] font-extrabold text-[var(--terminal-ink)]">
                    <Languages size={11} className="text-[#7d9414]" /> Tiếng Anh
                  </span>
                  <span className="inline-flex items-center gap-1.5 rounded-full bg-[var(--terminal-accent)]/15 border border-[var(--terminal-accent)]/40 px-3.5 py-1.5 text-[10.5px] font-extrabold text-[var(--terminal-ink)]">
                    <Star size={11} className="text-[#7d9414]" fill="currentColor" /> Standard Ebooks
                  </span>
                </div>
                <h1 className="pixel-title text-[2rem] leading-[1.12] max-lg:text-[1.55rem]">{state.data.title}</h1>
                {state.data.authors.length > 0 && (
                  <p className="inline-flex items-center gap-2 text-[13px] font-bold text-[var(--terminal-ink-muted)]">
                    <User size={14} className="text-[#7d9414]" /> {state.data.authors.join(", ")}
                  </p>
                )}
                {state.data.subjects.length > 0 && (
                  <div className="flex flex-wrap gap-2">
                    {state.data.subjects.slice(0, 8).map((g) => (
                      <span
                        key={g}
                        className="rounded-full bg-[var(--terminal-accent)]/12 border border-[var(--terminal-accent)]/35 px-3.5 py-1.5 text-[11px] font-bold text-[var(--terminal-ink)]"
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
                    className="group inline-flex items-center gap-2.5 rounded-full bg-[var(--terminal-accent)] text-[var(--terminal-accent-contrast)] px-7 py-3.5 text-[13px] font-extrabold hover:brightness-110 hover:shadow-[0_12px_32px_rgba(var(--terminal-accent-rgb),0.5)] transition"
                  >
                    <span className="w-7 h-7 rounded-full bg-[#111211] grid place-items-center text-[var(--terminal-accent)] transition group-hover:scale-110">
                      <Play size={12} fill="currentColor" />
                    </span>
                    Đọc từ đầu
                  </button>
                  <a
                    href={state.data.webUrl}
                    target="_blank"
                    rel="noreferrer"
                    className="inline-flex items-center gap-2 rounded-full border border-[var(--terminal-border-strong)] bg-[var(--terminal-panel)] px-6 py-3.5 text-[13px] font-bold text-[var(--terminal-ink)] hover:-translate-y-0.5 hover:border-[var(--terminal-accent)] transition"
                  >
                    <ExternalLink size={14} /> Trang nguồn
                  </a>
                  <button
                    type="button"
                    onClick={() => {
                      if (!state.data) return;
                      setFavOn(
                        toggleBookFav({
                          id,
                          title: state.data.title,
                          author: state.data.authors.join(', '),
                          cover: state.data.cover,
                        }),
                      );
                    }}
                    className={`inline-flex items-center gap-2 rounded-full border px-6 py-3.5 text-[13px] font-bold transition hover:-translate-y-0.5 ${
                      favOn
                        ? "border-[var(--terminal-accent)] bg-[rgba(var(--terminal-accent-rgb),0.16)] text-[var(--terminal-ink)]"
                        : "border-[var(--terminal-border-strong)] bg-[var(--terminal-panel)] text-[var(--terminal-ink)] hover:border-[var(--terminal-accent)]"
                    }`}
                  >
                    <Star
                      size={14}
                      className={
                        favOn ? "fill-[var(--terminal-accent)] text-[var(--terminal-accent)]" : ""
                      }
                    />
                    {favOn ? "Đã yêu thích" : "Yêu thích"}
                  </button>
                </div>
              </div>
            </div>
          </div>

          {/* Chapters — instant from the book's table of contents */}
          <div className="space-y-5">
            <SectionTitle sub={`${state.data.chapters.length} chương · nội dung nguyên bản tiếng Anh`}>Danh sách chương</SectionTitle>
            {state.data.chapters.length === 0 ? (
              <button
                onClick={() => onRead(1)}
                className="w-full rounded-[18px] border border-[var(--terminal-border)] bg-[var(--terminal-panel)] px-6 py-5 text-left hover:border-[var(--terminal-accent)] hover:-translate-y-0.5 transition shadow-[0_10px_26px_rgba(0,0,0,0.07)]"
              >
                <p className="text-[13px] font-extrabold text-[var(--terminal-ink)]">Đọc toàn bộ sách →</p>
                <p className="text-[11px] text-[var(--terminal-ink-muted)] font-semibold mt-1">Không tìm thấy mục lục — mở đọc liên tục.</p>
              </button>
            ) : (
              <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-3">
                {state.data.chapters.map((c) => (
                  <button
                    key={c.number}
                    onClick={() => onRead(c.number)}
                    className="rounded-[14px] border border-[var(--terminal-border)] bg-[var(--terminal-panel)] px-4 py-3.5 text-left hover:border-[var(--terminal-accent)] hover:-translate-y-0.5 hover:shadow-[0_12px_28px_rgba(var(--terminal-accent-rgb),0.22)] transition"
                  >
                    <div className="flex items-center gap-2">
                      <span className="shrink-0 grid place-items-center min-w-[26px] h-[26px] rounded-full bg-[var(--terminal-accent)]/18 border border-[var(--terminal-accent)]/40 text-[10px] font-extrabold text-[var(--terminal-ink)]">
                        {c.number}
                      </span>
                      <p className="text-[12px] font-extrabold text-[var(--terminal-ink)] line-clamp-1">{c.title}</p>
                    </div>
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
  onState?: (v: { chapter: number; replace?: boolean }) => void;
}) {
  const [detail, setDetail] = useState<NovelDetail | null>(null);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [chapState, setChapState] = useState<{ key: string; status: "loading" | "ok" | "error"; paragraphs: string[] }>({
    key: "",
    status: "loading",
    paragraphs: [],
  });
  const [reloadToken, setReloadToken] = useState(0);
  const [vi, setVi] = useState(true);
  const [menuOpen, setMenuOpen] = useState(false);
  const trackRef = useRef<HTMLDivElement>(null);
  const draggingRef = useRef(false);
  // TTS — giọng đọc
  const [ttsState, setTtsState] = useState<"idle" | "playing" | "paused">("idle");
  const [ttsActive, setTtsActive] = useState<TtsChunk | null>(null);
  const ttsEngineRef = useRef<TtsEngine | null>(null);
  if (!ttsEngineRef.current) {
    ttsEngineRef.current = {
      gen: 0,
      queue: [],
      k: 0,
      nextStart: 0,
      queued: 0,
      lastTick: 0,
      retry: 0,
      userPaused: false,
      voice: null,
      lang: "en-US",
      setActive: setTtsActive,
      setIdle: () => {
        setTtsState("idle");
        setTtsActive(null);
      },
    };
  }
  const [trans, setTrans] = useState<TransState>({ key: "", status: "idle", progress: 0 });
  const translatingRef = useRef(false);
  const barRef = useRef<HTMLDivElement>(null);
  const articleRef = useRef<HTMLElement>(null);

  const chapter = Math.max(1, initialChapter);
  const chapters = useMemo(() => detail?.chapters ?? [], [detail]);
  const current = chapters.find((c) => c.number === chapter) ?? chapters[0];
  const transKey = `${novelId}:${current ? current.number : chapter}`;
  const transHere = trans.key === transKey ? trans : null;
  const chapHere = chapState.key === transKey ? chapState : null;
  const parasReady = chapHere?.status === "ok" ? chapHere.paragraphs : null;

  // book metadata + TOC
  useEffect(() => {
    let alive = true;
    (async () => {
      await Promise.resolve(); // keep effect-driven state updates async
      if (!alive) return;
      setLoadError(null);
      try {
        const d = await fetchNovelDetail(novelId);
        if (alive) setDetail(d);
      } catch (e) {
        if (alive) setLoadError(e instanceof Error ? e.message : "Không tải được sách");
      }
    })();
    return () => {
      alive = false;
    };
  }, [novelId]);

  // lazy-load the current chapter's paragraphs
  useEffect(() => {
    if (!current) return;
    const key = `${novelId}:${current.number}`;
    let alive = true;
    (async () => {
      await Promise.resolve();
      if (!alive) return;
      setChapState({ key, status: "loading", paragraphs: [] });
      try {
        const paras = await fetchChapterParagraphs(novelId, current);
        if (alive) setChapState({ key, status: "ok", paragraphs: paras });
      } catch {
        if (alive) setChapState({ key, status: "error", paragraphs: [] });
      }
    })();
    return () => {
      alive = false;
    };
  }, [novelId, current, reloadToken]);

  const ensureTranslation = useCallback(
    async (paras: string[]) => {
      if (!current || paras.length === 0 || translatingRef.current) return;
      if (trans.key === transKey && (trans.status === "done" || trans.status === "running")) return;
      translatingRef.current = true;
      setTrans({ key: transKey, status: "running", progress: 0 });
      try {
        const body = await translateChapter(novelId, `ch${current.number}`, paras.join("\n"), (p) => {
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
    },
    [current, trans.key, trans.status, transKey, novelId],
  );

  // auto-translate when reading in Vietnamese and the chapter text is ready
  useEffect(() => {
    if (vi && parasReady) {
      queueMicrotask(() => {
        void ensureTranslation(parasReady);
      });
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [vi, transKey, parasReady]);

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

  const go = (n: number, replace = false) => {
    stopTts();
    onState?.({ chapter: Math.max(1, n), replace });
    window.scrollTo({ top: 0, behavior: "smooth" });
  };

  // chapter seekbar (Mihon-style): drag across the book to jump chapters
  const pct = chapters.length > 1 ? (Math.min(Math.max(chapter, 1), chapters.length) - 1) / (chapters.length - 1) : 0;
  const seekTo = (clientX: number) => {
    const el = trackRef.current;
    if (!el || chapters.length <= 1) return;
    const r = el.getBoundingClientRect();
    const p = Math.min(1, Math.max(0, (clientX - r.left) / r.width));
    const target = Math.round(1 + p * (chapters.length - 1));
    if (target !== chapter) go(target, true);
  };

  const showBody = vi && transHere?.status === "done" && transHere.body != null ? transHere.body.split(/\n+/) : (parasReady ?? []);
  const atLast = current ? chapters.length > 0 && current.number >= chapters[chapters.length - 1].number : true;

  // ---------- giọng đọc (TTS) — đọc tới đâu, bôi màu đoạn đó ----------
  const stopTts = () => {
    const E = ttsEngineRef.current;
    if (E) {
      E.gen += 1;
      E.userPaused = false;
      E.queue = [];
      E.k = 0;
      E.nextStart = 0;
      E.queued = 0;
      E.retry = 0;
    }
    try {
      window.speechSynthesis?.cancel();
    } catch {}
    setTtsState("idle");
    setTtsActive(null);
  };

  const toggleTts = () => {
    const synth = window.speechSynthesis;
    const E = ttsEngineRef.current;
    if (!synth || !E) return;
    if (ttsState === "playing") {
      E.userPaused = true;
      try {
        synth.pause();
      } catch {}
      setTtsState("paused");
      return;
    }
    if (ttsState === "paused") {
      E.userPaused = false;
      try {
        synth.resume();
      } catch {}
      setTtsState("playing");
      return;
    }
    // đọc từ đầu chương — tách theo câu, bỏ qua đoạn ghi chú [illustration]
    const queue: TtsChunk[] = [];
    showBody.forEach((text, i) => {
      const tr = text.trim();
      if (!tr || /^\[illustration/i.test(tr) || /^\[.*\]$/.test(tr)) return;
      for (const c of ttsChunkRanges(text)) queue.push({ i, ...c });
    });
    if (queue.length === 0) return;
    E.gen += 1;
    E.queue = queue;
    E.k = 0;
    E.nextStart = 0;
    E.queued = 0;
    E.retry = 0;
    E.userPaused = false;
    E.lastTick = Date.now();
    const want = vi && transHere?.status === "done" && transHere.body != null ? "vi" : "en";
    E.voice = ttsPickVoice(want);
    E.lang = want === "vi" ? "vi-VN" : "en-US";
    try {
      synth.cancel();
    } catch {}
    setTtsState("playing");
    const gen = E.gen;
    window.setTimeout(() => {
      if (ttsEngineRef.current && gen === ttsEngineRef.current.gen) ttsFill(ttsEngineRef.current);
    }, 60);
  };

  // watchdog: Chrome hay tự pause/mất chuỗi — chỉ "resume" (không pause để tránh ngắt tiếng);
  // nếu hàng đợi chết thì phát lại từ câu đang đọc dở
  useEffect(() => {
    if (ttsState !== "playing") return;
    const id = window.setInterval(() => {
      const synth = window.speechSynthesis;
      const E = ttsEngineRef.current;
      if (!synth || !E || E.userPaused) return;
      if (synth.paused) {
        try {
          synth.resume();
        } catch {}
        return;
      }
      if (E.queued <= 0) return;
      const idleFor = Date.now() - E.lastTick;
      // hàng đợi dừng hẳn (speaking=false) → phục hồi sau 3s;
      // hoặc im lặng bất thường giữa utterance (speaking kẹt true) → phục hồi sau 25s
      if ((!synth.speaking && idleFor > 3000) || idleFor > 25000) {
        ttsRecover(E);
      }
    }, 1000);
    return () => window.clearInterval(id);
  }, [ttsState]);

  // tự cuộn tới đoạn đang đọc (chỉ khi đổi đoạn — không nhảy theo từng câu)
  const lastScrollParaRef = useRef(-1);
  useEffect(() => {
    if (!ttsActive) return;
    if (ttsActive.i === lastScrollParaRef.current) return;
    lastScrollParaRef.current = ttsActive.i;
    document.getElementById(`tts-p-${ttsActive.i}`)?.scrollIntoView({ behavior: "smooth", block: "center" });
  }, [ttsActive]);

  // dừng giọng đọc khi rời trang
  useEffect(() => {
    return () => {
      const E = ttsEngineRef.current;
      if (E) E.gen += 1;
      try {
        window.speechSynthesis?.cancel();
      } catch {}
    };
  }, []);

  return (
    <section className="space-y-5">
      {/* toolbar */}
      <div className="flex flex-wrap items-center justify-between gap-3 rounded-[20px] border border-[var(--terminal-border)] bg-[var(--terminal-panel)] shadow-[0_10px_28px_rgba(0,0,0,0.08)] px-4 py-3">
        {onClose ? (
          <button
            onClick={onClose}
            className="inline-flex items-center gap-2 rounded-full border border-[var(--terminal-border-strong)] px-4.5 py-2.5 text-[12px] font-extrabold text-[var(--terminal-ink)] hover:border-[var(--terminal-accent)] hover:-translate-y-0.5 transition"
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
              onClick={() => {
                stopTts();
                setVi(false);
              }}
              className={`px-4 py-2 rounded-full text-[11.5px] font-extrabold transition ${
                !vi ? "bg-[var(--terminal-accent)] text-[var(--terminal-accent-contrast)] shadow-[0_6px_18px_rgba(var(--terminal-accent-rgb),0.4)]" : "text-[var(--terminal-ink-muted)] hover:text-[var(--terminal-ink)]"
              }`}
            >
              Nguyên bản
            </button>
            <button
              onClick={() => {
                stopTts();
                setVi(true);
                if (parasReady) void ensureTranslation(parasReady);
              }}
              className={`px-4 py-2 rounded-full text-[11.5px] font-extrabold transition ${
                vi ? "bg-[var(--terminal-accent)] text-[var(--terminal-accent-contrast)] shadow-[0_6px_18px_rgba(var(--terminal-accent-rgb),0.4)]" : "text-[var(--terminal-ink-muted)] hover:text-[var(--terminal-ink)]"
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
              title="Mở trên standardebooks.org"
              className="inline-flex items-center gap-2 rounded-full border border-[var(--terminal-border-strong)] px-4 py-2.5 text-[12px] font-bold text-[var(--terminal-ink)] hover:border-[var(--terminal-accent)] hover:-translate-y-0.5 transition"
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
              className="h-full rounded-full bg-[var(--terminal-accent)] shadow-[0_0_10px_rgba(var(--terminal-accent-rgb),0.8)] transition-all"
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
            <button onClick={() => parasReady && void ensureTranslation(parasReady)} className="underline font-extrabold">
              thử lại
            </button>
          </p>
        </div>
      )}

      {loadError ? (
        <ErrorPanel
          message={loadError}
          onRetry={() => {
            setLoadError(null);
            setDetail(null);
          }}
          hintUrl={detail?.webUrl}
        />
      ) : !detail || (chapHere && chapHere.status === "loading") ? (
        <div className="rounded-[24px] border border-[var(--terminal-border)] bg-[var(--terminal-panel)] p-10 max-w-[780px] mx-auto space-y-4">
          <div className="h-5 w-1/3 rounded-full shimmer mx-auto" />
          <div className="h-4 w-full rounded-full shimmer" />
          <div className="h-4 w-5/6 rounded-full shimmer" />
          <div className="h-4 w-2/3 rounded-full shimmer" />
          <div className="flex items-center justify-center gap-3 pt-3">
            <div className="w-4 h-4 border-2 border-[var(--terminal-border)] border-t-[var(--terminal-accent)] rounded-full animate-spin" />
            <p className="text-[11.5px] text-[var(--terminal-ink-muted)] font-extrabold">
              {detail ? "Đang tải chương…" : "Đang tải thông tin sách…"}
            </p>
          </div>
        </div>
      ) : chapHere && chapHere.status === "error" ? (
        <ErrorPanel message="Không tải được nội dung chương" onRetry={() => setReloadToken((t) => t + 1)} hintUrl={detail.webUrl} />
      ) : (
        <article
          ref={articleRef}
          className="rounded-[24px] border border-[var(--terminal-border)] bg-[var(--terminal-panel)] shadow-[0_18px_44px_rgba(0,0,0,0.08)] px-12 py-12 max-w-[780px] mx-auto max-lg:px-6 max-lg:py-8"
        >
          <header className="text-center mb-10">
            <p className="text-[10.5px] font-extrabold tracking-[0.18em] uppercase text-[var(--terminal-ink-faint)]">{detail.title}</p>
            <h1 className="pixel-title text-[1.75rem] leading-tight mt-3">{current?.title ?? `Chương ${chapter}`}</h1>
            <div className="flex items-center justify-center gap-2.5 mt-5">
              <span className="h-[2px] w-10 rounded-full bg-[var(--terminal-border-strong)]" />
              <span className="w-1.5 h-1.5 rounded-[3px] bg-[var(--terminal-accent)] shadow-[0_0_10px_rgba(var(--terminal-accent-rgb),0.8)]" />
              <span className="h-[2px] w-10 rounded-full bg-[var(--terminal-border-strong)]" />
            </div>
          </header>
          {showBody.map((p, i) => (
            <Paragraph key={i} text={p} idx={i} active={ttsActive && ttsActive.i === i ? ttsActive : null} />
          ))}
          {vi && transHere?.status === "running" && showBody.length === 0 && (
            <div className="flex items-center justify-center gap-3 py-6">
              <div className="w-4 h-4 border-2 border-[var(--terminal-border)] border-t-[var(--terminal-accent)] rounded-full animate-spin" />
              <p className="text-[12px] text-[var(--terminal-ink-muted)] font-bold">Đang dịch chương…</p>
            </div>
          )}
        </article>
      )}

      {/* Mihon/Taikho-style reader bar — prev · seekbar · next · menu */}
      {menuOpen && <div className="fixed inset-0 z-40" onClick={() => setMenuOpen(false)} aria-hidden />}
      <div className="fixed bottom-8 left-1/2 -translate-x-1/2 z-50 w-[min(760px,calc(100vw-24px))]">
        {/* chapter menu */}
        {menuOpen && (
          <div className="absolute bottom-full right-1 mb-3 w-[330px] max-w-[calc(100vw-24px)] rounded-[18px] border border-white/10 bg-[#111211] shadow-[0_24px_60px_rgba(0,0,0,0.55)] overflow-hidden">
            <div className="flex items-center justify-between px-4 pt-3.5 pb-2">
              <p className="text-[10.5px] font-extrabold text-white/55 uppercase tracking-[0.14em]">Danh sách chương</p>
              <p className="text-[11px] font-extrabold text-[var(--terminal-accent)]">
                {chapter} / {Math.max(1, chapters.length)}
              </p>
            </div>
            <div className="max-h-[42vh] overflow-y-auto pb-1">
              {chapters.map((c) => (
                <button
                  key={c.number}
                  onClick={() => {
                    setMenuOpen(false);
                    if (c.number !== chapter) go(c.number);
                  }}
                  className={`w-full text-left px-4 py-2.5 text-[12px] font-semibold transition flex items-center gap-2.5 ${
                    c.number === chapter
                      ? "text-[var(--terminal-accent)] bg-white/10"
                      : "text-white/85 hover:bg-white/8 hover:text-white"
                  }`}
                >
                  <span className="w-7 shrink-0 text-white/40 text-[10px] font-bold">{c.number}</span>
                  <span className="line-clamp-1">{c.title || `Chương ${c.number}`}</span>
                </button>
              ))}
            </div>
            {detail && (
              <button
                type="button"
                onClick={() => {
                  toggleBookFav({
                    id: novelId,
                    title: detail.title,
                    author: detail.authors.join(', '),
                    cover: detail.cover,
                  });
                  setMenuOpen(false);
                }}
                className="flex w-full items-center gap-2.5 px-4 py-3 text-[12px] font-bold text-white/85 hover:text-[var(--terminal-accent)] transition"
              >
                <Star
                  size={13}
                  className={
                    loadBookFavs().some((f) => f.id === novelId)
                      ? "fill-[var(--terminal-accent)] text-[var(--terminal-accent)]"
                      : ""
                  }
                />
                {loadBookFavs().some((f) => f.id === novelId)
                  ? "Đã có trong yêu thích — nhấn để bỏ"
                  : "Thêm vào yêu thích"}
              </button>
            )}
            {detail && (
              <a
                href={detail.webUrl}
                target="_blank"
                rel="noreferrer"
                onClick={() => setMenuOpen(false)}
                className="flex items-center gap-2.5 border-t border-white/10 px-4 py-3 text-[12px] font-bold text-white/85 hover:text-[var(--terminal-accent)] transition"
              >
                <ExternalLink size={13} /> Mở trên standardebooks.org
              </a>
            )}
          </div>
        )}

        <div className="relative flex items-center gap-1.5 rounded-[22px] border border-white/10 bg-[#111211]/95 px-3 py-2.5 shadow-[0_20px_60px_rgba(0,0,0,0.55)] backdrop-blur-md">
          {/* reading progress within the current chapter */}
          <div className="absolute top-0 left-0 right-0 h-[3px] overflow-hidden rounded-t-[22px]">
            <div ref={barRef} className="h-full w-0 rounded-r-full bg-[var(--terminal-accent)] shadow-[0_0_10px_rgba(var(--terminal-accent-rgb),0.85)]" />
          </div>

          <button
            onClick={() => go(chapter - 1)}
            disabled={!current || current.number <= 1}
            aria-label="Chương trước"
            className="shrink-0 w-10 h-10 grid place-items-center rounded-full text-white/90 hover:text-[var(--terminal-accent)] hover:bg-white/10 transition disabled:opacity-30 disabled:cursor-not-allowed"
          >
            <SkipBack size={19} fill="currentColor" />
          </button>

          {/* chapter seekbar — drag to jump */}
          <div
            ref={trackRef}
            role="slider"
            aria-label="Vị trí trong sách"
            aria-valuemin={1}
            aria-valuemax={Math.max(1, chapters.length)}
            aria-valuenow={chapter}
            onPointerDown={(e) => {
              e.currentTarget.setPointerCapture?.(e.pointerId);
              draggingRef.current = true;
              seekTo(e.clientX);
            }}
            onPointerMove={(e) => {
              if (draggingRef.current) seekTo(e.clientX);
            }}
            onPointerUp={(e) => {
              draggingRef.current = false;
              e.currentTarget.releasePointerCapture?.(e.pointerId);
            }}
            className="group relative flex-1 h-7 flex items-center cursor-pointer touch-none select-none"
          >
            <div
              className="relative w-full h-[14px] rounded-full bg-white/12 overflow-hidden"
              style={{
                backgroundImage: "radial-gradient(circle, rgba(255,255,255,0.38) 1.7px, transparent 2px)",
                backgroundSize: "17px 100%",
                backgroundPosition: "center",
              }}
            >
              <div
                className="absolute inset-y-0 left-0 rounded-full bg-[var(--terminal-accent)]"
                style={{
                  width: `${pct * 100}%`,
                  backgroundImage: "radial-gradient(circle, rgba(17,18,17,0.42) 1.7px, transparent 2px)",
                  backgroundSize: "17px 100%",
                  backgroundPosition: "left center",
                }}
              />
            </div>
            <div
              className="absolute top-1/2 -translate-y-1/2 -translate-x-1/2 w-[7px] h-[26px] rounded-full bg-white shadow-[0_2px_10px_rgba(0,0,0,0.5)] pointer-events-none transition-transform group-hover:scale-y-110"
              style={{ left: `${pct * 100}%` }}
            />
          </div>

          <button
            onClick={() => go((current?.number ?? chapter) + 1)}
            disabled={!current || atLast}
            aria-label="Chương sau"
            className="shrink-0 w-10 h-10 grid place-items-center rounded-full text-white/90 hover:text-[var(--terminal-accent)] hover:bg-white/10 transition disabled:opacity-30 disabled:cursor-not-allowed"
          >
            <SkipForward size={19} fill="currentColor" />
          </button>

          {/* giọng đọc (TTS) */}
          <button
            onClick={toggleTts}
            aria-label={ttsState === "playing" ? "Tạm dừng đọc" : "Đọc to"}
            className={`shrink-0 w-10 h-10 grid place-items-center rounded-full transition ${
              ttsState === "playing"
                ? "text-[var(--terminal-accent)] bg-[var(--terminal-accent)]/15 shadow-[0_0_18px_rgba(var(--terminal-accent-rgb),0.35)]"
                : ttsState === "paused"
                  ? "text-[var(--terminal-accent)] bg-white/10"
                  : "text-white/90 hover:text-[var(--terminal-accent)] hover:bg-white/10"
            }`}
          >
            {ttsState === "playing" ? <Pause size={18} fill="currentColor" /> : <Play size={18} fill="currentColor" />}
          </button>
          {ttsState !== "idle" && (
            <button
              onClick={stopTts}
              aria-label="Dừng đọc"
              className="shrink-0 w-10 h-10 grid place-items-center rounded-full text-white/90 hover:text-[#ff6b6b] hover:bg-white/10 transition"
            >
              <Square size={15} fill="currentColor" />
            </button>
          )}

          <button
            onClick={() => setMenuOpen((o) => !o)}
            aria-label="Menu"
            className={`shrink-0 w-10 h-10 grid place-items-center rounded-full transition ${
              menuOpen ? "text-[var(--terminal-accent)] bg-white/10" : "text-white/90 hover:text-[var(--terminal-accent)] hover:bg-white/10"
            }`}
          >
            <MoreVertical size={19} />
          </button>
        </div>
      </div>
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

  const pushParams = (next: Record<string, string | number | undefined>, replace = false) => {
    const sp = new URLSearchParams(params.toString());
    for (const [k, v] of Object.entries(next)) {
      if (v === undefined || v === "") sp.delete(k);
      else sp.set(k, String(v));
    }
    router[replace ? "replace" : "push"](`/novel?${sp.toString()}`, { scroll: false });
  };

  if (view === "reader" && id) {
    return (
      <ReaderView
        novelId={id}
        initialChapter={chapter}
        onClose={() => pushParams({ view: "detail", id, chapter: undefined })}
        onState={({ chapter: c, replace }) => pushParams({ view: "reader", id, chapter: c }, replace)}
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
        <main className="ml-[100px] max-lg:ml-0 flex-1 flex flex-col min-h-screen relative w-[calc(100%-100px)] max-lg:w-full">
          {/* thanh trên tối giản của khu Novel — chỉ icon Home để về trang chủ */}
          <div className="sticky top-0 z-30 bg-[var(--terminal-bg-2)]/92 backdrop-blur-sm">
            <div className="flex items-center justify-between px-10 max-lg:px-5 pt-4 pb-2 max-w-[1600px] mx-auto w-full">
              <Link
                href="/"
                aria-label="Về trang chủ"
                title="Về trang chủ"
                className="flex h-11 w-11 items-center justify-center rounded-full bg-[#111211] text-white shadow-[0_12px_32px_rgba(0,0,0,0.28)] transition hover:-translate-y-0.5 hover:bg-[var(--terminal-accent)] hover:text-[var(--terminal-accent-contrast)]"
              >
                <House size={19} />
              </Link>
            </div>
          </div>
          <div className="pt-2 px-10 max-lg:px-5 pb-[60px] max-w-[1600px] mx-auto w-full">
            <NovelContent />
          </div>
          <SidePanel />
        </main>
      </div>
    </Suspense>
  );
}
