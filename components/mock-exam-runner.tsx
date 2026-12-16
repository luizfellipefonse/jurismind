"use client";

import { useEffect, useRef, useState } from "react";

type Option = string | { id?: string; text?: string; label?: string; value?: string };
type Question = { id: string; statement: string; options: Option[]; topic?: { title: string } | null };

function optionParts(option: Option, index: number) {
  const fallback = String.fromCharCode(65 + index);
  if (typeof option === "string") return { id: fallback, label: option };
  return { id: String(option.id || option.value || fallback), label: option.text || option.label || option.value || "" };
}

export default function MockExamRunner({ examId, duration, questions }: { examId: string; duration: number; questions: Question[] }) {
  const [answers, setAnswers] = useState<Record<string, string>>({});
  const [seconds, setSeconds] = useState(duration * 60);
  const [done, setDone] = useState(false);
  const [result, setResult] = useState<any>(null);
  const [busy, setBusy] = useState(false);
  const [current, setCurrent] = useState(0);
  const [confirmSubmit, setConfirmSubmit] = useState(false);
  const [started] = useState(() => new Date().toISOString());
  const timeoutSubmitted = useRef(false);
  const answered = Object.keys(answers).filter((id) => questions.some((q) => q.id === id)).length;
  const unanswered = Math.max(0, questions.length - answered);

  useEffect(() => {
    if (done) return;
    const timer = setInterval(() => setSeconds((value) => Math.max(0, value - 1)), 1000);
    return () => clearInterval(timer);
  }, [done]);

  async function submit() {
    if (done || busy) return;
    setBusy(true);
    setConfirmSubmit(false);
    try {
      const response = await fetch("/api/simulados/finalizar", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ examId, answers, startedAt: started, durationSeconds: duration * 60 - seconds }),
      });
      const data = await response.json();
      if (!response.ok) throw new Error(data.error || "Não foi possível finalizar o simulado.");
      setResult(data);
      setDone(true);
    } catch (error) {
      alert(error instanceof Error ? error.message : "Não foi possível finalizar.");
    } finally {
      setBusy(false);
    }
  }

  useEffect(() => {
    if (seconds === 0 && !done && !busy && !timeoutSubmitted.current) {
      timeoutSubmitted.current = true;
      void submit();
    }
  }, [seconds, done, busy]);

  if (!questions.length) return <section className="quizEmpty"><h2>Este simulado está sem questões.</h2></section>;

  if (done) return (
    <section className="quizEmpty examResult">
      <p className="eyebrow">RESULTADO DO SIMULADO</p>
      <h2>Simulado concluído.</h2>
      <strong className="examResultScore">{result?.percentage ?? 0}%</strong>
      <p>Você acertou {result?.correctCount ?? 0} de {result?.totalQuestions ?? questions.length} questões.</p>
      <p>Seu resultado foi registrado no histórico de desempenho.</p>
      <a className="textLink" href="/desempenho">Ver meu desempenho →</a>
    </section>
  );

  const question = questions[current];
  const remaining = Math.max(0, seconds);
  const minutes = Math.floor(remaining / 60).toString().padStart(2, "0");
  const secs = (remaining % 60).toString().padStart(2, "0");

  return (
    <section className="examRunner">
      <div className="examProgress">
        <div><span>PROGRESSO</span><strong>{answered} de {questions.length} respondidas</strong></div>
        <div className="examProgressTrack" role="progressbar" aria-valuenow={answered} aria-valuemin={0} aria-valuemax={questions.length}>
          <span style={{ width: `${(answered / questions.length) * 100}%` }} />
        </div>
      </div>
      <div className="examTimer">TEMPO RESTANTE <strong>{minutes}:{secs}</strong></div>
      <nav className="examQuestionNav" aria-label="Navegação pelas questões">
        {questions.map((item, index) => (
          <button key={item.id} type="button" aria-label={`Ir para questão ${index + 1}`} aria-current={current === index ? "step" : undefined}
            className={`examQuestionNavItem ${current === index ? "active" : ""} ${answers[item.id] ? "answered" : ""}`}
            onClick={() => setCurrent(index)}>{index + 1}</button>
        ))}
      </nav>
      <article className="examQuestion" key={question.id}>
        <small>QUESTÃO {current + 1} DE {questions.length} · {question.topic?.title || "DIREITO"}</small>
        <h2>{question.statement}</h2>
        <div className="quizOptions">
          {(question.options || []).map((option, index) => {
            const { id, label } = optionParts(option, index);
            return (
              <button key={id} type="button" aria-pressed={answers[question.id] === id}
                className={`quizOption ${answers[question.id] === id ? "selected" : ""}`}
                onClick={() => setAnswers((previous) => ({ ...previous, [question.id]: id }))}>
                <b>{id}</b><span>{label}</span>
              </button>
            );
          })}
        </div>
      </article>
      <div className="examControls">
        <button className="button secondary" type="button" disabled={current === 0} onClick={() => setCurrent((value) => Math.max(0, value - 1))}>← Anterior</button>
        {current < questions.length - 1
          ? <button className="button primary" type="button" onClick={() => setCurrent((value) => Math.min(questions.length - 1, value + 1))}>Próxima questão →</button>
          : <button className="button primary" type="button" onClick={() => setConfirmSubmit(true)}>Revisar e entregar</button>}
      </div>
      {confirmSubmit && (
        <div className="examSubmitReview" role="alertdialog" aria-labelledby="exam-submit-title">
          <h3 id="exam-submit-title">Entregar seu simulado?</h3>
          <p>{unanswered ? `Você deixou ${unanswered} questão(ões) sem resposta. Elas serão contabilizadas como incorretas.` : "Todas as questões foram respondidas."}</p>
          <div className="examControls">
            <button className="button secondary" type="button" onClick={() => setConfirmSubmit(false)}>Continuar revisando</button>
            <button className="button primary" type="button" disabled={busy} onClick={() => void submit()}>{busy ? "Finalizando..." : "Confirmar entrega"}</button>
          </div>
        </div>
      )}
      {seconds === 0 && <p role="status">Tempo encerrado. Finalizando suas respostas...</p>}
    </section>
  );
}
