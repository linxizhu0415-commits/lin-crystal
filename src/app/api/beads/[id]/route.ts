import { NextRequest, NextResponse } from "next/server";
import { CATEGORIES } from "@/lib/constants";
import { isAdminRequest, unauthorized } from "@/lib/admin-auth";
import { deleteLocalBead, saveLocalImage, updateLocalBead } from "@/lib/local-store";
import { getStorageBucket, getSupabaseAdmin, isSupabaseConfigured } from "@/lib/supabase/server";
import type { BeadCategory } from "@/lib/types";

export const runtime = "nodejs";

function readString(formData: FormData, key: string) {
  return String(formData.get(key) || "").trim();
}

function readNumber(formData: FormData, key: string) {
  const raw = formData.get(key);
  if (raw === null || raw === "") return undefined;
  const value = Number(raw);
  return Number.isFinite(value) ? value : undefined;
}

function readCategory(formData: FormData): BeadCategory | undefined {
  const category = readString(formData, "category") as BeadCategory;
  return CATEGORIES.includes(category) ? category : undefined;
}

async function uploadImage(file: File) {
  const supabase = getSupabaseAdmin();
  const bucket = getStorageBucket();
  const extension = file.name.split(".").pop()?.toLowerCase() || "jpg";
  const path = `beads/${crypto.randomUUID()}.${extension}`;
  const bytes = Buffer.from(await file.arrayBuffer());

  const { error } = await supabase.storage.from(bucket).upload(path, bytes, {
    contentType: file.type || "image/jpeg",
    upsert: false,
  });

  if (error) throw error;

  const { data } = supabase.storage.from(bucket).getPublicUrl(path);
  return {
    image_url: data.publicUrl,
    image_path: path,
  };
}

export async function PUT(request: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  if (!isAdminRequest(request)) {
    return unauthorized();
  }

  try {
    const { id } = await params;
    const formData = await request.formData();
    const image = formData.get("image");
    const payload: Record<string, string | number | boolean | null> = {};

    const name = readString(formData, "name");
    const englishName = readString(formData, "english_name");
    const effects = readString(formData, "effects");
    const category = readCategory(formData);
    const sizeMm = readNumber(formData, "size_mm");
    const price = readNumber(formData, "unit_price_bhd");
    const stock = readNumber(formData, "stock_quantity");

    if (name) payload.name = name;
    if (englishName) payload.english_name = englishName;
    if (effects || formData.has("effects")) payload.effects = effects;
    if (category) payload.category = category;
    if (sizeMm !== undefined) payload.size_mm = sizeMm;
    if (price !== undefined) payload.unit_price_bhd = price;
    if (stock !== undefined) payload.stock_quantity = Math.max(0, Math.floor(stock));
    if (formData.has("active")) payload.active = readString(formData, "active") !== "false";

    if (image instanceof File && image.size > 0) {
      Object.assign(payload, isSupabaseConfigured() ? await uploadImage(image) : await saveLocalImage(image));
    }

    if (!isSupabaseConfigured()) {
      const bead = await updateLocalBead(id, payload);
      return NextResponse.json({ bead, mode: "local" });
    }

    const supabase = getSupabaseAdmin();
    const { data, error } = await supabase
      .from("beads")
      .update(payload)
      .eq("id", id)
      .select("*")
      .single();

    if (error) throw error;

    return NextResponse.json({ bead: data });
  } catch (error) {
    return NextResponse.json(
      { error: error instanceof Error ? error.message : "Failed to update bead." },
      { status: 500 },
    );
  }
}

export async function DELETE(request: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  if (!isAdminRequest(request)) {
    return unauthorized();
  }

  try {
    const { id } = await params;

    if (!isSupabaseConfigured()) {
      await deleteLocalBead(id);
      return NextResponse.json({ ok: true, mode: "local" });
    }

    const supabase = getSupabaseAdmin();
    const { error } = await supabase.from("beads").delete().eq("id", id);

    if (error) throw error;

    return NextResponse.json({ ok: true });
  } catch (error) {
    return NextResponse.json(
      { error: error instanceof Error ? error.message : "Failed to delete bead." },
      { status: 500 },
    );
  }
}
