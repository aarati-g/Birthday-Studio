import type { User } from '../types/api';
import { apiRequest } from './apiClient';

export interface AuthResponse {
  token: string;
  user: User;
}

export function signup(payload: {
  name: string;
  email: string;
  password: string;
}): Promise<AuthResponse> {
  return apiRequest<AuthResponse>('/api/auth/signup', {
    method: 'POST',
    body: JSON.stringify(payload),
  });
}

export function login(payload: {
  email: string;
  password: string;
}): Promise<AuthResponse> {
  return apiRequest<AuthResponse>('/api/auth/login', {
    method: 'POST',
    body: JSON.stringify(payload),
  });
}

export function logout(): Promise<{ ok: boolean }> {
  return apiRequest<{ ok: boolean }>('/api/auth/logout', {
    method: 'POST',
  });
}

export function fetchCurrentUser(): Promise<{ user: User }> {
  return apiRequest<{ user: User }>('/api/auth/me');
}
