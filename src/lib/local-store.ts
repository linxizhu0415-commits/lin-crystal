import crypto from "crypto";
import fs from "fs/promises";
import path from "path";
import { getHandmadeFee } from "@/lib/money";
import { getBeadTotal } from "@/lib/pricing";
import type { Bead, DesignItem, Order, OrderItem, OrderStatus } from "@/lib/types";

type LocalDesign = {
  id: string;
  share_slug: string;
  items: DesignItem[];
  bead_total_bhd: number;
  created_at: string;
};

type LocalDb = {
  beads: Bead[];
  orders: Order[];
  order_items: OrderItem[];
  designs: LocalDesign[];
};

const dataDir = path.join(process.cwd(), "data");
const dbPath = path.join(dataDir, "local-db.json");
const uploadsDir = path.join(process.cwd(), "public", "uploads");

const emptyDb: LocalDb = {
  beads: [],
  orders: [],
  order_items: [],
  designs: [],
};

async function readDb(): Promise<LocalDb> {
  await fs.mkdir(dataDir, { recursive: true });

  try {
    const raw = await fs.readFile(dbPath, "utf8");
    return { ...emptyDb, ...JSON.parse(raw) };
  } catch {
    await writeDb(emptyDb);
    return structuredClone(emptyDb);
  }
}

async function writeDb(db: LocalDb) {
  await fs.mkdir(dataDir, { recursive: true });
  await fs.writeFile(dbPath, JSON.stringify(db, null, 2), "utf8");
}

function now() {
  return new Date().toISOString();
}

export async function saveLocalImage(file: File) {
  await fs.mkdir(uploadsDir, { recursive: true });

  const extension = file.name.split(".").pop()?.toLowerCase().replace(/[^a-z0-9]/g, "") || "jpg";
  const filename = `${crypto.randomUUID()}.${extension}`;
  const diskPath = path.join(uploadsDir, filename);
  const bytes = Buffer.from(await file.arrayBuffer());

  await fs.writeFile(diskPath, bytes);

  return {
    image_url: `/uploads/${filename}`,
    image_path: `uploads/${filename}`,
  };
}

export async function listLocalBeads(adminMode: boolean) {
  const db = await readDb();
  const beads = adminMode
    ? db.beads
    : db.beads.filter((bead) => bead.active && bead.stock_quantity > 0);

  return [...beads].sort((a, b) => {
    const byCategory = a.category.localeCompare(b.category);
    return byCategory || a.english_name.localeCompare(b.english_name);
  });
}

export async function createLocalBead(payload: Omit<Bead, "id" | "created_at" | "updated_at">) {
  const db = await readDb();
  const timestamp = now();
  const bead: Bead = {
    ...payload,
    id: crypto.randomUUID(),
    created_at: timestamp,
    updated_at: timestamp,
  };

  db.beads.push(bead);
  await writeDb(db);
  return bead;
}

export async function updateLocalBead(id: string, payload: Partial<Bead>) {
  const db = await readDb();
  const index = db.beads.findIndex((bead) => bead.id === id);

  if (index === -1) {
    throw new Error("Bead not found.");
  }

  db.beads[index] = {
    ...db.beads[index],
    ...payload,
    id,
    updated_at: now(),
  };

  await writeDb(db);
  return db.beads[index];
}

export async function deleteLocalBead(id: string) {
  const db = await readDb();
  db.beads = db.beads.filter((bead) => bead.id !== id);
  await writeDb(db);
}

export async function getLocalDesign(shareSlug: string) {
  const db = await readDb();
  const design = db.designs.find((item) => item.share_slug === shareSlug) || null;
  const beadIds = Array.from(new Set((design?.items || []).map((item) => item.bead_id)));
  const beads = db.beads.filter((bead) => beadIds.includes(bead.id));

  return { design, beads };
}

export async function createLocalDesign(beadIds: string[]) {
  const db = await readDb();
  const beadMap = new Map(db.beads.map((bead) => [bead.id, bead]));
  const selectedBeads = beadIds.map((id) => beadMap.get(id)).filter(Boolean) as Bead[];

  if (selectedBeads.length !== beadIds.length) {
    throw new Error("Some selected beads are unavailable.");
  }

  const design: LocalDesign = {
    id: crypto.randomUUID(),
    share_slug: crypto.randomBytes(8).toString("hex"),
    items: beadIds.map((beadId, position) => ({ bead_id: beadId, position })),
    bead_total_bhd: getBeadTotal(selectedBeads),
    created_at: now(),
  };

  db.designs.push(design);
  await writeDb(db);
  return design;
}

export async function listLocalOrders() {
  const db = await readDb();

  return [...db.orders]
    .sort((a, b) => b.created_at.localeCompare(a.created_at))
    .map((order) => ({
      ...order,
      order_items: db.order_items.filter((item) => item.order_id === order.id),
    }));
}

export async function createLocalOrder(input: {
  customerName: string;
  customerPhone: string;
  notes: string;
  beadIds: string[];
  designShareSlug: string | null;
}) {
  const db = await readDb();
  const beadMap = new Map(db.beads.map((bead) => [bead.id, bead]));
  const selectedBeads = input.beadIds.map((id) => beadMap.get(id)).filter(Boolean) as Bead[];

  if (selectedBeads.length !== input.beadIds.length) {
    throw new Error("Some selected beads are unavailable.");
  }

  const beadTotal = getBeadTotal(selectedBeads);
  const handmadeFee = getHandmadeFee();
  const timestamp = now();
  const order: Order = {
    id: crypto.randomUUID(),
    order_number: `LCD-${timestamp.slice(0, 10).replaceAll("-", "")}-${crypto
      .randomBytes(3)
      .toString("hex")
      .toUpperCase()}`,
    customer_name: input.customerName,
    customer_phone: input.customerPhone,
    notes: input.notes,
    status: "new",
    bead_total_bhd: beadTotal,
    handmade_fee_bhd: handmadeFee,
    total_bhd: beadTotal + handmadeFee,
    design_share_slug: input.designShareSlug,
    created_at: timestamp,
  };

  const orderItems: OrderItem[] = selectedBeads.map((bead, position) => ({
    id: crypto.randomUUID(),
    order_id: order.id,
    bead_id: bead.id,
    bead_name: bead.name,
    bead_english_name: bead.english_name,
    bead_image_url: bead.image_url,
    category: bead.category,
    size_mm: bead.size_mm,
    unit_price_bhd: Number(bead.unit_price_bhd),
    quantity: 1,
    position,
  }));

  db.orders.push(order);
  db.order_items.push(...orderItems);
  await writeDb(db);

  return {
    ...order,
    order_items: orderItems,
  };
}

export async function updateLocalOrderStatus(id: string, status: OrderStatus) {
  const db = await readDb();
  const index = db.orders.findIndex((order) => order.id === id);

  if (index === -1) {
    throw new Error("Order not found.");
  }

  db.orders[index] = {
    ...db.orders[index],
    status,
  };

  await writeDb(db);

  return {
    ...db.orders[index],
    order_items: db.order_items.filter((item) => item.order_id === id),
  };
}
