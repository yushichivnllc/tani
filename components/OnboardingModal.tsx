'use client';

import React, { useState } from 'react';
import { Check, User } from 'lucide-react';
import { useAppContext } from '@/lib/store';

const ALL_GENRES = [
  { name: 'Hành Động', slug: 'hanh-dong' }, { name: 'Tình Cảm', slug: 'tinh-cam' },
  { name: 'Hài Hưỏc', slug: 'hai-huoc' }, { name: 'Cổ Trang', slug: 'co-trang' },
  { name: 'Tâm Lý', slug: 'tam-ly' }, { name: 'Hình Sự', slug: 'hinh-su' },
  { name: 'Chiến Tranh', slug: 'chien-tranh' }, { name: 'Thể Thao', slug: 'the-thao' },
  { name: 'Võ Thuật', slug: 'vo-thuat' }, { name: 'Viễn Tưởng', slug: 'vien-tuong' },
  { name: 'Phiêu Lưu', slug: 'phieu-luu' }, { name: 'Khoa Học', slug: 'khoa-hoc' },
  { name: 'Kinh Dị', slug: 'kinh-di' }, { name: 'Âm Nhạc', slug: 'am-nhac' },
  { name: 'Thần Thoại', slug: 'than-thoai' }, { name: 'Tài Liệu', slug: 'tai-lieu' },
  { name: 'Gia Đình', slug: 'gia-dinh' }, { name: 'Chính kịch', slug: 'chinh-kich' },
  { name: 'Bí ẩn', slug: 'bi-an' }, { name: 'Học Đường', slug: 'hoc-duong' },
  { name: 'Kinh Điển', slug: 'kinh-dien' }, { name: 'Phim 18+', slug: 'phim-18' },
  { name: 'Short Drama', slug: 'short-drama' }
];

export const OnboardingModal = () => {
  const { isOnboardingOpen, setIsOnboardingOpen, setUserProfile, setPreferences } = useAppContext();
  const [name, setName] = useState('');
  const [avatar, setAvatar] = useState('');
  const [selectedGenres, setSelectedGenres] = useState<Set<string>>(new Set());

  if (!isOnboardingOpen) return null;

  const handleToggleGenre = (slug: string) => {
    const newSet = new Set(selectedGenres);
    if (newSet.has(slug)) {
      newSet.delete(slug);
    } else {
      newSet.add(slug);
    }
    setSelectedGenres(newSet);
  };

  const handleSave = () => {
    const prefs = Array.from(selectedGenres);
    setPreferences(prefs);
    localStorage.setItem('tanime_prefs', JSON.stringify(prefs));

    const profile = {
      name: name.trim() || 'Guest User',
      avatar: avatar.trim() || 'https://api.dicebear.com/7.x/adventurer/svg?seed=Felix'
    };
    setUserProfile(profile);
    localStorage.setItem('tanime_profile', JSON.stringify(profile));

    setIsOnboardingOpen(false);
  };

  return (
    <div className="fixed inset-0 bg-[var(--terminal-bg-2)]/60 z-[3000] flex items-center justify-center p-4 backdrop-blur-sm">
      <div className="bg-[var(--terminal-panel)] border border-[var(--terminal-border-strong)] rounded-[var(--terminal-radius)] p-8 md:p-10 max-w-[500px] w-[90%] text-center shadow-[0_18px_60px_rgba(0,0,0,0.15)]">
        <h2 className="pixel-title text-[1.9rem] md:text-[2.3rem] flex items-center justify-center gap-3 mb-2"><span className="w-3 h-3 rounded-[5px] bg-[var(--terminal-accent)] shadow-[0_0_14px_rgba(var(--terminal-accent-rgb),0.7)] inline-block"></span>Hồ sơ của bạn</h2>
        <p className="text-[var(--terminal-muted)] mb-8 text-[0.95rem] font-medium leading-[1.6]">Cập nhật danh tính để bắt đầu hành trình cùng Tani.</p>

        <div className="flex flex-col items-center gap-5 mb-8">
          <div className="w-24 h-24 rounded-full border border-[var(--terminal-border-strong)] shadow-[0_12px_32px_rgba(0,0,0,0.10)] overflow-hidden relative flex items-center justify-center bg-[var(--terminal-bg-2)]">
            <img
              src={avatar || 'https://api.dicebear.com/7.x/adventurer/svg?seed=Felix'}
              alt="Avatar"
              className="w-full h-full object-cover"
              onError={(e) => { (e.target as HTMLImageElement).src = 'https://api.dicebear.com/7.x/adventurer/svg?seed=Felix'; }}
            />
          </div>
        </div>

        <div className="flex flex-col gap-4 text-left">
          <input
            type="text"
            placeholder="Nhập tên của bạn (bắt buộc)..."
            className="w-full rounded-full px-6 py-4 terminal-input placeholder:text-[var(--terminal-muted)]"
            value={name}
            onChange={(e) => setName(e.target.value)}
          />
          <div className="flex items-center text-center text-[var(--terminal-muted)] font-semibold text-[0.85rem] my-4 w-full before:content-[''] before:flex-1 before:border-t before:border-[var(--terminal-border)] before:mx-4 after:content-[''] after:flex-1 after:border-t after:border-[var(--terminal-border)] after:mx-4">
            Hoặc URL ảnh
          </div>
          <input
            type="text"
            placeholder="Dán link ảnh vào đây..."
            className="w-full rounded-full px-6 py-4 terminal-input placeholder:text-[var(--terminal-muted)]"
            value={avatar}
            onChange={(e) => setAvatar(e.target.value)}
          />
        </div>

        <button
          className="pixel-button w-full mt-8 py-3.5 px-6 flex items-center justify-center gap-2.5 disabled:opacity-40 disabled:cursor-not-allowed"
          disabled={!name.trim()}
          onClick={handleSave}
        >
          <span className="btn-orb"><Check size={19} /></span> Gia nhập ngay
        </button>
      </div>
    </div>
  );
};
