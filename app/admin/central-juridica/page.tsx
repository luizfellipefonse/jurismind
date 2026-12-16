import Link from "next/link";
import { redirect } from "next/navigation";
import { createSupabaseServer } from "@/lib/supabase/server";
import AdminLegalReview from "@/components/admin-legal-review";

export const dynamic = "force-dynamic";

export default async function AdminLegalPage() {
  const s = await createSupabaseServer();
  const { data: { user } } = await s.auth.getUser();
  if (!user) redirect("/entrar");
  const { data: profile } = await s.from("profiles").select("role").eq("id", user.id).maybeSingle();
  if (!profile || !["admin", "editor"].includes(profile.role)) redirect("/admin");

  const [{ data: articles }, { data: cases }, { data: amendments }] = await Promise.all([
    s.from("legal_articles").select("id,article_ref,heading,summary,official_url,source_checked_at,act:legal_acts(short_title,title),amendments:legal_amendments(id,amendment_act,change_description,official_url)").eq("status", "draft").order("article_ref").limit(100),
    s.from("jurisprudence_cases").select("id,court,identifier,title,branch,legal_issue,thesis,context,holding,status_label,status_checked_at,official_url,full_text_url").eq("status", "draft").order("court").order("identifier").limit(100),
    s.from("legal_amendments").select("id,amendment_act,amendment_number,amendment_year,effective_date,change_description,official_url,previous_text,current_text,change_type,amendment_act_url,article:legal_articles(article_ref,heading,act:legal_acts(short_title))").eq("status", "draft").order("created_at", { ascending: false }).limit(100),
  ]);

  return <main className="libraryPage">
    <header className="header"><Link className="brand" href="/">JURISMIND<span>REVISÃO DA CENTRAL JURÍDICA</span></Link><nav><Link href="/admin">Administração</Link><Link href="/painel">Painel</Link></nav></header>
    <section className="libraryIntro detailIntro"><p className="eyebrow">CONTROLE EDITORIAL</p><h1>Legislação e jurisprudência.</h1><p>Revise dispositivos, fontes oficiais, fichas de precedentes e histórico de alterações antes de liberar o conteúdo aos estudantes.</p></section>
    <AdminLegalReview articles={articles ?? []} cases={cases ?? []} amendments={amendments ?? []} />
  </main>;
}
