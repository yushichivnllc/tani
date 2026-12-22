## [03_FEATURE_INVENTORY.md] — summary

60 source-observed capabilities, not a promise that every path works on every device; no runtime validation implied. External dependencies and limitations are described in 00 and 04.

| Domain | Capability | Evidence |
| --- | --- | --- |
| Navigation | Home | app/page.tsx |
| Navigation | Movie search | components/Header.tsx |
| Navigation | Search results | app/search/page.tsx |
| Navigation | Bottom icon navigation | components/BottomNav.tsx |
| Navigation | Avatar menu | components/AvatarMenu.tsx |
| Navigation | Settings dialog | components/SettingsPanel.tsx |
| Navigation | Style Store | components/StyleStore.tsx |
| Navigation | Theme light/dark | lib/store.tsx |
| Navigation | Five interface styles | lib/interface-style.ts:1 |
| Navigation | Per-style accent | lib/interface-style.ts:15-22 |
| Navigation | Menu size | lib/store.tsx:28 |
| Movies | Home feed | lib/api.ts:178 |
| Movies | Genre browse | lib/api.ts:218 |
| Movies | Country browse | lib/api.ts:219 |
| Movies | Year browse | lib/api.ts:220 |
| Movies | Recommendation carousel | components/HeroCarousel.tsx |
| Movies | Movie details | components/HeroPlayer.tsx |
| Movies | Episode list | components/HeroPlayer.tsx:970 |
| Movies | Previous episode | components/HeroPlayer.tsx:925 |
| Movies | Next episode | components/HeroPlayer.tsx:940 |
| Movies | Server selection | components/HeroPlayer.tsx:1235 |
| Movies | Direct HLS | lib/player-choice.ts |
| Movies | Embed fallback | lib/player-choice.ts |
| Movies | Playback seek | components/HeroPlayer.tsx:895 |
| Movies | Volume | components/HeroPlayer.tsx:950 |
| Movies | Fullscreen | components/HeroPlayer.tsx |
| Movies | Subtitles selection | components/HeroPlayer.tsx:996 |
| Movies | Playback speed | components/HeroPlayer.tsx:1035 |
| Movies | Skip intro | components/HeroPlayer.tsx:878 |
| Movies | Autoplay | components/HeroPlayer.tsx:1254 |
| Movies | Watch party | components/WatchPartyPanel.tsx |
| Movies | Download direct stream | components/HeroPlayer.tsx:1209 |
| Movies | Download history | components/DownloadPanel.tsx |
| Movies | Download history search | components/DownloadPanel.tsx:65 |
| Movies | Video brightness | lib/video-settings.ts:1-3 |
| Movies | Video contrast | lib/video-settings.ts:1-3 |
| Movies | Video saturation | lib/video-settings.ts:1-3 |
| Movies | Video warmth | lib/video-settings.ts:1-3 |
| Account | Local favorites | lib/store.tsx:228 |
| Account | Local watch history | lib/store.tsx:231 |
| Account | Recent searches | lib/store.tsx:240 |
| Account | Local profile | lib/store.tsx:219 |
| Books | Standard Ebooks search | lib/novel.ts:237-247 |
| Books | Book chapter retrieval | lib/novel.ts:384 |
| Books | Reader | app/novel/page.tsx |
| Books | Reader TTS | app/novel/page.tsx |
| Books | Book favorites | app/novel/page.tsx |
| Images | Image gallery | app/images/page.tsx |
| Images | Multiple image sources | lib/imageSources.ts:155-164 |
| Images | Image deduplication | lib/imageSources.ts:171 |
| Music | Music page | app/music/page.tsx |
| Music | YouTube metadata resolution | app/api/yt-resolve/route.ts:16-31 |
| Music | Track list | app/music/page.tsx |
| Music | Shuffle | app/music/page.tsx |
| Ranking | Anime catalogue and scores | app/ranking/page.tsx:85-98 |
| Ranking | Poster fallback | app/ranking/page.tsx:98 |
| Ranking | Live/cache/snapshot | app/api/anime-ranking/route.ts:12-27 |
| Ranking | Filter list | app/ranking/page.tsx:145 |
| Accessibility | Reduce-motion preference | lib/store.tsx:24 |
| Accessibility | Vietnamese document language | app/layout.tsx:12 |
