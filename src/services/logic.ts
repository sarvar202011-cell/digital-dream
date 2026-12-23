/* =====================================================================
   Umumiy biznes-mantiq: mock server ham, Supabase qatlami ham shu
   funksiyalardan foydalanadi — natija ikkala rejimda bir xil boʻladi.
   ===================================================================== */

import type {
  Application, DashboardStats, GroupPayload, Payment, PaymentPayload, RevenuePoint, User,
} from '../types';
import { t } from '../i18n';
import { addMonths, addMonthsISO, monthShort, toISO, today, todayDate } from '../utils/date';
import { formatPhone, phoneKey } from '../utils/format';
import { ApiError, type HttpMethod } from './errors';

/** Parolning eng kam uzunligi (Supabase Auth talabi bilan bir xil). */
export const MIN_PASSWORD = 6;

/** Oʻquvchiga beriladigan tasodifiy parol: oʻxshash belgilar (0/o, 1/l/i) ishlatilmaydi. */
export function generatePassword(length = 8): string {
  const alphabet = 'abcdefghjkmnpqrstuvwxyz23456789';
  const bytes = new Uint32Array(length);
  crypto.getRandomValues(bytes);
  return Array.from(bytes, (b) => alphabet[b % alphabet.length]).join('');
}

/** Xato xabari foydalanuvchi tilida qaytariladi (kalit — oʻzbekcha matn). */
export function fail(status: number, message: string): never {
  throw new ApiError(status, t(message));
}

export function requireText(value: unknown, label: string): string {
  const s = typeof value === 'string' ? value.trim() : '';
  if (!s) fail(400, `${label} kiritilmagan`);
  return s;
}

export function ensurePhone(value: unknown): string {
  const s = requireText(value, 'Telefon raqami');
  if (phoneKey(s).length !== 9) fail(400, 'Telefon raqami notoʻgʻri (masalan: +998 90 123 45 67)');
  return formatPhone(s);
}

export function ensurePassword(value: unknown): string {
  const s = typeof value === 'string' ? value : '';
  if (s.length < MIN_PASSWORD) fail(400, 'Parol kamida 6 ta belgidan iborat boʻlsin');
  return s;
}

/** Email manzilni tekshiradi va kichik harflarga oʻtkazadi. */
export function ensureEmail(value: unknown): string {
  const s = requireText(value, 'Email').toLowerCase();
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(s)) fail(400, 'Email notoʻgʻri (masalan: ism@gmail.com)');
  return s;
}

/** Boʻsh boʻlsa undefined, aks holda tekshirilgan email. */
export function optionalEmail(value: unknown): string | undefined {
  return typeof value === 'string' && value.trim() ? ensureEmail(value) : undefined;
}

/** Muddati oʻtgan "kutilmoqda" toʻlov "kechikkan" sifatida qaytariladi. */
export function withStatus(p: Payment): Payment {
  if (p.status === 'kutilmoqda' && p.nextPaymentDate < today()) return { ...p, status: 'kechikkan' };
  return p;
}

/** Guruh maʼlumotini tekshirish va tartiblash (kurs mavjudligini chaqiruvchi tekshiradi). */
export function normalizeGroup(p: GroupPayload): GroupPayload {
  if (!p.schedule?.days?.length) fail(400, 'Kamida bitta dars kunini tanlang');
  if (!/^\d{2}:\d{2}$/.test(p.schedule.time ?? '')) fail(400, 'Dars vaqtini kiriting');
  return {
    name: requireText(p.name, 'Guruh nomi'),
    courseId: p.courseId,
    teacher: requireText(p.teacher, 'Oʻqituvchi'),
    schedule: { days: [...p.schedule.days].sort(), time: p.schedule.time },
  };
}

/** Toʻlov maʼlumotini tekshirish (oʻquvchi va guruh mavjudligini chaqiruvchi tekshiradi). */
export function normalizePayment(p: Partial<PaymentPayload>, partial: boolean): Partial<PaymentPayload> {
  if ((!partial || p.amount !== undefined) && !(Number(p.amount) > 0)) fail(400, 'Summa notoʻgʻri');
  if ((!partial || p.nextPaymentDate !== undefined) && !p.nextPaymentDate) fail(400, 'Keyingi toʻlov sanasini kiriting');
  const out = { ...p };
  if (out.amount !== undefined) out.amount = Math.round(Number(out.amount));
  // "Toʻlangan" holatda toʻlangan sana boʻlishi shart; aks holda u boʻsh qoladi
  if (out.status === 'tolangan' && !out.paidDate) out.paidDate = today();
  if (out.status && out.status !== 'tolangan') out.paidDate = null;
  return out;
}

/** "Toʻlandi" tugmasi: bugungi sana, keyingi sana = muddat + 1 oy (u ham oʻtgan boʻlsa — bugundan +1 oy). */
export function paidNow(p: Payment): Pick<Payment, 'paidDate' | 'nextPaymentDate' | 'status'> {
  if (p.status === 'tolangan') return { paidDate: p.paidDate, nextPaymentDate: p.nextPaymentDate, status: p.status };
  const next = addMonthsISO(p.nextPaymentDate || today(), 1);
  return { paidDate: today(), nextPaymentDate: next > today() ? next : addMonthsISO(today(), 1), status: 'tolangan' };
}

export function computeDashboard(input: {
  users: Pick<User, 'role'>[];
  groups: { studentIds: string[] }[];
  payments: Payment[];
  applications: Pick<Application, 'status'>[];
}): DashboardStats {
  const now = todayDate();
  const thisMonth = toISO(now).slice(0, 7);
  const prevMonth = toISO(addMonths(new Date(now.getFullYear(), now.getMonth(), 1), -1)).slice(0, 7);
  const payments = input.payments.map(withStatus);
  const sumBy = (list: Payment[]) => list.reduce((s, p) => s + p.amount, 0);
  const paid = payments.filter((p) => p.status === 'tolangan');
  const pending = payments.filter((p) => p.status === 'kutilmoqda');
  const overdue = payments.filter((p) => p.status === 'kechikkan');
  return {
    totalStudents: input.users.filter((u) => u.role === 'student').length,
    activeGroups: input.groups.filter((g) => g.studentIds.length > 0).length,
    monthRevenue: sumBy(paid.filter((p) => p.paidDate?.startsWith(thisMonth))),
    prevMonthRevenue: sumBy(paid.filter((p) => p.paidDate?.startsWith(prevMonth))),
    prevMonthToDateRevenue: sumBy(paid.filter((p) => p.paidDate?.startsWith(prevMonth) && Number(p.paidDate.slice(8)) <= now.getDate())),
    paidCount: paid.filter((p) => p.paidDate?.startsWith(thisMonth)).length,
    pendingCount: pending.length,
    pendingAmount: sumBy(pending),
    overdueCount: overdue.length,
    overdueAmount: sumBy(overdue),
    newApplications: input.applications.filter((a) => a.status === 'yangi').length,
  };
}

export function computeRevenue(payments: Payment[], monthsRaw: unknown): RevenuePoint[] {
  const months = Math.min(24, Math.max(1, Number(monthsRaw) || 12));
  const now = todayDate();
  const first = new Date(now.getFullYear(), now.getMonth(), 1);
  const points: RevenuePoint[] = [];
  for (let i = months - 1; i >= 0; i--) {
    const d = addMonths(first, -i);
    const month = toISO(d).slice(0, 7);
    const list = payments.filter((p) => p.status === 'tolangan' && p.paidDate?.startsWith(month));
    points.push({
      month,
      label: `${monthShort(d.getMonth())}${d.getMonth() === 0 || i === months - 1 ? ` ${String(d.getFullYear()).slice(2)}` : ''}`,
      total: list.reduce((s, p) => s + p.amount, 0),
      count: list.length,
    });
  }
  return points;
}

/* ---------- Mini router: "METHOD /path/:param" → handler ---------- */

export interface RouteCtx {
  params: Record<string, string>;
  query: URLSearchParams;
  body: any;
}
type Handler = (ctx: RouteCtx) => unknown;

export function createRouter() {
  const routes: Array<{ method: HttpMethod; pattern: RegExp; keys: string[]; handler: Handler }> = [];

  function on(method: HttpMethod, path: string, handler: Handler): void {
    const keys: string[] = [];
    const pattern = new RegExp(
      `^${path.replace(/:(\w+)/g, (_m, k: string) => {
        keys.push(k);
        return '([^/]+)';
      })}$`,
    );
    routes.push({ method, pattern, keys, handler });
  }

  async function handle(method: HttpMethod, url: string, body?: unknown): Promise<unknown> {
    const [path, qs = ''] = url.split('?');
    for (const r of routes) {
      if (r.method !== method) continue;
      const m = path.match(r.pattern);
      if (!m) continue;
      const params = Object.fromEntries(r.keys.map((k, i) => [k, decodeURIComponent(m[i + 1] ?? '')]));
      return await r.handler({ params, query: new URLSearchParams(qs), body: body ?? {} });
    }
    throw new ApiError(404, `Endpoint topilmadi: ${method} ${path}`);
  }

  return { on, handle };
}
