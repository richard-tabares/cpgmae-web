const UPPERCASE = 'ABCDEFGHJKLMNPQRSTUVWXYZ'
const LOWERCASE = 'abcdefghijkmnopqrstuvwxyz'
const DIGITS = '23456789'
const SYMBOLS = '!@#$%^&*'
const ALL = `${UPPERCASE}${LOWERCASE}${DIGITS}${SYMBOLS}`

function randomIndex(limit: number): number {
  const values = new Uint32Array(1)
  crypto.getRandomValues(values)
  return values[0]! % limit
}

function pick(characters: string): string {
  return characters[randomIndex(characters.length)]!
}

export function generateTemporaryPassword(length = 16): string {
  const characters = [pick(UPPERCASE), pick(LOWERCASE), pick(DIGITS), pick(SYMBOLS)]
  while (characters.length < length) {
    characters.push(pick(ALL))
  }
  for (let index = characters.length - 1; index > 0; index -= 1) {
    const target = randomIndex(index + 1)
    const current = characters[index]!
    characters[index] = characters[target]!
    characters[target] = current
  }
  return characters.join('')
}
