import { afterAll, beforeAll, vi } from 'vitest';
import { readFile } from 'node:fs/promises';
import path from 'node:path';

const originalFetch = global.fetch;

beforeAll(() => {
    const mockResponse = (response: { ok: boolean, text: () => Promise<string> }): Response =>
        response as Response;

    global.fetch = vi.fn(
        async (input: string | URL | Request, _init?: RequestInit): Promise<Response> => {
            const url = typeof input === 'string'
                ? input
                : input instanceof URL
                    ? input.toString()
                    : input.url;

            const parts = url.split('/').slice(3)
            const filename = parts.pop()?.split('?').shift();
            const file = path.join(__dirname, '..', 'fixtures', ...parts, `${filename}.html`);

            if (!file)
                return Promise.reject(new Error(`${url} not found`));

            try {
                const data = await readFile(file, 'utf-8');

                return mockResponse({
                    ok: true,
                    text: () => Promise.resolve(data),
                });
            } catch (error) {
                if ((error as NodeJS.ErrnoException).code === 'ENOENT') {
                    return mockResponse({
                        ok: true,
                        text: () => Promise.resolve(''),
                    });
                }

                throw error;
            }
        });
});

afterAll(() => {
    global.fetch = originalFetch;
});