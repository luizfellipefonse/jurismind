import Link from "next/link";

const subjects = [
  "Direito Constitucional", "Direito Administrativo", "Direito Civil",
  "Direito Processual Civil", "Direito Penal", "Direito Processual Penal",
  "Direito do Trabalho", "Direito Processual do Trabalho", "Direito Tributário",
  "Direito Empresarial", "Direito Previdenciário", "Direito Ambiental",
  "Direito Internacional", "Direitos Humanos", "Direito do Consumidor",
  "Direito Eleitoral", "Direito Financeiro", "Direito Digital",
  "Direito Desportivo", "Filosofia do Direito", "Teoria Geral do Direito"
];

export default function Home() {
  return (
    <main>
      <header className="header">
        <Link className="brand" href="/">JURISMIND<span>PENSE DIREITO · DOMINE O CONHECIMENTO</span></Link>
        <nav><a href="#plataforma">Plataforma</a><a href="#disciplinas">Disciplinas</a><a href="#fontes">Fontes</a><Link className="navButton" href="/entrar">Entrar</Link></nav>
      </header>
      <section className="hero">
        <div className="heroContent">
          <p className="eyebrow">EDUCAÇÃO JURÍDICA · CONHECIMENTO COM FUNDAMENTO</p>
          <h1>Excelência no conhecimento jurídico começa aqui.</h1>
          <p>Aprenda Direito, domine a legislação, desenvolva seu raciocínio jurídico e prepare-se para os desafios da carreira jurídica.</p>
          <div className="actions"><Link className="button primary" href="/cadastro">Começar a estudar</Link><a className="button secondary" href="#plataforma">Conhecer a plataforma</a></div>
        </div>
      </section>
      <section className="intro" id="plataforma"><p className="eyebrow">NOSSA PROPOSTA</p><h2>Tradição no Direito.<br/>Inteligência no aprendizado.</h2><p>Estudo estruturado, prática constante e consulta a fontes jurídicas confiáveis em uma experiência digital clara e sofisticada.</p></section>
      <section className="section" id="disciplinas"><p className="eyebrow">FORMAÇÃO JURÍDICA</p><h2>Conhecimento em todas as áreas.</h2><div className="subjects">{subjects.map((s, i) => <article key={s}><small>{String(i + 1).padStart(2, "0")}</small><h3>{s}</h3></article>)}</div></section>
      <section className="section muted" id="fontes"><p className="eyebrow">PESQUISA RESPONSÁVEL</p><h2>O Direito exige fontes.</h2><div className="sourceLinks"><a href="https://www.planalto.gov.br/ccivil_03/" target="_blank">Portal da Legislação — Planalto ↗</a><a href="https://portal.stf.jus.br/" target="_blank">Supremo Tribunal Federal ↗</a><a href="https://www.stj.jus.br/" target="_blank">Superior Tribunal de Justiça ↗</a><a href="https://www.camara.leg.br/" target="_blank">Câmara dos Deputados ↗</a></div></section>
      <footer><strong>JURISMIND</strong><p>Pense Direito. Domine o Conhecimento.</p><small>Plataforma independente de educação jurídica. Conteúdos devem ser conferidos nas fontes oficiais.</small></footer>
    </main>
  );
}
