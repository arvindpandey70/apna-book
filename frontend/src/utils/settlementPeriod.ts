/** Format first→last transaction months for Settlement labels. */
export function getSettlementPeriodLabel(
  transactions: Array<{ date?: string; isOpening?: boolean; isClosing?: boolean }> | null | undefined
): string | null {
  if (!transactions?.length) return null;

  const dates = transactions
    .filter((t) => !t.isOpening && !t.isClosing && t.date)
    .map((t) => String(t.date).slice(0, 10))
    .filter(Boolean)
    .sort();

  if (dates.length === 0) return null;

  const formatMonthYear = (dateStr: string) => {
    const d = new Date(`${dateStr}T00:00:00`);
    if (Number.isNaN(d.getTime())) return dateStr;
    return d.toLocaleDateString("en-IN", { month: "long", year: "numeric" });
  };

  const startLabel = formatMonthYear(dates[0]);
  const endLabel = formatMonthYear(dates[dates.length - 1]);

  if (startLabel === endLabel) return startLabel;
  return `${startLabel} to ${endLabel}`;
}
