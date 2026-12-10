import { DURATION_PRESETS, tripProvinceCodes, type Trip } from '@/plugins/trips/shared';

export const tripsInProvince = (trips: Trip[], code: string): Trip[] =>
  trips.filter((t) => tripProvinceCodes(t).includes(code));

export const plannedForPreset = (trips: Trip[], key: string): Trip[] => {
  const preset = DURATION_PRESETS.find((p) => p.key === key);
  return preset ? trips.filter((t) => t.status === 'planned' && preset.match(t.days)) : [];
};

/** 'YYYY-MM-DD' -> 'dd/mm/yyyy', string-only so no timezone shift. */
export const formatViDate = (iso: string): string => iso.split('-').reverse().join('/');
