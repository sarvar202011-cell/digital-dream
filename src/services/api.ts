/* =====================================================================
   API servis qatlami — ilovadagi BARCHA maʼlumot soʻrovlari shu yerdan
   oʻtadi. Komponentlar faqat `api.*` funksiyalarini chaqiradi.

   Ishlash rejimlari:
   • VITE_API_URL berilmagan  → mock server (brauzer localStorage)
   • VITE_API_URL berilgan    → haqiqiy REST backend (fetch orqali)

   Backend (Node.js / Python / Go …) quyidagi endpointlarni xuddi shu
   JSON shaklida (src/types) qaytarsa, frontendda hech narsa oʻzgarmaydi.
   Firebase kabi SDK ishlatilsa, faqat `request` funksiyasini almashtirish kifoya.
   ===================================================================== */

import type {
  Application, ApplicationPayload, ApplicationStatus, AttendanceFilter, AttendanceRecord,
  AttendanceSavePayload, AuthSession, Course, DashboardStats, Group, GroupPayload, LoginPayload,
  NewStudentPayload, Payment, PaymentFilter, PaymentPayload, RegisterPayload, RevenuePoint,
  StudentCabinet, User,
} from '../types';
import { t } from '../i18n';
import { ApiError, type HttpMethod } from './errors';

export { ApiError };

const BASE_URL = (import.meta.env.VITE_API_URL as string | undefined)?.replace(/\/$/, '');

/** true — mock (localStorage) rejimi. */
export const USE_MOCK = !BASE_URL;

let authToken: string | null = null;

/** Login boʻlgach token saqlanadi va har bir soʻrovga `Authorization` sarlavhasi qoʻshiladi. */
export function setAuthToken(token: string | null): void {
  authToken = token;
}

async function request<T>(method: HttpMethod, path: string, body?: unknown): Promise<T> {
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
    register: (p: RegisterPayload) => request<AuthSession>('POST', '/auth/register', p),
  },

  courses: {
    list: () => request<Course[]>('GET', '/courses').then((l) => l.map(localizeCourse)),
    get: (id: string) => request<Course>('GET', `/courses/${id}`).then(localizeCourse),
  },

  students: {
    list: () => request<User[]>('GET', '/users?role=student'),
    create: (p: NewStudentPayload) => request<User>('POST', '/users', p),
    remove: (id: string) => request<void>('DELETE', `/users/${id}`),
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
    /** Arizani qabul qilish: oʻquvchi yaratiladi (yoki topiladi) va guruhga qoʻshiladi. */
    accept: (id: string, groupId: string) =>
      request<{ application: Application; student: User }>('POST', `/applications/${id}/accept`, { groupId }),
    remove: (id: string) => request<void>('DELETE', `/applications/${id}`),
  },

  stats: {
    dashboard: () => request<DashboardStats>('GET', '/stats/dashboard'),
    revenue: (months = 12) => request<RevenuePoint[]>('GET', `/stats/revenue?months=${months}`),
  },

  /** Faqat mock rejim: namuna maʼlumotlarni boshlangʻich holatga qaytarish. */
  resetDemo: () => request<void>('POST', '/demo/reset'),
};
