"use client";

import { useEffect, useRef } from "react";
import { APIProvider, useMap, Map } from "@vis.gl/react-google-maps";
import { useMapsLibrary } from "@vis.gl/react-google-maps";

type PanoramaProps = { panoId: string };

function PanoramaInner({ panoId }: PanoramaProps) {
  const containerRef = useRef<HTMLDivElement>(null);
  const svRef = useRef<google.maps.StreetViewPanorama | null>(null);
  const streetViewLib = useMapsLibrary("streetView");

  useEffect(() => {
    if (!streetViewLib || !containerRef.current) return;

    if (!svRef.current) {
      svRef.current = new google.maps.StreetViewPanorama(containerRef.current, {
        pano: panoId,
        addressControl: false,
        showRoadLabels: false,
        zoomControl: false,
        fullscreenControl: false,
        motionTracking: false,
        motionTrackingControl: false,
      });
    } else {
      svRef.current.setPano(panoId);
    }
  }, [streetViewLib, panoId]);

  return <div ref={containerRef} className="w-full h-full" />;
}

type StreetViewPaneProps = {
  apiKey: string;
  panoId: string;
};

export default function StreetViewPane({ apiKey, panoId }: StreetViewPaneProps) {
  return (
    <APIProvider apiKey={apiKey} libraries={["streetView"]}>
      <PanoramaInner panoId={panoId} />
    </APIProvider>
  );
}
