import Link from "next/link";

const groups = [
  {
    eyebrow: "LEGISLAÇÃO",
    title: "Consulte a norma na fonte.",
    description: "Priorize o texto oficial, confira alterações, vigência, redação anterior e normas correlatas antes de utilizar um dispositivo.",
    links: [
      ["Portal da Legislação — Planalto", "https://www4.planalto.gov.br/legislacao"],
      ["Câmara dos Deputados — Legislação", "https://www.camara.leg.br/legislacao"],
      ["Senado Federal — Legislação", "https://www25.senado.leg.br/web/atividade/legislacao"],
      ["Diário Oficial da União", "https://www.in.gov.br/"],
    ],
  },
  {
    eyebrow: "JURISPRUDÊNCIA",
    title: "Pesquise decisões e precedentes.",
    description: "Diferencie decisão isolada, entendimento reiterado, súmula, repercussão geral, recurso repetitivo e tema vinculante. Leia o inteiro teor sempre que necessário.",
    links: [
      ["Supremo Tribunal Federal", "https://portal.stf.jus.br/jurisprudencia/"],
      ["Superior Tribunal de Justiça", "https://scon.stj.jus.br/SCON/"],
      ["STJ — Tema Repetitivo 1.258 (reconhecimento de pessoas)", "https://processo.stj.jus.br/repetitivos/temas_repetitivos/pesquisa.jsp?cod_tema_final=1258&cod_tema_inicial=1258&novaConsulta=true&tipo_pesquisa=T"],
      ["STF — Tema 1.380 (art. 226 do CPP)", "https://portal.stf.jus.br/jurisprudenciaRepercussao/tema.asp?num=1380"],
      ["CNJ — Resolução 484/2022", "https://atos.cnj.jus.br/atos/detalhar/4883"],
      ["Tribunal Superior do Trabalho", "https://jurisprudencia.tst.jus.br/"],
      ["Tribunal Superior Eleitoral", "https://www.tse.jus.br/jurisprudencia"],
      ["Conselho Nacional de Justiça", "https://www.cnj.jus.br/"],
    ],
  },
  {
    eyebrow: "NOTÍCIAS E ATUALIZAÇÕES",
    title: "Acompanhe mudanças relevantes.",
    description: "Notícias institucionais ajudam a identificar novidades, mas não substituem a leitura da lei, do acórdão, da resolução ou do ato oficial correspondente.",
    links: [
      ["Notícias do STF", "https://noticias.stf.jus.br/"],
      ["Notícias do STJ", "https://www.stj.jus.br/sites/portalp/Paginas/Comunicacao/Noticias.aspx"],
      ["Notícias do TST", "https://www.tst.jus.br/web/guest/noticias"],
      ["Agência CNJ de Notícias", "https://www.cnj.jus.br/category/noticias/"],
    ],
  },
  {
    eyebrow: "PRÁTICA JURÍDICA",
    title: "Acesse sistemas e instituições.",
    description: "Portais institucionais para consulta processual, serviços judiciais e informações profissionais. A disponibilidade varia conforme tribunal, sistema e perfil de acesso.",
    links: [
      ["Processo Judicial Eletrônico — CNJ", "https://www.cnj.jus.br/sistemas/pje/"],
      ["Tribunal de Justiça do Rio de Janeiro", "https://www.tjrj.jus.br/"],
      ["Tribunal Regional Federal da 2ª Região", "https://www.trf2.jus.br/"],
      ["Ordem dos Advogados do Brasil — Conselho Federal", "https://www.oab.org.br/"],
      ["Defensoria Pública da União", "https://www.dpu.def.br/"],
    ],
  },
];

const method = [
  ["01", "Delimite os fatos", "Separe fatos comprovados, alegações, dúvidas e informações ainda não confirmadas."],
  ["02", "Formule o problema jurídico", "Identifique a questão central e os pontos controvertidos sem antecipar a conclusão."],
  ["03", "Localize as fontes normativas", "Pesquise Constituição, legislação, regulamentos e redações vigentes aplicáveis."],
  ["04", "Pesquise precedentes", "Confira tribunal, órgão julgador, classe e número, relatoria, data, tese e contexto fático."],
  ["05", "Enfrente argumentos contrários", "Teste a interpretação com objeções, distinções e possíveis exceções."],
  ["06", "Conclua com limites claros", "Apresente a conclusão fundamentada, indique incertezas e registre o que ainda precisa ser verificado."],
];

export default function CentralJuridicaPage() {
  return (
    <main className="libraryPage">
      <header className="header">
        <Link className="brand" href="/">JURISMIND<span>CENTRAL JURÍDICA</span></Link>
        <nav><Link href="/painel">Painel</Link><Link href="/biblioteca">Biblioteca</Link></nav>
      </header>
      <section className="libraryIntro detailIntro">
        <p className="eyebrow">PESQUISA JURÍDICA COM RESPONSABILIDADE</p>
        <h1>Central jurídica.</h1>
        <p>Um ponto de partida para consultar legislação, jurisprudência, notícias institucionais e ferramentas da prática jurídica diretamente nas fontes oficiais.</p>
        <div className="libraryMeta"><strong>4</strong><span>áreas de pesquisa · fontes institucionais</span></div>
      </section>
      <section className="legalToolsGrid"><Link href="/legislacao"><small>CONSULTA POR ARTIGO</small><h2>Central de legislação</h2><p>Pesquise dispositivos indexados, consulte a redação oficial e acompanhe alterações cadastradas.</p><span>Pesquisar legislação ↗</span></Link><Link href="/jurisprudencia"><small>TESES E PRECEDENTES</small><h2>Central de jurisprudência</h2><p>Consulte fichas com questão jurídica, tese, contexto, resultado e situação do precedente.</p><span>Pesquisar jurisprudência ↗</span></Link></section>\n      <section className="legalHubGrid">
        {groups.map((group) => (
          <article className="legalHubCard" key={group.eyebrow}>
            <small>{group.eyebrow}</small>
            <h2>{group.title}</h2>
            <p>{group.description}</p>
            <ul>{group.links.map(([label, url]) => (
              <li key={url}><a href={url} target="_blank" rel="noopener noreferrer">{label}<span aria-hidden="true"> ↗</span></a></li>
            ))}</ul>
          </article>
        ))}
      </section>
      <section className="legalMethod">
        <p className="eyebrow">MÉTODO DE ANÁLISE</p>
        <h2>Como estudar um problema jurídico.</h2>
        <div className="legalMethodGrid">
          {method.map(([number, title, description]) => (
            <article key={number}><span>{number}</span><div><h3>{title}</h3><p>{description}</p></div></article>
          ))}
        </div>
      </section>
      <p className="libraryDisclaimer">A Central Jurídica reúne links de acesso a portais externos; não representa integração em tempo real nem garante que todo conteúdo externo esteja atualizado. A data de publicação de uma notícia não substitui a conferência da fonte primária. O material tem finalidade educacional e não constitui aconselhamento jurídico.</p>
    </main>
  );
}
