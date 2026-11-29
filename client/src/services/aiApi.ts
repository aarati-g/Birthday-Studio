import type { AiGenerateRequest, AiGenerateResponse } from '../types/ai';
import { apiRequest } from './apiClient';

export function generateAiSuggestions(
  payload: AiGenerateRequest
): Promise<AiGenerateResponse> {
  return apiRequest<AiGenerateResponse>('/api/ai/generate', {
    method: 'POST',
    body: JSON.stringify(payload),
  });
}
