import { NextResponse } from "next/server";
import { createSupabaseServer } from "@/lib/supabase/server";

export async function POST(req: Request) {
  const supabase = await createSupabaseServer();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) return NextResponse.json({ error: "Faça login." }, { status: 401 });

  const body = await req.json().catch(() => null);
  if (!body || typeof body !== "object" || Array.isArray(body)) {
    return NextResponse.json({ error: "Solicitação inválida." }, { status: 400 });
  }

  if (body.action === "start") {
    const subjectId = typeof body.subjectId === "string" && body.subjectId.trim()
      ? body.subjectId.trim()
      : null;

    const { data: activeSession, error: activeError } = await supabase
      .from("study_sessions")
      .select("id,started_at")
      .eq("user_id", user.id)
      .is("ended_at", null)
      .order("started_at", { ascending: false })
      .limit(1)
      .maybeSingle();

    if (activeError) {
      return NextResponse.json({ error: "Não foi possível verificar sua sessão atual." }, { status: 500 });
    }
    if (activeSession) {
      return NextResponse.json({ id: activeSession.id, startedAt: activeSession.started_at, resumed: true });
    }

    const { data, error } = await supabase
      .from("study_sessions")
      .insert({
        user_id: user.id,
        subject_id: subjectId,
        started_at: new Date().toISOString(),
      })
      .select("id,started_at")
      .single();

    if (error?.code === "23505") {
      const { data: concurrentSession } = await supabase
        .from("study_sessions")
        .select("id,started_at")
        .eq("user_id", user.id)
        .is("ended_at", null)
        .order("started_at", { ascending: false })
        .limit(1)
        .maybeSingle();
      if (concurrentSession) {
        return NextResponse.json({ id: concurrentSession.id, startedAt: concurrentSession.started_at, resumed: true });
      }
    }
    if (error || !data) return NextResponse.json({ error: "Não foi possível iniciar a sessão." }, { status: 400 });
    return NextResponse.json({ id: data.id, startedAt: data.started_at, resumed: false });
  }

  if (body.action === "finish" && typeof body.sessionId === "string") {
    const parsedDuration = Number(body.durationSeconds);
    const durationSeconds = Number.isFinite(parsedDuration)
      ? Math.max(0, Math.min(43200, Math.round(parsedDuration)))
      : 0;

    const { data, error } = await supabase
      .from("study_sessions")
      .update({
        ended_at: new Date().toISOString(),
        duration_seconds: durationSeconds,
      })
      .eq("id", body.sessionId)
      .eq("user_id", user.id)
      .is("ended_at", null)
      .select("id")
      .maybeSingle();

    if (error) return NextResponse.json({ error: "Não foi possível finalizar a sessão." }, { status: 400 });
    if (!data) return NextResponse.json({ error: "Sessão não encontrada ou já finalizada." }, { status: 404 });
    return NextResponse.json({ ok: true });
  }

  return NextResponse.json({ error: "Ação inválida." }, { status: 400 });
}
