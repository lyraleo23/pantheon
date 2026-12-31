import type { Messages } from './en'

const n = (count: number, one: string, many: string) => `${count} ${count === 1 ? one : many}`

export const pt: Messages = {
  locale: 'pt-BR',

  tier: { bronze: 'Bronze', silver: 'Prata', gold: 'Ouro', platinum: 'Platina' },
  type: {
    story: 'História',
    exploration: 'Exploração',
    challenge: 'Desafio',
    collection: 'Coleção',
    sidequest: 'Missão secundária',
    boss: 'Chefe',
    mechanic: 'Mecânica',
    minigame: 'Minijogo',
    postgame: 'Pós-jogo',
    multiplayer: 'Multijogador',
  },
  origin: {
    original: 'Original',
    'native-steam': 'Steam',
    'native-playstation': 'PlayStation',
    'native-xbox': 'Xbox',
    'native-other': 'Nativo',
  },
  level: { mortal: 'Mortal', heroi: 'Herói', divino: 'Divino' },

  common: {
    loading: 'Carregando…',
    cancel: 'Cancelar',
    back: 'Voltar',
    searchTrophy: 'Buscar troféu…',
    missable: '⚠️ Perdíveis',
    revealSecrets: '🔒 Revelar secretos',
    noTrophyMatch: 'Nenhum troféu com esses filtros',
    listsFailed: 'Não deu para carregar as listas',
    nothingPending: 'Nada pendente',
    nothingPendingHint: 'Você conquistou tudo que há para conquistar.',
    filterBy: (label) => `Filtrar por ${label}`,
    addToMain: 'Adicionar à lista principal',
  },

  nav: {
    label: 'Menu principal',
    games: 'Jogos',
    draw: 'Sorteio',
    pending: 'Pendentes',
    challenges: 'Desafios',
    settings: 'Ajustes',
  },

  status: { all: 'Todos', pending: 'Pendentes', earned: 'Obtidos' },

  footer: {
    about: 'Sobre',
    privacy: 'Privacidade',
    report: 'Avisar de um problema',
    disclaimer:
      'Projeto de fã, não oficial. Sem afiliação, endosso ou patrocínio da Nintendo ou de qualquer outra empresa. Os nomes dos jogos pertencem aos seus donos.',
  },

  update: {
    available: 'Nova versão disponível.',
    later: 'Agora não',
    now: 'Atualizar',
    updating: 'Atualizando…',
  },

  home: {
    heroTitle: 'Troféus para os jogos que nunca tiveram',
    heroText:
      'Os consoles da Nintendo não têm conquistas no sistema. O Pantheon dá a cada jogo a sua própria lista, do Bronze à Platina, e guarda o que você já obteve.',
    heroPoints: 'De graça, sem conta e funciona offline.',
    heroLink: 'Como funciona',
    summaryNew: (games, trophies) => `${games} jogos · ${trophies} troféus`,
    summary: (games, earned, total, platinums) =>
      `${games} jogos · ${earned}/${total} troféus · ${n(platinums, 'platina', 'platinas')}`,
    tabs: { all: 'Todos', main: '⭐ Principal', backlog: '📚 Backlog', done: '💎 Feitos' },
    tabsLabel: 'Listas',
    sortProgress: 'Progresso',
    sortTitle: 'A–Z',
    sortRecent: 'Recentes',
    search: 'Buscar jogo…',
    failed: 'Não deu para carregar o catálogo',
    empty: 'Nenhuma lista ainda',
    noneSearch: 'Nenhum jogo com essa busca nesta aba',
    genres: 'Gêneros',
    themes: 'Temas',
    clearGenres: 'Limpar gêneros',
    removeGenre: (name) => `Tirar ${name} do filtro`,
    noneFilter: 'Nenhum jogo com esses filtros',
    noneDone: 'Nenhum jogo concluído ainda',
    noneDoneHint: 'Jogo platinado vem para cá sozinho.',
    noneMain: 'Lista principal vazia',
    noneMainHint: 'Abra um jogo e toque em “Adicionar à lista principal”, ou marque o primeiro troféu dele.',
    noneMainAction: 'Ver todos os jogos',
    noneBacklog: 'Backlog vazio',
    noneBacklogHint: 'Nenhum jogo esperando a vez.',
    dlc: (count) => `+${count} de DLC`,
    platinumEarned: 'Platina conquistada',
  },

  game: {
    notFound: 'Jogo não encontrado',
    failed: 'Não deu para carregar esta lista',
    notFoundHint: 'Não há lista deste jogo no catálogo.',
    platinumed: '💎 Platinado',
    progress: 'Progresso',
    done: '💎 Concluído',
    mainList: '⭐ Lista principal',
    backlog: '📚 Backlog',
    toBacklog: 'Mover para o backlog',
    baseList: 'Lista base',
    dlc: (name) => `DLC · ${name}`,
    difficulty: (value) => `Dificuldade ${value}/10`,
    intro: (title, platforms) =>
      `Lista de troféus de ${title} para ${platforms}, criada pelo Pantheon. Não é uma lista oficial, e quem marca cada troféu é você.`,
    wrong: 'Algo errado nesta lista?',
    reportList: 'Avisar de um erro',
  },

  trophy: {
    hidden: 'Troféu oculto',
    hiddenLower: 'troféu oculto',
    hiddenHint: 'Este troféu é secreto. Ver a descrição entrega parte do jogo.',
    revealAnyway: 'Revelar mesmo assim',
    platinumLocked: 'A Platina acende sozinha ao completar a lista',
    platinumTitle: 'Acende sozinha quando todos os outros forem obtidos',
    mark: (name) => `Marcar ${name} como obtido`,
    missable: 'Perdível',
    secret: 'Secreto',
    verify: 'Como verificar:',
    earnedOn: (date) => `Obtido em ${date}`,
  },

  pending: {
    title: 'Pendentes',
    summary: (visible, total) => `${visible} de ${total} troféus a conquistar`,
    sort: { game: 'Jogo', tier: 'Tier', name: 'Nome', platform: 'Console' },
  },

  draw: {
    title: 'Sorteio',
    today: 'Sorteio de hoje',
    extra: 'Sorteio avulso',
    summary: (label, done, total) => `${label} · ${done}/${total} conquistados`,
    again: '🎲 Novo sorteio',
    backToday: '↺ Sorteio de hoje',
    filters: '⚙️ Filtros',
    withBacklog: '📚 Incluir backlog',
    started: '🎮 Iniciados',
    complete: '🎉 Sorteio completo',
    progress: 'Progresso do sorteio',
    emptyMain: 'Nada pendente na lista principal',
    emptyMainHint:
      'O backlog fica fora do sorteio. Adicione um jogo à lista principal ou ligue “Incluir backlog” nos filtros.',
    only: (count) => ` · só ${count} disponíveis`,
  },

  challenges: {
    title: 'Desafios',
    manyActive: (count) => `${count} desafios em andamento`,
    monthActive: 'Desafio do mês em andamento',
    resumedActive: 'Desafio retomado em andamento',
    noneActive: 'Nenhum desafio ativo',
    failed: 'Não deu para carregar os desafios',
    empty: 'Nenhum desafio ainda',
    emptyHint: 'Todo mês aparece um novo aqui.',
    earned: (count, resumed) => `${count} obtidos ${resumed ? 'somando os períodos' : 'no período'}`,
    completed: (count, resumed) =>
      `${n(count, 'jogo completado', 'jogos completados')} ${resumed ? 'somando os períodos' : 'no período'}`,
    monthDone: '🏆 Desafios do mês concluídos',
    noneNow: '↺ Nenhum desafio ativo agora',
    allDivine: 'Todos chegaram ao Divino. ',
    resumeHint:
      'Dá para continuar um desafio anterior que ficou pela metade: o que você obtiver até o fim do mês soma ao que já tinha.',
    choose: 'Escolher desafio',
    tabs: { active: 'Ativos', unfinished: 'Inacabados', upcoming: 'Em breve', finished: 'Concluídos' },
    tabsLabel: 'Listas de desafios',
    startsOn: (day) => `começa em ${day}`,
    noneActiveHint: 'Um desafio novo aparece aqui todo mês.',
    noneUnfinished: 'Nenhum desafio inacabado',
    noneUnfinishedHint: 'Desafio que termina o mês sem chegar ao Divino aparece aqui.',
    noneFinished: 'Nenhum desafio concluído ainda',
    noneFinishedHint: 'Desafio passado que chegou ao Divino aparece aqui.',
    pastHint: 'Leve os desafios ativos ao Divino para continuar um dos que ficaram pela metade.',
    noLevel: 'Nenhum nível',
    resumedTimes: (count) => ` · ↺ retomado ${count === 1 ? 'uma vez' : `${count} vezes`}`,
    resume: '↺ Continuar este desafio',
    resumeTitle: (title) => `Continuar “${title}”?`,
    resumeConfirm: 'Continuar',
    resumeBody: (done, goal, month, again, until) =>
      `Você está em ${done} de ${goal}, de ${month}${again ? ' e das retomadas' : ''}. Até ${until}, o que obtiver do desafio soma a isso.`,
    resumeWarning:
      'Enquanto ele não chegar ao Divino, não dá para escolher outro. Dá para parar quando quiser, e o que já contou fica.',
    active: (trophies, games) =>
      `${n(trophies, 'troféu', 'troféus')} em ${n(games, 'jogo ativo', 'jogos ativos')}`,
    noCatalogGame: 'Nenhum jogo do catálogo ainda',
    daysLeft: (days) => n(days, 'dia restante', 'dias restantes'),
    resumedOn: (date, month, again) =>
      `↺ Retomado em ${date}: soma ao que valeu em ${month}${again ? ' e nas retomadas anteriores' : ''}.`,
    stop: 'Parar de continuar',
    showIgnored: (count) => `🙈 Mostrar ignorados · ${count}`,
    allIgnored: 'Tudo o que sobrou foi ignorado',
    allIgnoredHint:
      'Toque em “Mostrar ignorados” para trazer algum de volta, ou adicione um jogo do backlog à lista principal.',
    noneInActive: 'Nenhum troféu deste desafio em jogos ativos',
    noneInActiveHint:
      'O que falta está em jogos do backlog. Abra um e toque em “Adicionar à lista principal”.',
    pendingCount: (count) => n(count, 'pendente', 'pendentes'),
    ignoredCount: (count) => n(count, 'ignorado', 'ignorados'),
    open: (title) => `Abrir ${title}`,
    openTitle: 'Abrir o jogo',
    ignoredHere: 'Ignorado neste desafio',
    unignore: 'Voltar a indicar',
    unignoreName: (name) => `Voltar a indicar ${name}`,
    ignore: 'Ignorar neste desafio',
    ignoreName: (name) => `Ignorar ${name} neste desafio`,
    noGameFits: 'Nenhum jogo do catálogo cabe neste desafio ainda',
    reserve: (games, trophies) =>
      `📚 No backlog · ${n(games, 'jogo', 'jogos')} · ${n(trophies, 'troféu', 'troféus')}`,
    reserveHint:
      'Só referência: estes jogos não estão ativos. Para valer, abra um e toque em “Adicionar à lista principal”.',
    trophies: (count) => n(count, 'troféu', 'troféus'),
    suggested: 'Jogos sugeridos',
    pricesChecked: (day) => `Preços conferidos em ${day}; podem ter mudado.`,
    metacritic: 'Nota da crítica no Metacritic',
  },

  settings: {
    title: 'Ajustes',
    language: 'Idioma',
    progress: 'Seu progresso',
    summary: (trophies, games, platinums) =>
      `${n(trophies, 'troféu marcado', 'troféus marcados')} em ${n(games, 'jogo', 'jogos')} · ${n(platinums, 'platina', 'platinas')}`,
    progressHint:
      'O progresso fica guardado só neste navegador. Para levar para outro, exporte aqui e importe lá.',
    safariHint:
      'O Safari pode apagar tudo se você ficar um tempo sem abrir. Adicione o Pantheon à tela de início e exporte um backup de vez em quando.',
    display: 'Exibição',
    filterHint: 'Com qual filtro a lista de um jogo abre.',
    secretsHint: 'Troféus secretos nas listas e nos desafios. Dá para mudar em cada tela.',
    secretsHidden: 'Ocultos',
    secretsShown: 'Revelados',
    backup: 'Backup',
    exportBackup: 'Exportar backup',
    importBackup: 'Importar backup',
    restored: (games, trophies) =>
      `Backup restaurado: ${n(games, 'jogo', 'jogos')}, ${n(trophies, 'troféu', 'troféus')}.`,
    danger: 'Zona de perigo',
    clear: 'Apagar todo o progresso',
    cleared: 'Progresso apagado.',
    about: 'Sobre',
    aboutText: (date, games) => `${games} jogos. Listas atualizadas em ${date}.`,
    replaceTitle: 'Substituir o progresso atual?',
    replace: 'Substituir',
    replaceBody: (trophies, games) =>
      `O backup tem ${n(trophies, 'troféu', 'troféus')} em ${n(games, 'jogo', 'jogos')}.`,
    replaceHint: (trophies, games) =>
      `Isso descarta o que está neste navegador hoje (${n(trophies, 'troféu', 'troféus')} em ${n(games, 'jogo', 'jogos')}).`,
    clearTitle: 'Apagar todo o progresso?',
    clearConfirm: 'Apagar',
    clearBody: (trophies) =>
      `Some com ${n(trophies, 'troféu marcado', 'troféus marcados')}. Não dá para desfazer: exporte um backup antes se tiver dúvida.`,
  },

  backup: {
    filename: 'pantheon-progresso',
    notJson: 'O arquivo não é um JSON válido.',
    notBackup: 'Este arquivo não é um backup do Pantheon.',
    tooNew: 'Backup gerado por uma versão mais nova do app.',
    empty: 'O backup não tem progresso dentro.',
    invalid: (slug) => `Progresso inválido para “${slug}”.`,
  },

  notFound: {
    title: 'Página não encontrada',
    text: 'Esta página não existe ou mudou de lugar.',
    action: 'Ver todos os jogos',
  },

  about: {
    title: 'Sobre',
    sections: [
      {
        title: 'O que é',
        paragraphs: [
          'O Pantheon cria listas de troféus para jogos que não têm conquistas no console em que você joga, começando por Nintendo Switch, Switch 2 e Wii U.',
          'Escolha um jogo, jogue e marque cada troféu conforme obtiver. Todo troféu diz onde, dentro do jogo, dá para confirmar. A Platina acende sozinha quando o resto da lista base está completo.',
        ],
      },
      {
        title: 'O que faz uma boa lista',
        paragraphs: [
          'A Platina não é fazer 100% de tudo. É ter vivido o que importa naquele jogo. As listas evitam repetição, sorte e qualquer coisa que você não consiga conferir.',
        ],
      },
      {
        title: 'Como as listas são feitas',
        paragraphs: [
          'As listas são pesquisadas, escritas e conferidas com ajuda de IA, seguindo um regulamento escrito. Uma segunda revisão, independente, confere cada lista antes de publicar.',
          'Alguns jogos têm lista oficial em outra plataforma. Aí ela é o ponto de partida: em geral fica só o que cabe no nosso regulamento, e todo troféu adaptado diz de onde veio.',
          'Erros ainda acontecem. Quando algo não pôde ser confirmado, o troféu avisa. Se achar um erro, conte para a gente.',
        ],
      },
      {
        title: 'Quem faz',
        paragraphs: [
          'O Pantheon é um projeto de fã, criado e mantido por Leonardo Lyra. Não tem afiliação, endosso ou patrocínio da Nintendo ou de qualquer outra empresa. Nomes de jogos e marcas pertencem aos seus donos.',
        ],
      },
    ],
    rules: 'Ler o regulamento (em inglês)',
    contact: 'Contato',
    contactText: 'Correções, sugestões e pedidos, inclusive de donos de direitos, são tratados no GitHub.',
    contactAction: 'Abrir um chamado no GitHub',
  },

  privacy: {
    title: 'Privacidade',
    updated: 'Atualizado em 29 de dezembro de 2026.',
    sections: [
      {
        title: 'Resumo',
        paragraphs: ['O Pantheon não tem contas, anúncios nem medição de acesso. Não coletamos seus dados.'],
      },
      {
        title: 'O que fica no seu navegador',
        paragraphs: [
          'Os troféus que você marca, os ajustes e o idioma ficam no seu próprio navegador e nunca são enviados para nós. O app também guarda ali uma cópia dele mesmo, para funcionar offline.',
          'Dá para exportar ou apagar o progresso em Ajustes. Limpar os dados deste site no navegador remove tudo.',
        ],
      },
      {
        title: 'Hospedagem',
        paragraphs: [
          'O site fica no GitHub Pages. Como qualquer hospedagem, o GitHub recebe seu endereço IP na visita e pode registrá-lo por segurança. Vale a política de privacidade dele.',
        ],
      },
      {
        title: 'Links para outros sites',
        paragraphs: [
          'Algumas páginas levam a lojas, sites de crítica e ao GitHub. Cada um tem a sua política de privacidade. O que você publica no GitHub é público.',
        ],
      },
      {
        title: 'Mudanças',
        paragraphs: ['Se algo disso mudar, esta página muda antes.'],
      },
    ],
    hostLink: 'Política de privacidade do GitHub',
  },
}
