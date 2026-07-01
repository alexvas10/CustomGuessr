"use client";

import { useRef, useState, useEffect, useCallback } from "react";
import { APIProvider, Map, useMap } from "@vis.gl/react-google-maps";

type DrawMode = "add" | "cut";
type LatLng = { lat: number; lng: number };

type CompletedPolygon = {
  outerRing: LatLng[];
  holes: LatLng[][];
  overlay: google.maps.Polygon;
};

type DrawingMapInnerProps = {
  onGeometryChange: (geometry: GeoJSON.MultiPolygon) => void;
};

const BLUE = "#3b82f6";
const RED = "#ef4444";
const CLOSE_THRESHOLD_PX = 16;

function pixelDistance(map: google.maps.Map, a: LatLng, b: LatLng): number {
  const proj = map.getProjection();
  if (!proj) return Infinity;
  const scale = Math.pow(2, map.getZoom() ?? 0);
  const pa = proj.fromLatLngToPoint(new google.maps.LatLng(a));
  const pb = proj.fromLatLngToPoint(new google.maps.LatLng(b));
  if (!pa || !pb) return Infinity;
  return Math.sqrt(((pa.x - pb.x) * scale) ** 2 + ((pa.y - pb.y) * scale) ** 2);
}

function buildGeoJSON(completed: CompletedPolygon[]): GeoJSON.MultiPolygon {
  const toRing = (pts: LatLng[]): GeoJSON.Position[] => {
    const ring = pts.map((p) => [p.lng, p.lat] as GeoJSON.Position);
    ring.push(ring[0]);
    return ring;
  };
  return {
    type: "MultiPolygon",
    coordinates: completed.map(({ outerRing, holes }) => [
      toRing(outerRing),
      ...holes.map(toRing),
    ]),
  };
}

function DrawingMapInner({ onGeometryChange }: DrawingMapInnerProps) {
  const map = useMap();
  const [mode, setMode] = useState<DrawMode>("add");
  const modeRef = useRef<DrawMode>("add");
  modeRef.current = mode;

  const drawingPtsRef = useRef<LatLng[]>([]);
  const [drawingPts, setDrawingPts] = useState<LatLng[]>([]);
  drawingPtsRef.current = drawingPts;

  // imperative overlays for in-progress drawing
  const previewLineRef = useRef<google.maps.Polyline | null>(null);
  const firstPointCircleRef = useRef<google.maps.Circle | null>(null);

  // completed polygons
  const completedRef = useRef<CompletedPolygon[]>([]);
  const [completedCount, setCompletedCount] = useState(0);

  // attach click listener directly to map instance
  useEffect(() => {
    if (!map) return;
    const listener = map.addListener(
      "click",
      (e: google.maps.MapMouseEvent) => {
        if (!e.latLng) return;
        const pt = { lat: e.latLng.lat(), lng: e.latLng.lng() };
        const pts = drawingPtsRef.current;

        if (
          pts.length >= 3 &&
          pixelDistance(map, pt, pts[0]) < CLOSE_THRESHOLD_PX
        ) {
          closePolygonImperative(map, modeRef.current);
          return;
        }

        setDrawingPts((prev) => [...prev, pt]);
      }
    );
    return () => google.maps.event.removeListener(listener);
    // closePolygonImperative is stable (defined outside component)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [map]);

  // update preview overlays when drawingPts changes
  useEffect(() => {
    if (!map) return;

    previewLineRef.current?.setMap(null);
    firstPointCircleRef.current?.setMap(null);

    if (drawingPts.length === 0) return;

    const color = mode === "add" ? BLUE : RED;

    firstPointCircleRef.current = new google.maps.Circle({
      center: drawingPts[0],
      radius: 8,
      strokeColor: "#fff",
      strokeWeight: 2,
      fillColor: color,
      fillOpacity: 1,
      map,
      clickable: false,
    });

    if (drawingPts.length >= 2) {
      previewLineRef.current = new google.maps.Polyline({
        path: drawingPts,
        strokeColor: color,
        strokeWeight: 2,
        strokeOpacity: 0.8,
        map,
      });
    }
  }, [map, drawingPts, mode]);

  // stable imperative close — captured inside the map listener via ref
  const closePolygonImperative = useCallback(
    (mapInstance: google.maps.Map, currentMode: DrawMode) => {
      const pts = drawingPtsRef.current;
      if (pts.length < 3) return;

      previewLineRef.current?.setMap(null);
      previewLineRef.current = null;
      firstPointCircleRef.current?.setMap(null);
      firstPointCircleRef.current = null;
      setDrawingPts([]);

      const isHole = currentMode === "cut";

      if (isHole && completedRef.current.length > 0) {
        const last = completedRef.current[completedRef.current.length - 1];
        last.holes.push([...pts]);
        last.overlay.setMap(null);
        last.overlay = new google.maps.Polygon({
          paths: [last.outerRing, ...last.holes],
          strokeColor: BLUE,
          strokeWeight: 2,
          fillColor: BLUE,
          fillOpacity: 0.2,
          map: mapInstance,
        });
      } else {
        const overlay = new google.maps.Polygon({
          paths: [pts],
          strokeColor: BLUE,
          strokeWeight: 2,
          fillColor: BLUE,
          fillOpacity: 0.2,
          map: mapInstance,
        });
        completedRef.current = [...completedRef.current, { outerRing: [...pts], holes: [], overlay }];
        setCompletedCount((n) => n + 1);
      }

      onGeometryChange(buildGeoJSON(completedRef.current));
    },
    [onGeometryChange]
  );

  const closePolygon = () => {
    if (map) closePolygonImperative(map, modeRef.current);
  };

  const cancelDrawing = () => {
    previewLineRef.current?.setMap(null);
    previewLineRef.current = null;
    firstPointCircleRef.current?.setMap(null);
    firstPointCircleRef.current = null;
    setDrawingPts([]);
  };

  const clearAll = () => {
    cancelDrawing();
    completedRef.current.forEach((p) => p.overlay.setMap(null));
    completedRef.current = [];
    setCompletedCount(0);
    onGeometryChange({ type: "MultiPolygon", coordinates: [] });
  };

  const isDrawing = drawingPts.length > 0;
  const hasZones = completedCount > 0;

  const hint = isDrawing
    ? drawingPts.length >= 3
      ? 'Click the blue circle to close the shape, or press "Close shape".'
      : `Keep clicking to add points (${drawingPts.length} so far, need 3 to close).`
    : mode === "add"
    ? "Click anywhere on the map to start drawing a zone."
    : "Draw a polygon inside your zone to cut a hole in it.";

  return (
    <div className="flex flex-col gap-2 h-full">
      <div className="flex gap-2 flex-wrap">
        <button
          onClick={() => { setMode("add"); cancelDrawing(); }}
          className={`px-3 py-1.5 rounded text-sm font-medium transition-colors ${
            mode === "add" && !isDrawing
              ? "bg-blue-600 text-white"
              : "bg-gray-100 text-gray-700 hover:bg-gray-200"
          }`}
        >
          + Add zone
        </button>
        <button
          onClick={() => { setMode("cut"); cancelDrawing(); }}
          disabled={!hasZones || isDrawing}
          className={`px-3 py-1.5 rounded text-sm font-medium transition-colors disabled:opacity-40 ${
            mode === "cut" && !isDrawing
              ? "bg-red-600 text-white"
              : "bg-gray-100 text-gray-700 hover:bg-gray-200"
          }`}
        >
          ✂ Cut hole
        </button>

        {isDrawing && (
          <>
            <button
              onClick={closePolygon}
              disabled={drawingPts.length < 3}
              className="px-3 py-1.5 rounded text-sm font-medium bg-green-600 text-white disabled:opacity-40 hover:bg-green-700 transition-colors"
            >
              Close shape
            </button>
            <button
              onClick={cancelDrawing}
              className="px-3 py-1.5 rounded text-sm font-medium bg-gray-100 text-gray-700 hover:bg-gray-200"
            >
              Cancel
            </button>
          </>
        )}

        {hasZones && !isDrawing && (
          <button
            onClick={clearAll}
            className="px-3 py-1.5 rounded text-sm font-medium bg-gray-100 text-gray-700 hover:bg-gray-200 ml-auto"
          >
            Clear all
          </button>
        )}
      </div>

      <div className="flex-1 rounded-lg overflow-hidden border border-gray-200">
        <Map
          defaultCenter={{ lat: 43.7, lng: -79.4 }}
          defaultZoom={10}
          mapId="drawing-map"
          gestureHandling="greedy"
          disableDefaultUI
          style={{ width: "100%", height: "100%" }}
        />
      </div>

      <p className="text-xs text-gray-500">{hint}</p>
    </div>
  );
}

type DrawingMapProps = {
  apiKey: string;
  onGeometryChange: (geometry: GeoJSON.MultiPolygon) => void;
};

export default function DrawingMap({ apiKey, onGeometryChange }: DrawingMapProps) {
  return (
    <APIProvider apiKey={apiKey}>
      <DrawingMapInner onGeometryChange={onGeometryChange} />
    </APIProvider>
  );
}
