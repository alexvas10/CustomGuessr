import { NextRequest, NextResponse } from "next/server";
import { supabase } from "@/lib/supabase";
import { generateLocations } from "@/lib/streetView";

export async function POST(req: NextRequest) {
  const { zoneId } = await req.json();

  if (!zoneId) {
    return NextResponse.json({ error: "zoneId required" }, { status: 400 });
  }

  const { data: zone, error: zoneError } = await supabase
    .from("zones")
    .select("*")
    .eq("id", zoneId)
    .single();

  if (zoneError || !zone) {
    return NextResponse.json({ error: "Zone not found" }, { status: 404 });
  }

  const apiKey = process.env.GOOGLE_MAPS_SERVER_KEY!;
  const locations = await generateLocations(zone.geometry, apiKey);

  if (locations.length < 5) {
    return NextResponse.json(
      { error: "Could not find enough Street View coverage in this zone. Try a larger area." },
      { status: 422 }
    );
  }

  const { data: session, error: sessionError } = await supabase
    .from("game_sessions")
    .insert({ zone_id: zoneId, locations })
    .select("id")
    .single();

  if (sessionError || !session) {
    return NextResponse.json({ error: "Failed to create session" }, { status: 500 });
  }

  return NextResponse.json({ sessionId: session.id, locations });
}
