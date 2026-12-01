import { revalidatePath, revalidateTag } from "next/cache";
import { NextResponse } from "next/server";
import { getSupabaseServerClient } from "@/lib/supabase/server";

export async function POST(request) {
  try {
    const supabase = await getSupabaseServerClient();
    if (supabase) {
      const {
        data: { user },
      } = await supabase.auth.getUser();

      if (!user) {
        return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
      }
    }

    const body = await request.json().catch(() => ({}));
    const tags = Array.isArray(body.tags)
      ? body.tags
      : ["properties", "site-settings"];

    for (const tag of tags) {
      revalidateTag(tag, "max");
    }
    revalidatePath("/", "layout");

    return NextResponse.json({ revalidated: true, tags });
  } catch (error) {
    return NextResponse.json(
      { error: error?.message || "Failed to revalidate" },
      { status: 500 },
    );
  }
}
