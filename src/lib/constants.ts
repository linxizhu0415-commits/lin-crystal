import type { BeadCategory, OrderStatus } from "@/lib/types";

export const BRAND_NAME = "LIN Crystal Jewelry";

export const CATEGORIES: BeadCategory[] = [
  "Rose Quartz",
  "Amethyst",
  "Tiger Eye",
  "Agate",
  "Fluorite",
  "Accessory",
  "Other",
];

export const ORDER_STATUS_LABELS: Record<OrderStatus, string> = {
  new: "New order",
  making: "Making",
  completed: "Completed",
  cancelled: "Cancelled",
};

export const DEFAULT_HANDMADE_FEE = 2;
