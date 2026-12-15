import Link from "next/link";
import { redirect } from "next/navigation";
import { createServerClient } from "@supabase/ssr";
import { cookies } from "next/headers";

export default async function DisciplinesPage() {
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
  const [{ data: subjects, error }, { data: topics }, { data: paths }] = await Promise.all([
    supabase.from("subjects").select("id,slug,name,description,sort_order").order("sort_order"),
    supabase.from("topics").select("subject_id"),
    supabase.from("learning_paths").select("subject_id,level_key").eq("status","published"),
  ]);
  if (error) throw new Error("Não foi possível carregar as disciplinas.");
  const counts = new Map<string, number>();
  const levelCounts = new Map<string, number>();
  (paths ?? []).forEach((path) => levelCounts.set(path.subject_id, (levelCounts.get(path.subject_id) ?? 0) + 1));
  (topics ?? []).forEach((topic) => counts.set(topic.subject_id, (counts.get(topic.subject_id) ?? 0) + 1));
  return (
    <main className="libraryPage">
      <header className="header">
        <Link className="brand" href="/">JURISMIND<span>BIBLIOTECA JURÍDICA</span></Link>
        <nav><Link href="/painel">Painel</Link><form action="/auth/logout" method="post"><button className="navButton">Sair</button></form></nav>
      </header>
      <section className="libraryIntro">
        <p className="eyebrow">BIBLIOTECA DE ESTUDOS</p>
        <h1>Disciplinas jurídicas.</h1>
        <p>Explore as áreas do Direito e acompanhe a estrutura de conteúdos disponível em cada uma.</p>
        <div className="libraryMeta"><strong>{subjects?.length ?? 0}</strong><span>disciplinas cadastradas</span></div>
      </section>
      <section className="disciplineGrid">
        {(subjects ?? []).map((subject, index) => (
          <Link className="disciplineCard" href={`/disciplinas/${subject.slug}`} key={subject.id}>
            <span className="disciplineNumber">{String(index + 1).padStart(2, "0")}</span>
            <h2>{subject.name}</h2>
            <p>{subject.description || "Conteúdos organizados para estudo e revisão."}</p>
            <div className="disciplineFoot"><span>{levelCounts.get(subject.id) ?? 0}/3 níveis · {counts.get(subject.id) ?? 0} tópicos</span><span aria-hidden="true">↗</span></div>
          </Link>
        ))}
      </section>
      <p className="libraryDisclaimer">A trilha apresenta a sequência curricular por níveis. Aulas, questões e referências aparecem separadamente conforme publicação e revisão das fontes.</p>
    </main>
  );
}
