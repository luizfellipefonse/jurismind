import { NextResponse } from "next/server";
import { createServerClient } from "@supabase/ssr";
import { cookies } from "next/headers";

function normalizeCorrectAnswer(value: unknown): string | null {
  if (typeof value === "string" || typeof value === "number") return String(value);
  if (value && typeof value === "object" && !Array.isArray(value)) {
    const record = value as Record<string, unknown>;
    for (const key of ["value", "id", "key", "answer"]) {
      if (typeof record[key] === "string" || typeof record[key] === "number") return String(record[key]);
    }
  }
  return null;
}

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
  if (!body || typeof body.questionId !== "string" || typeof body.answer !== "string" || body.answer.length > 100) {
    return NextResponse.json({ error: "Resposta inválida." }, { status: 400 });
  }
  const { data: question, error: questionError } = await supabase.from("questions")
    .select("id,correct_answer,explanation,legal_basis,origin,source_title,source_url,exam_board,exam_name,exam_year")
    .eq("id", body.questionId).eq("status", "published").maybeSingle();
  if (questionError || !question) return NextResponse.json({ error: "Questão não encontrada ou indisponível." }, { status: 404 });

  const correctValue = normalizeCorrectAnswer(question.correct_answer);
  if (correctValue === null) return NextResponse.json({ error: "Esta questão está temporariamente indisponível para correção. A equipe foi orientada a revisar o gabarito." }, { status: 409 });
  const isCorrect = body.answer === correctValue;
  const { error: insertError } = await supabase.from("question_attempts").insert({
    user_id: user.id, question_id: question.id, answer: body.answer, is_correct: isCorrect,
  });
  if (insertError) return NextResponse.json({ error: "Não foi possível salvar sua tentativa." }, { status: 500 });

  return NextResponse.json({
    correct: isCorrect,
    explanation: question.explanation,
    legalBasis: question.legal_basis,
    origin: question.origin,
    sourceTitle: question.source_title,
    sourceUrl: question.source_url,
    examBoard: question.exam_board,
    examName: question.exam_name,
    examYear: question.exam_year,
  });
}
