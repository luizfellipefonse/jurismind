import { NextResponse } from "next/server";
import { createSupabaseServer } from "@/lib/supabase/server";

function normalizeAnswer(value: unknown): string | null {
  if (typeof value === "string" || typeof value === "number") return String(value);
  if (value && typeof value === "object" && !Array.isArray(value)) {
    const record = value as Record<string, unknown>;
    for (const key of ["value", "id", "key", "answer"]) {
      if (typeof record[key] === "string" || typeof record[key] === "number") return String(record[key]);
    }
  }
  return null;
}

function allowedOptionIds(options: unknown): Set<string> {
  if (!Array.isArray(options)) return new Set();
  return new Set(options.map((option, index) => {
    if (typeof option === "string") return String.fromCharCode(65 + index);
    if (option && typeof option === "object") {
      const item = option as Record<string, unknown>;
      return String(item.id ?? item.value ?? String.fromCharCode(65 + index));
    }
    return "";
  }).filter(Boolean));
}

export async function POST(request: Request) {
  const supabase = await createSupabaseServer();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) return NextResponse.json({ error: "Faça login." }, { status: 401 });

  const body = await request.json().catch(() => null);
  if (!body || typeof body.examId !== "string" || !body.answers ||
      typeof body.answers !== "object" || Array.isArray(body.answers) ||
      Object.keys(body.answers).length > 100) {
    return NextResponse.json({ error: "Envio inválido." }, { status: 400 });
  }

  const { data: exam } = await supabase.from("mock_exams").select("id")
    .eq("id", body.examId).eq("status", "published").maybeSingle();
  if (!exam) return NextResponse.json({ error: "Simulado indisponível." }, { status: 404 });

  const { data: rows, error } = await supabase.from("mock_exam_questions")
    .select("question_id,question:questions!inner(id,correct_answer,options,status)")
    .eq("exam_id", exam.id).eq("question.status", "published");
  if (error) return NextResponse.json({ error: "Não foi possível corrigir a prova." }, { status: 400 });

  const list = rows || [];
  if (!list.length) return NextResponse.json({ error: "Simulado sem questões publicadas." }, { status: 400 });

  const safeAnswers: Record<string, string> = {};
  let correct = 0;
  for (const row of list as any[]) {
    const question = Array.isArray(row.question) ? row.question[0] : row.question;
    const selected = normalizeAnswer(body.answers[row.question_id]);
    if (selected && allowedOptionIds(question?.options).has(selected)) {
      safeAnswers[row.question_id] = selected;
      if (normalizeAnswer(question?.correct_answer) === selected) correct += 1;
    }
  }

  const now = new Date();
  const submittedAt = now.toISOString();
  const parsedStart = typeof body.startedAt === "string" ? new Date(body.startedAt) : now;
  const startedAt = Number.isNaN(parsedStart.getTime()) || parsedStart > now ? submittedAt : parsedStart.toISOString();
  const durationSeconds = Math.max(0, Math.min(21600, Number(body.durationSeconds) || 0));

  const { error: insertError } = await supabase.from("mock_exam_attempts").insert({
    user_id: user.id,
    exam_id: exam.id,
    answers: safeAnswers,
    correct_count: correct,
    total_questions: list.length,
    started_at: startedAt,
    submitted_at: submittedAt,
    duration_seconds: durationSeconds,
  });
  if (insertError) return NextResponse.json({ error: "Não foi possível salvar o resultado." }, { status: 400 });

  return NextResponse.json({
    correctCount: correct,
    totalQuestions: list.length,
    percentage: Math.round((correct / list.length) * 100),
    unansweredCount: list.length - Object.keys(safeAnswers).length,
  });
}
