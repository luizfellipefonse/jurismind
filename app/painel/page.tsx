import Link from "next/link";
import { redirect } from "next/navigation";
import { createServerClient } from "@supabase/ssr";
import { cookies } from "next/headers";

export default async function DashboardPage() {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const key = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;
  if (!url || !key) return <main className="authPage"><section className="authCard"><h1>Configuração pendente</h1><p>Conecte o projeto Supabase para ativar a área do aluno.</p><Link href="/">Voltar</Link></section></main>;
  const cookieStore = await cookies();
  const supabase = createServerClient(url, key, {
    cookies: {
      getAll() { return cookieStore.getAll(); },
      setAll(cookiesToSet: { name: string; value: string; options?: any }[]) { try { cookiesToSet.forEach(({name,value,options})=>cookieStore.set(name,value,options)); } catch {} }
    }
  });
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) redirect("/entrar");
  const { data: profile } = await supabase.from("profiles").select("full_name,learning_goal").eq("id",user.id).maybeSingle();
  return <main className="dashboard"><header className="header"><Link className="brand" href="/">JURISMIND<span>ÁREA DO ESTUDANTE</span></Link><form action="/auth/logout" method="post"><button className="navButton">Sair</button></form></header><section className="dashContent"><p className="eyebrow">PAINEL DO ALUNO</p><h1>Bem-vindo{profile?.full_name ? `, ${profile.full_name}` : ""}.</h1><p>Seu ambiente de estudos jurídicos está pronto para receber suas atividades.</p><div className="dashGrid"><article><small>QUESTÕES</small><h2>—</h2><p>Seu histórico aparecerá aqui.</p></article><article><small>DISCIPLINAS</small><h2>21</h2><p>Áreas jurídicas cadastradas na base inicial.</p></article><article><small>REVISÕES</small><h2>—</h2><p>Flashcards e revisões serão exibidos aqui.</p></article></div><p className="pendingNote">As métricas serão calculadas a partir das suas respostas reais. Nenhum desempenho fictício é exibido.</p></section></main>;
}
