// Everything you drew and what happened, kept in this browser only (localStorage).

import { useSyncExternalStore } from 'react';

export type Outcome = 'done' | 'confirmed' | 'declined' | 'needs-connect' | 'error' | 'nothing';

export type Entry = {
  id: string;
  at: number; // ms since epoch
  label: string;
  p: number; // model confidence
  ms: number; // guess time on device
  thumb: string; // PNG data URL of the doodle
  outcome: Outcome;
  text: string; // what the bot said
};

const KEY = 'doodlebot-history';
const MAX = 200;
const listeners = new Set<() => void>();
let cache: Entry[] | null = null;
const EMPTY: Entry[] = [];

function read(): Entry[] {
  if (cache) return cache;
  try {
    cache = JSON.parse(localStorage.getItem(KEY) ?? '[]') as Entry[];
  } catch {
    cache = [];
  }
  return cache;
}

function write(entries: Entry[]) {
  cache = entries.slice(0, MAX);
  localStorage.setItem(KEY, JSON.stringify(cache));
  listeners.forEach((l) => l());
}

export function addEntry(e: Omit<Entry, 'id' | 'at'>) {
  write([{ ...e, id: crypto.randomUUID(), at: Date.now() }, ...read()]);
}

export function clearHistory() {
  write([]);
}

function subscribe(l: () => void) {
  listeners.add(l);
  const onStorage = (ev: StorageEvent) => {
    if (ev.key === KEY) {
      cache = null;
      l();
    }
  };
  window.addEventListener('storage', onStorage);
  return () => {
    listeners.delete(l);
    window.removeEventListener('storage', onStorage);
  };
}

export function useHistory(): Entry[] {
  return useSyncExternalStore(subscribe, read, () => EMPTY);
}

export function useUserId(): string {
  return useSyncExternalStore(
    () => () => {},
    userId,
    () => '',
  );
}

/** One anonymous id per browser. Composio keeps your connected accounts under it. */
export function userId(): string {
  let v = localStorage.getItem('doodlebot-user');
  if (!v) {
    v = `doodle-${crypto.randomUUID()}`;
    localStorage.setItem('doodlebot-user', v);
  }
  return v;
}
