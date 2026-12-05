import { openDB, type DBSchema } from 'idb';
import type { SeedPoint } from './types';

export type QueueStatus = 'Waiting' | 'Sending' | 'Done' | 'Failed';

export interface PhotoCountResponse {
  isSeedPhoto: boolean;
  points: SeedPoint[];
  confidence: number;
  note?: string;
}

export interface PhotoQueueItem {
  id: string;
  createdAt: string;
  status: QueueStatus;
  dataUrl: string;
  base64: string;
  result?: PhotoCountResponse;
  error?: string;
}

interface BuaiDbSchema extends DBSchema {
  'photo-queue': {
    key: string;
    value: PhotoQueueItem;
  };
}

const DB_NAME = 'buaicheck-db';
const DB_VERSION = 1;
const STORE_NAME = 'photo-queue';

function getDb() {
  return openDB<BuaiDbSchema>(DB_NAME, DB_VERSION, {
    upgrade(db) {
      if (!db.objectStoreNames.contains(STORE_NAME)) {
        db.createObjectStore(STORE_NAME, { keyPath: 'id' });
      }
    },
  });
}

function makeId(): string {
  if (typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function') {
    return crypto.randomUUID();
  }
  return `${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;
}

export async function listQueueItems(): Promise<PhotoQueueItem[]> {
  const db = await getDb();
  const all = await db.getAll(STORE_NAME);
  return all.sort((a, b) => b.createdAt.localeCompare(a.createdAt));
}

export async function enqueuePhoto(
  dataUrl: string,
  base64: string,
  initial: Partial<Pick<PhotoQueueItem, 'status' | 'result' | 'error'>> = {}
): Promise<PhotoQueueItem> {
  const db = await getDb();
  const item: PhotoQueueItem = {
    id: makeId(),
    createdAt: new Date().toISOString(),
    status: initial.status ?? 'Waiting',
    dataUrl,
    base64,
    result: initial.result,
    error: initial.error,
  };
  await db.put(STORE_NAME, item);
  return item;
}

export async function updateQueueItem(item: PhotoQueueItem): Promise<void> {
  const db = await getDb();
  await db.put(STORE_NAME, item);
}

export async function deleteQueueItem(id: string): Promise<void> {
  const db = await getDb();
  await db.delete(STORE_NAME, id);
}

export async function resetStaleSendingItems(): Promise<PhotoQueueItem[]> {
  const items = await listQueueItems();
  const db = await getDb();
  for (const item of items) {
    if (item.status === 'Sending') {
      item.status = 'Waiting';
      await db.put(STORE_NAME, item);
    }
  }
  return items;
}

export class NetworkRetryError extends Error {
  constructor(message: string) {
    super(message);
    this.name = 'NetworkRetryError';
  }
}

export async function postPhotoCount(base64: string): Promise<PhotoCountResponse> {
  let response: Response;
  try {
    response = await fetch('/api/count', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ imageBase64: base64 }),
    });
  } catch {
    throw new NetworkRetryError(
      'Network dropped while sending photo. Saved in queue to auto-retry when signal returns.'
    );
  }

  const payload = (await response.json().catch(() => null)) as
    | PhotoCountResponse
    | { error?: string }
    | null;

  if (!response.ok) {
    const message =
      payload && 'error' in payload && typeof payload.error === 'string'
        ? payload.error
        : `Photo check failed (${response.status}).`;
    throw new Error(message);
  }

  if (!payload || !('isSeedPhoto' in payload)) {
    throw new Error('Unexpected response from server.');
  }

  return payload;
}
