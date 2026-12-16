import Link from "next/link";
import {redirect} from "next/navigation";
import {createSupabaseServer} from "@/lib/supabase/server";
import StudySessionTracker from "@/components/study-session-tracker";

export const dynamic = "force-dynamic";

export default async function DashboardPage() {
  const s = await createSupabaseServer();
  const { data: { user } } = await s.auth.getUser();
  if (!user) redirect("/entrar");

  const [
    { data: profile }, { count: subjects }, { count: topics }, { count: questions },
    { count: lessons }, { count: exams }, { count: cards }, { count: attempts }, { count: correctAttempts },
  ] = await Promise.all([
    s.from("profiles").select("full_name,learning_goal,role").eq("id", user.id).maybeSingle(),
    s.from("subjects").select("*", { count: "exact", head: true }),
    s.from("topics").select("*", { count: "exact", head: true }),
    s.from("questions").select("*", { count: "exact", head: true }).eq("status", "published"),
    s.from("lessons").select("*", { count: "exact", head: true }).eq("status", "published"),
    s.from("mock_exams").select("*", { count: "exact", head: true }).eq("status", "published"),
    s.from("flashcards").select("*", { count: "exact", head: true }).eq("status", "published"),
    s.from("question_attempts").select("*", { count: "exact", head: true }).eq("user_id", user.id),
    s.from("question_attempts").select("*", { count: "exact", head: true }).eq("user_id", user.id).eq("is_correct", true),
  ]);

  const accuracy = attempts ? Math.round(((correctAttempts ?? 0) / attempts) * 100) : 0;

  const links = [
    ["/central-juridica", "Central jurídica", "Legislação, jurisprudência, notícias e prática"],
    ["/biblioteca", "Biblioteca jurídica", "Fontes oficiais e referências acadêmicas"],
    ["/disciplinas", "Disciplinas", "Disciplinas, tópicos e roteiros de estudo"],
    ["/aulas", "Aulas", "Materiais didáticos revisados"],
    ["/questoes/penal", "Questões", "Prática e correção comentada"],
    ["/simulados", "Simulados", "Provas com tempo e resultado"],
    ["/flashcards", "Flashcards", "Memorização e revisão espaçada"],
    ["/desempenho", "Desempenho", "Histórico e indicadores pessoais"],
    ["/ia", "JURISMIND AI", "Tutor para dúvidas e organização do estudo"],
    ["/assinatura", "Planos", "Consulte seu plano e acesso"],
  ];

  return (
    <main className="dashboard">
      <header className="header">
        <Link className="brand" href="/">JURISMIND<span>ÁREA DO ESTUDANTE</span></Link>
        <nav>
          <Link href="/disciplinas">Disciplinas</Link>
          {profile?.role === "admin" || profile?.role === "editor" ? <Link href="/admin">Administração</Link> : null}
          <form action="/auth/logout" method="post"><button className="navButton">Sair</button></form>
        </nav>
      </header>
      <section className="dashContent">
        <p className="eyebrow">PAINEL DO ALUNO</p>
        <h1>Bem-vindo{profile?.full_name ? ", " + profile.full_name : ""}.</h1>
        <p>Seu ambiente de estudos jurídicos, organizado para aprender com método e fontes confiáveis.</p>
        <div className="dashGrid">
          <article><small>QUESTÕES PUBLICADAS</small><h2>{questions ?? 0}</h2><p>Questões disponíveis para resolver.</p></article>
          <article><small>DISCIPLINAS</small><h2>{subjects ?? 0}</h2><p>Áreas jurídicas cadastradas.</p></article>
          <article><small>TÓPICOS</small><h2>{topics ?? 0}</h2><p>Temas organizados.</p></article>
          <article><small>AULAS</small><h2>{lessons ?? 0}</h2><p>Materiais revisados.</p></article>
          <article><small>SIMULADOS</small><h2>{exams ?? 0}</h2><p>Provas disponíveis.</p></article>
          <article><small>FLASHCARDS</small><h2>{cards ?? 0}</h2><p>Cartões publicados.</p></article>
        </div>
        <section className="studentProgressOverview" aria-label="Seu progresso">
          <div><small>SUA EVOLUÇÃO</small><strong>{attempts ?? 0}</strong><span>questões respondidas</span></div>
          <div><small>APROVEITAMENTO</small><strong>{accuracy}%</strong><span>{correctAttempts ?? 0} acertos registrados</span></div>
          <div><small>PRÓXIMO PASSO</small><strong>{attempts ? "Continue" : "Comece"}</strong><span>{attempts ? "Pratique questões da disciplina com menor aproveitamento." : "Resolva sua primeira bateria de questões."}</span></div>
        </section>
        <StudySessionTracker />
        <section className="dashboardModules">
          <p className="eyebrow">AMBIENTE DE APRENDIZAGEM</p>
          <h2>Continue sua preparação.</h2>
          <div className="moduleGrid">
            {links.map(([href, title, desc]) => (
              <Link href={href} key={href}><strong>{title}</strong><span>{desc}</span><b>ACESSAR ↗</b></Link>
            ))}
          </div>
        </section>
        <p className="pendingNote">Os indicadores refletem dados reais da sua conta. O aproveitamento considera todas as tentativas registradas; conteúdos em rascunho não aparecem para estudantes.</p>
      </section>
    </main>
  );
}
