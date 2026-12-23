"use client";

import { useEffect } from "react";
import { FRONT, LEFT, RIGHT, SIDE } from "./brain-art";

const BEAT =
  "l40 0 l8 -8 l8 16 l10 -8 l30 0 l8 -34 l10 60 l9 -26 l27 0 l14 -12 l14 12 l36 0 l7 -18 l9 32 l8 -14 l40 0 l9 -46 l11 70 l9 -24 l30 0 l12 -10 l12 10 l39 0";
const WAVE = `M0 55 ${BEAT.repeat(8)}`;

const NODES = Array.from({ length: 28 }, (_, i) => ({
  x: ((i % 7) * 240 + ((i * 83) % 170)) % 1600,
  y: Math.floor(i / 7) * 240 + ((i * 137) % 160) + 20,
}));

export function BrainIntro() {
  useEffect(() => {
    const skip = () => document.querySelector(".login-stage")?.classList.add("skip");
    const remember = () => sessionStorage.setItem("welcome", "1");
    window.addEventListener("pointerdown", skip);
    window.addEventListener("submit", remember, true);
    return () => {
      window.removeEventListener("pointerdown", skip);
      window.removeEventListener("submit", remember, true);
    };
  }, []);

  return (
    <div className="brain-scene" aria-hidden>
      <svg className="brain-net" viewBox="0 0 1600 900" preserveAspectRatio="xMidYMid slice">
        {NODES.map((n, i) => (
          <g key={i}>
            {[NODES[i + 1], NODES[i + 7]].map(
              (to, j) => to && <line key={j} x1={n.x} y1={n.y} x2={to.x} y2={to.y} />,
            )}
            <circle cx={n.x} cy={n.y} r={i % 3 === 0 ? 4 : 2.5} />
          </g>
        ))}
      </svg>
      <div className="brain-burst" />
      {/* eslint-disable @next/next/no-img-element */}
      <img className="brain-center brain-side" src={SIDE} alt="" />
      <img className="brain-center brain-front" src={FRONT} alt="" />
      <img className="brain-half brain-left" src={LEFT} alt="" />
      <img className="brain-half brain-right" src={RIGHT} alt="" />
      {/* eslint-enable @next/next/no-img-element */}
      <div className="brain-floor" />
      <div className="ecg">
        <svg viewBox="0 0 3200 100" preserveAspectRatio="none">
          {["ecg-aura", "ecg-mid", "ecg-core"].map((layer) => (
            <path key={layer} className={layer} d={WAVE} vectorEffect="non-scaling-stroke" />
          ))}
        </svg>
      </div>
    </div>
  );
}