import { NextRequest, NextResponse } from "next/server";
import { supabase } from "@/lib/supabase";
import { haversineDistance, computeScore } from "@/lib/scoring";
import type { Location } from "@/lib/supabase";

export async function PATCH(
  req: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  const { id } = await params;
  const { guesses, playerName } = await req.json();

  const { data: session, error: sessionError } = await supabase
    .from("game_sessions")
    .select("*, zones(radius_m)")
    .eq("id", id)
    .single();

  if (sessionError || !session) {
    return NextResponse.json({ error: "Session not found" }, { status: 404 });
  }

  if (session.completed_at) {
    return NextResponse.json({ error: "Session already completed" }, { status: 409 });
  }

  const radiusM: number = (session.zones as { radius_m: number }).radius_m;
  const locations: Location[] = session.locations;

  const scoredGuesses = guesses.map(
    (guess: { lat: number; lng: number }, i: number) => {
      const actual = locations[i];
      const distance_m = haversineDistance(guess.lat, guess.lng, actual.lat, actual.lng);
      const score = computeScore(distance_m, radiusM);
      return { lat: guess.lat, lng: guess.lng, distance_m, score };
    }
  );

  const total_score = scoredGuesses.reduce(
    (sum: number, g: { score: number }) => sum + g.score,
    0
  );

  const { error: updateError } = await supabase
    .from("game_sessions")
    .update({
      guesses: scoredGuesses,
      total_score,
      player_name: playerName || null,
      completed_at: new Date().toISOString(),
    })
    .eq("id", id);

  if (updateError) {
    return NextResponse.json({ error: updateError.message }, { status: 500 });
  }

  return NextResponse.json({ guesses: scoredGuesses, total_score });
}
