import type { Metadata } from 'next';
import Link from 'next/link';
import { ArrowLeft, ShieldCheck, Smartphone } from 'lucide-react';
import { AppDownloadButton } from '@/components/AppDownloadButton';
import { APP_CI_FALLBACK_URL } from '@/lib/app-download';

export const metadata: Metadata = {
  title: 'Tải T-ANIME cho Android | T-ANIME',
  description: 'Tải và cài đặt ứng dụng Android T-ANIME từ bản phát hành GitHub hoặc bản build CI gần nhất.',
};

export default function DownloadPage() {
  return (
    <main className="min-h-screen w-full bg-[var(--terminal-bg)] px-4 py-8 text-[var(--terminal-ink)] sm:px-6 sm:py-12">
      <div className="mx-auto flex w-full max-w-[760px] flex-col gap-6">
        <Link
          href="/"
          className="inline-flex min-h-11 w-fit items-center gap-2 rounded-full px-3 text-sm font-bold text-[var(--terminal-ink-muted)] transition hover:text-[var(--terminal-ink)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--terminal-accent)]"
        >
          <ArrowLeft size={17} aria-hidden="true" /> Về trang chủ
        </Link>

        <section className="overflow-hidden rounded-[28px] border border-[var(--terminal-border)] bg-[var(--terminal-panel)] p-6 shadow-[0_18px_50px_rgba(0,0,0,0.10)] sm:p-9">
          <div className="mb-6 flex h-14 w-14 items-center justify-center rounded-[18px] bg-[#171716] text-[var(--terminal-accent)]">
            <Smartphone size={28} aria-hidden="true" />
          </div>
          <p className="mb-2 text-xs font-black uppercase tracking-[0.16em] text-[var(--terminal-accent)]">T-ANIME · Android</p>
          <h1 className="text-3xl font-black leading-tight tracking-tight sm:text-4xl">Tải ứng dụng T-ANIME</h1>
          <p className="mt-3 max-w-[58ch] text-sm leading-relaxed text-[var(--terminal-ink-muted)] sm:text-base">
            Ứng dụng web T-ANIME được đóng gói thành APK Android. Chọn nút bên dưới để tải hoặc mở bản build gần nhất.
          </p>

          <div className="mt-7">
            <AppDownloadButton className="w-full sm:w-auto" />
          </div>
          <p className="mt-3 text-xs leading-relaxed text-[var(--terminal-ink-muted)]">
            Nút sẽ chuyển sang link tải trực tiếp khi GitHub Release có sẵn. Trước đó, nút mở bản build CI gần nhất trên GitHub.
          </p>
        </section>

        <section className="rounded-[24px] border border-[var(--terminal-border)] bg-[var(--terminal-panel)] p-6 sm:p-7">
          <h2 className="text-xl font-black">Cài đặt trên Android</h2>
          <ol className="mt-4 flex flex-col gap-3 text-sm leading-relaxed text-[var(--terminal-ink-muted)]">
            <li className="flex gap-3"><span className="font-black text-[var(--terminal-ink)]">1.</span><span>Dùng Android 7.0 trở lên (API 24).</span></li>
            <li className="flex gap-3"><span className="font-black text-[var(--terminal-ink)]">2.</span><span>Mở file APK đã tải và cho phép cài từ nguồn không xác định nếu hệ thống yêu cầu.</span></li>
            <li className="flex gap-3"><span className="font-black text-[var(--terminal-ink)]">3.</span><span>Mở T-ANIME và đăng nhập hoặc sử dụng như trên web.</span></li>
          </ol>
        </section>

        <section className="flex flex-col gap-4 rounded-[24px] border border-[var(--terminal-border)] bg-[var(--terminal-panel)] p-6 sm:flex-row sm:items-center sm:justify-between">
          <div className="flex gap-3">
            <ShieldCheck size={21} className="mt-0.5 shrink-0 text-[var(--terminal-accent)]" aria-hidden="true" />
            <p className="text-xs leading-relaxed text-[var(--terminal-ink-muted)]">
              APK được biên dịch tự động bằng GitHub Actions. Bản phát hành trên nhánh <code>main</code> sẽ dùng file <code>t-anime.apk</code>.
            </p>
          </div>
          <a
            href={APP_CI_FALLBACK_URL}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex min-h-10 shrink-0 items-center justify-center rounded-full border border-[var(--terminal-border-strong)] px-4 text-xs font-bold text-[var(--terminal-ink)] transition hover:bg-[var(--terminal-bg-2)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--terminal-accent)]"
          >
            Xem artifact CI
          </a>
        </section>
      </div>
    </main>
  );
}
