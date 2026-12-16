import { NextResponse } from "next/server";
import { createSupabaseServer } from "@/lib/supabase/server";

const validUrl = (value: unknown) => typeof value === "string" && /^https?:\/\//i.test(value.trim());
const today = () => new Date().toISOString().slice(0, 10);

export async function POST(request: Request) {
  const supabase = await createSupabaseServer();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) return NextResponse.json({ error: "Faça login." }, { status: 401 });

  const { data: profile } = await supabase.from("profiles").select("role").eq("id", user.id).maybeSingle();
  if (!profile || !["admin", "editor"].includes(profile.role)) {
    return NextResponse.json({ error: "Acesso restrito à equipe editorial." }, { status: 403 });
  }

  const body = await request.json().catch(() => null);
  if (!body || typeof body.id !== "string" || body.id.length > 80) {
    return NextResponse.json({ error: "Solicitação inválida." }, { status: 400 });
  }

  if (body.action === "publish_article") {
    const { data: item, error: readError } = await supabase.from("legal_articles")
      .select("id,heading,summary,official_url").eq("id", body.id).maybeSingle();
    if (readError) return NextResponse.json({ error: "Não foi possível consultar o dispositivo." }, { status: 400 });
    if (!item || !item.heading?.trim() || !item.summary?.trim() || !validUrl(item.official_url)) {
      return NextResponse.json({ error: "Dispositivo sem título, resumo ou fonte oficial válida." }, { status: 400 });
    }
    const { error } = await supabase.from("legal_articles").update({ status: "published", source_checked_at: today() }).eq("id", body.id);
    if (error) return NextResponse.json({ error: "Não foi possível publicar o dispositivo." }, { status: 400 });
    return NextResponse.json({ ok: true });
  }

  if (body.action === "publish_jurisprudence") {
    const { data: item, error: readError } = await supabase.from("jurisprudence_cases")
      .select("id,court,identifier,title,branch,legal_issue,thesis,context,holding,status_label,official_url")
      .eq("id", body.id).maybeSingle();
    if (readError) return NextResponse.json({ error: "Não foi possível consultar a ficha." }, { status: 400 });
    if (!item || ![item.court,item.identifier,item.title,item.branch,item.legal_issue,item.thesis,item.context,item.holding,item.status_label].every(x => typeof x === "string" && x.trim()) || !validUrl(item.official_url)) {
      return NextResponse.json({ error: "Ficha incompleta: confira tribunal, identificação, tese, contexto, resultado, situação e fonte oficial." }, { status: 400 });
    }
    const { error } = await supabase.from("jurisprudence_cases").update({ status: "published", status_checked_at: today() }).eq("id", body.id);
    if (error) return NextResponse.json({ error: "Não foi possível publicar a ficha." }, { status: 400 });
    return NextResponse.json({ ok: true });
  }

  if (body.action === "publish_amendment") {
    const { data: item, error: readError } = await supabase.from("legal_amendments")
      .select("id,amendment_act,change_description,official_url,previous_text,current_text,amendment_act_url")
      .eq("id", body.id).maybeSingle();
    if (readError) return NextResponse.json({ error: "Não foi possível consultar a alteração." }, { status: 400 });
    if (!item || !item.amendment_act?.trim() || !item.change_description?.trim() || !item.previous_text?.trim() || !item.current_text?.trim() || !validUrl(item.official_url) || !validUrl(item.amendment_act_url)) {
      return NextResponse.json({ error: "Histórico incompleto: confira ato alterador, descrição, redações anterior e atual e fontes oficiais." }, { status: 400 });
    }
    const { error } = await supabase.from("legal_amendments").update({ status: "published", source_checked_at: today() }).eq("id", body.id);
    if (error) return NextResponse.json({ error: "Não foi possível publicar o histórico." }, { status: 400 });
    return NextResponse.json({ ok: true });
  }

  return NextResponse.json({ error: "Ação não reconhecida." }, { status: 400 });
}
