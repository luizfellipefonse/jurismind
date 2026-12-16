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

  const [
    { data: topics, error },
    { count: questionCount },
    { data: lessons, error: lessonsError },
    { data: paths, error: pathsError },
    { data: topicQuestions, error: topicQuestionsError },
    { data: topicCards, error: topicCardsError },
  ] = await Promise.all([
    supabase.from("topics").select("id,title,description,sort_order").eq("subject_id", subject.id).order("sort_order"),
    supabase.from("questions").select("*", { count: "exact", head: true }).eq("subject_id", subject.id).eq("status", "published"),
    supabase.from("lessons").select("id,title,summary,estimated_minutes,topic_id,topic:topics(title)").eq("subject_id", subject.id).eq("status", "published").order("created_at"),
    supabase.from("learning_paths").select("id,level_key,title,description,module_titles,learning_objectives,prerequisites,sequence").eq("subject_id", subject.id).eq("status", "published").order("sequence"),
    supabase.from("questions").select("topic_id").eq("subject_id", subject.id).eq("status", "published"),
    supabase.from("flashcards").select("topic_id").eq("subject_id", subject.id).eq("status", "published"),
  ]);
  if (error || lessonsError || pathsError || topicQuestionsError || topicCardsError) {
    throw new Error("Não foi possível carregar o roteiro de estudos.");
  }

  const lessonCounts = new Map<string, number>();
  const questionCounts = new Map<string, number>();
  const flashcardCounts = new Map<string, number>();
  (lessons ?? []).forEach((lesson: any) => {
    if (lesson.topic_id) lessonCounts.set(lesson.topic_id, (lessonCounts.get(lesson.topic_id) ?? 0) + 1);
  });
  (topicQuestions ?? []).forEach((question: any) => {
    if (question.topic_id) questionCounts.set(question.topic_id, (questionCounts.get(question.topic_id) ?? 0) + 1);
  });
  (topicCards ?? []).forEach((card: any) => {
    if (card.topic_id) flashcardCounts.set(card.topic_id, (flashcardCounts.get(card.topic_id) ?? 0) + 1);
  });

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
        <div className="lessonActions">
          <Link className="button primary questionLaunch" href={"/questoes/" + slug}>Resolver questões ↗</Link>
          <Link className="textLink" href={"/flashcards?disciplina=" + slug}>Revisar flashcards ↗</Link>
          <Link className="textLink" href="/desempenho">Acompanhar desempenho ↗</Link>
        </div>
      </section>
      <section className="learningPathSection">
        <div className="sectionHeading"><p className="eyebrow">FORMAÇÃO COMPLETA · 3 NÍVEIS</p><h2>Trilha de aprendizagem</h2><p>O programa organiza os conteúdos do essencial à aplicação avançada. Cada módulo indica o conteúdo a desenvolver; a aula correspondente aparece quando estiver publicada.</p></div>
        <div className="learningLevelGrid">
          {(paths ?? []).map((path: any) => (
            <article className="learningLevelCard" key={path.id}>
              <span className="levelNumber">NÍVEL {path.sequence}</span>
              <h3>{path.title}</h3><p>{path.description}</p>
              <ol>{(path.module_titles ?? []).map((module: string, i: number) => <li key={i}>{module}</li>)}</ol>
              <div className="learningOutcomes"><b>Ao concluir:</b><ul>{(path.learning_objectives ?? []).map((goal: string, i: number) => <li key={i}>{goal}</li>)}</ul></div>
            </article>
          ))}
        </div>
      </section>
      {(lessons ?? []).length > 0 && (
        <section className="topicList">
          <div className="sectionHeading"><p className="eyebrow">FORMAÇÃO ORGANIZADA</p><h2>Aulas disponíveis</h2></div>
          {(lessons ?? []).map((lesson: any) => (
            <article className="topicRow" key={lesson.id}>
              <span className="disciplineNumber">AULA</span>
              <div><h2>{lesson.title}</h2><p>{lesson.summary || lesson.topic?.title || "Aula com fontes jurídicas indicadas."} · {lesson.estimated_minutes} min</p></div>
              <Link className="textLink" href={"/aulas/" + lesson.id}>Estudar ↗</Link>
            </article>
          ))}
        </section>
      )}
      <section className="topicList">
        <div className="sectionHeading"><p className="eyebrow">MAPA DE CONTEÚDO</p><h2>Assuntos da disciplina</h2><p>Veja o que já está disponível em cada assunto e acesse diretamente o material publicado.</p></div>
        {(topics ?? []).length ? (topics ?? []).map((topic, index) => {
          const lessonCount = lessonCounts.get(topic.id) ?? 0;
          const questionsForTopic = questionCounts.get(topic.id) ?? 0;
          const cardsForTopic = flashcardCounts.get(topic.id) ?? 0;
          const status = lessonCount > 0 ? "AULA DISPONÍVEL" : questionsForTopic > 0 ? "QUESTÕES DISPONÍVEIS" : cardsForTopic > 0 ? "FLASHCARDS DISPONÍVEIS" : "CONTEÚDO EM EXPANSÃO";
          return (
            <article className="topicRow" key={topic.id}>
              <span className="disciplineNumber">{String(index + 1).padStart(2, "0")}</span>
              <div>
                <h2>{topic.title}</h2>
                <p>{topic.description || "Assunto integrante da formação jurídica."}</p>
                <small>{lessonCount} aula(s) · {questionsForTopic} questão(ões) · {cardsForTopic} flashcard(s)</small>
              </div>
              <div className="topicActions">
                <span className="topicStatus">{status}</span>
                {lessonCount > 0 ? (
                  <Link className="textLink" href={"/aulas/" + (lessons ?? []).find((lesson: any) => lesson.topic_id === topic.id)?.id}>Estudar aula ↗</Link>
                ) : questionsForTopic > 0 ? (
                  <Link className="textLink" href={"/questoes/" + slug}>Resolver questões ↗</Link>
                ) : cardsForTopic > 0 ? (
                  <Link className="textLink" href={"/flashcards?disciplina=" + slug}>Revisar flashcards ↗</Link>
                ) : null}
              </div>
            </article>
          );
        }) : <div className="emptyLibrary"><h2>Conteúdo em preparação.</h2><p>Esta disciplina já está cadastrada. O roteiro de tópicos será publicado após organização e revisão das referências jurídicas.</p></div>}
      </section>
      <p className="libraryDisclaimer">Este roteiro não substitui a legislação vigente, a doutrina ou a jurisprudência. O material didático será identificado por fonte, data de atualização e status de revisão.</p>
    </main>
  );
}
