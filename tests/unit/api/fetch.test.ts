// @vitest-environment node
import { afterEach, describe, expect, it, vi } from 'vitest';
import '@mocks/fetch';

import { HarnessNationAPI } from '@src/api/client';

function createAPI() {
    return new HarnessNationAPI({
        cacheTTL: 0,
        backoffBaseDelay: 5_000,
    });
}

function response(
    body: string,
    status: number = 200,
    headers?: HeadersInit
): Response {
    const statusTexts: Record<number, string> = {
        200: 'Ok',
        404: 'Not Found',
        429: 'Too Many Requests',
        503: 'Service Unavailable',
    };

    return new Response(body, {
        status,
        statusText: statusTexts[status] ?? '',
        headers,
    });
}

describe('HarnessNationAPI.fetch', () => {
    afterEach(() => {
        vi.useRealTimers();
        vi.restoreAllMocks();
    });

    it('fetches and normalizes HTML', async () => {
        const api = createAPI();
        const html = '&nbsp;&#160;\u00a0&#039;&apos;&ndash;&#8211;\u2013—&quot;&amp;';

        const fetchSpy = vi.spyOn(globalThis, 'fetch')
            .mockResolvedValue(response(html));

        await expect(api.fetch('https://www.harnessnation.com/horse/123'))
            .resolves.toBe('   \'\'----"&');

        expect(fetchSpy).toHaveBeenCalledExactlyOnceWith(
            'https://www.harnessnation.com/horse/123',
            { referrer: 'https://www.harnessnation.com/' }
        );

        expect(api.requestCount).toBe(1);
        expect(api.lastRequestAt).toBeInstanceOf(Date);
    });

    it('passes request options through to fetch', async () => {
        const api = createAPI();

        const fetchSpy = vi.spyOn(globalThis, 'fetch')
            .mockResolvedValue(response('<html></html>'));

        await api.fetch('https://www.harnessnation.com/horse/123', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ id: 123 }),
            cacheKey: 'horse-123',
            refresh: true,
            retryOn: () => false,
        });

        expect(fetchSpy).toHaveBeenCalledExactlyOnceWith(
            'https://www.harnessnation.com/horse/123',
            {
                referrer: 'https://www.harnessnation.com/',
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ id: 123 }),
            }
        );
    });

    it('throws for non-retriable HTTP responses', async () => {
        const api = createAPI();

        const fetchSpy = vi.spyOn(globalThis, 'fetch')
            .mockResolvedValue(response('Not found', 404));

        await expect(api.fetch('https://www.harnessnation.com/horse/123'))
            .rejects.toThrow('404 Not Found');

        expect(fetchSpy).toHaveBeenCalledOnce();
        expect(api.requestCount).toBe(1);
    });

    it('retries a default retryable status', async () => {
        vi.useFakeTimers();
        const api = createAPI();

        const fetchSpy = vi.spyOn(globalThis, 'fetch')
            .mockResolvedValueOnce(response('Unavailable', 503))
            .mockResolvedValueOnce(response('<html></html>'));

        const request = api.fetch('https://www.harnessnation.com/horse/123');

        await vi.advanceTimersByTimeAsync(0);

        expect(fetchSpy).toHaveBeenCalledTimes(1);

        await vi.advanceTimersByTimeAsync(5_000);

        await expect(request).resolves.toBe('<html></html>');
        expect(fetchSpy).toHaveBeenCalledTimes(2);
        expect(api.requestCount).toBe(2);
    });

    it('uses the Retry-After header when provided', async () => {
        vi.useFakeTimers();
        const api = createAPI();

        const fetchSpy = vi.spyOn(globalThis, 'fetch')
            .mockResolvedValueOnce(response('Rate limited', 429, {
                'Retry-After': '2',
            }))
            .mockResolvedValueOnce(response('OK'));

        const request = api.fetch('https://www.harnessnation.com/horse/123');

        await vi.advanceTimersByTimeAsync(0);

        expect(fetchSpy).toHaveBeenCalledTimes(1);

        await vi.advanceTimersByTimeAsync(1_999);

        expect(fetchSpy).toHaveBeenCalledTimes(1);

        await vi.advanceTimersByTimeAsync(1);

        await expect(request).resolves.toBe('OK');
        expect(fetchSpy).toHaveBeenCalledTimes(2);
    });

    it('uses the custom retryOn predicate when provided', async () => {
        vi.useFakeTimers();
        const api = createAPI();

        const fetchSpy = vi.spyOn(globalThis, 'fetch')
            .mockResolvedValueOnce(response('Teapot', 418))
            .mockResolvedValueOnce(response('OK'));

        const request = api.fetch('https://www.harnessnation.com/horse/123', {
            retryOn: status => status === 418,
        });

        await vi.runAllTimersAsync();

        await expect(request).resolves.toBe('OK');
        expect(fetchSpy).toHaveBeenCalledTimes(2);
    });

    it('does not retry a default retryable status when the custom predicate rejects it', async () => {
        const api = createAPI();

        const fetchSpy = vi.spyOn(globalThis, 'fetch')
            .mockResolvedValue(response('Unavailable', 503));

        await expect(api.fetch('https://www.harnessnation.com/horse/123', {
            retryOn: () => false,
        })).rejects.toThrow('503 Service Unavailable');

        expect(fetchSpy).toHaveBeenCalledOnce();
    });

    it('stops retrying after the maximum retry count', async () => {
        vi.useFakeTimers();
        const api = createAPI();

        const fetchSpy = vi.spyOn(globalThis, 'fetch')
            .mockResolvedValue(response('Unavailable', 503));

        const request = expect(
            api.fetch('https://www.harnessnation.com/horse/123')
        ).rejects.toThrow(
            'Unable to communicate with HarnessNation. Please wait a few minutes and try again.'
        );

        await vi.runAllTimersAsync();
        await request;

        expect(fetchSpy).toHaveBeenCalledTimes(6);
        expect(api.requestCount).toBe(6);
    });
});