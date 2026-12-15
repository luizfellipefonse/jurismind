import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import { createServerClient } from "@supabase/ssr";
import { cookies } from "next/headers";
import QuestionPractice from "@/components/question-practice";

export default async function SubjectQuestionsPage({ params }: { params: Promise<{ slug: string }> }) {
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
  const { data: subject } = await supabase.from("subjects").select("id,name").eq("slug", slug).maybeSingle();
  if (!subject) notFound();
  const { data: questions, error } = await supabase.from("questions")
    .select("id,statement,options,difficulty,origin,source_title,source_url,exam_board,exam_name,exam_year,reviewed_at,topic:topics(title)")
    .eq("subject_id", subject.id).eq("status", "published").order("created_at", { ascending: true });
  if (error) throw new Error("Não foi possível carregar as questões.");
  return <main className="libraryPage">
    <header className="header"><Link className="brand" href="/">JURISMIND<span>REVISÃO JURÍDICA</span></Link><nav><Link href="/painel">Painel</Link><Link href="/disciplinas">Disciplinas</Link></nav></header>
    <section className="libraryIntro detailIntro"><Link className="backLink" href={"/disciplinas/" + slug}>← Voltar à disciplina</Link><p className="eyebrow">TREINO E FIXAÇÃO</p><h1>Questões de {subject.name}.</h1><p>Resolva, confira a justificativa e consulte a fonte. Questões oficiais e autorais são identificadas separadamente.</p><div className="libraryMeta"><strong>{questions?.length ?? 0}</strong><span>questões disponíveis</span></div></section>
    <div className="questionPracticeWrap"><QuestionPractice questions={(questions ?? []) as any} subjectName={subject.name} subjectSlug={slug} /></div>
  </main>;
}
