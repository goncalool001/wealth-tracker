import * as echarts from 'echarts/core';
import { MapChart } from 'echarts/charts';
import { GeoComponent } from 'echarts/components';
import { feature } from 'topojson-client';
import { canonicalCountry } from '@/constants/countries';

export const WORLD_MAP = 'world';

const ANTARCTICA = '010';

let loading: Promise<ReadonlySet<string>> | null = null;

interface WorldFeatures {
  type: 'FeatureCollection';
  features: {
    type: 'Feature';
    id?: string | number;
    properties: { name?: string } | null;
    geometry: unknown;
  }[];
}

type Ring = number[][];

/**
 * Russia's far east and Fiji cross the 180° meridian, so a ring jumps from
 * +180 to −180 and ECharts draws a stripe across the whole map. Pin the
 * minority side of such a ring to the edge instead.
 */
function clampAntimeridian(ring: Ring): Ring {
  const crosses = ring.some((pt, i) => i > 0 && Math.abs(pt[0] - ring[i - 1][0]) > 180);
  if (!crosses) return ring;
  const east = ring.filter((pt) => pt[0] > 0).length >= ring.length / 2;
  return ring.map(([lng, lat]) => [east ? (lng < 0 ? 180 : lng) : lng > 0 ? -180 : lng, lat]);
}

function fixGeometry(geometry: unknown): unknown {
  const g = geometry as { type: string; coordinates: unknown } | null;
  if (g?.type === 'Polygon') {
    return { ...g, coordinates: (g.coordinates as Ring[]).map(clampAntimeridian) };
  }
  if (g?.type === 'MultiPolygon') {
    return {
      ...g,
      coordinates: (g.coordinates as Ring[][]).map((poly) => poly.map(clampAntimeridian)),
    };
  }
  return geometry;
}

/**
 * Registers the world outline map (Natural Earth 1:110m via world-atlas) with
 * ECharts, once. Loaded on demand so the ~100 KB of shapes stay out of the
 * main bundle. Resolves to the country names that have a shape, using the
 * app's own spelling ("United States", not "United States of America").
 */
export function loadWorldMap(): Promise<ReadonlySet<string>> {
  loading ??= import('world-atlas/countries-110m.json')
    .then((mod) => {
      const topology = (mod.default ?? mod) as unknown as Parameters<typeof feature>[0];
      const collection = feature(
        topology,
        topology.objects.countries as Parameters<typeof feature>[1],
      ) as unknown as WorldFeatures;
      const features = collection.features
        .filter((f) => String(f.id) !== ANTARCTICA)
        .map((f) => ({
          ...f,
          geometry: fixGeometry(f.geometry),
          properties: { name: canonicalCountry(f.properties?.name ?? '') },
        }));
      echarts.use([MapChart, GeoComponent]);
      // ECharts' registerMap typing predates GeoJSON generics; the shape is standard GeoJSON.
      echarts.registerMap(WORLD_MAP, { type: 'FeatureCollection', features } as never);
      return new Set<string>(features.map((f) => f.properties.name));
    })
    .catch((error: unknown) => {
      loading = null;
      throw error;
    });
  return loading as Promise<ReadonlySet<string>>;
}
