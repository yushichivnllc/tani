export type InterfaceStyle = 'classic' | 'pixel' | 'spotlight' | 'winxp' | 'bluebyte' | 'neongrid';
export const INTERFACE_STYLE_KEY = 'tanime_interface_style';

export function readInterfaceStyle(storage: Pick<Storage, 'getItem'>): InterfaceStyle {
  try { const style = storage.getItem(INTERFACE_STYLE_KEY); return style === 'fresh' ? 'spotlight' : style === 'pixel' || style === 'spotlight' || style === 'winxp' || style === 'bluebyte' || style === 'neongrid' ? style : 'classic'; }
  catch { return 'classic'; }
}

export function applyInterfaceStyle(style: InterfaceStyle, root: Pick<Element, 'setAttribute' | 'removeAttribute'>, storage?: Pick<Storage, 'setItem'>): void {
  if (style !== 'classic') root.setAttribute('data-style', style);
  else root.removeAttribute('data-style');
  try { storage?.setItem(INTERFACE_STYLE_KEY, style); } catch { /* Style remains active in this session. */ }
}

export const DEFAULT_ACCENTS: Record<InterfaceStyle, string> = { classic: '#c6f432', pixel: '#ff7900', spotlight: '#ffca05', winxp: '#8b27d7', bluebyte: '#003b79', neongrid: '#d6ff00' };
export function readStyleAccent(style: InterfaceStyle, storage: Pick<Storage, 'getItem'>): string {
  try {
    const value = storage.getItem(style === 'classic' ? 'tanime_accent' : `tanime_accent_${style}`);
    return value && /^#[0-9a-f]{6}$/i.test(value) ? value : DEFAULT_ACCENTS[style];
  } catch { return DEFAULT_ACCENTS[style]; }
}
export function accentStorageKey(style: InterfaceStyle): string {
  return style === 'classic' ? 'tanime_accent' : `tanime_accent_${style}`;
}
