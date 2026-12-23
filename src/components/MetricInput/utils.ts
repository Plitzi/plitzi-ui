export const cssVarFullRegex = /^var\(--[a-zA-Z0-9-_]+\)$/;
export const cssVarPartialRegex = /^v$|^va$|^var$|^var\($|^var\(--?[a-zA-Z0-9-_]*$/i;

const CSS_FUNCTIONS = ['var', 'calc', 'clamp', 'min', 'max', 'minmax', 'fit-content', 'env'];

const cssFunctionStartRegex = new RegExp(`^(?:${CSS_FUNCTIONS.join('|')})\\(`, 'i');

const parenthesesLeftOpen = (value: string) => (value.match(/\(/g)?.length ?? 0) - (value.match(/\)/g)?.length ?? 0);

/** A value CSS works out — `clamp(1rem, 2vw, 3rem)`, `var(--gap)` — which no amount and unit say: it is kept as text. */
export const isCssExpression = (value: string) =>
  cssVarFullRegex.test(value) ||
  (cssFunctionStartRegex.test(value) && value.trimEnd().endsWith(')') && parenthesesLeftOpen(value) === 0);

/** What is typed on the way to one: `cal`, `clamp(1rem, `. */
export const isPartialCssExpression = (value: string) =>
  cssVarPartialRegex.test(value) ||
  (value !== '' && CSS_FUNCTIONS.some(name => name.startsWith(value.toLowerCase()))) ||
  (cssFunctionStartRegex.test(value) && !isCssExpression(value));

export const generateRegexFromWord = (words?: string | string[], asSubRegex = false): RegExp | undefined => {
  if (!words) {
    return undefined;
  }

  if (typeof words === 'string') {
    words = [words];
  }

  const fragments: string[] = [];
  words.forEach(word => {
    const fragment = word
      .split('')
      .map((_, index) => word.substring(0, index + 1))
      .join('|');

    fragments.push(`(${fragment})`);
  });

  if (fragments.length === 1 && !asSubRegex) {
    return new RegExp(`^${fragments[0]}$`);
  }

  if (fragments.length === 1) {
    return new RegExp(fragments[0]);
  }

  if (!asSubRegex) {
    return new RegExp(`^(${fragments.join('|')})$`);
  }

  return new RegExp(`(${fragments.join('|')})`);
};

export const generateMetricRegex = (units: { value: string; label: string }[], allowedWords?: string[]) => {
  const allowedWordsRegex =
    allowedWords && allowedWords.length > 0 ? generateRegexFromWord(allowedWords, true) : undefined;
  let amountRegex = '(?<amount>(-|-(?:[0-9]+(?:\\.[0-9]*)?|\\.[0-9]+)|(?:[0-9]+(?:\\.[0-9]*)?|\\.[0-9]+)))';
  if (allowedWordsRegex) {
    amountRegex = `(?<amount>(-|-(?:[0-9]+(?:\\.[0-9]*)?|\\.[0-9]+)|(?:[0-9]+(?:\\.[0-9]*)?|\\.[0-9]+)|${allowedWordsRegex.source}))`;
  }

  if (units.length > 0) {
    const unitRegex = `(?<unit>${units.map(unit => unit.value).join('|')})`;

    return new RegExp(`^${amountRegex}${unitRegex}$`, 'im');
  }

  return new RegExp(`^${amountRegex}$`, 'im');
};

export const countDecimals = (value: number) => (value % 1 === 0 ? 0 : value.toString().split('.')[1].length || 0);
