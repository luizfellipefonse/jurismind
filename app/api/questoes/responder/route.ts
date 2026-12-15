import { NextResponse } from "next/server";
import { createServerClient } from "@supabase/ssr";
import { cookies } from "next/headers";

export async function POST(request: Request) {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const key = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;
  if (!url || !key) return NextResponse.json({ error: "Serviço indisponível." }, { status: 503 });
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
  if (!user) return NextResponse.json({ error: "Faça login para responder." }, { status: 401 });

  const body = await request.json().catch(() => null);
  if (!body || typeof body.questionId !== "string" || typeof body.answer !== "string") {
    return NextResponse.json({ error: "Resposta inválida." }, { status: 400 });
  }
  const { data: question, error: questionError } = await supabase.from("questions")
    .select("id,correct_answer,explanation,legal_basis")
    .eq("id", body.questionId).eq("status", "published").maybeSingle();
  if (questionError || !question) return NextResponse.json({ error: "Questão não encontrada ou indisponível." }, { status: 404 });

  const correct = question.correct_answer;
  const correctValue = typeof correct === "string" ? correct : (correct && typeof correct === "object" && "value" in correct ? String((correct as { value: unknown }).value) : JSON.stringify(correct));
  const isCorrect = body.answer === correctValue;
  const { error: insertError } = await supabase.from("question_attempts").insert({
    user_id: user.id, question_id: question.id, answer: body.answer, is_correct: isCorrect,
  });
  if (insertError) return NextResponse.json({ error: "Não foi possível salvar sua tentativa." }, { status: 500 });

  return NextResponse.json({ correct: isCorrect, explanation: question.explanation, legalBasis: question.legal_basis });
}
