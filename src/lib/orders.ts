import type { Bead } from "@/lib/types";

export function makeOrderNumber() {
  const now = new Date();
  const date = now.toISOString().slice(0, 10).replaceAll("-", "");
  const suffix = Math.random().toString(36).slice(2, 7).toUpperCase();
  return `LCD-${date}-${suffix}`;
}

export function makeShareSlug() {
  const first = Math.random().toString(36).slice(2, 8);
  const second = Math.random().toString(36).slice(2, 8);
  return `${first}${second}`;
}

export function countSelectedBeads(beads: Bead[]) {
  const counts = new Map<string, { bead: Bead; quantity: number }>();

  beads.forEach((bead) => {
    const existing = counts.get(bead.id);
    if (existing) {
      existing.quantity += 1;
      return;
    }

    counts.set(bead.id, { bead, quantity: 1 });
  });

  return Array.from(counts.values());
}
