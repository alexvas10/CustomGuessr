"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";

export default function StartGameButton({ zoneId }: { zoneId: string }) {
  const router = useRouter();
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const start = async () => {
    setLoading(true);
    setError(null);
    try {
      const res = await fetch("/api/games", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ zoneId }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error);
      router.push(`/game/${data.sessionId}`);
    } catch (e) {
      setError(e instanceof Error ? e.message : "Failed to start game");
      setLoading(false);
    }
  };

  return (
    <div className="flex flex-col items-end gap-1">
      <button
        onClick={start}
        disabled={loading}
        className="px-5 py-2 rounded-lg bg-blue-600 text-white font-semibold disabled:opacity-40 hover:bg-blue-700 transition-colors whitespace-nowrap"
      >
        {loading ? "Finding locations…" : "Play →"}
      </button>
      {error && <p className="text-xs text-red-600">{error}</p>}
    </div>
  );
}
