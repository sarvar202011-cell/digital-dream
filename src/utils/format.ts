import { t } from '../i18n';
import type { ApplicationStatus, AttendanceStatus, PaymentStatus } from '../types';

/** 1250000 → "1 250 000 soʻm" */
export const money = (n: number): string => `${String(Math.round(n)).replace(/\B(?=(\d{3})+(?!\d))/g, ' ')} ${t('soʻm')}`;

/** 1250000 → "1,3 mln" (diagramma oʻqi uchun) */
export function compactMoney(n: number): string {
  if (n >= 1_000_000) return `${(n / 1_000_000).toFixed(1).replace('.', ',').replace(',0', '')} ${t('mln')}`;
  if (n >= 1000) return `${Math.round(n / 1000)} ${t('ming')}`;
  return String(n);
}

/** Faqat raqamlarni qoldiradi. */
export const digits = (s: string): string => s.replace(/\D/g, '');

/** Telefonlarni solishtirish uchun oxirgi 9 raqam (+998 boʻlsa ham, boʻlmasa ham). */
export const phoneKey = (s: string): string => digits(s).slice(-9);

/** "901234567" yoki "+998901234567" → "+998 90 123 45 67" */
export function formatPhone(s: string): string {
  const d = phoneKey(s);
  if (d.length !== 9) return s.trim();
  return `+998 ${d.slice(0, 2)} ${d.slice(2, 5)} ${d.slice(5, 7)} ${d.slice(7)}`;
}

export const uid = (prefix: string): string =>
  `${prefix}_${Date.now().toString(36)}${Math.random().toString(36).slice(2, 7)}`;

/** Tailwind klasslarini shart bilan birlashtirish. */
export { cn } from '@/lib/utils';

export const PAYMENT_STATUS_LABEL: Record<PaymentStatus, string> = {
  tolangan: 'Toʻlangan',
  kutilmoqda: 'Kutilmoqda',
  kechikkan: 'Kechikkan',
};

export const ATTENDANCE_LABEL: Record<AttendanceStatus, string> = {
  keldi: 'Keldi',
  kelmadi: 'Kelmadi',
  sababli: 'Sababli',
};

export const APPLICATION_LABEL: Record<ApplicationStatus, string> = {
  yangi: 'Yangi',
  qabul_qilindi: 'Qabul qilindi',
  rad_etildi: 'Rad etildi',
};

export function errorMessage(e: unknown): string {
  if (e instanceof Error) return e.message;
  return t('Nomaʼlum xatolik yuz berdi');
}

/* ---------- Ism: lotin → kirill (ruscha interfeys uchun) ---------- */

const APOS = "['ʻʼ‘’`]";
// Tartib muhim: soʻz boshidagi "e" birinchi (keyin harflar kirillga oʻtib, chegara yoʻqoladi)
const CYR_PAIRS: Array<[RegExp, string]> = [
  [/^e/i, 'э'],
  [new RegExp(`o${APOS}`, 'gi'), 'у'],
  [new RegExp(`g${APOS}`, 'gi'), 'г'],
  [/sh/gi, 'ш'],
  [/ch/gi, 'ч'],
  [/kh/gi, 'х'],
  [/zh/gi, 'ж'],
  [/yo/gi, 'ё'],
  [/yu/gi, 'ю'],
  [/ya/gi, 'я'],
  [/ye/gi, 'е'],
];
const CYR_SINGLE: Record<string, string> = {
  a: 'а', b: 'б', c: 'к', d: 'д', e: 'е', f: 'ф', g: 'г', h: 'х', i: 'и', j: 'ж', k: 'к', l: 'л', m: 'м',
  n: 'н', o: 'о', p: 'п', q: 'к', r: 'р', s: 'с', t: 'т', u: 'у', v: 'в', w: 'в', x: 'х', y: 'й', z: 'з',
};

/**
 * Oʻzbekcha (lotin) ismni ruscha yozuvga oʻtkazadi: "Asadbek Rakhimov" → "Асадбек Рахимов".
 * Kirillcha yozilgan ism oʻzgarmaydi.
 */
export function toCyrillic(name: string): string {
  if (!/[a-z]/i.test(name)) return name;
  return name
    .split(/(\s+|-)/)
    .map((word) => {
      let out = word;
      for (const [re, cyr] of CYR_PAIRS) out = out.replace(re, (m) => (m[0] === m[0].toUpperCase() ? cyr.toUpperCase() : cyr));
      out = out.replace(/[a-z]/gi, (ch) => {
        const cyr = CYR_SINGLE[ch.toLowerCase()];
        return cyr ? (ch === ch.toUpperCase() ? cyr.toUpperCase() : cyr) : ch;
      });
      return out.replace(new RegExp(APOS, 'g'), 'ъ');
    })
    .join('');
}
