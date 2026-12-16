import Link from "next/link";
import { redirect } from "next/navigation";
import { createSupabaseServer } from "@/lib/supabase/server";

export const dynamic = "force-dynamic";

type Attempt = {
  id: string;
  is_correct: boolean | null;
  answered_at: string;
  question: { statement?: string; subject?: { name?: string; slug?: string } | { name?: string; slug?: string }[] | null } | null;
};

export default async function PerformancePage() {
  const s = await createSupabaseServer();
  const { data: { user } } = await s.auth.getUser();
  if (!user) redirect("/entrar");

  const since7d = new Date(Date.now() - 7 * 24 * 60 * 60 * 1000).toISOString();
  const [
    { count: total },
    { count: correct },
    { data: attempts },
    { data: sessions },
    { count: examCount },
    { data: examAttempts },
    { count: weekCount },
  ] = await Promise.all([
    s.from("question_attempts").select("*", { count: "exact", head: true }).eq("user_id", user.id),
    s.from("question_attempts").select("*", { count: "exact", head: true }).eq("user_id", user.id).eq("is_correct", true),
    s.from("question_attempts").select("id,is_correct,answered_at,question:questions(statement,subject:subjects(name,slug))").eq("user_id", user.id).order("answered_at", { ascending: false }).limit(1000),
    s.from("study_sessions").select("duration_seconds").eq("user_id", user.id).not("duration_seconds", "is", null),
    s.from("mock_exam_attempts").select("*", { count: "exact", head: true }).eq("user_id", user.id).not("submitted_at", "is", null),
    s.from("mock_exam_attempts").select("id,correct_count,total_questions,submitted_at,exam:mock_exams(title)").eq("user_id", user.id).not("submitted_at", "is", null).order("submitted_at", { ascending: false }).limit(20),
    s.from("question_attempts").select("*", { count: "exact", head: true }).eq("user_id", user.id).gte("answered_at", since7d),
  ]);

  const seconds = (sessions ?? []).reduce((n: number, x: any) => n + (x.duration_seconds || 0), 0);
  const pct = total ? Math.round(((correct ?? 0) / total) * 100) : 0;
  const recent = (attempts ?? []) as Attempt[];
  const groups = new Map<string, { name: string; slug: string; total: number; correct: number; latest: string }>();

  for (const a of recent) {
    const q: any = a.question;
    const subject = Array.isArray(q?.subject) ? q.subject[0] : q?.subject;
    const name = subject?.name || "Sem disciplina";
    const slug = subject?.slug || "sem-disciplina";
    const v = groups.get(slug) || { name, slug, total: 0, correct: 0, latest: a.answered_at };
    v.total += 1;
    if (a.is_correct) v.correct += 1;
    if (a.answered_at > v.latest) v.latest = a.answered_at;
    groups.set(slug, v);
  }

  const bySubject = [...groups.values()].sort((a, b) => {
    const scoreA = a.total ? a.correct / a.total : 0;
    const scoreB = b.total ? b.correct / b.total : 0;
    if (a.total >= 3 && b.total >= 3 && scoreA !== scoreB) return scoreA - scoreB;
    if (a.total < 3 && b.total >= 3) return -1;
    if (b.total < 3 && a.total >= 3) return 1;
    return a.total - b.total;
  });
  // Só classificamos uma disciplina como ponto fraco depois de uma amostra mínima.
  const reliableRecommendation = bySubject
    .filter(v => v.total >= 3)
    .sort((a, b) => (a.correct / a.total) - (b.correct / b.total))[0];
  const recommendation = reliableRecommendation ?? bySubject[0];
  const needsBaseline = Boolean(recommendation && recommendation.total < 3);
  const weekAttempts = recent.filter(a => a.answered_at >= since7d);
  const weekCorrect = weekAttempts.filter(a => a.is_correct).length;
  const weekAccuracy = weekAttempts.length ? Math.round(weekCorrect / weekAttempts.length * 100) : 0;

  return (
    <main className="libraryPage">
      <header className="header">
        <Link className="brand" href="/">JURISMIND<span>DESEMPENHO</span></Link>
        <nav><Link href="/painel">Painel</Link></nav>
      </header>
      <section className="libraryIntro detailIntro">
        <p className="eyebrow">EVOLUÇÃO INDIVIDUAL</p>
        <h1>Seu desempenho.</h1>
        <p>Indicadores calculados a partir das suas tentativas, simulados e sessões registradas.</p>
      </section>
      <section className="performanceGrid">
        <article><small>QUESTÕES RESPONDIDAS</small><strong>{total ?? 0}</strong></article>
        <article><small>ACERTOS</small><strong>{correct ?? 0}</strong></article>
        <article><small>APROVEITAMENTO GERAL</small><strong>{pct}%</strong></article>
        <article><small>ÚLTIMOS 7 DIAS</small><strong>{weekCount ?? 0}</strong></article>
        <article><small>APROVEITAMENTO NA SEMANA</small><strong>{weekAccuracy}%</strong></article>
        <article><small>SIMULADOS CONCLUÍDOS</small><strong>{examCount ?? 0}</strong></article>
        <article><small>TEMPO REGISTRADO</small><strong>{Math.floor(seconds / 3600)}h {Math.floor(seconds % 3600 / 60)}m</strong></article>
      </section>

      <section className="performanceRecommendation">
        <p className="eyebrow">PRÓXIMA AÇÃO RECOMENDADA</p>
        {recommendation ? (
          <>
            <h2>{needsBaseline ? "Construa sua base em " + recommendation.name + "." : "Reforce " + recommendation.name + "."}</h2>
            <p>{needsBaseline
              ? "Há poucas respostas registradas nesta disciplina (" + recommendation.total + "). Estude o conteúdo introdutório e responda a mais questões antes de tirar conclusões sobre seu domínio."
              : recommendation.total + " respostas registradas · " + Math.round(recommendation.correct / recommendation.total * 100) + "% de aproveitamento nesta amostra. Priorize uma revisão do conteúdo-base e depois resolva uma nova bateria."}</p>
            <Link className="button primary" href={recommendation.slug === "sem-disciplina" ? "/disciplinas" : "/questoes/" + recommendation.slug}>
              {recommendation.slug === "sem-disciplina" ? "Escolher disciplina" : "Praticar " + recommendation.name}
            </Link>
          </>
        ) : (
          <>
            <h2>Comece a formar seu histórico.</h2>
            <p>Responda às primeiras questões para que o JURISMIND identifique os assuntos que merecem mais atenção.</p>
            <Link className="button primary" href="/disciplinas">Escolher disciplina</Link>
          </>
        )}
        {attempts && attempts.length >= 1000 && <small>O detalhamento por disciplina considera as 1.000 tentativas mais recentes; os indicadores gerais usam a contagem total da conta.</small>}
        {weekAttempts.length > 0 && <small>O aproveitamento semanal considera até as 1.000 tentativas mais recentes carregadas nesta página.</small>}
      </section>

      <section className="recentAttempts">
        <h2>Desempenho por disciplina</h2>
        {bySubject.length ? bySubject.map(v => {
          const accuracy = Math.round(v.correct / v.total * 100);
          return (
            <article key={v.slug} className="subjectPerformance">
              <div className="subjectPerformanceHeader"><strong>{v.name}</strong><span>{v.correct}/{v.total} · {accuracy}%</span></div>
              <div className="performanceMeter" role="img" aria-label={accuracy + "% de aproveitamento"}><span style={{ width: accuracy + "%" }} /></div>
              {v.slug !== "sem-disciplina" && <Link className="textLink" href={"/questoes/" + v.slug}>Praticar disciplina →</Link>}
            </article>
          );
        }) : <p>Responda questões para formar seu histórico por disciplina.</p>}

        <h2>Simulados recentes</h2>
        {(examAttempts ?? []).length ? (examAttempts ?? []).map((a: any) => (
          <article key={a.id}>
            <strong>{a.exam?.title || "Simulado"}</strong>
            <p>{a.correct_count} de {a.total_questions} questões · {a.total_questions ? Math.round(a.correct_count / a.total_questions * 100) : 0}%</p>
            <small>{a.submitted_at ? new Date(a.submitted_at).toLocaleString("pt-BR") : "Sem data"}</small>
          </article>
        )) : <p>Nenhum simulado concluído.</p>}

        <h2>Questões recentes</h2>
        {recent.slice(0, 15).map(a => (
          <article key={a.id}>
            <span className={a.is_correct ? "correctDot" : "wrongDot"}>{a.is_correct ? "ACERTO" : "ERRO"}</span>
            <p>{a.question?.statement || "Questão removida"}</p>
            <small>{Array.isArray(a.question?.subject) ? a.question?.subject[0]?.name : a.question?.subject?.name || "Disciplina"} · {new Date(a.answered_at).toLocaleString("pt-BR")}</small>
          </article>
        ))}
      </section>
      <p className="libraryDisclaimer">A recomendação é orientativa e considera o histórico registrado na plataforma. Ela não substitui um plano de estudo individual nem considera questões que ainda não foram respondidas.</p>
    </main>
  );
}
