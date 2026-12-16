import Link from "next/link";
import { redirect } from "next/navigation";
import { createSupabaseServer } from "@/lib/supabase/server";
export const dynamic = "force-dynamic";

export default async function LegislacaoPage({searchParams}:{searchParams:Promise<{q?:string;diploma?:string}>}) {
 const params=await searchParams, q=(params.q||"").trim().toLocaleLowerCase("pt-BR"), diploma=params.diploma||"";
 const s=await createSupabaseServer(),{data:{user}}=await s.auth.getUser(); if(!user)redirect("/entrar");
 const [{data:acts,error:actError},{data:articles,error:articleError}] = await Promise.all([
  s.from("legal_acts").select("id,title,short_title,act_type,act_number,act_year,authority,source_url,history_url,current_status,consolidated_as_of,source_checked_at").eq("status","published").order("title"),
  s.from("legal_articles").select("id,act_id,article_ref,heading,summary,official_url,source_checked_at,amendments:legal_amendments(id,amendment_act,amendment_number,amendment_year,effective_date,change_description,official_url,source_checked_at,previous_text,current_text,change_type,amendment_act_url,status)").eq("status","published").eq("amendments.status","published").order("article_ref")
 ]);
 if(actError||articleError) throw new Error("Não foi possível carregar a central de legislação.");
 const selectedActs=(acts||[]).filter((a:any)=>!diploma||a.id===diploma);
 const filtered=(articles||[]).filter((a:any)=>{
  const act=(acts||[]).find((x:any)=>x.id===a.act_id);
  return (!diploma||a.act_id===diploma) && (!q||[a.article_ref,a.heading,a.summary,act?.title,act?.short_title].join(" ").toLocaleLowerCase("pt-BR").includes(q));
 });
 return <main className="libraryPage">
  <header className="header"><Link className="brand" href="/">JURISMIND<span>CENTRAL DE LEGISLAÇÃO</span></Link><nav><Link href="/painel">Painel</Link><Link href="/central-juridica">Central jurídica</Link></nav></header>
  <section className="libraryIntro detailIntro"><p className="eyebrow">CONSULTA POR DIPLOMA E DISPOSITIVO</p><h1>Central de legislação.</h1><p>Índice pesquisável de dispositivos com acesso ao texto oficial, data de conferência e histórico de alterações já indexadas. A redação integral é sempre consultada na fonte normativa.</p><div className="libraryMeta"><strong>{acts?.length||0}</strong><span>diplomas indexados</span><strong>{articles?.length||0}</strong><span>dispositivos catalogados</span></div></section>
  <section className="contentCards">
   <form method="get" className="libraryFilters"><input name="q" defaultValue={params.q||""} placeholder="Buscar artigo, assunto ou diploma..." aria-label="Buscar dispositivo"/><select name="diploma" defaultValue={diploma}><option value="">Todos os diplomas</option>{(acts||[]).map((a:any)=><option key={a.id} value={a.id}>{a.short_title}</option>)}</select><button className="button primary" type="submit">Pesquisar</button></form>
   <div className="libraryResourceGrid">{selectedActs.map((a:any)=><article key={a.id}><small>{a.act_type} · {a.act_number}/{a.act_year}</small><h2>{a.title}</h2><p>{a.current_status}</p><span>Conferência do cadastro: {a.source_checked_at}</span><a className="textLink" href={a.source_url} target="_blank" rel="noreferrer">Texto oficial ↗</a><a className="textLink" href={a.history_url} target="_blank" rel="noreferrer">Histórico e situação no Portal da Legislação ↗</a></article>)}</div>
   <h2 className="sectionTitle">Dispositivos indexados</h2>
   {!filtered.length?<div className="emptyLibrary"><h2>Nenhum dispositivo encontrado.</h2><p>Pesquise por número de artigo, assunto ou nome do diploma.</p></div>:<div className="libraryResourceGrid">{filtered.map((a:any)=>{const act=(acts||[]).find((x:any)=>x.id===a.act_id);return <article key={a.id}><small>{act?.short_title||"Diploma"} · {a.article_ref}</small><h2>{a.heading}</h2><p>{a.summary}</p><span>Fonte conferida em {a.source_checked_at}</span><a className="textLink" href={a.official_url} target="_blank" rel="noreferrer">Consultar redação oficial ↗</a>{(a.amendments||[]).map((m:any)=><div className="amendmentNote" key={m.id}><b>{m.amendment_act}</b><p>{m.change_description}</p>{m.change_type&&<small>Tipo de alteração: {m.change_type}</small>}{m.previous_text&&<p><b>Redação anterior:</b> {m.previous_text}</p>}{m.current_text&&<p><b>Redação atual:</b> {m.current_text}</p>}<a href={m.amendment_act_url||m.official_url} target="_blank" rel="noreferrer">Consultar ato alterador oficial ↗</a><small>Vigência indicada: {m.effective_date||"consultar ato"} · conferido em {m.source_checked_at}</small></div>)}{!(a.amendments||[]).length&&<p className="mutedNote">Histórico individual ainda não indexado nesta ficha. Consulte o histórico oficial do diploma antes de aplicar o dispositivo.</p>}</article>})}</div>}
  </section>
  <p className="libraryDisclaimer">Este índice não substitui o texto integral nem certifica sozinho a vigência de cada dispositivo. As alterações são exibidas somente quando cadastradas e verificadas; ausência de registro não significa ausência de alteração. Fontes primárias: Presidência da República e órgãos oficiais.</p>
 </main>;
}
