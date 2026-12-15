import { NextResponse } from "next/server";
import { createSupabaseServer } from "@/lib/supabase/server";

export async function POST(req: Request) {
  const s = await createSupabaseServer();
  const { data: { user } } = await s.auth.getUser();
  if (!user) return NextResponse.json({ error: "Faça login para utilizar a JURISMIND AI." }, { status: 401 });

  const { data: premiumPlan } = await s.from("plans").select("id")
    .eq("plan_key", "premium").eq("active", true).maybeSingle();
  let hasPremium = false;
  if (premiumPlan?.id) {
    const now = new Date().toISOString();
    const { data: subscription } = await s.from("subscriptions").select("id")
      .eq("user_id", user.id).eq("plan_id", premiumPlan.id).eq("status", "active")
      .or(`current_period_end.is.null,current_period_end.gt.${now}`).limit(1).maybeSingle();
    hasPremium = Boolean(subscription);
  }
  const { count: lifetimeUsed, error: lifetimeError } = await s.from("ai_usage")
    .select("id", { count: "exact", head: true }).eq("user_id", user.id);
  if (lifetimeError) return NextResponse.json({ error: "Não foi possível verificar seu limite de uso da IA." }, { status: 503 });
  if (!hasPremium && (lifetimeUsed || 0) >= 10) return NextResponse.json({
    error: "Você utilizou as 10 respostas disponíveis no plano gratuito. Faça upgrade para continuar.",
    code: "FREE_AI_LIMIT",
    used: lifetimeUsed || 0,
    limit: 10,
    upgradeUrl: "/assinatura",
  }, { status: 403 });

  const key = process.env.OPENAI_API_KEY;
  const model = process.env.OPENAI_MODEL || "gpt-6.3-astra";
  if (!key) return NextResponse.json({ error: "A IA está preparada, mas falta a variável privada OPENAI_API_KEY na Vercel." }, { status: 503 });

  const body = await req.json().catch(() => null);
  const messages = Array.isArray(body?.messages) ? body.messages.slice(-12) : [];
  if (!messages.length || messages.some((m: any) =>
    !["user", "assistant"].includes(m.role) || typeof m.content !== "string" || m.content.length > 6000
  )) return NextResponse.json({ error: "Mensagens inválidas." }, { status: 400 });

  const now = new Date();
  const minuteAgo = new Date(now.getTime() - 60000).toISOString();
  const dayAgo = new Date(now.getTime() - 86400000).toISOString();
  const [{ count: perMinute, error: minuteError }, { count: perDay, error: dayError }] = await Promise.all([
    s.from("ai_usage").select("*", { count: "exact", head: true }).eq("user_id", user.id).gte("requested_at", minuteAgo),
    s.from("ai_usage").select("*", { count: "exact", head: true }).eq("user_id", user.id).gte("requested_at", dayAgo),
  ]);
  if (minuteError || dayError) return NextResponse.json({ error: "Não foi possível verificar o limite de uso da IA." }, { status: 503 });
  if ((perMinute || 0) >= 5 || (perDay || 0) >= 50) {
    return NextResponse.json({ error: "Limite de uso da IA atingido. Tente novamente mais tarde." }, { status: 429 });
  }
  const instructions = "Você é a JURISMIND AI, assistente de educação jurídica brasileira. Explique com rigor. Não invente leis, artigos, súmulas, precedentes, processos, datas ou fontes. Se não tiver certeza da vigência ou entendimento, declare a limitação e recomende consulta às fontes oficiais. Diferencie lei, jurisprudência, doutrina e opinião. Não substitua advogado. Nunca apresente conteúdo gerado como questão oficial. Ao citar uma norma ou precedente, identifique os dados suficientes para que o estudante localize a fonte oficial. Não afirme que consultou uma fonte em tempo real se ela não foi fornecida ou efetivamente consultada.";
  try {
    const response = await fetch("https://api.openai.com/v1/responses", {
      method: "POST",
      headers: { "Authorization": "Bearer " + key, "Content-Type": "application/json" },
      body: JSON.stringify({
        model,
        instructions,
        input: messages.map((m: any) => ({ role: m.role, content: m.content })),
        store: false,
      }),
      signal: AbortSignal.timeout(45000),
    });
    const data = await response.json();
    if (!response.ok) return NextResponse.json({ error: "O provedor de IA recusou a solicitação. Verifique chave, modelo e saldo." }, { status: 502 });
    const answer = (data.output || []).flatMap((item: any) => item.content || [])
      .filter((item: any) => item.type === "output_text").map((item: any) => item.text).join("\n");
    if (!answer) return NextResponse.json({ error: "A IA não retornou texto." }, { status: 502 });
    const { error: usageError } = await s.from("ai_usage").insert({ user_id: user.id });
    if (usageError) return NextResponse.json({ error: "Não foi possível registrar o uso da IA." }, { status: 500 });
    const used = (lifetimeUsed || 0) + 1;
    return NextResponse.json({ answer, used, remaining: hasPremium ? null : Math.max(0, 10 - used), premium: hasPremium });
  } catch {
    return NextResponse.json({ error: "Falha de conexão com o serviço de IA." }, { status: 502 });
  }
}
