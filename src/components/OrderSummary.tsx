"use client";

import { formatBhd, getClientHandmadeFee } from "@/lib/money";
import { buildPriceLines, getBeadTotal } from "@/lib/pricing";
import type { Bead } from "@/lib/types";

type OrderSummaryProps = {
  selectedBeads: Bead[];
};

export function OrderSummary({ selectedBeads }: OrderSummaryProps) {
  const lines = buildPriceLines(selectedBeads);
  const beadTotal = getBeadTotal(selectedBeads);
  const handmadeFee = getClientHandmadeFee();
  const total = beadTotal + handmadeFee;

  return (
    <section className="rounded-lg border border-slate-200 bg-white p-4">
      <div className="mb-3 flex items-center justify-between">
        <h2 className="text-lg font-semibold text-ink">Price summary</h2>
        <span className="text-sm text-slate-500">{selectedBeads.length} beads</span>
      </div>

      <div className="space-y-2">
        {lines.length === 0 ? (
          <p className="text-sm text-slate-500">No beads selected yet.</p>
        ) : (
          lines.map((line) => (
            <div key={line.bead.id} className="flex items-start justify-between gap-3 text-sm">
              <div>
                <p className="font-medium text-ink">{line.bead.english_name}</p>
                <p className="text-slate-500">
                  {line.quantity} × {formatBhd(line.bead.unit_price_bhd)}
                </p>
              </div>
              <strong className="whitespace-nowrap text-ink">{formatBhd(line.subtotal)}</strong>
            </div>
          ))
        )}
      </div>

      <div className="mt-4 space-y-2 border-t border-slate-200 pt-3 text-sm">
        <div className="flex justify-between">
          <span className="text-slate-500">Beads subtotal</span>
          <strong>{formatBhd(beadTotal)}</strong>
        </div>
        <div className="flex justify-between">
          <span className="text-slate-500">Handmade fee</span>
          <strong>{formatBhd(handmadeFee)}</strong>
        </div>
        <div className="flex justify-between text-base">
          <span className="font-semibold">Final total</span>
          <strong className="text-pine">{formatBhd(total)}</strong>
        </div>
      </div>
    </section>
  );
}
