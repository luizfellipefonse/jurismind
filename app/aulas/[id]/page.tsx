import Link from "next/link";
import {notFound,redirect} from "next/navigation";
import {createSupabaseServer} from "@/lib/supabase/server";

export const dynamic = "force-dynamic";

function inline(text:string) {
  const parts=text.split(/(https?:\/\/[^\s]+|\*\*[^*]+\*\*)/g);
  return parts.map((part,index)=>{
    if(/^https?:\/\//.test(part)){
      const clean=part.replace(/[),.;]+$/,"");
      return <a key={index} href={clean} target="_blank" rel="noopener noreferrer">{clean}</a>;
    }
    if(part.startsWith("**")&&part.endsWith("**")) return <strong key={index}>{part.slice(2,-2)}</strong>;
    return part;
  });
}

function renderLesson(source:string) {
  const blocks=source.split(/\n{2,}/).map(x=>x.trim()).filter(Boolean);
  return blocks.map((block,index)=>{
    const lines=block.split("\n").map(x=>x.trim()).filter(Boolean);
    if(lines.length===1&&lines[0].startsWith("## ")) return <h2 key={index}>{inline(lines[0].slice(3))}</h2>;
    if(lines.length===1&&lines[0].startsWith("### ")) return <h3 key={index}>{inline(lines[0].slice(4))}</h3>;
    if(lines.every(x=>x.startsWith("- "))) return <ul key={index}>{lines.map((line,i)=><li key={i}>{inline(line.slice(2))}</li>)}</ul>;
    if(lines.every(x=>/^\d+\.\s/.test(x))) return <ol key={index}>{lines.map((line,i)=><li key={i}>{inline(line.replace(/^\d+\.\s/,""))}</li>)}</ol>;
    return <p key={index}>{inline(lines.join(" "))}</p>;
  });
}

export default async function LessonPage({params}:{params:Promise<{id:string}>}) {
  const {id}=await params;
  const s=await createSupabaseServer();
  const {data:{user}}=await s.auth.getUser();
  if(!user) redirect("/entrar");
  const {data:l}=await s.from("lessons").select("id,title,summary,content_md,estimated_minutes,source_title,source_url,source_updated_at,subject:subjects(name,slug)").eq("id",id).eq("status","published").maybeSingle();
  if(!l) notFound();
  return <main className="libraryPage">
    <header className="header"><Link className="brand" href="/">JURISMIND<span>AULA JURÍDICA</span></Link><nav><Link href="/aulas">Aulas</Link><Link href="/painel">Painel</Link></nav></header>
    <article className="lessonArticle">
      <p className="eyebrow">{(l as any).subject?.name||"DIREITO"} · {l.estimated_minutes} MIN</p>
      <h1>{l.title}</h1>
      <p className="lessonSummary">{l.summary}</p>
      <div className="lessonContent">{renderLesson(l.content_md)}</div>
      <aside className="lessonSource"><strong>Fonte principal:</strong> <a href={l.source_url} target="_blank" rel="noopener noreferrer">{l.source_title}</a>{l.source_updated_at&&<span> · Conferida em {l.source_updated_at}</span>}</aside>
      <div className="lessonActions"><Link className="button primary" href={"/questoes/"+((l as any).subject?.slug||"penal")}>Praticar questões de {(l as any).subject?.name||"Direito"}</Link><Link className="textLink" href="/flashcards">Revisar flashcards →</Link></div>
    </article>
  </main>;
}
