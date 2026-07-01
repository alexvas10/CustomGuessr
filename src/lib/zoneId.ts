import type { Feature, MultiPolygon, Position } from "geojson";

function roundCoord(n: number): number {
  return Math.round(n * 1e5) / 1e5;
}

function normalizeRing(ring: Position[]): Position[] {
  const rounded = ring.map(([lng, lat]) => [roundCoord(lng), roundCoord(lat)]);
  // close the ring if needed
  const first = rounded[0];
  const last = rounded[rounded.length - 1];
  if (first[0] !== last[0] || first[1] !== last[1]) {
    rounded.push([...first]);
  }
  return rounded;
}

function ringKey(ring: Position[]): string {
  return ring[0]?.join(",") ?? "";
}

function polygonCentroid(rings: Position[][]): [number, number] {
  const outer = rings[0];
  const lat = outer.reduce((s, p) => s + p[1], 0) / outer.length;
  const lng = outer.reduce((s, p) => s + p[0], 0) / outer.length;
  return [lat, lng];
}

export function normalizeGeometry(geometry: MultiPolygon): MultiPolygon {
  const normalizedPolygons = geometry.coordinates.map((polygon) => {
    const normalizedRings = polygon.map(normalizeRing);
    // outer ring stays first, sort inner rings (holes) by first coordinate
    const [outer, ...holes] = normalizedRings;
    holes.sort((a, b) => ringKey(a).localeCompare(ringKey(b)));
    return [outer, ...holes];
  });

  // sort polygons by centroid (lat then lng)
  normalizedPolygons.sort((a, b) => {
    const [latA, lngA] = polygonCentroid(a);
    const [latB, lngB] = polygonCentroid(b);
    return latA !== latB ? latA - latB : lngA - lngB;
  });

  return { type: "MultiPolygon", coordinates: normalizedPolygons };
}

export async function hashGeometry(geometry: MultiPolygon): Promise<string> {
  const normalized = normalizeGeometry(geometry);
  const json = JSON.stringify(normalized);
  const bytes = new TextEncoder().encode(json);
  const hashBuffer = await crypto.subtle.digest("SHA-256", bytes);
  const hashArray = Array.from(new Uint8Array(hashBuffer));
  return hashArray.map((b) => b.toString(16).padStart(2, "0")).join("").slice(0, 16);
}
