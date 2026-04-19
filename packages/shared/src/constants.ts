export const CHARACTERS = [
  'CHARACTER.IRONCLAD',
  'CHARACTER.SILENT',
  'CHARACTER.DEFECT',
  'CHARACTER.REGENT',
  'CHARACTER.NECROBINDER',
] as const;

export const MAP_POINT_TYPES = [
  'monster',
  'elite',
  'boss',
  'rest_site',
  'shop',
  'treasure',
  'ancient',
  'unknown',
] as const;

export const ROOM_TYPES = [
  'monster',
  'elite',
  'boss',
  'rest_site',
  'shop',
  'treasure',
  'event',
] as const;

export const CHARACTER_LABELS: Record<(typeof CHARACTERS)[number], string> = {
  'CHARACTER.IRONCLAD': 'Ironclad',
  'CHARACTER.SILENT': 'Silent',
  'CHARACTER.DEFECT': 'Defect',
  'CHARACTER.REGENT': 'Regent',
  'CHARACTER.NECROBINDER': 'Necrobinder',
};
