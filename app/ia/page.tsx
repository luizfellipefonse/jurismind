import Link from "next/link";
import { redirect } from "next/navigation";
import { createSupabaseServer } from "@/lib/supabase/server";
import AiTutor from "@/components/ai-tutor";

export const dynamic = "force-dynamic";

export default async function AiPage() {
  const s = await createSupabaseServer();
  const { data: { user } } = await s.auth.getUser();
  if (!user) redirect("/entrar");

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
  const { count: aiUsed, error: usageError } = await s.from("ai_usage")
    .select("id", { count: "exact", head: true }).eq("user_id", user.id);
  if (usageError) throw new Error("Não foi possível carregar o limite de uso da IA.");

  return (
    <main className="libraryPage">
      <header className="header">
        <Link className="brand" href="/">JURISMIND<span>INTELIGÊNCIA JURÍDICA</span></Link>
        <nav><Link href="/painel">Painel</Link></nav>
      </header>
      <section className="libraryIntro detailIntro">
        <p className="eyebrow">ASSISTENTE DE ESTUDOS</p>
        <h1>JURISMIND AI.</h1>
        <p>Um tutor para organizar o raciocínio jurídico. Respostas de IA podem conter erros e devem ser conferidas nas fontes oficiais.</p>
      </section>
      <AiTutor initialUsed={aiUsed ?? 0} isPremium={hasPremium} />
    </main>
  );
}
