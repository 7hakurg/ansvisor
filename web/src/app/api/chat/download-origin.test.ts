import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

/**
 * Downloads turn the app's own links into whole URLs. Behind a reverse proxy
 * the request's URL is the server's internal address, so every download hands
 * the store the app's public address instead.
 */

const ID = '11111111-1111-4111-8111-111111111111';
const store = vi.hoisted(() => ({
  readChatExport: vi.fn(),
  readChatFile: vi.fn(),
  readRunFile: vi.fn(),
  readRunAnswer: vi.fn(),
  zipChatFiles: vi.fn(),
}));
vi.mock('@/lib/chat/file-store', () => store);
vi.mock('@/lib/chat/file-export', () => ({ exportChatFile: vi.fn() }));
vi.mock('@/lib/chat/export-file', () => ({ exportAnswer: vi.fn() }));
vi.mock('@/lib/chat/run-api', () => ({
  chatActor: async () => ({ userId: 'u1' }),
  runIdOf: (id: string) => id,
  runFailure: (status: number) => new Response(null, { status }),
}));
vi.mock('@/lib/chat/conversations', () => ({ chatIdOf: (id: string) => id }));

const chatExport = await import('./conversations/[id]/export/route');
const file = await import('./files/[id]/route');
const zip = await import('./files/zip/route');
const runFile = await import('./runs/[id]/files/[n]/route');
const runExport = await import('./runs/[id]/export/route');

const PUBLIC = 'https://app.example.com';
const get = () => new Request('https://localhost:13000/api/chat/x?format=md');
const params = Promise.resolve({ id: ID });

beforeEach(() => {
  vi.stubEnv('NEXT_PUBLIC_APP_URL', PUBLIC);
  for (const read of Object.values(store)) read.mockReset().mockResolvedValue(null);
  store.zipChatFiles.mockResolvedValue({ ok: false, failure: 'not_found' });
});
afterEach(() => vi.unstubAllEnvs());

describe('chat downloads behind a reverse proxy', () => {
  it('link to the public address from a chat, an answer, a file and a deliverable', async () => {
    await chatExport.GET(get(), { params });
    expect(store.readChatExport).toHaveBeenCalledWith(expect.anything(), ID, PUBLIC);

    await runExport.GET(get(), { params });
    expect(store.readRunAnswer).toHaveBeenCalledWith(expect.anything(), ID, PUBLIC);

    await file.GET(get(), { params });
    expect(store.readChatFile).toHaveBeenCalledWith(expect.anything(), ID, PUBLIC);

    await runFile.GET(get(), { params: Promise.resolve({ id: ID, n: '1' }) });
    expect(store.readRunFile).toHaveBeenCalledWith(expect.anything(), ID, 1, PUBLIC);
  });

  it('link to the public address from a zip of files', async () => {
    await zip.POST(
      new Request('https://localhost:13000/api/chat/files/zip', {
        method: 'POST',
        body: JSON.stringify({ ids: [ID] }),
      }),
    );
    expect(store.zipChatFiles).toHaveBeenCalledWith(expect.anything(), [ID], PUBLIC);
  });
});
