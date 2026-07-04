import { NextRequest, NextResponse } from "next/server";
import { ORDER_STATUS_LABELS } from "@/lib/constants";
import { isAdminRequest, unauthorized } from "@/lib/admin-auth";
import { updateLocalOrderStatus } from "@/lib/local-store";
import { getSupabaseAdmin, isSupabaseConfigured } from "@/lib/supabase/server";
import type { OrderStatus } from "@/lib/types";

export async function PATCH(request: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  if (!isAdminRequest(request)) {
    return unauthorized();
  }

  try {
    const { id } = await params;
    const body = (await request.json().catch(() => null)) as { status?: OrderStatus } | null;
    const status = body?.status;

    if (!status || !(status in ORDER_STATUS_LABELS)) {
      return NextResponse.json({ error: "Invalid order status." }, { status: 400 });
    }

    if (!isSupabaseConfigured()) {
      const order = await updateLocalOrderStatus(id, status);
      return NextResponse.json({ order, mode: "local" });
    }

    const supabase = getSupabaseAdmin();
    const { data, error } = await supabase
      .from("orders")
      .update({ status })
      .eq("id", id)
      .select("*, order_items(*)")
      .single();

    if (error) throw error;

    return NextResponse.json({ order: data });
  } catch (error) {
    return NextResponse.json(
      { error: error instanceof Error ? error.message : "Failed to update order." },
      { status: 500 },
    );
  }
}
