/* =====================================================================
   Mock REST server — brauzer ichida ishlaydigan "backend".
   api.ts dagi har bir endpoint shu yerda localStorage ustida bajariladi.
   Haqiqiy backend yozayotganda shu fayl biznes-mantiq uchun namuna boʻladi.
   ===================================================================== */

import type {
  Application, ApplicationPayload, ApplicationStatus, AttendanceSavePayload, AuthSession,
  DashboardStats, Group, GroupPayload, LoginPayload, NewStudentPayload, Payment, PaymentPayload,
  RegisterPayload, RevenuePoint, StudentCabinet, User,
} from '../types';
import { createSeed, SEED_VERSION, type MockDB, type UserRecord } from '../data/mockData';
import { t } from '../i18n';
import { addMonths, addMonthsISO, monthShort, toISO, today, todayDate } from '../utils/date';
import { formatPhone, phoneKey, uid } from '../utils/format';
import { ApiError, type HttpMethod } from './errors';

const DB_KEY = 'kursxona.db';

/* ---------- Saqlash ---------- */

function loadDB(): MockDB {
  try {
    const raw = localStorage.getItem(DB_KEY);
    if (raw) {
      const parsed = JSON.parse(raw) as MockDB;
      if (parsed.version === SEED_VERSION) return parsed;
    }
  } catch {
    /* localStorage mavjud emas yoki buzilgan — yangidan yaratamiz */
  }
  return createSeed();
}

let db: MockDB = loadDB();
persist();

function persist(): void {
  try {
    localStorage.setItem(DB_KEY, JSON.stringify(db));
  } catch {
    /* saqlab boʻlmadi (masalan, maxfiy rejim) — maʼlumot faqat xotirada qoladi */
  }
}

/* ---------- Yordamchilar ---------- */

/** Xato xabari foydalanuvchi tilida qaytariladi (kalit — oʻzbekcha matn). */
function fail(status: number, message: string): never {
  throw new ApiError(status, t(message));
}

function publicUser(u: UserRecord): User {
  const { password, ...rest } = u;
  void password;
  return rest;
}

function findOr404<T extends { id: string }>(list: T[], id: string, what: string): T {
  return list.find((x) => x.id === id) ?? fail(404, `${what} topilmadi`);
}

/** Muddati oʻtgan "kutilmoqda" toʻlov "kechikkan" sifatida qaytariladi. */
function withStatus(p: Payment): Payment {
  if (p.status === 'kutilmoqda' && p.nextPaymentDate < today()) return { ...p, status: 'kechikkan' };
  return p;
}

function requireText(value: unknown, label: string): string {
  const s = typeof value === 'string' ? value.trim() : '';
  if (!s) fail(400, `${label} kiritilmagan`);
  return s;
}

function ensurePhone(value: unknown): string {
  const s = requireText(value, 'Telefon raqami');
  if (phoneKey(s).length !== 9) fail(400, 'Telefon raqami notoʻgʻri (masalan: +998 90 123 45 67)');
  return formatPhone(s);
}

function createStudent(p: { fullName: string; phone: string; email?: string; password?: string }): UserRecord {
  const phone = ensurePhone(p.phone);
  if (db.users.some((u) => phoneKey(u.phone) === phoneKey(phone))) {
    fail(409, 'Bu telefon raqami bilan foydalanuvchi allaqachon mavjud');
  }
  const user: UserRecord = {
    id: uid('s'),
    fullName: requireText(p.fullName, 'Ism-familiya'),
    phone,
    email: p.email?.trim() || undefined,
    role: 'student',
    createdAt: today(),
    password: p.password?.trim() || '1234',
  };
  db.users.push(user);
  return user;
}

const session = (u: UserRecord): AuthSession => ({ user: publicUser(u), token: `mock-token-${u.id}` });

/* ---------- Mini router ---------- */

interface Ctx {
  params: Record<string, string>;
  query: URLSearchParams;
  body: any;
}
type Handler = (ctx: Ctx) => unknown;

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

export async function mockRequest<T>(method: HttpMethod, url: string, body?: unknown): Promise<T> {
  await new Promise((r) => setTimeout(r, 150)); // tarmoq kechikishini taqlid qilish
  const [path, qs = ''] = url.split('?');
  for (const r of routes) {
    if (r.method !== method) continue;
    const m = path.match(r.pattern);
    if (!m) continue;
    const params = Object.fromEntries(r.keys.map((k, i) => [k, decodeURIComponent(m[i + 1] ?? '')]));
    const result = r.handler({ params, query: new URLSearchParams(qs), body: body ?? {} });
    persist();
    return (result === undefined ? undefined : structuredClone(result)) as T;
  }
  throw new ApiError(404, `Endpoint topilmadi: ${method} ${path}`);
}

/* =====================================================================
   ENDPOINTLAR
   ===================================================================== */

/* ----- Auth ----- */
on('POST', '/auth/login', ({ body }) => {
  const { login, password } = body as LoginPayload;
  const l = String(login ?? '').trim().toLowerCase();
  const user = db.users.find(
    (u) =>
      (l === 'admin' && u.role === 'admin') ||
      (u.email && u.email.toLowerCase() === l) ||
      (phoneKey(l).length === 9 && phoneKey(u.phone) === phoneKey(l)),
  );
  if (!user || user.password !== password) fail(401, 'Login yoki parol notoʻgʻri');
  return session(user!);
});

on('POST', '/auth/register', ({ body }) => {
  const p = body as RegisterPayload;
  if (!p.password || p.password.length < 4) fail(400, 'Parol kamida 4 ta belgidan iborat boʻlsin');
  const user = createStudent(p);
  if (p.courseId) {
    findOr404(db.courses, p.courseId, 'Kurs');
    db.applications.push({
      id: uid('ap'), fullName: user.fullName, phone: user.phone, courseId: p.courseId,
      comment: p.comment?.trim() || undefined, userId: user.id, createdAt: today(), status: 'yangi',
    });
  }
  return session(user);
});

/* ----- Kurslar ----- */
on('GET', '/courses', () => db.courses);
on('GET', '/courses/:id', ({ params }) => findOr404(db.courses, params.id, 'Kurs'));

/* ----- Foydalanuvchilar / oʻquvchilar ----- */
on('GET', '/users', ({ query }) => {
  const role = query.get('role');
  return db.users.filter((u) => !role || u.role === role).map(publicUser);
});

on('POST', '/users', ({ body }) => {
  const p = body as NewStudentPayload;
  const user = createStudent(p);
  if (p.groupId) findOr404(db.groups, p.groupId, 'Guruh').studentIds.push(user.id);
  return publicUser(user);
});

on('DELETE', '/users/:id', ({ params }) => {
  const user = findOr404(db.users, params.id, 'Foydalanuvchi');
  if (user.role === 'admin') fail(400, 'Administratorni oʻchirib boʻlmaydi');
  db.users = db.users.filter((u) => u.id !== user.id);
  db.groups.forEach((g) => (g.studentIds = g.studentIds.filter((s) => s !== user.id)));
  db.attendance = db.attendance.filter((a) => a.studentId !== user.id);
  db.payments = db.payments.filter((p) => p.studentId !== user.id);
});

on('GET', '/students/:id/cabinet', ({ params }) => {
  const user = findOr404(db.users, params.id, 'Oʻquvchi');
  const cabinet: StudentCabinet = {
    user: publicUser(user),
    groups: db.groups
      .filter((g) => g.studentIds.includes(user.id))
      .map((group) => ({ group, course: db.courses.find((c) => c.id === group.courseId) ?? null })),
    attendance: db.attendance.filter((a) => a.studentId === user.id).sort((a, b) => b.date.localeCompare(a.date)),
    payments: db.payments.filter((p) => p.studentId === user.id).map(withStatus),
    applications: db.applications.filter((a) => a.userId === user.id || phoneKey(a.phone) === phoneKey(user.phone)),
  };
  return cabinet;
});

/* ----- Guruhlar ----- */
function validateGroup(p: GroupPayload): GroupPayload {
  findOr404(db.courses, p.courseId, 'Kurs');
  if (!p.schedule?.days?.length) fail(400, 'Kamida bitta dars kunini tanlang');
  if (!/^\d{2}:\d{2}$/.test(p.schedule.time ?? '')) fail(400, 'Dars vaqtini kiriting');
  return {
    name: requireText(p.name, 'Guruh nomi'),
    courseId: p.courseId,
    teacher: requireText(p.teacher, 'Oʻqituvchi'),
    schedule: { days: [...p.schedule.days].sort(), time: p.schedule.time },
  };
}

on('GET', '/groups', () => db.groups);

on('POST', '/groups', ({ body }) => {
  const data = validateGroup(body as GroupPayload);
  if (db.groups.some((g) => g.name.toLowerCase() === data.name.toLowerCase())) fail(409, 'Bunday nomli guruh mavjud');
  const group: Group = { id: uid('g'), ...data, studentIds: [], createdAt: today() };
  db.groups.push(group);
  return group;
});

on('PUT', '/groups/:id', ({ params, body }) => {
  const group = findOr404(db.groups, params.id, 'Guruh');
  Object.assign(group, validateGroup(body as GroupPayload));
  return group;
});

on('DELETE', '/groups/:id', ({ params }) => {
  findOr404(db.groups, params.id, 'Guruh');
  db.groups = db.groups.filter((g) => g.id !== params.id);
  db.attendance = db.attendance.filter((a) => a.groupId !== params.id);
});

on('POST', '/groups/:id/students', ({ params, body }) => {
  const group = findOr404(db.groups, params.id, 'Guruh');
  const studentId = String((body as { studentId?: string }).studentId ?? '');
  findOr404(db.users, studentId, 'Oʻquvchi');
  if (group.studentIds.includes(studentId)) fail(409, 'Oʻquvchi bu guruhda allaqachon bor');
  group.studentIds.push(studentId);
  return group;
});

on('DELETE', '/groups/:id/students/:studentId', ({ params }) => {
  const group = findOr404(db.groups, params.id, 'Guruh');
  group.studentIds = group.studentIds.filter((s) => s !== params.studentId);
  return group;
});

/* ----- Davomat ----- */
on('GET', '/attendance', ({ query }) => {
  const groupId = query.get('groupId');
  const studentId = query.get('studentId');
  const date = query.get('date');
  return db.attendance.filter(
    (a) => (!groupId || a.groupId === groupId) && (!studentId || a.studentId === studentId) && (!date || a.date === date),
  );
});

on('PUT', '/attendance', ({ body }) => {
  const p = body as AttendanceSavePayload;
  findOr404(db.groups, p.groupId, 'Guruh');
  if (!/^\d{4}-\d{2}-\d{2}$/.test(p.date ?? '')) fail(400, 'Sana notoʻgʻri');
  if (p.date > today()) fail(400, 'Kelajakdagi sana uchun davomat belgilab boʻlmaydi');
  db.attendance = db.attendance.filter((a) => !(a.groupId === p.groupId && a.date === p.date));
  const saved = p.records.map((r) => ({
    id: `a_${p.groupId}_${r.studentId}_${p.date}`, groupId: p.groupId, studentId: r.studentId, date: p.date, status: r.status,
  }));
  db.attendance.push(...saved);
  return saved;
});

/* ----- Toʻlovlar ----- */
function validatePayment(p: Partial<PaymentPayload>, partial: boolean): Partial<PaymentPayload> {
  if (!partial || p.studentId !== undefined) findOr404(db.users, p.studentId ?? '', 'Oʻquvchi');
  if (!partial || p.groupId !== undefined) findOr404(db.groups, p.groupId ?? '', 'Guruh');
  if ((!partial || p.amount !== undefined) && !(Number(p.amount) > 0)) fail(400, 'Summa notoʻgʻri');
  if ((!partial || p.nextPaymentDate !== undefined) && !p.nextPaymentDate) fail(400, 'Keyingi toʻlov sanasini kiriting');
  const out = { ...p };
  if (out.amount !== undefined) out.amount = Math.round(Number(out.amount));
  // "Toʻlangan" holatda toʻlangan sana boʻlishi shart; aks holda u boʻsh qoladi
  if (out.status === 'tolangan' && !out.paidDate) out.paidDate = today();
  if (out.status && out.status !== 'tolangan') out.paidDate = null;
  return out;
}

on('GET', '/payments', ({ query }) => {
  const studentId = query.get('studentId');
  const groupId = query.get('groupId');
  return db.payments
    .filter((p) => (!studentId || p.studentId === studentId) && (!groupId || p.groupId === groupId))
    .map(withStatus);
});

on('POST', '/payments', ({ body }) => {
  const data = validatePayment(body as PaymentPayload, false) as PaymentPayload;
  const payment: Payment = { ...data, id: uid('p') };
  db.payments.push(payment);
  return withStatus(payment);
});

on('PATCH', '/payments/:id', ({ params, body }) => {
  const payment = findOr404(db.payments, params.id, 'Toʻlov');
  Object.assign(payment, validatePayment(body as Partial<PaymentPayload>, true));
  return withStatus(payment);
});

on('POST', '/payments/:id/pay', ({ params }) => {
  const payment = findOr404(db.payments, params.id, 'Toʻlov');
  if (payment.status !== 'tolangan') {
    payment.paidDate = today();
    // Keyingi sana = muddat + 1 oy; u ham oʻtib ketgan boʻlsa — bugundan +1 oy
    const next = addMonthsISO(payment.nextPaymentDate || today(), 1);
    payment.nextPaymentDate = next > today() ? next : addMonthsISO(today(), 1);
    payment.status = 'tolangan';
  }
  return withStatus(payment);
});

on('DELETE', '/payments/:id', ({ params }) => {
  findOr404(db.payments, params.id, 'Toʻlov');
  db.payments = db.payments.filter((p) => p.id !== params.id);
});

/* ----- Arizalar ----- */
on('GET', '/applications', () => [...db.applications].sort((a, b) => b.createdAt.localeCompare(a.createdAt)));

on('POST', '/applications', ({ body }) => {
  const p = body as ApplicationPayload;
  findOr404(db.courses, p.courseId, 'Kurs');
  const app: Application = {
    id: uid('ap'), fullName: requireText(p.fullName, 'Ism-familiya'), phone: ensurePhone(p.phone),
    courseId: p.courseId, comment: p.comment?.trim() || undefined, userId: p.userId, createdAt: today(), status: 'yangi',
  };
  db.applications.push(app);
  return app;
});

on('PATCH', '/applications/:id', ({ params, body }) => {
  const app = findOr404(db.applications, params.id, 'Ariza');
  app.status = (body as { status: ApplicationStatus }).status;
  return app;
});

on('POST', '/applications/:id/accept', ({ params, body }) => {
  const app = findOr404(db.applications, params.id, 'Ariza');
  const group = findOr404(db.groups, String((body as { groupId?: string }).groupId ?? ''), 'Guruh');
  const student =
    db.users.find((u) => u.id === app.userId) ??
    db.users.find((u) => phoneKey(u.phone) === phoneKey(app.phone)) ??
    createStudent({ fullName: app.fullName, phone: app.phone });
  if (!group.studentIds.includes(student.id)) group.studentIds.push(student.id);
  app.status = 'qabul_qilindi';
  app.userId = student.id;
  return { application: app, student: publicUser(student) };
});

on('DELETE', '/applications/:id', ({ params }) => {
  db.applications = db.applications.filter((a) => a.id !== params.id);
});

/* ----- Statistika ----- */
on('GET', '/stats/dashboard', () => {
  const now = todayDate();
  const thisMonth = toISO(now).slice(0, 7);
  const prevMonth = toISO(addMonths(new Date(now.getFullYear(), now.getMonth(), 1), -1)).slice(0, 7);
  const payments = db.payments.map(withStatus);
  const sumBy = (list: Payment[]) => list.reduce((s, p) => s + p.amount, 0);
  const paid = payments.filter((p) => p.status === 'tolangan');
  const pending = payments.filter((p) => p.status === 'kutilmoqda');
  const overdue = payments.filter((p) => p.status === 'kechikkan');
  const stats: DashboardStats = {
    totalStudents: db.users.filter((u) => u.role === 'student').length,
    activeGroups: db.groups.filter((g) => g.studentIds.length > 0).length,
    monthRevenue: sumBy(paid.filter((p) => p.paidDate?.startsWith(thisMonth))),
    prevMonthRevenue: sumBy(paid.filter((p) => p.paidDate?.startsWith(prevMonth))),
    prevMonthToDateRevenue: sumBy(paid.filter((p) => p.paidDate?.startsWith(prevMonth) && Number(p.paidDate.slice(8)) <= now.getDate())),
    paidCount: paid.filter((p) => p.paidDate?.startsWith(thisMonth)).length,
    pendingCount: pending.length,
    pendingAmount: sumBy(pending),
    overdueCount: overdue.length,
    overdueAmount: sumBy(overdue),
    newApplications: db.applications.filter((a) => a.status === 'yangi').length,
  };
  return stats;
});

on('GET', '/stats/revenue', ({ query }) => {
  const months = Math.min(24, Math.max(1, Number(query.get('months')) || 12));
  const now = todayDate();
  const first = new Date(now.getFullYear(), now.getMonth(), 1);
  const points: RevenuePoint[] = [];
  for (let i = months - 1; i >= 0; i--) {
    const d = addMonths(first, -i);
    const month = toISO(d).slice(0, 7);
    const list = db.payments.filter((p) => p.status === 'tolangan' && p.paidDate?.startsWith(month));
    points.push({
      month,
      label: `${monthShort(d.getMonth())}${d.getMonth() === 0 || i === months - 1 ? ` ${String(d.getFullYear()).slice(2)}` : ''}`,
      total: list.reduce((s, p) => s + p.amount, 0),
      count: list.length,
    });
  }
  return points;
});

/* ----- Demo ----- */
on('POST', '/demo/reset', () => {
  db = createSeed();
});
