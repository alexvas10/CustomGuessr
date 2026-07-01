"use client";

import { useState, useCallback, useEffect } from "react";
import { APIProvider, Map, AdvancedMarker, useMap } from "@vis.gl/react-google-maps";
import type { MapMouseEvent } from "@vis.gl/react-google-maps";

type GuessMapProps = {
  apiKey: string;
  zoneGeometry: GeoJSON.MultiPolygon;
  onConfirm: (lat: number, lng: number) => void;
  disabled?: boolean;
};

type PinState = { lat: number; lng: number } | null;

function boundsFromMultiPolygon(geometry: GeoJSON.MultiPolygon): google.maps.LatLngBoundsLiteral {
  let minLat = Infinity, maxLat = -Infinity, minLng = Infinity, maxLng = -Infinity;
  for (const polygon of geometry.coordinates) {
    for (const ring of polygon) {
      for (const [lng, lat] of ring) {
        if (lat < minLat) minLat = lat;
        if (lat > maxLat) maxLat = lat;
        if (lng < minLng) minLng = lng;
        if (lng > maxLng) maxLng = lng;
      }
    }
  }
  return { south: minLat, west: minLng, north: maxLat, east: maxLng };
}

function GuessMapInner({
  zoneGeometry,
  onConfirm,
  disabled,
}: Omit<GuessMapProps, "apiKey">) {
  const map = useMap();
  const [pin, setPin] = useState<PinState>(null);

  useEffect(() => {
    if (!map) return;
    const bounds = boundsFromMultiPolygon(zoneGeometry);
    map.fitBounds(bounds, 16);
  }, [map, zoneGeometry]);

  const handleClick = useCallback(
    (e: MapMouseEvent) => {
      if (disabled || !e.detail.latLng) return;
      setPin({ lat: e.detail.latLng.lat, lng: e.detail.latLng.lng });
    },
    [disabled]
  );

  return (
    <div className="flex flex-col gap-2 h-full">
      <div className="flex-1 rounded-lg overflow-hidden border border-gray-200">
        <Map
          mapId="guess-map"
          gestureHandling="greedy"
          onClick={handleClick}
          style={{ width: "100%", height: "100%" }}
          defaultCenter={{ lat: 20, lng: 0 }}
          defaultZoom={2}
        >
          {pin && (
            <AdvancedMarker position={pin} />
          )}
        </Map>
      </div>
      <button
        disabled={!pin || disabled}
        onClick={() => pin && onConfirm(pin.lat, pin.lng)}
        className="w-full py-2 rounded-lg bg-blue-600 text-white font-semibold disabled:opacity-40 hover:bg-blue-700 transition-colors"
      >
        Confirm guess
      </button>
    </div>
  );
}

export default function GuessMap({ apiKey, zoneGeometry, onConfirm, disabled }: GuessMapProps) {
  return (
    <APIProvider apiKey={apiKey}>
      <GuessMapInner zoneGeometry={zoneGeometry} onConfirm={onConfirm} disabled={disabled} />
    </APIProvider>
  );
}
