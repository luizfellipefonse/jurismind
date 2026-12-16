import { NextResponse } from "next/server";
import { createSupabaseServer } from "@/lib/supabase/server";

export async function POST(request: Request) {
  const supabase = await createSupabaseServer();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) return NextResponse.json({ error: "Faça login para continuar." }, { status: 401 });

  const body = await request.json().catch(() => null);
  const payerName = typeof body?.payerName === "string" ? body.payerName.trim().slice(0, 120) : "";
  const reference = typeof body?.transactionReference === "string"
    ? body.transactionReference.trim().slice(0, 160)
    : "";

  if (!payerName || !reference) {
    return NextResponse.json({ error: "Informe seu nome e o identificador/comprovante da transação." }, { status: 400 });
  }

  const { data: existing, error: lookupError } = await supabase
    .from("manual_pix_payments")
    .select("id,status")
    .eq("user_id", user.id)
    .eq("status", "pending")
    .limit(1)
    .maybeSingle();

  if (lookupError) {
    return NextResponse.json({ error: "Não foi possível verificar sua solicitação anterior." }, { status: 500 });
  }
  if (existing) {
    return NextResponse.json({ error: "Você já possui uma solicitação aguardando conferência." }, { status: 409 });
  }

  const { data, error } = await supabase.from("manual_pix_payments").insert({
    user_id: user.id,
    amount_cents: 1500,
    payer_name: payerName,
    transaction_reference: reference,
    status: "pending",
  }).select("id,status,created_at").single();

  // O índice único parcial também bloqueia duas solicitações simultâneas do mesmo usuário.
  if (error?.code === "23505") {
    return NextResponse.json({ error: "Você já possui uma solicitação aguardando conferência." }, { status: 409 });
  }
  if (error || !data) {
    return NextResponse.json({ error: "Não foi possível registrar sua solicitação." }, { status: 500 });
  }
  return NextResponse.json({ request: data });
}
