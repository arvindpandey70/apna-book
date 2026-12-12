export type PaginationPage = number | "ellipsis";

/** Compact page list: 1 … 4 5 6 … 20 — avoids rendering every page button. */
export function getVisiblePages(
  page: number,
  pageCount: number,
  siblingCount = 1
): PaginationPage[] {
  if (pageCount <= 0) return [];
  if (pageCount <= siblingCount * 2 + 5) {
    return Array.from({ length: pageCount }, (_, i) => i + 1);
  }

  const leftSibling = Math.max(page - siblingCount, 1);
  const rightSibling = Math.min(page + siblingCount, pageCount);
  const showLeftEllipsis = leftSibling > 2;
  const showRightEllipsis = rightSibling < pageCount - 1;
  const pages: PaginationPage[] = [1];

  if (showLeftEllipsis) {
    pages.push("ellipsis");
  } else {
    for (let i = 2; i < leftSibling; i += 1) pages.push(i);
  }

  for (let i = leftSibling; i <= rightSibling; i += 1) {
    if (i !== 1 && i !== pageCount) pages.push(i);
  }

  if (showRightEllipsis) {
    pages.push("ellipsis");
  } else {
    for (let i = rightSibling + 1; i < pageCount; i += 1) pages.push(i);
  }

  pages.push(pageCount);
  return pages;
}
