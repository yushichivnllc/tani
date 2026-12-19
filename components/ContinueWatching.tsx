'use client';

import React from 'react';
import { Play, ChevronRight } from 'lucide-react';
import { useAppContext } from '@/lib/store';
import { resolveImage, FALLBACK_POSTER, onImgError } from '@/lib/api';

export const ContinueWatching = () => {
  const { history, setCurrentMovieSlug } = useAppContext();

  if (!history || history.length === 0) return null;

  // Filter out completed items and show up to 5 recent items
  const recentHistory = history.filter(item => (item.progress || 0) < 100).slice(0, 5);
  if (recentHistory.length === 0) return null;

  return (
    <section className="w-full">
      {/* đầu mục thoáng */}
      <div className="flex items-end justify-between mb-4 px-1">
        <div>
          <h2 className="pixel-title text-[1.55rem] md:text-[1.9rem] leading-none">Xem tiếp</h2>
          <p className="text-[0.88rem] text-[#6f8264] font-semibold mt-1.5">Tiếp tục từ nơi bạn dừng lại</p>
        </div>
        <button className="pixel-badge text-[0.78rem] cursor-pointer">
          Xem tất cả <ChevronRight size={13} />
        </button>
      </div>

      {/* danh sách hàng — hàng trắng bo tròn */}
      <div className="flex flex-col gap-3">
        {recentHistory.map((item, idx) => (
          <div
            key={`${item.slug}-${idx}`}
            className="group flex items-center gap-4 bg-white rounded-[18px] p-3 pr-5 shadow-[0_10px_28px_rgba(70,130,50,0.10)] cursor-pointer transition-transform duration-300 hover:-translate-y-0.5 hover:shadow-[0_16px_38px_rgba(70,130,50,0.16)]"
            onClick={() => {
              setCurrentMovieSlug(item.slug);
              window.scrollTo({ top: 0, behavior: 'smooth' });
            }}
          >
            {/* ảnh thumb */}
            <div className="relative w-[128px] shrink-0 aspect-[16/10] overflow-hidden rounded-[13px]">
              <img
                src={item.snapshot || resolveImage(item.thumb_url) || FALLBACK_POSTER}
                alt={item.name}
                className="w-full h-full object-cover transition-transform duration-500 group-hover:scale-105"
                onError={(e) => {
                  const img = e.currentTarget;
                  if (!img.dataset.fallback && item.thumb_url && img.src !== resolveImage(item.thumb_url)) {
                    img.dataset.fallback = '1';
                    img.src = resolveImage(item.thumb_url) || FALLBACK_POSTER;
                  } else {
                    onImgError(e);
                  }
                }}
              />
              <div className="absolute inset-0 bg-[#213520]/25 opacity-0 group-hover:opacity-100 transition-opacity duration-300 flex items-center justify-center">
                <div className="w-9 h-9 bg-white rounded-full flex items-center justify-center shadow-[0_8px_18px_rgba(34,48,32,0.3)]">
                  <Play size={14} className="fill-[#42c24e] text-[#42c24e] ml-0.5" />
                </div>
              </div>
            </div>

            {/* thông tin */}
            <div className="flex-1 min-w-0">
              <div className="text-[1.02rem] font-extrabold text-[#213520] leading-snug line-clamp-1">
                {item.name}
              </div>
              <div className="flex items-center gap-2 mt-1.5">
                <span className="text-[0.72rem] font-extrabold text-[#213520] bg-[#ffd84d] px-2.5 py-0.5 rounded-full">
                  Tập {item.epName}
                </span>
                <span className="text-[0.78rem] font-semibold text-[#6f8264]">
                  Đã xem {item.progress ? `${Math.round(item.progress)}%` : '0%'}
                </span>
              </div>
              {/* thanh tiến độ */}
              <div className="mt-2.5 h-[6px] w-full max-w-[280px] bg-[#eaf6df] rounded-full overflow-hidden">
                <div
                  className="h-full bg-gradient-to-r from-[#6fd16a] to-[#35a941] rounded-full"
                  style={{ width: `${item.progress || 0}%` }}
                ></div>
              </div>
            </div>

            <ChevronRight size={18} className="text-[#a3b397] shrink-0 transition-transform group-hover:translate-x-0.5" />
          </div>
        ))}
      </div>
    </section>
  );
};
