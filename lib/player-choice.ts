/** A remote iframe cannot be controlled by Tani. Prefer a supplied direct stream. */
export function shouldUseEmbed(episode: { link_embed?: string; link_m3u8?: string } | null | undefined, forceEmbed: boolean): boolean {
  return Boolean(episode?.link_embed && (forceEmbed || !episode.link_m3u8));
}

type PlayerServer = { server_name: string; is_ai?: boolean; server_data: { name: string; link_m3u8?: string }[] };

/** Prefer a direct stream for the same episode and language variant on initial load only. */
export function findPreferredDirectServer(servers: PlayerServer[], serverIndex: number, episodeIndex: number): { serverIndex: number; episodeIndex: number } {
  const current = servers[serverIndex];
  const episode = current?.server_data[episodeIndex];
  if (!current || !episode || episode.link_m3u8) return { serverIndex, episodeIndex };
  const language = (name: string) => name.trim().toLowerCase().replace(/[\s#._-]*\d+\s*$/, '').trim();
  const variant = language(current.server_name);
  if (!variant) return { serverIndex, episodeIndex };
  for (let i = 0; i < servers.length; i++) {
    if (language(servers[i].server_name) !== variant || Boolean(servers[i].is_ai) !== Boolean(current.is_ai)) continue;
    const match = servers[i].server_data.findIndex(item => item.name === episode.name && Boolean(item.link_m3u8));
    if (match !== -1) return { serverIndex: i, episodeIndex: match };
  }
  return { serverIndex, episodeIndex };
}
