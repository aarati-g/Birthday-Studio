import { useEffect, useState, type TouchEvent } from 'react';
import {
  Camera,
  ChevronLeft,
  ChevronRight,
  Expand,
  Pause,
  Play,
  X,
} from 'lucide-react';
import { useScrollReveal } from '../../hooks/useScrollReveal';
import type { SurpriseLanguage } from '../../types/api';
import type { PhotoMemoryItem } from '../../types/experience';
import { isSafeHttpUrl } from '../../utils/musicEmbed';
import { getExperienceStrings } from '../../utils/occasionCopy';
import { Badge } from '../ui/Badge';
import { Button } from '../ui/Button';
import styles from './PhotoGallerySection.module.css';

interface PhotoGallerySectionProps {
  id: string;
  introNote?: string;
  photos: PhotoMemoryItem[];
  language?: SurpriseLanguage;
}

export function PhotoGallerySection({
  id,
  introNote,
  photos,
  language = 'en',
}: PhotoGallerySectionProps) {
  const strings = getExperienceStrings(language);
  const validPhotos = photos.filter((p) => isSafeHttpUrl(p.url));
  const { ref, isVisible } = useScrollReveal<HTMLElement>();

  const [lightboxIndex, setLightboxIndex] = useState<number | null>(null);
  const [isSlideshow, setIsSlideshow] = useState(false);
  const [touchStartX, setTouchStartX] = useState<number | null>(null);

  useEffect(() => {
    if (lightboxIndex === null) return;
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        setLightboxIndex(null);
        setIsSlideshow(false);
      } else if (event.key === 'ArrowRight') {
        setLightboxIndex((curr) =>
          curr === null ? null : (curr + 1) % validPhotos.length
        );
      } else if (event.key === 'ArrowLeft') {
        setLightboxIndex((curr) =>
          curr === null
            ? null
            : (curr - 1 + validPhotos.length) % validPhotos.length
        );
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [lightboxIndex, validPhotos.length]);

  useEffect(() => {
    if (!isSlideshow || lightboxIndex === null || validPhotos.length <= 1) {
      return;
    }
    const timer = window.setInterval(() => {
      setLightboxIndex((curr) =>
        curr === null ? 0 : (curr + 1) % validPhotos.length
      );
    }, 3600);
    return () => window.clearInterval(timer);
  }, [isSlideshow, lightboxIndex, validPhotos.length]);

  if (validPhotos.length === 0 && !introNote?.trim()) {
    return null;
  }

  function handleTouchStart(event: TouchEvent) {
    setTouchStartX(event.changedTouches[0]?.clientX ?? null);
  }

  function handleTouchEnd(event: TouchEvent) {
    if (touchStartX === null || validPhotos.length <= 1 || lightboxIndex === null) {
      return;
    }
    const endX = event.changedTouches[0]?.clientX ?? touchStartX;
    const delta = endX - touchStartX;
    if (Math.abs(delta) > 40) {
      if (delta < 0) {
        setLightboxIndex((lightboxIndex + 1) % validPhotos.length);
      } else {
        setLightboxIndex((lightboxIndex - 1 + validPhotos.length) % validPhotos.length);
      }
    }
    setTouchStartX(null);
  }

  const activePhoto =
    lightboxIndex !== null ? validPhotos[lightboxIndex] ?? null : null;

  return (
    <section
      id={id}
      ref={ref}
      className={`${styles.section} ${isVisible ? styles.visible : ''}`}
      aria-labelledby={`${id}-heading`}
    >
      <div className={styles.header}>
        <Badge tone="pink">
          <Camera size={14} />
          <span>{strings.photosBadge}</span>
        </Badge>
        <h2 id={`${id}-heading`} className={styles.heading}>
          {strings.photosHeading}
        </h2>
        {introNote?.trim() && <p className={styles.introNote}>{introNote}</p>}
        {validPhotos.length > 1 && (
          <div className={styles.toolbar}>
            <Button
              variant="secondary"
              size="sm"
              icon={<Play size={14} />}
              onClick={() => {
                setLightboxIndex(0);
                setIsSlideshow(true);
              }}
            >
              {strings.startSlideshow}
            </Button>
          </div>
        )}
      </div>

      {validPhotos.length > 0 && (
        <div className={styles.galleryGrid}>
          {validPhotos.map((photo, index) => {
            const sizeClass =
              index % 5 === 0 ? styles.polaroidFeatured : styles.polaroidRegular;
            const tiltClass =
              index % 3 === 0
                ? styles.tiltLeft
                : index % 3 === 1
                  ? styles.tiltRight
                  : styles.tiltSoft;

            return (
              <button
                key={photo.id}
                type="button"
                className={`${styles.polaroidBtn} ${sizeClass} ${tiltClass}`}
                onClick={() => {
                  setIsSlideshow(false);
                  setLightboxIndex(index);
                }}
                aria-label={`View photo: ${photo.caption || `Memory ${index + 1}`}`}
              >
                <span className={styles.tape} aria-hidden="true" />
                <div className={styles.imageFrame}>
                  <img
                    src={photo.url}
                    alt={photo.caption || `Surprise memory ${index + 1}`}
                    loading="lazy"
                    className={styles.image}
                  />
                  <span className={styles.expandChip} aria-hidden="true">
                    <Expand size={14} />
                  </span>
                </div>
                <div className={styles.captionWrap}>
                  <p className={styles.caption}>
                    {photo.caption || 'A favorite moment'}
                  </p>
                  {photo.dateLabel && (
                    <span className={styles.dateLabel}>{photo.dateLabel}</span>
                  )}
                </div>
              </button>
            );
          })}
        </div>
      )}

      {activePhoto && lightboxIndex !== null && (
        <div
          className={styles.lightboxBackdrop}
          role="dialog"
          aria-modal="true"
          aria-label="Expanded photo viewer"
          onClick={(e) => {
            if (e.target === e.currentTarget) {
              setLightboxIndex(null);
              setIsSlideshow(false);
            }
          }}
          onTouchStart={handleTouchStart}
          onTouchEnd={handleTouchEnd}
        >
          <div className={styles.lightboxCard}>
            <div className={styles.lightboxTop}>
              <span className={styles.counter}>
                {lightboxIndex + 1} / {validPhotos.length}
              </span>
              <div className={styles.lightboxControls}>
                {validPhotos.length > 1 && (
                  <Button
                    variant="ghost"
                    size="sm"
                    icon={isSlideshow ? <Pause size={14} /> : <Play size={14} />}
                    onClick={() => setIsSlideshow((prev) => !prev)}
                  >
                    {isSlideshow ? 'Pause' : 'Slideshow'}
                  </Button>
                )}
                <button
                  type="button"
                  className={styles.closeBtn}
                  onClick={() => {
                    setLightboxIndex(null);
                    setIsSlideshow(false);
                  }}
                  aria-label="Close photo viewer"
                >
                  <X size={18} />
                </button>
              </div>
            </div>

            <div className={styles.lightboxStage}>
              {validPhotos.length > 1 && (
                <button
                  type="button"
                  className={`${styles.navArrow} ${styles.navPrev}`}
                  onClick={() =>
                    setLightboxIndex(
                      (lightboxIndex - 1 + validPhotos.length) % validPhotos.length
                    )
                  }
                  aria-label="Previous photo"
                >
                  <ChevronLeft size={22} />
                </button>
              )}

              <img
                src={activePhoto.url}
                alt={activePhoto.caption || `Memory ${lightboxIndex + 1}`}
                className={styles.lightboxImg}
              />

              {validPhotos.length > 1 && (
                <button
                  type="button"
                  className={`${styles.navArrow} ${styles.navNext}`}
                  onClick={() =>
                    setLightboxIndex((lightboxIndex + 1) % validPhotos.length)
                  }
                  aria-label="Next photo"
                >
                  <ChevronRight size={22} />
                </button>
              )}
            </div>

            {(activePhoto.caption || activePhoto.dateLabel) && (
              <div className={styles.lightboxCaption}>
                {activePhoto.caption && <p>{activePhoto.caption}</p>}
                {activePhoto.dateLabel && <span>{activePhoto.dateLabel}</span>}
              </div>
            )}
          </div>
        </div>
      )}
    </section>
  );
}
