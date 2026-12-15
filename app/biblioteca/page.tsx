import Link from "next/link";
import {redirect} from "next/navigation";
import {createSupabaseServer} from "@/lib/supabase/server";
export const dynamic = "force-dynamic";

const labels:Record<string,string>={legislation:"Legislação",jurisprudence:"Jurisprudência",doctrine:"Doutrina",official_portal:"Portais oficiais",study_material:"Materiais de estudo"};
export default async function BibliotecaPage({searchParams}:{searchParams:Promise<{q?:string;tipo?:string}>}){
 const params=await searchParams, q=(params.q||"").trim(), tipo=params.tipo||"";
 const s=await createSupabaseServer(),{data:{user}}=await s.auth.getUser();if(!user)redirect("/entrar");
 let query=s.from("legal_library_resources").select("id,title,description,resource_type,authority,source_url,source_date,subject:subjects(name)").eq("status","published").order("resource_type").order("title");
 if(q)query=query.or("title.ilike.%"+q+"%,description.ilike.%"+q+"%,authority.ilike.%"+q+"%");
 if(tipo && Object.keys(labels).includes(tipo))query=query.eq("resource_type",tipo);
 const {data:resources,error}=await query;
 return <main className="libraryPage"><header className="header"><Link className="brand" href="/">JURISMIND<span>BIBLIOTECA JURÍDICA</span></Link><nav><Link href="/painel">Painel</Link><Link href="/disciplinas">Disciplinas</Link></nav></header>
 <section className="libraryIntro detailIntro"><p className="eyebrow">PESQUISA E CONSULTA</p><h1>Biblioteca jurídica.</h1><p>Fontes oficiais, legislação, jurisprudência e referências acadêmicas organizadas por disciplina. Sempre confira a versão vigente e o contexto de aplicação.</p></section>
 <section className="contentCards"><form method="get" className="libraryFilters"><input name="q" defaultValue={q} placeholder="Buscar por tema, fonte ou autoridade..." aria-label="Buscar na biblioteca"/><select name="tipo" defaultValue={tipo}><option value="">Todos os tipos</option>{Object.entries(labels).map(([v,l])=><option key={v} value={v}>{l}</option>)}</select><button className="button primary" type="submit">Pesquisar</button></form>
 {error?<div className="emptyLibrary"><h2>Não foi possível carregar a biblioteca.</h2><p>{error.message}</p></div>:!resources?.length?<div className="emptyLibrary"><h2>Nenhum material encontrado.</h2><p>Tente outra palavra ou categoria.</p></div>:<div className="libraryResourceGrid">{resources.map((r:any)=><article key={r.id}><small>{labels[r.resource_type]||r.resource_type} · {r.subject?.name||"Transversal"}</small><h2>{r.title}</h2><p>{r.description}</p><span>{r.authority}{r.source_date?" · "+r.source_date:""}</span><a className="textLink" href={r.source_url} target="_blank" rel="noreferrer">Consultar fonte oficial ↗</a></article>)}</div>}</section></main>;
}
