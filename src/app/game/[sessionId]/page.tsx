import { notFound } from "next/navigation";
import { supabase } from "@/lib/supabase";
import GameClient from "./GameClient";

type Props = { params: Promise<{ sessionId: string }> };

export default async function GamePage({ params }: Props) {
  const { sessionId } = await params;

  const { data: session } = await supabase
    .from("game_sessions")
    .select("*, zones(geometry, radius_m)")
    .eq("id", sessionId)
    .single();

  if (!session) notFound();

  if (session.completed_at) {
    return (
      <main className="min-h-screen bg-gray-50 flex items-center justify-center p-6">
        <div className="bg-white rounded-xl border border-gray-200 p-8 text-center max-w-sm w-full">
          <h1 className="text-xl font-bold mb-2">Game already finished</h1>
          <p className="text-gray-500 text-sm mb-4">Final score: {session.total_score?.toLocaleString()} pts</p>
          <a href={`/zone/${session.zone_id}`} className="text-blue-600 hover:underline text-sm">
            View leaderboard →
          </a>
        </div>
      </main>
    );
  }

  const zone = session.zones as { geometry: GeoJSON.MultiPolygon; radius_m: number };

  return (
    <GameClient
      sessionId={sessionId}
      zoneId={session.zone_id}
      locations={session.locations}
      zoneGeometry={zone.geometry}
    />
  );
}
