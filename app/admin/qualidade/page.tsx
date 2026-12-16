import Link from "next/link";
import { redirect } from "next/navigation";
import { createSupabaseServer } from "@/lib/supabase/server";

export const dynamic = "force-dynamic";

type ContentRow = { subject_id: string | null; status?: string };
type SubjectRow = { id: string; name: string; slug: string };

export default async function AdminQualityPage() {
  const s = await createSupabaseServer();
  const { data: { user } } = await s.auth.getUser();
  if (!user) redirect("/entrar");
  const { data: profile } = await s.from("profiles").select("role").eq("id", user.id).maybeSingle();
  if (!profile || !["admin", "editor"].includes(profile.role)) redirect("/admin");

  const [
    { data: subjects },
    { data: topics },
    { data: questions },
    { data: lessons },
    { data: flashcards },
    { data: exams },
  ] = await Promise.all([
    s.from("subjects").select("id,name,slug").order("sort_order"),
    s.from("topics").select("subject_id"),
    s.from("questions").select("subject_id,status"),
    s.from("lessons").select("subject_id,status"),
    s.from("flashcards").select("subject_id,status"),
    s.from("mock_exams").select("subject_id,status"),
  ]);

  const count = (rows: ContentRow[] | null, id: string, status?: string) =>
    (rows ?? []).filter(row => row.subject_id === id && (!status || row.status === status)).length;

  const rows = ((subjects ?? []) as SubjectRow[]).map(subject => {
    const qPublished = count(questions, subject.id, "published");
    const qDraft = count(questions, subject.id, "draft");
    const lPublished = count(lessons, subject.id, "published");
    const lDraft = count(lessons, subject.id, "draft");
    const fPublished = count(flashcards, subject.id, "published");
    const tCount = count(topics, subject.id);
    const ePublished = count(exams, subject.id, "published");
    // Indicador de cobertura editorial, não uma avaliação da correção jurídica.
    const score = Math.round(
      Math.min(1, qPublished / 20) * 30 +
      Math.min(1, lPublished / 5) * 30 +
      Math.min(1, fPublished / 15) * 15 +
      Math.min(1, tCount / 5) * 10 +
      Math.min(1, ePublished / 2) * 15
    );
    return { ...subject, qPublished, qDraft, lPublished, lDraft, fPublished, tCount, ePublished, score };
  });

  const average = rows.length ? Math.round(rows.reduce((sum, row) => sum + row.score, 0) / rows.length) : 0;
  const totals = {
    questions: (questions ?? []).filter(x => x.status === "published").length,
    questionDrafts: (questions ?? []).filter(x => x.status === "draft").length,
    lessons: (lessons ?? []).filter(x => x.status === "published").length,
    lessonDrafts: (lessons ?? []).filter(x => x.status === "draft").length,
    flashcards: (flashcards ?? []).filter(x => x.status === "published").length,
    exams: (exams ?? []).filter(x => x.status === "published").length,
  };
  const gaps = rows.filter(x => x.lPublished === 0 || x.qPublished < 10 || x.fPublished < 10 || x.ePublished === 0);

  return (
    <main className="libraryPage">
      <header className="header">
        <Link className="brand" href="/">JURISMIND<span>CONTROLE DE QUALIDADE</span></Link>
        <nav><Link href="/admin">Administração</Link><Link href="/admin/central-juridica">Central jurídica</Link><Link href="/painel">Painel</Link></nav>
      </header>
      <section className="libraryIntro detailIntro">
        <p className="eyebrow">GESTÃO E COBERTURA EDITORIAL</p>
        <h1>Qualidade da plataforma.</h1>
        <p>Visão de cobertura por disciplina para orientar a expansão, revisão e publicação do conteúdo.</p>
      </section>
      <section className="performanceGrid">
        <article><small>COBERTURA MÉDIA</small><strong>{average}%</strong></article>
        <article><small>QUESTÕES PUBLICADAS</small><strong>{totals.questions}</strong></article>
        <article><small>AULAS PUBLICADAS</small><strong>{totals.lessons}</strong></article>
        <article><small>FLASHCARDS PUBLICADOS</small><strong>{totals.flashcards}</strong></article>
        <article><small>SIMULADOS PUBLICADOS</small><strong>{totals.exams}</strong></article>
        <article><small>ITENS EM RASCUNHO</small><strong>{totals.questionDrafts + totals.lessonDrafts}</strong></article>
      </section>
      <section className="performanceRecommendation">
        <p className="eyebrow">PRIORIDADES EDITORIAIS</p>
        <h2>{gaps.length} disciplinas precisam de expansão.</h2>
        <p>O indicador considera quantidade de questões, aulas, flashcards, tópicos e simulados. Ele mede cobertura, não substitui revisão jurídica nem certifica a qualidade de cada item.</p>
        <small>Meta editorial sugerida: pelo menos 20 questões, 5 aulas, 15 flashcards e 2 simulados por disciplina, todos revisados antes da publicação.</small>
      </section>
      <section className="recentAttempts">
        <h2>Mapa de cobertura por disciplina</h2>
        {rows.map(row => (
          <article key={row.id} className="subjectPerformance">
            <div className="subjectPerformanceHeader">
              <strong>{row.name}</strong>
              <span>{row.score}% de cobertura · {row.qPublished} questões · {row.lPublished} aulas · {row.fPublished} flashcards</span>
            </div>
            <div className="performanceMeter" role="img" aria-label={row.score + "% de cobertura editorial"}>
              <span style={{ width: row.score + "%" }} />
            </div>
            <small>{row.tCount} tópicos · {row.ePublished} simulados · {row.qDraft + row.lDraft} itens em rascunho</small>
            <Link className="textLink" href={"/disciplinas/" + row.slug}>Abrir disciplina →</Link>
          </article>
        ))}
      </section>
      <section className="performanceRecommendation">
        <p className="eyebrow">SEGURANÇA EDITORIAL</p>
        <h2>Rascunhos não entram na área dos alunos.</h2>
        <p>O painel mostra lacunas e volumes para planejamento. A liberação continua condicionada à conferência da fundamentação, da fonte oficial, da vigência e da explicação pedagógica.</p>
        <Link className="button primary" href="/admin/central-juridica">Revisar legislação e jurisprudência</Link>
      </section>
    </main>
  );
}
