import { useQuery } from '@tanstack/react-query';
import { api } from './api';

export type User = {
  steamId: string;
  personaName: string | null;
  avatarUrl: string | null;
  createdAt: number;
  lastLoginAt: number | null;
};

export function useMe() {
  return useQuery({
    queryKey: ['me'],
    queryFn: async () => {
      const res = await fetch('/auth/me', { credentials: 'include' });
      if (!res.ok) return { user: null as User | null };
      return (await res.json()) as { user: User | null };
    },
    staleTime: 60_000,
  });
}

export async function logout() {
  await fetch('/auth/logout', { method: 'POST', credentials: 'include' });
  window.location.href = '/';
}

export function loginWithSteam() {
  window.location.href = '/auth/steam';
}
