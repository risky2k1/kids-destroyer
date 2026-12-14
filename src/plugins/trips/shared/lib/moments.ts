/** Sort by clock time. Equal times keep the original form order. */
export function orderMoments<T extends { at: string }>(moments: T[]): T[] {
  return moments
    .map((moment, index) => ({ moment, index }))
    .sort((a, b) => {
      if (a.moment.at < b.moment.at) return -1;
      if (a.moment.at > b.moment.at) return 1;
      return a.index - b.index;
    })
    .map(({ moment }) => moment);
}
