import { NextRequest, NextResponse } from "next/server";
import { isAdminRequest, unauthorized } from "@/lib/admin-auth";
import { createLocalOrder, listLocalOrders } from "@/lib/local-store";
import { getHandmadeFee } from "@/lib/money";
import { countSelectedBeads, makeOrderNumber } from "@/lib/orders";
import { getSupabaseAdmin, isSupabaseConfigured } from "@/lib/supabase/server";
import type { Bead } from "@/lib/types";

export const runtime = "nodejs";

type CreateOrderBody = {
  customerName?: string;
  customerPhone?: string;
  notes?: string;
  beadIds?: string[];
  designShareSlug?: string | null;
};

function normalizePhone(value: string) {
  return value.replace(/[^\d+]/g, "");
}

export async function GET(request: NextRequest) {
  if (!isAdminRequest(request)) {
    return unauthorized();
  }

  try {
    if (!isSupabaseConfigured()) {
      const orders = await listLocalOrders();
      return NextResponse.json({ orders, mode: "local" });
    }

    const supabase = getSupabaseAdmin();
    const { data, error } = await supabase
      .from("orders")
      .select("*, order_items(*)")
      .order("created_at", { ascending: false });

    if (error) throw error;

    return NextResponse.json({ orders: data || [] });
  } catch (error) {
    return NextResponse.json(
      { error: error instanceof Error ? error.message : "Failed to load orders." },
      { status: 500 },
    );
  }
}

export async function POST(request: NextRequest) {
  try {
    const body = (await request.json().catch(() => null)) as CreateOrderBody | null;
    const customerName = String(body?.customerName || "").trim();
    const customerPhone = normalizePhone(String(body?.customerPhone || "").trim());
    const notes = String(body?.notes || "").trim();
    const beadIds = Array.isArray(body?.beadIds) ? body.beadIds.filter(Boolean) : [];

    if (!customerName || !customerPhone) {
      return NextResponse.json({ error: "Name and phone are required." }, { status: 400 });
    }

    if (beadIds.length === 0) {
      return NextResponse.json({ error: "Please select at least one bead." }, { status: 400 });
    }

    if (!isSupabaseConfigured()) {
      const order = await createLocalOrder({
        customerName,
        customerPhone,
        notes,
        beadIds,
        designShareSlug: body?.designShareSlug || null,
      });

      return NextResponse.json({ order, mode: "local" }, { status: 201 });
    }

    const supabase = getSupabaseAdmin();
    const uniqueIds = Array.from(new Set(beadIds));
    const { data: beads, error: beadsError } = await supabase
      .from("beads")
      .select("*")
      .in("id", uniqueIds);

    if (beadsError) throw beadsError;

    const beadMap = new Map((beads || []).map((bead) => [bead.id, bead as Bead]));
    const selectedBeads = beadIds.map((id) => beadMap.get(id)).filter(Boolean) as Bead[];

    if (selectedBeads.length !== beadIds.length) {
      return NextResponse.json({ error: "Some selected beads are unavailable." }, { status: 400 });
    }

    const grouped = countSelectedBeads(selectedBeads);
    const insufficient = grouped.find(({ bead, quantity }) => bead.stock_quantity < quantity);

    if (insufficient) {
      return NextResponse.json(
        { error: `${insufficient.bead.english_name} does not have enough stock.` },
        { status: 400 },
      );
    }

    const beadTotal = selectedBeads.reduce((sum, bead) => sum + Number(bead.unit_price_bhd), 0);
    const handmadeFee = getHandmadeFee();
    const total = beadTotal + handmadeFee;

    const { data: order, error: orderError } = await supabase
      .from("orders")
      .insert({
        order_number: makeOrderNumber(),
        customer_name: customerName,
        customer_phone: customerPhone,
        notes,
        status: "new",
        bead_total_bhd: beadTotal,
        handmade_fee_bhd: handmadeFee,
        total_bhd: total,
        design_share_slug: body?.designShareSlug || null,
      })
      .select("*")
      .single();

    if (orderError) throw orderError;

    const orderItems = selectedBeads.map((bead, index) => ({
      order_id: order.id,
      bead_id: bead.id,
      bead_name: bead.name,
      bead_english_name: bead.english_name,
      bead_image_url: bead.image_url,
      category: bead.category,
      size_mm: bead.size_mm,
      unit_price_bhd: bead.unit_price_bhd,
      quantity: 1,
      position: index,
    }));

    const { data: insertedItems, error: itemsError } = await supabase
      .from("order_items")
      .insert(orderItems)
      .select("*");

    if (itemsError) throw itemsError;

    const stockUpdates = await Promise.all(
      grouped.map(({ bead, quantity }) =>
        supabase
          .from("beads")
          .update({ stock_quantity: Math.max(0, bead.stock_quantity - quantity) })
          .eq("id", bead.id),
      ),
    );
    const stockUpdateError = stockUpdates.find((result) => result.error)?.error;
    if (stockUpdateError) throw stockUpdateError;

    return NextResponse.json(
      {
        order: {
          ...order,
          order_items: insertedItems || [],
        },
      },
      { status: 201 },
    );
  } catch (error) {
    return NextResponse.json(
      { error: error instanceof Error ? error.message : "Failed to create order." },
      { status: 500 },
    );
  }
}
