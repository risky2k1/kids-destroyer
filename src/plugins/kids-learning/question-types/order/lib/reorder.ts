/**
 * Returns a new array with the element at `from` moved to `to`.
 * Returns an unchanged copy if `from` or `to` is out of range or `from === to`.
 */
export function moveTo<T>(list: readonly T[], from: number, to: number): T[] {
  const next = [...list];
  if (
    !Number.isInteger(from) ||
    !Number.isInteger(to) ||
    from < 0 ||
    from >= list.length ||
    to < 0 ||
    to >= list.length ||
    from === to
  ) {
    return next;
  }

  const [moved] = next.splice(from, 1);
  next.splice(to, 0, moved!);
  return next;
}
