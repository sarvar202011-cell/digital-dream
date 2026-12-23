/* =====================================================================
   API servis qatlami — ilovadagi BARCHA maʼlumot soʻrovlari shu yerdan
   oʻtadi. Komponentlar faqat `api.*` funksiyalarini chaqiradi.

   Ishlash rejimlari (birinchi mos kelgani tanlanadi):
   • VITE_SUPABASE_URL + VITE_SUPABASE_ANON_KEY → Supabase (supabaseServer.ts)
   • VITE_API_URL                              → haqiqiy REST backend (fetch orqali)
   • hech biri berilmagan                      → mock server (brauzer localStorage)

   Backend (Node.js / Python / Go …) quyidagi endpointlarni xuddi shu
   JSON shaklida (src/types) qaytarsa, frontendda hech narsa oʻzgarmaydi.
   Firebase kabi SDK ishlatilsa, faqat `request` funksiyasini almashtirish kifoya.
   ===================================================================== */

import type {
  AcceptApplicationPayload, AcceptApplicationResult, AccountUpdatePayload, AccountUpdateResult, Application, ApplicationPayload, ApplicationStatus, AttendanceFilter, AttendanceRecord,
  AttendanceSavePayload, AuthSession, Course, DashboardStats, Group, GroupPayload, LoginPayload,
  NewStudentPayload, OverdueNotice, Payment, PaymentFilter, PaymentPayload, RevenuePoint,
  StudentCabinet, User,
} from '../types';
import { t } from '../i18n';
import { ApiError, type HttpMethod } from './errors';

export { ApiError };

// Har bir oʻzgaruvchi alohida oʻqiladi: shunda Vite bundlega faqat shularni qoʻyadi
const BASE_URL = (import.meta.env.VITE_API_URL as string | undefined)?.replace(/\/$/, '');

/** true — maʼlumotlar Supabase da saqlanadi. */
export const USE_SUPABASE = Boolean(
  (import.meta.env.VITE_SUPABASE_URL as string | undefined)?.trim() &&
    ((import.meta.env.VITE_SUPABASE_ANON_KEY ?? import.meta.env.VITE_SUPABASE_PUBLISHABLE_KEY) as string | undefined)?.trim(),
);

/** true — mock (localStorage) rejimi. */
export const USE_MOCK = !USE_SUPABASE && !BASE_URL;

/** Supabase qatlami faqat kerak boʻlganda yuklanadi (mock rejimda bundlega kirmaydi). */
const supabaseLayer = () => import('./supabaseServer');

let authToken: string | null = null;

/** Login boʻlgach token saqlanadi va har bir soʻrovga `Authorization` sarlavhasi qoʻshiladi. */
export function setAuthToken(token: string | null): void {
  authToken = token;
}

async function request<T>(method: HttpMethod, path: string, body?: unknown): Promise<T> {
  if (USE_SUPABASE) {
    const { supabaseRequest } = await supabaseLayer();
    return supabaseRequest<T>(method, path, body);
  }
  if (USE_MOCK) {
    // Mock server faqat kerak boʻlganda yuklanadi (haqiqiy backendda bundlega kirmaydi)
    const { mockRequest } = await import('./mockServer');
    return mockRequest<T>(method, path, body);
  }

  const res = await fetch(`${BASE_URL}${path}`, {
    method,
    headers: {
      'Content-Type': 'application/json',
      ...(authToken ? { Authorization: `Bearer ${authToken}` } : {}),
    },
    body: body === undefined ? undefined : JSON.stringify(body),
  });

  if (!res.ok) {
    let message = `Server xatosi (${res.status})`;
    try {
      const data = (await res.json()) as { message?: string };
      if (data.message) message = data.message;
    } catch {
      /* javob JSON emas */
    }
    throw new ApiError(res.status, message);
  }
  if (res.status === 204) return undefined as T;
  return (await res.json()) as T;
}

/** { groupId: 'g1', date: undefined } → "?groupId=g1" */
function query(params: object): string {
  const entries = Object.entries(params).filter(([, v]) => v !== undefined && v !== '');
  return entries.length ? `?${new URLSearchParams(entries as Array<[string, string]>).toString()}` : '';
}

/** Kurs matnlari (nom, tavsif, mavzular) joriy tilga oʻgiriladi; lugʻat: src/i18n/ru.ts. */
const localizeCourse = (c: Course): Course => ({
  ...c,
  title: t(c.title),
  shortDescription: t(c.shortDescription),
  description: t(c.description),
  level: t(c.level),
  scheduleText: t(c.scheduleText),
  topics: c.topics.map((x) => t(x)),
});

export const api = {
  auth: {
    login: (p: LoginPayload) => request<AuthSession>('POST', '/auth/login', p),
    /** Administrator ismi, emaili va parolini oʻzgartirish (joriy parol bilan tasdiqlanadi). */
    updateAccount: (p: AccountUpdatePayload) => request<AccountUpdateResult>('PATCH', '/auth/account', p),
    /** Supabase sessiyasini yopish (boshqa rejimlarda token shunchaki unutiladi). */
    logout: async (): Promise<void> => {
      if (USE_SUPABASE) await (await supabaseLayer()).signOut();
    },
    /** Server tomondagi sessiya tugasa (muddati oʻtsa yoki boshqa oynada chiqilsa) chaqiriladi. Obunani bekor qiladigan funksiya qaytaradi. */
    onSessionLost: (cb: () => void): (() => void) => {
      if (!USE_SUPABASE) return () => {};
      let unsubscribe: (() => void) | null = null;
      let cancelled = false;
      void supabaseLayer().then((m) => {
        if (!cancelled) unsubscribe = m.onSessionLost(cb);
      });
      return () => {
        cancelled = true;
        unsubscribe?.();
      };
    },
  },

  courses: {
    list: () => request<Course[]>('GET', '/courses').then((l) => l.map(localizeCourse)),
    get: (id: string) => request<Course>('GET', `/courses/${id}`).then(localizeCourse),
  },

  students: {
    list: () => request<User[]>('GET', '/users?role=student'),
    create: (p: NewStudentPayload) => request<User>('POST', '/users', p),
    remove: (id: string) => request<void>('DELETE', `/users/${id}`),
    /** Oʻquvchiga yangi parol (unutgan boʻlsa); eski sessiyalari yopiladi. */
    setPassword: (id: string, password: string) => request<void>('PUT', `/users/${id}/password`, { password }),
    cabinet: (id: string) =>
      request<StudentCabinet>('GET', `/students/${id}/cabinet`).then((c) => ({
        ...c,
        groups: c.groups.map((g) => ({ ...g, course: g.course && localizeCourse(g.course) })),
      })),
  },

  groups: {
    list: () => request<Group[]>('GET', '/groups'),
    create: (p: GroupPayload) => request<Group>('POST', '/groups', p),
    update: (id: string, p: GroupPayload) => request<Group>('PUT', `/groups/${id}`, p),
    remove: (id: string) => request<void>('DELETE', `/groups/${id}`),
    addStudent: (groupId: string, studentId: string) =>
      request<Group>('POST', `/groups/${groupId}/students`, { studentId }),
    removeStudent: (groupId: string, studentId: string) =>
      request<Group>('DELETE', `/groups/${groupId}/students/${studentId}`),
  },

  attendance: {
    list: (f: AttendanceFilter = {}) => request<AttendanceRecord[]>('GET', `/attendance${query(f)}`),
    save: (p: AttendanceSavePayload) => request<AttendanceRecord[]>('PUT', '/attendance', p),
  },

  payments: {
    list: (f: PaymentFilter = {}) => request<Payment[]>('GET', `/payments${query(f)}`),
    create: (p: PaymentPayload) => request<Payment>('POST', '/payments', p),
    update: (id: string, p: Partial<PaymentPayload>) => request<Payment>('PATCH', `/payments/${id}`, p),
    /** Toʻlovni "toʻlandi" deb belgilash: bugungi sana, keyingi sana +1 oy. */
    markPaid: (id: string) => request<Payment>('POST', `/payments/${id}/pay`),
    remove: (id: string) => request<void>('DELETE', `/payments/${id}`),
  },

  applications: {
    list: () => request<Application[]>('GET', '/applications'),
    create: (p: ApplicationPayload) => request<Application>('POST', '/applications', p),
    setStatus: (id: string, status: ApplicationStatus) =>
      request<Application>('PATCH', `/applications/${id}`, { status }),
    /** Arizani qabul qilish: oʻquvchi topiladi yoki (parol berilsa) yangi kabinet ochiladi, keyin guruhga qoʻshiladi. */
    accept: (id: string, p: AcceptApplicationPayload) =>
      request<AcceptApplicationResult>('POST', `/applications/${id}/accept`, p),
    remove: (id: string) => request<void>('DELETE', `/applications/${id}`),
  },

  notifications: {
    /** Muddati oʻtgan toʻlovlar boʻyicha oʻquvchilarga eslatma xatlari (har bir muddat uchun bir marta). */
    sendOverdue: () => request<OverdueNotice>('POST', '/notifications/overdue'),
  },

  stats: {
    dashboard: () => request<DashboardStats>('GET', '/stats/dashboard'),
    revenue: (months = 12) => request<RevenuePoint[]>('GET', `/stats/revenue?months=${months}`),
  },
};
