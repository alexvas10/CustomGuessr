"use client";

import { formatDistance } from "@/lib/scoring";
import type { Guess } from "@/lib/supabase";

type ScoreDisplayProps = {
  guess: Guess;
  round: number;
  totalRounds: number;
  onNext: () => void;
  isLast: boolean;
};

export default function ScoreDisplay({
  guess,
  round,
  totalRounds,
  onNext,
  isLast,
}: ScoreDisplayProps) {
  const pct = Math.round((guess.score / 5000) * 100);

  return (
    <div className="flex flex-col items-center justify-center gap-6 p-8 text-center">
      <p className="text-sm text-gray-500 uppercase tracking-wide font-medium">
        Round {round} of {totalRounds}
      </p>

      <div className="relative w-32 h-32">
        <svg className="w-full h-full -rotate-90" viewBox="0 0 36 36">
          <circle cx="18" cy="18" r="15.9" fill="none" stroke="#e5e7eb" strokeWidth="3" />
          <circle
            cx="18"
            cy="18"
            r="15.9"
            fill="none"
            stroke={pct > 60 ? "#22c55e" : pct > 30 ? "#eab308" : "#ef4444"}
            strokeWidth="3"
            strokeDasharray={`${pct} ${100 - pct}`}
            strokeLinecap="round"
          />
        </svg>
        <div className="absolute inset-0 flex items-center justify-center flex-col">
          <span className="text-2xl font-bold">{guess.score.toLocaleString()}</span>
          <span className="text-xs text-gray-400">pts</span>
        </div>
      </div>

      <p className="text-gray-600">
        You were <strong>{formatDistance(guess.distance_m)}</strong> away
      </p>

      <button
        onClick={onNext}
        className="px-6 py-2 rounded-lg bg-blue-600 text-white font-semibold hover:bg-blue-700 transition-colors"
      >
        {isLast ? "See final score" : "Next round"}
      </button>
    </div>
  );
}
