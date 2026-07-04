"use client";

import clsx from "clsx";
import { BeadAvatar } from "@/components/BeadAvatar";
import type { Bead } from "@/lib/types";

type BraceletPreviewProps = {
  beads: Bead[];
};

export function BraceletPreview({ beads }: BraceletPreviewProps) {
  const count = beads.length;
  const rx = count < 12 ? 33 : 39;
  const ry = count < 12 ? 25 : 31;

  return (
    <div className="relative mx-auto aspect-[4/3] w-full max-w-[520px] overflow-hidden rounded-lg border border-slate-200 bg-white/80 shadow-inner">
      <div className="absolute inset-6 rounded-[50%] border border-dashed border-slate-300" />

      {count === 0 ? (
        <div className="absolute inset-0 flex items-center justify-center p-8 text-center text-sm text-slate-500">
          Tap beads to build a custom bracelet preview.
        </div>
      ) : (
        beads.map((bead, index) => {
          const angle = count === 1 ? -Math.PI / 2 : (2 * Math.PI * index) / count - Math.PI / 2;
          const left = 50 + Math.cos(angle) * rx;
          const top = 50 + Math.sin(angle) * ry;
          const visualSize = bead.category === "Accessory" ? "sm" : bead.size_mm >= 10 ? "lg" : "md";

          return (
            <div
              key={`${bead.id}-${index}`}
              className={clsx(
                "absolute -translate-x-1/2 -translate-y-1/2 rounded-full",
                "drop-shadow-[0_10px_12px_rgba(27,36,34,0.16)]",
              )}
              style={{ left: `${left}%`, top: `${top}%` }}
              title={`${bead.english_name} · ${bead.size_mm}mm`}
            >
              <BeadAvatar bead={bead} size={visualSize} />
            </div>
          );
        })
      )}
    </div>
  );
}
