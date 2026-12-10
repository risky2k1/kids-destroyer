import { DURATION_PRESETS, tripProvinceCodes, type Trip } from '@/plugins/trips/shared';

export const tripsInProvince = (trips: Trip[], code: string): Trip[] =>
  trips.filter((t) => tripProvinceCodes(t).includes(code));

export const plannedForPreset = (trips: Trip[], key: string): Trip[] => {
  const preset = DURATION_PRESETS.find((p) => p.key === key);
  return preset ? trips.filter((t) => t.status === 'planned' && preset.match(t.days)) : [];
};

// The chip labels "Trong ngày" / "Dài hơn" don't read as the end of a sentence.
const PRESET_PHRASE: Record<string, string> = { '1': 'trong ngày', '5+': 'dài hơn 4 ngày' };

export const emptyPresetText = (key: string): string =>
  `Chưa có chuyến dự định nào ${PRESET_PHRASE[key] ?? DURATION_PRESETS.find((p) => p.key === key)?.label ?? ''}`.trim();

/** 'YYYY-MM-DD' -> 'dd/mm/yyyy', string-only so no timezone shift. */
export const formatViDate = (iso: string): string => iso.split('-').reverse().join('/');
