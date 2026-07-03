import { Trip } from './types';

const KEY = 'travel-wallet-trips-v1';

export function loadTrips(): Trip[] {
  if (typeof window === 'undefined') return [];
  const raw = window.localStorage.getItem(KEY);
  if (!raw) return [];
  try { return JSON.parse(raw) as Trip[]; } catch { return []; }
}

export function saveTrips(trips: Trip[]) {
  if (typeof window !== 'undefined') window.localStorage.setItem(KEY, JSON.stringify(trips));
}

export function uid(prefix = 'id') {
  return `${prefix}-${Date.now()}-${Math.random().toString(16).slice(2)}`;
}
