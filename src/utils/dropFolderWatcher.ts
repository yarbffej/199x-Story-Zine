import { openDB } from 'idb';

export interface WatchFileHandle {
  kind: 'file';
  name: string;
  getFile: () => Promise<File>;
}

export interface WatchDirHandle {
  kind: 'directory';
  name: string;
  entries: () => AsyncIterable<[string, WatchFileHandle | WatchDirHandle]>;
  queryPermission?: (desc?: {
    mode?: 'read' | 'readwrite';
  }) => Promise<'granted' | 'denied' | 'prompt'>;
  requestPermission?: (desc?: {
    mode?: 'read' | 'readwrite';
  }) => Promise<'granted' | 'denied' | 'prompt'>;
}

const WATCH_DB_NAME = '199x-drop-folder-watch-db';
const WATCH_STORE = 'handles';
const WATCH_FOLDER_KEY = 'auto-watch-drop-folder';

const TEMP_FILE_REGEX =
  /(?:^\.|^~\$|\.(?:crdownload|tmp|temp|part|partial|download|opdownload)$)/i;

const SUPPORTED_MEDIA_EXT_REGEX =
  /\.(?:png|jpe?g|webp|avif|gif|mp4|webm|mov|m4v|mp3|wav|m4a|ogg|flac|aac)$/i;

async function initWatchMetaDB() {
  return openDB(WATCH_DB_NAME, 1, {
    upgrade(db) {
      if (!db.objectStoreNames.contains(WATCH_STORE)) {
        db.createObjectStore(WATCH_STORE);
      }
    },
  });
}

export function isDropWatchSupported(): boolean {
  return (
    typeof window !== 'undefined' &&
    typeof (window as unknown as { showDirectoryPicker?: unknown })
      .showDirectoryPicker === 'function'
  );
}

export async function getSavedWatchFolderHandle(): Promise<WatchDirHandle | null> {
  if (!isDropWatchSupported()) return null;
  try {
    const db = await initWatchMetaDB();
    const handle = (await db.get(WATCH_STORE, WATCH_FOLDER_KEY)) as
      | WatchDirHandle
      | undefined;
    return handle || null;
  } catch {
    return null;
  }
}

export async function getWatchFolderPermissionState(
  handle: WatchDirHandle
): Promise<'granted' | 'prompt' | 'denied'> {
  try {
    if (typeof handle.queryPermission === 'function') {
      return await handle.queryPermission({ mode: 'read' });
    }
    return 'granted';
  } catch {
    return 'prompt';
  }
}

export async function requestWatchFolderPermission(
  handle: WatchDirHandle
): Promise<'granted' | 'prompt' | 'denied'> {
  try {
    const current = await getWatchFolderPermissionState(handle);
    if (current === 'granted') return 'granted';
    if (typeof handle.requestPermission === 'function') {
      return await handle.requestPermission({ mode: 'read' });
    }
    return current;
  } catch {
    return 'denied';
  }
}

export async function pickAndSaveWatchFolder(): Promise<WatchDirHandle | null> {
  if (!isDropWatchSupported()) return null;
  const picker = (
    window as unknown as {
      showDirectoryPicker: (opts?: {
        id?: string;
        mode?: 'read' | 'readwrite';
        startIn?: string;
      }) => Promise<WatchDirHandle>;
    }
  ).showDirectoryPicker;

  try {
    const handle = await picker({
      id: '199x-auto-watch-drop',
      mode: 'read',
      startIn: 'downloads',
    });
    const db = await initWatchMetaDB();
    await db.put(WATCH_STORE, handle, WATCH_FOLDER_KEY);
    return handle;
  } catch (err) {
    if ((err as { name?: string })?.name === 'AbortError') return null;
    throw err;
  }
}

export async function clearSavedWatchFolderHandle(): Promise<void> {
  try {
    const db = await initWatchMetaDB();
    await db.delete(WATCH_STORE, WATCH_FOLDER_KEY);
  } catch {
    // ignore cleanup errors
  }
}

export function isIgnoredTempFileName(name: string): boolean {
  return TEMP_FILE_REGEX.test(name.trim());
}

export function isSupportedWatchMediaFileName(name: string): boolean {
  const trimmed = name.trim();
  if (!trimmed || isIgnoredTempFileName(trimmed)) return false;
  return SUPPORTED_MEDIA_EXT_REGEX.test(trimmed);
}

export function getWatchFileFingerprint(meta: {
  name: string;
  lastModified: number;
  size: number;
}): string {
  return `${meta.name}::${meta.lastModified}::${meta.size}`;
}

export interface WatchEntryMeta<T = File> {
  file: T;
  name: string;
  size: number;
  lastModified: number;
}

export interface WatchPollState {
  seenFingerprints: Set<string>;
  pendingStability: Map<string, { size: number; lastModified: number }>;
}

export function createWatchPollState(): WatchPollState {
  return {
    seenFingerprints: new Set<string>(),
    pendingStability: new Map<string, { size: number; lastModified: number }>(),
  };
}

/**
 * Pure, deterministic evaluator for folder poll snapshots:
 * - Filters out temporary browser downloads (.crdownload/.tmp/.part) and 0-byte files.
 * - On baselineOnly=true, marks all existing files as already seen so older downloads aren't ingested.
 * - On normal polls, deduplicates by name::lastModified::size and waits 1 poll cycle for newly-modified
 *   files (< 1.8s old) to stabilize in size before returning them in chronological order.
 */
export function evaluateWatchEntries<T>(
  entries: WatchEntryMeta<T>[],
  state: WatchPollState,
  opts?: { baselineOnly?: boolean; nowMs?: number; settleAgeMs?: number }
): WatchEntryMeta<T>[] {
  const nowMs = opts?.nowMs ?? Date.now();
  const settleAgeMs = opts?.settleAgeMs ?? 1800;
  const presentNames = new Set<string>();
  const ready: WatchEntryMeta<T>[] = [];

  for (const entry of entries) {
    if (!isSupportedWatchMediaFileName(entry.name)) continue;
    if (!entry.size || entry.size <= 0) continue;

    presentNames.add(entry.name);
    const fp = getWatchFileFingerprint(entry);

    if (opts?.baselineOnly) {
      state.seenFingerprints.add(fp);
      state.pendingStability.delete(entry.name);
      continue;
    }

    if (state.seenFingerprints.has(fp)) {
      state.pendingStability.delete(entry.name);
      continue;
    }

    const prevPending = state.pendingStability.get(entry.name);
    const isStableAcrossPolls =
      Boolean(prevPending) &&
      prevPending!.size === entry.size &&
      prevPending!.lastModified === entry.lastModified;
    const isOlderThanSettleWindow =
      entry.lastModified > 0 && nowMs - entry.lastModified >= settleAgeMs;

    if (isStableAcrossPolls || isOlderThanSettleWindow) {
      state.seenFingerprints.add(fp);
      state.pendingStability.delete(entry.name);
      ready.push(entry);
    } else {
      state.pendingStability.set(entry.name, {
        size: entry.size,
        lastModified: entry.lastModified,
      });
    }
  }

  // Clean up pending entries for files that disappeared (e.g. temp rename completed)
  for (const pendingName of Array.from(state.pendingStability.keys())) {
    if (!presentNames.has(pendingName)) {
      state.pendingStability.delete(pendingName);
    }
  }

  ready.sort((a, b) => {
    const diff = (a.lastModified || 0) - (b.lastModified || 0);
    if (Math.abs(diff) > 500) return diff;
    return a.name.localeCompare(b.name, undefined, {
      numeric: true,
      sensitivity: 'base',
    });
  });

  return ready;
}

/**
 * Reads supported media files from a FileSystemDirectoryHandle and returns only newly
 * finished, deduplicated files ready for auto-ingestion.
 */
export async function scanWatchDirectory(
  dirHandle: WatchDirHandle,
  state: WatchPollState,
  opts?: { baselineOnly?: boolean }
): Promise<File[]> {
  const collected: WatchEntryMeta<File>[] = [];

  for await (const [name, entry] of dirHandle.entries()) {
    if (entry.kind !== 'file') continue;
    if (!isSupportedWatchMediaFileName(name)) continue;
    try {
      const file = await entry.getFile();
      collected.push({
        file,
        name: file.name || name,
        size: file.size,
        lastModified: file.lastModified || 0,
      });
    } catch {
      // File may be mid-rename or temporarily locked during download — retry next poll
    }
  }

  const ready = evaluateWatchEntries(collected, state, {
    baselineOnly: opts?.baselineOnly,
  });
  return ready.map((r) => r.file);
}
