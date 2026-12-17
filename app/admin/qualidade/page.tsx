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
    { data: jurisprudence },
    { data: amendments },
    { data: legalArticles },
  ] = await Promise.all([
    s.from("subjects").select("id,name,slug").order("sort_order"),
    s.from("topics").select("subject_id"),
    s.from("questions").select("subject_id,topic_id,status,origin,correct_answer,explanation,legal_basis,source_url,difficulty"),
    s.from("lessons").select("subject_id,status,content_md,source_title,source_url,summary"),
    s.from("flashcards").select("subject_id,status,front,back,source_title,source_url"),
    s.from("mock_exams").select("subject_id,status"),
    s.from("jurisprudence_cases").select("status,rapporteur,panel,votes_summary,majority_reasoning,binding_effect,subsequent_developments,official_url"),
    s.from("legal_amendments").select("status,previous_text,current_text,change_type,amendment_act_url,official_url"),
    s.from("legal_articles").select("status,article_ref,heading,summary,official_url"),
  ]);

  const count = (rows: ContentRow[] | null, id: string, status?: string) =>
    (rows ?? []).filter(row => row.subject_id === id && (!status || row.status === status)).length;

  const rows = ((subjects ?? []) as SubjectRow[]).map(subject => {
    const qPublished = count(questions, subject.id, "published");
    const qDraft = count(questions, subject.id, "draft");
    const lPublished = count(lessons, subject.id, "published");
    const lDraft = count(lessons, subject.id, "draft");
    const fPublished = count(flashcards, subject.id, "published");
    const fDraft = count(flashcards, subject.id, "draft");
    const tCount = count(topics, subject.id);
    const ePublished = count(exams, subject.id, "published");
    const eDraft = count(exams, subject.id, "draft");
    const score = Math.round(
      Math.min(1, qPublished / 100) * 35 +
      Math.min(1, lPublished / 8) * 25 +
      Math.min(1, fPublished / 20) * 20 +
      Math.min(1, ePublished / 2) * 20
    );
    return { ...subject, qPublished, qDraft, lPublished, lDraft, fPublished, fDraft, tCount, ePublished, eDraft, score };
  });

  const average = rows.length ? Math.round(rows.reduce((sum, row) => sum + row.score, 0) / rows.length) : 0;
  const publishedQuestions = (questions ?? []).filter(x => x.status === "published");
  const publishedLessons = (lessons ?? []).filter(x => x.status === "published");
  const audit = {
    questionFlags: publishedQuestions.filter(x =>
      !x.correct_answer || !x.explanation?.trim() || !x.legal_basis?.trim() ||
      !x.source_url?.startsWith("https://") || !x.difficulty || !x.topic_id
    ).length,
    lessonFlags: publishedLessons.filter(x =>
      !x.content_md?.trim() || x.content_md.trim().length < 300 ||
      !x.summary?.trim() || !x.source_title?.trim() || !x.source_url?.startsWith("https://")
    ).length,
    flashcardFlags: (flashcards ?? []).filter(x => x.status === "published" && (
      !x.front?.trim() || !x.back?.trim() || !x.source_title?.trim() ||
      !x.source_url?.startsWith("https://")
    )).length,
    officialQuestions: publishedQuestions.filter(x => x.origin === "official").length,
    authorialQuestions: publishedQuestions.filter(x => x.origin === "authorial").length,
    jurisprudenceFlags: (jurisprudence ?? []).filter(x => x.status === "published" && (
      !x.rapporteur?.trim() || !x.panel?.trim() || !x.votes_summary?.trim() ||
      !x.majority_reasoning?.trim() || !x.binding_effect?.trim() ||
      !x.subsequent_developments?.trim() || !x.official_url?.startsWith("https://")
    )).length,
    amendmentFlags: (amendments ?? []).filter(x => x.status === "published" && (
      !x.previous_text?.trim() || !x.current_text?.trim() || !x.change_type?.trim() ||
      !x.amendment_act_url?.startsWith("https://") || !x.official_url?.startsWith("https://")
    )).length,
    legalArticleFlags: (legalArticles ?? []).filter(x => x.status === "published" && (
      !x.article_ref?.trim() || !x.heading?.trim() || !x.summary?.trim() ||
      !x.official_url?.startsWith("https://")
    )).length,
  };
  const totals = {
    questions: (questions ?? []).filter(x => x.status === "published").length,
    questionDrafts: (questions ?? []).filter(x => x.status === "draft").length,
    lessons: (lessons ?? []).filter(x => x.status === "published").length,
    lessonDrafts: (lessons ?? []).filter(x => x.status === "draft").length,
    flashcards: (flashcards ?? []).filter(x => x.status === "published").length,
    flashcardDrafts: (flashcards ?? []).filter(x => x.status === "draft").length,
    exams: (exams ?? []).filter(x => x.status === "published").length,
    examDrafts: (exams ?? []).filter(x => x.status === "draft").length,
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
        <article><small>QUESTÕES EM RASCUNHO</small><strong>{totals.questionDrafts}</strong></article>
        <article><small>AULAS EM RASCUNHO</small><strong>{totals.lessonDrafts}</strong></article>
        <article><small>FLASHCARDS EM RASCUNHO</small><strong>{totals.flashcardDrafts}</strong></article>
        <article><small>SIMULADOS EM RASCUNHO</small><strong>{totals.examDrafts}</strong></article>
      </section>
      <section className="performanceRecommendation">
        <p className="eyebrow">AUDITORIA AUTOMÁTICA DE CONTEÚDO</p>
        <h2>Itens que precisam de conferência complementar.</h2>
        <p>Esta verificação identifica campos editoriais ausentes ou incompletos. Ela não confirma, por si só, a correção jurídica de uma tese, gabarito ou interpretação.</p>
        <div className="performanceGrid">
          <article><small>QUESTÕES COM PENDÊNCIAS EDITORIAIS</small><strong>{audit.questionFlags}</strong></article>
          <article><small>AULAS COM CAMPOS PENDENTES</small><strong>{audit.lessonFlags}</strong></article>
          <article><small>FLASHCARDS COM CAMPOS PENDENTES</small><strong>{audit.flashcardFlags}</strong></article>
          <article><small>QUESTÕES OFICIAIS</small><strong>{audit.officialQuestions}</strong></article>
          <article><small>QUESTÕES AUTORAIS</small><strong>{audit.authorialQuestions}</strong></article>
          <article><small>FICHAS DE JURISPRUDÊNCIA</small><strong>{audit.jurisprudenceFlags}</strong></article>
          <article><small>ALTERAÇÕES LEGISLATIVAS</small><strong>{audit.amendmentFlags}</strong></article>
          <article><small>ARTIGOS INDEXADOS</small><strong>{audit.legalArticleFlags}</strong></article>
        </div>
        <small>Jurisprudência: conferência de relator, órgão julgador, votos, fundamentação, efeito e desenvolvimentos posteriores. Alterações: conferência das redações anterior e atual, tipo e ato alterador. Campos que não se aplicam devem receber justificativa editorial, não informação inventada.</small>
      </section>
      <section className="performanceRecommendation">
        <p className="eyebrow">PRIORIDADES EDITORIAIS</p>
        <h2>{gaps.length} disciplinas ainda não atingiram as metas.</h2>
        <p>O indicador acompanha as metas definidas: 100 questões, 8 aulas, 20 flashcards e 2 simulados por disciplina. Mede volume publicado e não substitui revisão jurídica.</p>
        <small>Conteúdo em rascunho é exibido separadamente e não é contado como material disponível aos alunos.</small>
      </section>
      <section className="recentAttempts">
        <h2>Mapa de cobertura por disciplina</h2>
        {rows.map(row => (
          <article key={row.id} className="subjectPerformance">
            <div className="subjectPerformanceHeader">
              <strong>{row.name}</strong>
              <span>{row.score}% de cobertura · {row.qPublished}/100 questões · {row.lPublished}/8 aulas · {row.fPublished}/20 flashcards · {row.ePublished}/2 simulados</span>
            </div>
            <div className="performanceMeter" role="img" aria-label={row.score + "% de cobertura editorial"}>
              <span style={{ width: row.score + "%" }} />
            </div>
            <small>{row.tCount} tópicos · rascunhos: {row.qDraft} questões, {row.lDraft} aulas, {row.fDraft} flashcards e {row.eDraft} simulados</small>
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
