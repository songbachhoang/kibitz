"use client";
import { useEffect, useRef, useState } from "react";
import { formatEval, winPct } from "@/lib/analysis";
import type { MoveReview, PositionEval } from "@/lib/types";

/** Vertical bar: White's share of the winning chances. Flips with the board. */
export function EvalBar({ e, flipped }: { e?: PositionEval; flipped: boolean }) {
  const w = e ? winPct(e) : 50;
  const label = formatEval(e);
  const whiteEnd = flipped ? "top" : "bottom";
  const blackEnd = flipped ? "bottom" : "top";
  const labelAtWhite = w >= 50;
  return (
    <div className="relative w-4 flex-none overflow-hidden rounded-md bg-[#2b2f3a] ring-1 ring-[#2b2f3a] sm:w-5" role="img" aria-label={`Evaluation ${label || "unknown"}`}>
      <div className="absolute inset-x-0 bg-white transition-[height] duration-300" style={{ height: `${w}%`, [whiteEnd]: 0 }} />
      <span
        className={`absolute inset-x-0 hidden text-center text-[10px] font-bold sm:block ${labelAtWhite ? "text-[#2b2f3a]" : "text-white"}`}
        style={{ [labelAtWhite ? whiteEnd : blackEnd]: 4 }}
      >
        {label}
      </span>
    </div>
  );
}

const MARK: Partial<Record<MoveReview["cls"], string>> = { mistake: "#ff9a3c", blunder: "#ff5a4e", inaccuracy: "#f2c94c", great: "#2e90fa", brilliant: "#0ba5ec" };

/** Area chart of White's winning chances over the game. Click to jump to a move. */
export function EvalGraph({
  evals,
  moves,
  ply,
  onPick,
}: {
  evals: PositionEval[];
  moves: MoveReview[];
  ply: number;
  onPick: (ply: number) => void;
}) {
  const ref = useRef<HTMLDivElement>(null);
  const [W, setW] = useState(0);
  const H = 96;
  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    const ro = new ResizeObserver(() => setW(el.clientWidth));
    ro.observe(el);
    return () => ro.disconnect();
  }, []);
  const n = Math.max(evals.length - 1, 1);
  const x = (i: number) => (i / n) * W;
  const y = (e: PositionEval) => H - (winPct(e) / 100) * H;
  const pts = evals.map((e, i) => `${x(i)},${y(e)}`).join(" ");
  return (
    <div ref={ref} className="relative h-24 w-full cursor-pointer overflow-hidden rounded-lg bg-[#2b2f3a] ring-1 ring-[#2b2f3a]">
      {W > 0 && (
        <svg
          width={W}
          height={H}
          className="absolute inset-0"
          role="img"
          aria-label="Winning chances across the game. Click to jump to a move."
          onClick={(ev) => {
            const r = (ev.currentTarget as SVGSVGElement).getBoundingClientRect();
            onPick(Math.round(((ev.clientX - r.left) / r.width) * n));
          }}
        >
          <polygon points={`0,${H} ${pts} ${x(evals.length - 1)},${H}`} fill="#fff" />
          <line x1={0} x2={W} y1={H / 2} y2={H / 2} stroke="#8a91a5" strokeDasharray="3 3" />
          <line x1={x(ply)} x2={x(ply)} y1={0} y2={H} stroke="#6f8fd6" strokeWidth={2} />
          {moves.map((m) =>
            MARK[m.cls] && evals[m.ply] ? (
              <circle key={m.ply} cx={x(m.ply)} cy={y(evals[m.ply])} r={m.cls === "inaccuracy" ? 3.5 : 5} fill={MARK[m.cls]} stroke="#fff" strokeWidth={1.5} />
            ) : null,
          )}
        </svg>
      )}
    </div>
  );
}
