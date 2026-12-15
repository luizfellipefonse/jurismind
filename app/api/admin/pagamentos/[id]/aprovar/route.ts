import { NextResponse } from "next/server";
import { createSupabaseServer } from "@/lib/supabase/server";

export async function POST(_request: Request, context: { params: Promise<{ id: string }> }) {
  const supabase = await createSupabaseServer();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) return NextResponse.json({ error: "Faça login." }, { status: 401 });

  const { data: profile } = await supabase.from("profiles").select("role").eq("id", user.id).maybeSingle();
  if (profile?.role !== "admin") return NextResponse.json({ error: "Acesso restrito." }, { status: 403 });

  const { id } = await context.params;
  const { data, error } = await supabase.rpc("approve_manual_pix_payment", { p_payment_id: id });
  if (error) return NextResponse.json({ error: error.message || "Não foi possível aprovar." }, { status: 400 });
  return NextResponse.json({ result: data });
}
