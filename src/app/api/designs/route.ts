import { NextRequest, NextResponse } from "next/server";
import { createLocalDesign, getLocalDesign } from "@/lib/local-store";
import { getBeadTotal } from "@/lib/pricing";
import { makeShareSlug } from "@/lib/orders";
import { getSupabaseAdmin, isSupabaseConfigured } from "@/lib/supabase/server";
import type { Bead } from "@/lib/types";

export const runtime = "nodejs";

type CreateDesignBody = {
  beadIds?: string[];
};

async function makeUniqueSlug() {
  const supabase = getSupabaseAdmin();

  for (let attempt = 0; attempt < 5; attempt += 1) {
    const slug = makeShareSlug();
    const { data, error } = await supabase
      .from("designs")
      .select("id")
      .eq("share_slug", slug)
      .maybeSingle();

    if (error) throw error;
    if (!data) return slug;
  }

  return `${makeShareSlug()}${Date.now().toString(36)}`;
}

export async function GET(request: NextRequest) {
  try {
    const slug = request.nextUrl.searchParams.get("slug") || "";

    if (!slug) {
      return NextResponse.json({ error: "Design slug is required." }, { status: 400 });
    }

    if (!isSupabaseConfigured()) {
      const { design, beads } = await getLocalDesign(slug);

      if (!design) {
        return NextResponse.json({ error: "Design not found." }, { status: 404 });
      }

      return NextResponse.json({ design, beads, mode: "local" });
    }

    const supabase = getSupabaseAdmin();
    const { data: design, error } = await supabase
      .from("designs")
      .select("*")
      .eq("share_slug", slug)
      .maybeSingle();

    if (error) throw error;

    if (!design) {
      return NextResponse.json({ error: "Design not found." }, { status: 404 });
    }

    const items = Array.isArray(design.items) ? design.items : [];
    const beadIds = items.map((item: { bead_id?: string }) => item.bead_id).filter(Boolean);
    const uniqueIds = Array.from(new Set(beadIds));
    const beads =
      uniqueIds.length > 0
        ? await supabase.from("beads").select("*").in("id", uniqueIds)
        : { data: [], error: null };

    if (beads.error) throw beads.error;

    return NextResponse.json({
      design,
      beads: beads.data || [],
    });
  } catch (error) {
    return NextResponse.json(
      { error: error instanceof Error ? error.message : "Failed to load design." },
      { status: 500 },
    );
  }
}

export async function POST(request: NextRequest) {
  try {
    const body = (await request.json().catch(() => null)) as CreateDesignBody | null;
    const beadIds = Array.isArray(body?.beadIds) ? body.beadIds.filter(Boolean) : [];

    if (beadIds.length === 0) {
      return NextResponse.json({ error: "Please select at least one bead." }, { status: 400 });
    }

    if (!isSupabaseConfigured()) {
      const design = await createLocalDesign(beadIds);
      return NextResponse.json({ design, mode: "local" }, { status: 201 });
    }

    const supabase = getSupabaseAdmin();
    const { data: beads, error: beadsError } = await supabase
      .from("beads")
      .select("*")
      .in("id", Array.from(new Set(beadIds)));

    if (beadsError) throw beadsError;

    const beadMap = new Map((beads || []).map((bead) => [bead.id, bead as Bead]));
    const selectedBeads = beadIds.map((id) => beadMap.get(id)).filter(Boolean) as Bead[];

    if (selectedBeads.length !== beadIds.length) {
      return NextResponse.json({ error: "Some selected beads are unavailable." }, { status: 400 });
    }

    const shareSlug = await makeUniqueSlug();
    const items = beadIds.map((beadId, index) => ({
      bead_id: beadId,
      position: index,
    }));

    const { data, error } = await supabase
      .from("designs")
      .insert({
        share_slug: shareSlug,
        items,
        bead_total_bhd: getBeadTotal(selectedBeads),
      })
      .select("*")
      .single();

    if (error) throw error;

    return NextResponse.json({ design: data }, { status: 201 });
  } catch (error) {
    return NextResponse.json(
      { error: error instanceof Error ? error.message : "Failed to save design." },
      { status: 500 },
    );
  }
}
