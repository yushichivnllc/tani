/** A remote iframe cannot be controlled by Tani. Prefer a supplied direct stream. */
export function shouldUseEmbed(episode: { link_embed?: string; link_m3u8?: string } | null | undefined, forceEmbed: boolean): boolean {
  return Boolean(episode?.link_embed && (forceEmbed || !episode.link_m3u8));
}
