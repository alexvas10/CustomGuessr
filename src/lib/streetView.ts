import * as turf from "@turf/turf";
import type { Location } from "./supabase";

const SV_METADATA_URL = "https://maps.googleapis.com/maps/api/streetview/metadata";
const BATCH_SIZE = 10;
const MAX_BATCHES = 10;
const TARGET_COUNT = 5;
const SEARCH_RADIUS_M = 500;

async function checkStreetView(
  lat: number,
  lng: number,
  apiKey: string
): Promise<Location | null> {
  const url = `${SV_METADATA_URL}?location=${lat},${lng}&radius=${SEARCH_RADIUS_M}&source=outdoor&key=${apiKey}`;
  const res = await fetch(url);
  if (!res.ok) return null;
  const data = await res.json();
  if (data.status !== "OK") return null;
  return {
    lat: data.location.lat,
    lng: data.location.lng,
    pano_id: data.pano_id,
  };
}

function randomPointInBbox(bbox: number[]): [number, number] {
  const [minLng, minLat, maxLng, maxLat] = bbox;
  const lng = minLng + Math.random() * (maxLng - minLng);
  const lat = minLat + Math.random() * (maxLat - minLat);
  return [lng, lat];
}

export async function generateLocations(
  geometry: GeoJSON.MultiPolygon,
  apiKey: string
): Promise<Location[]> {
  const bbox = turf.bbox(geometry);
  const found: Location[] = [];
  const seenPanoIds = new Set<string>();

  for (let batch = 0; batch < MAX_BATCHES && found.length < TARGET_COUNT; batch++) {
    const candidates: Array<[number, number]> = [];

    for (let i = 0; i < BATCH_SIZE; i++) {
      const [lng, lat] = randomPointInBbox(bbox as number[]);
      const point = turf.point([lng, lat]);
      if (turf.booleanPointInPolygon(point, geometry)) {
        candidates.push([lat, lng]);
      }
    }

    const results = await Promise.all(
      candidates.map(([lat, lng]) => checkStreetView(lat, lng, apiKey))
    );

    for (const loc of results) {
      if (loc && !seenPanoIds.has(loc.pano_id) && found.length < TARGET_COUNT) {
        seenPanoIds.add(loc.pano_id);
        found.push(loc);
      }
    }
  }

  return found;
}
