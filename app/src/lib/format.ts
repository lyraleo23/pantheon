export function formatDate(at: number, locale: string): string {
  return new Intl.DateTimeFormat(locale, {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
  }).format(at)
}

/** AAAA-MM-DD por extenso no idioma. Meio-dia local para não escorregar de fuso. */
export function formatDay(day: string, locale: string): string {
  return formatDate(new Date(`${day}T12:00:00`).getTime(), locale)
}

/**
 * Comparação por texto que ignora acento e caixa — é o que a busca precisa.
 * O NFD separa a letra do acento e `\p{M}` remove as marcas combinantes, então
 * "Pokémon" casa com "pokemon".
 */
export function normalize(text: string): string {
  return text
    .normalize('NFD')
    .replace(/\p{M}/gu, '')
    .toLowerCase()
}
