export const VIDEO_FILTER_DEFAULTS = { brightness: 100, contrast: 100, saturation: 100, warmth: 0 } as const;
export type VideoFilters = { [K in keyof typeof VIDEO_FILTER_DEFAULTS]: number };
export const VIDEO_FILTER_LIMITS: Record<keyof VideoFilters, { min: number; max: number }> = {
  brightness: { min: 50, max: 150 }, contrast: { min: 50, max: 150 },
  saturation: { min: 0, max: 200 }, warmth: { min: 0, max: 100 },
};
export function normalizeVideoFilters(value: unknown): VideoFilters {
  const input = value && typeof value === 'object' ? value as Record<string, unknown> : {};
  return Object.fromEntries(Object.entries(VIDEO_FILTER_DEFAULTS).map(([key, fallback]) => {
    const n = input[key];
    const limits = VIDEO_FILTER_LIMITS[key as keyof VideoFilters];
    return [key, typeof n === 'number' && Number.isFinite(n) ? Math.round(Math.min(limits.max, Math.max(limits.min, n))) : fallback];
  })) as VideoFilters;
}
export function videoFilterCss(value: VideoFilters): string {
  const v = normalizeVideoFilters(value);
  return `brightness(${v.brightness}%) contrast(${v.contrast}%) saturate(${v.saturation}%) sepia(${v.warmth}%)`;
}
export function readVideoFilters(storage: Pick<Storage, 'getItem'>): VideoFilters {
  try { return normalizeVideoFilters(JSON.parse(storage.getItem('tanime_video_filters') || 'null')); }
  catch { return { ...VIDEO_FILTER_DEFAULTS }; }
}
