const BASE = 36n;
const PAD_LENGTH = 12;
const GAP = 1_000_000n;
const START = 1_000_000_000n;

function charToDigit(char: string): bigint {
  const code = char.toLowerCase().charCodeAt(0);
  if (code >= 48 && code <= 57) {
    return BigInt(code - 48);
  }
  if (code >= 97 && code <= 122) {
    return BigInt(code - 87); // a -> 10
  }
  throw new Error(`Invalid rank character: ${char}`);
}

function fromRankString(rank: string): bigint {
  return rank.split('').reduce((acc, char) => acc * BASE + charToDigit(char), 0n);
}

function toRankString(value: bigint): string {
  let num = value;
  if (num < 0n) num = 0n;
  let result = '';
  while (num > 0n) {
    const rem = num % BASE;
    result = rem.toString(36) + result;
    num /= BASE;
  }
  if (!result) result = '0';
  return result.padStart(PAD_LENGTH, '0');
}

export function rankBetween(prevRank?: string, nextRank?: string): { rank?: string; needsRebalance: boolean } {
  if (!prevRank && !nextRank) {
    return { rank: toRankString(START), needsRebalance: false };
  }

  if (!prevRank && nextRank) {
    const nextNum = fromRankString(nextRank);
    const candidate = nextNum - GAP;
    if (candidate <= 0n) {
      return { needsRebalance: true, rank: undefined };
    }
    return { rank: toRankString(candidate), needsRebalance: false };
  }

  if (prevRank && !nextRank) {
    const prevNum = fromRankString(prevRank);
    return { rank: toRankString(prevNum + GAP), needsRebalance: false };
  }

  if (prevRank && nextRank) {
    const prevNum = fromRankString(prevRank);
    const nextNum = fromRankString(nextRank);
    if (nextNum - prevNum <= 1n) {
      return { needsRebalance: true, rank: undefined };
    }
    const mid = (prevNum + nextNum) / 2n;
    if (mid === prevNum || mid === nextNum) {
      return { needsRebalance: true, rank: undefined };
    }
    return { rank: toRankString(mid), needsRebalance: false };
  }

  return { needsRebalance: true, rank: undefined };
}

export function rebalanceRanks(ids: string[]): { id: string; rank: string }[] {
  return ids.map((id, idx) => ({
    id,
    rank: toRankString(START + GAP * BigInt(idx + 1)),
  }));
}

