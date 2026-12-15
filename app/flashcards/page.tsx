import Link from "next/link";
import { redirect } from "next/navigation";
import { createSupabaseServer } from "@/lib/supabase/server";
import FlashcardDeck from "@/components/flashcard-deck";

export const dynamic = "force-dynamic";

type Props = { searchParams?: Promise<{ disciplina?: string }> };

export default async function FlashcardsPage({ searchParams }: Props) {
  const params = await searchParams;
  const slug = params?.disciplina;
  const s = await createSupabaseServer();
  const { data: { user } } = await s.auth.getUser();
  if (!user) redirect("/entrar");

  let subjectName: string | null = null;
  let cardsQuery = s.from("flashcards")
    .select("id,front,back,source_title,source_url,subject:subjects(name)")
    .eq("status", "published");

  if (slug) {
    const { data: subject } = await s.from("subjects").select("id,name").eq("slug", slug).maybeSingle();
    if (subject) {
      subjectName = subject.name;
      cardsQuery = s.from("flashcards")
        .select("id,front,back,source_title,source_url,subject:subjects(name)")
        .eq("status", "published")
        .eq("subject_id", subject.id);
    }
  }

  const [{ data: cards }, { data: progress }] = await Promise.all([
    cardsQuery,
    s.from("flashcard_progress").select("flashcard_id,due_at").eq("user_id", user.id),
  ]);
  const due = new Map((progress ?? []).map((x: any) => [x.flashcard_id, x.due_at]));
  const deck = (cards ?? []).map((x: any) => ({ ...x, dueAt: due.get(x.id) || null }));

  return <main className="libraryPage">
    <header className="header">
      <Link className="brand" href="/">JURISMIND<span>REVISÃO ESPAÇADA</span></Link>
      <nav><Link href="/painel">Painel</Link><Link href="/desempenho">Desempenho</Link></nav>
    </header>
    <section className="libraryIntro detailIntro">
      <p className="eyebrow">MEMORIZAÇÃO ATIVA</p>
      <h1>{subjectName ? "Flashcards de " + subjectName + "." : "Flashcards."}</h1>
      <p>Revise os cartões disponíveis e informe seu nível de lembrança. O intervalo seguinte é calculado conforme sua avaliação.</p>
      {subjectName && <Link className="backLink" href={"/disciplinas/" + slug}>← Voltar à disciplina</Link>}
    </section>
    <FlashcardDeck cards={deck}/>
  </main>;
}
