import { NextRequest, NextResponse } from "next/server";
import * as turf from "@turf/turf";
import { hashGeometry, normalizeGeometry } from "@/lib/zoneId";
import { supabase } from "@/lib/supabase";

export async function POST(req: NextRequest) {
  const body = await req.json();
  const geometry: GeoJSON.MultiPolygon = body.geometry;

  if (!geometry || geometry.type !== "MultiPolygon") {
    return NextResponse.json({ error: "Invalid geometry" }, { status: 400 });
  }

  const normalized = normalizeGeometry(geometry);
  const id = await hashGeometry(normalized);
  const area_m2 = turf.area(normalized);
  const radius_m = Math.sqrt(area_m2 / Math.PI);

  const { error } = await supabase
    .from("zones")
    .upsert({ id, geometry: normalized, area_m2, radius_m }, { onConflict: "id", ignoreDuplicates: true });

  if (error) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }

  return NextResponse.json({ id });
}
