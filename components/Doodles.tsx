'use client';

/* ============================================================
   Doodle stickers — phong cách "giấy dán" dễ thương
   (bướm hồng, hoa lá biết cười, kẹp giấy, sao vàng…)
   ============================================================ */

import React from 'react';

export const ButterflyDoodle = ({ size = 42, className = '' }: { size?: number; className?: string }) => (
  <svg width={size} height={size} viewBox="0 0 64 64" fill="none" aria-hidden="true" className={className}>
    <path d="M32 34c-6-12-16-20-24-16-6 3-6 13 0 18 5 4 15 4 22 2z" fill="#f9a8ce" />
    <path d="M32 34c6-12 16-20 24-16 6 3 6 13 0 18-5 4-15 4-22 2z" fill="#f98fc0" />
    <path d="M32 36c-4 8-10 14-16 13-4-1-5-6-2-10 3-3 11-5 16-6z" fill="#ffd23e" />
    <path d="M32 36c4 8 10 14 16 13 4-1 5-6 2-10-3-3-11-5-16-6z" fill="#ffc93c" />
    <rect x="30" y="24" width="4" height="24" rx="2" fill="#2f7f5f" />
    <path d="M31 24c-2-6-6-9-9-10M33 24c2-6 6-9 9-10" stroke="#2f7f5f" strokeWidth="2.4" strokeLinecap="round" />
  </svg>
);

export const FlowerDoodle = ({ size = 52, className = '' }: { size?: number; className?: string }) => (
  <svg width={size} height={size} viewBox="0 0 72 72" fill="none" aria-hidden="true" className={className}>
    <g>
      <circle cx="36" cy="16" r="11" fill="#ffd23e" />
      <circle cx="54" cy="26" r="11" fill="#ffdc61" />
      <circle cx="54" cy="46" r="11" fill="#ffd23e" />
      <circle cx="36" cy="56" r="11" fill="#ffdc61" />
      <circle cx="18" cy="46" r="11" fill="#ffd23e" />
      <circle cx="18" cy="26" r="11" fill="#ffdc61" />
      <circle cx="36" cy="36" r="15" fill="#ffb32e" />
      {/* khuôn mặt */}
      <circle cx="30" cy="34" r="2.4" fill="#6b4a12" />
      <circle cx="42" cy="34" r="2.4" fill="#6b4a12" />
      <path d="M30 42c2 2.6 10 2.6 12 0" stroke="#6b4a12" strokeWidth="2.6" strokeLinecap="round" />
    </g>
  </svg>
);

export const PaperClipDoodle = ({ size = 38, className = '' }: { size?: number; className?: string }) => (
  <svg width={size} height={size * 1.5} viewBox="0 0 40 60" fill="none" aria-hidden="true" className={className}>
    <path
      d="M12 52V16a8 8 0 0 1 16 0v32a4 4 0 0 1-8 0V20"
      stroke="#7fb8c9"
      strokeWidth="5"
      strokeLinecap="round"
      fill="none"
    />
  </svg>
);

export const StarSticker = ({ size = 30, className = '' }: { size?: number; className?: string }) => (
  <svg width={size} height={size} viewBox="0 0 48 48" fill="none" aria-hidden="true" className={className}>
    <path
      d="M24 4l6.2 12.2L44 18.4 33.8 28l2.5 13.8L24 35l-12.3 6.8L14.2 28 4 18.4l13.8-2.2L24 4z"
      fill="#ffd23e"
      stroke="#e8a91f"
      strokeWidth="2"
      strokeLinejoin="round"
    />
  </svg>
);

export const RibbonDoodle = ({ size = 44, className = '' }: { size?: number; className?: string }) => (
  <svg width={size} height={size} viewBox="0 0 64 64" fill="none" aria-hidden="true" className={className}>
    <path
      d="M12 40c10-2 14-12 12-24 8 6 18 6 26 0-2 12 2 22 12 24-10 2-14 12-12 24-8-6-18-6-26 0 2-12-2-22-12-24z"
      fill="#8ce9b4"
      stroke="#2eb35f"
      strokeWidth="2.5"
      strokeLinejoin="round"
    />
  </svg>
);
