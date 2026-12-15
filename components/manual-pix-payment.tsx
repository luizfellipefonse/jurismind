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
    setBusy(true);
    setMessage("");
    try {
      const response = await fetch("/api/pagamentos/manual", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ payerName, transactionReference: reference }),
      });
      const data = await response.json();
      if (!response.ok) throw new Error(data.error || "Não foi possível enviar.");
      setMessage("Solicitação enviada. O Premium será liberado após a conferência do PIX.");
    } catch (error) {
      setMessage(error instanceof Error ? error.message : "Erro inesperado.");
    } finally {
      setBusy(false);
    }
  }

  async function copyKey() {
    try {
      await navigator.clipboard.writeText(pixKey);
      setCopied(true);
    } catch {
      setCopied(false);
    }
  }

  if (!pixKey) {
    return (
      <section className="paymentUnavailable" role="status">
        <span className="paymentIcon" aria-hidden="true">⌁</span>
        <div>
          <strong>Pagamento temporariamente indisponível</strong>
          <p>Estamos configurando os dados do PIX. Tente novamente mais tarde.</p>
        </div>
      </section>
    );
  }

  return (
    <section className="paymentSection" aria-labelledby="payment-title">
      <div className="paymentHeading">
        <div>
          <p className="eyebrow">ACESSO PREMIUM</p>
          <h2 id="payment-title">Uma única etapa para avançar.</h2>
          <p>Conclua o PIX e envie os dados da transação para conferência.</p>
        </div>
        <div className="paymentSecure"><span aria-hidden="true">✓</span> Pagamento seguro via PIX</div>
      </div>

      <div className="paymentLayout">
        <aside className="paymentSummary">
          <div className="paymentPlanLabel">JURISMIND <span>PREMIUM</span></div>
          <h3>Seu próximo nível de estudo.</h3>
          <p className="paymentSummaryText">Acesso ampliado às ferramentas de aprendizagem da plataforma.</p>
          <div className="paymentPrice">
            <strong>R$ 15,00</strong>
            <span>pagamento único</span>
          </div>
          <ul className="paymentBenefits">
            <li><span>✓</span> Acesso Premium após confirmação</li>
            <li><span>✓</span> Sem mensalidade ou renovação automática</li>
            <li><span>✓</span> Pagamento por PIX</li>
          </ul>
          <div className="paymentSummaryFoot">Sem cobranças recorrentes. Você paga uma única vez.</div>
        </aside>

        <div className="paymentMain">
          <div className="paymentStep">
            <span className="paymentStepNumber">01</span>
            <div className="paymentStepBody">
              <h3>Faça o PIX</h3>
              <p>Abra o aplicativo do seu banco, escolha PIX e utilize a chave abaixo. Confira o favorecido antes de confirmar.</p>
              <div className="pixDetails">
                <span className="pixFieldLabel">FAVORECIDO</span>
                <strong>{beneficiary || "Titular da conta Caixa"}</strong>
                <span className="pixFieldLabel">CHAVE PIX</span>
                <div className="pixKeyRow">
                  <code>{pixKey}</code>
                  <button className="copyPixButton" type="button" onClick={copyKey}>
                    {copied ? "Copiada ✓" : "Copiar chave"}
                  </button>
                </div>
              </div>
            </div>
          </div>

          <div className="paymentDivider" />

          <div className="paymentStep">
            <span className="paymentStepNumber">02</span>
            <div className="paymentStepBody">
              <h3>Envie os dados para conferência</h3>
              <p>Depois de pagar, preencha os campos abaixo com as informações exibidas no comprovante.</p>
              <form className="paymentForm" onSubmit={submit}>
                <label>
                  Nome de quem realizou o PIX
                  <input required maxLength={120} autoComplete="name" value={payerName} onChange={e => setPayerName(e.target.value)} placeholder="Nome completo" />
                </label>
                <label>
                  Identificador da transação / End-to-End ID
                  <input required maxLength={160} value={reference} onChange={e => setReference(e.target.value)} placeholder="Cole o identificador do comprovante" />
                </label>
                <button className="paymentSubmit" type="submit" disabled={busy}>
                  {busy ? "Enviando solicitação..." : "Enviar pagamento para conferência"}
                  {!busy && <span aria-hidden="true">→</span>}
                </button>
              </form>
              {message && <p className="paymentFeedback" role="status">{message}</p>}
            </div>
          </div>
        </div>
      </div>

      <div className="paymentSecurityNote">
        <span aria-hidden="true">ⓘ</span>
        <p><strong>Importante:</strong> o acesso Premium é liberado após a conferência manual do recebimento. Nunca informe senhas, códigos de autenticação ou dados do cartão.</p>
      </div>
    </section>
  );
}
