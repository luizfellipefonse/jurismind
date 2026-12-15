import Link from "next/link";
import { redirect } from "next/navigation";
import { createSupabaseServer } from "@/lib/supabase/server";
import ManualPixPayment from "@/components/manual-pix-payment";

export const dynamic = "force-dynamic";

export default async function SubscriptionPage({ searchParams }: { searchParams: Promise<{ recurso?: string }> }) {
  const params = await searchParams;
  const supabase = await createSupabaseServer();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) redirect("/entrar");

  const [{ data: plans }, { data: subscription }] = await Promise.all([
    supabase.from("plans").select("id,plan_key,name,description,price_cents,billing_interval,features").eq("active", true).order("price_cents"),
    supabase.from("subscriptions").select("status,current_period_end,plan:plans(name)").eq("user_id", user.id).order("created_at", { ascending: false }).limit(1).maybeSingle(),
  ]);

  return (
    <main className="libraryPage">
      <header className="header">
        <Link className="brand" href="/">JURISMIND<span>PLANOS E ACESSO</span></Link>
        <nav><Link href="/painel">Painel</Link></nav>
      </header>
      <section className="libraryIntro detailIntro">
        <p className="eyebrow">PLANOS JURISMIND</p>
        <h1>Escolha como estudar.</h1>
        <p>Comece gratuitamente e evolua para o acesso completo quando quiser.</p>
        {params.recurso === "ia" && <p className="adminMessage">A JURISMIND AI faz parte do plano Premium. O acesso é liberado após a confirmação do pagamento.</p>}
      </section>
      <section className="contentCards">
        {(plans ?? []).map((plan: any) => (
          <article key={plan.id}>
            <small>{plan.plan_key.toUpperCase()}</small>
            <h2>{plan.name}</h2>
            <p>{plan.description}</p>
            <ul>{(Array.isArray(plan.features) ? plan.features : []).map((feature: string) => <li key={feature}>{feature}</li>)}</ul>
            <strong>
              {plan.price_cents === 0
                ? "Gratuito"
                : plan.price_cents == null
                  ? "Preço a definir"
                  : (plan.price_cents / 100).toLocaleString("pt-BR", { style: "currency", currency: "BRL" })}
            </strong>
            {plan.plan_key === "free" ? (
              <p className="editorialNotice">Até 10 respostas de questões no total por conta.</p>
            ) : (
              <p className="editorialNotice"><strong>Pagamento único · acesso permanente · sem renovação automática.</strong><br />O Premium é ativado após a conferência manual do recebimento na Caixa.</p>
            )}
          </article>
        ))}
      </section>
      <section className="libraryIntro">
        <p className="eyebrow">PAGAMENTO VIA PIX</p>
        <h2>Ative seu Premium</h2>
        <p>Pagamento único de R$ 15,00. O acesso é liberado após a conferência manual do recebimento na Caixa. Não há cobrança recorrente.</p>
      </section>
      <ManualPixPayment pixKey={process.env.CAIXA_PIX_KEY ?? ""} beneficiary={process.env.CAIXA_PIX_BENEFICIARY ?? ""} />
      {subscription && <p className="pendingNote">Acesso atual: {(subscription as any).plan?.name} · {subscription.status}</p>}
    </main>
  );
}
