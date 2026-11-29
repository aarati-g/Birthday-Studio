import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter } from 'react-router-dom';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { AppRoutes } from '../App';
import { AuthProvider } from '../context/AuthContext';

function renderWithRoute(initialRoute: string) {
  return render(
    <MemoryRouter initialEntries={[initialRoute]}>
      <AuthProvider>
        <AppRoutes />
      </AuthProvider>
    </MemoryRouter>
  );
}

describe('Birthday Studio client flows', () => {
  afterEach(() => {
    window.localStorage.clear();
    vi.restoreAllMocks();
  });

  it('redirects unauthenticated users from /dashboard to /login', async () => {
    renderWithRoute('/dashboard');
    expect(await screen.findByRole('heading', { name: /log in to your studio/i })).toBeInTheDocument();
  });

  it('renders dashboard surprises and confirms deletion via modal', async () => {
    window.localStorage.setItem('birthday_studio_jwt', 'mock-token');

    const mockFetch = vi.fn(async (input: RequestInfo | URL, init?: RequestInit) => {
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

      if (url.endsWith('/api/surprises') && (!init?.method || init.method === 'GET')) {
        return new Response(
          JSON.stringify({
            surprises: [
              {
                id: 's1',
                slug: 'maya-123',
                title: 'Happy 25th Maya!',
                recipientName: 'Maya',
                relationship: 'Best Friend',
                birthdayDate: '2026-12-20',
                personalIntro: 'So grateful for every single adventure together.',
                status: 'draft',
                themePreset: 'pastel-pop',
                completedSections: 1,
                totalSections: 6,
                createdAt: '2026-11-29T00:00:00.000Z',
                updatedAt: '2026-11-29T00:00:00.000Z',
              },
            ],
          }),
          { status: 200, headers: { 'Content-Type': 'application/json' } }
        );
      }

      if (url.endsWith('/api/surprises/s1') && init?.method === 'DELETE') {
        return new Response(null, { status: 204 });
      }

      return new Response('{}', { status: 404 });
    });

    vi.stubGlobal('fetch', mockFetch);
    const user = userEvent.setup();

    renderWithRoute('/dashboard');

    expect(await screen.findByText(/welcome back, jordan!/i)).toBeInTheDocument();
    expect(await screen.findByText('Happy 25th Maya!')).toBeInTheDocument();
    expect(screen.getByText('Draft')).toBeInTheDocument();

    await user.click(screen.getByRole('button', { name: /delete happy 25th maya!/i }));
    expect(await screen.findByRole('dialog')).toBeInTheDocument();

    await user.click(screen.getByRole('button', { name: /yes, delete forever/i }));

    await waitFor(() => {
      expect(screen.queryByText('Happy 25th Maya!')).not.toBeInTheDocument();
    });
    expect(screen.getByText(/no surprises yet/i)).toBeInTheDocument();
  });

  it('validates and submits the Create Surprise form for Just Because without a date', async () => {
    window.localStorage.setItem('birthday_studio_jwt', 'mock-token');

    const mockFetch = vi.fn(async (input: RequestInfo | URL, init?: RequestInit) => {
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

      if (url.endsWith('/api/surprises') && init?.method === 'POST') {
        return new Response(
          JSON.stringify({
            surprise: {
              id: 'new-1',
              slug: 'sam-abc',
              title: 'Cheers to 30, Sam!',
              recipientName: 'Sam',
              relationship: 'Sibling',
              birthdayDate: '2026-12-30',
              personalIntro: 'Wishing you the brightest year ahead.',
              status: 'draft',
              themePreset: 'pastel-pop',
              completedSections: 0,
              totalSections: 6,
              createdAt: '2026-11-29T00:00:00.000Z',
              updatedAt: '2026-11-29T00:00:00.000Z',
              sections: [],
            },
          }),
          { status: 201, headers: { 'Content-Type': 'application/json' } }
        );
      }

      if (url.endsWith('/api/surprises/new-1')) {
        return new Response(
          JSON.stringify({
            surprise: {
              id: 'new-1',
              slug: 'sam-abc',
              title: 'Cheers to 30, Sam!',
              recipientName: 'Sam',
              relationship: 'Sibling',
              birthdayDate: '2026-12-30',
              personalIntro: 'Wishing you the brightest year ahead.',
              status: 'draft',
              themePreset: 'pastel-pop',
              completedSections: 0,
              totalSections: 6,
              createdAt: '2026-11-29T00:00:00.000Z',
              updatedAt: '2026-11-29T00:00:00.000Z',
              sections: [],
            },
            storage: {
              configured: false,
              provider: 'unconfigured',
              allowedMimeTypes: ['image/jpeg', 'image/png', 'image/webp'],
              maxSizeBytes: 5242880,
            },
          }),
          { status: 200, headers: { 'Content-Type': 'application/json' } }
        );
      }

      return new Response('{}', { status: 404 });
    });

    vi.stubGlobal('fetch', mockFetch);
    const user = userEvent.setup();

    renderWithRoute('/surprises/new');

    await screen.findByRole('heading', { name: /who would you like to surprise\?/i });
    await user.type(screen.getByLabelText(/surprise title/i), 'Cheers to 30, Sam!');
    await user.type(screen.getByLabelText(/recipient's name/i), 'Sam');
    await user.selectOptions(screen.getByLabelText(/relationship/i), 'Sibling');
    await user.selectOptions(screen.getByLabelText(/surprise type \/ occasion/i), 'Just Because');
    await user.type(
      screen.getByLabelText(/personal introduction/i),
      'Wishing you the brightest year ahead.'
    );

    await user.click(screen.getByRole('button', { name: /create & open studio/i }));

    expect(
      await screen.findByRole('heading', { name: /cheers to 30, sam!/i })
    ).toBeInTheDocument();
  });

  it('generates AI suggestions, lets the user edit before inserting, and inserts into the editor', async () => {
    window.localStorage.setItem('birthday_studio_jwt', 'mock-token');

    let patchedIntro = '';
    const mockFetch = vi.fn(async (input: RequestInfo | URL, init?: RequestInit) => {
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

      if (url.endsWith('/api/surprises/s1') && (!init?.method || init.method === 'GET')) {
        return new Response(
          JSON.stringify({
            surprise: {
              id: 's1',
              slug: 'maya-123',
              title: 'Happy 25th Maya!',
              recipientName: 'Maya',
              relationship: 'Best Friend',
              birthdayDate: '2026-12-20',
              personalIntro: 'Original personal intro text here.',
              status: 'draft',
              themePreset: 'pastel-pop',
              completedSections: 0,
              totalSections: 6,
              createdAt: '2026-11-29T00:00:00.000Z',
              updatedAt: '2026-11-29T00:00:00.000Z',
              sections: [
                {
                  id: 'sec-1',
                  surpriseId: 's1',
                  sectionKey: 'photo_memories',
                  title: 'Photo Memories',
                  content: { introNote: '', photos: [] },
                  sortOrder: 1,
                  isCompleted: false,
                  updatedAt: '2026-11-29T00:00:00.000Z',
                },
              ],
            },
            storage: {
              configured: false,
              provider: 'unconfigured',
              allowedMimeTypes: ['image/jpeg', 'image/png', 'image/webp'],
              maxSizeBytes: 5242880,
            },
          }),
          { status: 200, headers: { 'Content-Type': 'application/json' } }
        );
      }

      if (url.endsWith('/api/ai/generate') && init?.method === 'POST') {
        return new Response(
          JSON.stringify({
            category: 'birthday_wishes',
            language: 'english',
            tone: 'heart_touching',
            length: 'medium',
            model: 'gemini-3.8-flash',
            suggestions: [
              'Happy 25th Maya! Thank you for bringing sunshine everywhere.',
              'Here is to another year of late-night laughs together.',
            ],
          }),
          { status: 200, headers: { 'Content-Type': 'application/json' } }
        );
      }

      if (url.endsWith('/api/surprises/s1') && init?.method === 'PATCH') {
        const body = JSON.parse(String(init.body ?? '{}')) as { personalIntro?: string };
        patchedIntro = body.personalIntro ?? '';
        return new Response(
          JSON.stringify({
            surprise: {
              id: 's1',
              slug: 'maya-123',
              title: 'Happy 25th Maya!',
              recipientName: 'Maya',
              relationship: 'Best Friend',
              birthdayDate: '2026-12-20',
              personalIntro: patchedIntro,
              status: 'draft',
              themePreset: 'pastel-pop',
              completedSections: 0,
              totalSections: 6,
              createdAt: '2026-11-29T00:00:00.000Z',
              updatedAt: '2026-11-29T00:00:00.000Z',
              sections: [],
            },
          }),
          { status: 200, headers: { 'Content-Type': 'application/json' } }
        );
      }

      return new Response('{}', { status: 404 });
    });

    vi.stubGlobal('fetch', mockFetch);
    const user = userEvent.setup();

    renderWithRoute('/surprises/s1/edit');

    await screen.findByRole('heading', { name: /happy 25th maya!/i });

    // Open AI writing assistant in Surprise Details
    await user.click(screen.getByRole('button', { name: /ai wishes & personal notes/i }));
    await user.type(
      screen.getByLabelText(/what would you like to say or celebrate\?/i),
      'She always makes everyone feel seen and loved.'
    );
    await user.click(screen.getByRole('button', { name: /generate suggestions/i }));

    const suggestionBox = await screen.findByLabelText(/editable ai suggestion 1/i);
    expect(suggestionBox).toHaveValue(
      'Happy 25th Maya! Thank you for bringing sunshine everywhere.'
    );

    // Ensure AI generation alone did not auto-save to PATCH /api/surprises/s1
    expect(
      mockFetch.mock.calls.some(
        ([callUrl, init]) =>
          String(callUrl).endsWith('/api/surprises/s1') && init?.method === 'PATCH'
      )
    ).toBe(false);

    // Edit generated text before inserting
    await user.clear(suggestionBox);
    await user.type(suggestionBox, 'Happy 25th Maya! Custom edited birthday note.');

    const insertButtons = screen.getAllByRole('button', { name: /use as personal intro/i });
    await user.click(insertButtons[0]);

    expect(screen.getByLabelText(/personal introduction/i)).toHaveValue(
      'Happy 25th Maya! Custom edited birthday note.'
    );

    // Debounced autosave persists after explicit insertion
    await waitFor(
      () => {
        expect(patchedIntro).toBe('Happy 25th Maya! Custom edited birthday note.');
      },
      { timeout: 2000 }
    );
  });

  it('uploads a local image in Photo Memories via backend and renders the saved thumbnail', async () => {
    window.localStorage.setItem('birthday_studio_jwt', 'mock-token');

    let savedPhotosCount = 0;
    const mockFetch = vi.fn(async (input: RequestInfo | URL, init?: RequestInit) => {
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

      if (url.endsWith('/api/surprises/s1') && (!init?.method || init.method === 'GET')) {
        return new Response(
          JSON.stringify({
            surprise: {
              id: 's1',
              slug: 'maya-123',
              title: 'Happy 25th Maya!',
              recipientName: 'Maya',
              relationship: 'Best Friend',
              birthdayDate: '2026-12-20',
              personalIntro: 'Original personal intro text here.',
              status: 'draft',
              themePreset: 'pastel-pop',
              completedSections: 0,
              totalSections: 6,
              createdAt: '2026-11-29T00:00:00.000Z',
              updatedAt: '2026-11-29T00:00:00.000Z',
              sections: [
                {
                  id: 'sec-1',
                  surpriseId: 's1',
                  sectionKey: 'photo_memories',
                  title: 'Photo Memories',
                  content: { introNote: '', photos: [] },
                  sortOrder: 1,
                  isCompleted: false,
                  updatedAt: '2026-11-29T00:00:00.000Z',
                },
              ],
            },
            storage: {
              configured: true,
              provider: 'cloudinary',
              allowedMimeTypes: ['image/jpeg', 'image/png', 'image/webp'],
              maxSizeBytes: 5242880,
            },
          }),
          { status: 200, headers: { 'Content-Type': 'application/json' } }
        );
      }

      if (url.endsWith('/api/surprises/s1/media') && init?.method === 'POST') {
        expect(init.body).toBeInstanceOf(FormData);
        return new Response(
          JSON.stringify({
            asset: {
              id: 'asset-1',
              surpriseId: 's1',
              storageProvider: 'cloudinary',
              storageKey: 'birthday-studio/u1/s1/asset-1',
              url: 'https://res.cloudinary.com/demo-cloud/image/upload/v1/birthday-studio/u1/s1/asset-1.png',
              mimeType: 'image/png',
              sizeBytes: 67,
              caption: null,
              createdAt: '2026-11-29T00:00:00.000Z',
            },
          }),
          { status: 201, headers: { 'Content-Type': 'application/json' } }
        );
      }

      if (
        url.endsWith('/api/surprises/s1/sections/photo_memories') &&
        init?.method === 'PUT'
      ) {
        const body = JSON.parse(String(init.body ?? '{}')) as {
          content?: { photos?: unknown[] };
        };
        savedPhotosCount = body.content?.photos?.length ?? 0;
        return new Response(
          JSON.stringify({
            section: {
              id: 'sec-1',
              surpriseId: 's1',
              sectionKey: 'photo_memories',
              title: 'Photo Memories',
              content: body.content ?? {},
              sortOrder: 1,
              isCompleted: true,
              updatedAt: '2026-11-29T00:00:00.000Z',
            },
          }),
          { status: 200, headers: { 'Content-Type': 'application/json' } }
        );
      }

      return new Response('{}', { status: 404 });
    });

    vi.stubGlobal('fetch', mockFetch);
    const user = userEvent.setup();

    renderWithRoute('/surprises/s1/edit');

    await screen.findByRole('heading', { name: /happy 25th maya!/i });
    await user.click(screen.getByRole('button', { name: /photo memories/i }));

    expect(await screen.findByText(/cloudinary connected/i)).toBeInTheDocument();

    const fileInput = document.querySelector('input[type="file"]') as HTMLInputElement;
    const file = new File(['pngbytes'], 'holiday.png', { type: 'image/png' });
    await user.upload(fileInput, file);

    expect(
      await screen.findByText(/uploaded "holiday\.png" to cloudinary and saved/i)
    ).toBeInTheDocument();

    const thumb = await screen.findByAltText(/uploaded memory 1/i);
    expect(thumb).toHaveAttribute(
      'src',
      'https://res.cloudinary.com/demo-cloud/image/upload/v1/birthday-studio/u1/s1/asset-1.png'
    );
    expect(savedPhotosCount).toBe(1);
  });
});
