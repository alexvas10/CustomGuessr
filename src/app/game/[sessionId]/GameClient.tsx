"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import dynamic from "next/dynamic";
import ScoreDisplay from "@/components/ScoreDisplay";
import type { Location, Guess } from "@/lib/supabase";
import { haversineDistance, computeScore } from "@/lib/scoring";

const StreetViewPane = dynamic(() => import("@/components/StreetViewPane"), { ssr: false });
const GuessMap = dynamic(() => import("@/components/GuessMap"), { ssr: false });

const API_KEY = process.env.NEXT_PUBLIC_GOOGLE_MAPS_API_KEY!;

type Phase = "guessing" | "result" | "name-entry" | "submitting";

type Props = {
  sessionId: string;
  zoneId: string;
  locations: Location[];
  zoneGeometry: GeoJSON.MultiPolygon;
};

export default function GameClient({ sessionId, zoneId, locations, zoneGeometry }: Props) {
  const router = useRouter();
  const [round, setRound] = useState(0); // 0-indexed
  const [phase, setPhase] = useState<Phase>("guessing");
  const [guesses, setGuesses] = useState<Guess[]>([]);
  const [currentGuess, setCurrentGuess] = useState<Guess | null>(null);
  const [playerName, setPlayerName] = useState("");
  const [submitError, setSubmitError] = useState<string | null>(null);

  const totalRounds = locations.length;
  const currentLocation = locations[round];

  const handleConfirmGuess = (lat: number, lng: number) => {
    const actual = currentLocation;
    // We don't know radius_m client-side — score will be recalculated server-side on submit.
    // For display purposes, use a placeholder score; server score is authoritative.
    const distance_m = haversineDistance(lat, lng, actual.lat, actual.lng);
    const guess: Guess = { lat, lng, distance_m, score: 0 };
    setCurrentGuess(guess);
    setPhase("result");
  };

  const handleNext = () => {
    if (!currentGuess) return;
    const newGuesses = [...guesses, currentGuess];
    setGuesses(newGuesses);

    if (round + 1 >= totalRounds) {
      setPhase("name-entry");
    } else {
      setRound(round + 1);
      setCurrentGuess(null);
      setPhase("guessing");
    }
  };

  const handleSubmit = async () => {
    setPhase("submitting");
    setSubmitError(null);

    const payload = guesses.map((g) => ({ lat: g.lat, lng: g.lng }));

    try {
      const res = await fetch(`/api/games/${sessionId}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ guesses: payload, playerName: playerName.trim() || null }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error);
      router.push(`/zone/${zoneId}?score=${data.total_score}`);
    } catch (e) {
      setSubmitError(e instanceof Error ? e.message : "Failed to submit");
      setPhase("name-entry");
    }
  };

  if (phase === "name-entry" || phase === "submitting") {
    const total = guesses.reduce((s, g) => s + g.score, 0);
    return (
      <main className="min-h-screen bg-gray-50 flex items-center justify-center p-6">
        <div className="bg-white rounded-xl border border-gray-200 p-8 w-full max-w-sm flex flex-col gap-4">
          <h2 className="text-xl font-bold text-gray-900 text-center">Game over!</h2>
          <p className="text-center text-gray-500 text-sm">
            Your score will be calculated and posted to the leaderboard.
          </p>
          <input
            type="text"
            placeholder="Enter your name (optional)"
            value={playerName}
            onChange={(e) => setPlayerName(e.target.value)}
            maxLength={32}
            className="border border-gray-200 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
          />
          {submitError && (
            <p className="text-xs text-red-600">{submitError}</p>
          )}
          <button
            onClick={handleSubmit}
            disabled={phase === "submitting"}
            className="w-full py-2 rounded-lg bg-blue-600 text-white font-semibold disabled:opacity-40 hover:bg-blue-700 transition-colors"
          >
            {phase === "submitting" ? "Saving…" : "See results →"}
          </button>
        </div>
      </main>
    );
  }

  if (phase === "result" && currentGuess) {
    return (
      <main className="min-h-screen bg-gray-50 flex items-center justify-center p-6">
        <div className="bg-white rounded-xl border border-gray-200 w-full max-w-sm">
          <ScoreDisplay
            guess={currentGuess}
            round={round + 1}
            totalRounds={totalRounds}
            onNext={handleNext}
            isLast={round + 1 >= totalRounds}
          />
        </div>
      </main>
    );
  }

  return (
    <main className="flex flex-col h-screen bg-gray-900">
      <div className="flex items-center justify-between px-4 py-2 bg-gray-800 text-white text-sm">
        <span className="font-medium">CustomGuessr</span>
        <span className="text-gray-400">Round {round + 1} / {totalRounds}</span>
      </div>

      <div className="flex flex-1 overflow-hidden">
        {/* Street View */}
        <div className="flex-1">
          <StreetViewPane apiKey={API_KEY} panoId={currentLocation.pano_id} />
        </div>

        {/* Guess map sidebar */}
        <div className="w-80 bg-gray-800 p-3 flex flex-col">
          <GuessMap
            apiKey={API_KEY}
            zoneGeometry={zoneGeometry}
            onConfirm={handleConfirmGuess}
            disabled={phase !== "guessing"}
          />
        </div>
      </div>
    </main>
  );
}
