export interface KnowledgeChunk {
  id: string;
  careerScope: string;
  discipline: string;
  title: string;
  content: string;
  sourceUrl: string;
}

export const PCMG_RAG_CHUNKS: KnowledgeChunk[] = [
  {
    id: 'rag-fgv-perfil',
    careerScope: 'pcmg_investigador',
    discipline: 'Geral PCMG',
    title: 'Perfil da Banca FGV na PCMG e Fontes Oficiais',
    content:
      'Estilo FGV (casos concretos e interpretação): substitui perguntas diretas por situações-problema narradas, com fatos encadeados e exigência de aplicar lei seca atualizada + jurisprudência (STF/STJ). Atenção cirúrgica a palavras-chave (exceto/inclusive, pode/deve, dia/noite, com/sem), Pacote Anticrime, Lei 14.230/21 e Cadeia de Custódia.',
    sourceUrl: 'https://conhecimento.fgv.br/concursos/pcmg24',
  },
  {
    id: 'rag-pmmg-perfil',
    careerScope: 'pmmg_soldado pmmg_oficial',
    discipline: 'Geral PMMG',
    title: 'Perfil das Bancas CRS / FUNDEP na PMMG (Soldado e Oficial)',
    content:
      'PMMG Soldado (CFSd - CRS/FUNDEP): 50 questões distribuídas em Língua Portuguesa (12q), Direito Constitucional (8q), RLM/Estatística (7q), Literatura Obrigatória (5q), Inglês (5q), LINDB (5q — Decreto-Lei 4.657/1942), DUDH (4q — Declaração Universal dos Direitos Humanos 1948) e CADH (4q — Convenção Americana sobre Direitos Humanos / Pacto de San José da Costa Rica, Decreto 678/1992). PMMG Oficial (CFO - CRS): foco jurídico pesado em Constitucional, Penal, Processo Penal, Direito Penal Militar (CPM art. 9º, crimes propriamente militares, deserção, insubordinação), Administrativo, Legislação Extravagante (EMEMG Lei 5.301/69 e CEDM Lei 14.310/02) e Direitos Humanos.',
    sourceUrl: 'https://www.policiamilitar.mg.gov.br/portal-pm/crs/principal.action',
  },
  {
    id: 'rag-cbmmg-perfil',
    careerScope: 'cbmmg_soldado cbmmg_oficial',
    discipline: 'Geral CBMMG',
    title: 'Perfil das Bancas IDECAN / AOCP no CBMMG (Soldado e Oficial)',
    content:
      'CBMMG Soldado e Oficial (IDECAN / AOCP): provas objetivas exigem domínio prático de Língua Portuguesa, Matemática (funções, trigonometria, geometria espacial/volumes), Física (cinemática, Leis de Newton, hidrostática — Pascal/Arquimedes/Stevin, termologia), Química (estequiometria, combustão completa/incompleta, funções inorgânicas, gases), Biologia (fisiologia respiratória/circulatória, primeiros socorros, ecologia), Geografia e História de MG/Brasil e Direitos Humanos. No CFO CBMMG inclui Redação dissertativo-argumentativa e Inglês.',
    sourceUrl: 'https://www.bombeiros.mg.gov.br/concursos',
  },
  {
    id: 'rag-portugues',
    careerScope: 'all',
    discipline: 'Língua Portuguesa',
    title: 'Português para Concursos Policiais e Militares',
    content:
      'Interpretação precisa de textos, inferência lógica, coesão e referenciação (este/aquele, anáfora), reescrita sem perda de sentido, conjunções (conquanto = concessão vs porquanto = causa vs contanto que = condição), crase, regência, pontuação e concordância.',
    sourceUrl: 'https://drive.google.com/drive/folders/1EPq25Kfcq8-tJC36J9rB7gf5TX659DIR?usp=drive_link',
  },
  {
    id: 'rag-penal',
    careerScope: 'pcmg_investigador pmmg_oficial',
    discipline: 'Direito Penal',
    title: 'Direito Penal — Lei Seca + Caso Concreto',
    content:
      'Tempo (atividade, Art. 4º) e Lugar do crime (ubiquidade, Art. 6º - LUTA), Teoria do Crime (tipicidade, dolo/culpa, erro de tipo/proibição, tentativa e desistência voluntária), Excludentes de Ilicitude (Art. 23 e Art. 25 parágrafo único), Crimes contra a Pessoa, Patrimônio (furto, roubo, extorsão, estelionato, receptação) e Administração Pública (peculato, concussão, corrupção passiva/ativa, prevaricação).',
    sourceUrl: 'https://conhecimento.fgv.br/concursos/pcmg24',
  },
  {
    id: 'rag-penal-militar',
    careerScope: 'pmmg_oficial',
    discipline: 'Direito Penal Militar',
    title: 'Direito Penal Militar (CPM) e Legislação PMMG',
    content:
      'Art. 9º do CPM (Lei 13.491/17): crime militar próprio x impróprio, extensão aos crimes da legislação comum em serviço/local sujeito à administração militar, competência do Tribunal do Júri em crime doloso contra a vida de civil (CF art. 125 §4º). Motim x Revolta (armada), insubordinação, deserção (mais de 8 dias de ausência), abandono de posto, CEDM (Lei 14.310/02) e EMEMG (Lei 5.301/69).',
    sourceUrl: 'https://www.policiamilitar.mg.gov.br/portal-pm/crs/principal.action',
  },
  {
    id: 'rag-processo-penal',
    careerScope: 'pcmg_investigador pmmg_oficial',
    discipline: 'Direito Processual Penal',
    title: 'Direito Processual Penal — Inquérito, Cadeia de Custódia e Prisões',
    content:
      'Inquérito Policial (dispensável, inquisitivo, sigiloso, indisponível — Art. 17 CPP), Cadeia de Custódia (Art. 158-A a 158-F CPP — 10 etapas), Prisões (flagrante próprio/impróprio/presumido, preparado Súmula 145 STF, preventiva, temporária) e audiência de custódia em 24h.',
    sourceUrl: 'https://conhecimento.fgv.br/concursos/pcmg24',
  },
  {
    id: 'rag-constitucional',
    careerScope: 'pcmg_investigador pmmg_soldado pmmg_oficial',
    discipline: 'Direito Constitucional',
    title: 'Constitucional — Art. 5º, Art. 37, Art. 42 e Segurança Pública (Art. 144)',
    content:
      'Art. 5º CF/88 (inviolabilidade domiciliar, silêncio, remédios constitucionais HC, MS, HD, MI, Ação Popular), Art. 37 (LIMPE), Art. 42 (Militares dos Estados), Art. 125 §4º (Justiça Militar Estadual) e Art. 144 CF/88 (Polícia Civil, Polícia Militar, Corpo de Bombeiros Militar).',
    sourceUrl: 'https://conhecimento.fgv.br/concursos/pcmg24',
  },
  {
    id: 'rag-administrativo',
    careerScope: 'pcmg_investigador pmmg_oficial',
    discipline: 'Direito Administrativo',
    title: 'Administrativo — Atos, Poderes, Responsabilidade e Improbidade',
    content:
      'Atos administrativos (COFIFOMOB, PATI, anulação ex tunc vs revogação ex nunc, Súmula 473 STF), Poder de Polícia, Licitações (Lei 14.133/21), Responsabilidade Civil (Art. 37 §6º CF) e Improbidade Administrativa (Lei 14.230/21 — exige dolo específico).',
    sourceUrl: 'https://www.acadepol.policiacivil.mg.gov.br',
  },
  {
    id: 'rag-lei-organica',
    careerScope: 'pcmg_investigador',
    discipline: 'Lei Orgânica da PCMG',
    title: 'Lei Orgânica da PCMG — Lei 5.406/1969 e LC 129/2013',
    content:
      'Lei 5.406/1969 (transgressões disciplinares, penalidades, competência do Governador para demissão, PAD e revisão) e LC 129/2013 (Administração Superior, Conselho Superior, Corregedoria-Geral, ACADEPOL, remoção ex officio com ajuda de custo, 40h/dedicação).',
    sourceUrl: 'https://www.acadepol.policiacivil.mg.gov.br',
  },
  {
    id: 'rag-direitos-humanos',
    careerScope: 'all',
    discipline: 'Direitos Humanos, DUDH e CADH',
    title: 'Direitos Humanos — Teoria Geral, DUDH (1948), CADH (San José) e CF/88',
    content:
      'Teoria Geral (universalidade, indivisibilidade, imprescritibilidade, irrenunciabilidade). DUDH 1948 (Resolução 217-A AG/ONU — não é tratado; vedação absoluta à tortura Art. 5º; presunção de inocência Art. 11; direitos civis, políticos, econômicos, sociais e culturais). CADH / Pacto de San José da Costa Rica (Decreto 678/1992 — audiência de custódia Art. 7.5, proibição de prisão civil por dívida salvo alimentos Art. 7.7, direitos inderrogáveis Art. 27, Comissão IDH vs Corte IDH). Art. 5º §3º CF/88 (Emenda Constitucional x Supralegalidade STF RE 466.343).',
    sourceUrl: 'https://conhecimento.fgv.br/concursos/pcmg24',
  },
  {
    id: 'rag-lindb',
    careerScope: 'pmmg_soldado all',
    discipline: 'LINDB',
    title: 'LINDB — Decreto-Lei nº 4.657/1942 (Atualizada pela Lei 12.376/10 e 13.655/18)',
    content:
      'LINDB (antiga LICC, renomeada pela Lei 12.376/2010): vacatio legis de 45 dias no Brasil e 3 meses no exterior quando admitida (Art. 1º; correções antes da vigência reiniciam prazo, após a vigência são lei nova); ab-rogação (revogação total) vs derrogação (parcial); lei geral/especial a par não revoga anterior; vedação à repristinação automática (Art. 2º); obrigatoriedade — ninguém alega desconhecimento (Art. 3º); integração na ordem analogia, costumes e princípios gerais (Art. 4º); fins sociais e bem comum (Art. 5º); ato jurídico perfeito, direito adquirido e coisa julgada (Art. 6º); noções de DIP: domicílio, casamento, regime de bens, bens e sucessão (Arts. 7º a 19); segurança jurídica, consequências práticas, regime de transição e responsabilidade pessoal apenas por dolo ou erro grosseiro (Arts. 20 a 30 — Lei 13.655/2018).',
    sourceUrl: 'https://www.policiamilitar.mg.gov.br/portal-pm/crs/principal.action',
  },
  {
    id: 'rag-extravagante',
    careerScope: 'pcmg_investigador pmmg_oficial',
    discipline: 'Legislação Penal e Processual Extravagante',
    title: 'Legislação Extravagante Penal e Processual',
    content:
      'Lei de Drogas (11.343/06), LEP (7.210/84), Desarmamento (10.826/03), Crimes Hediondos (8.072/90), Maria da Penha (11.340/06 — Súmula 542 STJ), Abuso de Autoridade (13.869/19), Organizações Criminosas (12.850/13), Tortura (9.455/97) e Interceptação Telefônica (9.296/96).',
    sourceUrl: 'https://drive.google.com/drive/folders/1EPq25Kfcq8-tJC36J9rB7gf5TX659DIR?usp=drive_link',
  },
  {
    id: 'rag-medicina-criminologia',
    careerScope: 'pcmg_investigador',
    discipline: 'Medicina Legal e Criminologia',
    title: 'Medicina Legal e Criminologia PCMG',
    content:
      'Medicina Legal: perícias, traumatologia (Filhos/Langer, cauda de escoriação, espectro de Legrand du Saulle, efeitos primários vs secundários de PAF, câmara de mina de Hoffmann), tanatologia (livores, Nysten-Sommer, mancha verde), asfixias (enforcamento x estrangulamento x esganadura). Criminologia: 4 objetos, escolas, Labelling Approach, vitimologia (primária/secundária/terciária), prevenção e cifras.',
    sourceUrl: 'https://conhecimento.fgv.br/concursos/pcmg24',
  },
  {
    id: 'rag-ciencias-exatas-cbmmg',
    careerScope: 'cbmmg_soldado cbmmg_oficial',
    discipline: 'Matemática, Física, Química e Biologia',
    title: 'Ciências da Natureza e Exatas (CBMMG — IDECAN / AOCP)',
    content:
      'Matemática: funções, geometria plana/espacial (volumes em litros: 1 m³ = 1000 L), trigonometria, combinatória. Física: MRU/MRUV, 3 Leis de Newton (ação e reação em corpos distintos), hidrostática (Pascal, Stevin, Arquimedes), calorimetria e circuitos. Química: estequiometria, combustão completa (CO₂+H₂O) e incompleta (CO/C), pH, soluções e gases. Biologia: hematose alveolar, circulação pulmonar/sistêmica, ecologia e ciclos biogeoquímicos.',
    sourceUrl: 'https://www.bombeiros.mg.gov.br/concursos',
  },
  {
    id: 'rag-literatura-ingles-humanas',
    careerScope: 'pmmg_soldado pmmg_oficial cbmmg_soldado cbmmg_oficial',
    discipline: 'Literatura Obrigatória, Inglês, Geografia, História e Redação',
    title: 'Literatura Obrigatória PMMG, Inglês, Avaliação Psicológica e Humanas',
    content:
      'Literatura PMMG (Anexo B e cadernos): Vidas Secas (Graciliano Ramos — seca, zoomorfização de Fabiano/família e humanização de Baleia, estrutura desmontável em 13 capítulos); Campo Geral (Guimarães Rosa — infância de Miguilim no Mutum, neologismos, regionalismos, Dito, Tio Terêz, óculos do doutor); Memórias Póstumas de Brás Cubas (Machado de Assis — Realismo, defunto-autor, ironia social e digressões); Triste Fim de Policarpo Quaresma (Lima Barreto — Pré-Modernismo, três desilusões do major ufanista: tupi/cultura, agricultura e política). Avaliação Psicológica PMMG (etapa eliminatória do edital DRH/CRS): verifica personalidade, atenção, inteligência e controle emocional compatíveis com a função policial e porte de arma. Inglês: skimming/scanning, cognatos e falsos cognatos (actually, pretend, push, parents), tempos verbais e preposições. Geografia e História (CBMMG): bacias/biomas de MG, Ciclo do Ouro, Inconfidência Mineira (1789), República e CF/88. Redação CFO CBMMG: dissertação-argumentativa.',
    sourceUrl: 'https://drive.google.com/drive/folders/1EPq25Kfcq8-tJC36J9rB7gf5TX659DIR?usp=drive_link',
  },
  {
    id: 'rag-trt4-trabalho-fcc',
    careerScope: 'trt4_tecnico trt4_analista',
    discipline: 'Direito do Trabalho e Processual do Trabalho',
    title: 'TRT-4 (Banca FCC) — CLT, Processo do Trabalho e Discursiva',
    content:
      'Estrutura TRT-4 (FCC): 60 questões objetivas = 30 Gerais (peso 1) + 30 Específicas (peso 2) + Prova Discursiva (20 a 30 linhas, nota mínima 6,00). Direito do Trabalho (CLT): arts. 2º e 3º (subordinação, onerosidade, pessoalidade, não eventualidade), art. 473 (faltas justificadas: 2 dias falecimento, 3 casamento, 1 sangue/12 meses), suspensão vs interrupção, jornada (8h/44h, banco de horas), aviso prévio (30 + 3 dias/ano até 90 dias), estabilidades e terceirização. Processo do Trabalho: competência art. 114 CF, prazos em dias úteis (art. 775 CLT), rito sumaríssimo (até 40 salários mínimos, RR apenas por Súmula TST/SV STF/CF direta), recursos trabalhistas em 8 dias úteis (Embargos de Declaração em 5 dias úteis) e execução/IDPJ.',
    sourceUrl: 'https://www.trt4.jus.br/portais/trt4/concursos',
  },
  {
    id: 'rag-trt4-publico-regimento',
    careerScope: 'trt4_tecnico trt4_analista',
    discipline: 'Regimento Interno TRT-4, Lei 8.112/90, LGPD e Acessibilidade',
    title: 'TRT-4 — Regimento Interno, 8.112/90, CPC/Civil e Ética/PCD',
    content:
      'Lei 8.112/90 (FCC literal): posse em 30 dias (se não assume, torna sem efeito); exercício em 15 dias da posse (se não entra, exoneração); estabilidade em 3 anos (art. 41 CF). Justiça do Trabalho na CF/88 (arts. 111–116): TST com 27 Ministros (35 a 70 anos, sabatina maioria absoluta Senado); TRTs com mínimo 7 juízes (30 a 70 anos, quinto constitucional). Regimento Interno TRT-4: Tribunal Pleno, Órgão Especial, Seções Especializadas e Turmas. LGPD (Lei 13.709/18), Decreto 1.171/94 (pena exclusiva de censura), Estatuto da PCD (Lei 13.146/15) e Res. CNJ 351/20 e 401/21. Analista AJAJ: art. 15 CPC (aplicação supletiva e subsidiária) vs art. 769 CLT, negócios jurídicos e obrigações no CC.',
    sourceUrl: 'https://www.trt4.jus.br/portais/trt4/concursos',
  },
  {
    id: 'rag-rlm-estatistica',
    careerScope: 'all',
    discipline: 'RLM / Estatística',
    title: 'RLM e Estatística — Guia de Fórmulas e Equivalências',
    content:
      'Lógica proposicional: tabela-verdade dos conectivos (e/∧, ou/∨, ou...ou/⊻, se...então/→ só é F na V→F, se e somente se/↔). Equivalências da condicional (P→Q): contrapositiva (~Q→~P) e regra do NEyMAR (~P∨Q). Negações (Leis de De Morgan): ~(P∧Q) ≡ ~P∨~Q; ~(P∨Q) ≡ ~P∧~Q; ~(P→Q) ≡ P∧~Q (MANÉ — mantém a primeira e nega a segunda). Quantificadores: negação de "todo" é "algum não"; negação de "nenhum" é "algum"; negação de "algum" é "nenhum". Funções e inversa: troca-se x por y e isola-se o novo y. Análise combinatória: ordem importa → Arranjo A(n,p) = n!/(n-p)! ou Permutação P(n) = n!; ordem não importa → Combinação C(n,p) = n!/[p!(n-p)!]; com repetição → CR ou PR. Probabilidade: casos favoráveis/totais; eventos independentes P(A∩B)=P(A)·P(B); união P(A∪B)=P(A)+P(B)-P(A∩B). Progressões: PA a_n = a_1 + (n-1)r e S_n = (a_1+a_n)n/2; PG a_n = a_1·q^(n-1). Estatística: média simples/ponderada, mediana (termo central ordenado), moda (mais frequente), variância/desvio-padrão (amostral divide por n-1, populacional por n) e coeficiente de variação CV = DP/média.',
    sourceUrl: '/assets/aistudio/RLM_MATERIAS_resumao-prf-rlm_6f4aff05.pdf',
  },
];

export function retrievePcmgContext(
  query: string,
  discipline?: string,
  careerId?: string
): string {
  const normalizedQuery = query.toLowerCase();
  const normalizedDisc = (discipline || '').toLowerCase();
  const normalizedCareer = (careerId || '').toLowerCase();

  const scored = PCMG_RAG_CHUNKS.map((chunk) => {
    let score = 0;
    if (chunk.careerScope === 'all') score += 3;
    if (normalizedCareer && chunk.careerScope.includes(normalizedCareer)) score += 7;
    if (normalizedDisc && chunk.discipline.toLowerCase().includes(normalizedDisc)) score += 12;

    if (
      (normalizedDisc.includes('trabalho') || normalizedDisc.includes('processual do trabalho')) &&
      chunk.id === 'rag-trt4-trabalho-fcc'
    ) {
      score += 14;
    }
    if (
      (normalizedDisc.includes('regimento') ||
        normalizedDisc.includes('acessibilidade') ||
        normalizedDisc.includes('administração pública') ||
        normalizedDisc.includes('lgpd') ||
        normalizedDisc.includes('civil')) &&
      chunk.id === 'rag-trt4-publico-regimento'
    ) {
      score += 12;
    }
    if (
      (normalizedDisc.includes('física') ||
        normalizedDisc.includes('química') ||
        normalizedDisc.includes('biologia') ||
        normalizedDisc.includes('matemática')) &&
      chunk.id === 'rag-ciencias-exatas-cbmmg'
    ) {
      score += 12;
    }
    if (
      (normalizedDisc.includes('literatura') ||
        normalizedDisc.includes('inglês') ||
        normalizedDisc.includes('geografia') ||
        normalizedDisc.includes('história') ||
        normalizedDisc.includes('redação')) &&
      chunk.id === 'rag-literatura-ingles-humanas'
    ) {
      score += 12;
    }
    if (normalizedDisc.includes('penal militar') && chunk.id === 'rag-penal-militar') {
      score += 14;
    }
    if (
      (normalizedDisc.includes('medicina') || normalizedDisc.includes('criminologia')) &&
      chunk.id === 'rag-medicina-criminologia'
    ) {
      score += 12;
    }
    if (normalizedDisc.includes('orgânica') && chunk.id === 'rag-lei-organica') {
      score += 12;
    }
    if (normalizedDisc.includes('lindb') && chunk.id === 'rag-lindb') {
      score += 14;
    }
    if (
      (normalizedDisc.includes('dudh') || normalizedDisc.includes('cadh')) &&
      chunk.id === 'rag-direitos-humanos'
    ) {
      score += 14;
    }
    if (
      (normalizedDisc.includes('rlm') ||
        normalizedDisc.includes('lógico') ||
        normalizedDisc.includes('estatística')) &&
      chunk.id === 'rag-rlm-estatistica'
    ) {
      score += 14;
    }

    const words = normalizedQuery.split(/\s+/).filter((w) => w.length > 3);
    for (const w of words) {
      if (chunk.content.toLowerCase().includes(w) || chunk.title.toLowerCase().includes(w)) {
        score += 2;
      }
    }
    return { chunk, score };
  })
    .sort((a, b) => b.score - a.score)
    .slice(0, 3);

  return scored
    .map(
      ({ chunk }) =>
        `[FONTE RAG: ${chunk.title} | Ref: ${chunk.sourceUrl}]\n${chunk.content}`
    )
    .join('\n\n');
}
