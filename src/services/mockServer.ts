/* =====================================================================
   Mock REST server — brauzer ichida ishlaydigan "backend".
   api.ts dagi har bir endpoint shu yerda localStorage ustida bajariladi.
   Haqiqiy backend yozayotganda shu fayl biznes-mantiq uchun namuna boʻladi.
   ===================================================================== */

import type {
  AcceptApplicationPayload, AcceptApplicationResult, AccountUpdatePayload, Application, ApplicationPayload, ApplicationStatus, AttendanceSavePayload, AuthSession,
  Group, GroupPayload, LoginPayload, NewStudentPayload, Payment, PaymentPayload,
  StudentCabinet, User,
} from '../types';
import { createSeed, SEED_VERSION, type MockDB, type UserRecord } from '../data/mockData';
import { today } from '../utils/date';
import { phoneKey, uid } from '../utils/format';
import type { HttpMethod } from './errors';
import {
  computeDashboard, computeRevenue, createRouter, ensureEmail, ensurePassword, ensurePhone, fail,
  normalizeGroup, normalizePayment, optionalEmail, paidNow, requireText, withStatus,
} from './logic';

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

function publicUser(u: UserRecord): User {
  const { password, ...rest } = u;
  void password;
  return rest;
}

function findOr404<T extends { id: string }>(list: T[], id: string, what: string): T {
  return list.find((x) => x.id === id) ?? fail(404, `${what} topilmadi`);
}

function createStudent(p: { fullName: string; phone: string; email?: string; password?: string }): UserRecord {
  const password = ensurePassword(p.password?.trim());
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
    password,
  };
  db.users.push(user);
  return user;
}

const session = (u: UserRecord): AuthSession => ({ user: publicUser(u), token: `mock-token-${u.id}` });

/* ---------- Soʻrovni bajarish ---------- */

const { on, handle } = createRouter();

export async function mockRequest<T>(method: HttpMethod, url: string, body?: unknown): Promise<T> {
  await new Promise((r) => setTimeout(r, 150)); // tarmoq kechikishini taqlid qilish
  const result = await handle(method, url, body);
  persist();
  return (result === undefined ? undefined : structuredClone(result)) as T;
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

on('PATCH', '/auth/account', ({ body }) => {
  const p = body as AccountUpdatePayload;
  const user = findOr404(db.users, String(p.userId ?? ''), 'Foydalanuvchi');
  if (user.role !== 'admin') fail(403, 'Bu amal uchun ruxsat yoʻq');
  if (user.password !== p.currentPassword) fail(401, 'Joriy parol notoʻgʻri');
  const fullName = requireText(p.fullName, 'Ism');
  const email = ensureEmail(p.email);
  const newPassword = p.newPassword ? ensurePassword(p.newPassword) : null;
  if (db.users.some((u) => u.id !== user.id && u.email?.toLowerCase() === email)) {
    fail(409, 'Bu email boshqa hisobda ishlatilgan');
  }
  Object.assign(user, { fullName, email }, newPassword ? { password: newPassword } : {});
  return { user: publicUser(user), emailPending: false };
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

on('PUT', '/users/:id/password', ({ params, body }) => {
  const user = findOr404(db.users, params.id, 'Oʻquvchi');
  if (user.role !== 'student') fail(404, 'Oʻquvchi topilmadi');
  user.password = ensurePassword((body as { password?: string }).password?.trim());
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
  return normalizeGroup(p);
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
  return normalizePayment(p, partial);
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
  Object.assign(payment, paidNow(payment));
  return withStatus(payment);
});

on('DELETE', '/payments/:id', ({ params }) => {
  findOr404(db.payments, params.id, 'Toʻlov');
  db.payments = db.payments.filter((p) => p.id !== params.id);
});

/* ----- Xabarnomalar: mock rejimda pochta yoʻq ----- */
on('POST', '/notifications/overdue', () => ({ overdue: 0, sent: 0, noEmail: 0, failed: 0 }));

/* ----- Arizalar ----- */
on('GET', '/applications', () => [...db.applications].sort((a, b) => b.createdAt.localeCompare(a.createdAt)));

on('POST', '/applications', ({ body }) => {
  const p = body as ApplicationPayload;
  findOr404(db.courses, p.courseId, 'Kurs');
  const app: Application = {
    id: uid('ap'), fullName: requireText(p.fullName, 'Ism-familiya'), phone: ensurePhone(p.phone),
    courseId: p.courseId, email: optionalEmail(p.email), comment: p.comment?.trim() || undefined, userId: p.userId,
    createdAt: today(), status: 'yangi',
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
  const existing =
    db.users.find((u) => u.id === app.userId) ?? db.users.find((u) => phoneKey(u.phone) === phoneKey(app.phone));
  const student =
    existing ??
    createStudent({ fullName: app.fullName, phone: app.phone, email: app.email, password: (body as AcceptApplicationPayload).password });
  if (!student.email && app.email) student.email = app.email;
  if (!group.studentIds.includes(student.id)) group.studentIds.push(student.id);
  app.status = 'qabul_qilindi';
  app.userId = student.id;
  return { application: app, student: publicUser(student), created: !existing } satisfies AcceptApplicationResult;
});

on('DELETE', '/applications/:id', ({ params }) => {
  db.applications = db.applications.filter((a) => a.id !== params.id);
});

/* ----- Statistika ----- */
on('GET', '/stats/dashboard', () => computeDashboard(db));

on('GET', '/stats/revenue', ({ query }) => computeRevenue(db.payments, query.get('months')));
