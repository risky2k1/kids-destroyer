export const daysLabel = (days: number) => (days <= 1 ? 'Trong ngày' : `${days}N${days - 1}Đ`);

export const DURATION_PRESETS: { key: string; label: string; match: (days: number) => boolean }[] =
  [
    { key: '1', label: 'Trong ngày', match: (d) => d === 1 },
    { key: '2', label: '2N1Đ', match: (d) => d === 2 },
    { key: '3', label: '3N2Đ', match: (d) => d === 3 },
    { key: '4', label: '4N3Đ', match: (d) => d === 4 },
    { key: '5+', label: 'Dài hơn', match: (d) => d >= 5 },
  ];
