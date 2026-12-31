import type { Origin, Tier, TrophyType } from '../data/types'
import type { ChallengeLevel } from '../data/types'

const n = (count: number, one: string, many: string) => `${count} ${count === 1 ? one : many}`

const tier: Record<Tier, string> = {
  bronze: 'Bronze',
  silver: 'Silver',
  gold: 'Gold',
  platinum: 'Platinum',
}

const type: Record<TrophyType, string> = {
  story: 'Story',
  exploration: 'Exploration',
  challenge: 'Challenge',
  collection: 'Collection',
  sidequest: 'Side quest',
  boss: 'Boss',
  mechanic: 'Mechanic',
  minigame: 'Minigame',
  postgame: 'Postgame',
  multiplayer: 'Multiplayer',
}

const origin: Record<Origin, string> = {
  original: 'Original',
  'native-steam': 'Steam',
  'native-playstation': 'PlayStation',
  'native-xbox': 'Xbox',
  'native-other': 'Native',
}

const level: Record<ChallengeLevel, string> = {
  mortal: 'Mortal',
  heroi: 'Hero',
  divino: 'Divine',
}

/** O inglês é a língua padrão, e o formato dele é o que `pt` tem de seguir. */
export const en = {
  /** Datas e ordem alfabética. en-GB porque "29 Dec 2026" não é ambíguo. */
  locale: 'en-GB',
  tier,
  type,
  origin,
  level,

  common: {
    loading: 'Loading…',
    cancel: 'Cancel',
    back: 'Back',
    searchTrophy: 'Search trophies…',
    missable: '⚠️ Missable',
    revealSecrets: '🔒 Reveal secrets',
    noTrophyMatch: 'No trophies match these filters',
    listsFailed: 'Could not load the lists',
    nothingPending: 'Nothing left to earn',
    nothingPendingHint: 'You have earned everything there is to earn.',
    filterBy: (label: string) => `Filter by ${label}`,
    addToMain: 'Add to main list',
  },

  nav: {
    label: 'Main menu',
    games: 'Games',
    draw: 'Draw',
    pending: 'Pending',
    challenges: 'Challenges',
    settings: 'Settings',
  },

  status: { all: 'All', pending: 'Pending', earned: 'Earned' },

  footer: {
    about: 'About',
    privacy: 'Privacy',
    report: 'Report a problem',
    disclaimer:
      'Unofficial fan project. Not affiliated with, endorsed by or sponsored by Nintendo or any other publisher. Game names belong to their owners.',
  },

  update: {
    available: 'New version available.',
    later: 'Not now',
    now: 'Update',
    updating: 'Updating…',
  },

  home: {
    heroTitle: 'Trophies for the games that never had them',
    heroText:
      'Nintendo consoles have no system-wide achievements. Pantheon gives each game its own list, from Bronze to a Platinum, and keeps track of what you earn.',
    heroPoints: 'Free, no account, works offline.',
    heroLink: 'How it works',
    summaryNew: (games: number, trophies: number) => `${games} games · ${trophies} trophies`,
    summary: (games: number, earned: number, total: number, platinums: number) =>
      `${games} games · ${earned}/${total} trophies · ${n(platinums, 'platinum', 'platinums')}`,
    tabs: { all: 'All', main: '⭐ Main', backlog: '📚 Backlog', done: '💎 Done' },
    tabsLabel: 'Lists',
    sortProgress: 'Progress',
    sortTitle: 'A–Z',
    sortRecent: 'Recent',
    search: 'Search games…',
    failed: 'Could not load the catalog',
    empty: 'No lists yet',
    noneSearch: 'No game matches this search in this tab',
    genres: 'Genres',
    themes: 'Themes',
    clearGenres: 'Clear genres',
    removeGenre: (name: string) => `Remove ${name} from the filter`,
    noneFilter: 'No game matches these filters',
    noneDone: 'No finished games yet',
    noneDoneHint: 'A game comes here on its own once you earn its Platinum.',
    noneMain: 'Your main list is empty',
    noneMainHint: 'Open a game and tap “Add to main list”, or just earn its first trophy.',
    noneMainAction: 'See all games',
    noneBacklog: 'Backlog is empty',
    noneBacklogHint: 'No games waiting their turn.',
    dlc: (count: number) => `+${count} from DLC`,
    platinumEarned: 'Platinum earned',
  },

  game: {
    notFound: 'Game not found',
    failed: 'Could not load this list',
    notFoundHint: 'There is no list for this game in the catalog.',
    platinumed: '💎 Platinum earned',
    progress: 'Progress',
    done: '💎 Done',
    mainList: '⭐ Main list',
    backlog: '📚 Backlog',
    toBacklog: 'Move to backlog',
    baseList: 'Base list',
    dlc: (name: string) => `DLC · ${name}`,
    difficulty: (value: number) => `Difficulty ${value}/10`,
    intro: (title: string, platforms: string) =>
      `A custom trophy list for ${title} on ${platforms}, made by Pantheon. It is not an official list, and you tick each trophy off yourself.`,
    wrong: 'Is something wrong in this list?',
    reportList: 'Report an error',
  },

  trophy: {
    hidden: 'Hidden trophy',
    hiddenLower: 'hidden trophy',
    hiddenHint: 'This trophy is secret. Its description gives part of the game away.',
    revealAnyway: 'Reveal anyway',
    platinumLocked: 'The Platinum lights up on its own when the list is complete',
    platinumTitle: 'Lights up on its own once every other trophy is earned',
    mark: (name: string) => `Mark ${name} as earned`,
    missable: 'Missable',
    secret: 'Secret',
    verify: 'How to verify:',
    earnedOn: (date: string) => `Earned on ${date}`,
  },

  pending: {
    title: 'Pending',
    summary: (visible: number, total: number) => `${visible} of ${total} trophies left to earn`,
    sort: { game: 'Game', tier: 'Tier', name: 'Name', platform: 'Console' },
  },

  draw: {
    title: 'Draw',
    today: "Today's draw",
    extra: 'Extra draw',
    summary: (label: string, done: number, total: number) => `${label} · ${done}/${total} earned`,
    again: '🎲 New draw',
    backToday: "↺ Today's draw",
    filters: '⚙️ Filters',
    withBacklog: '📚 Include backlog',
    started: '🎮 Started',
    complete: '🎉 Draw complete',
    progress: 'Draw progress',
    emptyMain: 'Nothing pending in your main list',
    emptyMainHint:
      'The backlog stays out of the draw. Add a game to your main list or turn on “Include backlog” in the filters.',
    only: (count: number) => ` · only ${count} available`,
  },

  challenges: {
    title: 'Challenges',
    manyActive: (count: number) => `${count} challenges running`,
    monthActive: "This month's challenge is running",
    resumedActive: 'Resumed challenge running',
    noneActive: 'No active challenge',
    failed: 'Could not load the challenges',
    empty: 'No challenges yet',
    emptyHint: 'A new one shows up here every month.',
    earned: (count: number, resumed: boolean) =>
      `${count} earned ${resumed ? 'across all periods' : 'in the period'}`,
    completed: (count: number, resumed: boolean) =>
      `${n(count, 'game', 'games')} completed ${resumed ? 'across all periods' : 'in the period'}`,
    monthDone: "🏆 This month's challenges are done",
    noneNow: '↺ No active challenge right now',
    allDivine: 'All of them reached Divine. ',
    resumeHint:
      'You can pick up an earlier challenge you left halfway: whatever you earn until the end of the month adds to what you had.',
    choose: 'Choose a challenge',
    tabs: { active: 'Active', unfinished: 'Unfinished', upcoming: 'Upcoming', finished: 'Finished' },
    tabsLabel: 'Challenge lists',
    startsOn: (day: string) => `starts on ${day}`,
    noneActiveHint: 'A new one shows up here every month.',
    noneUnfinished: 'No unfinished challenge',
    noneUnfinishedHint: 'A challenge that ends its month short of Divine shows up here.',
    noneFinished: 'No finished challenge yet',
    noneFinishedHint: 'A past challenge that reached Divine shows up here.',
    pastHint: 'Take the active challenges to Divine to continue one you left halfway.',
    noLevel: 'No level reached',
    resumedTimes: (count: number) => ` · ↺ resumed ${count === 1 ? 'once' : `${count} times`}`,
    resume: '↺ Continue this challenge',
    resumeTitle: (title: string) => `Continue “${title}”?`,
    resumeConfirm: 'Continue',
    resumeBody: (done: number, goal: number, month: string, again: boolean, until: string) =>
      `You are at ${done} of ${goal}, from ${month}${again ? ' and the times you resumed it' : ''}. Until ${until}, whatever you earn for this challenge adds to that.`,
    resumeWarning:
      'You cannot choose another one until it reaches Divine. You can stop whenever you want, and what already counted stays.',
    active: (trophies: number, games: number) =>
      `${n(trophies, 'trophy', 'trophies')} in ${n(games, 'active game', 'active games')}`,
    noCatalogGame: 'No game from the catalog yet',
    daysLeft: (days: number) => n(days, 'day left', 'days left'),
    resumedOn: (date: string, month: string, again: boolean) =>
      `↺ Resumed on ${date}: adds to what counted in ${month}${again ? ' and in earlier resumes' : ''}.`,
    stop: 'Stop continuing',
    showIgnored: (count: number) => `🙈 Show ignored · ${count}`,
    allIgnored: 'Everything left was ignored',
    allIgnoredHint:
      'Tap “Show ignored” to bring something back, or add a game from your backlog to the main list.',
    noneInActive: 'No trophies from this challenge in your active games',
    noneInActiveHint:
      'What is left is in games you have not started. Open one below and tap “Add to main list”.',
    pendingCount: (count: number) => `${count} pending`,
    ignoredCount: (count: number) => `${count} ignored`,
    open: (title: string) => `Open ${title}`,
    openTitle: 'Open the game',
    ignoredHere: 'Ignored in this challenge',
    unignore: 'Suggest again',
    unignoreName: (name: string) => `Suggest ${name} again`,
    ignore: 'Ignore in this challenge',
    ignoreName: (name: string) => `Ignore ${name} in this challenge`,
    noGameFits: 'No game in the catalog fits this challenge yet',
    reserve: (games: number, trophies: number) =>
      `📚 In your backlog · ${n(games, 'game', 'games')} · ${n(trophies, 'trophy', 'trophies')}`,
    reserveHint:
      'For reference only: these games are not active. To make one count, open it and tap “Add to main list”.',
    trophies: (count: number) => n(count, 'trophy', 'trophies'),
    suggested: 'Suggested games',
    /** Os preços são da eShop brasileira: só aparecem em português. */
    pricesChecked: undefined as ((day: string) => string) | undefined,
    metacritic: 'Critic score on Metacritic',
  },

  settings: {
    title: 'Settings',
    language: 'Language',
    progress: 'Your progress',
    summary: (trophies: number, games: number, platinums: number) =>
      `${n(trophies, 'trophy', 'trophies')} earned in ${n(games, 'game', 'games')} · ${n(platinums, 'platinum', 'platinums')}`,
    progressHint:
      'Your progress is stored only in this browser. To take it somewhere else, export it here and import it there.',
    safariHint:
      'Safari may erase it if you stay away for a while. Add Pantheon to your home screen and export a backup now and then.',
    display: 'Display',
    filterHint: 'Which filter a game opens with.',
    secretsHint: 'Secret trophies in lists and challenges. You can change it on each screen.',
    secretsHidden: 'Hidden',
    secretsShown: 'Revealed',
    backup: 'Backup',
    exportBackup: 'Export backup',
    importBackup: 'Import backup',
    restored: (games: number, trophies: number) =>
      `Backup restored: ${n(games, 'game', 'games')}, ${n(trophies, 'trophy', 'trophies')}.`,
    danger: 'Danger zone',
    clear: 'Erase all progress',
    cleared: 'Progress erased.',
    about: 'About',
    aboutText: (date: string, games: number) => `${games} games. Lists updated on ${date}.`,
    replaceTitle: 'Replace your current progress?',
    replace: 'Replace',
    replaceBody: (trophies: number, games: number) =>
      `The backup has ${n(trophies, 'trophy', 'trophies')} in ${n(games, 'game', 'games')}.`,
    replaceHint: (trophies: number, games: number) =>
      `This discards what is in this browser now (${n(trophies, 'trophy', 'trophies')} in ${n(games, 'game', 'games')}).`,
    clearTitle: 'Erase all progress?',
    clearConfirm: 'Erase',
    clearBody: (trophies: number) =>
      `This removes ${n(trophies, 'earned trophy', 'earned trophies')}. It cannot be undone, so export a backup first if in doubt.`,
  },

  backup: {
    filename: 'pantheon-progress',
    notJson: 'This file is not valid JSON.',
    notBackup: 'This file is not a Pantheon backup.',
    tooNew: 'This backup comes from a newer version of the app.',
    empty: 'There is no progress in this backup.',
    invalid: (slug: string) => `Invalid progress for “${slug}”.`,
  },

  notFound: {
    title: 'Page not found',
    text: 'This page does not exist, or it moved.',
    action: 'See all games',
  },

  about: {
    title: 'About',
    sections: [
      {
        title: 'What it is',
        paragraphs: [
          'Pantheon makes trophy lists for games that have no achievements on the console you play them on, starting with Nintendo Switch, Switch 2 and Wii U.',
          'Pick a game, play it, and tick off each trophy as you earn it. Every trophy says where in the game you can confirm it. The Platinum lights up by itself when the rest of the base list is done.',
        ],
      },
      {
        title: 'What makes a good list',
        paragraphs: [
          'The Platinum is not about doing 100% of everything. It means you lived what matters in that game. Lists avoid grinding, luck, and anything you could not check for yourself.',
        ],
      },
      {
        title: 'How lists are made',
        paragraphs: [
          'Lists are researched, written and checked with the help of AI, following a written ruleset. A second, independent pass reviews each list before it is published.',
          'Some games have an official list on another platform. That list is then our starting point: we normally keep only what fits our ruleset, and every adapted trophy says where it came from.',
          'Mistakes still happen. When something could not be confirmed, the trophy says so. If you find an error, please report it.',
        ],
      },
      {
        title: 'Who makes it',
        paragraphs: [
          'Pantheon is a fan project created and maintained by Leonardo Lyra. It is not affiliated with, endorsed by or sponsored by Nintendo or any other publisher. Game names and trademarks belong to their owners.',
        ],
      },
    ],
    rules: 'Read the ruleset',
    contact: 'Contact',
    contactText: 'Corrections, suggestions and requests, including from rights holders, are handled on GitHub.',
    contactAction: 'Open an issue on GitHub',
  },

  privacy: {
    title: 'Privacy',
    updated: 'Last updated on 29 December 2026.',
    sections: [
      {
        title: 'In short',
        paragraphs: ['Pantheon has no accounts, no ads and no analytics. We do not collect your data.'],
      },
      {
        title: 'What stays in your browser',
        paragraphs: [
          'The trophies you mark, your settings and your language are saved in your own browser and are never sent to us. The app also keeps a copy of itself there so it works offline.',
          'You can export or erase your progress in Settings. Clearing this site’s data in your browser removes everything.',
        ],
      },
      {
        title: 'Hosting',
        paragraphs: [
          'The site is hosted on GitHub Pages. Like any host, GitHub receives your IP address when you visit and may log it for security. Its own privacy statement applies.',
        ],
      },
      {
        title: 'Links to other sites',
        paragraphs: [
          'Some pages link to stores, review sites and GitHub. Each one has its own privacy policy. Anything you post on GitHub is public.',
        ],
      },
      {
        title: 'Changes',
        paragraphs: ['If this ever changes, this page will be updated first.'],
      },
    ],
    hostLink: 'GitHub privacy statement',
  },
}

export type Messages = typeof en
