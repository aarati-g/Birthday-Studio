import { act, render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter } from 'react-router-dom';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { AppRoutes } from '../App';
import { AuthProvider } from '../context/AuthContext';
import { parseMusicUrl, validateSongUrl } from '../utils/musicEmbed';

function renderAt(route: string) {
  return render(
    <MemoryRouter initialEntries={[route]}>
      <AuthProvider>
        <AppRoutes />
      </AuthProvider>
    </MemoryRouter>
  );
}

const FULL_PUBLISHED_SURPRISE = {
  slug: 'maya-turns-25-abc',
  title: 'Twenty-Five & Thriving',
  recipientName: 'Maya',
  relationship: 'Best Friend',
  occasion: 'Birthday',
  customOccasion: null,
  surpriseDate: '2026-12-20',
  birthdayDate: '2026-12-20',
  personalIntro: 'Line one of my personal birthday note.\nLine two with heartfelt love.',
  themePreset: 'pastel-pop',
  isPreview: false,
  sections: [
    {
      sectionKey: 'photo_memories',
      title: 'Photo Memories',
      sortOrder: 1,
      isCompleted: true,
      content: {
        introNote: 'Our favorite snapshots together',
        photos: [
          {
            id: 'p1',
            url: 'https://example.com/photos/pier.jpg',
            caption: 'Sunset at the pier',
            dateLabel: 'Aug 2024',
          },
          {
            id: 'p2',
            url: 'https://example.com/photos/coffee.jpg',
            caption: 'Iced matcha morning',
            dateLabel: 'Oct 2025',
          },
        ],
      },
    },
    {
      sectionKey: 'captions_moments',
      title: 'Captions & Memorable Moments',
      sortOrder: 2,
      isCompleted: true,
      content: {
        moments: [
          {
            id: 'm1',
            title: 'Midnight Pancakes',
            dateLabel: 'June 2024',
            caption: 'We laughed for two hours straight at the diner.',
            photoUrl: 'https://example.com/photos/diner.jpg',
          },
        ],
      },
    },
    {
      sectionKey: 'inside_jokes',
      title: 'Inside Jokes & Funny Incidents',
      sortOrder: 3,
      isCompleted: true,
      content: {
        jokes: [
          {
            id: 'j1',
            punchline: 'Turn left into the cornfield',
            backstory: 'Still our best wrong turn ever.',
            nickname: 'Captain GPS',
          },
        ],
      },
    },
    {
      sectionKey: 'friendship_facts',
      title: 'Friendship Facts & Interactive Q&A',
      sortOrder: 4,
      isCompleted: true,
      content: {
        facts: ['6 years of Friday coffee runs'],
        appreciationNote: 'Thank you for always listening without judgement.',
        questions: [
          {
            id: 'q1',
            question: 'What did we order every Friday?',
            answer: 'Curly fries and iced tea',
            hint: 'In a red basket',
          },
        ],
      },
    },
    {
      sectionKey: 'dedicated_song',
      title: 'Dedicated Song & Music Link',
      sortOrder: 5,
      isCompleted: true,
      content: {
        songTitle: 'Golden Hour',
        artist: 'JVKE',
        musicUrl: 'https://open.spotify.com/track/5odlY52u43F5BjByhxg4wg',
        dedicationNote: 'Played on every road trip.',
      },
    },
    {
      sectionKey: 'secret_message',
      title: 'Final Secret Message',
      sortOrder: 6,
      isCompleted: true,
      content: {
        unlockPrompt: 'One last thing, just for you...',
        message: 'Top secret heartfelt birthday letter!',
        senderSignature: 'With love, Jordan',
      },
    },
  ],
};

describe('Music embed URL parser', () => {
  it('parses YouTube, Spotify, external, and unsafe URLs accurately', () => {
    expect(parseMusicUrl('https://www.youtube.com/watch?v=dQw4w9WgXcQ')).toEqual({
      kind: 'youtube',
      mediaId: 'dQw4w9WgXcQ',
      embedUrl: 'https://www.youtube-nocookie.com/embed/dQw4w9WgXcQ?rel=0',
      externalUrl: 'https://www.youtube.com/watch?v=dQw4w9WgXcQ',
      artworkUrl: 'https://i.ytimg.com/vi/dQw4w9WgXcQ/hqdefault.jpg',
    });

    expect(parseMusicUrl('https://youtu.be/dQw4w9WgXcQ')).toEqual({
      kind: 'youtube',
      mediaId: 'dQw4w9WgXcQ',
      embedUrl: 'https://www.youtube-nocookie.com/embed/dQw4w9WgXcQ?rel=0',
      externalUrl: 'https://youtu.be/dQw4w9WgXcQ',
      artworkUrl: 'https://i.ytimg.com/vi/dQw4w9WgXcQ/hqdefault.jpg',
    });

    expect(
      parseMusicUrl('https://open.spotify.com/track/5odlY52u43F5BjByhxg4wg')
    ).toEqual({
      kind: 'spotify',
      mediaId: '5odlY52u43F5BjByhxg4wg',
      entityType: 'track',
      embedUrl:
        'https://open.spotify.com/embed/track/5odlY52u43F5BjByhxg4wg?utm_source=generator',
      externalUrl: 'https://open.spotify.com/track/5odlY52u43F5BjByhxg4wg',
    });

    expect(
      validateSongUrl('https://www.youtube.com/watch?v=dQw4w9WgXcQ', 'spotify').valid
    ).toBe(false);
    expect(
      validateSongUrl('https://www.youtube.com/watch?v=dQw4w9WgXcQ', 'youtube').valid
    ).toBe(true);

    expect(parseMusicUrl('javascript:alert(1)')).toEqual({ kind: 'invalid' });
  });
});

describe('Recipient Birthday Experience', () => {
  afterEach(() => {
    window.localStorage.clear();
    vi.restoreAllMocks();
    vi.useRealTimers();
  });

  it('walks through all interactive chapters of a published surprise', async () => {
    vi.stubGlobal(
      'fetch',
      vi.fn(async (input: RequestInfo | URL) => {
        const url = typeof input === 'string' ? input : input.toString();
        if (url.includes('/api/public/surprises/maya-turns-25-abc')) {
          return new Response(JSON.stringify({ surprise: FULL_PUBLISHED_SURPRISE }), {
            status: 200,
            headers: { 'Content-Type': 'application/json' },
          });
        }
        return new Response('{}', { status: 404 });
      })
    );

    window.scrollTo = vi.fn();
    const user = userEvent.setup();

    renderAt('/s/maya-turns-25-abc');

    // 1. Welcome screen appears first; secret message is NOT exposed
    expect(await screen.findByRole('heading', { name: 'Maya' })).toBeInTheDocument();
    expect(
      screen.queryByText('Top secret heartfelt birthday letter!')
    ).not.toBeInTheDocument();

    // Open the surprise
    await user.click(screen.getByRole('button', { name: /open your surprise/i }));

    // 2. Celebration + Progress Bar
    expect(
      await screen.findByRole('heading', { name: 'Twenty-Five & Thriving' })
    ).toBeInTheDocument();
    expect(screen.getByRole('navigation', { name: /surprise story progress/i })).toBeInTheDocument();

    // 3. Photo Gallery + Lightbox interaction
    expect(screen.getByText('Sunset at the pier')).toBeInTheDocument();
    await user.click(screen.getByRole('button', { name: /view photo: sunset at the pier/i }));
    expect(await screen.findByRole('dialog', { name: /expanded photo viewer/i })).toBeInTheDocument();
    await user.click(screen.getByRole('button', { name: /next photo/i }));
    expect(screen.getByText('2 / 2')).toBeInTheDocument();
    await user.click(screen.getByRole('button', { name: /close photo viewer/i }));

    // 4. Timeline & 5. Inside Jokes
    expect(screen.getByText('Midnight Pancakes')).toBeInTheDocument();
    expect(screen.getByText(/@Captain GPS/i)).toBeInTheDocument();
    expect(screen.getByText(/Turn left into the cornfield/)).toBeInTheDocument();

    // 6. Friendship Facts & Interactive Q&A
    expect(screen.getByText('6 years of Friday coffee runs')).toBeInTheDocument();
    expect(screen.getByText('0 of 1 memory unlocked')).toBeInTheDocument();
    await user.click(screen.getByRole('button', { name: /reveal answer/i }));
    expect(screen.getByText('1 of 1 memory unlocked')).toBeInTheDocument();
    expect(screen.getByText('Curly fries and iced tea')).toBeInTheDocument();

    // 7. Dedicated Song (no iframe autoplay before clicking Play)
    expect(screen.queryByTitle(/golden hour player/i)).not.toBeInTheDocument();
    await user.click(screen.getByRole('button', { name: /play song/i }));
    expect(screen.getByTitle(/golden hour player/i)).toHaveAttribute(
      'src',
      'https://open.spotify.com/embed/track/5odlY52u43F5BjByhxg4wg?utm_source=generator'
    );

    // 8. Personal Birthday Message
    expect(screen.getByText(/Line one of my personal birthday note\./)).toBeInTheDocument();

    // 9. Secret Letter Reveal (hidden in DOM until envelope is opened!)
    expect(
      screen.queryByText('Top secret heartfelt birthday letter!')
    ).not.toBeInTheDocument();
    await user.click(screen.getByRole('button', { name: /open secret letter/i }));

    await waitFor(
      () => {
        expect(
          screen.getByText('Top secret heartfelt birthday letter!')
        ).toBeInTheDocument();
      },
      { timeout: 1500 }
    );
    expect(screen.getByText('With love, Jordan')).toBeInTheDocument();

    // 10. Final Celebration & Restart back to Welcome Screen
    await user.click(screen.getByRole('button', { name: /replay surprise/i }));
    expect(
      await screen.findByRole('button', { name: /open your surprise/i })
    ).toBeInTheDocument();
  });

  it('supports owner preview mode with desktop/mobile toggle and shows error for unavailable drafts', async () => {
    window.localStorage.setItem('birthday_studio_jwt', 'mock-token');
    window.scrollTo = vi.fn();

    vi.stubGlobal(
      'fetch',
      vi.fn(async (input: RequestInfo | URL) => {
        const url = typeof input === 'string' ? input : input.toString();
        if (url.endsWith('/api/auth/me')) {
          return new Response(
            JSON.stringify({
              user: {
                id: 'u1',
                name: 'Jordan',
                email: 'jordan@example.com',
                createdAt: '2026-11-29T00:00:00.000Z',
              },
            }),
            { status: 200, headers: { 'Content-Type': 'application/json' } }
          );
        }
        if (url.endsWith('/api/surprises/s1/preview')) {
          return new Response(
            JSON.stringify({
              surprise: { ...FULL_PUBLISHED_SURPRISE, isPreview: true },
            }),
            { status: 200, headers: { 'Content-Type': 'application/json' } }
          );
        }
        if (url.includes('/api/public/surprises/draft-slug')) {
          return new Response(
            JSON.stringify({
              error: {
                code: 'SURPRISE_NOT_AVAILABLE',
                message: 'This birthday surprise could not be found or is not published yet.',
              },
            }),
            { status: 404, headers: { 'Content-Type': 'application/json' } }
          );
        }
        return new Response('{}', { status: 404 });
      })
    );

    const user = userEvent.setup();
    renderAt('/surprises/s1/preview');

    expect(await screen.findByText(/recipient preview/i)).toBeInTheDocument();
    const mobileBtn = screen.getByRole('button', { name: /mobile/i });
    await act(async () => {
      await user.click(mobileBtn);
    });
    expect(screen.getByRole('link', { name: /back to editor/i })).toHaveAttribute(
      'href',
      '/surprises/s1/edit'
    );

    // Public draft route returns clear unavailable message
    renderAt('/s/draft-slug');
    expect(
      await screen.findByText(
        /this birthday surprise could not be found or is not published yet\./i
      )
    ).toBeInTheDocument();
  });

  it('adapts wording cleanly for a Just Because surprise without birthday copy', async () => {
    window.scrollTo = vi.fn();
    vi.stubGlobal(
      'fetch',
      vi.fn(async (input: RequestInfo | URL) => {
        const url = typeof input === 'string' ? input : input.toString();
        if (url.includes('/api/public/surprises/mom-thank-you')) {
          return new Response(
            JSON.stringify({
              surprise: {
                ...FULL_PUBLISHED_SURPRISE,
                slug: 'mom-thank-you',
                title: 'Just Because You Mean Everything',
                recipientName: 'Mom',
                relationship: 'Parent',
                occasion: 'Just Because',
                customOccasion: null,
                surpriseDate: null,
                birthdayDate: '',
                personalIntro: 'Thank you for always being there for me.',
              },
            }),
            { status: 200, headers: { 'Content-Type': 'application/json' } }
          );
        }
        return new Response('{}', { status: 404 });
      })
    );

    const user = userEvent.setup();
    renderAt('/s/mom-thank-you');

    expect(
      await screen.findByText(/made with endless love and gratitude for/i)
    ).toBeInTheDocument();
    expect(screen.queryByText(/happy birthday/i)).not.toBeInTheDocument();

    await user.click(screen.getByRole('button', { name: /open your surprise/i }));
    expect(await screen.findByText(/thank you, mom/i)).toBeInTheDocument();
    expect(screen.getByText(/with all my love, mom/i)).toBeInTheDocument();
    expect(screen.queryByText(/happy birthday/i)).not.toBeInTheDocument();
  });

  it('renders Hindi language, relationship themes, YouTube embed, and custom finale across scenarios', async () => {
    window.scrollTo = vi.fn();
    const scenarios = [
      {
        slug: 'mom-hi-jb',
        title: 'माँ के लिए एक ख़ास सरप्राइज़',
        recipientName: 'माँ',
        relationship: 'Parent',
        customRelationship: null,
        occasion: 'Just Because',
        customOccasion: null,
        language: 'hi',
        themePreset: 'warm-family',
        expectedTheme: 'warm-family',
        expectedAnim: 'floating-petals',
        expectedEffect: 'petals',
        finalMessage: 'माँ, आपका प्यार हमारी सबसे बड़ी ताक़त है। ❤️',
        musicUrl: 'https://www.youtube.com/watch?v=dQw4w9WgXcQ',
      },
      {
        slug: 'partner-hi-anniv',
        title: 'हमारी सालगिरह',
        recipientName: 'अर्जुन',
        relationship: 'Partner',
        customRelationship: null,
        occasion: 'Anniversary',
        customOccasion: null,
        language: 'hi',
        themePreset: 'romantic-red',
        expectedTheme: 'romantic-red',
        expectedAnim: 'floating-hearts',
        expectedEffect: 'hearts',
        finalMessage: null,
        musicUrl: 'https://open.spotify.com/track/5odlY52u43F5BjByhxg4wg',
      },
      {
        slug: 'family-en-appr',
        title: 'Always Grateful',
        recipientName: 'Uncle Raj',
        relationship: 'Family',
        customRelationship: null,
        occasion: 'Appreciation',
        customOccasion: null,
        language: 'en',
        themePreset: 'togetherness',
        expectedTheme: 'togetherness',
        expectedAnim: 'glow-stars',
        expectedEffect: 'petals',
        finalMessage: null,
        musicUrl: 'https://www.youtube.com/watch?v=dQw4w9WgXcQ',
      },
      {
        slug: 'custom-rel-occ',
        title: 'Golden Mentor Moment',
        recipientName: 'Dr. Nair',
        relationship: 'Custom',
        customRelationship: 'Mentor',
        occasion: 'Custom Occasion',
        customOccasion: 'Retirement Tribute',
        language: 'en',
        themePreset: 'sunshine-yellow',
        expectedTheme: 'sunshine-yellow',
        expectedAnim: 'stars-doodles',
        expectedEffect: 'sparkles',
        finalMessage: null,
        musicUrl: 'https://www.youtube.com/watch?v=dQw4w9WgXcQ',
      },
    ];

    vi.stubGlobal(
      'fetch',
      vi.fn(async (input: RequestInfo | URL) => {
        const url = typeof input === 'string' ? input : input.toString();
        const found = scenarios.find((sc) => url.includes(`/api/public/surprises/${sc.slug}`));
        if (found) {
          return new Response(
            JSON.stringify({
              surprise: {
                ...FULL_PUBLISHED_SURPRISE,
                slug: found.slug,
                title: found.title,
                recipientName: found.recipientName,
                relationship: found.relationship,
                customRelationship: found.customRelationship,
                occasion: found.occasion,
                customOccasion: found.customOccasion,
                language: found.language,
                themePreset: found.themePreset,
                finalMessage: found.finalMessage,
                sections: FULL_PUBLISHED_SURPRISE.sections.map((sec) =>
                  sec.sectionKey === 'dedicated_song'
                    ? {
                        ...sec,
                        content: {
                          ...sec.content,
                          musicUrl: found.musicUrl,
                        },
                      }
                    : sec
                ),
              },
            }),
            { status: 200, headers: { 'Content-Type': 'application/json' } }
          );
        }
        return new Response('{}', { status: 404 });
      })
    );

    const user = userEvent.setup();

    for (const sc of scenarios) {
      const { unmount } = renderAt(`/s/${sc.slug}`);
      expect(await screen.findByRole('heading', { name: sc.recipientName })).toBeInTheDocument();

      const shell = document.querySelector('[data-surprise-theme]');
      expect(shell).toHaveAttribute('data-surprise-theme', sc.expectedTheme);
      expect(shell).toHaveAttribute('data-surprise-language', sc.language);

      const bgLayer = document.querySelector('[data-animation-type]');
      expect(bgLayer).toHaveAttribute('data-animation-type', sc.expectedAnim);

      const openBtnName = sc.language === 'hi' ? /अपना सरप्राइज़ खोलें/i : /open your surprise/i;
      await user.click(screen.getByRole('button', { name: openBtnName }));

      const finaleEl = document.querySelector('[data-finale-effect]');
      expect(finaleEl).toHaveAttribute('data-finale-effect', sc.expectedEffect);

      if (sc.finalMessage) {
        expect(screen.getByText(sc.finalMessage)).toBeInTheDocument();
      }
      if (sc.customRelationship) {
        expect(screen.getByText(sc.customRelationship)).toBeInTheDocument();
      }
      if (sc.customOccasion) {
        expect(screen.getByText(sc.customOccasion)).toBeInTheDocument();
      }

      // Play YouTube/Spotify embed on button click
      const playBtnName = sc.language === 'hi' ? /गाना चलाएं/i : /play song/i;
      await user.click(screen.getByRole('button', { name: playBtnName }));
      expect(screen.getByTitle(/golden hour player/i)).toBeInTheDocument();

      unmount();
    }
  });
});
