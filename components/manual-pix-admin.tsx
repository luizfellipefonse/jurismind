"use client";
import { useState } from "react";

export default function ManualPixAdmin({ payments }: { payments: any[] }) {
  const [items,setItems]=useState(payments);
  const [message,setMessage]=useState("");
  const [busy,setBusy]=useState<string|null>(null);
  async function approve(id:string) {
    if(!window.confirm("Confirma que o PIX de R$ 15,00 foi efetivamente recebido na Caixa?")) return;
    setBusy(id); setMessage("");
    try {
      const r=await fetch(`/api/admin/pagamentos/${id}/aprovar`,{method:"POST"});
      const d=await r.json();
      if(!r.ok) throw new Error(d.error||"Falha ao aprovar.");
      setItems(old=>old.map(p=>p.id===id?{...p,status:"approved"}:p));
      setMessage("Pagamento aprovado e Premium liberado.");
    } catch(e) { setMessage(e instanceof Error?e.message:"Erro inesperado."); }
    finally {setBusy(null);}
  }
  return <section className="contentCards">
    {items.length===0?<article><p>Nenhuma solicitação de PIX recebida.</p></article>:items.map(p=><article key={p.id}>
      <small>{p.status.toUpperCase()} · R$ 15,00</small>
      <h2>{p.payer_name}</h2>
      <p><strong>Referência:</strong> {p.transaction_reference}</p>
      <p><strong>Usuário:</strong> {p.user_id}</p>
      <p><strong>Recebido em:</strong> {new Date(p.created_at).toLocaleString("pt-BR")}</p>
      {p.status==="pending"&&<button disabled={busy===p.id} onClick={()=>approve(p.id)}>{busy===p.id?"Aprovando...":"Confirmar recebimento e liberar Premium"}</button>}
    </article>)}
    {message&&<p role="status">{message}</p>}
  </section>;
}
