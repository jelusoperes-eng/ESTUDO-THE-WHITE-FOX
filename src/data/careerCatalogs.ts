import { CareerId, MateriaSubject, QuestionItem } from '../types/pcmg';
import { INITIAL_MATERIAS_CATALOG } from './materiasEdital';

function makeSubject(
  id: string,
  name: string,
  questoesProva: number,
  categoria: MateriaSubject['categoria'],
  resumo: string,
  subtopics: Array<[string, string, string, string?]>
): MateriaSubject {
  return {
    id,
    name,
    questoesProva,
    categoria,
    resumo,
    items: subtopics.map(([subId, code, title, bodyText]) => ({
      id: subId,
      code,
      title,
      bodyText: bodyText || '',
      visto: false,
      revisionado: false,
    })),
  };
}

const PMMG_SOLDADO_CATALOG: MateriaSubject[] = [
  makeSubject(
    'pmmg-sd-portugues',
    'Língua Portuguesa',
    12,
    'Conhecimentos Básicos',
    'Anexo B (Edital DRH/CRS 11/2022) — maior peso da prova PMMG: interpretação, tipologia, coesão, morfologia, sintaxe, concordância, regência, crase e pontuação.',
    [
      [
        'pmmg-sd-lp-1',
        '1.1',
        'Compreensão e interpretação de textos literários e não literários (implícitos, pressupostos e ironia)',
        'Leia primeiro o comando da questão. Separe informação literal (texto diz) de inferência legítima (texto permite concluir). Atenção a extrapolação, redução e contradição. Palavras de sentido restritivo como "apenas", "somente" e "sempre" costumam indicar pegadinha.',
      ],
      [
        'pmmg-sd-lp-2',
        '1.2',
        'Tipologia e gêneros textuais, coesão, coerência, funções da linguagem e discursos direto/indireto',
        'Tipologias: narrativa (enredo/tempo), descritiva (retrato/características), dissertativa-argumentativa (tese/argumentos), expositiva (explicação) e injuntiva (instrução/ordem). Na coesão, "esse/essa" retoma termo anterior (anafórico) e "este/esta" aponta para o que vem à frente (catafórico).',
      ],
      [
        'pmmg-sd-lp-3',
        '1.3',
        'Morfologia: classes de palavras, formação (derivação/composição), tempos, modos e vozes verbais',
        'Diferencie "que" pronome relativo (substituível por o qual/a qual) de conjunção integrante (substituível por ISSO). Voz passiva analítica: ser + particípio; sintética: VTD/VTDI + pronome apassivador "se". Revise pretérito mais-que-perfeito (fato anterior a outro passado).',
      ],
      [
        'pmmg-sd-lp-4',
        '1.4',
        'Sintaxe: sujeito, predicado, adjunto adnominal x complemento nominal, orações coordenadas e subordinadas',
        'Adjunto adnominal liga-se a substantivo concreto ou abstrato com valor ativo/posse. Complemento nominal liga-se a adjetivo, advérbio ou substantivo abstrato com valor passivo (alvo da ação). Memorize os valores semânticos das conjunções adversativas (mas, porém, contudo), concessivas (embora, ainda que) e conclusivas (logo, portanto).',
      ],
      [
        'pmmg-sd-lp-5',
        '1.5',
        'Concordância verbal e nominal, regência, emprego da crase e colocação pronominal',
        'Verbo "haver" (existir) e "fazer" (tempo decorrido) são impessoais — ficam no singular. Crase = preposição "a" + artigo "a": troque o termo feminino por masculino e verifique se vira "ao". Não ocorre crase antes de verbo, palavra masculina, pronomes em geral ou expressões repetidas. Próclise é atraída por palavras negativas, advérbios sem pausa e pronomes relativos/indefinidos.',
      ],
      [
        'pmmg-sd-lp-6',
        '1.6',
        'Pontuação, ortografia oficial, acentuação gráfica, semântica, denotação, conotação e figuras de linguagem',
        'Nunca separe sujeito do verbo nem verbo do complemento com vírgula simples. Vírgula isola vocativo, aposto explicativo e adjunto adverbial deslocado longo. Diferencie homônimos (mesmo som/grafia, sentidos distintos), parônimos (grafia parecida: ratificar x retificar) e polissemia (múltiplos sentidos da mesma palavra).',
      ],
    ]
  ),
  makeSubject(
    'pmmg-sd-constitucional',
    'Direito Constitucional',
    8,
    'Conhecimentos Específicos',
    'Anexo B (CF/88): Princípios Fundamentais, Art. 5º, Nacionalidade, Direitos Políticos, Administração (Art. 37), Militares (Art. 42), Justiça Militar e Art. 144.',
    [
      [
        'pmmg-sd-dc-1',
        '2.1',
        'Princípios Fundamentais (Arts. 1º a 4º) e Direitos e Deveres Individuais e Coletivos (Art. 5º CF/88)',
        'Fundamentos (SO-CI-DI-VA-PLU): soberania, cidadania, dignidade, valores sociais do trabalho e pluralismo político. Objetivos começam com verbo (construir, garantir, erradicar, promover). No Art. 5º: casa só pode ser adentrada sem consentimento em flagrante, desastre, socorro ou ordem judicial (dia). Remédios: HC (locomoção, gratuito), HD (dados pessoais, gratuito), MS (direito líquido e certo), MI (omissão normativa) e Ação Popular (cidadão).',
      ],
      [
        'pmmg-sd-dc-2',
        '2.2',
        'Nacionalidade (Art. 12), Direitos Políticos (Art. 14), Organização do Estado, Art. 37 e Militares (Art. 42)',
        'Cargos privativos de brasileiro nato (MP3.COM): Presidente/Vice, Presidente da Câmara, Presidente do Senado, Ministro do STF, Carreira Diplomática, Oficial das Forças Armadas e Ministro da Defesa. Ao militar são proibidas sindicalização e greve; na ativa não pode filiar-se a partido político. Administração (LIMPE): legalidade, impessoalidade, moralidade, publicidade e eficiência.',
      ],
      [
        'pmmg-sd-dc-3',
        '2.3',
        'Defesa do Estado, Forças Armadas (Art. 142), Segurança Pública (Art. 144) e Justiça Militar Estadual (Art. 125 §4º)',
        'Rol do Art. 144 (taxativo segundo STF): PF, PRF, PFF, Polícias Civis, Polícias Militares, Corpos de Bombeiros Militares e Polícias Penais. PM/CBM são forças auxiliares e reserva do Exército, subordinadas aos Governadores. Não cabe HC para analisar o mérito de punição disciplinar militar, apenas sua legalidade. Justiça Militar estadual julga crimes militares, ressalvada a competência do Tribunal do Júri quando a vítima for civil.',
      ],
      [
        'pmmg-sd-dc-4',
        '2.4',
        'Constituição de Minas Gerais, Estado de Defesa/Sítio e Etapas do Concurso PMMG (Edital e Avaliação Psicológica)',
        'No Estado de Defesa, decreto é submetido ao Congresso Nacional em 24h (maioria absoluta). Lembre das fases do concurso PMMG previstas no edital (DRH/CRS nº 11/2022): prova objetiva, avaliação psicológica (avalia características de personalidade, inteligência, atenção e controle emocional para o porte de arma e exercício policial — caráter eliminatório), exame de saúde e TAF.',
      ],
    ]
  ),
  makeSubject(
    'pmmg-sd-rlm',
    'RLM / Estatística',
    7,
    'Conhecimentos Básicos',
    'Anexo B (item 5.1 a 5.10): conjuntos, funções, PA/PG, lógica proposicional, análise combinatória, probabilidade, matemática financeira e estatística descritiva.',
    [
      [
        'pmmg-sd-rlm-1',
        '3.1',
        'Lógica proposicional, conectivos, tabela-verdade, negações (De Morgan), equivalências e diagramas lógicos',
        'Negação de "P e Q": ~P ou ~Q. Negação de "P ou Q": ~P e ~Q. Negação de "Se P, então Q" (MANÉ): mantém P E nega Q (P ∧ ~Q). Equivalência da condicional: contrapositiva (~Q → ~P) ou (~P ∨ Q). Negação de "Todo": existe/algum + não. Negação de "Algum": nenhum.',
      ],
      [
        'pmmg-sd-rlm-2',
        '3.2',
        'Conjuntos, funções, equações, PA/PG, razão, proporção, regra de três, porcentagem e juros',
        'Em conjuntos: n(A∪B) = n(A) + n(B) − n(A∩B). Regra de três composta: identifique se cada grandeza é direta ou inversamente proporcional à incógnita. Aumentos sucessivos não se somam diretamente: multiplique os fatores (ex.: +40% e +10% → 1,4 × 1,1 = 1,54 = +54%). PA: an = a1 + (n−1)·r; PG: an = a1·q^(n−1).',
      ],
      [
        'pmmg-sd-rlm-3',
        '3.3',
        'Análise combinatória (arranjo, permutação, combinação) e probabilidade (condicional e independente)',
        'Pergunte sempre: a ordem importa? Se SIM → Arranjo / Permutação. Se NÃO → Combinação C(n,p) = n! / (p!(n−p)!). Probabilidade = favoráveis / possíveis. Eventos independentes: P(A∩B) = P(A)·P(B). União: P(A∪B) = P(A) + P(B) − P(A∩B).',
      ],
      [
        'pmmg-sd-rlm-4',
        '3.4',
        'Estatística descritiva: média, moda, mediana, variância, desvio-padrão, CV e interpretação de gráficos',
        'Média = soma / n; Mediana = valor central do rol ordenado (média dos 2 centrais se n for par); Moda = mais frequente. Variância é o quadrado do desvio-padrão (DP = √VAR). Na amostra divide-se por (n−1); na população por n. Coeficiente de variação CV = (DP / média) × 100% indica homogeneidade dos dados.',
      ],
    ]
  ),
  makeSubject(
    'pmmg-sd-literatura',
    'Literatura Obrigatória',
    5,
    'Conhecimentos Básicos',
    'Anexo B e cadernos anexos: Vidas Secas (Graciliano Ramos), Campo Geral (Guimarães Rosa), Memórias Póstumas de Brás Cubas e Triste Fim de Policarpo Quaresma.',
    [
      [
        'pmmg-sd-lit-1',
        '4.1',
        'Vidas Secas (Graciliano Ramos) — enredo, estrutura desmontável, personagens e crítica social',
        'Obra do Modernismo (2ª fase, regionalismo de 1930). Família de retirantes nordestinos fugindo da seca: Fabiano (bruto, oprimido pela falta de instrução e pelo Soldado Amarelo), Sinhá Vitória (sonha com cama de couro), os dois meninos (sem nome próprio), papagaio e a cachorra Baleia. Recurso marcante: zoomorfização dos humanos e antropomorfização dos animais. Estrutura em 13 capítulos quase independentes ("romance desmontável").',
      ],
      [
        'pmmg-sd-lit-2',
        '4.2',
        'Campo Geral (Guimarães Rosa) — infância de Miguilim, Mutum, linguagem e foco narrativo',
        'Novela de "Manuelzão e Miguilim" (Corpo de Baile). Protagonizada por Miguilim, menino míope que vive no isolado Mutum sob os olhos sensíveis da infância, cercado por Dito (irmão sabedor), Mãitina, Vó Izidra, Tio Terêz e o pai violento. Marca estética: neologismos, arcaísmos, regionalismos poéticos do sertão mineiro, musicalidade e revelação final com os óculos do doutor.',
      ],
      [
        'pmmg-sd-lit-3',
        '4.3',
        'Escolas literárias, figuras de linguagem e análise textual comparada',
        'Compare Realismo (crítica social e psicológica, ironia, objetividade), Pré-Modernismo (transição crítica, marginalizados e nacionalismo problemático) e Modernismo de 30 (denúncia social e regionalismo crítico). Atenção a metáfora, metonímia, ironia, hipérbole, prosopopeia e discurso indireto livre.',
      ],
      [
        'pmmg-sd-lit-4',
        '4.4',
        'Memórias Póstumas de Brás Cubas (Machado de Assis) e Triste Fim de Policarpo Quaresma (Lima Barreto)',
        'Obras previstas no Anexo B do Edital DRH/CRS nº 11/2022: em "Memórias Póstumas" (Realismo, 1881), o defunto-autor ironiza a elite oitocentista com digressões, metalinguagem e pessimismo ("não tive filhos, não transmiti a nenhuma criatura o legado da nossa miséria"). Em "Policarpo Quaresma" (Pré-Modernismo, 1915), o major ufanista sofre três desilusões (cultural/tupi, agrícola e política na Revolta da Armada), criticando o nacionalismo ingênuo.',
      ],
    ]
  ),
  makeSubject(
    'pmmg-sd-ingles',
    'Inglês',
    5,
    'Conhecimentos Básicos',
    'Anexo B (item 3.1–3.2): compreensão textual em inglês, tirinhas/notícias, tempos verbais, preposições, pronomes e falsos cognatos.',
    [
      [
        'pmmg-sd-ing-1',
        '5.1',
        'Estratégias de leitura (skimming, scanning), ideia principal e inferência em notícias e tirinhas',
        'Use skimming (leitura rápida do título, primeiro/último parágrafo) para captar o tema global e scanning para localizar datas, números, nomes e termos específicos pedidos pelo enunciado. Em tirinhas, observe a quebra de expectativa e o humor visual.',
      ],
      [
        'pmmg-sd-ing-2',
        '5.2',
        'Tempos verbais, modais, preposições (in/on/at/for/to), pronomes relativos e voz passiva',
        'Simple Present (rotina/fatos), Simple Past (passado definido), Present Continuous (be + -ing, ação em curso), Present Perfect (have/has + particípio, ligação com o presente) e Future (will / going to). Pronomes relativos: who (pessoas), which (coisas), whose (posse), where (lugar).',
      ],
      [
        'pmmg-sd-ing-3',
        '5.3',
        'Cognatos, falsos cognatos (false friends), prefixos, sufixos e conectivos discursivos',
        'Atenção aos falsos cognatos clássicos: actually (na verdade), pretend (fingir), push (empurrar), parents (pais), novel (romance), library (biblioteca), attend (participar/frequentar). Conectivos: however/although (contraste), therefore/thus (conclusão), because/since (causa), moreover/besides (adição).',
      ],
    ]
  ),
  makeSubject(
    'pmmg-sd-lindb',
    'LINDB',
    5,
    'Conhecimentos Específicos',
    'Decreto-Lei nº 4.657/1942 (renomeado pela Lei 12.376/2010): vigência, revogação, integração, DIP básico e Arts. 20–30 (Lei 13.655/2018).',
    [
      [
        'pmmg-sd-lindb-1',
        '6.1',
        'Vigência da lei (vacatio legis — 45 dias / 3 meses), obrigatoriedade e erro de direito (Arts. 1º a 3º)',
        'Síntese do mapa mental: Decreto-Lei nº 4.657/42 (antiga LICC, renomeada pela Lei 12.376/10). Salvo disposição contrária, entra em vigor em 45 dias no Brasil e 3 meses no estrangeiro quando admitida. Correções antes de entrar em vigor reiniciam o prazo; correções a lei já em vigor consideram-se lei nova. Art. 3º: ninguém se escusa de cumprir a lei alegando que não a conhece.',
      ],
      [
        'pmmg-sd-lindb-2',
        '6.2',
        'Revogação (ab-rogação x derrogação), repristinação expressa e especialidade (Art. 2º)',
        'Lei de vigência indeterminada vigora até outra modificá-la ou revogá-la. Ab-rogação = revogação total; Derrogação = revogação parcial. Lei nova com disposições gerais ou especiais a par das já existentes NÃO revoga nem modifica a anterior. Vedada a repristinação automática — só ocorre por disposição expressa em contrário.',
      ],
      [
        'pmmg-sd-lindb-3',
        '6.3',
        'Integração (analogia, costumes, princípios gerais) e interpretação teleológica/social (Arts. 4º e 5º)',
        'Diante de omissão legal (lacuna), o juiz decide seguindo a ordem: 1º Analogia → 2º Costumes → 3º Princípios Gerais do Direito. Art. 5º: na aplicação da lei, o juiz atenderá aos fins sociais a que ela se dirige e às exigências do bem comum.',
      ],
      [
        'pmmg-sd-lindb-4',
        '6.4',
        'Direito intertemporal (Art. 6º) e noções de Direito Internacional Privado (Arts. 7º a 19)',
        'A lei em vigor tem efeito imediato e geral, respeitando: ato jurídico perfeito (consumado segundo a lei do tempo), direito adquirido e coisa julgada (decisão judicial irrecorrível). Arts. 7º–19: domicílio rege começo/fim da personalidade, nome, capacidade e família; no casamento no Brasil aplicam-se impedimentos dirimentes e formalidades brasileiras; regime de bens segue o domicílio dos nubentes (ou primeiro domicílio conjugal se diverso); bens seguem a lei de situação (Art. 8º); sucessão segue domicílio do defunto (Art. 10).',
      ],
      [
        'pmmg-sd-lindb-5',
        '6.5',
        'Segurança jurídica e eficiência na criação e aplicação do direito público (Arts. 20 a 30 — Lei 13.655/18)',
        'Não se decide com base em valores jurídicos abstratos sem considerar consequências práticas (Art. 20). Decisão de invalidação deve indicar consequências e condições de regularização (Art. 21). Regime de transição proporcional quando nova interpretação impuser dever inédito (Art. 23). Art. 28: agente público responde pessoalmente apenas em caso de dolo ou erro grosseiro. Arts. 26/27/30: compromisso administrativo, compensação motivada e aumento da segurança jurídica por regulamentos/súmulas.',
      ],
    ]
  ),
  makeSubject(
    'pmmg-sd-dudh',
    'DUDH',
    4,
    'Conhecimentos Específicos',
    'Declaração Universal dos Direitos Humanos (Resolução 217-A AG/ONU, 1948): natureza jurídica e Arts. 1º a 30.',
    [
      [
        'pmmg-sd-dudh-1',
        '7.1',
        'Contexto histórico, natureza jurídica (Resolução AG/ONU 217-A) e preâmbulo',
        'Adotada em 10/12/1948 pela Assembleia Geral da ONU (não é tratado formal, mas resolução de enorme força político-moral e costumeira). Nasceu após a 2ª Guerra Mundial como ideal comum a atingir por todos os povos.',
      ],
      [
        'pmmg-sd-dudh-2',
        '7.2',
        'Liberdade, igualdade, não discriminação e vedação à escravidão/tortura (Arts. 1º a 5º)',
        'Todos nascem livres e iguais em dignidade e direitos (Art. 1º), sem distinção de raça, cor, sexo, língua, religião, opinião ou condição política do território (Art. 2º). Direito à vida, liberdade e segurança pessoal (Art. 3º). Proibição absoluta de escravidão/tráfico de escravos (Art. 4º) e de tortura ou tratamento cruel/desumano/degradante (Art. 5º).',
      ],
      [
        'pmmg-sd-dudh-3',
        '7.3',
        'Garantias judiciais, presunção de inocência, asilo, privacidade e liberdades públicas (Arts. 6º a 21)',
        'Reconhecimento como pessoa perante a lei (Art. 6º), remédio efetivo nos tribunais nacionais (Art. 8º), tribunal independente e imparcial (Art. 10), presunção de inocência e irretroatividade penal (Art. 11). Locomoção dentro das fronteiras de cada Estado (Art. 13). Asilo (Art. 14) não cabe em crimes comuns nem atos contrários aos princípios da ONU. Nacionalidade (Art. 15), família (Art. 16), propriedade (Art. 17), opinião e expressão (Art. 19).',
      ],
      [
        'pmmg-sd-dudh-4',
        '7.4',
        'Direitos econômicos, sociais, culturais, instrução, deveres e vedação ao abuso (Arts. 22 a 30)',
        'Seguridade social (Art. 22), trabalho e férias remuneradas periódicas — sem fixar limite de 44h ou 1/3 (Art. 24). Instrução (Art. 26): gratuita ao menos nos graus elementares/fundamentais; elementar é obrigatória; superior acessível baseada no mérito; pais têm prioridade na escolha do gênero. Art. 29: deveres para com a comunidade. Art. 30: nenhum Estado/grupo/pessoa pode destruir os direitos da Declaração.',
      ],
    ]
  ),
  makeSubject(
    'pmmg-sd-cadh',
    'CADH',
    4,
    'Conhecimentos Específicos',
    'Convenção Americana sobre Direitos Humanos / Pacto de San José da Costa Rica (Decreto nº 678/1992): garantias e Sistema Interamericano.',
    [
      [
        'pmmg-sd-cadh-1',
        '8.1',
        'Deveres dos Estados, vida (pena de morte), integridade e liberdade pessoal (Arts. 1º a 7º)',
        'Assinada em 1969, incorporada no Brasil pelo Decreto nº 678/1992 (status supralegal segundo STF, RE 466.343). Proteção à vida desde a concepção (em geral, Art. 4º); pena de morte não pode ser restabelecida nem ampliada e não se aplica a menores de 18, maiores de 70 ou gestantes. Proibida prisão civil por dívida, salvo inadimplemento de obrigação alimentar (Art. 7.7). Processados devem ficar separados dos condenados (Art. 5.4).',
      ],
      [
        'pmmg-sd-cadh-2',
        '8.2',
        'Garantias judiciais, audiência de custódia (Art. 7.5), indenização e proteção familiar (Arts. 8º a 25)',
        'Audiência de custódia: toda pessoa detida deve ser conduzida sem demora à presença de juiz (Art. 7.5). Art. 10: direito a indenização por erro judiciário. Art. 11: honra e dignidade. Art. 13: proibida propaganda a favor da guerra e apologia ao ódio nacional/racial/religioso. Art. 17: família como elemento natural; casamento exige livre e pleno consentimento.',
      ],
      [
        'pmmg-sd-cadh-3',
        '8.3',
        'Direitos progressivos (Art. 26) e suspensão de garantias em emergência (Art. 27)',
        'O Art. 26 trata do desenvolvimento progressivo dos direitos econômicos, sociais e culturais (detalhados no Protocolo de San Salvador). Em guerra ou perigo público, o Estado pode suspender algumas garantias temporariamente, mas NUNCA direitos inderrogáveis (vida, integridade, proibição da escravidão, legalidade/retroatividade, consciência/religião, família, nome, criança, nacionalidade, direitos políticos e garantias judiciais indispensáveis).',
      ],
      [
        'pmmg-sd-cadh-4',
        '8.4',
        'Sistema Interamericano: Comissão IDH x Corte IDH (composição, petições e competências)',
        'Dois órgãos competentes (Art. 33): Comissão Interamericana (7 membros, pode receber petições individuais, de grupos ou ONGs reconhecidas; exige esgotamento prévio dos recursos internos e ausência de litispendência internacional — Art. 46; prazo de 3 meses para relatório do Art. 51) e Corte Interamericana (7 juízes, SOMENTE Estados-Partes e Comissão podem submeter casos à Corte — Art. 61). Juízes e membros gozam de imunidades diplomáticas. A Corte também exerce competência consultiva.',
      ],
    ]
  ),
];

const PMMG_OFICIAL_CATALOG: MateriaSubject[] = [
  makeSubject(
    'pmmg-of-constitucional',
    'Direito Constitucional',
    7,
    'Conhecimentos Específicos',
    'Controle de constitucionalidade, Direitos Fundamentais, Forças Auxiliares (Art. 42 e 144) e Justiça Militar.',
    [
      ['pmmg-of-dc-1', '1.1', 'Teoria da Constituição, aplicabilidade das normas e Controle de Constitucionalidade'],
      ['pmmg-of-dc-2', '1.2', 'Direitos e Garantias Fundamentais e remédios constitucionais'],
      ['pmmg-of-dc-3', '1.3', 'Organização dos Poderes, Militares dos Estados (Art. 42) e Justiça Militar Estadual (Art. 125 §4º)'],
      ['pmmg-of-dc-4', '1.4', 'Segurança Pública (Art. 144 CF/88) e Constituição Estadual de MG'],
    ]
  ),
  makeSubject(
    'pmmg-of-penal',
    'Direito Penal',
    7,
    'Conhecimentos Específicos',
    'Teoria geral do crime, concurso de pessoas/crimes, crimes contra a pessoa, patrimônio e Administração Pública.',
    [
      ['pmmg-of-dp-1', '2.1', 'Aplicação da lei penal, Teoria do Crime (tipicidade, ilicitude, culpabilidade)'],
      ['pmmg-of-dp-2', '2.2', 'Erro de tipo, erro de proibição, concurso de pessoas e concurso de crimes'],
      ['pmmg-of-dp-3', '2.3', 'Crimes contra a Pessoa, contra o Patrimônio e contra a Administração Pública'],
    ]
  ),
  makeSubject(
    'pmmg-of-penal-militar',
    'Direito Penal Militar',
    6,
    'Conhecimentos Específicos',
    'Código Penal Militar (CPM): crime militar próprio/impróprio, art. 9º, penas militares, deserção e insubordinação.',
    [
      ['pmmg-of-dpm-1', '3.1', 'Aplicação da Lei Penal Militar e Conceito de Crime Militar (Art. 9º e 10 do CPM)'],
      ['pmmg-of-dpm-2', '3.2', 'Imputabilidade, excludentes militares e penas principais/acessórias no CPM'],
      ['pmmg-of-dpm-3', '3.3', 'Crimes contra a Autoridade ou Disciplina Militar: motim, revolta, insubordinação e desacato'],
      ['pmmg-of-dpm-4', '3.4', 'Crimes contra o Serviço Militar e Dever Militar: deserção, abandono de posto e embriaguez'],
    ]
  ),
  makeSubject(
    'pmmg-of-processual-penal',
    'Direito Processual Penal',
    6,
    'Conhecimentos Específicos',
    'Inquérito Policial, CPPM comparativo, prisões cautelares, provas, cadeia de custódia e nulidades.',
    [
      ['pmmg-of-dpp-1', '4.1', 'Sistemas processuais, Inquérito Policial e Ação Penal'],
      ['pmmg-of-dpp-2', '4.2', 'Provas no CPP, cadeia de custódia e interceptações'],
      ['pmmg-of-dpp-3', '4.3', 'Prisão em flagrante, preventiva, temporária e liberdade provisória'],
      ['pmmg-of-dpp-4', '4.4', 'Competência da Justiça Militar e Polícia Judiciária Militar (IPM)'],
    ]
  ),
  makeSubject(
    'pmmg-of-portugues',
    'Língua Portuguesa',
    6,
    'Conhecimentos Básicos',
    'Interpretação avançada, coesão, sintaxe, concordância, regência, crase e reescrita formal padrão CRS.',
    [
      ['pmmg-of-lp-1', '5.1', 'Interpretação de texto argumentativo/jurídico, pressupostos e subentendidos'],
      ['pmmg-of-lp-2', '5.2', 'Sintaxe, concordância, regência verbal/nominal e emprego da crase'],
      ['pmmg-of-lp-3', '5.3', 'Pontuação, coesão referencial/sequencial e redação oficial'],
    ]
  ),
  makeSubject(
    'pmmg-of-administrativo',
    'Direito Administrativo',
    5,
    'Conhecimentos Específicos',
    'Princípios, poderes administrativos, atos administrativos, licitações (Lei 14.133/21) e improbidade.',
    [
      ['pmmg-of-da-1', '6.1', 'Regime jurídico administrativo, princípios e Poderes (hierárquico, disciplinar, polícia)'],
      ['pmmg-of-da-2', '6.2', 'Atos administrativos: elementos, atributos, extinção e convalidação'],
      ['pmmg-of-da-3', '6.3', 'Licitações (Lei 14.133/2021), responsabilidade civil e Lei de Improbidade'],
    ]
  ),
  makeSubject(
    'pmmg-of-extravagante',
    'Legislação Extravagante',
    4,
    'Conhecimentos Específicos',
    'Estatuto dos Militares de MG (Lei 5.301/69), CEDM (Lei 14.310/02), Abuso de Autoridade, Drogas e Maria da Penha.',
    [
      ['pmmg-of-le-1', '7.1', 'EMEMG (Lei 5.301/69) e Código de Ética e Disciplina dos Militares de MG (Lei 14.310/02)'],
      ['pmmg-of-le-2', '7.2', 'Lei de Abuso de Autoridade (13.869/19), Tortura (9.455/97) e Desarmamento (10.826/03)'],
      ['pmmg-of-le-3', '7.3', 'Lei de Drogas (11.343/06), Maria da Penha (11.340/06) e Crime Organizado (12.850/13)'],
    ]
  ),
  makeSubject(
    'pmmg-of-dh',
    'Direitos Humanos',
    4,
    'Conhecimentos Específicos',
    'Sistema Global e Interamericano, controle de convencionalidade, DUDH e Direitos Humanos na atividade militar.',
    [
      ['pmmg-of-dh-1', '8.1', 'Teoria Geral, constitucionalização dos tratados (Art. 5º §3º) e controle de convencionalidade'],
      ['pmmg-of-dh-2', '8.2', 'DUDH, Pacto de San José e Código de Conduta para Encarregados da Aplicação da Lei'],
    ]
  ),
  makeSubject(
    'pmmg-of-rlm',
    'RLM / Estatística',
    3,
    'Conhecimentos Básicos',
    'Lógica proposicional, inferência, probabilidade e estatística aplicada a indicadores criminais.',
    [
      ['pmmg-of-rlm-1', '9.1', 'Lógica proposicional, argumentação e diagramas de conjuntos'],
      ['pmmg-of-rlm-2', '9.2', 'Estatística descritiva, medidas de dispersão e probabilidade'],
    ]
  ),
  makeSubject(
    'pmmg-of-ingles',
    'Inglês',
    2,
    'Conhecimentos Básicos',
    'Compreensão textual e gramática instrumental aplicada a textos institucionais e segurança.',
    [
      ['pmmg-of-ing-1', '10.1', 'Interpretação de textos em inglês, conectivos e vocabulário técnico'],
    ]
  ),
];

const CBMMG_SOLDADO_CATALOG: MateriaSubject[] = [
  makeSubject(
    'cbmmg-sd-portugues',
    'Língua Portuguesa',
    10,
    'Conhecimentos Básicos',
    'Interpretação textual, classes gramaticais, sintaxe, concordância, crase e pontuação no padrão IDECAN / AOCP.',
    [
      ['cbm-sd-lp-1', '1.1', 'Interpretação de textos, gêneros discursivos e inferência'],
      ['cbm-sd-lp-2', '1.2', 'Morfologia, verbos, pronomes e colocação pronominal'],
      ['cbm-sd-lp-3', '1.3', 'Sintaxe, concordância, regência, crase e pontuação'],
    ]
  ),
  makeSubject(
    'cbmmg-sd-matematica',
    'Matemática',
    8,
    'Conhecimentos Básicos',
    'Funções, equações, trigonometria, geometria plana e espacial, probabilidade e análise combinatória.',
    [
      ['cbm-sd-mat-1', '2.1', 'Conjuntos numéricos, porcentagem, razão/proporção e regra de três'],
      ['cbm-sd-mat-2', '2.2', 'Funções (1º e 2º graus, exponencial e logarítmica) e equações'],
      ['cbm-sd-mat-3', '2.3', 'Geometria plana e espacial: áreas, volumes e Teorema de Pitágoras'],
      ['cbm-sd-mat-4', '2.4', 'Trigonometria no triângulo retângulo, PA/PG e análise combinatória'],
    ]
  ),
  makeSubject(
    'cbmmg-sd-fisica',
    'Física',
    7,
    'Conhecimentos Específicos',
    'Mecânica (Leis de Newton, cinemática, trabalho e energia), hidrostática, termologia e eletricidade.',
    [
      ['cbm-sd-fis-1', '3.1', 'Cinemática escalar e vetorial (MRU, MRUV e queda livre)'],
      ['cbm-sd-fis-2', '3.2', 'Dinâmica: Leis de Newton, atrito, trabalho, potência e energia mecânica'],
      ['cbm-sd-fis-3', '3.3', 'Hidrostática (Pascal, Arquimedes, pressão e empuxo) — essencial para bombeiros'],
      ['cbm-sd-fis-4', '3.4', 'Termologia, calorimetria, propagação do calor e eletrodinâmica básica'],
    ]
  ),
  makeSubject(
    'cbmmg-sd-quimica',
    'Química',
    6,
    'Conhecimentos Específicos',
    'Substâncias e misturas, estequiometria, combustão, soluções, funções inorgânicas e gases.',
    [
      ['cbm-sd-qui-1', '4.1', 'Estrutura atômica, tabela periódica e ligações químicas'],
      ['cbm-sd-qui-2', '4.2', 'Funções inorgânicas (ácidos, bases, sais e óxidos) e pH'],
      ['cbm-sd-qui-3', '4.3', 'Reações químicas, estequiometria, termoquímica e reações de combustão'],
      ['cbm-sd-qui-4', '4.4', 'Gases perfeitos, soluções e produtos perigosos'],
    ]
  ),
  makeSubject(
    'cbmmg-sd-biologia',
    'Biologia',
    6,
    'Conhecimentos Específicos',
    'Fisiologia humana (sistemas respiratório, cardiovascular e nervoso), citologia, ecologia e primeiros socorros biológicos.',
    [
      ['cbm-sd-bio-1', '5.1', 'Citologia, bioquímica celular e metabolismo energético'],
      ['cbm-sd-bio-2', '5.2', 'Fisiologia humana: sistemas respiratório, circulatório, nervoso e homeostase'],
      ['cbm-sd-bio-3', '5.3', 'Ecologia, ciclos biogeoquímicos, biomas brasileiros e impactos ambientais'],
    ]
  ),
  makeSubject(
    'cbmmg-sd-dh',
    'Direitos Humanos',
    5,
    'Conhecimentos Específicos',
    'Direitos fundamentais, DUDH, igualdade racial, grupos vulneráveis e atuação humanitária do Bombeiro Militar.',
    [
      ['cbm-sd-dh-1', '6.1', 'DUDH (1948), Constituição Federal Art. 5º e dignidade da pessoa humana'],
      ['cbm-sd-dh-2', '6.2', 'Proteção a vulneráveis, defesa civil e ética no atendimento emergencial'],
    ]
  ),
  makeSubject(
    'cbmmg-sd-geografia',
    'Geografia',
    4,
    'Conhecimentos Básicos',
    'Cartografia, clima e relevo de Minas Gerais e do Brasil, hidrografia, urbanização e desastres naturais.',
    [
      ['cbm-sd-geo-1', '7.1', 'Geografia de Minas Gerais e do Brasil: relevo, clima, biomas e bacias hidrográficas'],
      ['cbm-sd-geo-2', '7.2', 'Cartografia, fusos horários, urbanização e gestão de riscos ambientais'],
    ]
  ),
  makeSubject(
    'cbmmg-sd-historia',
    'História',
    4,
    'Conhecimentos Básicos',
    'História do Brasil e de Minas Gerais (Inconfidência, República, Era Vargas, Redemocratização).',
    [
      ['cbm-sd-his-1', '8.1', 'Brasil Colônia, Ciclo do Ouro em Minas Gerais e Inconfidência Mineira'],
      ['cbm-sd-his-2', '8.2', 'Brasil Império, República Velha, Era Vargas e Constituição de 1988'],
    ]
  ),
];

const CBMMG_OFICIAL_CATALOG: MateriaSubject[] = [
  ...CBMMG_SOLDADO_CATALOG.map((subj) => ({
    ...subj,
    id: subj.id.replace('cbmmg-sd-', 'cbmmg-of-'),
    items: subj.items.map((it) => ({
      ...it,
      id: it.id.replace('cbm-sd-', 'cbm-of-'),
    })),
  })),
  makeSubject(
    'cbmmg-of-redacao',
    'Redação',
    10,
    'Conhecimentos Específicos',
    'Texto dissertativo-argumentativo padrão IDECAN/AOCP: tese clara, repertório, coesão e proposta de intervenção.',
    [
      ['cbm-of-red-1', '9.1', 'Estrutura da dissertação-argumentativa: introdução, tese e projeto de texto'],
      ['cbm-of-red-2', '9.2', 'Desenvolvimento com repertório sociocultural, coesão interparágrafos e norma culta'],
      ['cbm-of-red-3', '9.3', 'Temas de defesa civil, emergência climática, segurança e cidadania'],
    ]
  ),
  makeSubject(
    'cbmmg-of-ingles',
    'Inglês',
    3,
    'Conhecimentos Básicos',
    'Leitura instrumental em inglês: interpretação de textos científicos, ambientais e protocolos internacionais.',
    [
      ['cbm-of-ing-1', '10.1', 'Compreensão de textos em inglês, conectivos, tempos verbais e vocabulário'],
    ]
  ),
];

const TRT4_TECNICO_CATALOG: MateriaSubject[] = [
  makeSubject(
    'trt4-tj-trabalho',
    'Direito do Trabalho',
    8,
    'Conhecimentos Específicos',
    'Núcleo de peso máximo (Peso 2 · FCC): relação de trabalho e emprego, contrato individual, duração do trabalho, férias, remuneração, alteração/suspensão e rescisão na CLT.',
    [
      ['trt4-tj-dt-1', '1.1', 'Princípios do Direito do Trabalho, fontes, irrenunciabilidade e relação de emprego (Arts. 2º e 3º CLT)'],
      ['trt4-tj-dt-2', '1.2', 'Contrato individual de trabalho, teletrabalho, intermitente, alteração, suspensão e interrupção'],
      ['trt4-tj-dt-3', '1.3', 'Jornada de trabalho, horas extras, banco de horas, intervalos, repouso semanal e férias'],
      ['trt4-tj-dt-4', '1.4', 'Salário, remuneração, equiparação salarial, adicionais (noturno, insalubridade, periculosidade) e FGTS'],
      ['trt4-tj-dt-5', '1.5', 'Extinção do contrato: justa causa, rescisão indireta, aviso prévio, estabilidades e trabalho da mulher/menor'],
    ]
  ),
  makeSubject(
    'trt4-tj-proc-trabalho',
    'Direito Processual do Trabalho',
    7,
    'Conhecimentos Específicos',
    'Núcleo de peso máximo (Peso 2 · FCC): organização da Justiça do Trabalho, competência, prazos, ritos (ordinário/sumaríssimo), audiências, provas, recursos trabalhistas e execução.',
    [
      ['trt4-tj-dpt-1', '2.1', 'Princípios, organização e competência material/territorial da Justiça do Trabalho (Art. 114 CF e CLT)'],
      ['trt4-tj-dpt-2', '2.2', 'Atos, termos, prazos em dias úteis, nulidades processuais e jus postulandi'],
      ['trt4-tj-dpt-3', '2.3', 'Procedimento ordinário e sumaríssimo, audiência trabalhista, revelia, conciliação e provas'],
      ['trt4-tj-dpt-4', '2.4', 'Sistema recursal trabalhista: RO, RR, Agravo de Instrumento, Agravo de Petição, Embargos e prazos (8 dias)'],
      ['trt4-tj-dpt-5', '2.5', 'Liquidação de sentença, execução trabalhista, embargos à execução e prescrição intercorrente'],
    ]
  ),
  makeSubject(
    'trt4-tj-portugues',
    'Língua Portuguesa',
    14,
    'Conhecimentos Básicos',
    'Maior bloco de Conhecimentos Gerais na FCC (14q · peso 1): interpretação inferencial, reescrita de frases, vozes verbais, pronomes, crase, concordância e pontuação.',
    [
      ['trt4-tj-lp-1', '3.1', 'Compreensão e interpretação de textos literários, jornalísticos e argumentativos (padrão FCC)'],
      ['trt4-tj-lp-2', '3.2', 'Reescrita de frases, equivalência semântica, coesão e emprego de conectivos'],
      ['trt4-tj-lp-3', '3.3', 'Verbos (tempos, modos, correlação verbal e vozes ativa/passiva) e colocação pronominal'],
      ['trt4-tj-lp-4', '3.4', 'Concordância verbal e nominal, regência, crase e pontuação rigorosa'],
    ]
  ),
  makeSubject(
    'trt4-tj-constitucional',
    'Direito Constitucional',
    6,
    'Conhecimentos Específicos',
    'Conhecimentos Específicos (Peso 2 · FCC): direitos fundamentais, organização do Estado/Poderes, Poder Judiciário e Tribunais do Trabalho (Arts. 92–116 CF/88).',
    [
      ['trt4-tj-dc-1', '4.1', 'Princípios fundamentais, Direitos e Garantias Fundamentais (Art. 5º), Direitos Sociais (Arts. 6º–11)'],
      ['trt4-tj-dc-2', '4.2', 'Organização do Estado, Administração Pública (Arts. 37–41) e repartição de competências'],
      ['trt4-tj-dc-3', '4.3', 'Poder Judiciário, Conselho Nacional de Justiça (CNJ) e Justiça do Trabalho (Arts. 111–116 CF/88)'],
    ]
  ),
  makeSubject(
    'trt4-tj-administrativo',
    'Direito Administrativo',
    5,
    'Conhecimentos Específicos',
    'Conhecimentos Específicos (Peso 2 · FCC): princípios, atos, licitações (Lei 14.133/21), improbidade (Lei 8.429/92 atualizada) e Regime Jurídico dos Servidores (Lei 8.112/90).',
    [
      ['trt4-tj-da-1', '5.1', 'Princípios, organização administrativa (direta/indireta) e Poderes Administrativos'],
      ['trt4-tj-da-2', '5.2', 'Atos administrativos: requisitos, atributos, classificação, anulação e revogação'],
      ['trt4-tj-da-3', '5.3', 'Lei nº 8.112/1990: provimento, vacância, direitos, deveres, proibições e PAD'],
      ['trt4-tj-da-4', '5.4', 'Licitações e Contratos (Lei 14.133/2021), Responsabilidade Civil e Improbidade (Lei 14.230/21)'],
    ]
  ),
  makeSubject(
    'trt4-tj-adm-publica',
    'Noções de Administração Pública',
    4,
    'Conhecimentos Específicos',
    'Conhecimentos Específicos (Peso 2 · FCC): planejamento estratégico, gestão por competências, processos, qualidade no atendimento e orçamento público (PPA, LDO, LOA).',
    [
      ['trt4-tj-ap-1', '6.1', 'Modelos de Administração Pública (patrimonialista, burocrática e gerencial) e Governança'],
      ['trt4-tj-ap-2', '6.2', 'Planejamento, PDCA, matriz SWOT, BSC, gestão de processos e gestão por competências'],
      ['trt4-tj-ap-3', '6.3', 'Noções de Orçamento Público: PPA, LDO, LOA, princípios orçamentários e Lei 4.320/64'],
    ]
  ),
  makeSubject(
    'trt4-tj-rlm',
    'Raciocínio Lógico Matemático',
    6,
    'Conhecimentos Básicos',
    'Conhecimentos Gerais (Peso 1 · FCC): proposições, equivalências, porcentagem, regra de três, sequências e análise combinatória.',
    [
      ['trt4-tj-rlm-1', '7.1', 'Estruturas lógicas, negações, equivalências e lógica de argumentação'],
      ['trt4-tj-rlm-2', '7.2', 'Razão, proporção, porcentagem, juros e regra de três simples e composta'],
      ['trt4-tj-rlm-3', '7.3', 'Sequências numéricas/lógicas, conjuntos, contagem e probabilidade básica'],
    ]
  ),
  makeSubject(
    'trt4-tj-informatica',
    'Noções de Informática / LGPD',
    4,
    'Conhecimentos Básicos',
    'Conhecimentos Gerais (Peso 1 · FCC): PJe / sistemas judiciais, suítes de escritório, redes, segurança da informação e LGPD (Lei 13.709/2018).',
    [
      ['trt4-tj-inf-1', '8.1', 'Windows/Linux, editores de texto, planilhas (fórmulas e funções) e navegadores'],
      ['trt4-tj-inf-2', '8.2', 'Segurança da informação, certificação digital, PJe e backup em nuvem'],
      ['trt4-tj-inf-3', '8.3', 'Lei Geral de Proteção de Dados (LGPD — Lei nº 13.709/2018): princípios, bases legais e dados sensíveis'],
    ]
  ),
  makeSubject(
    'trt4-tj-regimento',
    'Regimento Interno TRT-4 e Ética',
    3,
    'Conhecimentos Básicos',
    'Conhecimentos Gerais (Peso 1 · FCC): Regimento Interno do TRT da 4ª Região, órgãos julgadores, competências, ética no serviço público (Decreto 1.171/94 e Resolução CNJ).',
    [
      ['trt4-tj-reg-1', '9.1', 'Estrutura do TRT-4: Tribunal Pleno, Órgão Especial, Turmas, Seções Especializadas e Presidência'],
      ['trt4-tj-reg-2', '9.2', 'Competências regimentais, sessões de julgamento, ordem dos processos e prazos internos'],
      ['trt4-tj-reg-3', '9.3', 'Ética no Serviço Público (Decreto 1.171/94), assédio moral/sexual e Resolução CNJ nº 351/2020'],
    ]
  ),
  makeSubject(
    'trt4-tj-dh-pcd',
    'Direitos Humanos e Acessibilidade',
    3,
    'Conhecimentos Básicos',
    'Conhecimentos Gerais (Peso 1 · FCC): Estatuto da Pessoa com Deficiência (Lei 13.146/2015), Resolução CNJ nº 401/2021 e Direitos Humanos aplicados ao Judiciário.',
    [
      ['trt4-tj-dh-1', '10.1', 'Estatuto da Pessoa com Deficiência (Lei 13.146/2015): acessibilidade, adaptações razoáveis e atendimento prioritário'],
      ['trt4-tj-dh-2', '10.2', 'Resolução CNJ nº 401/2021, direitos das mulheres, equidade racial e sustentabilidade (ODS/CNJ)'],
    ]
  ),
];

const TRT4_ANALISTA_CATALOG: MateriaSubject[] = [
  makeSubject(
    'trt4-aj-trabalho',
    'Direito do Trabalho',
    7,
    'Conhecimentos Específicos',
    'Núcleo de peso máximo (Peso 2 · FCC): teoria geral, terceirização, grupo econômico, jornada, remuneração, direito coletivo e jurisprudência do TST/STF.',
    [
      ['trt4-aj-dt-1', '1.1', 'Princípios, fontes, eficácia da norma trabalhista, grupo econômico, sucessão de empregadores e terceirização'],
      ['trt4-aj-dt-2', '1.2', 'Relação de emprego, modalidades contratuais, alteração, suspensão, interrupção e teletrabalho'],
      ['trt4-aj-dt-3', '1.3', 'Duração do trabalho, sobrejornada, intervalos, férias e trabalho em condições especiais'],
      ['trt4-aj-dt-4', '1.4', 'Remuneração, equiparação salarial, rescisão, aviso prévio, estabilidades provisórias e prescrição trabalhista'],
      ['trt4-aj-dt-5', '1.5', 'Direito Coletivo do Trabalho: sindicatos, negociação coletiva (Tema 1046 STF), greve e convenções da OIT'],
    ]
  ),
  makeSubject(
    'trt4-aj-proc-trabalho',
    'Direito Processual do Trabalho',
    6,
    'Conhecimentos Específicos',
    'Núcleo de peso máximo (Peso 2 · FCC): competência EC 45/04, ritos, incidentes, recursos trabalhistas, ação rescisória, mandado de segurança e execução.',
    [
      ['trt4-aj-dpt-1', '2.1', 'Competência da Justiça do Trabalho (Art. 114 CF/88), prevenção, conexão e conflitos de competência'],
      ['trt4-aj-dpt-2', '2.2', 'Partes, procuradores, honorários sucumbenciais, nulidades e procedimentos (ordinário, sumaríssimo e inquérito)'],
      ['trt4-aj-dpt-3', '2.3', 'Provas, distribuição do ônus, audiência, sentença, coisa julgada e ação rescisória trabalhista'],
      ['trt4-aj-dpt-4', '2.4', 'Recursos no Processo do Trabalho: RO, RR (transcendência), Embargos no TST, Agravos e incidente de recursos repetitivos'],
      ['trt4-aj-dpt-5', '2.5', 'Execução trabalhista, desconsideração da personalidade jurídica (IDPJ), penhora e Súmulas/OJs do TST'],
    ]
  ),
  makeSubject(
    'trt4-aj-portugues',
    'Língua Portuguesa',
    14,
    'Conhecimentos Básicos',
    'Conhecimentos Gerais (14q · Peso 1 · FCC): interpretação textual complexa, reescrita, semântica, concordância, regência, crase e pontuação.',
    [
      ['trt4-aj-lp-1', '3.1', 'Interpretação de textos dissertativos e literários, inferência e argumentos'],
      ['trt4-aj-lp-2', '3.2', 'Reescrita de períodos, correlação de tempos verbais, vozes verbais e conectores'],
      ['trt4-aj-lp-3', '3.3', 'Concordância, regência, crase, colocação pronominal e pontuação padrão FCC'],
    ]
  ),
  makeSubject(
    'trt4-aj-constitucional',
    'Direito Constitucional',
    5,
    'Conhecimentos Específicos',
    'Conhecimentos Específicos (Peso 2 · FCC): controle de constitucionalidade, direitos fundamentais e sociais, organização do Estado e Poder Judiciário.',
    [
      ['trt4-aj-dc-1', '4.1', 'Teoria constitucional, eficácia das normas e Controle de Constitucionalidade (ADI, ADC, ADPF)'],
      ['trt4-aj-dc-2', '4.2', 'Direitos fundamentais, direitos sociais trabalhistas (Arts. 7º–11) e remédios constitucionais'],
      ['trt4-aj-dc-3', '4.3', 'Administração Pública na CF/88 e Poder Judiciário (STF, TST, CNJ e TRTs)'],
    ]
  ),
  makeSubject(
    'trt4-aj-administrativo',
    'Direito Administrativo',
    4,
    'Conhecimentos Específicos',
    'Conhecimentos Específicos (Peso 2 · FCC): atos, poderes, licitações (14.133/21), servidores (Lei 8.112/90), improbidade e controle da Administração.',
    [
      ['trt4-aj-da-1', '5.1', 'Regime jurídico administrativo, princípios, organização administrativa e Poderes'],
      ['trt4-aj-da-2', '5.2', 'Atos administrativos, responsabilidade civil do Estado e controle administrativo/judicial'],
      ['trt4-aj-da-3', '5.3', 'Lei 8.112/90, Lei 14.133/21 (Licitações e Contratos) e Improbidade Administrativa (Lei 14.230/21)'],
    ]
  ),
  makeSubject(
    'trt4-aj-proc-civil',
    'Direito Processual Civil',
    4,
    'Conhecimentos Específicos',
    'Conhecimentos Específicos (Peso 2 · FCC): aplicação subsidiária e supletiva do CPC/2015 (Art. 15 CPC e Art. 769 CLT), tutelas, provas e recursos.',
    [
      ['trt4-aj-cpc-1', '6.1', 'Normas fundamentais do CPC, jurisdição, ação, competência e aplicação supletiva/subsidiária ao Processo do Trabalho'],
      ['trt4-aj-cpc-2', '6.2', 'Litisconsórcio, intervenção de terceiros, atos processuais, tutelas provisórias e improcedência liminar'],
      ['trt4-aj-cpc-3', '6.3', 'Provas, coisa julgada, cumprimento de sentença e recursos cíveis (Apelação, Agravo de Instrumento, Embargos)'],
    ]
  ),
  makeSubject(
    'trt4-aj-civil',
    'Direito Civil',
    4,
    'Conhecimentos Específicos',
    'Conhecimentos Específicos (Peso 2 · FCC): LINDB, pessoas, bens, fatos/negócios jurídicos, obrigações, contratos e responsabilidade civil.',
    [
      ['trt4-aj-civ-1', '7.1', 'LINDB, personalidade, capacidade, pessoas jurídicas e prescrição/decadência'],
      ['trt4-aj-civ-2', '7.2', 'Negócio jurídico (validade, defeitos e nulidades), obrigações, contratos e responsabilidade civil'],
    ]
  ),
  makeSubject(
    'trt4-aj-rlm',
    'Raciocínio Lógico Matemático',
    5,
    'Conhecimentos Básicos',
    'Conhecimentos Gerais (Peso 1 · FCC): proposições, equivalências, porcentagem, regra de três e contagem.',
    [
      ['trt4-aj-rlm-1', '8.1', 'Lógica proposicional, negações, equivalências e argumentos'],
      ['trt4-aj-rlm-2', '8.2', 'Porcentagem, razão/proporção, combinatória e probabilidade'],
    ]
  ),
  makeSubject(
    'trt4-aj-informatica',
    'Noções de Informática / LGPD',
    4,
    'Conhecimentos Básicos',
    'Conhecimentos Gerais (Peso 1 · FCC): PJe, segurança digital, sistemas/planilhas e LGPD (Lei 13.709/2018).',
    [
      ['trt4-aj-inf-1', '9.1', 'PJe, suítes de escritório, redes, segurança da informação e nuvem'],
      ['trt4-aj-inf-2', '9.2', 'LGPD (Lei 13.709/2018) aplicada ao Poder Judiciário'],
    ]
  ),
  makeSubject(
    'trt4-aj-regimento',
    'Regimento Interno TRT-4 e Ética',
    4,
    'Conhecimentos Básicos',
    'Conhecimentos Gerais (Peso 1 · FCC): Regimento Interno TRT-4, competências dos órgãos e ética pública.',
    [
      ['trt4-aj-reg-1', '10.1', 'Estrutura e competências do TRT-4 (Pleno, Órgão Especial, Turmas e Seções Especializadas)'],
      ['trt4-aj-reg-2', '10.2', 'Ética no Serviço Público e prevenção ao assédio no Judiciário (Res. CNJ 351/2020)'],
    ]
  ),
  makeSubject(
    'trt4-aj-dh-pcd',
    'Direitos Humanos e Acessibilidade',
    3,
    'Conhecimentos Básicos',
    'Conhecimentos Gerais (Peso 1 · FCC): Estatuto da PCD (Lei 13.146/15), Res. CNJ 401/21 e direitos fundamentais.',
    [
      ['trt4-aj-dh-1', '11.1', 'Estatuto da Pessoa com Deficiência (Lei 13.146/15) e Resolução CNJ nº 401/2021'],
    ]
  ),
];

export const CAREER_MATERIAS_MAP: Record<CareerId, MateriaSubject[]> = {
  pcmg_investigador: INITIAL_MATERIAS_CATALOG,
  pmmg_soldado: PMMG_SOLDADO_CATALOG,
  pmmg_oficial: PMMG_OFICIAL_CATALOG,
  cbmmg_soldado: CBMMG_SOLDADO_CATALOG,
  cbmmg_oficial: CBMMG_OFICIAL_CATALOG,
  trt4_tecnico: TRT4_TECNICO_CATALOG,
  trt4_analista: TRT4_ANALISTA_CATALOG,
};

export function getInitialMateriasForCareer(careerId: CareerId): MateriaSubject[] {
  return JSON.parse(JSON.stringify(CAREER_MATERIAS_MAP[careerId] || INITIAL_MATERIAS_CATALOG));
}

export const CAREER_SUPPLEMENTAL_QUESTIONS: QuestionItem[] = [
  {
    id: 'sup-pmmg-lit-1',
    discipline: 'Literatura Obrigatória',
    topic: 'Modernismo e Literatura Mineira',
    banca: 'CRS / FUNDEP (PMMG)',
    year: 'PMMG Simulado',
    isTrapFocus: true,
    enunciado:
      'Na obra de João Guimarães Rosa, especialmente em contos e em "Grande Sertão: Veredas", observa-se uma construção estética singular. Assinale a alternativa que caracteriza CORRETAMENTE a linguagem rosiana.',
    highlights: ['João Guimarães Rosa', 'linguagem rosiana'],
    alternatives: [
      { letter: 'A', text: 'Reprodução estritamente naturalista e científica da fala urbana carioca do século XIX.' },
      { letter: 'B', text: 'Inovação lexical com neologismos, arcaísmos e sintaxe reinventada a partir da oralidade sertaneja mineira.' },
      { letter: 'C', text: 'Uso exclusivo de versos parnasianos rígidos com métrica alexandrina e rima rica.' },
      { letter: 'D', text: 'Abolição total de metáforas e de elementos simbólicos ou metafísicos no discurso do narrador.' },
      { letter: 'E', text: 'Submissão completa à norma gramatical lusitana clássica sem desvios estilísticos.' },
    ],
    correctLetter: 'B',
    dissection: {
      A: 'Errada: Guimarães Rosa retrata o sertão mineiro/goiano, não o ambiente urbano carioca naturalista.',
      B: 'Correta: a marca registrada de Guimarães Rosa é a recriação poética da fala sertaneja por meio de neologismos, arcaísmos e ritmo oral.',
      C: 'Errada: versos alexandrinos pertencem ao Parnasianismo, não à prosa modernista de 3ª geração.',
      D: 'Errada: sua prosa é densamente metafórica, existencial e filosófica.',
      E: 'Errada: o autor subverte intencionalmente a norma lusitana para gerar expressividade literária.',
    },
    bizu: 'Guimarães Rosa = 3ª Geração Modernista + Sertão Mineiro + Neologismos + Oralidade reinventada.',
    subitemId: 'pmmg-sd-lit-2',
    careerIds: ['pmmg_soldado'],
  },
  {
    id: 'sup-pmmg-ing-1',
    discipline: 'Inglês',
    topic: 'False Friends e Conectivos',
    banca: 'CRS / FUNDEP (PMMG)',
    year: 'PMMG Simulado',
    isTrapFocus: true,
    enunciado:
      'In the sentence "Although the patrol arrived promptly, the suspect actually escaped through the rear gate", the highlighted words "Although" and "actually" express, respectively:',
    highlights: ['Although', 'actually'],
    alternatives: [
      { letter: 'A', text: 'Adição e tempo presente ("atualmente").' },
      { letter: 'B', text: 'Concessão/contraste ("embora") e ênfase de fato ("na verdade").' },
      { letter: 'C', text: 'Causa e consequência imediata.' },
      { letter: 'D', text: 'Condição hipotética e negação.' },
      { letter: 'E', text: 'Finalidade e localização espacial.' },
    ],
    correctLetter: 'B',
    dissection: {
      A: 'Errada: "actually" é falso cognato clássico; não significa "atualmente" (currently/nowadays), e sim "na verdade / de fato".',
      B: 'Correta: "Although" introduz concessão ("embora/apesar de que") e "actually" equivale a "na verdade / realmente".',
      C: 'Errada: causa seria "because/since", não "although".',
      D: 'Errada: condição seria "if/unless".',
      E: 'Errada: finalidade seria "in order to/so that".',
    },
    bizu: 'Falsos cognatos campeões da PMMG: actually = na verdade; pretend = fingir; push = empurrar; policy = política/diretriz.',
    subitemId: 'pmmg-sd-ing-3',
    careerIds: ['pmmg_soldado', 'pmmg_oficial', 'cbmmg_oficial'],
  },
  {
    id: 'sup-pmmg-lindb-1',
    discipline: 'LINDB',
    topic: 'Vigência, Revogação e Repristinação (Arts. 1º e 2º)',
    banca: 'CRS / FUNDEP (PMMG)',
    year: 'PMMG Simulado',
    isTrapFocus: true,
    enunciado:
      'Segundo a Lei de Introdução às Normas do Direito Brasileiro (Decreto-Lei nº 4.657/1942 — LINDB), assinale a alternativa CORRETA a respeito da vigência e revogação das leis.',
    highlights: ['LINDB', 'vigência', 'revogação'],
    alternatives: [
      { letter: 'A', text: 'Salvo disposição contrária, a lei começa a vigorar em todo o país 30 dias depois de oficialmente publicada.' },
      { letter: 'B', text: 'A lei revogada se restaura automaticamente por ter a lei revogadora perdido a vigência.' },
      { letter: 'C', text: 'A lei nova, que estabeleça disposições gerais ou especiais a par das já existentes, não revoga nem modifica a lei anterior.' },
      { letter: 'D', text: 'Nos Estados estrangeiros, a obrigatoriedade da lei brasileira, quando admitida, inicia-se 45 dias após oficialmente publicada.' },
      { letter: 'E', text: 'Ninguém pode alegar desconhecimento da lei, exceto quando demonstrada boa-fé presumida perante a autoridade policial.' },
    ],
    correctLetter: 'C',
    dissection: {
      A: 'Errada: o prazo padrão de vacatio legis no Brasil é de 45 dias (Art. 1º da LINDB), e não 30 dias.',
      B: 'Errada: no Brasil não há repristinação automática; segundo o Art. 2º, §3º, salvo disposição em contrário, a lei revogada NÃO se restaura.',
      C: 'Correta: literalidade do Art. 2º, §2º da LINDB — disposições gerais ou especiais "a par das já existentes" convivem com a lei anterior.',
      D: 'Errada: no exterior, a obrigatoriedade da lei brasileira inicia-se 3 meses depois de oficialmente publicada (Art. 1º, §1º).',
      E: 'Errada: o Art. 3º é categórico: ninguém se escusa de cumprir a lei, alegando que não a conhece.',
    },
    bizu: 'LINDB clássica: 45 dias no Brasil / 3 meses no exterior. Repristinação só EXPRESSA. Lei a par = NÃO revoga!',
    subitemId: 'pmmg-sd-lindb-2',
    careerIds: ['pmmg_soldado'],
  },
  {
    id: 'sup-pmmg-dudh-1',
    discipline: 'DUDH',
    topic: 'Natureza Jurídica e Direitos Fundamentais (DUDH 1948)',
    banca: 'CRS / FUNDEP (PMMG)',
    year: 'PMMG Simulado',
    isTrapFocus: true,
    enunciado:
      'Acerca da Declaração Universal dos Direitos Humanos (DUDH), proclamada pela Assembleia Geral da ONU em 10 de dezembro de 1948, assinale a alternativa CORRETA.',
    highlights: ['DUDH', '1948', 'Assembleia Geral da ONU'],
    alternatives: [
      { letter: 'A', text: 'Foi adotada como tratado internacional vinculante sujeito à ratificação pelo Congresso Nacional de cada país.' },
      { letter: 'B', text: 'Proíbe a tortura e penas ou tratamentos cruéis, desumanos ou degradantes, admitindo exceção apenas em estado de guerra.' },
      { letter: 'C', text: 'Assegura que todo ser humano acusado de um ato delituoso tem o direito de ser presumido inocente até que a sua culpabilidade tenha sido provada de acordo com a lei.' },
      { letter: 'D', text: 'Restringe os direitos econômicos, sociais e culturais exclusivamente aos nacionais dos Estados-membros da ONU.' },
      { letter: 'E', text: 'Estabelece que o casamento pode ser contraído independentemente do consentimento livre e pleno dos nubentes em razão de costumes locais.' },
    ],
    correctLetter: 'C',
    dissection: {
      A: 'Errada: a DUDH é uma Resolução (217-A III) da Assembleia Geral da ONU, não sendo tecnicamente um tratado internacional sujeito a ratificação.',
      B: 'Errada: o Art. 5º da DUDH veda a tortura e tratamento cruel, desumano ou degradante de forma absoluta, sem exceção em guerra.',
      C: 'Correta: literalidade do Art. XI (Art. 11) da DUDH — presunção de inocência em julgamento público com todas as garantias necessárias à defesa.',
      D: 'Errada: a DUDH consagra universalidade (Art. 2º) — não se restringe a nacionais.',
      E: 'Errada: o Art. 16 exige consentimento livre e pleno dos nubentes para o casamento.',
    },
    bizu: 'DUDH (1948): Resolução 217-A (não é tratado!), vedação absoluta à tortura (Art. 5º) e presunção de inocência (Art. 11).',
    subitemId: 'pmmg-sd-dudh-3',
    careerIds: ['pmmg_soldado'],
  },
  {
    id: 'sup-pmmg-cadh-1',
    discipline: 'CADH',
    topic: 'Pacto de San José da Costa Rica — Garantias e Sistema Interamericano',
    banca: 'CRS / FUNDEP (PMMG)',
    year: 'PMMG Simulado',
    isTrapFocus: true,
    enunciado:
      'De acordo com a Convenção Americana sobre Direitos Humanos (CADH — Pacto de San José da Costa Rica, promulgada no Brasil pelo Decreto nº 678/1992), assinale a alternativa CORRETA.',
    highlights: ['CADH', 'Pacto de San José', 'Decreto nº 678/1992'],
    alternatives: [
      { letter: 'A', text: 'Qualquer pessoa privada de sua liberdade pode submeter diretamente uma petição individual à Corte Interamericana de Direitos Humanos.' },
      { letter: 'B', text: 'Em caso de guerra ou perigo público, o Estado-parte pode suspender o direito à vida e a proibição da escravidão.' },
      { letter: 'C', text: 'Toda pessoa detida ou retida deve ser conduzida, sem demora, à presença de um juiz ou outra autoridade autorizada pela lei a exercer funções judiciais.' },
      { letter: 'D', text: 'A Convenção admite a prisão civil por dívida oriunda de contrato de financiamento bancário quando o devedor for depositário infiel.' },
      { letter: 'E', text: 'As sentenças da Corte Interamericana têm caráter meramente consultivo e não vinculam os Estados que reconheceram sua jurisdição.' },
    ],
    correctLetter: 'C',
    dissection: {
      A: 'Errada: somente os Estados-partes e a Comissão Interamericana (CIDH) têm direito de submeter um caso à Corte IDH (Art. 61). Indivíduos peticionam à Comissão.',
      B: 'Errada: pelo Art. 27.2 da CADH, direitos como vida, integridade pessoal e proibição da escravidão/servidão são INDERROGÁVEIS.',
      C: 'Correta: literalidade do Art. 7.5 da CADH, fundamento convencional da audiência de custódia no Brasil.',
      D: 'Errada: o Art. 7.7 da CADH veda prisão por dívidas, exceto inadimplemento de obrigação alimentar (fundamento da SV 25 STF).',
      E: 'Errada: na função contenciosa, as decisões da Corte IDH são definitivas, inapeláveis e juridicamente vinculantes.',
    },
    bizu: 'CADH (San José): Art. 7.5 = Audiência de Custódia; Art. 7.7 = só cabe prisão civil por ALIMENTOS; Indivíduo -> Comissão -> Corte IDH!',
    subitemId: 'pmmg-sd-cadh-2',
    careerIds: ['pmmg_soldado'],
  },
  {
    id: 'sup-pmmg-dpm-1',
    discipline: 'Direito Penal Militar',
    topic: 'Crime Militar (Art. 9º CPM)',
    banca: 'CRS (PMMG Oficial)',
    year: 'PMMG CFO Simulado',
    isTrapFocus: true,
    enunciado:
      'Nos termos do Art. 9º do Código Penal Militar (com a redação dada pela Lei 13.491/2017), sobre o crime militar em tempo de paz, assinale a alternativa CORRETA.',
    highlights: ['Art. 9º', 'Lei 13.491/2017', 'crime militar'],
    alternatives: [
      { letter: 'A', text: 'Somente os crimes tipificados exclusivamente no Código Penal Militar podem ser considerados crimes militares.' },
      { letter: 'B', text: 'O crime doloso contra a vida praticado por militar estadual contra civil é julgado pelo Conselho de Justiça Militar.' },
      { letter: 'C', text: 'Consideram-se crimes militares os previstos no CPM e também os previstos na legislação penal, quando praticados nas hipóteses do inciso II do art. 9º.' },
      { letter: 'D', text: 'Militar da reserva em hipótese alguma pode cometer crime militar em tempo de paz.' },
      { letter: 'E', text: 'O crime de abuso de autoridade não admite enquadramento como crime militar mesmo em serviço.' },
    ],
    correctLetter: 'C',
    dissection: {
      A: 'Errada: a Lei 13.491/2017 ampliou o conceito para abranger crimes previstos na legislação penal comum/extravagante quando nas situações do art. 9º, II.',
      B: 'Errada: pela CF/88 art. 125 §4º e art. 9º §1º do CPM, crime doloso contra a vida de civil praticado por militar estadual é competência do Tribunal do Júri.',
      C: 'Correta: é a literalidade da ampliação trazida pela Lei 13.491/2017 ao art. 9º, II do CPM.',
      D: 'Errada: o inciso III do art. 9º prevê hipóteses em que militar da reserva ou civil pratica crime militar (ex: contra patrimônio sob administração militar).',
      E: 'Errada: havendo hipótese do art. 9º, II, pode configurar crime militar por extensão.',
    },
    bizu: 'Art. 9º, II do CPM (Lei 13.491/17) = crimes do CPM + legislação penal comum/extravagante. Exceção clássica: doloso contra a vida de civil -> Tribunal do Júri!',
    subitemId: 'pmmg-of-dpm-1',
    careerIds: ['pmmg_oficial'],
  },
  {
    id: 'sup-cbmmg-fis-1',
    discipline: 'Física',
    topic: 'Leis de Newton e Hidrostática',
    banca: 'IDECAN / AOCP (CBMMG)',
    year: 'CBMMG Simulado',
    isTrapFocus: true,
    enunciado:
      'Durante o combate a um incêndio, um bombeiro utiliza uma mangueira ligada a uma bomba hidráulica que aplica pressão de 4,0 × 10⁵ Pa em um reservatório fechado. Segundo o Princípio de Pascal e as Leis de Newton, assinale a afirmação CORRETA.',
    highlights: ['Princípio de Pascal', 'Leis de Newton'],
    alternatives: [
      { letter: 'A', text: 'O acréscimo de pressão aplicado em um fluido incompressível em equilíbrio transmite-se integralmente a todos os pontos do fluido e às paredes do recipiente.' },
      { letter: 'B', text: 'A pressão hidrostática depende exclusivamente da área da base do reservatório e independe da profundidade.' },
      { letter: 'C', text: 'Pela Terceira Lei de Newton, ação e reação atuam no mesmo corpo, cancelando o recuo do esguicho.' },
      { letter: 'D', text: 'A força resultante sobre um corpo em movimento retilíneo uniforme é diretamente proporcional à sua velocidade constante.' },
      { letter: 'E', text: 'O empuxo sobre um corpo submerso independe da densidade do líquido.' },
    ],
    correctLetter: 'A',
    dissection: {
      A: 'Correta: definição exata do Princípio de Pascal, base de prensas e sistemas hidráulicos de viaturas de bombeiro.',
      B: 'Errada: Stevin mostra que P = P0 + d·g·h (depende de profundidade, densidade e gravidade, não da área).',
      C: 'Errada: ação e reação atuam SEMPRE em corpos distintos, jamais se anulando no mesmo corpo.',
      D: 'Errada: em MRU a aceleração é zero, logo a força resultante é NULA (1ª Lei de Newton).',
      E: 'Errada: E = d_fluido · V_deslocado · g (depende diretamente da densidade do fluido).',
    },
    bizu: 'Pascal = transmite pressão igual para todo lado. Stevin = d·g·h. Ação e Reação = mesmo módulo, sentidos opostos, CORPOS DIFERENTES!',
    subitemId: 'cbm-sd-fis-3',
    careerIds: ['cbmmg_soldado', 'cbmmg_oficial'],
  },
  {
    id: 'sup-cbmmg-qui-1',
    discipline: 'Química',
    topic: 'Combustão e Estequiometria',
    banca: 'IDECAN / AOCP (CBMMG)',
    year: 'CBMMG Simulado',
    isTrapFocus: true,
    enunciado:
      'Na prevenção e combate a incêndios, compreender a química da combustão é essencial. Sobre a combustão completa e incompleta de hidrocarbonetos (como o gás metano CH₄), assinale a alternativa CORRETA.',
    highlights: ['combustão completa', 'incompleta', 'CH₄'],
    alternatives: [
      { letter: 'A', text: 'A combustão é uma reação endotérmica que absorve grande quantidade de calor do ambiente.' },
      { letter: 'B', text: 'Na combustão completa de hidrocarbonetos há excesso de O₂, formando gás carbônico (CO₂) e água (H₂O).' },
      { letter: 'C', text: 'Na combustão incompleta ocorre formação exclusiva de gás oxigênio puro e nitrogênio.' },
      { letter: 'D', text: 'O monóxido de carbono (CO) produzido em queima com pouco oxigênio é atóxico e inofensivo à respiração.' },
      { letter: 'E', text: 'O combustível atua como agente oxidante, recebendo elétrons do comburente.' },
    ],
    correctLetter: 'B',
    dissection: {
      A: 'Errada: toda combustão é EXOTÉRMICA (libera calor, ΔH < 0).',
      B: 'Correta: combustão completa de hidrocarboneto com O₂ suficiente gera CO₂ + H₂O.',
      C: 'Errada: combustão incompleta gera monóxido de carbono (CO) ou fuligem/carbono (C) + H₂O.',
      D: 'Errada: o CO liga-se à hemoglobina com altíssima afinidade (carboxi-hemoglobina), causando asfixia química grave.',
      E: 'Errada: o comburente (O₂) é o agente oxidante; o combustível sofre oxidação (perde elétrons).',
    },
    bizu: 'Combustão = SEMPRE exotérmica (ΔH < 0). Completa = CO₂ + H₂O. Incompleta = CO (muito tóxico!) ou C (fuligem) + H₂O.',
    subitemId: 'cbm-sd-qui-3',
    careerIds: ['cbmmg_soldado', 'cbmmg_oficial'],
  },
  {
    id: 'sup-cbmmg-mat-1',
    discipline: 'Matemática',
    topic: 'Geometria Espacial e Volumes',
    banca: 'IDECAN / AOCP (CBMMG)',
    year: 'CBMMG Simulado',
    isTrapFocus: false,
    enunciado:
      'O tanque cilíndrico de água de uma viatura Auto Bomba Tanque (ABT) do CBMMG possui raio interno da base igual a 1 metro e comprimento de 2 metros. Adotando π = 3,14, qual é a capacidade aproximada desse reservatório em litros?',
    highlights: ['tanque cilíndrico', 'π = 3,14', 'em litros'],
    alternatives: [
      { letter: 'A', text: '3.140 litros' },
      { letter: 'B', text: '6.280 litros' },
      { letter: 'C', text: '1.570 litros' },
      { letter: 'D', text: '9.420 litros' },
      { letter: 'E', text: '12.560 litros' },
    ],
    correctLetter: 'B',
    dissection: {
      A: 'Errada: faltou multiplicar pela altura/comprimento de 2 m.',
      B: 'Correta: V = π·r²·h = 3,14 × 1² × 2 = 6,28 m³. Como 1 m³ = 1.000 litros, temos 6.280 litros.',
      C: 'Errada: erro na fórmula do volume ou no raio.',
      D: 'Errada: corresponderia a h = 3 m.',
      E: 'Errada: erro de fator 2 (usou diâmetro no lugar do raio ao quadrado).',
    },
    bizu: 'Volume do cilindro = π·r²·h. Conversão obrigatória: 1 m³ = 1.000 litros; 1 dm³ = 1 litro.',
    subitemId: 'cbm-sd-mat-3',
    careerIds: ['cbmmg_soldado', 'cbmmg_oficial'],
  },
  {
    id: 'sup-cbmmg-bio-1',
    discipline: 'Biologia',
    topic: 'Fisiologia Humana — Respiração e Circulação',
    banca: 'IDECAN / AOCP (CBMMG)',
    year: 'CBMMG Simulado',
    isTrapFocus: true,
    enunciado:
      'Em atendimentos pré-hospitalares, a compreensão do transporte de gases no sangue humano é fundamental. Assinale a alternativa CORRETA sobre a hematose e a circulação pulmonar.',
    highlights: ['hematose', 'circulação pulmonar'],
    alternatives: [
      { letter: 'A', text: 'A hematose ocorre nos rins por filtração ativa de gás carbônico.' },
      { letter: 'B', text: 'A artéria pulmonar transporta sangue rico em oxigênio do ventrículo esquerdo para os tecidos.' },
      { letter: 'C', text: 'Nos alvéolos pulmonares, ocorre difusão simples do O₂ para o sangue e saída do CO₂ para o ar alveolar.' },
      { letter: 'D', text: 'O centro respiratório no bulbo é estimulado principalmente pela queda da concentração de oxigênio no plasma, ignorando o pH sanguíneo.' },
      { letter: 'E', text: 'As veias pulmonares chegam ao átrio direito levando sangue venoso.' },
    ],
    correctLetter: 'C',
    dissection: {
      A: 'Errada: hematose ocorre nos alvéolos pulmonares.',
      B: 'Errada: a artéria pulmonar leva sangue VENOSO (pobre em O₂) do ventrículo direito aos pulmões.',
      C: 'Correta: a hematose alveolar ocorre por difusão passiva (a favor do gradiente de pressão parcial).',
      D: 'Errada: o bulbo responde sobretudo ao aumento de CO₂ (que reduz o pH formando H⁺), não apenas à queda de O₂.',
      E: 'Errada: veias pulmonares chegam ao ÁTRIO ESQUERDO com sangue ARTERIAL (oxigenado).',
    },
    bizu: 'Exceção clássica da circulação: Artéria Pulmonar leva sangue VENOSO; Veias Pulmonares trazem sangue ARTERIAL para o átrio esquerdo!',
    subitemId: 'cbm-sd-bio-2',
    careerIds: ['cbmmg_soldado', 'cbmmg_oficial'],
  },
  {
    id: 'sup-cbmmg-geo-his-1',
    discipline: 'Geografia',
    topic: 'Geografia de Minas Gerais e Riscos Ambientais',
    banca: 'IDECAN / AOCP (CBMMG)',
    year: 'CBMMG Simulado',
    isTrapFocus: false,
    enunciado:
      'Considerando a hidrografia e os domínios morfoclimáticos de Minas Gerais, assinale a alternativa CORRETA sobre as principais bacias hidrográficas e biomas presentes no território mineiro.',
    highlights: ['Minas Gerais', 'bacias hidrográficas', 'biomas'],
    alternatives: [
      { letter: 'A', text: 'O território mineiro é coberto integralmente pelo bioma Caatinga.' },
      { letter: 'B', text: 'Minas Gerais abriga nascentes de grandes bacias nacionais, como São Francisco, Paraná (Grande/Paranaíba), Doce e Jequitinhonha, com predomínio de Cerrado e Mata Atlântica.' },
      { letter: 'C', text: 'O Rio São Francisco nasce no litoral nordestino e deságua na Serra da Canastra.' },
      { letter: 'D', text: 'Não existem áreas de transição ecológica nem relevo planáltico no estado.' },
      { letter: 'E', text: 'O clima predominante em todo o estado é equatorial superúmido sem estação seca.' },
    ],
    correctLetter: 'B',
    dissection: {
      A: 'Errada: predominam Cerrado (~57%) e Mata Atlântica (~41%), com pequena porção de Caatinga ao Norte.',
      B: 'Correta: MG é considerada a "caixa d’água do Brasil", abrigando nascentes estratégicas como o Rio São Francisco na Serra da Canastra.',
      C: 'Errada: o Velho Chico nasce na Serra da Canastra (MG) e corre para o Nordeste.',
      D: 'Errada: MG possui extensos planaltos, serras (Espinhaço, Mantiqueira, Canastra) e ecótonos.',
      E: 'Errada: o clima predominante é tropical (com verão chuvoso e inverno seco) e semiárido ao norte.',
    },
    bizu: 'MG = "Caixa d’água do Brasil": Cerrado + Mata Atlântica (+ Caatinga no Norte) + nascentes do São Francisco, Doce e Rio Grande.',
    subitemId: 'cbm-sd-geo-1',
    careerIds: ['cbmmg_soldado', 'cbmmg_oficial'],
  },
  {
    id: 'sup-cbmmg-his-1',
    discipline: 'História',
    topic: 'História de Minas Gerais e Brasil República',
    banca: 'IDECAN / AOCP (CBMMG)',
    year: 'CBMMG Simulado',
    isTrapFocus: false,
    enunciado:
      'No contexto da crise do sistema colonial português no final do século XVIII, a Inconfidência Mineira (1789) destacou-se por reunir elites locais, poetas e militares. Sobre esse movimento, assinale a alternativa CORRETA.',
    highlights: ['Inconfidência Mineira (1789)'],
    alternatives: [
      { letter: 'A', text: 'Teve caráter exclusivamente popular liderado por artesãos negros e mulatos na Bahia em 1798.' },
      { letter: 'B', text: 'Foi motivada principalmente pela iminência da derrama — cobrança forçada dos impostos atrasados do quinto — e defendia a independência de Minas com regime republicano.' },
      { letter: 'C', text: 'Resultou na abolição imediata e integral da escravidão em todo o território brasileiro em 1789.' },
      { letter: 'D', text: 'Teve sucesso militar e instalou a capital da república em São João del-Rei por vinte anos.' },
      { letter: 'E', text: 'Foi organizada pela própria Coroa Portuguesa contra os interesses iluministas.' },
    ],
    correctLetter: 'B',
    dissection: {
      A: 'Errada: essa descrição refere-se à Conjuração Baiana (Revolta dos Alfaiates, 1798).',
      B: 'Correta: a ameaça da derrama detonou a conspiração elitista de 1789 influenciada pelo Iluminismo e independência dos EUA.',
      C: 'Errada: a abolição não foi consensual entre os inconfidentes (muitos eram proprietários de escravizados) nem ocorreu em 1789.',
      D: 'Errada: o movimento foi delatado (Joaquim Silvério dos Reis) antes da deflagração.',
      E: 'Errada: foi um movimento contra o pacto colonial português.',
    },
    bizu: 'Inconfidência Mineira (1789) = Elites + Iluminismo + Derrama + República em MG + Tiradentes (único executado).',
    subitemId: 'cbm-sd-his-1',
    careerIds: ['cbmmg_soldado', 'cbmmg_oficial'],
  },
  {
    id: 'sup-cbmmg-red-1',
    discipline: 'Redação',
    topic: 'Estrutura Dissertativo-Argumentativa',
    banca: 'IDECAN / AOCP (CBMMG)',
    year: 'CBMMG CFO Simulado',
    isTrapFocus: false,
    enunciado:
      'Na redação dissertativo-argumentativa exigida para o CFO do CBMMG, qual elemento garante progressão lógica e sustenta a tese apresentada na introdução?',
    highlights: ['dissertativo-argumentativa', 'tese'],
    alternatives: [
      { letter: 'A', text: 'Narração em primeira pessoa relatando experiências pessoais isoladas.' },
      { letter: 'B', text: 'Parágrafos de desenvolvimento com tópico frasal claro, fundamentação em repertório pertinente e análise crítica conectada à tese.' },
      { letter: 'C', text: 'Uso de gírias, interjeições coloquiais e apelos emocionais sem dados.' },
      { letter: 'D', text: 'Repetição literal dos textos motivadores sem ampliação argumentativa.' },
      { letter: 'E', text: 'Conclusão desconexa que introduz um problema novo não debatido anteriormente.' },
    ],
    correctLetter: 'B',
    dissection: {
      A: 'Errada: dissertação exige impessoalidade e argumentação, não relato pessoal em 1ª pessoa do singular.',
      B: 'Correta: tópico frasal + repertório produtivo + fechamento analítico sustentam nota máxima em argumentação e projeto de texto.',
      C: 'Errada: viola o registro formal da norma-padrão.',
      D: 'Errada: cópia dos textos motivadores penaliza severamente a nota.',
      E: 'Errada: a conclusão retoma a tese e sintetiza/propõe encaminhamento para os argumentos já desenvolvidos.',
    },
    bizu: 'Redação CFO nota alta: Tese explícita na introdução + 2 argumentos em D1/D2 com repertório + conectivos interparágrafos + conclusão coerente.',
    subitemId: 'cbm-of-red-1',
    careerIds: ['cbmmg_oficial'],
  },
  {
    id: 'sup-trt4-dt-1',
    discipline: 'Direito do Trabalho',
    topic: 'Suspensão x Interrupção e Teletrabalho (CLT)',
    banca: 'FCC (Literalidade e Casos)',
    year: 'TRT-4 FCC Simulado',
    isTrapFocus: true,
    enunciado:
      'Consoante as disposições literais da Consolidação das Leis do Trabalho (CLT) sobre interrupção e suspensão do contrato individual de trabalho, assinale a alternativa CORRETA.',
    highlights: ['interrupção', 'suspensão', 'CLT'],
    alternatives: [
      { letter: 'A', text: 'Durante as férias anuais remuneradas e no descanso semanal remunerado ocorre suspensão contratual, não sendo o período computado como tempo de serviço.' },
      { letter: 'B', text: 'O empregado poderá deixar de comparecer ao serviço sem prejuízo do salário por até 2 dias consecutivos em caso de falecimento do cônjuge, ascendente ou descendente.' },
      { letter: 'C', text: 'Em caso de casamento (licença-gala), o empregado poderá ausentar-se sem prejuízo do salário por até 5 dias consecutivos.' },
      { letter: 'D', text: 'Na suspensão contratual não há prestação de serviços, mas é obrigatório o pagamento integral dos salários e recolhimento regular de FGTS em toda e qualquer hipótese.' },
      { letter: 'E', text: 'Para doação voluntária de sangue devidamente comprovada, o empregado tem direito a faltar sem prejuízo salarial até 3 dias a cada semestre.' },
    ],
    correctLetter: 'B',
    dissection: {
      A: 'Errada: férias e DSR são hipóteses clássicas de INTERRUPÇÃO (há pagamento de salário e contagem como tempo de serviço).',
      B: 'Correta: literalidade do art. 473, I da CLT (até 2 dias consecutivos em caso de falecimento de cônjuge, ascendente, descendente, irmão ou dependente declarado).',
      C: 'Errada: licença-gala no art. 473, II da CLT é de até 3 dias consecutivos (não 5 dias).',
      D: 'Errada: na suspensão, via de regra, não há trabalho nem salário nem FGTS (exceto exceções legais como acidente de trabalho e serviço militar).',
      E: 'Errada: art. 473, IV da CLT prevê 1 dia a cada 12 meses de trabalho.',
    },
    bizu: 'Art. 473 CLT (FCC ama literalidade): Nojo (falecimento) = 2 dias; Gala (casamento) = 3 dias; Paternidade (CF/ADCT) = 5 dias; Sangue = 1 dia a cada 12 meses!',
    subitemId: 'trt4-tj-dt-2',
    careerIds: ['trt4_tecnico', 'trt4_analista'],
  },
  {
    id: 'sup-trt4-dpt-1',
    discipline: 'Direito Processual do Trabalho',
    topic: 'Prazos e Sistema Recursal Trabalhista',
    banca: 'FCC (Literalidade e Casos)',
    year: 'TRT-4 FCC Simulado',
    isTrapFocus: true,
    enunciado:
      'Nos termos da CLT (com a redação da Lei nº 13.467/2017) e da jurisprudência consolidada do TST sobre prazos e recursos na Justiça do Trabalho, assinale a afirmação CORRETA.',
    highlights: ['prazos', 'recursos', 'CLT'],
    alternatives: [
      { letter: 'A', text: 'Os prazos processuais na CLT são contados em dias corridos, inclusive após a Reforma Trabalhista.' },
      { letter: 'B', text: 'O prazo para interposição de Recurso Ordinário, Recurso de Revista e Agravo de Petição é unificado em 8 dias úteis, enquanto os Embargos de Declaração têm prazo de 5 dias úteis.' },
      { letter: 'C', text: 'No procedimento sumaríssimo, caberá Recurso de Revista por violação literal a dispositivo de lei federal infraconstitucional.' },
      { letter: 'D', text: 'O Recurso Extraordinário para o STF deve ser interposto no prazo de 8 dias úteis diretamente na Vara do Trabalho.' },
      { letter: 'E', text: 'A Fazenda Pública possui prazo em quádruplo para recorrer e em dobro para contestar no processo do trabalho.' },
    ],
    correctLetter: 'B',
    dissection: {
      A: 'Errada: o art. 775 da CLT estabelece contagem em DIAS ÚTEIS (com exclusão do dia do começo e inclusão do vencimento).',
      B: 'Correta: prazos recursais trabalhistas da Lei 5.584/70 + art. 897-A CLT = 8 dias úteis (RO, RR, AI, AP, Embargos no TST) e 5 dias úteis (Embargos de Declaração).',
      C: 'Errada: no sumaríssimo (art. 896 §9º CLT), só cabe RR por contrariedade a Súmula do TST, Súmula Vinculante do STF ou violação direta à Constituição Federal.',
      D: 'Errada: Recurso Extraordinário segue o CPC (15 dias úteis).',
      E: 'Errada: DL 779/69 dá à Fazenda Pública prazo em QUÁDRUPLO para contestar (não recorrer) e em DOBRO para recorrer.',
    },
    bizu: 'Prazos CLT = DIAS ÚTEIS (Art. 775). Recursos trabalhistas = 8 dias úteis (exceto Embargos de Declaração = 5 dias úteis; RE = 15 dias úteis; Pedido de Revisão = 48h).',
    subitemId: 'trt4-tj-dpt-4',
    careerIds: ['trt4_tecnico', 'trt4_analista'],
  },
  {
    id: 'sup-trt4-dc-1',
    discipline: 'Direito Constitucional',
    topic: 'Organização da Justiça do Trabalho (CF/88)',
    banca: 'FCC (Literalidade e Casos)',
    year: 'TRT-4 FCC Simulado',
    isTrapFocus: false,
    enunciado:
      'De acordo com os artigos 111 a 115 da Constituição Federal de 1988, sobre a composição e competência dos órgãos da Justiça do Trabalho, assinale a alternativa CORRETA.',
    highlights: ['Justiça do Trabalho', 'Constituição Federal'],
    alternatives: [
      { letter: 'A', text: 'São órgãos da Justiça do Trabalho exclusivamente o TST e os TRTs, inexistindo Juízes do Trabalho como órgão autônomo no art. 111.' },
      { letter: 'B', text: 'O Tribunal Superior do Trabalho compor-se-á de 33 Ministros, escolhidos dentre brasileiros com mais de 35 e menos de 70 anos, sem sabatina no Senado Federal.' },
      { letter: 'C', text: 'Os Tribunais Regionais do Trabalho compõem-se de, no mínimo, 7 juízes recrutados na respectiva região, com mais de 30 e menos de 70 anos, nomeados pelo Presidente da República.' },
      { letter: 'D', text: 'Não se aplica a regra do quinto constitucional (advogados e membros do MPT) aos Tribunais Regionais do Trabalho.' },
      { letter: 'E', text: 'A Justiça do Trabalho não possui competência para executar de ofício as contribuições previdenciárias decorrentes das sentenças condenatórias que proferir.' },
    ],
    correctLetter: 'C',
    dissection: {
      A: 'Errada: art. 111 lista TST, TRTs e Juízes do Trabalho.',
      B: 'Errada: o TST compõe-se de 27 Ministros (não 33), nomeados após aprovação pela maioria absoluta do Senado Federal (art. 111-A CF/88).',
      C: 'Correta: literalidade do art. 115, caput da CF/88 (mínimo de 7 juízes, > 30 e < 70 anos após EC 122/2022).',
      D: 'Errada: 1/5 das vagas dos TRTs (e do TST) é reservado a advogados e membros do Ministério Público do Trabalho.',
      E: 'Errada: art. 114, VIII da CF/88 atribui expressamente essa competência executória de ofício.',
    },
    bizu: 'TST (art. 111-A) = 27 Ministros (35 a 70 anos) + sabatina Senado (maioria absoluta). TRT (art. 115) = mínimo 7 juízes (30 a 70 anos) + quinto constitucional.',
    subitemId: 'trt4-tj-dc-3',
    careerIds: ['trt4_tecnico', 'trt4_analista'],
  },
  {
    id: 'sup-trt4-da-1',
    discipline: 'Direito Administrativo',
    topic: 'Regime Jurídico — Lei nº 8.112/1990 (Posse, Exercício e Estabilidade)',
    banca: 'FCC (Literalidade e Casos)',
    year: 'TRT-4 FCC Simulado',
    isTrapFocus: true,
    enunciado:
      'Segundo a Lei nº 8.112/1990 (Estatuto dos Servidores Públicos Civis da União) e a Constituição Federal, aprovada em concurso para Técnico Judiciário do TRT-4, uma candidata nomeada toma posse no prazo legal. Assinale a afirmação CORRETA sobre prazos e provimento.',
    highlights: ['Lei nº 8.112/1990', 'posse', 'exercício'],
    alternatives: [
      { letter: 'A', text: 'A posse ocorrerá no prazo de 15 dias contados da publicação do ato de provimento, improrrogáveis.' },
      { letter: 'B', text: 'É de 15 dias o prazo para o servidor empossado em cargo público entrar em exercício, contados da data da posse.' },
      { letter: 'C', text: 'A posse não pode ocorrer mediante procuração específica em nenhuma hipótese.' },
      { letter: 'D', text: 'Se o servidor nomeado não entrar em exercício no prazo legal após a posse, o ato de nomeação será tornado sem efeito (e não exonerado).' },
      { letter: 'E', text: 'A estabilidade no serviço público é adquirida após 2 anos de efetivo exercício.' },
    ],
    correctLetter: 'B',
    dissection: {
      A: 'Errada: a POSSE tem prazo de 30 dias da publicação do ato de provimento (art. 13 §1º).',
      B: 'Correta: literalidade do art. 15 §1º da Lei 8.112/90 — 15 dias para entrar em exercício contados da data da posse.',
      C: 'Errada: art. 13 §3º permite posse mediante procuração específica.',
      D: 'Errada: se não tomar posse = nomeação tornada sem efeito; se tomar posse e NÃO entrar em exercício = EXONERAÇÃO de ofício (art. 15 §2º)!',
      E: 'Errada: CF/88 art. 41 exige 3 anos de efetivo exercício e avaliação especial de desempenho.',
    },
    bizu: 'Prazos Lei 8.112/90: Posse = 30 dias (se não assume -> torna sem efeito). Exercício = 15 dias (se já tomou posse e não assume -> exoneração!).',
    subitemId: 'trt4-tj-da-3',
    careerIds: ['trt4_tecnico', 'trt4_analista'],
  },
  {
    id: 'sup-trt4-lp-1',
    discipline: 'Língua Portuguesa',
    topic: 'Vozes Verbais e Reescrita (Padrão FCC)',
    banca: 'FCC (Literalidade e Casos)',
    year: 'TRT-4 FCC Simulado',
    isTrapFocus: false,
    enunciado:
      'Transpondo para a voz passiva analítica a frase: "O Tribunal Regional do Trabalho havia homologado os novos acordos coletivos naquela sessão", a forma verbal resultante correta será:',
    highlights: ['voz passiva analítica', 'havia homologado'],
    alternatives: [
      { letter: 'A', text: 'foram homologados' },
      { letter: 'B', text: 'tinham sido homologados' },
      { letter: 'C', text: 'haviam sido homologados' },
      { letter: 'D', text: 'seriam homologados' },
      { letter: 'E', text: 'eram homologados' },
    ],
    correctLetter: 'C',
    dissection: {
      A: 'Errada: "foram homologados" corresponde ao pretérito perfeito simples ("homologou"), perdendo a locução de mais-que-perfeito composto.',
      B: 'Errada: embora equivalente semanticamente, a FCC prefere preservar o auxiliar original ("haviam sido homologados") com concordância no plural ("os novos acordos").',
      C: 'Correta: "havia homologado" (auxiliar "haver" no imperfeito + particípio) passa na passiva para "haviam sido homologados" (concordando no plural com o sujeito paciente "os novos acordos coletivos").',
      D: 'Errada: altera o tempo/modo para futuro do pretérito.',
      E: 'Errada: corresponde ao pretérito imperfeito simples ("homologava").',
    },
    bizu: 'Regra de Ouro FCC na Passiva: sempre há 1 verbo a mais! "havia homologado" (2 verbos) -> "haviam sido homologados" (3 verbos), concordando com o sujeito paciente plural.',
    subitemId: 'trt4-tj-lp-3',
    careerIds: ['trt4_tecnico', 'trt4_analista'],
  },
  {
    id: 'sup-trt4-reg-1',
    discipline: 'Regimento Interno TRT-4 e Ética',
    topic: 'Órgãos Julgadores e Competências (TRT-4)',
    banca: 'FCC (Literalidade e Casos)',
    year: 'TRT-4 FCC Simulado',
    isTrapFocus: false,
    enunciado:
      'Considerando as diretrizes do Regimento Interno do TRT-4 e a ética no serviço público (Decreto nº 1.171/1994 e Resolução CNJ nº 351/2020), assinale a alternativa CORRETA.',
    highlights: ['Regimento Interno', 'TRT-4', 'ética'],
    alternatives: [
      { letter: 'A', text: 'Compete às Turmas do TRT-4 processar e julgar originariamente os dissídios coletivos de natureza econômica.' },
      { letter: 'B', text: 'A cortesia, a boa vontade, o cuidado e o tempo dedicados ao serviço público caracterizam o esforço pela disciplina; tratar mal uma pessoa que paga seus tributos direta ou indiretamente significa causar-lhe dano moral.' },
      { letter: 'C', text: 'A Comissão de Ética pode aplicar diretamente ao servidor a pena de demissão por falta ética grave.' },
      { letter: 'D', text: 'A Resolução CNJ nº 351/2020 limita-se exclusivamente aos magistrados, não alcançando servidores ou estagiários dos tribunais.' },
      { letter: 'E', text: 'O Tribunal Pleno não detém competência administrativa ou eleitoral interna para dirigir o Tribunal.' },
    ],
    correctLetter: 'B',
    dissection: {
      A: 'Errada: dissídios coletivos originários competem às Seções Especializadas / Tribunal (conforme regimento), enquanto às Turmas cabem os Recursos Ordinários e Agravos em dissídios individuais.',
      B: 'Correta: literalidade do Capítulo I, Seção I, inciso IX do Código de Ética (Decreto 1.171/1994) — clássico absoluto da FCC!',
      C: 'Errada: a Comissão de Ética aplica exclusivamente a pena de CENSURA (mediante parecer).',
      D: 'Errada: a Política de Prevenção e Enfrentamento do Assédio Moral, Sexual e Discriminação (Res. CNJ 351/2020) abrange magistrados, servidores, estagiários, terceirizados e voluntários.',
      E: 'Errada: o Tribunal Pleno e o Órgão Especial exercem competências jurisdicionais e administrativas/eleitorais máximas no Tribunal.',
    },
    bizu: 'Decreto 1.171/94 na FCC: única penalidade aplicada pela Comissão de Ética = CENSURA. Res. CNJ 351/20 = combate assédio para TODA a força de trabalho do Judiciário.',
    subitemId: 'trt4-tj-reg-3',
    careerIds: ['trt4_tecnico', 'trt4_analista'],
  },
];
