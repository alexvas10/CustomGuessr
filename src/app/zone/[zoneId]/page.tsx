import { notFound } from "next/navigation";
import Link from "next/link";
import { supabase } from "@/lib/supabase";
import StartGameButton from "./StartGameButton";

type Props = { params: Promise<{ zoneId: string }> };

export default async function ZonePage({ params }: Props) {
  const { zoneId } = await params;

  const { data: zone } = await supabase
    .from("zones")
    .select("id, area_m2")
    .eq("id", zoneId)
    .single();

  if (!zone) notFound();

  const { data: leaderboard } = await supabase
    .from("game_sessions")
    .select("id, player_name, total_score, completed_at")
    .eq("zone_id", zoneId)
    .not("completed_at", "is", null)
    .not("player_name", "is", null)
    .order("total_score", { ascending: false })
    .limit(10);

  const areaSqKm = (zone.area_m2 / 1_000_000).toFixed(1);

  return (
    <main className="min-h-screen bg-gray-50 p-6 flex flex-col items-center">
      <div className="w-full max-w-lg flex flex-col gap-6">
        <Link href="/" className="text-sm text-blue-600 hover:underline">
          ← Draw a new zone
        </Link>

        <div className="bg-white rounded-xl border border-gray-200 p-6 flex flex-col gap-4">
          <div className="flex items-start justify-between gap-4">
            <div>
              <h1 className="text-xl font-bold text-gray-900">Zone {zoneId.slice(0, 8)}…</h1>
              <p className="text-sm text-gray-500">{areaSqKm} km² playable area</p>
            </div>
            <StartGameButton zoneId={zoneId} />
          </div>
        </div>

        <div className="bg-white rounded-xl border border-gray-200 p-6">
          <h2 className="font-semibold text-gray-900 mb-4">Leaderboard</h2>
          {leaderboard && leaderboard.length > 0 ? (
            <ol className="flex flex-col gap-2">
              {leaderboard.map((entry, i) => (
                <li key={entry.id} className="flex items-center gap-3">
                  <span className="w-6 text-center text-sm text-gray-400 font-medium">
                    {i + 1}
                  </span>
                  <span className="flex-1 text-gray-800 truncate">{entry.player_name}</span>
                  <span className="font-semibold text-gray-900 tabular-nums">
                    {entry.total_score?.toLocaleString()}
                  </span>
                </li>
              ))}
            </ol>
          ) : (
            <p className="text-sm text-gray-400">No scores yet. Be the first to play!</p>
          )}
        </div>
      </div>
    </main>
  );
}
