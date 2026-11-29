import { useState } from 'react';
import { Disc3, ExternalLink, EyeOff, Music, Play } from 'lucide-react';
import { useScrollReveal } from '../../hooks/useScrollReveal';
import type { SurpriseLanguage } from '../../types/api';
import { isSafeHttpUrl, parseMusicUrl } from '../../utils/musicEmbed';
import { getExperienceStrings } from '../../utils/occasionCopy';
import { Badge } from '../ui/Badge';
import { Button } from '../ui/Button';
import styles from './DedicatedSongSection.module.css';

interface DedicatedSongSectionProps {
  id: string;
  songTitle: string;
  artist?: string;
  coverUrl?: string;
  musicUrl?: string;
  dedicationNote?: string;
  language?: SurpriseLanguage;
}

export function DedicatedSongSection({
  id,
  songTitle,
  artist,
  coverUrl,
  musicUrl,
  dedicationNote,
  language = 'en',
}: DedicatedSongSectionProps) {
  const { ref, isVisible } = useScrollReveal<HTMLElement>();
  const [playerActive, setPlayerActive] = useState(false);
  const strings = getExperienceStrings(language);

  if (!songTitle.trim() && !dedicationNote?.trim() && !musicUrl?.trim()) {
    return null;
  }

  const parsedLink = parseMusicUrl(musicUrl ?? '');
  const hasEmbed = parsedLink.kind === 'youtube' || parsedLink.kind === 'spotify';
  const effectiveArtwork =
    coverUrl && isSafeHttpUrl(coverUrl)
      ? coverUrl
      : parsedLink.kind === 'youtube'
        ? parsedLink.artworkUrl
        : undefined;
  const providerLabel =
    parsedLink.kind === 'spotify'
      ? 'Spotify'
      : parsedLink.kind === 'youtube'
        ? 'YouTube'
        : 'Original Provider';

  return (
    <section
      id={id}
      ref={ref}
      className={`${styles.section} ${isVisible ? styles.visible : ''}`}
      aria-labelledby={`${id}-heading`}
    >
      <div className={styles.card}>
        <div className={styles.visualRow}>
          <div
            className={`${styles.vinylWrap} ${playerActive ? styles.vinylSpinning : ''}`}
            aria-hidden={!effectiveArtwork}
          >
            {effectiveArtwork ? (
              <img
                src={effectiveArtwork}
                alt={`${songTitle || 'Dedicated song'} artwork`}
                loading="lazy"
                className={styles.coverImg}
              />
            ) : (
              <div className={styles.vinylDisc}>
                <Disc3 size={44} />
              </div>
            )}
          </div>

          <div className={styles.info}>
            <Badge tone="lavender">
              <Music size={13} />
              <span>{strings.songBadge}</span>
            </Badge>
            <h2 id={`${id}-heading`} className={styles.songTitle}>
              {songTitle.trim() || strings.songDefaultTitle}
            </h2>
            {artist?.trim() && (
              <p className={styles.artist}>
                {strings.songByPrefix} {artist.trim()}
              </p>
            )}
            {dedicationNote?.trim() && (
              <p className={styles.note}>{dedicationNote.trim()}</p>
            )}

            <div className={styles.controls}>
              {hasEmbed && (
                <Button
                  variant="primary"
                  size="md"
                  icon={playerActive ? <EyeOff size={16} /> : <Play size={16} />}
                  onClick={() => setPlayerActive((prev) => !prev)}
                  aria-expanded={playerActive}
                >
                  {playerActive ? strings.hidePlayerBtn : strings.playSongBtn}
                </Button>
              )}

              {parsedLink.kind !== 'invalid' && (
                <a
                  href={parsedLink.externalUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                >
                  <Button
                    variant={hasEmbed ? 'ghost' : 'primary'}
                    size="md"
                    icon={<ExternalLink size={16} />}
                  >
                    {parsedLink.kind === 'spotify'
                      ? strings.openSpotifyBtn
                      : parsedLink.kind === 'youtube'
                        ? strings.openYoutubeBtn
                        : strings.listenExternalBtn}
                  </Button>
                </a>
              )}
            </div>

            {musicUrl?.trim() && parsedLink.kind === 'invalid' && (
              <p className={styles.unavailableMsg}>{strings.songInvalidMsg}</p>
            )}
          </div>
        </div>

        {playerActive && hasEmbed && (
          <div className={styles.playerArea}>
            <div className={styles.embedFrameWrap}>
              <iframe
                title={`${songTitle || 'Dedicated Song'} player`}
                src={parsedLink.embedUrl}
                className={
                  parsedLink.kind === 'spotify'
                    ? styles.spotifyIframe
                    : styles.youtubeIframe
                }
                referrerPolicy="strict-origin-when-cross-origin"
                allow="accelerometer; autoplay; clipboard-write; encrypted-media; fullscreen; gyroscope; picture-in-picture; web-share"
                allowFullScreen
                loading="lazy"
              />
            </div>
            <p className={styles.fallbackHint}>
              {strings.songFallbackHint(providerLabel)}
            </p>
          </div>
        )}
      </div>
    </section>
  );
}
