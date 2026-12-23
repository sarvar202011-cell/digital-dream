import { getLang } from '../i18n';
import type { ISODate, WeekDay } from '../types';

/* Sana bilan ishlash. Hammasi mahalliy vaqtda — toISOString() UTC boʻlgani uchun ishlatilmaydi. */

const pad = (n: number) => String(n).padStart(2, '0');

export const toISO = (d: Date): ISODate => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;

export function parseISO(s: ISODate): Date {
  const [y, m, d] = s.split('-').map(Number);
  return new Date(y, (m ?? 1) - 1, d ?? 1);
}

export function todayDate(): Date {
  const d = new Date();
  d.setHours(0, 0, 0, 0);
  return d;
}

export const today = (): ISODate => toISO(todayDate());

export function addDays(d: Date, n: number): Date {
  const x = new Date(d);
  x.setDate(x.getDate() + n);
  return x;
}

/** Oy qoʻshish; 31-yanvar + 1 oy = 28/29-fevral (oy oxiridan oshib ketmaydi). */
export function addMonths(d: Date, n: number): Date {
  const x = new Date(d);
  const day = x.getDate();
  x.setDate(1);
  x.setMonth(x.getMonth() + n);
  const last = new Date(x.getFullYear(), x.getMonth() + 1, 0).getDate();
  x.setDate(Math.min(day, last));
  return x;
}

export const addMonthsISO = (s: ISODate, n: number): ISODate => toISO(addMonths(parseISO(s), n));

/** "2026-12-23" → "23.12.2026" */
export const formatDate = (s: ISODate | null | undefined): string => (s ? s.split('-').reverse().join('.') : '—');

const MONTHS_SHORT_UZ = ['Yan', 'Fev', 'Mar', 'Apr', 'May', 'Iyun', 'Iyul', 'Avg', 'Sen', 'Okt', 'Noy', 'Dek'];
const MONTHS_UZ = ['Yanvar', 'Fevral', 'Mart', 'Aprel', 'May', 'Iyun', 'Iyul', 'Avgust', 'Sentabr', 'Oktabr', 'Noyabr', 'Dekabr'];
const MONTHS_SHORT_RU = ['Янв', 'Фев', 'Мар', 'Апр', 'Май', 'Июн', 'Июл', 'Авг', 'Сен', 'Окт', 'Ноя', 'Дек'];
const MONTHS_RU = ['Январь', 'Февраль', 'Март', 'Апрель', 'Май', 'Июнь', 'Июль', 'Август', 'Сентябрь', 'Октябрь', 'Ноябрь', 'Декабрь'];
/** "23 декабря" uchun qaratqich kelishigi. */
const MONTHS_GEN_RU = ['января', 'февраля', 'марта', 'апреля', 'мая', 'июня', 'июля', 'августа', 'сентября', 'октября', 'ноября', 'декабря'];

/** Oy nomi joriy tilda (0 — yanvar). */
export const monthName = (i: number): string => (getLang() === 'ru' ? MONTHS_RU : MONTHS_UZ)[i] ?? '';
export const monthShort = (i: number): string => (getLang() === 'ru' ? MONTHS_SHORT_RU : MONTHS_SHORT_UZ)[i] ?? '';

export interface WeekdayInfo { value: WeekDay; short: string; long: string }

const WEEKDAYS_UZ: WeekdayInfo[] = [
  { value: 1, short: 'Du', long: 'Dushanba' },
  { value: 2, short: 'Se', long: 'Seshanba' },
  { value: 3, short: 'Cho', long: 'Chorshanba' },
  { value: 4, short: 'Pa', long: 'Payshanba' },
  { value: 5, short: 'Ju', long: 'Juma' },
  { value: 6, short: 'Sh', long: 'Shanba' },
  { value: 0, short: 'Ya', long: 'Yakshanba' },
];

const WEEKDAYS_RU: WeekdayInfo[] = [
  { value: 1, short: 'Пн', long: 'Понедельник' },
  { value: 2, short: 'Вт', long: 'Вторник' },
  { value: 3, short: 'Ср', long: 'Среда' },
  { value: 4, short: 'Чт', long: 'Четверг' },
  { value: 5, short: 'Пт', long: 'Пятница' },
  { value: 6, short: 'Сб', long: 'Суббота' },
  { value: 0, short: 'Вс', long: 'Воскресенье' },
];

/** Hafta kunlari joriy tilda, dushanbadan boshlab. */
export const weekdays = (): WeekdayInfo[] => (getLang() === 'ru' ? WEEKDAYS_RU : WEEKDAYS_UZ);

/** Kun nomi: 3 → "Chorshanba" / "Среда". */
export const weekdayName = (dow: number): string => weekdays().find((w) => w.value === dow)?.long ?? '';

/** [1,3,5] → "Du, Cho, Ju" / "Пн, Ср, Пт" */
export const daysLabel = (days: WeekDay[]): string =>
  weekdays().filter((w) => days.includes(w.value)).map((w) => w.short).join(', ');

/** "2026-12" → "Dekabr 2026" / "Декабрь 2026" */
export function monthLabel(month: string): string {
  const [y, m] = month.split('-').map(Number);
  return `${monthName((m ?? 1) - 1)} ${y}`;
}

/** Bugungi sana sarlavha uchun: "Chorshanba, 23-dekabr" / "Среда, 23 декабря". */
export function longDate(d: Date): string {
  const day = weekdayName(d.getDay());
  if (getLang() === 'ru') return `${day}, ${d.getDate()} ${MONTHS_GEN_RU[d.getMonth()]}`;
  return `${day}, ${d.getDate()}-${monthName(d.getMonth()).toLowerCase()}`;
}
