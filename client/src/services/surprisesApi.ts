import type {
  Occasion,
  RecipientSurpriseView,
  Relationship,
  SectionKey,
  StorageStatus,
  SurpriseDetail,
  SurpriseLanguage,
  SurpriseSection,
  SurpriseStatus,
  SurpriseSummary,
  ThemeKey,
} from '../types/api';
import { apiRequest } from './apiClient';

export function listSurprises(): Promise<{ surprises: SurpriseSummary[] }> {
  return apiRequest<{ surprises: SurpriseSummary[] }>('/api/surprises');
}

export function createSurprise(payload: {
  title: string;
  recipientName: string;
  relationship: Relationship;
  customRelationship?: string | null;
  occasion?: Occasion;
  customOccasion?: string | null;
  language?: SurpriseLanguage;
  surpriseDate?: string | null;
  birthdayDate?: string;
  personalIntro: string;
  finalMessage?: string | null;
  themePreset?: ThemeKey | string;
}): Promise<{ surprise: SurpriseDetail }> {
  return apiRequest<{ surprise: SurpriseDetail }>('/api/surprises', {
    method: 'POST',
    body: JSON.stringify(payload),
  });
}

export function getSurprise(
  id: string
): Promise<{ surprise: SurpriseDetail; storage: StorageStatus }> {
  return apiRequest<{ surprise: SurpriseDetail; storage: StorageStatus }>(
    `/api/surprises/${id}`
  );
}

export function updateSurprise(
  id: string,
  patch: Partial<{
    title: string;
    recipientName: string;
    relationship: Relationship;
    customRelationship: string | null;
    occasion: Occasion;
    customOccasion: string | null;
    language: SurpriseLanguage;
    surpriseDate: string | null;
    birthdayDate: string;
    personalIntro: string;
    finalMessage: string | null;
    status: SurpriseStatus;
    themePreset: ThemeKey | string;
  }>
): Promise<{ surprise: SurpriseDetail }> {
  return apiRequest<{ surprise: SurpriseDetail }>(`/api/surprises/${id}`, {
    method: 'PATCH',
    body: JSON.stringify(patch),
  });
}

export function updateSurpriseSection(
  surpriseId: string,
  sectionKey: SectionKey,
  payload: {
    title?: string;
    content: Record<string, unknown>;
    isCompleted?: boolean;
  }
): Promise<{ section: SurpriseSection }> {
  return apiRequest<{ section: SurpriseSection }>(
    `/api/surprises/${surpriseId}/sections/${sectionKey}`,
    {
      method: 'PUT',
      body: JSON.stringify(payload),
    }
  );
}

export function deleteSurprise(id: string): Promise<void> {
  return apiRequest<void>(`/api/surprises/${id}`, {
    method: 'DELETE',
  });
}

export function getOwnerPreview(
  id: string
): Promise<{ surprise: RecipientSurpriseView }> {
  return apiRequest<{ surprise: RecipientSurpriseView }>(
    `/api/surprises/${id}/preview`
  );
}

export function getPublicSurprise(
  slug: string
): Promise<{ surprise: RecipientSurpriseView }> {
  return apiRequest<{ surprise: RecipientSurpriseView }>(
    `/api/public/surprises/${encodeURIComponent(slug)}`
  );
}

export interface MediaAsset {
  id: string;
  surpriseId: string;
  storageProvider: string;
  storageKey: string;
  url: string;
  mimeType: string;
  sizeBytes: number;
  caption: string | null;
  createdAt: string;
}

export function listSurpriseMedia(
  surpriseId: string
): Promise<{ assets: MediaAsset[] }> {
  return apiRequest<{ assets: MediaAsset[] }>(`/api/surprises/${surpriseId}/media`);
}

export function uploadSurpriseMedia(
  surpriseId: string,
  file: File,
  caption?: string
): Promise<{ asset: MediaAsset }> {
  const formData = new FormData();
  formData.append('file', file);
  if (caption?.trim()) {
    formData.append('caption', caption.trim());
  }
  return apiRequest<{ asset: MediaAsset }>(`/api/surprises/${surpriseId}/media`, {
    method: 'POST',
    body: formData,
  });
}

export function deleteSurpriseMedia(
  surpriseId: string,
  assetId: string
): Promise<void> {
  return apiRequest<void>(`/api/surprises/${surpriseId}/media/${assetId}`, {
    method: 'DELETE',
  });
}

export function requestMediaPresign(
  surpriseId: string,
  payload: { fileName: string; mimeType: string; sizeBytes: number }
): Promise<{ upload: Record<string, unknown> }> {
  return apiRequest<{ upload: Record<string, unknown> }>(
    `/api/surprises/${surpriseId}/media/presign`,
    {
      method: 'POST',
      body: JSON.stringify(payload),
    }
  );
}
