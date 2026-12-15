import Link from "next/link";
import AuthForm from "@/components/auth-form";

export default function SignupPage() {
  return <main className="authPage"><Link className="brand" href="/">JURISMIND<span>PENSE DIREITO · DOMINE O CONHECIMENTO</span></Link><section className="authCard"><p className="eyebrow">COMECE SUA JORNADA</p><h1>Crie sua conta.</h1><p>Seu espaço para aprender, praticar e evoluir no Direito.</p><AuthForm mode="signup"/><p className="authSwitch">Já possui conta? <Link href="/entrar">Entrar</Link></p><Link className="backLink" href="/">← Voltar ao site</Link></section></main>;
}
