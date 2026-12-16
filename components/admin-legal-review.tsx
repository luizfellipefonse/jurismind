"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";

type Props = { articles: any[]; cases: any[]; amendments: any[] };

export default function AdminLegalReview({ articles, cases, amendments }: Props) {
  const [tab, setTab] = useState<"articles" | "cases" | "amendments">("articles");
  const [busyId, setBusyId] = useState("");
  const [message, setMessage] = useState("");
  const router = useRouter();

  async function publish(action: string, id: string) {
    setBusyId(id);
    setMessage("");
    try {
      const response = await fetch("/api/admin/central-juridica", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ action, id }),
      });
      const data = await response.json();
      if (!response.ok) throw new Error(data.error || "Não foi possível publicar.");
      setMessage("Conteúdo publicado e conferência registrada.");
      router.refresh();
    } catch (error) {
      setMessage(error instanceof Error ? error.message : "Falha inesperada.");
    } finally {
      setBusyId("");
    }
  }

  return <section className="adminWorkspace">
    <div className="adminTabs">
      <button className={tab === "articles" ? "active" : ""} onClick={() => setTab("articles")}>Dispositivos ({articles.length})</button>
      <button className={tab === "cases" ? "active" : ""} onClick={() => setTab("cases")}>Jurisprudência ({cases.length})</button>
      <button className={tab === "amendments" ? "active" : ""} onClick={() => setTab("amendments")}>Histórico ({amendments.length})</button>
    </div>
    {message && <p className="adminMessage" role="status">{message}</p>}

    {tab === "articles" && <div className="adminReviewList">
      {articles.length ? articles.map((a: any) => <article className="adminItem" key={a.id}>
        <details className="reviewDetails">
          <summary>{a.act?.short_title || "Diploma"} · {a.article_ref} — {a.heading}</summary>
          <p>{a.summary}</p>
          <small>Fonte conferida em {a.source_checked_at || "não registrada"}</small>
          <a href={a.official_url} target="_blank" rel="noreferrer">Abrir redação oficial ↗</a>
          {(a.amendments || []).map((m: any) => <div key={m.id} className="amendmentNote"><strong>{m.amendment_act}</strong><p>{m.change_description}</p><a href={m.official_url} target="_blank" rel="noreferrer">Ato alterador ↗</a></div>)}
        </details>
        <button disabled={busyId === a.id} onClick={() => publish("publish_article", a.id)}>{busyId === a.id ? "Publicando..." : "Conferi a fonte e publicar"}</button>
      </article>) : <p>Não há dispositivos aguardando revisão.</p>}
    </div>}

    {tab === "cases" && <div className="adminReviewList">
      {cases.length ? cases.map((c: any) => <article className="adminItem" key={c.id}>
        <details className="reviewDetails">
          <summary>{c.court} · {c.identifier} — {c.title}</summary>
          <h4>Questão jurídica</h4><p>{c.legal_issue}</p>
          <h4>Tese</h4><p>{c.thesis}</p>
          <h4>Contexto</h4><p>{c.context}</p>
          <h4>Resultado e situação</h4><p>{c.holding}</p><p><strong>{c.status_label}</strong> · conferida em {c.status_checked_at}</p>
          {c.full_text_url && <a href={c.full_text_url} target="_blank" rel="noreferrer">Inteiro teor / informativo ↗</a>}
          <a href={c.official_url} target="_blank" rel="noreferrer">Registro oficial do tribunal ↗</a>
        </details>
        <button disabled={busyId === c.id} onClick={() => publish("publish_jurisprudence", c.id)}>{busyId === c.id ? "Publicando..." : "Conferi a ficha e publicar"}</button>
      </article>) : <p>Não há fichas de jurisprudência aguardando revisão.</p>}
    </div>}

    {tab === "amendments" && <div className="adminReviewList">
      {amendments.length ? amendments.map((m: any) => <article className="adminItem" key={m.id}>
        <details className="reviewDetails">
          <summary>{m.article?.act?.short_title || "Diploma"} · {m.article?.article_ref} — {m.amendment_act}</summary>
          <p>{m.change_description}</p><p><strong>Redação anterior:</strong> {m.previous_text}</p><p><strong>Redação atual:</strong> {m.current_text}</p>
          <p>Vigência indicada: {m.effective_date || "consultar ato"}</p>
          <a href={m.official_url} target="_blank" rel="noreferrer">Fonte do dispositivo ↗</a>
          {m.amendment_act_url && <a href={m.amendment_act_url} target="_blank" rel="noreferrer">Texto do ato alterador ↗</a>}
        </details>
        <button disabled={busyId === m.id} onClick={() => publish("publish_amendment", m.id)}>{busyId === m.id ? "Publicando..." : "Conferi o histórico e publicar"}</button>
      </article>) : <p>Não há alterações aguardando revisão.</p>}
    </div>}
    <p className="editorialNotice">A publicação exige conferência do texto oficial, vigência, situação processual e eventuais modulações. A data de conferência é registrada pelo sistema.</p>
  </section>;
}
