/** Round money to 2 decimals to avoid float noise in Dr/Cr totals */
export const roundMoney = (n: number) =>
  Math.round((Number(n) || 0) * 100) / 100;

type EntryLike = { amount: number; type: string };

/** Split `total` equally across indexes (last gets remainder). */
function assignEqualShare<T extends EntryLike>(
  entries: T[],
  indexes: number[],
  total: number
): void {
  if (indexes.length === 0) return;

  const safeTotal = Math.max(0, roundMoney(total));
  const share = roundMoney(safeTotal / indexes.length);
  let allocated = 0;

  for (let i = 0; i < indexes.length; i++) {
    const idx = indexes[i];
    if (i === indexes.length - 1) {
      entries[idx].amount = roundMoney(safeTotal - allocated);
    } else {
      entries[idx].amount = share;
      allocated = roundMoney(allocated + share);
    }
  }
}

function sumByType<T extends EntryLike>(
  entries: T[],
  type: "debit" | "credit"
): number {
  return roundMoney(
    entries
      .filter((e) => e.type === type)
      .reduce((s, e) => s + (Number(e.amount) || 0), 0)
  );
}

/**
 * Fill / fix opposite side from source total:
 *
 * - All empty → equal-split full source total
 * - Some filled + remaining > 0 → remaining equal-split on empty only (keep 300+200 style)
 * - One line took FULL total + other empty (500 + 0) → re-equalize ALL (250 + 250)
 */
export function fillEmptyOppositeSide<T extends EntryLike>(
  entries: T[],
  sourceType: "debit" | "credit"
): void {
  const targetType = sourceType === "debit" ? "credit" : "debit";
  const allTargets: number[] = [];
  const emptyTargets: number[] = [];
  const filledTargets: number[] = [];
  let sourceTotal = 0;
  let filledTargetSum = 0;

  for (let i = 0; i < entries.length; i++) {
    const amt = Number(entries[i].amount) || 0;
    if (entries[i].type === sourceType) {
      sourceTotal += amt;
    } else if (entries[i].type === targetType) {
      allTargets.push(i);
      if (amt > 0) {
        filledTargets.push(i);
        filledTargetSum += amt;
      } else {
        emptyTargets.push(i);
      }
    }
  }

  sourceTotal = roundMoney(sourceTotal);
  filledTargetSum = roundMoney(filledTargetSum);

  if (allTargets.length === 0 || emptyTargets.length === 0) return;

  const remaining = roundMoney(sourceTotal - filledTargetSum);

  if (remaining > 0.005) {
    // e.g. Dr 500, Cr 300 + empty → empty gets 200
    assignEqualShare(entries, emptyTargets, remaining);
    return;
  }

  // e.g. Cr 500, Dr 500 + Dr 0 → one Dr ate full total, re-equalize all Dr
  if (
    Math.abs(remaining) <= 0.005 &&
    filledTargets.length === 1 &&
    emptyTargets.length >= 1
  ) {
    assignEqualShare(entries, allTargets, sourceTotal);
  }
}

/**
 * Purpose:
 * 1) Dr 500 + empty Cr → auto equal (250+250 if 2 Cr)
 * 2) Manual Cr 300 → other Cr adjusts to 200
 * 3) Add Line leaving Dr 500 + Dr 0 → re-equalize to 250+250
 */
export function smartAutoBalance<T extends EntryLike>(
  entries: T[],
  editedIndex?: number,
  changedField?: string
): void {
  if (entries.length < 2) return;

  // add / remove / no specific edit → fix both directions (catches 500+0)
  if (
    editedIndex == null ||
    editedIndex < 0 ||
    editedIndex >= entries.length ||
    (changedField !== "amount" && changedField !== "type")
  ) {
    fillEmptyOppositeSide(entries, "debit");
    fillEmptyOppositeSide(entries, "credit");
    return;
  }

  if (changedField === "type") {
    fillEmptyOppositeSide(entries, "debit");
    fillEmptyOppositeSide(entries, "credit");
    return;
  }

  // ----- amount change on one line -----
  const editedType =
    entries[editedIndex].type === "credit" ? "credit" : "debit";
  const oppositeType: "debit" | "credit" =
    editedType === "debit" ? "credit" : "debit";

  const oppositeIndexes: number[] = [];
  const otherSameSide: number[] = [];
  const otherSameSideEmpty: number[] = [];
  let oppositeTotal = 0;

  for (let i = 0; i < entries.length; i++) {
    if (entries[i].type === oppositeType) {
      oppositeIndexes.push(i);
      oppositeTotal += Number(entries[i].amount) || 0;
    } else if (i !== editedIndex && entries[i].type === editedType) {
      otherSameSide.push(i);
      if (!(Number(entries[i].amount) > 0)) otherSameSideEmpty.push(i);
    }
  }

  oppositeTotal = roundMoney(oppositeTotal);
  const editedAmt = roundMoney(Number(entries[editedIndex].amount) || 0);

  if (otherSameSide.length > 0) {
    // If other same-side lines are all empty and opposite has total,
    // equal-split opposite across ALL same-side (edited + others)
    // e.g. after Add Line: editing isn't needed — handled above;
    // but if user focuses Dr 500 while Dr 0 exists, also fix:
    if (
      otherSameSideEmpty.length === otherSameSide.length &&
      oppositeTotal > 0 &&
      otherSameSideEmpty.length >= 1
    ) {
      const allSameSide = [editedIndex, ...otherSameSide];
      assignEqualShare(entries, allSameSide, oppositeTotal);
      return;
    }

    const remaining = roundMoney(oppositeTotal - editedAmt);

    if (remaining >= 0) {
      // Manual kam/jyada: keep edited, adjust other same-side
      assignEqualShare(entries, otherSameSide, remaining);
    } else {
      for (const i of otherSameSide) entries[i].amount = 0;
      assignEqualShare(entries, oppositeIndexes, editedAmt);
    }
  } else {
    // Only one line on this side → opposite equal-splits to match
    assignEqualShare(entries, oppositeIndexes, editedAmt);
  }
}

/** @deprecated alias */
export function equalizeEntriesFromEdit<T extends EntryLike>(
  entries: T[],
  editedIndex?: number,
  changedField?: string
): void {
  smartAutoBalance(entries, editedIndex, changedField);
}

export function distributeDebitEquallyToCredits<T extends EntryLike>(
  entries: T[]
): void {
  smartAutoBalance(entries);
}

export function distributeCreditEquallyToDebits<T extends EntryLike>(
  entries: T[]
): void {
  smartAutoBalance(entries);
}
