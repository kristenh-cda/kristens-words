import assert from 'node:assert/strict';
import test from 'node:test';
import { createServer } from 'vite';

test('cached URLs stay counted and unavailable images are checked again', async () => {
  const server = await createServer({ server: { middlewareMode: true }, appType: 'custom' });
  const originals = new Map(
    ['window', 'navigator', 'localStorage', 'caches', 'fetch'].map((key) => [key, Object.getOwnPropertyDescriptor(globalThis, key)]),
  );
  const storage = new Map();
  const entries = new Map();
  const cache = {
    keys: async () => [...entries.keys()].map((url) => ({ url })),
    match: async (url) => entries.get(new URL(url).href),
    put: async (url, response) => { entries.set(new URL(url).href, response); },
  };
  const setGlobal = (key, value) => Object.defineProperty(globalThis, key, { configurable: true, writable: true, value });

  try {
    setGlobal('window', { setTimeout, clearTimeout });
    setGlobal('navigator', { onLine: true, storage: { persist: async () => true } });
    setGlobal('localStorage', {
      getItem: (key) => storage.get(key) ?? null,
      setItem: (key, value) => { storage.set(key, value); },
    });
    setGlobal('caches', { open: async () => cache });
    setGlobal('fetch', async () => new Response('image', { status: 200 }));

    const sync = await server.ssrLoadModule('/src/lib/offlineImageSync.ts');
    const downloaded = await sync.downloadOfflineImages(() => {});
    assert.equal(downloaded.cachedCount, downloaded.totalCount);
    const inspected = await sync.inspectOfflineImages();
    assert.equal(inspected.cachedCount, inspected.totalCount);

    const encodedUrl = [...entries.keys()].find((url) => url.includes('%20'));
    assert.ok(encodedUrl);
    entries.delete(encodedUrl);
    assert.ok((await sync.inspectOfflineImages()).cachedCount < inspected.totalCount);

    setGlobal('fetch', async () => new Response('', { status: 503 }));
    const failed = await sync.downloadOfflineImages(() => {});
    assert.ok(failed.failedItems.length > 0);
    assert.ok(failed.cachedCount < failed.totalCount);

    setGlobal('fetch', async () => new Response('', { status: 404 }));
    const unavailable = await sync.downloadOfflineImages(() => {});
    assert.equal(unavailable.cachedCount, unavailable.totalCount);
    const rechecked = await sync.inspectOfflineImages();
    assert.equal(rechecked.cachedCount, rechecked.totalCount);

    setGlobal('fetch', async () => new Response('image', { status: 200 }));
    await sync.refreshPreviouslyMissingOfflineImages();
    const newlyAvailable = await sync.inspectOfflineImages();
    assert.ok(newlyAvailable.cachedCount < newlyAvailable.totalCount);
  } finally {
    for (const [key, descriptor] of originals) {
      if (descriptor) Object.defineProperty(globalThis, key, descriptor);
      else delete globalThis[key];
    }
    await server.close();
  }
});
