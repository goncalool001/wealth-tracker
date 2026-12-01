import { afterEach, describe, expect, it, vi } from 'vitest';
import { act, renderHook, waitFor } from '@testing-library/react';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import type { ReactNode } from 'react';
import type { MetadataHolding } from '@/hooks/useAssetMetadata';

const store = new Map<string, object>();

vi.mock('@/hooks/useCurrentUid', () => ({ useCurrentUid: () => 'uid-1' }));
vi.mock('@/services/firestore/assetMetadataService', () => ({
  assetMetadataOverridesService: { list: async () => [] },
  assetMetadataCacheService: {
    list: async () => [...store].map(([id, doc]) => ({ id, ...doc })),
    set: async (_uid: string, id: string, doc: object) => {
      store.set(id, doc);
    },
  },
}));

const { useAssetMetadata } = await import('@/hooks/useAssetMetadata');

const etfBody = {
  symbol: 'IE00BK5BQT80',
  assetType: 'etf',
  countries: [{ name: 'United States', weight: 60 }],
  sectors: [{ name: 'Technology', weight: 35 }],
  industries: [],
  fetchedAt: new Date().toISOString(),
  source: 'justetf',
};

afterEach(() => {
  store.clear();
  vi.unstubAllGlobals();
});

describe('useAssetMetadata', () => {
  it('saves a slow lookup even when the holdings re-render while it runs', async () => {
    let release: () => void = () => {};
    const fetchMock = vi.fn(
      () =>
        new Promise<Response>((resolve) => {
          release = () => resolve(new Response(JSON.stringify(etfBody), { status: 200 }));
        }),
    );
    vi.stubGlobal('fetch', fetchMock);

    const qc = new QueryClient({ defaultOptions: { queries: { retry: false } } });
    const wrapper = ({ children }: { children: ReactNode }) => (
      <QueryClientProvider client={qc}>{children}</QueryClientProvider>
    );
    const holdings = (value: number): MetadataHolding[] => [
      { symbol: 'VWCE.DE', isin: 'IE00BK5BQT80', assetType: 'etf', marketValue: value },
    ];

    const { result, rerender } = renderHook(({ h }) => useAssetMetadata(h), {
      wrapper,
      initialProps: { h: holdings(100) },
    });
    await waitFor(() => expect(fetchMock).toHaveBeenCalledTimes(1));
    expect(result.current.pending.has('VWCE.DE')).toBe(true);

    // A price refresh hands the hook a new holdings array mid-lookup.
    rerender({ h: holdings(101) });
    rerender({ h: holdings(102) });
    expect(fetchMock).toHaveBeenCalledTimes(1);

    await act(async () => release());
    await waitFor(() => expect(result.current.metadata.get('VWCE.DE')?.countries[0]?.name).toBe('United States'));
    expect(result.current.missing).toHaveLength(0);
    expect(result.current.pending.size).toBe(0);
    expect(store.has('VWCE.DE')).toBe(true);
  });
});
