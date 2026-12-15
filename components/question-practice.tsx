"use client";

import { useState } from "react";

type Option = string | { id?: string; value?: string; text?: string; label?: string };
type Question = {
  id: string;
  statement: string;
  options: Option[];
  difficulty: number | null;
  topic: { title: string } | null;
  origin: "official" | "authorial" | "ai_generated";
  source_title: string | null;
  source_url: string | null;
  exam_board: string | null;
  exam_name: string | null;
  exam_year: number | null;
  reviewed_at: string | null;
};

type Feedback = {
  correct: boolean;
  explanation: string | null;
  legalBasis: string | null;
  origin: string | null;
  sourceTitle: string | null;
  sourceUrl: string | null;
  examBoard: string | null;
  examName: string | null;
  examYear: number | null;
};

function originLabel(origin: string) {
  if (origin === "official") return "QUESTÃO OFICIAL";
  if (origin === "authorial") return "QUESTÃO AUTORAL FUNDAMENTADA";
  return "CONTEÚDO GERADO POR IA — NÃO PUBLICAR SEM REVISÃO";
}

export default function QuestionPractice({ questions, subjectName, subjectSlug }: { questions: Question[]; subjectName: string; subjectSlug: string }) {
  const [index, setIndex] = useState(0);
  const [answer, setAnswer] = useState("");
  const [result, setResult] = useState<Feedback | null>(null);
  const [loading, setLoading] = useState(false);
  const [finished, setFinished] = useState(false);
  const [score, setScore] = useState(0);
  const question = questions[index];

  async function submit() {
    if (!answer || !question || loading) return;
    setLoading(true);
    try {
      const response = await fetch("/api/questoes/responder", {
        method: "POST", headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ questionId: question.id, answer }),
      });
      const data = await response.json();
      if (!response.ok) throw new Error(data.error || "Não foi possível registrar sua resposta.");
      setResult(data);
      if (data.correct) setScore((value) => value + 1);
    } catch (error) {
      alert(error instanceof Error ? error.message : "Erro ao enviar resposta.");
    } finally { setLoading(false); }
  }

  function next() {
    if (index + 1 >= questions.length) { setFinished(true); return; }
    setIndex((value) => value + 1); setAnswer(""); setResult(null);
  }

  if (!questions.length) return <section className="quizEmpty"><p className="eyebrow">BANCO DE QUESTÕES</p><h2>Estamos preparando esta etapa.</h2><p>Ainda não há questões revisadas e publicadas para {subjectName}. Para preservar a qualidade do estudo, não exibimos perguntas sem gabarito e fonte conferidos.</p></section>;
  if (finished) return <section className="quizEmpty"><p className="eyebrow">SESSÃO CONCLUÍDA</p><h2>Revisão finalizada.</h2><p>Você acertou {score} de {questions.length} questões nesta sessão.</p><div className="lessonActions"><a className="button primary" href={"/flashcards?disciplina="+encodeURIComponent(subjectSlug)}>Revisar flashcards desta disciplina</a><a className="textLink" href="/desempenho">Ver meu desempenho →</a></div><button className="button primary" onClick={() => { setIndex(0); setScore(0); setAnswer(""); setResult(null); setFinished(false); }}>Refazer sessão</button></section>;

  const options = Array.isArray(question.options) ? question.options : [];
  return <section className="quizPanel">
    <div className="quizTop"><span>QUESTÃO {index + 1} DE {questions.length}</span><span>{question.topic?.title || subjectName}</span></div>
    <div className="quizProgress"><span style={{ width: ((index + 1) / questions.length * 100) + "%" }} /></div>
    <p className="eyebrow">{originLabel(question.origin)}</p>
    <h2>{question.statement}</h2>
    <div className="quizOptions">{options.map((option, i) => {
      const value = typeof option === "string" ? String.fromCharCode(65 + i) : String(option.id ?? option.value ?? String.fromCharCode(65 + i));
      const label = typeof option === "string" ? option : (option.text ?? option.label ?? String(option.value ?? ""));
      return <button type="button" key={value} disabled={!!result} className={"quizOption" + (answer === value ? " selected" : "")} onClick={() => setAnswer(value)}><b>{value}</b><span>{label}</span></button>;
    })}</div>
    {!result ? <button className="button primary" disabled={!answer || loading} onClick={submit}>{loading ? "Corrigindo..." : "Confirmar resposta"}</button> :
      <div className={"quizFeedback " + (result.correct ? "isCorrect" : "isWrong")}>
        <strong>{result.correct ? "Resposta correta." : "Resposta incorreta."}</strong>
        {result.explanation && <p>{result.explanation}</p>}
        {result.legalBasis && <small>Fundamento: {result.legalBasis}</small>}
        {result.sourceTitle && <p className="questionSource">Fonte: {result.sourceUrl ? <a href={result.sourceUrl} target="_blank" rel="noreferrer">{result.sourceTitle}</a> : result.sourceTitle}</p>}
        {(result.examBoard || result.examName || result.examYear) && <small>Identificação: {[result.examBoard, result.examName, result.examYear].filter(Boolean).join(" · ")}</small>}
        <button className="button primary" onClick={next}>{index + 1 === questions.length ? "Ver resultado" : "Próxima questão"}</button>
      </div>}
  </section>;
}
