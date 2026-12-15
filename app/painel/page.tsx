import Link from "next/link";
import { redirect } from "next/navigation";
import { createServerClient } from "@supabase/ssr";
import { cookies } from "next/headers";

export default async function DashboardPage() {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const key = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;
  if (!url || !key) return <main className="authPage"><section className="authCard"><h1>Configuração pendente</h1><p>Conecte o projeto Supabase para ativar a área do aluno.</p><Link href="/">Voltar</Link></section></main>;
  const cookieStore = await cookies();
  const supabase = createServerClient(url, key, {
    cookies: {
      getAll() { return cookieStore.getAll(); },
      setAll(values: { name: string; value: string; options?: any }[]) { try { values.forEach(({ name, value, options }) => cookieStore.set(name, value, options)); } catch {} },
    },
  });
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) redirect("/entrar");
  const [{ data: profile }, { count: subjectCount }, { count: topicCount }, { count: questionCount }] = await Promise.all([
    supabase.from("profiles").select("full_name,learning_goal").eq("id", user.id).maybeSingle(),
    supabase.from("subjects").select("*", { count: "exact", head: true }),
    supabase.from("topics").select("*", { count: "exact", head: true }),
    supabase.from("questions").select("*", { count: "exact", head: true }).eq("status", "published"),
  ]);
  return (
    <main className="dashboard">
      <header className="header"><Link className="brand" href="/">JURISMIND<span>ÁREA DO ESTUDANTE</span></Link><nav><Link href="/disciplinas">Disciplinas</Link><form action="/auth/logout" method="post"><button className="navButton">Sair</button></form></nav></header>
      <section className="dashContent">
        <p className="eyebrow">PAINEL DO ALUNO</p>
        <h1>Bem-vindo{profile?.full_name ? `, ${profile.full_name}` : ""}.</h1>
        <p>Seu ambiente de estudos jurídicos, organizado para aprender com método e fontes confiáveis.</p>
        <div className="dashGrid">
          <article><small>QUESTÕES PUBLICADAS</small><h2>{questionCount ?? 0}</h2><p>Questões disponíveis para resolver.</p></article>
          <article><small>DISCIPLINAS</small><h2>{subjectCount ?? 0}</h2><p>Áreas jurídicas cadastradas.</p></article>
          <article><small>TÓPICOS</small><h2>{topicCount ?? 0}</h2><p>Temas já estruturados na biblioteca.</p></article>
        </div>
        <div className="studyLaunch"><div><p className="eyebrow">COMECE POR AQUI</p><h2>Biblioteca jurídica</h2><p>Escolha uma disciplina, percorra os tópicos e acompanhe a expansão do material revisado.</p></div><Link className="button primary" href="/disciplinas">Explorar disciplinas ↗</Link></div>
        <p className="pendingNote">As métricas refletem dados reais do banco. A biblioteca está em expansão; nenhum conteúdo ou desempenho fictício é apresentado como publicado.</p>
      </section>
    </main>
  );
}
