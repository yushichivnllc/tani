'use client';

import React from 'react';

/* Sticker vui — phong cách app nội dung (hoa, sao, mascot đậu xanh) */

export const FlowerSticker = ({ size = 44, className = '' }: { size?: number; className?: string }) => (
  <svg width={size} height={size} viewBox="0 0 48 48" fill="none" className={className}>
    <g>
      {[0, 72, 144, 216, 288].map((deg) => (
        <ellipse key={deg} cx="24" cy="13" rx="8.5" ry="10.5" fill="#ff9ec4" transform={`rotate(${deg} 24 24)`} />
      ))}
      <circle cx="24" cy="24" r="8" fill="#ffd84d" />
      <circle cx="21" cy="22.5" r="1.5" fill="#213520" />
      <circle cx="27" cy="22.5" r="1.5" fill="#213520" />
      <path d="M21.5 26c1.6 1.6 3.4 1.6 5 0" stroke="#213520" strokeWidth="1.5" strokeLinecap="round" />
    </g>
  </svg>
);

export const StarSticker = ({ size = 40, className = '' }: { size?: number; className?: string }) => (
  <svg width={size} height={size} viewBox="0 0 48 48" fill="none" className={className}>
    <path d="M24 4l5.6 11.9L42 17.5l-9 9.1 2.2 12.9L24 33.3 12.8 39.5 15 26.6 6 17.5l12.4-1.6L24 4z" fill="#ffd84d" stroke="#e8b93a" strokeWidth="1.6" strokeLinejoin="round" />
    <circle cx="21" cy="22" r="1.6" fill="#213520" />
    <circle cx="27" cy="22" r="1.6" fill="#213520" />
    <path d="M21.5 25.5c1.6 1.5 3.4 1.5 5 0" stroke="#213520" strokeWidth="1.5" strokeLinecap="round" />
  </svg>
);

/* Mascot "đậu xanh" — linh vật tròn xanh với ăng-ten */
export const BeanMascot = ({ size = 72, className = '' }: { size?: number; className?: string }) => (
  <svg width={size} height={size} viewBox="0 0 80 80" fill="none" className={className}>
    {/* ăng-ten */}
    <line x1="40" y1="16" x2="40" y2="8" stroke="#2f9e3a" strokeWidth="3" strokeLinecap="round" />
    <circle cx="40" cy="6" r="3.5" fill="#ffd84d" />
    {/* thân */}
    <rect x="16" y="16" width="48" height="52" rx="18" fill="url(#beanG)" />
    {/* mắt */}
    <ellipse cx="31" cy="38" rx="6" ry="7" fill="#fff" />
    <ellipse cx="49" cy="38" rx="6" ry="7" fill="#fff" />
    <circle cx="32" cy="39" r="3" fill="#213520" />
    <circle cx="50" cy="39" r="3" fill="#213520" />
    <circle cx="33.2" cy="37.6" r="1.1" fill="#fff" />
    <circle cx="51.2" cy="37.6" r="1.1" fill="#fff" />
    {/* má */}
    <ellipse cx="24" cy="46" rx="4" ry="2.6" fill="#ff9ec4" opacity="0.75" />
    <ellipse cx="56" cy="46" rx="4" ry="2.6" fill="#ff9ec4" opacity="0.75" />
    {/* miệng */}
    <path d="M35 48c2.8 2.8 7.2 2.8 10 0" stroke="#213520" strokeWidth="2.4" strokeLinecap="round" />
    <defs>
      <linearGradient id="beanG" x1="16" y1="16" x2="64" y2="68" gradientUnits="userSpaceOnUse">
        <stop stopColor="#8ee26f" />
        <stop offset="1" stopColor="#42c24e" />
      </linearGradient>
    </defs>
  </svg>
);
