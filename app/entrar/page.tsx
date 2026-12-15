import Link from "next/link";
import AuthForm from "@/components/auth-form";

export default function LoginPage() {
  return <main className="authPage"><Link className="brand" href="/">JURISMIND<span>PENSE DIREITO · DOMINE O CONHECIMENTO</span></Link><section className="authCard"><p className="eyebrow">ÁREA DO ESTUDANTE</p><h1>Bem-vindo de volta.</h1><p>Acesse sua área de estudos.</p><AuthForm mode="login"/><p className="authSwitch">Ainda não tem conta? <Link href="/cadastro">Criar cadastro</Link></p><Link className="backLink" href="/">← Voltar ao site</Link></section></main>;
}
