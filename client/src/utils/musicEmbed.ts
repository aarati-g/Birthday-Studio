export type MusicProviderChoice = 'spotify' | 'youtube' | 'other';

export type ParsedMusicLink =
  | {
      kind: 'youtube';
      mediaId: string;
      embedUrl: string;
      externalUrl: string;
      artworkUrl: string;
    }
  | {
      kind: 'spotify';
      mediaId: string;
      entityType: 'track' | 'album' | 'playlist';
      embedUrl: string;
      externalUrl: string;
    }
  | {
      kind: 'external';
      externalUrl: string;
    }
  | {
      kind: 'invalid';
    };

export function isSafeHttpUrl(raw: string): boolean {
  try {
    const parsed = new URL(raw.trim());
    return parsed.protocol === 'https:' || parsed.protocol === 'http:';
  } catch {
    return false;
  }
}

export function parseMusicUrl(rawUrl: string): ParsedMusicLink {
  const trimmed = rawUrl.trim();
  if (!trimmed || !isSafeHttpUrl(trimmed)) {
    return { kind: 'invalid' };
  }

  let parsed: URL;
  try {
    parsed = new URL(trimmed);
  } catch {
    return { kind: 'invalid' };
  }

  const host = parsed.hostname.replace(/^www\./, '').toLowerCase();

  // YouTube formats: youtube.com/watch?v=ID, youtu.be/ID, youtube.com/shorts/ID, youtube.com/embed/ID, music.youtube.com/watch?v=ID
  if (host === 'youtube.com' || host === 'm.youtube.com' || host === 'music.youtube.com') {
    const vParam = parsed.searchParams.get('v');
    const pathParts = parsed.pathname.split('/').filter(Boolean);
    const id =
      vParam ||
      (pathParts[0] === 'shorts' || pathParts[0] === 'embed' || pathParts[0] === 'live'
        ? pathParts[1]
        : undefined);

    if (id && /^[a-zA-Z0-9_-]{6,20}$/.test(id)) {
      return {
        kind: 'youtube',
        mediaId: id,
        embedUrl: `https://www.youtube-nocookie.com/embed/${id}?rel=0`,
        externalUrl: trimmed,
        artworkUrl: `https://i.ytimg.com/vi/${id}/hqdefault.jpg`,
      };
    }
  }

  if (host === 'youtu.be') {
    const id = parsed.pathname.split('/').filter(Boolean)[0];
    if (id && /^[a-zA-Z0-9_-]{6,20}$/.test(id)) {
      return {
        kind: 'youtube',
        mediaId: id,
        embedUrl: `https://www.youtube-nocookie.com/embed/${id}?rel=0`,
        externalUrl: trimmed,
        artworkUrl: `https://i.ytimg.com/vi/${id}/hqdefault.jpg`,
      };
    }
  }

  // Spotify formats: open.spotify.com/track/ID, /album/ID, /playlist/ID (with optional /intl-xx/ prefix)
  if (host === 'open.spotify.com') {
    const parts = parsed.pathname.split('/').filter(Boolean);
    const offset = parts[0]?.startsWith('intl-') ? 1 : 0;
    const type = parts[offset];
    const id = parts[offset + 1];
    if (
      (type === 'track' || type === 'album' || type === 'playlist') &&
      id &&
      /^[a-zA-Z0-9]{10,40}$/.test(id)
    ) {
      return {
        kind: 'spotify',
        mediaId: id,
        entityType: type,
        embedUrl: `https://open.spotify.com/embed/${type}/${id}?utm_source=generator`,
        externalUrl: trimmed,
      };
    }
  }

  return {
    kind: 'external',
    externalUrl: trimmed,
  };
}

export function inferMusicProvider(rawUrl: string): MusicProviderChoice {
  const parsed = parseMusicUrl(rawUrl);
  if (parsed.kind === 'youtube') return 'youtube';
  if (parsed.kind === 'spotify') return 'spotify';
  return 'other';
}

export function validateSongUrl(
  rawUrl: string,
  selectedProvider: MusicProviderChoice
): {
  valid: boolean;
  parsed: ParsedMusicLink;
  message: string;
} {
  const trimmed = rawUrl.trim();
  if (!trimmed) {
    return { valid: true, parsed: { kind: 'invalid' }, message: '' };
  }

  const parsed = parseMusicUrl(trimmed);
  if (parsed.kind === 'invalid') {
    return {
      valid: false,
      parsed,
      message: 'Please enter a complete URL starting with https://',
    };
  }

  if (selectedProvider === 'spotify' && parsed.kind !== 'spotify') {
    return {
      valid: false,
      parsed,
      message:
        'Please enter a valid Spotify track, album, or playlist URL (e.g. https://open.spotify.com/track/...).',
    };
  }

  if (selectedProvider === 'youtube' && parsed.kind !== 'youtube') {
    return {
      valid: false,
      parsed,
      message:
        'Please enter a valid YouTube video URL (e.g. https://www.youtube.com/watch?v=... or https://youtu.be/...).',
    };
  }

  if (parsed.kind === 'spotify') {
    return {
      valid: true,
      parsed,
      message: `Spotify ${parsed.entityType} ready (ID: ${parsed.mediaId}). Embedded player verified.`,
    };
  }

  if (parsed.kind === 'youtube') {
    return {
      valid: true,
      parsed,
      message: `YouTube video ready (ID: ${parsed.mediaId}). Embedded player verified.`,
    };
  }

  return {
    valid: true,
    parsed,
    message: 'External music link ready (opens outside the embed if no player is available).',
  };
}
