import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import { createServerClient } from "@supabase/ssr";
import { cookies } from "next/headers";

export default async function DisciplineDetailPage({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const key = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;
  if (!url || !key) redirect("/entrar");
  const cookieStore = await cookies();
  const supabase = createServerClient(url, key, {
    cookies: {
      getAll() { return cookieStore.getAll(); },
      setAll(values: { name: string; value: string; options?: any }[]) {
        try { values.forEach(({ name, value, options }) => cookieStore.set(name, value, options)); } catch {}
      },
    },
  });
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) redirect("/entrar");
  const { data: subject } = await supabase.from("subjects").select("id,name,description").eq("slug", slug).maybeSingle();
  if (!subject) notFound();
  const [{ data: topics, error }, { count: questionCount }] = await Promise.all([
    supabase.from("topics").select("id,title,description,sort_order").eq("subject_id", subject.id).order("sort_order"),
    supabase.from("questions").select("*", { count: "exact", head: true }).eq("subject_id", subject.id).eq("status", "published"),
  ]);
  if (error) throw new Error("Não foi possível carregar os tópicos.");
  return (
    <main className="libraryPage">
      <header className="header">
        <Link className="brand" href="/">JURISMIND<span>BIBLIOTECA JURÍDICA</span></Link>
        <nav><Link href="/painel">Painel</Link><Link href="/disciplinas">Disciplinas</Link></nav>
      </header>
      <section className="libraryIntro detailIntro">
        <Link className="backLink" href="/disciplinas">← Todas as disciplinas</Link>
        <p className="eyebrow">ROTEIRO DE ESTUDOS</p>
        <h1>{subject.name}.</h1>
        <p>{subject.description || "Percurso organizado por temas fundamentais da disciplina."}</p>
        <div className="libraryMeta"><strong>{topics?.length ?? 0}</strong><span>tópicos estruturados</span><strong>{questionCount ?? 0}</strong><span>questões publicadas</span></div>
        <Link className="button primary questionLaunch" href={"/questoes/" + slug}>Resolver questões ↗</Link>
      </section>
      <section className="topicList">
        {(topics ?? []).length ? (topics ?? []).map((topic, index) => (
          <article className="topicRow" key={topic.id}>
            <span className="disciplineNumber">{String(index + 1).padStart(2, "0")}</span>
            <div><h2>{topic.title}</h2><p>{topic.description}</p></div>
            <span className="topicStatus">EM ORGANIZAÇÃO</span>
          </article>
        )) : <div className="emptyLibrary"><h2>Conteúdo em preparação.</h2><p>Esta disciplina já está cadastrada. O roteiro de tópicos será publicado após organização e revisão das referências jurídicas.</p></div>}
      </section>
      <p className="libraryDisclaimer">Este roteiro não substitui a legislação vigente, a doutrina ou a jurisprudência. O material didático será identificado por fonte, data de atualização e status de revisão.</p>
    </main>
  );
}
