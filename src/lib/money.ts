import { DEFAULT_HANDMADE_FEE } from "@/lib/constants";

export function formatBhd(value: number | string) {
  const amount = Number(value);

  return new Intl.NumberFormat("en-BH", {
    style: "currency",
    currency: "BHD",
    minimumFractionDigits: 3,
  }).format(Number.isFinite(amount) ? amount : 0);
}

export function getHandmadeFee() {
  const fee = Number(process.env.HANDMADE_FEE_BHD ?? process.env.NEXT_PUBLIC_HANDMADE_FEE_BHD);
  return Number.isFinite(fee) ? fee : DEFAULT_HANDMADE_FEE;
}

export function getClientHandmadeFee() {
  const fee = Number(process.env.NEXT_PUBLIC_HANDMADE_FEE_BHD);
  return Number.isFinite(fee) ? fee : DEFAULT_HANDMADE_FEE;
}
