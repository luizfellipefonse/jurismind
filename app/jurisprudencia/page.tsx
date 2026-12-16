import Link from "next/link";
import { redirect } from "next/navigation";
import { createSupabaseServer } from "@/lib/supabase/server";
export const dynamic = "force-dynamic";

export default async function JurisprudenciaPage({searchParams}:{searchParams:Promise<{q?:string;tribunal?:string}>}) {
 const params=await searchParams,q=(params.q||"").trim().toLocaleLowerCase("pt-BR"),tribunal=params.tribunal||"";
 const s=await createSupabaseServer(),{data:{user}}=await s.auth.getUser();if(!user)redirect("/entrar");
 const {data:records,error}=await s.from("jurisprudence_cases").select("*").eq("status","published").order("court").order("identifier");
 if(error)throw new Error("Não foi possível carregar a central de jurisprudência.");
 const filtered=(records||[]).filter((r:any)=>(!tribunal||r.court===tribunal)&&(!q||[r.identifier,r.title,r.branch,r.legal_issue,r.thesis,r.context,r.holding].join(" ").toLocaleLowerCase("pt-BR").includes(q)));
 return <main className="libraryPage">
  <header className="header"><Link className="brand" href="/">JURISMIND<span>CENTRAL DE JURISPRUDÊNCIA</span></Link><nav><Link href="/painel">Painel</Link><Link href="/central-juridica">Central jurídica</Link></nav></header>
  <section className="libraryIntro detailIntro"><p className="eyebrow">TESES, TEMAS E JULGADOS</p><h1>Central de jurisprudência.</h1><p>Fichas estruturadas com questão jurídica, contexto, tese, resultado, situação processual e referências relacionadas. Confira sempre o andamento e o inteiro teor no tribunal de origem.</p><div className="libraryMeta"><strong>{records?.length||0}</strong><span>fichas indexadas</span></div></section>
  <section className="contentCards"><form method="get" className="libraryFilters"><input name="q" defaultValue={params.q||""} placeholder="Buscar tema, tese, processo ou assunto..." aria-label="Buscar jurisprudência"/><select name="tribunal" defaultValue={tribunal}><option value="">Todos os tribunais</option><option value="STF">STF</option><option value="STJ">STJ</option><option value="TST">TST</option></select><button className="button primary" type="submit">Pesquisar</button></form>
  {!filtered.length?<div className="emptyLibrary"><h2>Nenhuma ficha encontrada.</h2><p>Tente outro termo ou tribunal.</p></div>:<div className="jurisprudenceList">{filtered.map((r:any)=><article className="jurisprudenceCard" key={r.id}><div className="jurisprudenceMeta"><small>{r.court} · {r.branch}</small><span>{r.identifier}</span></div><h2>{r.title}</h2><h3>Questão jurídica</h3><p>{r.legal_issue}</p><h3>Tese / entendimento</h3><p>{r.thesis}</p><h3>Contexto do julgamento</h3><p>{r.context}</p><h3>Resultado e alcance</h3><p>{r.holding}</p>
{r.rapporteur&&<><h3>Relatoria</h3><p>{r.rapporteur}</p></>}
{r.panel&&<><h3>Órgão julgador</h3><p>{r.panel}</p></>}
{r.votes_summary&&<><h3>Resumo da votação</h3><p>{r.votes_summary}</p></>}
{r.majority_reasoning&&<><h3>Fundamentos centrais</h3><p>{r.majority_reasoning}</p></>}
{r.dissenting_opinions&&<><h3>Divergências</h3><p>{r.dissenting_opinions}</p></>}
{r.procedural_history&&<><h3>Histórico processual</h3><p>{r.procedural_history}</p></>}
{r.binding_effect&&<><h3>Efeito e força do precedente</h3><p>{r.binding_effect}</p></>}
{r.modulation&&<><h3>Modulação de efeitos</h3><p>{r.modulation}</p></>}
{r.subsequent_developments&&<><h3>Desenvolvimentos posteriores</h3><p>{r.subsequent_developments}</p></>}
<p className="jurisprudenceStatus"><b>Situação:</b> {r.status_label} · verificada em {r.status_checked_at}</p>{Array.isArray(r.related_cases)&&r.related_cases.length>0&&<><h3>Julgados relacionados</h3><ul>{r.related_cases.map((x:any,i:number)=><li key={i}>{x.process||x.identifier} — {x.court}{x.panel?", "+x.panel:""}{x.relation?" · "+x.relation:""}</li>)}</ul></>}<div className="lessonActions"><a className="textLink" href={r.official_url} target="_blank" rel="noreferrer">Consultar registro oficial ↗</a>{r.full_text_url&&<a className="textLink" href={r.full_text_url} target="_blank" rel="noreferrer">Ler inteiro teor / informativo ↗</a>}</div></article>)}</div>}</section>
  <p className="libraryDisclaimer">Tese, contexto e situação são resumos editoriais para estudo. A força vinculante depende da classe do precedente e do regime processual aplicável. A ficha não substitui o acórdão, a decisão de afetação nem a consulta processual atualizada.</p>
 </main>;
}
