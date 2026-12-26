import React from "react";
import { useState, useMemo, useEffect } from "react";

// ── FONTE (injetada uma única vez) ────────────────────────────────────────────
function useFonts() {
  useEffect(() => {
    if (document.getElementById("lexico-fonts")) return;
    const l = document.createElement("link");
    l.id = "lexico-fonts";
    l.rel = "stylesheet";
    l.href = "https://fonts.googleapis.com/css2?family=Merriweather:wght@700;900&family=DM+Sans:wght@400;500;600;700&display=swap";
    document.head.appendChild(l);
  }, []);
}


// ── MAPA DE NORMAS → URLs OFICIAIS ─────────────────────────────────────────
const NORM_MAP = [
  // Referências específicas primeiro (mais longas têm precedência)
  { re: /Resolução 213\/2015 do CNJ/g,          url: "https://atos.cnj.jus.br/atos/detalhar/2234" },
  { re: /Súmula Vinculante n[ºo°]\s*11/g,        url: "https://portal.stf.jus.br/jurisprudencia/sumariosumulas.asp?base=26&sumula=1220" },
  { re: /Súmula 473/g,                            url: "https://portal.stf.jus.br/jurisprudencia/sumariosumulas.asp?base=30&sumula=1602" },
  { re: /Lei 14\.133\/21/g,                     url: "https://www.planalto.gov.br/ccivil_03/_ato2019-2022/2021/lei/l14133.htm" },
  { re: /Lei 10\.406\/2002/g,                   url: "https://www.planalto.gov.br/ccivil_03/leis/2002/l10406compilada.htm" },
  { re: /Lei 9\.784\/99/g,                      url: "https://www.planalto.gov.br/ccivil_03/leis/l9784.htm" },
  { re: /Lei 8\.666\/93/g,                      url: "https://www.planalto.gov.br/ccivil_03/leis/l8666cons.htm" },
  { re: /Lei 8\.429\/92/g,                      url: "https://www.planalto.gov.br/ccivil_03/leis/l8429.htm" },
  { re: /Lei 7\.960\/89/g,                      url: "https://www.planalto.gov.br/ccivil_03/leis/l7960.htm" },
  { re: /Lei 6\.683\/1979/g,                    url: "https://www.planalto.gov.br/ccivil_03/leis/l6683.htm" },
  { re: /\bLC 95\/98\b/g,                      url: "https://www.planalto.gov.br/ccivil_03/leis/lc/lc95.htm" },
  { re: /Pacto de San José/g,                     url: "https://www.planalto.gov.br/ccivil_03/decreto/d0678.htm" },
  { re: /Código Civil de 2002/g,                  url: "https://www.planalto.gov.br/ccivil_03/leis/2002/l10406compilada.htm" },
  { re: /Código Civil de 1916/g,                  url: "https://www.planalto.gov.br/ccivil_03/leis/l3071.htm" },
  { re: /Código de Processo Civil/g,              url: "https://www.planalto.gov.br/ccivil_03/_ato2015-2018/2015/lei/l13105.htm" },
  { re: /Código de Processo Penal/g,              url: "https://www.planalto.gov.br/ccivil_03/decreto-lei/del3689.htm" },
  { re: /Código Penal/g,                          url: "https://www.planalto.gov.br/ccivil_03/decreto-lei/del2848compilado.htm" },
  { re: /Código Civil/g,                          url: "https://www.planalto.gov.br/ccivil_03/leis/2002/l10406compilada.htm" },
  { re: /Constituição/g,                          url: "https://www.planalto.gov.br/ccivil_03/constituicao/constituicao.htm" },
  // Siglas (menos específicas, por último)
  { re: /\bCF\/88\b/g,                         url: "https://www.planalto.gov.br/ccivil_03/constituicao/constituicao.htm" },
  { re: /\bCF\b/g,                              url: "https://www.planalto.gov.br/ccivil_03/constituicao/constituicao.htm" },
  { re: /\bCPP\b/g,                             url: "https://www.planalto.gov.br/ccivil_03/decreto-lei/del3689.htm" },
  { re: /\bCPC\b/g,                             url: "https://www.planalto.gov.br/ccivil_03/_ato2015-2018/2015/lei/l13105.htm" },
  { re: /\bCDC\b/g,                             url: "https://www.planalto.gov.br/ccivil_03/leis/l8078compilado.htm" },
  { re: /\bCP\b/g, url: "https://www.planalto.gov.br/ccivil_03/decreto-lei/del2848compilado.htm" },
  { re: /\bCTN\b/g, url: "https://www.planalto.gov.br/ccivil_03/leis/l5172compilado.htm" },
  { re: /\bCLT\b/g, url: "https://www.planalto.gov.br/ccivil_03/decreto-lei/del5452.htm" },
  { re: /\bCC\b/g,                              url: "https://www.planalto.gov.br/ccivil_03/leis/2002/l10406compilada.htm" },
  { re: /\bLINDB\b/g,                           url: "https://www.planalto.gov.br/ccivil_03/decreto-lei/del4657compilado.htm" },
  { re: /\bJECRIM\b/g,                          url: "https://www.planalto.gov.br/ccivil_03/leis/l9099.htm" },
];

// Transforma texto do exemplo em React elements com normas linkáveis
function linkifyEx(text, accentColor) {
  if (!text) return null;
  let segments = [{ type: "text", content: text }];
  for (const { re, url } of NORM_MAP) {
    const next = [];
    for (const seg of segments) {
      if (seg.type !== "text") { next.push(seg); continue; }
      const parts = []; let last = 0; re.lastIndex = 0; let m;
      while ((m = re.exec(seg.content)) !== null) {
        if (m.index > last) parts.push({ type: "text", content: seg.content.slice(last, m.index) });
        parts.push({ type: "link", content: m[0], url });
        last = m.index + m[0].length;
      }
      if (last < seg.content.length) parts.push({ type: "text", content: seg.content.slice(last) });
      next.push(...(parts.length ? parts : [seg]));
    }
    segments = next;
  }
  return segments.map((seg, i) =>
    seg.type === "link"
      ? <a key={i} href={seg.url} target="_blank" rel="noreferrer"
          onClick={e => e.stopPropagation()}
          style={{ color: accentColor, fontWeight: 700, textDecoration: "none",
                   borderBottom: `1px solid ${accentColor}88`, fontStyle: "normal" }}>
          {seg.content}
        </a>
      : <span key={i}>{seg.content}</span>
  );
}

// ═══════════════════════════════════════════════════════════════════════════
// DADOS — MÓDULO 1
// ═══════════════════════════════════════════════════════════════════════════
const M1 = [
  { term: "Ab-rogação", def: "Revogação total de uma lei por outra lei posterior.", cat: "Vigência", ex: "A Lei 10.406/2002 (Código Civil) ab-rogou inteiramente o Código Civil de 1916." },
  { term: "Acórdão", def: "Decisão proferida por tribunal, de forma colegiada.", cat: "Decisões", ex: "Ao julgar a apelação, a 3ª Câmara do TJ proferiu acórdão mantendo a sentença por maioria." },
  { term: "Ad referendum", def: "Ato praticado por autoridade que depende de aprovação posterior de um colegiado.", cat: "Expressões", ex: "O presidente da comissão assinou o convênio ad referendum, que depois foi ratificado pelo colegiado." },
  { term: "Adendo", def: "Texto complementar acrescentado a um documento legislativo.", cat: "Estrutura", ex: "O relator apresentou um adendo ao parecer para incluir um esclarecimento antes da votação." },
  { term: "Alínea", def: "Subdivisão de inciso, indicada por letras minúsculas seguidas de parêntese (a, b, c).", cat: "Estrutura", ex: "O art. 5º, XXXIX, não tem alíneas, mas o art. 12, I, traz as alíneas 'a', 'b' e 'c' sobre nacionalidade nata." },
  { term: "Amicus curiae", def: "Terceiro admitido no processo para oferecer subsídios técnicos ao órgão julgador.", cat: "Expressões", ex: "O IBDFAM foi admitido como amicus curiae em ADI sobre união homoafetiva, trazendo dados técnicos ao STF." },
  { term: "Analogia", def: "Método de integração que aplica norma de caso semelhante para suprir lacuna legislativa.", cat: "Hermenêutica", ex: "Diante de lacuna sobre certo contrato atípico, o juiz aplicou por analogia as regras da locação." },
  { term: "Anistia", def: "Perdão concedido por lei a autores de infrações, extinguindo a punibilidade.", cat: "Institutos", ex: "A Lei 6.683/1979 concedeu anistia a crimes políticos cometidos em determinado período." },
  { term: "Antinomia", def: "Conflito entre duas normas jurídicas que regulam a mesma matéria de forma incompatível.", cat: "Hermenêutica", ex: "Há antinomia quando uma lei manda fazer e outra, de mesma hierarquia e época, proíbe o mesmo ato." },
  { term: "Artigo", def: "Unidade básica de divisão de uma lei. Representado pela abreviação 'Art.'.", cat: "Estrutura", ex: "O art. 1º da CF/88 enuncia os fundamentos da República — soberania, cidadania, dignidade etc." },
  { term: "Ato jurídico perfeito", def: "Ato já consumado segundo a lei vigente ao tempo em que se realizou.", cat: "Constitucional", ex: "Um contrato firmado e cumprido sob a lei antiga é ato jurídico perfeito, protegido contra lei nova." },
  { term: "Autógrafo", def: "Texto final de proposição legislativa aprovada pelo Plenário, encaminhado para sanção ou promulgação.", cat: "Processo", ex: "Aprovado o projeto nas duas Casas, o autógrafo foi enviado ao Presidente para sanção." },
  { term: "Bicameralismo", def: "Sistema legislativo composto por duas câmaras (Câmara dos Deputados e Senado Federal).", cat: "Organização", ex: "No bicameralismo brasileiro, um PL aprovado na Câmara segue para revisão no Senado." },
  { term: "Bis in idem", def: "Aplicação de dupla penalidade pelo mesmo fato; vedada pelo ordenamento jurídico.", cat: "Expressões", ex: "Punir o servidor duas vezes pela mesma falta, na mesma esfera, configura bis in idem vedado." },
  { term: "Caput", def: "Parte principal de um artigo de lei, o enunciado inicial antes dos incisos ou parágrafos.", cat: "Estrutura", ex: "O caput do art. 37 traz os princípios LIMPE; os incisos detalham regras específicas." },
  { term: "Cláusula pétrea", def: "Dispositivo constitucional que não pode ser abolido por emenda (art. 60, §4º, CF).", cat: "Constitucional", ex: "O voto direto, secreto e universal é cláusula pétrea — uma PEC não pode aboli-lo (art. 60, §4º)." },
  { term: "Coercibilidade", def: "Capacidade da norma jurídica de impor-se por meio de sanção ao descumprimento.", cat: "Teoria", ex: "A coercibilidade aparece quando o Estado executa à força uma multa não paga voluntariamente." },
  { term: "Coisa julgada", def: "Decisão judicial da qual não cabe mais recurso, tornando-se imutável.", cat: "Decisões", ex: "Esgotados os recursos, a sentença transita em julgado e não pode mais ser rediscutida." },
  { term: "Consolidação", def: "Reunião sistemática de leis esparsas sobre determinada matéria num texto único.", cat: "Técnica", ex: "A consolidação reúne leis esparsas sobre um tema num só diploma, sem alterar o alcance das normas (LC 95/98)." },
  { term: "Constitucionalidade", def: "Conformidade de uma norma com a Constituição Federal.", cat: "Constitucional", ex: "Presume-se a constitucionalidade da lei até que o Judiciário declare o contrário." },
  { term: "Contraditório", def: "Princípio que assegura às partes o direito de se manifestar sobre tudo que é alegado no processo.", cat: "Teoria", ex: "Antes de decidir, o juiz intima a parte contrária para se manifestar, garantindo o contraditório." },
  { term: "Controle de constitucionalidade", def: "Mecanismo de verificação da compatibilidade das leis com a Constituição, podendo ser difuso ou concentrado.", cat: "Constitucional", ex: "No controle concentrado, o STF julga ADI; no difuso, qualquer juiz afasta a lei no caso concreto." },
  { term: "Costume", def: "Prática reiterada e aceita como obrigatória; fonte secundária do direito.", cat: "Teoria", ex: "O costume comercial de certo prazo de pagamento pode integrar a relação na falta de cláusula expressa." },
  { term: "Decadência", def: "Extinção de um direito pelo decurso do prazo fixado em lei para seu exercício.", cat: "Institutos", ex: "A Administração decai em 5 anos do direito de anular ato favorável ao particular, salvo má-fé (art. 54, Lei 9.784/99)." },
  { term: "Decoro parlamentar", def: "Conjunto de regras de conduta e ética que o parlamentar deve observar no exercício do mandato.", cat: "Organização", ex: "Quebra de decoro parlamentar pode levar à cassação do mandato pelo plenário da Casa." },
  { term: "Decreto", def: "Ato normativo expedido pelo Chefe do Executivo para regulamentar leis.", cat: "Espécies", ex: "O Presidente editou decreto regulamentando a aplicação de uma lei ambiental." },
  { term: "Decreto Legislativo", def: "Ato normativo exclusivo do Congresso Nacional, que não depende de sanção presidencial.", cat: "Espécies", ex: "O Congresso aprovou decreto legislativo sustando ato normativo do Executivo que exorbitou o poder regulamentar." },
  { term: "Derrogação", def: "Revogação parcial de uma lei por outra posterior.", cat: "Vigência", ex: "A Lei nova derrogou apenas o capítulo de juros da lei antiga, mantendo o restante em vigor." },
  { term: "Direito adquirido", def: "Direito já incorporado ao patrimônio do titular, protegido contra lei nova (art. 5º, XXXVI, CF).", cat: "Constitucional", ex: "Quem cumpriu todos os requisitos da aposentadoria sob a regra antiga tem direito adquirido a ela." },
  { term: "Eficácia", def: "Aptidão da norma para produzir efeitos jurídicos concretos.", cat: "Teoria", ex: "Norma constitucional de eficácia plena produz efeitos desde a promulgação, sem precisar de lei." },
  { term: "Emenda", def: "Proposição que altera outra proposição principal durante a tramitação legislativa.", cat: "Espécies", ex: "Durante a tramitação, um deputado apresentou emenda suprimindo um artigo do projeto." },
  { term: "Emenda Constitucional", def: "Alteração formal do texto da Constituição, aprovada por 3/5 dos membros de cada Casa, em dois turnos.", cat: "Constitucional", ex: "A EC exige 3/5 dos votos em cada Casa, em dois turnos — quórum mais rígido que o de lei ordinária." },
  { term: "Ementa", def: "Resumo do conteúdo e do objetivo da lei, localizado logo após a numeração.", cat: "Estrutura", ex: "Pela ementa 'Dispõe sobre licitações...', o leitor já sabe o tema da lei antes de ler o texto." },
  { term: "Equidade", def: "Aplicação do senso de justiça ao caso concreto quando a lei é omissa ou insuficiente.", cat: "Hermenêutica", ex: "Autorizado a julgar por equidade, o juiz adapta a solução ao caso concreto buscando o justo." },
  { term: "Erga omnes", def: "Efeito que se aplica a todos, e não apenas às partes de um processo.", cat: "Expressões", ex: "A decisão de mérito em ADI tem efeito erga omnes: vale para todos, não só para as partes." },
  { term: "Ex nunc", def: "Efeito que opera a partir de agora, sem retroagir.", cat: "Expressões", ex: "A revogação de um ato produz efeitos ex nunc — daqui pra frente, sem desfazer o passado." },
  { term: "Ex tunc", def: "Efeito que retroage à data de origem do ato ou fato.", cat: "Expressões", ex: "A declaração de nulidade opera ex tunc, como se o ato nunca tivesse existido." },
  { term: "Exegese", def: "Interpretação rigorosa e literal do texto normativo.", cat: "Hermenêutica", ex: "A exegese literal do dispositivo apega-se ao texto; a sistemática o lê em conjunto com a Constituição." },
  { term: "Federalismo", def: "Forma de organização estatal que divide o poder entre União, Estados, DF e Municípios de modo autônomo.", cat: "Constitucional", ex: "No federalismo brasileiro, União, Estados e Municípios têm competências próprias previstas na CF." },
  { term: "Flagrante delito", def: "Situação em que o agente é surpreendido cometendo a infração penal ou logo após.", cat: "Institutos", ex: "Surpreendido logo após o furto com o objeto em mãos, o agente foi preso em flagrante." },
  { term: "Foro privilegiado", def: "Prerrogativa de função que determina julgamento por tribunal especial.", cat: "Institutos", ex: "Por foro privilegiado, certas autoridades são julgadas originariamente por tribunais superiores." },
  { term: "Garantia constitucional", def: "Instrumento jurídico que assegura o exercício de direitos fundamentais.", cat: "Constitucional", ex: "O habeas corpus é garantia constitucional que protege a liberdade de locomoção." },
  { term: "Habeas corpus", def: "Ação constitucional para proteger a liberdade de locomoção contra ilegalidade ou abuso de poder.", cat: "Institutos", ex: "Preso ilegalmente sem mandado válido, o cidadão impetrou habeas corpus e foi solto." },
  { term: "Habeas data", def: "Ação para assegurar o acesso ou a retificação de dados pessoais em registros públicos.", cat: "Institutos", ex: "Para corrigir dado errado em cadastro de órgão público, cabe habeas data." },
  { term: "Hermenêutica jurídica", def: "Ciência que estuda os métodos e princípios de interpretação das normas.", cat: "Hermenêutica", ex: "A hermenêutica orienta o juiz a interpretar a norma de forma sistemática e teleológica." },
  { term: "Hierarquia das normas", def: "Ordenação vertical das espécies normativas, tendo a Constituição no topo da pirâmide.", cat: "Teoria", ex: "Uma portaria não pode contrariar a lei, que por sua vez não pode contrariar a Constituição." },
  { term: "Imunidade parlamentar", def: "Prerrogativa que protege o parlamentar no exercício do mandato (material e formal).", cat: "Constitucional", ex: "Pela imunidade material, o parlamentar não responde por opiniões manifestadas no exercício do mandato." },
  { term: "In dubio pro reo", def: "Princípio segundo o qual, na dúvida, decide-se em favor do réu.", cat: "Expressões", ex: "Não havendo prova suficiente da autoria, aplica-se o in dubio pro reo e absolve-se o acusado." },
  { term: "Inciso", def: "Subdivisão de artigo ou parágrafo, indicada por algarismos romanos.", cat: "Estrutura", ex: "O art. 5º elenca seus direitos em incisos numerados em romanos (I, II, III...)." },
  { term: "Inconstitucionalidade", def: "Vício de norma que contraria dispositivo da Constituição.", cat: "Constitucional", ex: "Lei estadual que legisla sobre direito penal padece de inconstitucionalidade por invadir competência da União." },
  { term: "Iniciativa de lei", def: "Faculdade atribuída a determinados agentes para apresentar projeto de lei.", cat: "Processo", ex: "A iniciativa de lei sobre regime de servidores é privativa do Chefe do Executivo (art. 61, §1º)." },
  { term: "Instrução Normativa", def: "Ato administrativo que detalha a aplicação de leis e decretos.", cat: "Espécies", ex: "A Receita Federal edita instrução normativa para detalhar como o contribuinte deve entregar uma declaração." },
  { term: "Inter partes", def: "Efeito restrito às partes envolvidas no processo.", cat: "Expressões", ex: "No controle difuso, a decisão tem efeito inter partes: atinge apenas quem litigou." },
  { term: "Irretroatividade", def: "Princípio pelo qual a lei nova não retroage para prejudicar direito adquirido, ato jurídico perfeito ou coisa julgada.", cat: "Teoria", ex: "Pela irretroatividade, a lei nova não atinge o contrato já cumprido sob a lei antiga." },
  { term: "Jurisprudência", def: "Conjunto de decisões reiteradas dos tribunais sobre determinada matéria.", cat: "Teoria", ex: "A jurisprudência pacífica do STJ passou a admitir aquela tese após anos de divergência." },
  { term: "Lacuna", def: "Ausência de norma jurídica para regular determinada situação.", cat: "Hermenêutica", ex: "Diante da lacuna, o juiz recorre à analogia, aos costumes e aos princípios gerais (art. 4º LINDB)." },
  { term: "Legalidade", def: "Princípio pelo qual ninguém é obrigado a fazer ou deixar de fazer algo senão em virtude de lei.", cat: "Teoria", ex: "Pelo princípio da legalidade, ninguém é obrigado a fazer algo senão em virtude de lei (art. 5º, II)." },
  { term: "Legislatura", def: "Período de quatro anos correspondente ao mandato dos deputados federais.", cat: "Organização", ex: "A legislatura dura 4 anos, coincidindo com o mandato dos deputados federais." },
  { term: "Lei Complementar", def: "Lei que exige maioria absoluta para aprovação e regula matérias previstas na Constituição.", cat: "Espécies", ex: "A LC exige maioria absoluta e regula temas que a Constituição expressamente lhe reserva." },
  { term: "Lei Delegada", def: "Lei elaborada pelo Presidente da República mediante autorização do Congresso Nacional.", cat: "Espécies", ex: "O Congresso autorizou, por resolução, que o Presidente editasse lei delegada sobre certo tema." },
  { term: "Lei Ordinária", def: "Espécie normativa padrão, aprovada por maioria simples.", cat: "Espécies", ex: "A maioria das leis (Código Penal, CDC) é lei ordinária, aprovada por maioria simples." },
  { term: "Lex posterior derogat legi priori", def: "A lei posterior revoga a anterior que trata da mesma matéria.", cat: "Expressões", ex: "Havendo duas leis de mesma hierarquia sobre o tema, prevalece a mais recente." },
  { term: "Lex specialis derogat legi generali", def: "A lei especial prevalece sobre a lei geral.", cat: "Expressões", ex: "O Estatuto da Pessoa Idosa (especial) prevalece sobre o Código Civil (geral) no que conflitarem." },
  { term: "Liminar", def: "Decisão judicial provisória concedida no início do processo para evitar dano irreparável.", cat: "Decisões", ex: "O juiz concedeu liminar suspendendo a cobrança até o julgamento final do processo." },
  { term: "Maioria absoluta", def: "Mais da metade do total de membros de uma casa legislativa.", cat: "Processo", ex: "Em uma Casa de 81 senadores, maioria absoluta são 41 votos (primeiro inteiro acima da metade)." },
  { term: "Maioria qualificada", def: "Proporção superior à maioria absoluta exigida para deliberações especiais (ex.: 3/5 para EC).", cat: "Processo", ex: "A EC exige maioria qualificada de 3/5, superior à maioria absoluta da lei complementar." },
  { term: "Maioria simples", def: "Mais da metade dos membros presentes à sessão, desde que haja quórum.", cat: "Processo", ex: "Presentes 300 deputados, a maioria simples para aprovar é 151 votos." },
  { term: "Mandado de injunção", def: "Ação constitucional para suprir omissão normativa que inviabilize o exercício de direito constitucional.", cat: "Institutos", ex: "Faltando lei que viabilize um direito constitucional, o titular impetra mandado de injunção." },
  { term: "Mandado de Segurança", def: "Ação constitucional para proteger direito líquido e certo contra ato ilegal de autoridade.", cat: "Institutos", ex: "Contra ato ilegal de autoridade que feria direito líquido e certo, impetrou-se mandado de segurança." },
  { term: "Medida Provisória (MP)", def: "Ato normativo com força de lei editado pelo Presidente em caso de relevância e urgência.", cat: "Espécies", ex: "Em caso de urgência, o Presidente edita MP, que vigora de imediato mas precisa ser convertida em lei em 60+60 dias." },
  { term: "Mens legis", def: "Vontade ou espírito da lei; a intenção objetiva extraída do texto normativo.", cat: "Expressões", ex: "A mens legis (vontade da lei) pode superar a intenção original do legislador diante de nova realidade." },
  { term: "Mens legislatoris", def: "Intenção subjetiva do legislador ao elaborar a norma.", cat: "Expressões", ex: "Os debates do projeto revelam a mens legislatoris — o que os parlamentares pretendiam." },
  { term: "Norma cogente", def: "Norma de ordem pública, de cumprimento obrigatório, que não pode ser afastada pela vontade das partes.", cat: "Teoria", ex: "As regras de capacidade civil são cogentes: as partes não podem afastá-las por contrato." },
  { term: "Norma programática", def: "Dispositivo constitucional que estabelece objetivos e diretrizes a serem perseguidos pelo Estado.", cat: "Constitucional", ex: "O art. 196 ('saúde é direito de todos') é norma programática que orienta políticas públicas." },
  { term: "Obiter dictum", def: "Argumento ou observação apresentado em decisão judicial, mas sem força vinculante.", cat: "Expressões", ex: "O comentário do relator sobre tema não decidido é obiter dictum, sem força vinculante." },
  { term: "Obstrução", def: "Estratégia parlamentar de impedir a votação por falta de quórum ou manobras regimentais.", cat: "Processo", ex: "A oposição fez obstrução, retirando-se do plenário para impedir o quórum de votação." },
  { term: "Omissão legislativa", def: "Inércia do legislador em regulamentar matéria prevista na Constituição.", cat: "Constitucional", ex: "A falta de lei prevista na Constituição configura omissão legislativa, atacável por mandado de injunção." },
  { term: "Pacta sunt servanda", def: "Princípio segundo o qual os contratos devem ser cumpridos tal como pactuados.", cat: "Expressões", ex: "Pelo pacta sunt servanda, as partes devem cumprir o contrato tal como pactuado." },
  { term: "Parágrafo", def: "Subdivisão do artigo, indicada pelo símbolo §. Parágrafo único quando há apenas um.", cat: "Estrutura", ex: "O art. 5º tem caput e diversos incisos; quando há desdobramento, aparece em parágrafos (§)." },
  { term: "Parecer", def: "Opinião técnica ou jurídica emitida por comissão, relator ou órgão consultivo.", cat: "Processo", ex: "A comissão emitiu parecer favorável ao projeto, recomendando sua aprovação pelo plenário." },
  { term: "Plebiscito", def: "Consulta popular realizada antes da elaboração de ato legislativo.", cat: "Institutos", ex: "Antes de criar um novo Estado, faz-se plebiscito para consultar a população envolvida." },
  { term: "Portaria", def: "Ato administrativo interno de órgão público que regula procedimentos ou organização.", cat: "Espécies", ex: "O Ministério baixou portaria detalhando o procedimento interno de protocolo." },
  { term: "Preâmbulo", def: "Texto introdutório da Constituição que expressa valores e princípios inspiradores.", cat: "Estrutura", ex: "O preâmbulo da CF/88 invoca a proteção de Deus, mas não tem força normativa autônoma (STF)." },
  { term: "Prescrição", def: "Extinção da pretensão pelo decurso do prazo fixado em lei (art. 189 CC).", cat: "Institutos", ex: "Dívida líquida em instrumento prescreve em 5 anos (art. 206, §5º, I, CC); a regra geral é de 10 anos (art. 205)." },
  { term: "Princípios gerais do direito", def: "Normas fundamentais não escritas que orientam a interpretação e integração do ordenamento jurídico.", cat: "Hermenêutica", ex: "Sem lei específica, o juiz pode decidir que ninguém se beneficia da própria torpeza (art. 4º LINDB)." },
  { term: "Processo legislativo", def: "Conjunto de atos ordenados para a elaboração de normas jurídicas (arts. 59-69 da CF).", cat: "Processo", ex: "Da iniciativa à publicação, o processo legislativo segue os arts. 59 a 69 da Constituição." },
  { term: "Projeto de Lei (PL)", def: "Proposição legislativa destinada a criar uma nova lei ordinária.", cat: "Espécies", ex: "O deputado apresentou um PL para criar nova hipótese de isenção tributária." },
  { term: "Promulgação", def: "Ato que declara a existência da lei e ordena seu cumprimento.", cat: "Vigência", ex: "Após a sanção, a lei é promulgada, atestando-se sua existência e ordenando seu cumprimento." },
  { term: "Proporcionalidade", def: "Princípio que exige adequação, necessidade e proporcionalidade em sentido estrito nos atos do poder público.", cat: "Teoria", ex: "Restringir um direito só na medida necessária ao fim público respeita a proporcionalidade." },
  { term: "Publicação", def: "Divulgação oficial da norma no Diário Oficial, condição para sua vigência.", cat: "Vigência", ex: "A lei só passa a vigorar após a publicação no Diário Oficial." },
  { term: "Quórum", def: "Número mínimo de membros presentes exigido para deliberação válida.", cat: "Processo", ex: "Sem o quórum mínimo de presença, a sessão não pode deliberar validamente." },
  { term: "Ratio decidendi", def: "Fundamento essencial de uma decisão judicial; a razão determinante do julgado.", cat: "Expressões", ex: "A ratio decidendi é o fundamento determinante do julgado, que vincula casos futuros semelhantes." },
  { term: "Ratio legis", def: "Razão de ser da lei; o fundamento lógico que justifica a norma.", cat: "Expressões", ex: "A ratio legis da exigência de licitação é garantir isonomia e a proposta mais vantajosa." },
  { term: "Razoabilidade", def: "Princípio que impõe ao Estado a adoção de medidas compatíveis com o bom senso e a lógica.", cat: "Teoria", ex: "Exigir documento impossível de obter fere a razoabilidade do ato administrativo." },
  { term: "Recepção", def: "Fenômeno pelo qual normas anteriores são acolhidas pela nova Constituição, se compatíveis.", cat: "Constitucional", ex: "O Código Tributário Nacional, de 1966, foi recepcionado pela CF/88 com status de lei complementar." },
  { term: "Referendo", def: "Consulta popular realizada após a edição de ato legislativo para confirmá-lo ou rejeitá-lo.", cat: "Institutos", ex: "Após editada a lei, convocou-se referendo para que o povo a confirmasse ou rejeitasse (ex.: Estatuto do Desarmamento, 2005)." },
  { term: "Regime de urgência", def: "Procedimento que acelera a tramitação de proposição, reduzindo prazos regimentais.", cat: "Processo", ex: "Em regime de urgência, o projeto trancou a pauta e foi votado com prazos reduzidos." },
  { term: "Regulamento", def: "Ato normativo do Executivo que detalha o modo de aplicação de uma lei.", cat: "Espécies", ex: "O regulamento detalha como aplicar a lei, sem inovar ou criar obrigação nova." },
  { term: "Repristinação", def: "Restauração da vigência de lei revogada pela revogação da lei revogadora (não automática no Brasil).", cat: "Vigência", ex: "Revogada a lei revogadora, a lei antiga só volta a valer se houver previsão expressa — não é automática." },
  { term: "Resolução", def: "Ato normativo de efeitos internos do Legislativo, regulando matéria de sua competência privativa.", cat: "Espécies", ex: "O Senado editou resolução suspendendo a execução de lei declarada inconstitucional pelo STF (art. 52, X)." },
  { term: "Revogação", def: "Cessação da vigência de uma norma por outra posterior. Pode ser expressa ou tácita.", cat: "Vigência", ex: "A lei nova revogou expressamente a anterior ao dizer 'Fica revogada a Lei X' (art. 9º da LC 95/98)." },
  { term: "Rider / Jabuti", def: "Emenda que insere matéria estranha ao assunto de um projeto de lei em tramitação.", cat: "Processo", ex: "Inserir num projeto tributário um artigo sobre servidores é um 'jabuti' — matéria estranha ao tema." },
  { term: "Sanção", def: "Ato do Chefe do Executivo que aprova um projeto de lei aprovado pelo Legislativo.", cat: "Processo", ex: "Recebido o autógrafo, o Presidente sancionou o projeto, transformando-o em lei." },
  { term: "Segurança jurídica", def: "Princípio que garante estabilidade das relações jurídicas e previsibilidade das normas.", cat: "Teoria", ex: "A segurança jurídica protege quem agiu confiando na lei vigente à época." },
  { term: "Sessão legislativa", def: "Período anual de funcionamento do Congresso (2 fev a 17 jul e 1 ago a 22 dez).", cat: "Organização", ex: "A sessão legislativa anual vai de 2 de fevereiro a 22 de dezembro, com recesso no meio." },
  { term: "Stare decisis", def: "Princípio pelo qual os tribunais devem respeitar os precedentes estabelecidos.", cat: "Expressões", ex: "Pelo stare decisis, o tribunal respeita seus próprios precedentes para dar previsibilidade." },
  { term: "Sub judice", def: "Matéria que se encontra em análise pelo Poder Judiciário.", cat: "Expressões", ex: "Não se pode afirmar a ilegalidade enquanto a matéria está sub judice, pendente de decisão." },
  { term: "Substitutivo", def: "Emenda que altera integralmente o texto da proposição principal.", cat: "Processo", ex: "O relator apresentou substitutivo reescrevendo todo o texto do projeto original." },
  { term: "Súmula vinculante", def: "Enunciado do STF que vincula todos os órgãos do Judiciário e da Administração Pública.", cat: "Decisões", ex: "A Súmula Vinculante nº 11, sobre uso de algemas, obriga todo o Judiciário e a Administração." },
  { term: "Supralegalidade", def: "Posição hierárquica entre a Constituição e as leis ordinárias (ex.: tratados de direitos humanos).", cat: "Teoria", ex: "O Pacto de San José tem status supralegal: acima das leis, abaixo da Constituição (STF)." },
  { term: "Taxatividade", def: "Princípio segundo o qual um rol legal é exaustivo, não admitindo ampliação.", cat: "Hermenêutica", ex: "O rol de crimes hediondos é taxativo: não se pode incluir outro crime por interpretação." },
  { term: "Técnica legislativa", def: "Conjunto de regras e padrões para redação e estruturação de textos normativos (LC 95/98).", cat: "Técnica", ex: "A LC 95/98 fixa a técnica legislativa: como numerar artigos, redigir ementa e estruturar a lei." },
  { term: "Ultratividade", def: "Fenômeno pelo qual norma revogada continua a produzir efeitos sobre fatos ocorridos durante sua vigência.", cat: "Vigência", ex: "A lei penal mais benéfica, mesmo revogada, projeta-se sobre fatos da sua vigência (ultratividade)." },
  { term: "Ultra vires", def: "Expressão que designa ato praticado além dos limites da competência ou autorização legal.", cat: "Expressões", ex: "Ato praticado fora dos limites da delegação é ultra vires e pode ser invalidado." },
  { term: "Vacatio legis", def: "Período entre a publicação da lei e sua entrada em vigor efetiva.", cat: "Vigência", ex: "O Código Civil de 2002 teve vacatio legis de 1 ano entre a publicação e a entrada em vigor." },
  { term: "Veto", def: "Ato do Chefe do Executivo que rejeita total ou parcialmente projeto de lei aprovado pelo Legislativo.", cat: "Processo", ex: "O Presidente vetou parcialmente o projeto; o Congresso pode derrubar o veto por maioria absoluta." },
  { term: "Vício formal", def: "Defeito no processo de elaboração da norma (competência, procedimento, forma).", cat: "Constitucional", ex: "Lei sobre regime de servidores iniciada por deputado tem vício formal de iniciativa." },
  { term: "Vício material", def: "Defeito no conteúdo da norma, por contrariar dispositivo da Constituição.", cat: "Constitucional", ex: "Lei que autoriza censura prévia tem vício material por ferir a liberdade de expressão." },
  { term: "Vigência", def: "Período durante o qual a norma jurídica produz efeitos, desde sua entrada em vigor até sua revogação.", cat: "Vigência", ex: "Entre a publicação e a revogação, a norma está em vigência e produz efeitos." },
  { term: "Votação nominal", def: "Modalidade de votação em que cada parlamentar registra expressamente seu voto.", cat: "Processo", ex: "Em temas polêmicos exige-se votação nominal, com registro do voto de cada parlamentar." },
  { term: "Votação simbólica", def: "Modalidade de votação em que os favoráveis permanecem sentados e os contrários se levantam.", cat: "Processo", ex: "Em matérias consensuais, faz-se votação simbólica: levantam-se apenas os contrários." },
  { term: "Zona de penumbra", def: "Área de incerteza na aplicação de uma norma, em que não é claro se determinada situação se enquadra.", cat: "Hermenêutica", ex: "Saber se patinete elétrico é 'veículo' para certa norma é uma típica zona de penumbra interpretativa." },
  { term: "Ação Civil Pública (ACP)", def: "Instrumento processual para defesa de interesses difusos, coletivos ou individuais homogêneos.", cat: "Institutos", ex: "O MP ajuizou ACP para obrigar uma empresa a reparar dano ambiental coletivo." },
  { term: "Ação Direta de Inconstitucionalidade (ADI)", def: "Ação que visa declarar a inconstitucionalidade de lei ou ato normativo perante o STF.", cat: "Institutos", ex: "O Governador ajuizou ADI no STF questionando lei federal que entendia inconstitucional." },
  { term: "Ação popular", def: "Ação que permite ao cidadão anular ato lesivo ao patrimônio público, à moralidade ou ao meio ambiente.", cat: "Institutos", ex: "Qualquer cidadão pode ajuizar ação popular para anular contrato lesivo ao patrimônio público." },
];

// ═══════════════════════════════════════════════════════════════════════════
// DADOS — MÓDULO 2
// ═══════════════════════════════════════════════════════════════════════════
const M2 = [
  { term: "LIMPE", def: "Acrônimo: Legalidade, Impessoalidade, Moralidade, Publicidade e Eficiência (art. 37, CF).", cat: "Princípios", ex: "A banca cobra o LIMPE como mnemônico dos 5 princípios expressos do art. 37: Legalidade, Impessoalidade, Moralidade, Publicidade e Eficiência." },
  { term: "Agência reguladora", def: "Autarquia especial criada para regular e fiscalizar determinado setor da atividade econômica, com independência decisória.", cat: "Organização", ex: "A ANATEL, como agência reguladora, fiscaliza as operadoras de telefonia com autonomia decisória." },
  { term: "Anulação (adm.)", def: "Desfazimento do ato por vício de legalidade, com efeitos retroativos (ex tunc), pela Administração ou pelo Judiciário.", cat: "Atos", ex: "Constatado vício de legalidade na nomeação, a Administração anula o ato com efeitos ex tunc." },
  { term: "Ato administrativo", def: "Manifestação unilateral de vontade da Administração que produz efeitos jurídicos imediatos, sujeita ao regime de direito público.", cat: "Atos", ex: "A concessão de uma licença para construir é ato administrativo que produz efeitos imediatos." },
  { term: "Autoexecutoriedade", def: "Atributo que permite à Administração executar diretamente seus atos sem necessidade de intervenção judicial prévia.", cat: "Atos", ex: "Pela autoexecutoriedade, a Administração demole obra irregular sem precisar de ordem judicial prévia." },
  { term: "Autotutela", def: "Poder da Administração de anular seus próprios atos ilegais ou revogar os inconvenientes, sem intervenção judicial.", cat: "Princípios", ex: "Pela Súmula 473 do STF, a Administração pode anular seus próprios atos ilegais (autotutela)." },
  { term: "Avocação", def: "Ato pelo qual a autoridade superior chama para si o exercício de competência atribuída a subordinado.", cat: "Organização", ex: "O secretário avocou para si a decisão que cabia ao diretor de departamento." },
  { term: "Bens públicos", def: "Bens pertencentes a pessoas jurídicas de direito público; podem ser de uso comum, especial ou dominicais.", cat: "Bens", ex: "Uma praça é bem de uso comum do povo; um prédio de repartição é bem de uso especial." },
  { term: "Cargo público", def: "Conjunto de atribuições e responsabilidades cometidas a um servidor, criado por lei e pago pelos cofres públicos.", cat: "Servidores", ex: "O cargo de Auditor Fiscal é criado por lei, com atribuições e remuneração próprias." },
  { term: "Cláusulas exorbitantes", def: "Prerrogativas da Administração nos contratos que a colocam em posição de supremacia, como alteração e rescisão unilateral.", cat: "Contratos", ex: "Pela cláusula exorbitante, a Administração altera unilateralmente o contrato dentro dos limites legais." },
  { term: "Concurso público", def: "Processo seletivo de caráter impessoal e isonômico para ingresso em cargo ou emprego público efetivo.", cat: "Servidores", ex: "A investidura em cargo efetivo depende de aprovação prévia em concurso público (art. 37, II)." },
  { term: "Concessão de serviço público", def: "Delegação da prestação de serviço público a pessoa jurídica privada, por conta e risco do concessionário.", cat: "Contratos", ex: "A exploração de uma rodovia por pedágio é típica concessão de serviço público." },
  { term: "Contrato administrativo", def: "Ajuste entre Administração e particular, regido predominantemente pelo direito público, com cláusulas exorbitantes.", cat: "Contratos", ex: "O contrato de obra pública firmado após licitação é um contrato administrativo." },
  { term: "Delegação (adm.)", def: "Transferência do exercício de competência a outro órgão ou agente, subordinado ou não.", cat: "Organização", ex: "O ministro delegou ao secretário a competência para assinar certos atos de rotina." },
  { term: "Demissão", def: "Penalidade disciplinar que resulta no desligamento definitivo do servidor do cargo público.", cat: "Servidores", ex: "Após PAD que comprovou improbidade, o servidor sofreu demissão do cargo." },
  { term: "Desapropriação", def: "Forma de intervenção supressiva do Estado na propriedade privada, mediante indenização justa e prévia.", cat: "Intervenção", ex: "Para construir uma escola, o Município desapropriou o terreno mediante indenização prévia e justa." },
  { term: "Discricionariedade", def: "Margem de liberdade conferida ao administrador para escolher a solução mais conveniente e oportuna.", cat: "Poderes", ex: "Na discricionariedade, o administrador escolhe entre opções válidas conforme conveniência e oportunidade." },
  { term: "Dispensa de licitação", def: "Hipótese em que a lei autoriza a contratação direta sem licitação, mesmo sendo esta viável (art. 75, Lei 14.133/21).", cat: "Contratos", ex: "Em contratação de pequeno valor, a lei autoriza dispensa de licitação (art. 75 da Lei 14.133/21)." },
  { term: "Eficiência administrativa", def: "Princípio constitucional que exige da Administração prestação de serviços com qualidade e economicidade (EC 19/98).", cat: "Princípios", ex: "O princípio da eficiência foi inserido no art. 37 pela EC 19/98." },
  { term: "Estabilidade (adm.)", def: "Garantia do servidor concursado de permanecer no cargo após 3 anos de efetivo exercício e avaliação especial.", cat: "Servidores", ex: "O servidor concursado adquire estabilidade após 3 anos de efetivo exercício e avaliação de desempenho." },
  { term: "Exoneração", def: "Desligamento de servidor do cargo público, sem caráter punitivo, a pedido ou de ofício.", cat: "Servidores", ex: "A exoneração a pedido não é punição: o servidor simplesmente deixa o cargo." },
  { term: "Imperatividade", def: "Atributo pelo qual o ato administrativo impõe obrigações independentemente da vontade do particular.", cat: "Atos", ex: "Pela imperatividade, uma interdição sanitária obriga o particular independentemente da sua concordância." },
  { term: "Impessoalidade", def: "Princípio que veda tratamento diferenciado por motivos pessoais; os atos são da Administração, não do agente.", cat: "Princípios", ex: "Pela impessoalidade, a obra pública é da Administração, não do prefeito que a inaugurou." },
  { term: "Improbidade administrativa", def: "Conduta dolosa de agente público que causa enriquecimento ilícito, lesão ao erário ou viola princípios (Lei 8.429/92).", cat: "Responsabilidade", ex: "Desviar verba pública configura improbidade por enriquecimento ilícito (Lei 8.429/92)." },
  { term: "Inexigibilidade de licitação", def: "Hipótese em que a competição é inviável, como na contratação de fornecedor exclusivo.", cat: "Contratos", ex: "Contratar artista consagrado ou fornecedor exclusivo gera inexigibilidade — a competição é inviável." },
  { term: "Licitação", def: "Procedimento administrativo para seleção da proposta mais vantajosa para contratação de bens, serviços ou obras.", cat: "Contratos", ex: "Antes de comprar computadores, o órgão realizou licitação para obter a proposta mais vantajosa." },
  { term: "Moralidade administrativa", def: "Princípio que exige atuação ética, honesta e de boa-fé dos agentes públicos, além da legalidade formal.", cat: "Princípios", ex: "Nomear o próprio cônjuge para cargo em comissão fere a moralidade (nepotismo — SV 13)." },
  { term: "Nova Lei de Licitações (Lei 14.133/21)", def: "Lei que substituiu a Lei 8.666/93, modernizando as regras de licitações e contratos administrativos.", cat: "Contratos", ex: "A Lei 14.133/21 substituiu a Lei 8.666/93 e trouxe o diálogo competitivo como nova modalidade." },
  { term: "Permissão (adm.)", def: "Delegação a título precário de serviço público a pessoa física ou jurídica, podendo ser revogada a qualquer tempo.", cat: "Contratos", ex: "A operação de uma linha de ônibus foi delegada a um particular por permissão, a título precário, após licitação." },
  { term: "Poder de polícia", def: "Faculdade da Administração de condicionar e restringir o uso de bens e o exercício de atividades privadas.", cat: "Poderes", ex: "A fiscalização que multa o estabelecimento por excesso de ruído exerce poder de polícia." },
  { term: "Poder disciplinar", def: "Poder de punir infrações funcionais cometidas por servidores e particulares sujeitos à disciplina administrativa.", cat: "Poderes", ex: "Pelo poder disciplinar, a chefia pune o servidor que descumpre dever funcional." },
  { term: "Poder hierárquico", def: "Poder que permite à Administração organizar, coordenar, controlar e corrigir as atividades de seus órgãos e agentes.", cat: "Poderes", ex: "Pelo poder hierárquico, o superior pode rever e corrigir atos do subordinado." },
  { term: "Poder regulamentar", def: "Poder do Chefe do Executivo de editar atos normativos gerais e abstratos para fiel execução das leis.", cat: "Poderes", ex: "O Presidente, no poder regulamentar, edita decreto para fiel execução da lei (art. 84, IV)." },
  { term: "Pregão", def: "Modalidade de licitação para aquisição de bens e serviços comuns, com disputa por lances e inversão das fases.", cat: "Contratos", ex: "Para comprar material de escritório (bem comum), o órgão usou pregão, com disputa por lances." },
  { term: "Presunção de legitimidade", def: "Atributo dos atos administrativos que os faz presumidamente legais até prova em contrário.", cat: "Atos", ex: "Pela presunção de legitimidade, o ato administrativo é tido por válido até prova em contrário." },
  { term: "Processo Administrativo Disciplinar (PAD)", def: "Instrumento formal pelo qual a Administração apura e pune infrações cometidas por servidores públicos.", cat: "PAD", ex: "Antes de demitir o servidor, instaurou-se PAD com ampla defesa e contraditório." },
  { term: "Publicidade (adm.)", def: "Princípio que impõe transparência e divulgação dos atos da Administração Pública como condição de eficácia.", cat: "Princípios", ex: "A publicação no Diário Oficial atende ao princípio da publicidade e dá eficácia ao ato." },
  { term: "Responsabilidade civil do Estado", def: "Obrigação do Estado de reparar danos causados a terceiros por seus agentes (risco administrativo, art. 37, §6º, CF).", cat: "Responsabilidade", ex: "Atropelado por viatura em serviço, o cidadão é indenizado pelo Estado (responsabilidade objetiva — art. 37, §6º)." },
  { term: "Revogação (adm.)", def: "Desfazimento de ato legal por razões de conveniência e oportunidade, com efeitos prospectivos (ex nunc).", cat: "Atos", ex: "A Administração revoga ato legal por conveniência, com efeitos ex nunc (Súmula 473 do STF)." },
  { term: "Servidor público", def: "Pessoa física que presta serviços ao Estado e às entidades da Administração Indireta, com remuneração pública.", cat: "Servidores", ex: "O professor de escola estadual concursado é servidor público estatutário." },
  { term: "Servidão administrativa", def: "Ônus real de uso imposto pela Administração sobre imóvel privado para execução de obras ou serviços públicos.", cat: "Intervenção", ex: "A passagem de fios de alta tensão sobre terreno privado é servidão administrativa." },
  { term: "Sindicância", def: "Procedimento administrativo sumário de natureza investigatória para apurar irregularidades de servidor.", cat: "PAD", ex: "Antes do PAD, abriu-se sindicância para apurar indícios da irregularidade." },
  { term: "Supremacia do interesse público", def: "Princípio implícito que confere à Administração prerrogativas especiais sobre o particular.", cat: "Princípios", ex: "A supremacia do interesse público justifica a desapropriação de imóvel particular para obra essencial." },
  { term: "Tombamento", def: "Restrição administrativa que limita o uso de bem de valor histórico, artístico ou cultural para preservá-lo.", cat: "Intervenção", ex: "O casarão histórico foi tombado, ficando o proprietário impedido de descaracterizá-lo." },
  { term: "Vinculação", def: "Ausência de margem de liberdade ao administrador; a lei define todos os elementos do ato.", cat: "Poderes", ex: "Na concessão de aposentadoria, o ato é vinculado: preenchidos os requisitos, a Administração deve concedê-la." },
];

// ═══════════════════════════════════════════════════════════════════════════
// DADOS — MÓDULO 3
// ═══════════════════════════════════════════════════════════════════════════
const M3 = [
  { term: "Ação de conhecimento", def: "Processo que busca o reconhecimento de um direito, com produção de provas e cognição plena pelo juiz.", cat: "Atos Processuais", ex: "O autor ajuíza ação de conhecimento pedindo que o juiz declare e condene o réu a pagar a dívida." },
  { term: "Ação de execução", def: "Processo destinado a satisfazer um direito já reconhecido em título executivo judicial ou extrajudicial.", cat: "Atos Processuais", ex: "Com o cheque não pago (título executivo), o credor propõe ação de execução para receber." },
  { term: "Ação monitória", def: "Ação para cobrança de crédito baseado em prova escrita sem eficácia de título executivo.", cat: "Atos Processuais", ex: "Com documento escrito sem força de título, o credor usa ação monitória para constituir o título." },
  { term: "Agravo de instrumento", def: "Recurso cabível contra decisões interlocutórias nas hipóteses previstas no CPC.", cat: "Recursos", ex: "Contra decisão que negou a tutela de urgência, a parte interpôs agravo de instrumento (art. 1.015 CPC)." },
  { term: "Agravo interno", def: "Recurso interposto perante o próprio tribunal contra decisão monocrática do relator.", cat: "Recursos", ex: "Contra decisão monocrática do relator, cabe agravo interno ao colegiado do tribunal." },
  { term: "Assistência", def: "Modalidade de intervenção de terceiro que ingressa no processo para auxiliar uma das partes.", cat: "Intervenção de Terceiros", ex: "O fiador ingressa como assistente para ajudar o devedor a vencer a ação." },
  { term: "Audiência de conciliação", def: "Sessão em que se tenta a autocomposição antes da contestação (art. 334 CPC), dispensada apenas nos casos legais.", cat: "Audiências", ex: "Recebida a inicial, o juiz designa audiência de conciliação antes do prazo de contestação." },
  { term: "Audiência de instrução", def: "Audiência para produção de provas orais: depoimentos pessoais, testemunhas e esclarecimento de peritos.", cat: "Audiências", ex: "Na audiência de instrução, foram ouvidas as testemunhas e colhidos os depoimentos pessoais." },
  { term: "Boa-fé processual", def: "Dever das partes, advogados e juízes de agirem com lealdade, probidade e veracidade no processo.", cat: "Atos Processuais", ex: "Alterar a verdade dos fatos viola a boa-fé processual e configura litigância de má-fé." },
  { term: "Causa de pedir", def: "Fundamento fático e jurídico do pedido formulado na petição inicial.", cat: "Atos Processuais", ex: "Na ação de cobrança, a causa de pedir é o contrato inadimplido e o valor devido." },
  { term: "Chamamento ao processo", def: "Intervenção de terceiro promovida pelo réu para incluir coobrigados solidários no processo.", cat: "Intervenção de Terceiros", ex: "O fiador acionado chama ao processo o devedor principal e os demais coobrigados." },
  { term: "Competência absoluta", def: "Competência fixada por norma de ordem pública, inderrogável pela vontade das partes e suscitável a qualquer tempo.", cat: "Competência", ex: "A competência em razão da matéria é absoluta e pode ser reconhecida de ofício a qualquer tempo." },
  { term: "Competência relativa", def: "Competência que as partes podem modificar e que se prorroga se o réu não a alegar na contestação.", cat: "Competência", ex: "A competência territorial é, em regra, relativa: se o réu não a alegar em preliminar de contestação, prorroga-se (art. 65 CPC)." },
  { term: "Conexão", def: "Identidade de pedido ou causa de pedir entre duas ações, que recomenda reunião perante o mesmo juízo.", cat: "Competência", ex: "Duas ações com a mesma causa de pedir são reunidas por conexão para evitar decisões conflitantes." },
  { term: "Contestação", def: "Peça de defesa do réu que impugna os fatos e fundamentos da petição inicial.", cat: "Defesa", ex: "No prazo legal, o réu apresentou contestação impugnando todos os fatos da inicial." },
  { term: "Continência", def: "Relação entre duas ações em que uma abrange a outra por identidade de partes e causa de pedir com pedido mais amplo.", cat: "Competência", ex: "Há continência quando a ação de anular todo o contrato abrange a que discute só uma cláusula." },
  { term: "Cumprimento de sentença", def: "Fase executiva em que o credor promove a satisfação do direito reconhecido em sentença condenatória.", cat: "Execução", ex: "Transitada em julgado a condenação, o credor inicia o cumprimento de sentença para receber." },
  { term: "Denunciação da lide", def: "Modalidade de intervenção forçada para chamar terceiro que tem obrigação de garantia ou indenização.", cat: "Intervenção de Terceiros", ex: "A seguradora é denunciada à lide pelo réu que busca o reembolso em caso de condenação." },
  { term: "Desconsideração da personalidade jurídica", def: "Incidente processual que permite atingir os bens dos sócios em razão do uso abusivo da pessoa jurídica.", cat: "Atos Processuais", ex: "Provada a confusão patrimonial, o juiz alcança bens do sócio para pagar dívida da empresa (art. 50 CC)." },
  { term: "Embargos à execução", def: "Defesa do executado em processo de execução de título extrajudicial, autuada em apenso.", cat: "Execução", ex: "Citado na execução de título extrajudicial, o executado opõe embargos à execução." },
  { term: "Embargos de terceiro", def: "Ação incidental para proteção de bem de terceiro indevidamente atingido por constrição judicial.", cat: "Execução", ex: "Tendo seu bem penhorado por dívida alheia, o terceiro opõe embargos de terceiro." },
  { term: "Exceção de pré-executividade", def: "Defesa do executado por simples petição, sem garantia do juízo, para arguir matérias de ordem pública.", cat: "Execução", ex: "Sem garantir o juízo, o executado alega prescrição por exceção de pré-executividade." },
  { term: "Impugnação ao cumprimento de sentença", def: "Defesa do devedor na fase de cumprimento de sentença, oposta por simples petição nos próprios autos.", cat: "Execução", ex: "Na fase de cumprimento, o devedor apresenta impugnação alegando excesso de execução." },
  { term: "Inversão do ônus da prova", def: "Atribuição do encargo de provar à parte contrária, por lei, decisão do juiz ou convenção das partes.", cat: "Provas", ex: "No CDC, o juiz pode inverter o ônus da prova em favor do consumidor hipossuficiente." },
  { term: "Julgamento antecipado do mérito", def: "Julgamento sem novas provas, quando forem desnecessárias ou em caso de revelia (art. 355 CPC).", cat: "Atos Processuais", ex: "Sendo a questão só de direito, o juiz faz julgamento antecipado, sem audiência de instrução." },
  { term: "Litispendência", def: "Fenômeno que ocorre com identidade de partes, pedido e causa de pedir entre duas ações em curso simultaneamente.", cat: "Competência", ex: "Ajuizar ação idêntica a outra em curso gera litispendência e extinção sem mérito da segunda." },
  { term: "Mediação", def: "Método consensual de solução de conflitos com auxílio de terceiro imparcial que facilita o diálogo entre as partes.", cat: "Autocomposição", ex: "No conflito de família, a mediação ajuda as partes a construírem o próprio acordo." },
  { term: "Mérito", def: "Questão substancial objeto da lide; o próprio direito em disputa que o juiz decide ao proferir sentença.", cat: "Atos Processuais", ex: "Ao decidir quem tem razão na dívida, o juiz julga o mérito da causa." },
  { term: "Ônus da prova", def: "Encargo imposto à parte de demonstrar os fatos que alega, sob pena de decisão desfavorável.", cat: "Provas", ex: "Em regra, cabe ao autor provar o fato constitutivo do seu direito (art. 373, I, CPC)." },
  { term: "Penhora", def: "Ato de constrição judicial que afeta bem do devedor à satisfação do crédito exequendo.", cat: "Execução", ex: "Para garantir a execução, o oficial procede à penhora do veículo do devedor." },
  { term: "Perícia", def: "Prova produzida por expert designado pelo juiz para analisar questão que exige conhecimento técnico especializado.", cat: "Provas", ex: "Para apurar a autenticidade da assinatura, o juiz determina perícia grafotécnica." },
  { term: "Preclusão", def: "Perda da faculdade processual pelo decurso do prazo, pela prática do ato ou incompatibilidade com ato anterior.", cat: "Prazos", ex: "Não recorrendo no prazo, a parte sofre preclusão e perde a faculdade de impugnar a decisão." },
  { term: "Reconvenção", def: "Ação proposta pelo réu, em face do autor, dentro do mesmo processo, na contestação.", cat: "Defesa", ex: "Na própria contestação, o réu reconvém cobrando do autor um crédito que possui." },
  { term: "Recurso especial (REsp)", def: "Recurso dirigido ao STJ para uniformização da interpretação da legislação federal infraconstitucional.", cat: "Recursos", ex: "Violada lei federal pela decisão do tribunal, cabe REsp ao STJ." },
  { term: "Recurso extraordinário (RE)", def: "Recurso dirigido ao STF quando a decisão contraria dispositivo da Constituição Federal.", cat: "Recursos", ex: "Contrariada a Constituição pela decisão, cabe RE ao STF com repercussão geral." },
  { term: "Réplica", def: "Manifestação do autor sobre as alegações de defesa do réu, apresentada após a contestação.", cat: "Defesa", ex: "Após a contestação com preliminares, o autor apresenta réplica para refutá-las." },
  { term: "Revelia", def: "Ausência de contestação do réu, gerando, como regra, a presunção de veracidade dos fatos alegados pelo autor.", cat: "Defesa", ex: "Não contestando no prazo, o réu torna-se revel e presumem-se verdadeiros os fatos alegados." },
  { term: "Saneamento do processo", def: "Fase em que o juiz resolve questões pendentes, delimita as provas e fixa os pontos controvertidos.", cat: "Atos Processuais", ex: "No saneamento, o juiz fixa os pontos controvertidos e defere as provas pertinentes." },
  { term: "Sentença definitiva", def: "Decisão que resolve o mérito da causa, extinguindo a fase cognitiva do processo.", cat: "Atos Processuais", ex: "A sentença definitiva julga o mérito e resolve quem tem razão." },
  { term: "Sentença terminativa", def: "Decisão que extingue o processo sem resolução do mérito.", cat: "Atos Processuais", ex: "Faltando pressuposto processual, o juiz extingue o feito por sentença terminativa, sem mérito." },
  { term: "Tutela de evidência", def: "Medida provisória concedida independentemente de urgência, quando o direito do autor for evidente.", cat: "Tutelas", ex: "Com prova documental robusta e tese firmada em repetitivo, concede-se tutela de evidência mesmo sem urgência." },
  { term: "Tutela de urgência", def: "Medida provisória concedida com fumus boni iuris e periculum in mora, podendo ser cautelar ou antecipada.", cat: "Tutelas", ex: "Havendo risco de dano e probabilidade do direito, o juiz concede tutela de urgência (art. 300 CPC)." },
];

// ═══════════════════════════════════════════════════════════════════════════
// DADOS — MÓDULO 4
// ═══════════════════════════════════════════════════════════════════════════
const M4 = [
  { term: "Absolvição sumária", def: "Absolvição antes da instrução (art. 397 CPP) ou, no júri, ao fim da 1ª fase (art. 415 CPP).", cat: "Rito do Júri", ex: "Provada causa de exclusão da ilicitude na 1ª fase do júri, o juiz profere absolvição sumária (art. 415 CPP)." },
  { term: "Ação penal privada", def: "Ação penal cujo exercício compete exclusivamente ao ofendido ou seus representantes, iniciada por queixa-crime.", cat: "Ação Penal", ex: "No crime de injúria, a vítima inicia a ação penal privada por queixa-crime." },
  { term: "Ação penal pública", def: "Ação penal de titularidade do Ministério Público, iniciada por denúncia independentemente de autorização do ofendido.", cat: "Ação Penal", ex: "No homicídio, o MP oferece denúncia: é ação penal pública incondicionada." },
  { term: "Ação penal pública condicionada", def: "Ação penal pública cujo exercício depende de representação do ofendido ou de requisição do Ministro da Justiça.", cat: "Ação Penal", ex: "Na perseguição (stalking), a ação depende de representação da vítima (art. 147-A, §3º, do Código Penal)." },
  { term: "Alegações finais", def: "Manifestação conclusiva das partes após a instrução criminal, apresentada por escrito ou oralmente em audiência.", cat: "Instrução", ex: "Encerrada a instrução, as partes apresentam alegações finais antes da sentença." },
  { term: "Arquivamento do inquérito", def: "Encerramento do inquérito sem denúncia, ordenado pelo MP e submetido ao juiz competente (art. 28 CPP; STF, ADI 6298).", cat: "Inquérito", ex: "Sem indícios de autoria, o MP ordena o arquivamento e comunica a vítima, o investigado e a autoridade policial." },
  { term: "Audiência de custódia", def: "Apresentação do preso ao juiz em até 24 horas da prisão em flagrante, para análise da legalidade e de cautelares.", cat: "Cautelares", ex: "Preso em flagrante, o investigado é apresentado ao juiz em até 24h na audiência de custódia (art. 310 do CPP e Resolução 213/2015 do CNJ)." },
  { term: "Contraditório diferido", def: "Exercício do contraditório realizado após a produção da prova, típico da fase investigatória.", cat: "Instrução", ex: "Na busca e apreensão, o contraditório é diferido: a defesa se manifesta após a diligência." },
  { term: "Denúncia", def: "Peça inaugural da ação penal pública, apresentada pelo Ministério Público ao juiz competente.", cat: "Ação Penal", ex: "O promotor ofereceu denúncia narrando o fato criminoso e apontando o acusado." },
  { term: "Exceção da verdade", def: "Defesa do réu em crimes contra a honra, que demonstra ser verídica a imputação que lhe é feita.", cat: "Instrução", ex: "Acusado de calúnia, o réu opõe exceção da verdade para provar que a imputação é verdadeira." },
  { term: "Fiança", def: "Garantia prestada para obter liberdade provisória, arbitrada pelo delegado ou pelo juiz.", cat: "Cautelares", ex: "Em crime com pena máxima de até 4 anos, o próprio delegado pode arbitrar a fiança (art. 322 CPP)." },
  { term: "Habeas corpus preventivo", def: "Habeas corpus impetrado antes da prisão, para evitar ameaça à liberdade de locomoção (salvo-conduto).", cat: "Remédios", ex: "Sob ameaça de prisão ilegal iminente, o cidadão obtém salvo-conduto por HC preventivo." },
  { term: "Habeas corpus repressivo", def: "Habeas corpus impetrado após a prisão, para fazer cessar coação ilegal à liberdade de locomoção.", cat: "Remédios", ex: "Já preso ilegalmente, impetra-se HC repressivo para cessar a coação." },
  { term: "Impronúncia", def: "Decisão que encerra a primeira fase do júri quando não há indícios suficientes de autoria ou materialidade.", cat: "Rito do Júri", ex: "Sem indícios suficientes de autoria, o juiz profere impronúncia ao fim da 1ª fase do júri." },
  { term: "Indiciamento", def: "Ato formal do delegado de polícia que aponta o investigado como provável autor da infração penal.", cat: "Inquérito", ex: "Concluída a investigação, o delegado formaliza o indiciamento do suspeito." },
  { term: "Inquérito policial", def: "Procedimento administrativo inquisitorial instaurado pela autoridade policial para apurar autoria e materialidade.", cat: "Inquérito", ex: "A polícia instaura inquérito para apurar autoria e materialidade do furto." },
  { term: "Instrução criminal", def: "Fase processual destinada à produção de provas, com oitiva de testemunhas, perícias e depoimentos.", cat: "Instrução", ex: "Na instrução criminal, ouvem-se vítima, testemunhas e interroga-se o réu." },
  { term: "Interrogatório", def: "Ato em que o acusado é ouvido pelo juiz sobre sua pessoa e os fatos que lhe são imputados; meio de defesa.", cat: "Instrução", ex: "O interrogatório é o último ato da instrução e funciona como meio de defesa do acusado." },
  { term: "Julgamento em plenário", def: "Fase do tribunal do júri em que os jurados decidem sobre a culpa do réu por quesitos, em votação secreta.", cat: "Rito do Júri", ex: "No júri, os 7 jurados decidem em plenário, por votação secreta, sobre a culpa do réu." },
  { term: "Júri popular", def: "Julga os crimes dolosos contra a vida: o Tribunal do Júri reúne um juiz e 25 jurados, dos quais 7 formam o Conselho de Sentença.", cat: "Rito do Júri", ex: "Crime doloso contra a vida é julgado pelo júri popular, composto por jurados leigos." },
  { term: "Liberdade provisória", def: "Medida que substitui a prisão cautelar, podendo ser com ou sem fiança, mediante condições impostas pelo juiz.", cat: "Cautelares", ex: "Sem motivo para a prisão preventiva, concede-se liberdade provisória, com ou sem fiança." },
  { term: "Medidas cautelares diversas da prisão", def: "Alternativas à prisão preventiva previstas no art. 319 do CPP, como monitoramento eletrônico e proibição de frequentar lugares.", cat: "Cautelares", ex: "Em vez de prender, o juiz aplica monitoramento eletrônico (medida cautelar diversa — art. 319 CPP)." },
  { term: "Ministério Público", def: "Instituição permanente que exerce a titularidade da ação penal pública e fiscaliza a lei (art. 127, CF).", cat: "Ação Penal", ex: "O Ministério Público é o titular privativo da ação penal pública (art. 129, I, CF)." },
  { term: "Ne bis in idem", def: "Princípio que veda que o mesmo fato seja julgado duas vezes pelo mesmo sistema jurídico.", cat: "Instrução", ex: "O ne bis in idem impede que alguém seja processado duas vezes pelo mesmo fato." },
  { term: "Nulidade processual penal", def: "Invalidade de ato praticado sem a forma essencial, com prejuízo à acusação ou à defesa (art. 563 CPP).", cat: "Nulidades", ex: "Réu sem defensor em audiência gera nulidade por cerceamento de defesa." },
  { term: "Prisão em flagrante", def: "Prisão realizada no momento da prática do crime ou logo após, sem necessidade de mandado judicial.", cat: "Cautelares", ex: "Surpreendido cometendo o roubo, o agente é preso em flagrante, sem mandado." },
  { term: "Prisão temporária", def: "Prisão cautelar de prazo certo cabível durante o inquérito em crimes graves para viabilizar a investigação (Lei 7.960/89).", cat: "Cautelares", ex: "Durante a investigação de crime hediondo, decreta-se prisão temporária por prazo certo (Lei 7.960/89)." },
  { term: "Progressão de regime", def: "Passagem do condenado de regime mais rigoroso para mais brando, após cumprimento de fração da pena.", cat: "Execução Penal", ex: "Cumprida a fração legal da pena com bom comportamento, o condenado obtém progressão de regime." },
  { term: "Pronúncia", def: "Decisão que encerra a primeira fase do júri e remete o réu a julgamento pelo Tribunal do Júri.", cat: "Rito do Júri", ex: "Havendo indícios de autoria e prova da materialidade, o juiz pronuncia o réu e o envia ao júri." },
  { term: "Queixa-crime", def: "Peça inaugural da ação penal privada, apresentada pelo ofendido ou seu representante legal.", cat: "Ação Penal", ex: "Na ação penal privada, a vítima inicia o processo por queixa-crime." },
  { term: "Recurso em sentido estrito (RESE)", def: "Recurso cabível nas hipóteses do art. 581 do CPP contra certas decisões do juízo criminal.", cat: "Ação Penal", ex: "Contra a decisão de pronúncia, a defesa interpõe recurso em sentido estrito (art. 581, IV, CPP)." },
  { term: "Relaxamento de prisão", def: "Decisão que decreta a ilegalidade da prisão em flagrante ou preventiva e determina a soltura do preso.", cat: "Cautelares", ex: "Constatada ilegalidade no flagrante, o juiz determina o relaxamento da prisão." },
  { term: "Resposta à acusação", def: "Peça de defesa apresentada pelo réu antes da audiência de instrução, na qual pode arguir preliminares e juntar provas.", cat: "Instrução", ex: "Citado, o réu apresenta resposta à acusação, podendo arguir preliminares e arrolar testemunhas." },
  { term: "Revisão criminal", def: "Ação de impugnação de sentença penal condenatória transitada em julgado, somente em favor do réu (pro reo).", cat: "Ação Penal", ex: "Surgindo prova nova da inocência, cabe revisão criminal mesmo após o trânsito em julgado (só pro reo)." },
  { term: "Sigilo do inquérito", def: "Possibilidade de decretação de sigilo das peças do inquérito policial para preservar a investigação.", cat: "Inquérito", ex: "Para não frustrar a investigação, decreta-se sigilo do inquérito." },
  { term: "Sursis", def: "Suspensão condicional da pena privativa de liberdade de curta duração, mediante cumprimento de condições impostas pelo juiz.", cat: "Execução Penal", ex: "Condenado a pena curta, o réu obtém sursis e cumpre condições em liberdade." },
  { term: "Transação penal", def: "Instituto despenalizador que permite acordo entre MP e autor de infração de menor potencial ofensivo, evitando a ação penal.", cat: "JECRIM", ex: "Em infração de menor potencial, o MP propõe transação penal no JECRIM, evitando o processo." },
  { term: "Tribunal do Júri", def: "Órgão constitucional composto por jurados leigos, competente para crimes dolosos contra a vida (art. 5º, XXXVIII, CF).", cat: "Rito do Júri", ex: "O Tribunal do Júri julga crimes dolosos contra a vida (art. 5º, XXXVIII, CF)." },
  { term: "Verdade real", def: "Princípio do processo penal que impõe ao juiz o dever de buscar a verdade dos fatos independentemente das alegações das partes.", cat: "Instrução", ex: "No processo penal, o juiz busca a verdade real e pode determinar prova de ofício." },
];

// DADOS — MÓDULO 5
const M5 = [
  { term: "Abolitio criminis", def: "Lei nova que deixa de considerar o fato como crime (art. 2º do CP).", cat: "Lei Penal", ex: "Com a revogação do crime de adultério em 2005, cessaram os efeitos penais das condenações." },
  { term: "Anterioridade penal", def: "Não há crime sem lei anterior que o defina, nem pena sem prévia cominação legal (art. 1º do CP).", cat: "Princípios", ex: "Conduta criminalizada hoje não pode punir quem a praticou ontem." },
  { term: "Antijuridicidade (ilicitude)", def: "Contrariedade da conduta ao ordenamento jurídico.", cat: "Teoria do Crime", ex: "Quem fere o agressor para se defender pratica fato típico, mas não ilícito." },
  { term: "Arrependimento eficaz", def: "O agente, após a execução, impede que o resultado aconteça e responde só pelos atos praticados (art. 15 do CP).", cat: "Iter Criminis", ex: "Depois de envenenar a vítima, o autor dá o antídoto e evita a morte." },
  { term: "Arrependimento posterior", def: "Reparação do dano ou restituição da coisa, até o recebimento da denúncia, em crime sem violência ou grave ameaça; reduz a pena de 1/3 a 2/3 (art. 16 do CP).", cat: "Iter Criminis", ex: "Antes de a denúncia ser recebida, o autor do furto devolve o bem." },
  { term: "Circunstâncias agravantes", def: "Fatores legais que aumentam a pena na segunda fase da dosimetria (art. 61 do CP).", cat: "Penas", ex: "A reincidência é circunstância agravante." },
  { term: "Circunstâncias atenuantes", def: "Fatores que reduzem a pena na segunda fase da dosimetria (art. 65 do CP).", cat: "Penas", ex: "A confissão espontânea atenua a pena." },
  { term: "Coação moral irresistível", def: "Ameaça que não se pode razoavelmente enfrentar; exclui a culpabilidade e responde o coator (art. 22 do CP).", cat: "Culpabilidade", ex: "O gerente abre o cofre porque criminosos mantêm sua família refém." },
  { term: "Concurso de pessoas", def: "Participação de duas ou mais pessoas no mesmo crime (art. 29 do CP).", cat: "Concurso", ex: "Um agente vigia a rua enquanto o outro furta a casa." },
  { term: "Concurso formal", def: "Uma só conduta que produz dois ou mais crimes (art. 70 do CP).", cat: "Concurso", ex: "Em uma única manobra culposa, o motorista fere três pessoas." },
  { term: "Concurso material", def: "Duas ou mais condutas que produzem dois ou mais crimes, com soma das penas (art. 69 do CP).", cat: "Concurso", ex: "O agente furta um carro e, dias depois, comete um estelionato." },
  { term: "Consumação", def: "Momento em que o crime reúne todos os elementos de sua definição legal (art. 14, I, do CP).", cat: "Iter Criminis", ex: "O homicídio se consuma com a morte da vítima." },
  { term: "Crime continuado", def: "Crimes da mesma espécie, em condições semelhantes, tratados como continuação do primeiro (art. 71 do CP).", cat: "Concurso", ex: "O caixa desvia pequenas quantias, do mesmo modo, por vários dias seguidos." },
  { term: "Crime culposo", def: "Resultado causado por imprudência, negligência ou imperícia (art. 18, II, do CP).", cat: "Teoria do Crime", ex: "Dirigir distraído e atropelar alguém sem querer." },
  { term: "Crime doloso", def: "O agente quer o resultado ou assume o risco de produzi-lo (art. 18, I, do CP).", cat: "Teoria do Crime", ex: "Atirar em alguém para matar é agir com dolo direto." },
  { term: "Crime impossível", def: "Não há tentativa punível quando o meio é ineficaz ou o objeto é impróprio (art. 17 do CP).", cat: "Iter Criminis", ex: "Atirar para matar em quem já estava morto." },
  { term: "Culpabilidade", def: "Juízo de reprovação sobre o autor do fato típico e ilícito.", cat: "Culpabilidade", ex: "O menor de 18 anos é inimputável e segue a legislação especial (ECA)." },
  { term: "Desistência voluntária", def: "O agente desiste, por vontade própria, de prosseguir na execução e responde só pelos atos praticados (art. 15 do CP).", cat: "Iter Criminis", ex: "Podendo disparar outra vez, o autor decide parar e vai embora." },
  { term: "Dolo eventual", def: "O agente não quer diretamente o resultado, mas assume o risco de produzi-lo.", cat: "Teoria do Crime", ex: "Atirar em direção a uma multidão aceitando que alguém morra." },
  { term: "Dosimetria da pena", def: "Cálculo da pena em três fases: pena-base, agravantes e atenuantes, e causas de aumento e diminuição (art. 68 do CP).", cat: "Penas", ex: "O juiz fixa a pena-base e só depois considera a confissão." },
  { term: "Erro de proibição", def: "Erro sobre a ilicitude do fato: se inevitável, isenta de pena; se evitável, reduz (art. 21 do CP).", cat: "Culpabilidade", ex: "A pessoa sabe o que faz, mas acredita sinceramente que a lei permite." },
  { term: "Erro de tipo", def: "Erro sobre elemento do tipo penal; exclui o dolo, mas permite a punição por culpa, se prevista (art. 20 do CP).", cat: "Teoria do Crime", ex: "Levar a mochila alheia acreditando ser a própria." },
  { term: "Estado de necessidade", def: "Sacrifício de um bem para salvar outro de perigo atual, não provocado voluntariamente e inevitável de outro modo (art. 24 do CP).", cat: "Ilicitude", ex: "Arrombar uma porta para salvar uma criança de um incêndio." },
  { term: "Estrito cumprimento do dever legal", def: "Conduta típica praticada por imposição da lei (art. 23, III, do CP).", cat: "Ilicitude", ex: "O policial que prende em flagrante, nos limites da lei, não comete crime." },
  { term: "Exercício regular de direito", def: "Conduta autorizada pelo ordenamento jurídico (art. 23, III, do CP).", cat: "Ilicitude", ex: "A lesão leve decorrente de uma luta esportiva dentro das regras." },
  { term: "Extinção da punibilidade", def: "Perda do poder do Estado de punir, nas hipóteses como morte, anistia e prescrição (art. 107 do CP).", cat: "Punibilidade", ex: "A morte do acusado extingue a punibilidade." },
  { term: "Fato típico", def: "Fato que se ajusta à descrição legal de um crime: conduta, resultado, nexo causal e tipicidade, conforme o caso.", cat: "Teoria do Crime", ex: "Subtrair coisa alheia móvel para si corresponde ao tipo de furto (art. 155)." },
  { term: "Imputabilidade", def: "Capacidade de entender o caráter ilícito do fato e de se determinar por esse entendimento (art. 26 do CP).", cat: "Culpabilidade", ex: "A embriaguez voluntária não exclui a imputabilidade (art. 28, II)." },
  { term: "Iter criminis", def: "Caminho do crime: cogitação, preparação, execução e consumação.", cat: "Iter Criminis", ex: "Apenas pensar em cometer um crime não é punível." },
  { term: "Legítima defesa", def: "Uso moderado dos meios necessários para repelir agressão injusta, atual ou iminente (art. 25 do CP).", cat: "Ilicitude", ex: "A vítima empurra o agressor que avançava para feri-la." },
  { term: "Medida de segurança", def: "Sanção aplicada ao inimputável ou semi-imputável perigoso, como internação ou tratamento ambulatorial (art. 96 do CP).", cat: "Penas", ex: "Absolvido por doença mental, o réu é submetido a tratamento." },
  { term: "Nexo causal", def: "Ligação entre a conduta e o resultado (art. 13 do CP).", cat: "Teoria do Crime", ex: "A morte precisa decorrer do disparo para se falar em homicídio consumado." },
  { term: "Novatio legis in mellius", def: "Lei nova mais benéfica, que retroage mesmo após o trânsito em julgado (art. 2º, parágrafo único, do CP).", cat: "Lei Penal", ex: "A lei que reduz a pena de um crime alcança o condenado." },
  { term: "Pena privativa de liberdade", def: "Reclusão ou detenção, cumpridas em regime fechado, semiaberto ou aberto (art. 33 do CP).", cat: "Penas", ex: "O tempo de cumprimento não pode superar 40 anos (art. 75 do CP)." },
  { term: "Penas restritivas de direitos", def: "Sanções que substituem a prisão, como prestação de serviços à comunidade e prestação pecuniária (arts. 43 e 44 do CP).", cat: "Penas", ex: "Condenado por crime sem violência a 3 anos, sem reincidência e com circunstâncias favoráveis, presta serviços à comunidade." },
  { term: "Princípio da insignificância", def: "Afasta a tipicidade material de lesões irrelevantes ao bem protegido.", cat: "Princípios", ex: "O STF exige mínima ofensividade, ausência de periculosidade, reduzido grau de reprovação e lesão inexpressiva." },
  { term: "Reincidência", def: "Novo crime cometido depois do trânsito em julgado de condenação por crime anterior (art. 63 do CP).", cat: "Penas", ex: "Passados mais de 5 anos do fim da pena, a condenação anterior não gera reincidência (art. 64, I)." },
  { term: "Tentativa", def: "Iniciada a execução, o crime não se consuma por circunstâncias alheias à vontade do agente (art. 14, II, do CP).", cat: "Iter Criminis", ex: "O disparo erra o alvo porque um terceiro segura o braço do autor." },
  { term: "Tipicidade", def: "Adequação da conduta ao modelo descrito na lei penal.", cat: "Teoria do Crime", ex: "Sem lei que descreva a conduta, não há tipicidade." },
  { term: "Ultratividade da lei penal", def: "A lei revogada, se mais benéfica, continua a reger os fatos praticados em sua vigência.", cat: "Lei Penal", ex: "Lei posterior mais severa não alcança o crime cometido antes dela." },
];

// DADOS — MÓDULO 6
const M6 = [
  { term: "Abuso de direito", def: "Exercício de um direito que excede os limites do fim econômico ou social, da boa-fé ou dos bons costumes (art. 187 do CC).", cat: "Ato Ilícito", ex: "Erguer um muro sem utilidade só para tirar a luz do vizinho." },
  { term: "Alimentos", def: "Prestações necessárias para que parentes, cônjuges ou companheiros vivam de modo compatível com sua condição (art. 1.694 do CC).", cat: "Família", ex: "O pai paga alimentos ao filho menor, conforme a necessidade do filho e a possibilidade do pai." },
  { term: "Arras (sinal)", def: "Quantia ou bem entregue na celebração do contrato para confirmá-lo ou para compensar a desistência (arts. 417 a 420 do CC).", cat: "Obrigações", ex: "O comprador dá sinal na reserva de um imóvel." },
  { term: "Ato ilícito", def: "Ação ou omissão voluntária, negligência ou imprudência que viola direito e causa dano a outrem (art. 186 do CC).", cat: "Ato Ilícito", ex: "Avançar o sinal vermelho e danificar o carro alheio." },
  { term: "Ausência", def: "Desaparecimento de alguém do domicílio sem notícia e sem representante, declarado pelo juiz (art. 22 do CC).", cat: "Pessoas", ex: "Declarada a ausência, o juiz nomeia curador para cuidar dos bens." },
  { term: "Bem fungível", def: "Móvel que pode ser substituído por outro da mesma espécie, qualidade e quantidade (art. 85 do CC).", cat: "Bens", ex: "Dinheiro e sacas de arroz de mesmo tipo." },
  { term: "Boa-fé objetiva", def: "Padrão de lealdade e honestidade exigido dos contratantes (art. 422 do CC).", cat: "Contratos", ex: "A parte deve informar um problema relevante que conhece antes de fechar o negócio." },
  { term: "Capacidade civil", def: "Aptidão para exercer pessoalmente os atos da vida civil; plena, em regra, aos 18 anos (art. 5º do CC).", cat: "Pessoas", ex: "Aos 18 anos, a pessoa pode assinar contratos sem assistência." },
  { term: "Cláusula penal", def: "Multa estipulada para o caso de descumprimento ou atraso da obrigação (arts. 408 a 416 do CC).", cat: "Obrigações", ex: "O contrato prevê multa de 10% por atraso na entrega." },
  { term: "Comodato", def: "Empréstimo gratuito de coisa não fungível (art. 579 do CC).", cat: "Contratos", ex: "Emprestar um apartamento a um parente, sem cobrar aluguel." },
  { term: "Compensação", def: "Extinção de dívidas, até onde se compensarem, entre pessoas que são credora e devedora uma da outra (art. 368 do CC).", cat: "Obrigações", ex: "A deve 100 a B, que deve 70 a A; resta a A pagar 30." },
  { term: "Dano moral", def: "Lesão a direitos da personalidade, como honra, imagem e dignidade.", cat: "Responsabilidade Civil", ex: "A inscrição indevida em cadastro de inadimplentes pode gerar dano moral." },
  { term: "Direitos da personalidade", def: "Direitos inerentes à pessoa, em regra intransmissíveis e irrenunciáveis (art. 11 do CC).", cat: "Pessoas", ex: "Nome, imagem, honra e vida privada." },
  { term: "Doação", def: "Contrato em que alguém, por liberalidade, transfere bens ou vantagens a outra pessoa (art. 538 do CC).", cat: "Contratos", ex: "A avó transfere um veículo ao neto sem nada receber." },
  { term: "Dolo civil", def: "Artifício usado para induzir alguém a erro na celebração do negócio; torna-o anulável quando é a sua causa (art. 145 do CC).", cat: "Negócio Jurídico", ex: "O vendedor adultera o hodômetro para convencer o comprador." },
  { term: "Domicílio", def: "Lugar onde a pessoa estabelece residência com ânimo definitivo (art. 70 do CC).", cat: "Pessoas", ex: "Quem mora em Teresina com intenção de permanecer tem ali seu domicílio." },
  { term: "Emancipação", def: "Antecipação da capacidade civil plena ao menor, nas hipóteses legais (art. 5º, parágrafo único, do CC).", cat: "Pessoas", ex: "O casamento do menor emancipa." },
  { term: "Estado de perigo", def: "Assunção de obrigação excessivamente onerosa para salvar a si ou a familiar de grave dano conhecido pela outra parte (art. 156 do CC).", cat: "Negócio Jurídico", ex: "Assinar cheque exorbitante para conseguir internação urgente do filho." },
  { term: "Evicção", def: "Perda da coisa adquirida por decisão ou ato que reconhece direito anterior de terceiro (arts. 447 a 457 do CC).", cat: "Contratos", ex: "O comprador perde o carro porque ele havia sido furtado." },
  { term: "Fraude contra credores", def: "Transmissão de bens ou perdão de dívidas pelo devedor insolvente, em prejuízo dos credores (art. 158 do CC).", cat: "Negócio Jurídico", ex: "O devedor doa o único imóvel para escapar da cobrança." },
  { term: "Herdeiros necessários", def: "Descendentes, ascendentes e cônjuge, a quem pertence de pleno direito a metade da herança (arts. 1.845 e 1.846 do CC).", cat: "Sucessões", ex: "Quem tem filhos só pode dispor por testamento da metade dos bens." },
  { term: "Hipoteca", def: "Garantia real que recai em regra sobre imóvel, que continua na posse do devedor (art. 1.473 do CC).", cat: "Direitos Reais", ex: "A casa é hipotecada para garantir um empréstimo." },
  { term: "Inventário", def: "Procedimento para apurar os bens, direitos e dívidas do falecido e viabilizar a partilha.", cat: "Sucessões", ex: "Com herdeiros maiores e de acordo, o inventário pode ser feito em cartório." },
  { term: "Legítima", def: "Metade da herança reservada por lei aos herdeiros necessários (art. 1.846 do CC).", cat: "Sucessões", ex: "O testamento não pode invadir a legítima dos filhos." },
  { term: "Lesão", def: "Obrigação manifestamente desproporcional assumida por premente necessidade ou inexperiência (art. 157 do CC).", cat: "Negócio Jurídico", ex: "Vender um imóvel por fração do valor por urgência extrema de dinheiro." },
  { term: "Mora", def: "Atraso ou cumprimento em tempo, lugar ou forma diferentes do devido (art. 394 do CC).", cat: "Obrigações", ex: "O devedor que não paga no vencimento está em mora." },
  { term: "Mútuo", def: "Empréstimo de coisa fungível, a ser restituída em igual gênero, qualidade e quantidade (art. 586 do CC).", cat: "Contratos", ex: "O empréstimo de dinheiro é um mútuo." },
  { term: "Nascituro", def: "Ser já concebido e ainda não nascido, cujos direitos a lei resguarda (art. 2º do CC).", cat: "Pessoas", ex: "O nascituro pode receber doação, aceita por seu representante." },
  { term: "Novação", def: "Criação de nova dívida para extinguir e substituir a anterior (art. 360 do CC).", cat: "Obrigações", ex: "Credor e devedor trocam a dívida antiga por um novo contrato, com intenção de substituí-la." },
  { term: "Personalidade civil", def: "Aptidão para ser titular de direitos e deveres; começa do nascimento com vida (art. 2º do CC).", cat: "Pessoas", ex: "O recém-nascido que respira adquire personalidade, ainda que viva poucos minutos." },
  { term: "Posse", def: "Exercício, pleno ou não, de algum dos poderes inerentes à propriedade (art. 1.196 do CC).", cat: "Direitos Reais", ex: "O inquilino tem a posse direta do imóvel alugado." },
  { term: "Propriedade", def: "Direito de usar, gozar e dispor da coisa e reavê-la de quem injustamente a possua (art. 1.228 do CC).", cat: "Direitos Reais", ex: "O dono pode vender, alugar ou reivindicar o bem." },
  { term: "Responsabilidade objetiva", def: "Dever de indenizar independentemente de culpa, nos casos previstos em lei ou em atividade de risco (art. 927, parágrafo único, do CC).", cat: "Responsabilidade Civil", ex: "Empresa de atividade perigosa responde pelo dano mesmo sem culpa provada." },
  { term: "Saisine", def: "Transmissão imediata da herança aos herdeiros no momento da morte (art. 1.784 do CC).", cat: "Sucessões", ex: "Os herdeiros adquirem a herança antes mesmo do inventário." },
  { term: "Simulação", def: "Declaração enganosa que aparenta negócio diverso do realmente querido; gera nulidade (art. 167 do CC).", cat: "Negócio Jurídico", ex: "Registrar como venda o que na verdade é doação." },
  { term: "Solidariedade", def: "Há mais de um credor ou devedor, cada um com direito ou obrigação à dívida toda; não se presume (arts. 264 e 265 do CC).", cat: "Obrigações", ex: "O credor pode cobrar o total de qualquer um dos devedores solidários." },
  { term: "Tradição", def: "Entrega da coisa móvel, pela qual se transfere a propriedade nos negócios entre vivos (art. 1.267 do CC).", cat: "Direitos Reais", ex: "Na venda de um notebook, a propriedade passa com a entrega." },
  { term: "União estável", def: "Convivência pública, contínua e duradoura com objetivo de constituir família (art. 1.723 do CC).", cat: "Família", ex: "O casal que vive como família há anos, mesmo sem casar." },
  { term: "Usucapião", def: "Aquisição da propriedade pela posse prolongada, preenchidos os requisitos legais (arts. 1.238 e seguintes do CC).", cat: "Direitos Reais", ex: "Na usucapião extraordinária, a regra é a posse por 15 anos, sem interrupção nem oposição." },
  { term: "Vício redibitório", def: "Defeito oculto que torna a coisa imprópria ao uso ou lhe diminui o valor (art. 441 do CC).", cat: "Contratos", ex: "Motor com defeito escondido descoberto depois da compra." },
];

// DADOS — MÓDULO 7
const M7 = [
  { term: "Alíquota", def: "Percentual ou valor aplicado à base de cálculo para apurar o tributo.", cat: "Obrigação", ex: "Alíquota de 1% sobre o valor venal." },
  { term: "Anistia fiscal", def: "Perdão legal de infrações tributárias, com exclusão das penalidades (arts. 180 a 182 do CTN).", cat: "Crédito Tributário", ex: "Lei dispensa multas por atraso, mantendo o tributo." },
  { term: "Anterioridade anual", def: "Veda cobrar tributo no mesmo exercício em que publicada a lei que o instituiu ou aumentou, salvo exceções constitucionais (art. 150, III, b, CF).", cat: "Princípios", ex: "Aumento publicado em maio só vale, em regra, no ano seguinte." },
  { term: "Anterioridade nonagesimal", def: "Exige intervalo de 90 dias entre a publicação da lei e a cobrança, salvo exceções (art. 150, III, c, CF).", cat: "Princípios", ex: "Lei publicada em 20 de dezembro que aumenta tributo aguarda os 90 dias." },
  { term: "Base de cálculo", def: "Grandeza sobre a qual se aplica a alíquota.", cat: "Obrigação", ex: "O valor venal do imóvel no IPTU." },
  { term: "Capacidade contributiva", def: "Graduação dos impostos conforme a capacidade econômica, sempre que possível (art. 145, §1º, CF).", cat: "Princípios", ex: "Alíquotas maiores para rendas maiores." },
  { term: "CBS", def: "Contribuição sobre Bens e Serviços, federal, que substitui PIS e Cofins (EC 132/2023; LC 214/2025).", cat: "Reforma Tributária", ex: "A cobrança plena começa em 2027." },
  { term: "Certidão de Dívida Ativa (CDA)", def: "Título que comprova a inscrição e goza de presunção relativa de certeza e liquidez (art. 204 do CTN).", cat: "Cobrança", ex: "A CDA instrui a execução fiscal." },
  { term: "Competência tributária", def: "Poder conferido pela Constituição aos entes para instituir tributos.", cat: "Conceitos", ex: "Cabe ao Município instituir o IPTU." },
  { term: "Contribuição de melhoria", def: "Tributo cobrado em razão de valorização imobiliária decorrente de obra pública (art. 145, III, CF).", cat: "Espécies", ex: "A pavimentação valoriza os imóveis da rua." },
  { term: "Contribuições especiais", def: "Tributos com destinação específica, como as sociais e as de intervenção no domínio econômico (art. 149, CF).", cat: "Espécies", ex: "Contribuições que custeiam a seguridade social." },
  { term: "Decadência tributária", def: "Perda do direito de lançar, em regra após 5 anos (art. 173 do CTN).", cat: "Crédito Tributário", ex: "O Fisco não lança a tempo e perde o direito." },
  { term: "Denúncia espontânea", def: "Confissão da infração antes de qualquer fiscalização, com pagamento do tributo e juros, que afasta a responsabilidade (art. 138 do CTN).", cat: "Responsabilidade", ex: "Empresa descobre o erro e paga antes de ser fiscalizada." },
  { term: "Dívida ativa", def: "Crédito não pago no prazo e regularmente inscrito (art. 201 do CTN).", cat: "Cobrança", ex: "O débito de IPTU é inscrito em dívida ativa." },
  { term: "Elisão fiscal", def: "Economia de tributo por meios lícitos.", cat: "Fiscalização", ex: "Escolher o regime tributário mais vantajoso permitido em lei." },
  { term: "Empréstimo compulsório", def: "Tributo restituível, instituído pela União por lei complementar nos casos do art. 148 da CF.", cat: "Espécies", ex: "Criação para atender despesa extraordinária de calamidade pública." },
  { term: "Evasão fiscal", def: "Redução ou não pagamento de tributo por meios ilícitos.", cat: "Fiscalização", ex: "Vender sem nota fiscal para ocultar receita." },
  { term: "Execução fiscal", def: "Ação de cobrança judicial da dívida ativa (Lei 6.830/80).", cat: "Cobrança", ex: "O Município executa o contribuinte inadimplente." },
  { term: "Extinção do crédito tributário", def: "Desaparecimento do crédito, por pagamento, compensação, decadência e outras causas do art. 156 do CTN.", cat: "Crédito Tributário", ex: "O pagamento integral extingue o crédito." },
  { term: "Fato gerador", def: "Situação definida em lei como necessária e suficiente para surgir a obrigação (art. 114 do CTN).", cat: "Obrigação", ex: "Ser proprietário de imóvel urbano gera o IPTU." },
  { term: "IBS", def: "Imposto sobre Bens e Serviços, de competência compartilhada de Estados, DF e Municípios, que substituirá ICMS e ISS (EC 132/2023).", cat: "Reforma Tributária", ex: "A transição gradual vai até 2032, com extinção de ICMS e ISS em 2033." },
  { term: "Imposto", def: "Tributo cujo fato gerador independe de atividade estatal específica relativa ao contribuinte (art. 16 do CTN).", cat: "Espécies", ex: "O imposto de renda é devido sem contraprestação direta." },
  { term: "Imposto Seletivo", def: "Imposto federal sobre bens e serviços prejudiciais à saúde ou ao meio ambiente (art. 153, VIII, CF).", cat: "Reforma Tributária", ex: "Incide, por exemplo, sobre produtos fumígenos e bebidas alcoólicas." },
  { term: "Imunidade tributária", def: "Limitação constitucional que impede a tributação de certas pessoas, bens ou situações.", cat: "Limitações", ex: "Livros, jornais e periódicos são imunes a impostos (art. 150, VI, d, CF)." },
  { term: "Isenção", def: "Dispensa legal do pagamento, classificada pelo CTN como exclusão do crédito (art. 175, I).", cat: "Crédito Tributário", ex: "Lei municipal isenta de IPTU imóvel de pequeno valor." },
  { term: "Lançamento", def: "Procedimento administrativo que constitui o crédito tributário (art. 142 do CTN).", cat: "Crédito Tributário", ex: "O carnê do IPTU decorre de lançamento de ofício." },
  { term: "Lançamento por homologação", def: "O sujeito passivo antecipa o pagamento, sujeito a posterior confirmação do Fisco (art. 150 do CTN).", cat: "Crédito Tributário", ex: "O contribuinte apura e paga, e o Fisco tem prazo para conferir." },
  { term: "Legalidade tributária", def: "Vedação de exigir ou aumentar tributo sem lei que o estabeleça (art. 150, I, CF).", cat: "Princípios", ex: "Um decreto não pode criar taxa nova." },
  { term: "Obrigação acessória", def: "Dever de fazer ou não fazer no interesse da arrecadação ou fiscalização (art. 113, §2º, do CTN).", cat: "Obrigação", ex: "Emitir nota fiscal." },
  { term: "Prescrição tributária", def: "Perda do direito de cobrar judicialmente, 5 anos após a constituição definitiva (art. 174 do CTN).", cat: "Crédito Tributário", ex: "Crédito constituído e não executado no prazo prescreve." },
  { term: "Remissão", def: "Perdão legal do crédito tributário, que o extingue (art. 172 do CTN).", cat: "Crédito Tributário", ex: "Lei perdoa débitos de valor muito baixo." },
  { term: "Responsabilidade por sucessão", def: "Transferência do dever tributário ao sucessor (arts. 129 a 133 do CTN).", cat: "Responsabilidade", ex: "O comprador do imóvel responde, em regra, por IPTU atrasado." },
  { term: "Split payment", def: "Separação do IBS e da CBS no momento da liquidação financeira da operação (LC 214/2025).", cat: "Reforma Tributária", ex: "No pagamento eletrônico, a parcela do tributo segue direto ao Fisco." },
  { term: "Substituição tributária", def: "Atribuição legal a um terceiro do dever de recolher o tributo devido por outro, inclusive de fato futuro (art. 150, §7º, CF).", cat: "Obrigação", ex: "A indústria recolhe o imposto das vendas seguintes." },
  { term: "Sujeito ativo", def: "Pessoa jurídica de direito público com competência para exigir o tributo (art. 119 do CTN).", cat: "Obrigação", ex: "O Estado é sujeito ativo do IPVA." },
  { term: "Sujeito passivo", def: "Contribuinte ou responsável obrigado ao pagamento (art. 121 do CTN).", cat: "Obrigação", ex: "O proprietário do veículo é contribuinte do IPVA." },
  { term: "Suspensão da exigibilidade", def: "Impede temporariamente a cobrança, nas hipóteses do art. 151 do CTN.", cat: "Crédito Tributário", ex: "O depósito do montante integral suspende a cobrança." },
  { term: "Taxa", def: "Tributo cobrado pelo poder de polícia ou por serviço público específico e divisível (art. 145, II, CF).", cat: "Espécies", ex: "A taxa de licenciamento de um estabelecimento." },
  { term: "Tributo", def: "Prestação pecuniária compulsória que não constitui sanção de ato ilícito, instituída em lei e cobrada por atividade vinculada (art. 3º do CTN).", cat: "Conceitos", ex: "O IPTU é tributo; a multa de trânsito não é." },
  { term: "Vedação ao confisco", def: "Proíbe tributo com efeito de confisco (art. 150, IV, CF).", cat: "Princípios", ex: "Uma cobrança que consuma quase todo o bem pode ser invalidada." },
];

// DADOS — MÓDULO 8
const M8 = [
  { term: "Acordo coletivo", def: "Acordo entre o sindicato dos empregados e uma ou mais empresas (art. 611, §1º, da CLT).", cat: "Direito Coletivo", ex: "Uma empresa ajusta com o sindicato a compensação de jornada." },
  { term: "Adicional de insalubridade", def: "Acréscimo de 10%, 20% ou 40% pela exposição a agentes nocivos à saúde (art. 192 da CLT).", cat: "Remuneração", ex: "Trabalho com ruído acima dos limites de tolerância." },
  { term: "Adicional de periculosidade", def: "Acréscimo de 30% sobre o salário básico pelo trabalho em atividade perigosa (art. 193 da CLT).", cat: "Remuneração", ex: "Frentista exposto a inflamáveis." },
  { term: "Adicional noturno", def: "Acréscimo pelo trabalho noturno; no meio urbano, das 22h às 5h, de ao menos 20% (art. 73 da CLT).", cat: "Remuneração", ex: "O vigia noturno recebe o adicional." },
  { term: "Aviso prévio", def: "Comunicação antecipada do fim do contrato, de 30 dias, com acréscimo por tempo de serviço até 90 (Lei 12.506/2011).", cat: "Rescisão", ex: "Na dispensa, soma-se 3 dias por ano de serviço." },
  { term: "Banco de horas", def: "Sistema de compensação das horas excedentes com folgas (art. 59 da CLT).", cat: "Jornada", ex: "Horas a mais em um mês viram folga depois." },
  { term: "Contrato de experiência", def: "Contrato a prazo de no máximo 90 dias para avaliação (art. 445, parágrafo único, da CLT).", cat: "Contrato", ex: "Contrato de 45 dias prorrogado uma vez por mais 45." },
  { term: "Contrato intermitente", def: "Prestação de serviços com alternância de períodos de atividade e inatividade (art. 443, §3º, da CLT).", cat: "Contrato", ex: "O garçom convocado apenas para eventos." },
  { term: "Contrato por prazo indeterminado", def: "Contrato sem data de término, regra geral no Direito do Trabalho.", cat: "Contrato", ex: "A admissão sem prazo fixado." },
  { term: "Convenção coletiva", def: "Acordo normativo entre sindicatos de empregados e de empregadores (art. 611 da CLT).", cat: "Direito Coletivo", ex: "Os sindicatos fixam o piso da categoria." },
  { term: "Décimo terceiro salário", def: "Gratificação anual, proporcional aos meses trabalhados (Lei 4.090/62).", cat: "Direitos", ex: "Paga em duas parcelas no fim do ano." },
  { term: "Empregado", def: "Pessoa física que presta serviços não eventuais, sob dependência e mediante salário (art. 3º da CLT).", cat: "Sujeitos", ex: "O vendedor com horário fixo e subordinado a um gerente." },
  { term: "Empregador", def: "Empresa, individual ou coletiva, que assume os riscos da atividade, admite, assalaria e dirige o serviço (art. 2º da CLT).", cat: "Sujeitos", ex: "A loja que contrata e dirige os vendedores." },
  { term: "Equiparação salarial", def: "Direito a igual salário para trabalho de igual valor, atendidos os requisitos do art. 461 da CLT.", cat: "Remuneração", ex: "Dois empregados na mesma função e com igual produtividade." },
  { term: "Estabilidade provisória", def: "Garantia temporária contra a dispensa arbitrária ou sem justa causa.", cat: "Direitos", ex: "A gestante, da confirmação da gravidez até 5 meses após o parto." },
  { term: "Férias", def: "Descanso anual remunerado, com acréscimo de um terço, após 12 meses (art. 129 da CLT).", cat: "Direitos", ex: "Podem ser divididas em até três períodos, com concordância do empregado." },
  { term: "FGTS", def: "Fundo formado por depósitos mensais do empregador, em regra de 8% da remuneração (Lei 8.036/90).", cat: "Direitos", ex: "O saldo pode ser sacado na dispensa sem justa causa." },
  { term: "Grupo econômico", def: "Empresas integradas que respondem solidariamente pelas obrigações trabalhistas (art. 2º, §2º, da CLT).", cat: "Relações de Trabalho", ex: "Empresas com direção e interesses comuns." },
  { term: "Horas extras", def: "Horas além da jornada normal, pagas com adicional mínimo de 50% (art. 7º, XVI, CF).", cat: "Jornada", ex: "Uma hora além do horário é paga com acréscimo." },
  { term: "Intervalo interjornada", def: "Descanso mínimo de 11 horas consecutivas entre duas jornadas (art. 66 da CLT).", cat: "Jornada", ex: "Quem sai às 22h só retorna a partir das 9h." },
  { term: "Intervalo intrajornada", def: "Pausa dentro da jornada; acima de 6 horas, em regra de 1 a 2 horas (art. 71 da CLT).", cat: "Jornada", ex: "O horário de almoço." },
  { term: "Jornada de trabalho", def: "Tempo de trabalho normal. A EC 141/2026 fixou o limite de 8h diárias e 40h semanais, com transição.", cat: "Jornada", ex: "A semana é limitada a 42h desde dezembro de 2026 e passará a 40h um ano depois." },
  { term: "Jus postulandi", def: "Possibilidade de a própria parte atuar sem advogado na Justiça do Trabalho (art. 791 da CLT).", cat: "Processo do Trabalho", ex: "O trabalhador ajuíza a reclamação sozinho." },
  { term: "Justa causa", def: "Falta grave do empregado que autoriza a dispensa (art. 482 da CLT).", cat: "Rescisão", ex: "Ato de improbidade." },
  { term: "Licença-maternidade", def: "Afastamento remunerado de 120 dias da empregada (art. 7º, XVIII, CF).", cat: "Direitos", ex: "A empregada se afasta em razão do parto." },
  { term: "Licença-paternidade", def: "Afastamento remunerado do pai; a Lei 15.371/2026 a amplia a partir de 2027.", cat: "Direitos", ex: "São 10 dias em 2027 e 15 em 2028; os 20 dias de 2029 dependem de condição fiscal." },
  { term: "Negociado sobre o legislado", def: "Prevalência da norma coletiva sobre a lei nas matérias permitidas (art. 611-A da CLT), respeitados os limites do art. 611-B.", cat: "Direito Coletivo", ex: "O acordo ajusta banco de horas, mas não suprime o FGTS." },
  { term: "Prescrição trabalhista", def: "Prazo de 5 anos para cobrar créditos, até o limite de 2 anos após o fim do contrato (art. 7º, XXIX, CF).", cat: "Processo do Trabalho", ex: "Dispensado há mais de 2 anos, o trabalhador não consegue mais cobrar." },
  { term: "Primazia da realidade", def: "Os fatos prevalecem sobre o que está escrito nos documentos.", cat: "Princípios", ex: "Um suposto autônomo que trabalha como empregado tem o vínculo reconhecido." },
  { term: "Princípio da proteção", def: "Orientação de proteger o trabalhador, parte mais fraca da relação.", cat: "Princípios", ex: "Havendo duas normas aplicáveis, prefere-se em regra a mais favorável." },
  { term: "Reclamação trabalhista", def: "Ação individual proposta na Justiça do Trabalho.", cat: "Processo do Trabalho", ex: "O ex-empregado cobra verbas rescisórias." },
  { term: "Remuneração", def: "Salário somado às gorjetas recebidas (art. 457 da CLT).", cat: "Remuneração", ex: "O garçom tem salário mais gorjetas." },
  { term: "Repouso semanal remunerado", def: "Descanso semanal pago; a EC 141/2026 passou a assegurar dois dias, um preferencialmente aos domingos.", cat: "Jornada", ex: "A escala 5x2 é a regra, admitida compensação por norma coletiva." },
  { term: "Rescisão indireta", def: "Ruptura pelo empregado em razão de falta grave do empregador (art. 483 da CLT).", cat: "Rescisão", ex: "Atraso reiterado de salários." },
  { term: "Rescisão por acordo", def: "Extinção consensual, com metade do aviso indenizado e da multa do FGTS (art. 484-A da CLT).", cat: "Rescisão", ex: "Empregado e empresa combinam o desligamento." },
  { term: "Salário", def: "Contraprestação paga diretamente pelo empregador pelo trabalho.", cat: "Remuneração", ex: "O valor mensal ajustado no contrato." },
  { term: "Subordinação", def: "Sujeição do empregado às ordens e à direção do empregador.", cat: "Relação de Emprego", ex: "Cumprir horário e metas definidos pela chefia." },
  { term: "Sucessão de empregadores", def: "A mudança na estrutura ou propriedade da empresa não afeta os contratos (arts. 10 e 448 da CLT).", cat: "Relações de Trabalho", ex: "A empresa é vendida e os empregos continuam." },
  { term: "Teletrabalho", def: "Prestação de serviços fora das dependências do empregador com tecnologias de informação (art. 75-B da CLT).", cat: "Contrato", ex: "O analista que trabalha de casa em sistema da empresa." },
  { term: "Terceirização", def: "Contratação de empresa prestadora para executar atividades da tomadora (Lei 6.019/74).", cat: "Relações de Trabalho", ex: "A escola contrata empresa de limpeza." },
];

// DADOS — MÓDULO 9
const M9 = [
  { term: "A quo", def: "Juízo ou decisão de origem; também o termo inicial de um prazo.", cat: "Processo", ex: "O tribunal manteve a decisão do juízo a quo." },
  { term: "Actio nata", def: "O prazo prescricional começa quando nasce a pretensão.", cat: "Princípios", ex: "Pela actio nata, o prazo corre da ciência do dano em certos casos." },
  { term: "Ad causam", def: "Relativo à causa; usado em legitimidade para estar na ação.", cat: "Processo", ex: "O réu alegou ilegitimidade ad causam." },
  { term: "Ad hoc", def: "Para este fim específico.", cat: "Uso Geral", ex: "Nomeou-se um secretário ad hoc para a sessão." },
  { term: "Ad quem", def: "Juízo de destino do recurso; também o termo final de um prazo.", cat: "Processo", ex: "O tribunal ad quem julgará a apelação." },
  { term: "Animus", def: "Intenção com que se pratica um ato.", cat: "Uso Geral", ex: "Sem animus de ofender, discute-se a existência do crime contra a honra." },
  { term: "Bona fide", def: "De boa-fé.", cat: "Uso Geral", ex: "O terceiro adquiriu o bem bona fide." },
  { term: "Causa mortis", def: "Em razão da morte.", cat: "Sucessões", ex: "O ITCMD incide na transmissão causa mortis." },
  { term: "Citra petita", def: "Decisão que deixa de examinar parte do pedido.", cat: "Processo", ex: "A sentença ignorou um dos pedidos." },
  { term: "Contra legem", def: "Contra a lei.", cat: "Hermenêutica", ex: "Não se admite costume contra legem." },
  { term: "Data venia", def: "Com a devida permissão; usado para discordar com respeito.", cat: "Argumentação", ex: "Data venia, o relator se equivocou." },
  { term: "De cujus", def: "A pessoa falecida cuja sucessão está em questão.", cat: "Sucessões", ex: "Os bens do de cujus entram no inventário." },
  { term: "De facto", def: "De fato, na prática.", cat: "Uso Geral", ex: "Exercia a função de facto, sem nomeação." },
  { term: "De jure", def: "De direito, conforme a norma.", cat: "Uso Geral", ex: "Era o administrador de jure da empresa." },
  { term: "De lege ferenda", def: "Segundo a lei que se deseja criar.", cat: "Hermenêutica", ex: "De lege ferenda, o autor propõe mudar o prazo." },
  { term: "De lege lata", def: "Segundo a lei vigente.", cat: "Hermenêutica", ex: "De lege lata, a conduta não é punível." },
  { term: "Dura lex, sed lex", def: "A lei é dura, mas é a lei.", cat: "Princípios", ex: "A expressão defende a aplicação da norma mesmo quando rigorosa." },
  { term: "Ex lege", def: "Em virtude da lei.", cat: "Uso Geral", ex: "A obrigação surge ex lege." },
  { term: "Ex officio", def: "De ofício, sem provocação das partes.", cat: "Processo", ex: "O juiz reconheceu a incompetência absoluta ex officio." },
  { term: "Extra petita", def: "Decisão que concede coisa diversa da pedida.", cat: "Processo", ex: "Pediu reparo do bem e o juiz deu indenização não pedida." },
  { term: "In albis", def: "Em branco, sem manifestação.", cat: "Processo", ex: "O prazo transcorreu in albis." },
  { term: "In casu", def: "No caso em análise.", cat: "Argumentação", ex: "In casu, não houve dano." },
  { term: "In dubio pro societate", def: "Na dúvida, em favor da sociedade; sua aplicação na pronúncia é controvertida.", cat: "Princípios", ex: "A defesa criticou o uso do in dubio pro societate." },
  { term: "In fine", def: "No final de um dispositivo.", cat: "Uso Geral", ex: "Aplica-se o art. 5º, in fine." },
  { term: "In limine", def: "No início, de plano.", cat: "Processo", ex: "O pedido foi rejeitado in limine." },
  { term: "In re ipsa", def: "Decorrente do próprio fato, sem necessidade de prova específica.", cat: "Responsabilidade", ex: "O dano moral por inscrição indevida é, em regra, in re ipsa." },
  { term: "Inaudita altera parte", def: "Sem ouvir a outra parte.", cat: "Processo", ex: "A liminar foi concedida inaudita altera parte." },
  { term: "Inter vivos", def: "Entre pessoas vivas.", cat: "Sucessões", ex: "A doação é ato inter vivos." },
  { term: "Ipso facto", def: "Pelo próprio fato.", cat: "Uso Geral", ex: "O descumprimento não gera, ipso facto, dano moral." },
  { term: "Iura novit curia", def: "O juiz conhece o direito.", cat: "Princípios", ex: "A parte narra os fatos, e o juiz aplica a norma adequada." },
  { term: "Jus cogens", def: "Normas imperativas que não admitem derrogação por acordo.", cat: "Direito Internacional", ex: "A proibição da tortura integra o jus cogens." },
  { term: "Lato sensu", def: "Em sentido amplo.", cat: "Uso Geral", ex: "Lei, lato sensu, inclui várias espécies normativas." },
  { term: "Mutatis mutandis", def: "Mudando o que deve ser mudado.", cat: "Argumentação", ex: "A regra aplica-se, mutatis mutandis, aos Municípios." },
  { term: "Nemo tenetur se detegere", def: "Ninguém é obrigado a produzir prova contra si.", cat: "Princípios", ex: "O acusado pode ficar em silêncio." },
  { term: "Praeter legem", def: "Além da lei, suprindo sua omissão.", cat: "Hermenêutica", ex: "O costume praeter legem preenche lacunas." },
  { term: "Rebus sic stantibus", def: "Estando assim as coisas; fundamenta a revisão por mudança imprevisível das circunstâncias.", cat: "Contratos", ex: "Fato extraordinário torna o contrato excessivamente oneroso." },
  { term: "Reformatio in pejus", def: "Reforma para piorar a situação de quem recorreu, em regra vedada.", cat: "Processo", ex: "No recurso só da defesa, o tribunal não agrava a pena." },
  { term: "Secundum legem", def: "Conforme a lei.", cat: "Hermenêutica", ex: "O costume secundum legem é reconhecido pela própria norma." },
  { term: "Sine qua non", def: "Condição indispensável.", cat: "Uso Geral", ex: "A lei é condição sine qua non para criar o tributo." },
  { term: "Stricto sensu", def: "Em sentido estrito.", cat: "Uso Geral", ex: "Lei stricto sensu é a aprovada pelo Legislativo no processo próprio." },
  { term: "Sui generis", def: "De gênero próprio, único.", cat: "Uso Geral", ex: "Trata-se de entidade de natureza sui generis." },
  { term: "Ultra petita", def: "Decisão que concede mais do que foi pedido.", cat: "Processo", ex: "Pediu 10 e o juiz deu 15." },
  { term: "Venire contra factum proprium", def: "Vedação ao comportamento contraditório.", cat: "Contratos", ex: "Quem aceitou pagamentos atrasados não pode romper de surpresa por isso." },
];

// DADOS — MÓDULO 10
const M10 = [
  { term: "Ainda que", def: "Indica que a regra vale mesmo na situação citada.", cat: "Pegadinhas", ex: "Responde, ainda que sem intenção." },
  { term: "Alternativo", def: "Basta um dos requisitos.", cat: "Lógica", ex: "Requisitos ligados por 'ou' costumam ser alternativos." },
  { term: "Competência comum", def: "Atuação administrativa conjunta de União, Estados, DF e Municípios (art. 23 da CF).", cat: "Competências", ex: "Proteger o meio ambiente." },
  { term: "Competência concorrente", def: "A União edita normas gerais e Estados e DF suplementam (art. 24 da CF).", cat: "Competências", ex: "Direito tributário é matéria concorrente." },
  { term: "Competência suplementar", def: "Complementação de normas gerais ou preenchimento de sua falta.", cat: "Competências", ex: "O Município suplementa a lei federal no que couber." },
  { term: "Conquanto", def: "Embora.", cat: "Conectivos", ex: "Conquanto tempestivo, o recurso é incabível." },
  { term: "Cumulativo", def: "Exige a presença de todos os requisitos.", cat: "Lógica", ex: "Requisitos ligados por 'e' costumam ser cumulativos." },
  { term: "Defeso", def: "Proibido.", cat: "Vocabulário", ex: "'É defeso ao servidor' equivale a 'é proibido'." },
  { term: "Desde que", def: "Indica condição a ser cumprida.", cat: "Pegadinhas", ex: "É permitido, desde que haja autorização." },
  { term: "Destarte", def: "Dessa forma.", cat: "Conectivos", ex: "Destarte, o recurso não merece provimento." },
  { term: "Dirimir", def: "Resolver, esclarecer.", cat: "Vocabulário", ex: "O tribunal dirimiu a controvérsia." },
  { term: "Elidir", def: "Suprimir, eliminar.", cat: "Parônimos", ex: "O pagamento pode elidir a falência." },
  { term: "Exarar", def: "Registrar por escrito uma decisão ou parecer.", cat: "Vocabulário", ex: "O procurador exarou parecer." },
  { term: "Exclusivo", def: "Competência que não admite delegação.", cat: "Competências", ex: "A competência exclusiva do Congresso está no art. 49 da CF." },
  { term: "Exemplificativo (numerus apertus)", def: "Rol aberto, que admite outros casos.", cat: "Lógica", ex: "'Entre outros' indica rol exemplificativo." },
  { term: "Facultado", def: "Permitido, mas não obrigatório.", cat: "Comandos da Norma", ex: "'É facultado' indica escolha; 'é obrigatório' não." },
  { term: "Ilidir", def: "Refutar, rebater.", cat: "Parônimos", ex: "A prova pode ilidir a presunção." },
  { term: "Imprescindível", def: "Indispensável.", cat: "Pegadinhas", ex: "'É imprescindível a licitação' significa que ela é necessária." },
  { term: "Independentemente", def: "Sem depender de determinada condição.", cat: "Pegadinhas", ex: "Responder independentemente de culpa é responsabilidade objetiva." },
  { term: "Infligir", def: "Aplicar pena ou castigo.", cat: "Parônimos", ex: "Infligir uma sanção ao infrator." },
  { term: "Infringir", def: "Violar, transgredir.", cat: "Parônimos", ex: "Infringir a lei de trânsito." },
  { term: "Mandado", def: "Ordem judicial ou remédio constitucional.", cat: "Parônimos", ex: "Mandado de segurança." },
  { term: "Mandato", def: "Poder conferido para representar ou exercer cargo por tempo definido.", cat: "Parônimos", ex: "O mandato do deputado é de quatro anos." },
  { term: "Mormente", def: "Sobretudo, especialmente.", cat: "Conectivos", ex: "Exige-se cautela, mormente em matéria penal." },
  { term: "Não obstante", def: "Apesar de.", cat: "Conectivos", ex: "Não obstante a defesa, a multa foi mantida." },
  { term: "No que couber", def: "Aplicação apenas na parte compatível.", cat: "Ressalvas", ex: "As regras aplicam-se aos Municípios, no que couber." },
  { term: "Outrossim", def: "Além disso.", cat: "Conectivos", ex: "Outrossim, o prazo foi respeitado." },
  { term: "Poder-dever", def: "Competência que a autoridade é obrigada a exercer.", cat: "Comandos da Norma", ex: "Anular ato ilegal é poder-dever da Administração." },
  { term: "Porquanto", def: "Porque.", cat: "Conectivos", ex: "Nega-se o pedido, porquanto não há prova." },
  { term: "Prescindir", def: "Dispensar, não precisar.", cat: "Pegadinhas", ex: "'O ato prescinde de motivação' significa que dispensa motivação." },
  { term: "Privativo", def: "Competência atribuída a um ente ou órgão, mas delegável quando a norma permitir.", cat: "Competências", ex: "A competência privativa da União pode ser delegada aos Estados por lei complementar." },
  { term: "Ratificar", def: "Confirmar.", cat: "Parônimos", ex: "A autoridade ratificou o ato." },
  { term: "Ressalvado", def: "Excetuado.", cat: "Ressalvas", ex: "'Ressalvados os casos previstos em lei' anuncia exceções." },
  { term: "Retificar", def: "Corrigir.", cat: "Parônimos", ex: "O edital foi retificado." },
  { term: "Salvo disposição em contrário", def: "A regra vale se outra norma ou o contrato não dispuser de modo diferente.", cat: "Ressalvas", ex: "Salvo disposição em contrário, a lei vigora 45 dias após publicada." },
  { term: "Sem prejuízo de", def: "Sem excluir outra medida ou direito.", cat: "Ressalvas", ex: "Aplica-se a multa, sem prejuízo da ação penal." },
  { term: "Sobrestar", def: "Suspender o andamento.", cat: "Vocabulário", ex: "O relator sobrestou o processo." },
  { term: "Taxativo (numerus clausus)", def: "Rol fechado, que não admite ampliação.", cat: "Lógica", ex: "'São somente os seguintes' indica rol taxativo." },
  { term: "Vedado", def: "Proibido por norma.", cat: "Comandos da Norma", ex: "É vedado instituir tributo sem lei." },
  { term: "Via de regra", def: "Em geral, admitindo exceções.", cat: "Pegadinhas", ex: "A afirmação 'em regra' não se invalida por existir exceção." },
];

// ═══════════════════════════════════════════════════════════════════════════
// CONFIG
// ═══════════════════════════════════════════════════════════════════════════
const MODULES = [
  { id: 1, title: "Legislativo & Constitucional", desc: "Processo, espécies normativas e hermenêutica", color: "#5BA4CF", darkBg: "#071622", icon: "§", status: "available", terms: M1 },
  { id: 2, title: "Direito Administrativo",        desc: "Atos, poderes, contratos e servidores",       color: "#4CAF50", darkBg: "#061406", icon: "🏛", status: "available", terms: M2 },
  { id: 3, title: "Dir. Processual Civil",         desc: "Petições, provas, recursos e execução",        color: "#FFA726", darkBg: "#160E00", icon: "⚖", status: "available", terms: M3 },
  { id: 4, title: "Dir. Processual Penal",         desc: "Inquérito, ação penal e execução penal",       color: "#EF5350", darkBg: "#160000", icon: "🔒", status: "available", terms: M4 },
  { id: 5, title: "Direito Penal",                 desc: "Tipicidade, culpabilidade e penas",            color: "#AB47BC", darkBg: "#100016", icon: "⚖", status: "available", terms: M5 },
  { id: 6, title: "Direito Civil",                 desc: "Pessoas, bens, contratos e família",           color: "#26C6DA", darkBg: "#001616", icon: "⚖", status: "available", terms: M6 },
  { id: 7, title: "Direito Tributário",            desc: "Tributos, obrigações e processo fiscal",       color: "#FFCA28", darkBg: "#161200", icon: "₢", status: "available", terms: M7 },
  { id: 8, title: "Direito do Trabalho",           desc: "CLT, contratos e relações trabalhistas",       color: "#FF7043", darkBg: "#160800", icon: "⚖", status: "available", terms: M8 },
  { id: 9, title: "Expressões Latinas",            desc: "Brocardos e locuções latinas do Direito",      color: "#90A4AE", darkBg: "#0A1016", icon: "L", status: "available", terms: M9 },
  { id: 10, title: "Termos de Banca",              desc: "Vocabulário de enunciados e alternativas",              color: "#EC407A", darkBg: "#160008", icon: "✓", status: "available", terms: M10 },
];

const TOTAL = MODULES.reduce((s, m) => s + m.terms.length, 0);
const AVAIL = MODULES.filter(m => m.status === "available").length;

const CAT_COLORS = {
  "Lei Penal": { bg: "#E3F2FD", text: "#0D47A1" },
  "Teoria do Crime": { bg: "#F3E5F5", text: "#4A148C" },
  "Iter Criminis": { bg: "#E8F5E9", text: "#1B5E20" },
  "Penas": { bg: "#FFF8E1", text: "#A65C00" },
  "Culpabilidade": { bg: "#FCE4EC", text: "#880E4F" },
  "Concurso": { bg: "#E0F7FA", text: "#006064" },
  "Ilicitude": { bg: "#ECEFF1", text: "#263238" },
  "Punibilidade": { bg: "#FBE9E7", text: "#870000" },
  "Ato Ilícito": { bg: "#E3F2FD", text: "#0D47A1" },
  "Família": { bg: "#F3E5F5", text: "#4A148C" },
  "Obrigações": { bg: "#E8F5E9", text: "#1B5E20" },
  "Pessoas": { bg: "#FFF8E1", text: "#A65C00" },
  "Responsabilidade Civil": { bg: "#FCE4EC", text: "#880E4F" },
  "Negócio Jurídico": { bg: "#E0F7FA", text: "#006064" },
  "Sucessões": { bg: "#ECEFF1", text: "#263238" },
  "Direitos Reais": { bg: "#FBE9E7", text: "#870000" },
  "Conceitos": { bg: "#E3F2FD", text: "#0D47A1" },
  "Limitações": { bg: "#F3E5F5", text: "#4A148C" },
  "Crédito Tributário": { bg: "#E8F5E9", text: "#1B5E20" },
  "Obrigação": { bg: "#FFF8E1", text: "#A65C00" },
  "Fiscalização": { bg: "#FCE4EC", text: "#880E4F" },
  "Cobrança": { bg: "#E0F7FA", text: "#006064" },
  "Reforma Tributária": { bg: "#ECEFF1", text: "#263238" },
  "Sujeitos": { bg: "#FBE9E7", text: "#870000" },
  "Relação de Emprego": { bg: "#E3F2FD", text: "#0D47A1" },
  "Contrato": { bg: "#F3E5F5", text: "#4A148C" },
  "Jornada": { bg: "#E8F5E9", text: "#1B5E20" },
  "Remuneração": { bg: "#FFF8E1", text: "#A65C00" },
  "Direitos": { bg: "#FCE4EC", text: "#880E4F" },
  "Rescisão": { bg: "#E0F7FA", text: "#006064" },
  "Relações de Trabalho": { bg: "#ECEFF1", text: "#263238" },
  "Direito Coletivo": { bg: "#FBE9E7", text: "#870000" },
  "Processo do Trabalho": { bg: "#E3F2FD", text: "#0D47A1" },
  "Uso Geral": { bg: "#F3E5F5", text: "#4A148C" },
  "Argumentação": { bg: "#E8F5E9", text: "#1B5E20" },
  "Direito Internacional": { bg: "#FFF8E1", text: "#A65C00" },
  "Pegadinhas": { bg: "#FCE4EC", text: "#880E4F" },
  "Vocabulário": { bg: "#E0F7FA", text: "#006064" },
  "Comandos da Norma": { bg: "#ECEFF1", text: "#263238" },
  "Ressalvas": { bg: "#FBE9E7", text: "#870000" },
  "Competências": { bg: "#E3F2FD", text: "#0D47A1" },
  "Lógica": { bg: "#F3E5F5", text: "#4A148C" },
  "Parônimos": { bg: "#E8F5E9", text: "#1B5E20" },
  "Conectivos": { bg: "#FFF8E1", text: "#A65C00" },
  "Constitucional": { bg: "#FFF3E0", text: "#BF360C" }, "Decisões": { bg: "#E8EAF6", text: "#1A237E" },
  "Espécies": { bg: "#E0F2F1", text: "#004D40" }, "Estrutura": { bg: "#FBE9E7", text: "#870000" },
  "Expressões": { bg: "#F3E5F5", text: "#4A148C" }, "Hermenêutica": { bg: "#FFF8E1", text: "#F57F17" },
  "Institutos": { bg: "#E3F2FD", text: "#0D47A1" }, "Organização": { bg: "#E8F5E9", text: "#1B5E20" },
  "Processo": { bg: "#ECEFF1", text: "#263238" }, "Técnica": { bg: "#FCE4EC", text: "#880E4F" },
  "Teoria": { bg: "#E0F7FA", text: "#006064" }, "Vigência": { bg: "#EDE7F6", text: "#311B92" },
  "Princípios": { bg: "#FFF9C4", text: "#E65100" }, "Atos": { bg: "#E8F5E9", text: "#1B5E20" },
  "Poderes": { bg: "#E3F2FD", text: "#01579B" }, "Contratos": { bg: "#FCE4EC", text: "#B71C1C" },
  "Servidores": { bg: "#E0F7FA", text: "#006064" }, "PAD": { bg: "#ECEFF1", text: "#263238" },
  "Responsabilidade": { bg: "#F3E5F5", text: "#4A148C" }, "Intervenção": { bg: "#FBE9E7", text: "#870000" },
  "Bens": { bg: "#E8EAF6", text: "#1A237E" },
  "Atos Processuais": { bg: "#E3F2FD", text: "#0D47A1" }, "Recursos": { bg: "#F3E5F5", text: "#4A148C" },
  "Defesa": { bg: "#FCE4EC", text: "#B71C1C" }, "Execução": { bg: "#E8EAF6", text: "#1A237E" },
  "Provas": { bg: "#FFF8E1", text: "#F57F17" }, "Competência": { bg: "#E8F5E9", text: "#1B5E20" },
  "Tutelas": { bg: "#EDE7F6", text: "#311B92" }, "Audiências": { bg: "#E0F7FA", text: "#006064" },
  "Intervenção de Terceiros": { bg: "#ECEFF1", text: "#263238" },
  "Autocomposição": { bg: "#E0F2F1", text: "#004D40" }, "Prazos": { bg: "#FBE9E7", text: "#870000" },
  "Ação Penal": { bg: "#FCE4EC", text: "#B71C1C" }, "Inquérito": { bg: "#ECEFF1", text: "#263238" },
  "Cautelares": { bg: "#E3F2FD", text: "#0D47A1" }, "Instrução": { bg: "#FFF8E1", text: "#F57F17" },
  "Rito do Júri": { bg: "#EDE7F6", text: "#4527A0" }, "Execução Penal": { bg: "#E8F5E9", text: "#1B5E20" },
  "Remédios": { bg: "#E8EAF6", text: "#1A237E" }, "Nulidades": { bg: "#FBE9E7", text: "#870000" },
  "JECRIM": { bg: "#E0F2F1", text: "#004D40" },
};

function shuffle(a) { return [...a].sort(() => Math.random() - 0.5); }
function genQ(terms) {
  const q = terms[Math.floor(Math.random() * terms.length)];
  const wrong = shuffle(terms.filter(t => t.term !== q.term)).slice(0, 3);
  return { q, options: shuffle([q, ...wrong]) };
}

// ── ESTILOS BASE ─────────────────────────────────────────────────────────────
const base = {
  page: { minHeight: "100vh", background: "#08131C", fontFamily: "DM Sans, sans-serif", color: "#E0E8EF" },
  serif: { fontFamily: "Merriweather, Georgia, serif" },
};

// ── HOME ─────────────────────────────────────────────────────────────────────
function HomeScreen({ onSelect }) {
  useFonts();
  return (
    <div style={base.page}>
      {/* Header */}
      <div style={{ padding: "36px 20px 20px", textAlign: "center", borderBottom: "1px solid rgba(255,255,255,0.05)" }}>
        <div style={{ display: "inline-flex", alignItems: "center", background: "rgba(91,164,207,0.1)", border: "1px solid rgba(91,164,207,0.2)", borderRadius: "20px", padding: "5px 14px", marginBottom: "14px" }}>
          <span style={{ fontSize: "10px", letterSpacing: "3px", color: "#5BA4CF", fontWeight: 700, textTransform: "uppercase" }}>Léxico Jurídico</span>
        </div>
        <h1 style={{ ...base.serif, fontSize: "20px", fontWeight: 900, margin: "0 0 6px", background: "linear-gradient(135deg,#E0E8EF 30%,#5BA4CF)", WebkitBackgroundClip: "text", WebkitTextFillColor: "transparent", lineHeight: 1.3 }}>
          Vocabulário Jurídico{"\n"}para Concursos Públicos
        </h1>
        <p style={{ fontSize: "12px", color: "#5A7A8A", margin: "8px 0 0" }}>
          {AVAIL} módulos disponíveis · {TOTAL} termos · quiz integrado
        </p>
      </div>

      {/* Grid */}
      <div style={{ padding: "16px", display: "grid", gridTemplateColumns: "1fr 1fr", gap: "10px", paddingBottom: "40px" }}>
        {MODULES.map(m => {
          const ok = m.status === "available";
          return (
            <div key={m.id} onClick={() => ok && onSelect(m)}
              style={{ background: ok ? `linear-gradient(145deg,${m.darkBg} 0%,#08131C 100%)` : "rgba(255,255,255,0.015)", border: `1px solid ${ok ? m.color + "30" : "rgba(255,255,255,0.04)"}`, borderRadius: "14px", padding: "16px", cursor: ok ? "pointer" : "default", position: "relative", overflow: "hidden" }}>
              <div style={{ position: "absolute", right: -2, top: -10, fontSize: "52px", fontWeight: 900, ...base.serif, color: ok ? `${m.color}12` : "rgba(255,255,255,0.025)", lineHeight: 1, userSelect: "none" }}>{m.id}</div>
              <div style={{ fontSize: "18px", marginBottom: "8px", color: ok ? m.color : "#2A3A4A" }}>{m.icon}</div>
              <div style={{ fontSize: "12px", fontWeight: 700, color: ok ? "#D0DCE8" : "#2A3A4A", lineHeight: 1.3, marginBottom: "4px" }}>{m.title}</div>
              <div style={{ fontSize: "10px", color: ok ? "#5A7A8A" : "#1E2E3A", lineHeight: 1.4, marginBottom: "12px" }}>{m.desc}</div>
              <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between" }}>
                <span style={{ fontSize: "10px", color: ok ? `${m.color}BB` : "transparent", fontWeight: 600 }}>{ok ? `${m.terms.length} termos` : ""}</span>
                <span style={{ fontSize: "9px", fontWeight: 700, padding: "3px 8px", borderRadius: "4px", textTransform: "uppercase", background: ok ? `${m.color}18` : "rgba(255,255,255,0.03)", color: ok ? m.color : "#1E2E3A", border: `1px solid ${ok ? m.color + "33" : "rgba(255,255,255,0.04)"}` }}>
                  {ok ? "Disponível" : "Em breve"}
                </span>
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}

// ── MÓDULO / GLOSSÁRIO ────────────────────────────────────────────────────────
function ModuleScreen({ mod, onBack, onQuiz }) {
  useFonts();
  const [search, setSearch] = useState("");
  const [cat, setCat] = useState("Todos");
  const [expanded, setExpanded] = useState(null);

  const cats = useMemo(() => ["Todos", ...[...new Set(mod.terms.map(t => t.cat))].sort()], [mod]);

  const filtered = useMemo(() => {
    const q = search.toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g, "");
    return mod.terms.filter(t => {
      const mc = cat === "Todos" || t.cat === cat;
      const nt = t.term.toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g, "");
      const nd = t.def.toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g, "");
      return mc && (!q || nt.includes(q) || nd.includes(q));
    });
  }, [mod, search, cat]);

  const byLetter = useMemo(() => {
    const map = {};
    filtered.forEach(t => { const l = t.term.replace(/^'/, "")[0].normalize("NFD")[0].toUpperCase(); if (!map[l]) map[l] = []; map[l].push(t); });
    return Object.entries(map).sort(([a], [b]) => a.localeCompare(b));
  }, [filtered]);

  return (
    <div style={{ minHeight: "100vh", background: "linear-gradient(170deg,#0F1923 0%,#1B2838 40%,#1E3A4C 100%)", fontFamily: "DM Sans, sans-serif", color: "#E0E8EF" }}>
      {/* Header */}
      <div style={{ padding: "16px 20px 14px", background: mod.darkBg, borderBottom: `1px solid ${mod.color}22` }}>
        <div style={{ display: "flex", alignItems: "center", gap: "10px", marginBottom: "12px" }}>
          <button onClick={onBack} style={{ background: "rgba(255,255,255,0.07)", border: "1px solid rgba(255,255,255,0.08)", color: "#E0E8EF", width: 36, height: 36, borderRadius: "10px", cursor: "pointer", fontSize: "16px" }}>←</button>
          <div style={{ flex: 1, minWidth: 0 }}>
            <div style={{ fontSize: "9px", letterSpacing: "2px", color: mod.color, fontWeight: 700, textTransform: "uppercase", marginBottom: "2px" }}>Módulo {mod.id}</div>
            <div style={{ fontSize: "14px", fontWeight: 700, color: "#E0E8EF", whiteSpace: "nowrap", overflow: "hidden", textOverflow: "ellipsis" }}>{mod.title}</div>
          </div>
          <button onClick={onQuiz} style={{ background: `${mod.color}1A`, border: `1px solid ${mod.color}44`, color: mod.color, padding: "8px 14px", borderRadius: "10px", cursor: "pointer", fontSize: "12px", fontWeight: 700, flexShrink: 0 }}>Quiz ▶</button>
        </div>
        {/* Search */}
        <div style={{ position: "relative", background: "rgba(255,255,255,0.06)", borderRadius: "10px", border: "1px solid rgba(255,255,255,0.08)" }}>
          <span style={{ position: "absolute", left: 12, top: "50%", transform: "translateY(-50%)", opacity: 0.35 }}>⌕</span>
          <input type="text" placeholder="Buscar termo ou definição..." value={search} onChange={e => setSearch(e.target.value)}
            style={{ width: "100%", boxSizing: "border-box", padding: "12px 12px 12px 34px", background: "transparent", border: "none", outline: "none", color: "#E0E8EF", fontSize: "14px", fontFamily: "DM Sans, sans-serif" }} />
        </div>
      </div>

      {/* Category pills */}
      <div style={{ padding: "10px 16px", overflowX: "auto", display: "flex", gap: "6px", scrollbarWidth: "none" }}>
        {cats.map(c => {
          const active = cat === c;
          return (
            <button key={c} onClick={() => setCat(c)} style={{ flexShrink: 0, padding: "5px 12px", borderRadius: "20px", border: active ? `1px solid ${mod.color}` : "1px solid rgba(255,255,255,0.1)", background: active ? `${mod.color}18` : "rgba(255,255,255,0.03)", color: active ? mod.color : "#7A9BB5", fontSize: "11px", fontWeight: active ? 700 : 400, cursor: "pointer", whiteSpace: "nowrap" }}>{c}</button>
          );
        })}
      </div>

      <div style={{ padding: "0 20px 4px" }}><span style={{ fontSize: "11px", color: "#3A5A6A" }}>{filtered.length} termos</span></div>

      {/* Terms */}
      <div style={{ padding: "4px 20px 48px" }}>
        {byLetter.length === 0 && <div style={{ textAlign: "center", padding: "40px 20px", color: "#7A9BB5", fontSize: "14px" }}>Nenhum termo encontrado.</div>}
        {byLetter.map(([letter, terms]) => (
          <div key={letter} style={{ marginBottom: "18px" }}>
            <div style={{ ...base.serif, fontSize: "26px", fontWeight: 900, color: `${mod.color}25`, marginBottom: "6px", lineHeight: 1 }}>{letter}</div>
            <div style={{ display: "flex", flexDirection: "column", gap: "5px" }}>
              {terms.map(t => {
                const isOpen = expanded === t.term;
                const cc = CAT_COLORS[t.cat] || { bg: "#EEE", text: "#333" };
                return (
                  <div key={t.term} onClick={() => setExpanded(isOpen ? null : t.term)}
                    style={{ background: isOpen ? "rgba(255,255,255,0.07)" : "rgba(255,255,255,0.03)", borderRadius: "10px", padding: "11px 13px", cursor: "pointer", border: isOpen ? `1px solid ${mod.color}30` : "1px solid rgba(255,255,255,0.04)" }}>
                    <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", gap: "8px" }}>
                      <span style={{ fontSize: "14px", fontWeight: 700, color: "#E0E8EF", flex: 1 }}>{t.term}</span>
                      <span style={{ fontSize: "9px", fontWeight: 600, padding: "3px 7px", borderRadius: "5px", background: cc.bg, color: cc.text, whiteSpace: "nowrap", flexShrink: 0 }}>{t.cat}</span>
                    </div>
                    {isOpen && (
                      <div style={{ marginTop: "9px", paddingTop: "9px", borderTop: "1px solid rgba(255,255,255,0.06)" }}>
                        <div style={{ fontSize: "13px", lineHeight: 1.7, color: "#B0C4D8" }}>{t.def}</div>
                        {t.ex && (
                          <div style={{ marginTop: "10px", padding: "10px 12px", background: `${mod.color}12`, borderLeft: `3px solid ${mod.color}`, borderRadius: "0 8px 8px 0" }}>
                            <div style={{ fontSize: "9px", fontWeight: 700, letterSpacing: "1px", textTransform: "uppercase", color: mod.color, marginBottom: "4px" }}>Exemplo</div>
                            <div style={{ fontSize: "12.5px", lineHeight: 1.65, color: "#C8D6E2", fontStyle: "italic" }}>{linkifyEx(t.ex, "#5BA4CF")}</div>
                          </div>
                        )}
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}

// ── QUIZ ─────────────────────────────────────────────────────────────────────
const QUIZ_LEN = 10;

function QuizScreen({ mod, onBack }) {
  useFonts();
  const [q, setQ] = useState(() => genQ(mod.terms));
  const [score, setScore] = useState({ right: 0, total: 0 });
  const [picked, setPicked] = useState(null);
  const [done, setDone] = useState(false);

  const restart = () => { setScore({ right: 0, total: 0 }); setPicked(null); setDone(false); setQ(genQ(mod.terms)); };

  const answer = (opt) => {
    if (picked) return;
    const correct = opt.term === q.q.term;
    const nr = score.right + (correct ? 1 : 0);
    const nt = score.total + 1;
    setPicked(opt); setScore({ right: nr, total: nt });
    setTimeout(() => { if (nt >= QUIZ_LEN) { setDone(true); } else { setPicked(null); setQ(genQ(mod.terms)); } }, 1300);
  };

  if (done) {
    const pct = Math.round((score.right / QUIZ_LEN) * 100);
    const emoji = score.right >= 9 ? "🏆" : score.right >= 7 ? "🎯" : score.right >= 5 ? "📚" : "💪";
    const msg = score.right >= 9 ? "Excelente!" : score.right >= 7 ? "Muito bom!" : score.right >= 5 ? "Continue praticando" : "Estude mais um pouco";
    return (
      <div style={{ ...base.page, display: "flex", flexDirection: "column", alignItems: "center", justifyContent: "center", padding: "32px 24px", textAlign: "center" }}>
        <div style={{ fontSize: "64px", marginBottom: "12px" }}>{emoji}</div>
        <div style={{ ...base.serif, fontSize: "52px", fontWeight: 900, color: mod.color, lineHeight: 1 }}>{score.right}<span style={{ fontSize: "24px", color: "#3A5A6A" }}>/{QUIZ_LEN}</span></div>
        <div style={{ fontSize: "16px", color: "#E0E8EF", fontWeight: 700, marginTop: "8px" }}>{msg}</div>
        <div style={{ fontSize: "13px", color: "#5A7A8A", marginBottom: "36px" }}>{pct}% de acertos</div>
        <div style={{ width: "100%", maxWidth: 280, background: "rgba(255,255,255,0.05)", borderRadius: "8px", height: "8px", marginBottom: "36px" }}>
          <div style={{ width: `${pct}%`, height: "100%", background: mod.color, borderRadius: "8px" }} />
        </div>
        <button onClick={restart} style={{ width: "100%", maxWidth: 280, background: `${mod.color}1A`, border: `1px solid ${mod.color}55`, color: mod.color, padding: "14px 0", borderRadius: "12px", cursor: "pointer", fontSize: "15px", fontWeight: 700, marginBottom: "10px" }}>Tentar novamente</button>
        <button onClick={onBack} style={{ width: "100%", maxWidth: 280, background: "transparent", border: "1px solid rgba(255,255,255,0.08)", color: "#7A9BB5", padding: "14px 0", borderRadius: "12px", cursor: "pointer", fontSize: "15px" }}>Voltar ao módulo</button>
      </div>
    );
  }

  return (
    <div style={{ ...base.page, padding: "20px" }}>
      {/* Header */}
      <div style={{ display: "flex", alignItems: "center", gap: "10px", marginBottom: "20px" }}>
        <button onClick={onBack} style={{ background: "rgba(255,255,255,0.07)", border: "1px solid rgba(255,255,255,0.08)", color: "#E0E8EF", width: 36, height: 36, borderRadius: "10px", cursor: "pointer", fontSize: "16px" }}>←</button>
        <div style={{ flex: 1 }}>
          <div style={{ fontSize: "10px", color: mod.color, fontWeight: 700, letterSpacing: "1px", textTransform: "uppercase" }}>Quiz · {mod.title}</div>
          <div style={{ fontSize: "11px", color: "#3A5A6A" }}>Questão {score.total + 1} de {QUIZ_LEN}</div>
        </div>
        <div style={{ fontSize: "20px", fontWeight: 700, color: mod.color }}>{score.right} <span style={{ fontSize: "11px", color: "#3A5A6A", fontWeight: 400 }}>pts</span></div>
      </div>

      {/* Progress bar */}
      <div style={{ background: "rgba(255,255,255,0.05)", borderRadius: "4px", height: "4px", marginBottom: "24px" }}>
        <div style={{ background: mod.color, width: `${(score.total / QUIZ_LEN) * 100}%`, height: "100%", borderRadius: "4px" }} />
      </div>

      {/* Question card */}
      <div style={{ background: `linear-gradient(135deg,${mod.darkBg} 0%,#08131C 100%)`, border: `1px solid ${mod.color}40`, borderRadius: "16px", padding: "28px 22px", textAlign: "center", marginBottom: "22px" }}>
        <div style={{ fontSize: "9px", letterSpacing: "2px", color: mod.color, fontWeight: 700, textTransform: "uppercase", marginBottom: "14px" }}>Qual é a definição de:</div>
        <div style={{ ...base.serif, fontSize: "20px", fontWeight: 900, color: "#E0E8EF", lineHeight: 1.35 }}>{q.q.term}</div>
        <div style={{ marginTop: "10px", fontSize: "10px", color: "#3A5A6A" }}>Módulo {mod.id} · {q.q.cat}</div>
      </div>

      {/* Options */}
      <div style={{ display: "flex", flexDirection: "column", gap: "9px" }}>
        {q.options.map((opt, i) => {
          const isCorrect = opt.term === q.q.term;
          const isSel = picked && picked.term === opt.term;
          let bg = "rgba(255,255,255,0.04)", border = "rgba(255,255,255,0.08)", tc = "#B0C4D8", lc = "#3A5A6A";
          if (picked) {
            if (isCorrect) { bg = "rgba(76,175,80,0.12)"; border = "#4CAF50"; tc = "#A5D6A7"; lc = "#4CAF50"; }
            else if (isSel) { bg = "rgba(244,67,54,0.12)"; border = "#F44336"; tc = "#EF9A9A"; lc = "#F44336"; }
          }
          return (
            <div key={i} onClick={() => answer(opt)} style={{ background: bg, border: `1px solid ${border}`, borderRadius: "12px", padding: "13px 15px", cursor: picked ? "default" : "pointer" }}>
              <div style={{ fontSize: "9px", fontWeight: 700, color: lc, marginBottom: "4px", textTransform: "uppercase", letterSpacing: "1px" }}>Opção {String.fromCharCode(65 + i)}</div>
              <div style={{ fontSize: "13px", lineHeight: 1.55, color: tc }}>{opt.def}</div>
            </div>
          );
        })}
      </div>
    </div>
  );
}

// ── APP ───────────────────────────────────────────────────────────────────────
export default function LexicoJuridico() {
  const [screen, setScreen] = useState("home");
  const [mod, setMod] = useState(null);
  const open = (m) => { setMod(m); setScreen("module"); };
  if (screen === "quiz")   return <QuizScreen   mod={mod} onBack={() => setScreen("module")} />;
  if (screen === "module") return <ModuleScreen mod={mod} onBack={() => setScreen("home")} onQuiz={() => setScreen("quiz")} />;
  return <HomeScreen onSelect={open} />;
}
