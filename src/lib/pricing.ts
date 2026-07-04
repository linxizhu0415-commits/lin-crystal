import type { Bead, PriceLine } from "@/lib/types";

export function buildPriceLines(selectedBeads: Bead[]): PriceLine[] {
  const grouped = new Map<string, PriceLine>();

  selectedBeads.forEach((bead) => {
    const existing = grouped.get(bead.id);

    if (existing) {
      existing.quantity += 1;
      existing.subtotal += Number(bead.unit_price_bhd);
      return;
    }

    grouped.set(bead.id, {
      bead,
      quantity: 1,
      subtotal: Number(bead.unit_price_bhd),
    });
  });

  return Array.from(grouped.values());
}

export function getBeadTotal(selectedBeads: Bead[]) {
  return selectedBeads.reduce((sum, bead) => sum + Number(bead.unit_price_bhd), 0);
}
