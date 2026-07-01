"use client";

import { useState, useCallback } from "react";
import { useRouter } from "next/navigation";
import dynamic from "next/dynamic";

const DrawingMap = dynamic(() => import("@/components/DrawingMap"), { ssr: false });

const API_KEY = process.env.NEXT_PUBLIC_GOOGLE_MAPS_API_KEY!;

export default function HomePage() {
  const router = useRouter();
  const [geometry, setGeometry] = useState<GeoJSON.MultiPolygon | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const handleGeometryChange = useCallback((geo: GeoJSON.MultiPolygon) => {
    setGeometry(geo.coordinates.length > 0 ? geo : null);
  }, []);

  const handlePlay = async () => {
    if (!geometry) return;
    setLoading(true);
    setError(null);

    try {
      const res = await fetch("/api/zones", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ geometry }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error);
      router.push(`/zone/${data.id}`);
    } catch (e) {
      setError(e instanceof Error ? e.message : "Something went wrong");
      setLoading(false);
    }
  };

  return (
    <main className="flex flex-col h-screen p-4 gap-4 bg-gray-50">
      <header className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-gray-900">CustomGuessr</h1>
          <p className="text-sm text-gray-500">Draw any region. Guess any street.</p>
        </div>
        <button
          onClick={handlePlay}
          disabled={!geometry || loading}
          className="px-5 py-2 rounded-lg bg-blue-600 text-white font-semibold disabled:opacity-40 hover:bg-blue-700 transition-colors"
        >
          {loading ? "Creating…" : "Play this zone →"}
        </button>
      </header>

      {error && (
        <div className="rounded-lg bg-red-50 border border-red-200 text-red-700 px-4 py-2 text-sm">
          {error}
        </div>
      )}

      <div className="flex-1">
        <DrawingMap apiKey={API_KEY} onGeometryChange={handleGeometryChange} />
      </div>
    </main>
  );
}
