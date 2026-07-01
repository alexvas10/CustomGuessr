import { NextRequest, NextResponse } from "next/server";
import { supabase } from "@/lib/supabase";

export async function GET(
  _req: NextRequest,
  { params }: { params: Promise<{ zoneId: string }> }
) {
  const { zoneId } = await params;

  const { data, error } = await supabase
    .from("game_sessions")
    .select("id, player_name, total_score, completed_at")
    .eq("zone_id", zoneId)
    .not("completed_at", "is", null)
    .not("player_name", "is", null)
    .order("total_score", { ascending: false })
    .limit(10);

  if (error) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }

  return NextResponse.json({ leaderboard: data });
}
