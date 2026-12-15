import Link from "next/link";
import { redirect } from "next/navigation";
import { createSupabaseServer } from "@/lib/supabase/server";
import ManualPixAdmin from "@/components/manual-pix-admin";

export const dynamic = "force-dynamic";

export default async function AdminPaymentsPage() {
  const supabase = await createSupabaseServer();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) redirect("/entrar");
  const { data: profile } = await supabase.from("profiles").select("role").eq("id", user.id).maybeSingle();
  if (profile?.role !== "admin") redirect("/admin");

  const { data: payments, error } = await supabase.from("manual_pix_payments")
    .select("id,user_id,payer_name,transaction_reference,amount_cents,status,created_at")
    .order("created_at", { ascending: false }).limit(100);

  return <main className="libraryPage">
    <header className="header"><Link className="brand" href="/">JURISMIND<span>CONFERÊNCIA DE PIX</span></Link><nav><Link href="/admin">Administração</Link><Link href="/painel">Painel</Link></nav></header>
    <section className="libraryIntro detailIntro"><p className="eyebrow">PAGAMENTOS MANUAIS</p><h1>Solicitações PIX.</h1><p>Confira o crédito diretamente no aplicativo da Caixa antes de aprovar. A aprovação libera o acesso Premium permanentemente.</p></section>
    {error ? <p>Não foi possível carregar as solicitações.</p> : <ManualPixAdmin payments={payments ?? []} />}
  </main>;
}
