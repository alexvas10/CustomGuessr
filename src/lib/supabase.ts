import { createClient, SupabaseClient } from "@supabase/supabase-js";

let _client: SupabaseClient | null = null;

export function getSupabase(): SupabaseClient {
  if (!_client) {
    _client = createClient(
      process.env.SUPABASE_URL!,
      process.env.SUPABASE_SERVICE_ROLE_KEY!
    );
  }
  return _client;
}

export const supabase = new Proxy({} as SupabaseClient, {
  get(_target, prop) {
    return (getSupabase() as unknown as Record<string | symbol, unknown>)[prop];
  },
});

export type Zone = {
  id: string;
  geometry: GeoJSON.MultiPolygon;
  area_m2: number;
  radius_m: number;
  created_at: string;
};

export type Location = {
  lat: number;
  lng: number;
  pano_id: string;
};

export type Guess = {
  lat: number;
  lng: number;
  distance_m: number;
  score: number;
};

export type GameSession = {
  id: string;
  zone_id: string;
  locations: Location[];
  guesses: Guess[] | null;
  total_score: number | null;
  player_name: string | null;
  completed_at: string | null;
  created_at: string;
};
