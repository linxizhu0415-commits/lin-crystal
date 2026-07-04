import { NextRequest, NextResponse } from "next/server";
import { CATEGORIES } from "@/lib/constants";
import { isAdminRequest, unauthorized } from "@/lib/admin-auth";
import { createLocalBead, listLocalBeads, saveLocalImage } from "@/lib/local-store";
import { getStorageBucket, getSupabaseAdmin, isSupabaseConfigured } from "@/lib/supabase/server";
import type { BeadCategory } from "@/lib/types";

export const runtime = "nodejs";

function readString(formData: FormData, key: string) {
  return String(formData.get(key) || "").trim();
}

function readNumber(formData: FormData, key: string) {
  const value = Number(formData.get(key));
  return Number.isFinite(value) ? value : 0;
}

function readCategory(formData: FormData): BeadCategory {
  const category = readString(formData, "category") as BeadCategory;
  return CATEGORIES.includes(category) ? category : "Other";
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

export async function GET(request: NextRequest) {
  try {
    const adminMode = request.nextUrl.searchParams.get("admin") === "true";

    if (adminMode && !isAdminRequest(request)) {
      return unauthorized();
    }

    if (!isSupabaseConfigured()) {
      const beads = await listLocalBeads(adminMode);
      return NextResponse.json({ beads, mode: "local" });
    }

    const supabase = getSupabaseAdmin();

    let query = supabase.from("beads").select("*").order("category").order("name");

    if (!adminMode) {
      query = query.eq("active", true).gt("stock_quantity", 0);
    }

    const { data, error } = await query;

    if (error) throw error;

    return NextResponse.json({ beads: data || [] });
  } catch (error) {
    return NextResponse.json(
      { error: error instanceof Error ? error.message : "Failed to load beads." },
      { status: 500 },
    );
  }
}

export async function POST(request: NextRequest) {
  if (!isAdminRequest(request)) {
    return unauthorized();
  }

  try {
    const formData = await request.formData();
    const image = formData.get("image");
    const uploaded =
      image instanceof File && image.size > 0
        ? isSupabaseConfigured()
          ? await uploadImage(image)
          : await saveLocalImage(image)
        : { image_url: null, image_path: null };

    const payload = {
      name: readString(formData, "name"),
      english_name: readString(formData, "english_name"),
      image_url: uploaded.image_url,
      image_path: uploaded.image_path,
      size_mm: readNumber(formData, "size_mm"),
      unit_price_bhd: readNumber(formData, "unit_price_bhd"),
      stock_quantity: Math.max(0, Math.floor(readNumber(formData, "stock_quantity"))),
      category: readCategory(formData),
      effects: readString(formData, "effects"),
      active: readString(formData, "active") !== "false",
    };

    if (!payload.name || !payload.english_name || payload.size_mm <= 0) {
      return NextResponse.json({ error: "Name, English name and size are required." }, { status: 400 });
    }

    if (!isSupabaseConfigured()) {
      const bead = await createLocalBead(payload);
      return NextResponse.json({ bead, mode: "local" }, { status: 201 });
    }

    const supabase = getSupabaseAdmin();
    const { data, error } = await supabase.from("beads").insert(payload).select("*").single();

    if (error) throw error;

    return NextResponse.json({ bead: data }, { status: 201 });
  } catch (error) {
    return NextResponse.json(
      { error: error instanceof Error ? error.message : "Failed to create bead." },
      { status: 500 },
    );
  }
}
