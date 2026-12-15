"use client";

import { useState } from "react";

export default function ManualPixPayment({ pixKey, beneficiary }: { pixKey: string; beneficiary: string }) {
  const [payerName, setPayerName] = useState("");
  const [reference, setReference] = useState("");
  const [message, setMessage] = useState("");
  const [busy, setBusy] = useState(false);
  const [copied, setCopied] = useState(false);

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    setBusy(true); setMessage("");
    try {
      const response = await fetch("/api/pagamentos/manual", {
        method: "POST", headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ payerName, transactionReference: reference }),
      });
      const data = await response.json();
      if (!response.ok) throw new Error(data.error || "Não foi possível enviar.");
      setMessage("Solicitação enviada. O Premium será liberado após a conferência do PIX.");
    } catch (error) {
      setMessage(error instanceof Error ? error.message : "Erro inesperado.");
    } finally { setBusy(false); }
  }

  async function copyKey() {
    try { await navigator.clipboard.writeText(pixKey); setCopied(true); }
    catch { setCopied(false); }
  }

  if (!pixKey) return <p className="editorialNotice">O PIX ainda está sendo configurado. Tente novamente mais tarde.</p>;

  return <section className="contentCards">
    <article>
      <small>PIX · PAGAMENTO ÚNICO</small>
      <h2>Premium JURISMIND — R$ 15,00</h2>
      <p>Faça o PIX pela sua instituição bancária usando a chave abaixo. Confira o favorecido antes de confirmar.</p>
      <p><strong>Favorecido:</strong> {beneficiary || "Titular da conta Caixa"}</p>
      <p style={{overflowWrap:"anywhere"}}><strong>Chave PIX:</strong> {pixKey}</p>
      <button type="button" onClick={copyKey}>{copied ? "Chave copiada" : "Copiar chave PIX"}</button>
    </article>
    <article>
      <h2>Informar pagamento</h2>
      <p>Após pagar, informe seu nome e o identificador da transação exibido no comprovante. Não envie senha, código de autenticação ou dados do cartão.</p>
      <form onSubmit={submit}>
        <label>Nome de quem realizou o PIX<input required maxLength={120} value={payerName} onChange={e=>setPayerName(e.target.value)} /></label>
        <label>Identificador da transação / End-to-End ID<input required maxLength={160} value={reference} onChange={e=>setReference(e.target.value)} /></label>
        <button type="submit" disabled={busy}>{busy ? "Enviando..." : "Enviar para conferência"}</button>
      </form>
      {message && <p role="status">{message}</p>}
    </article>
  </section>;
}
