"use client";

import { FormEvent, useState } from "react";
import { useRouter } from "next/navigation";
import { createClient } from "@/lib/supabase/client";

type Props = { mode: "login" | "signup" };

export default function AuthForm({ mode }: Props) {
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [name, setName] = useState("");
  const [message, setMessage] = useState("");
  const [busy, setBusy] = useState(false);
  const router = useRouter();

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setMessage("");
    const supabase = createClient();
    if (!supabase) {
      setMessage("A conexão com o Supabase ainda não foi configurada. Siga docs/CONFIGURACAO-SUPABASE.md.");
      return;
    }
    if (mode === "signup" && !/^(?=.*[a-z])(?=.*[A-Z])(?=.*\\d)(?=.*[^A-Za-z0-9]).{12,}$/.test(password)) {\n      setMessage("Use pelo menos 12 caracteres, com letra maiúscula, minúscula, número e símbolo.");\n      return;\n    }\n    setBusy(true);
    const result = mode === "login"
      ? await supabase.auth.signInWithPassword({ email, password })
      : await supabase.auth.signUp({ email, password, options: { data: { full_name: name }, emailRedirectTo: `${window.location.origin}/auth/callback` } });
    setBusy(false);
    if (result.error) {
      setMessage(result.error.message);
      return;
    }
    if (mode === "signup" && !result.data.session) {
      setMessage("Cadastro iniciado. Verifique seu e-mail para confirmar a conta.");
      return;
    }
    router.push("/painel");
    router.refresh();
  }

  return <form className="authForm" onSubmit={submit}>
    {mode === "signup" && <label>Nome completo<input autoComplete="name" value={name} onChange={e=>setName(e.target.value)} required /></label>}
    <label>E-mail<input type="email" autoComplete="email" value={email} onChange={e=>setEmail(e.target.value)} required /></label>
    <label>Senha<input type="password" autoComplete={mode === "login" ? "current-password" : "new-password"} minLength={mode === "signup" ? 12 : 1} value={password} onChange={e=>setPassword(e.target.value)} required /></label>
    <button className="button primary" disabled={busy}>{busy ? "Aguarde..." : mode === "login" ? "Entrar" : "Criar conta"}</button>
    {message && <p className="formMessage" role="status">{message}</p>}
  </form>;
}
