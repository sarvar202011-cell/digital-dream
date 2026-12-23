/* =====================================================================
   Supabase qatlami — api.ts dagi endpointlar Supabase (Postgres + Auth)
   ustida bajariladi. Sxema va ruxsatlar: supabase/schema.sql.

   Kirish: Supabase Auth email talab qiladi, oʻquvchilar esa telefon raqami
   bilan kiradi. Shuning uchun har bir telefon raqamiga texnik email
   beriladi: +998 90 123 45 67 → 998901234567@<AUTH_DOMAIN>.
   "admin" va haqiqiy email bilan kirishda texnik email bazadan olinadi.
   ===================================================================== */

import { createClient, type AuthError, type PostgrestError, type SupabaseClient } from '@supabase/supabase-js';
import type {
  AcceptApplicationPayload, AcceptApplicationResult, AccountUpdatePayload, AccountUpdateResult, Application, ApplicationPayload, ApplicationStatus, AttendanceRecord, AttendanceSavePayload, AuthSession,
  Course, Group, GroupPayload, LoginPayload, NewStudentPayload, Payment, PaymentPayload,
  OverdueNotice, StudentCabinet, User,
} from '../types';
import { COURSES } from '../data/mockData';
import { t } from '../i18n';
import { today } from '../utils/date';
import { phoneKey } from '../utils/format';
import { ApiError, type HttpMethod } from './errors';
import {
  computeDashboard, computeRevenue, createRouter, ensureEmail, ensurePassword, ensurePhone, fail,
  normalizeGroup, normalizePayment, optionalEmail, paidNow, requireText, withStatus,
} from './logic';

// Har bir oʻzgaruvchi alohida oʻqiladi: shunda Vite bundlega faqat shularni qoʻyadi
const URL = (import.meta.env.VITE_SUPABASE_URL as string | undefined)?.trim() ?? '';
const KEY =
  ((import.meta.env.VITE_SUPABASE_ANON_KEY ?? import.meta.env.VITE_SUPABASE_PUBLISHABLE_KEY) as string | undefined)?.trim() ?? '';
/** Texnik emaillar domeni. Supabase manzilni rad etsa, boshqa domen bering. */
const AUTH_DOMAIN = ((import.meta.env.VITE_SUPABASE_AUTH_DOMAIN as string | undefined)?.trim() || 'digitaldream.uz').toLowerCase();

/** Asosiy mijoz: kirgan foydalanuvchi sessiyasi shu yerda saqlanadi. */
const sb: SupabaseClient = createClient(URL, KEY, { auth: { storageKey: 'kursxona.auth' } });

/**
 * Admin yangi oʻquvchi yaratganda ishlatiladigan alohida mijoz:
 * signUp asosiy mijozda bajarilsa, admin sessiyasi oʻquvchinikiga almashib qolardi.
 */
let signupClient: SupabaseClient | null = null;
const getSignupClient = () =>
  (signupClient ??= createClient(URL, KEY, {
    auth: { storageKey: 'kursxona.signup', persistSession: false, autoRefreshToken: false, detectSessionInUrl: false },
  }));

/* ---------- Xatolar ---------- */

const PHONE_TAKEN = 'Bu telefon raqami bilan foydalanuvchi allaqachon mavjud';

function dbError(e: PostgrestError): never {
  const text = `${e.message} ${e.details ?? ''}`;
  switch (e.code) {
    case '23505':
      if (text.includes('groups_name_key')) fail(409, 'Bunday nomli guruh mavjud');
      if (text.includes('profiles_phone_key')) fail(409, PHONE_TAKEN);
      if (text.includes('attendance_')) fail(409, 'Bu kun uchun davomat allaqachon saqlangan');
      fail(409, 'Bunday yozuv allaqachon mavjud');
    case '23503':
      fail(400, 'Bogʻliq yozuv topilmadi (oʻquvchi, guruh yoki kurs)');
    case '42501':
      fail(403, 'Bu amal uchun ruxsat yoʻq');
    case 'PGRST116':
      fail(404, 'Maʼlumot topilmadi');
    case 'P0001':
      fail(400, e.message);
    default:
      throw new ApiError(500, `${t('Server xatosi')}: ${e.message}`);
  }
}

function authError(e: AuthError): never {
  switch (e.code) {
    case 'invalid_credentials':
      fail(401, 'Login yoki parol notoʻgʻri');
    case 'user_already_exists':
    case 'email_exists':
      fail(409, PHONE_TAKEN);
    case 'weak_password':
      fail(400, 'Parol kamida 6 ta belgidan iborat boʻlsin');
    case 'email_not_confirmed':
      fail(403, 'Hisob hali tasdiqlanmagan. Administrator Supabase da "Confirm email" ni oʻchirishi kerak.');
    case 'signup_disabled':
    case 'email_provider_disabled':
      fail(403, 'Roʻyxatdan oʻtish oʻchirilgan. Administrator Supabase da email orqali kirishni yoqishi kerak.');
    case 'email_address_invalid':
      fail(400, 'Supabase texnik email manzilni qabul qilmadi. VITE_SUPABASE_AUTH_DOMAIN sozlamasini tekshiring.');
    case 'over_request_rate_limit':
    case 'over_email_send_rate_limit':
      fail(429, 'Juda koʻp urinish. Birozdan soʻng qayta urinib koʻring.');
    default:
      // Profil triggeri xatosi (masalan, telefon band) shu koʻrinishda keladi
      if (/database error saving new user/i.test(e.message)) fail(409, PHONE_TAKEN);
      throw new ApiError(e.status ?? 500, `${t('Server xatosi')}: ${e.message}`);
  }
}

/** Supabase javobidan maʼlumotni oladi yoki xatoni foydalanuvchi tilidagi ApiError ga aylantiradi. */
function must<T>(res: { data: T | null; error: PostgrestError | null }): T {
  if (res.error) dbError(res.error);
  return res.data as T;
}

/** `.single()` javobi: qator albatta boʻladi (aks holda PGRST116 xatosi). */
const one = (res: { data: Row | null; error: PostgrestError | null }): Row => must(res) as Row;

/* ---------- Qatorlar ↔ domen turlari ---------- */

type Row = Record<string, any>;

const toUser = (r: Row): User => ({
  id: r.id,
  fullName: r.full_name,
  phone: r.phone ?? '',
  email: r.email ?? undefined,
  role: r.role,
  createdAt: r.created_at,
});

const toGroup = (r: Row): Group => ({
  id: r.id,
  name: r.name,
  courseId: r.course_id,
  teacher: r.teacher,
  schedule: { days: r.days ?? [], time: r.time },
  studentIds: r.student_ids ?? [],
  createdAt: r.created_at,
});

const groupRow = (g: GroupPayload) => ({
  name: g.name, course_id: g.courseId, teacher: g.teacher, days: g.schedule.days, time: g.schedule.time,
});

const toAttendance = (r: Row): AttendanceRecord => ({
  id: r.id, groupId: r.group_id, studentId: r.student_id, date: r.date, status: r.status,
});

const toPayment = (r: Row): Payment =>
  withStatus({
    id: r.id,
    studentId: r.student_id,
    groupId: r.group_id ?? '',
    amount: r.amount,
    paidDate: r.paid_date,
    nextPaymentDate: r.next_payment_date,
    status: r.status,
    note: r.note ?? undefined,
  });

function paymentRow(p: Partial<PaymentPayload>): Row {
  const row: Row = {};
  if (p.studentId !== undefined) row.student_id = p.studentId;
  if (p.groupId !== undefined) row.group_id = p.groupId || null;
  if (p.amount !== undefined) row.amount = p.amount;
  if (p.paidDate !== undefined) row.paid_date = p.paidDate;
  if (p.nextPaymentDate !== undefined) row.next_payment_date = p.nextPaymentDate;
  if (p.status !== undefined) row.status = p.status;
  if (p.note !== undefined) row.note = p.note?.trim() || null;
  return row;
}

const toApplication = (r: Row): Application => ({
  id: r.id,
  fullName: r.full_name,
  phone: r.phone,
  courseId: r.course_id,
  email: r.email ?? undefined,
  comment: r.comment ?? undefined,
  userId: r.user_id ?? undefined,
  createdAt: r.created_at,
  status: r.status,
});

/* ---------- Yordamchilar ---------- */

const authEmailForPhone = (phone: string) => `998${phoneKey(phone)}@${AUTH_DOMAIN}`;

function findCourse(id: string): Course {
  return COURSES.find((c) => c.id === id) ?? fail(404, 'Kurs topilmadi');
}

async function getProfile(id: string): Promise<User> {
  return toUser(one(await sb.from('profiles').select('*').eq('id', id).single()));
}

async function getGroup(id: string): Promise<Group> {
  const row = must(await sb.from('groups').select('*').eq('id', id).maybeSingle());
  return row ? toGroup(row) : fail(404, 'Guruh topilmadi');
}

async function findStudentByPhone(phone: string): Promise<User | null> {
  const rows = must(await sb.from('profiles').select('*').not('phone', 'is', null));
  const row = (rows as Row[]).find((r) => phoneKey(r.phone) === phoneKey(phone));
  return row ? toUser(row) : null;
}

/**
 * Administrator oʻquvchiga kabinet ochadi. Avval shu raqamga "taklif" yoziladi (faqat admin
 * yoza oladi): baza triggeri taklifsiz hisobga profil bermaydi, shuning uchun saytdan
 * yoki API orqali oʻzicha roʻyxatdan oʻtib boʻlmaydi. Profil trigger orqali yaratiladi.
 */
async function createStudentAccount(p: { fullName: string; phone: string; email?: string; password: string }): Promise<string> {
  must(await sb.from('student_invites').upsert({ phone_key: phoneKey(p.phone) }));
  // Alohida mijoz: admin sessiyasi oʻquvchinikiga almashib qolmasligi uchun
  const { data, error } = await getSignupClient().auth.signUp({
    email: authEmailForPhone(p.phone),
    password: p.password,
    options: { data: { full_name: p.fullName, phone: p.phone, email: p.email || '', created_at: today() } },
  });
  if (error) authError(error);
  // "Confirm email" yoqilgan boʻlsa, sessiya qaytmaydi; takroriy raqamda esa identities boʻsh keladi
  if (!data.user?.identities?.length) fail(409, PHONE_TAKEN);
  if (!data.session) {
    fail(403, 'Hisob yaratildi, lekin kirish uchun email tasdiqlash kerak. Administrator Supabase da "Confirm email" ni oʻchirishi kerak.');
  }
  return data.user!.id;
}

async function addToGroup(group: Group, studentId: string): Promise<Group> {
  if (group.studentIds.includes(studentId)) return group;
  const row = one(
    await sb.from('groups').update({ student_ids: [...group.studentIds, studentId] }).eq('id', group.id).select().single(),
  );
  return toGroup(row);
}

/* ---------- Sessiya ---------- */

/** Supabase sessiyasi tugasa yoki chiqilsa, ilova sessiyasini ham tozalash uchun. */
export function onSessionLost(cb: () => void): () => void {
  const { data } = sb.auth.onAuthStateChange((event, session) => {
    if (event === 'SIGNED_OUT' || (event === 'INITIAL_SESSION' && !session)) cb();
  });
  return () => data.subscription.unsubscribe();
}

export async function signOut(): Promise<void> {
  await sb.auth.signOut({ scope: 'local' });
}

/* =====================================================================
   ENDPOINTLAR
   ===================================================================== */

const { on, handle } = createRouter();

export async function supabaseRequest<T>(method: HttpMethod, url: string, body?: unknown): Promise<T> {
  try {
    return (await handle(method, url, body)) as T;
  } catch (e) {
    if (e instanceof ApiError) throw e;
    // fetch tarmoq xatosi: internet yoʻq yoki Supabase loyihasi toʻxtatilgan
    if (e instanceof TypeError) throw new ApiError(503, t('Server bilan aloqa yoʻq. Internetni tekshirib, qayta urinib koʻring.'));
    throw e;
  }
}

/* ----- Auth ----- */
on('POST', '/auth/login', async ({ body }) => {
  const { login, password } = body as LoginPayload;
  const l = String(login ?? '').trim();
  let email: string | null = null;
  if (l.includes('@') || l.toLowerCase() === 'admin') {
    email = must(await sb.rpc('auth_email', { p_login: l })) as string | null;
    if (!email && l.includes('@')) email = l; // Supabase da shu email bilan yaratilgan hisob
  } else if (phoneKey(l).length === 9) {
    email = authEmailForPhone(l);
  }
  if (!email || !password) fail(401, 'Login yoki parol notoʻgʻri');
  const { data, error } = await sb.auth.signInWithPassword({ email, password: String(password) });
  if (error) authError(error);
  const profileRow = must(await sb.from('profiles').select('*').eq('id', data.user.id).maybeSingle());
  if (!profileRow) {
    // Administrator ochmagan hisob: kabinet yoʻq
    await sb.auth.signOut({ scope: 'local' });
    fail(403, 'Bu hisob uchun kabinet ochilmagan. Kursga ariza qoldiring — administrator kabinet ochib, login va parol beradi.');
  }
  let user = toUser(profileRow);
  // Administrator emailni almashtirib, xatdagi havolani bosgan boʻlsa — profilga ham yoziladi
  const authEmail = data.user.email?.toLowerCase();
  if (user.role === 'admin' && authEmail && authEmail !== user.email?.toLowerCase()) {
    const synced = await sb.from('profiles').update({ email: authEmail }).eq('id', user.id).select().single();
    if (!synced.error) user = toUser(synced.data);
  }
  return { user, token: data.session.access_token } satisfies AuthSession;
});

on('PATCH', '/auth/account', async ({ body }) => {
  const p = body as AccountUpdatePayload;
  const { data: current, error: userError } = await sb.auth.getUser();
  if (userError || !current.user?.email) fail(401, 'Sessiya tugagan. Qaytadan kiring.');
  const authUser = current.user;
  const profile = await getProfile(authUser.id);
  // Oʻquvchilarning kirish emaili texnik (telefon raqamidan) — uni oʻzgartirish kirishni buzadi
  if (profile.role !== 'admin') fail(403, 'Bu amal uchun ruxsat yoʻq');

  const fullName = requireText(p.fullName, 'Ism');
  const email = ensureEmail(p.email);
  const newPassword = p.newPassword ? ensurePassword(p.newPassword) : undefined;

  // Joriy parolni tekshirish: shu parol bilan qayta kiriladi
  const reauth = await sb.auth.signInWithPassword({ email: authUser.email!, password: String(p.currentPassword ?? '') });
  if (reauth.error) {
    if (reauth.error.code === 'invalid_credentials') fail(401, 'Joriy parol notoʻgʻri');
    authError(reauth.error);
  }

  const changes: { email?: string; password?: string } = {};
  if (email !== authUser.email!.toLowerCase()) changes.email = email;
  if (newPassword) changes.password = newPassword;
  let emailPending = false;
  if (changes.email || changes.password) {
    // Parol darhol oʻzgaradi. Email esa Supabase yuborgan xatdagi havola bosilgach oʻzgaradi
    // (profildagi email keyingi kirishda yangilanadi — /auth/login ga qarang).
    const { data, error } = await sb.auth.updateUser(changes, { emailRedirectTo: window.location.origin });
    if (error) {
      if (error.code === 'email_exists') fail(409, 'Bu email boshqa hisobda ishlatilgan');
      if (error.code === 'same_password') fail(400, 'Yangi parol joriy paroldan farq qilishi kerak');
      authError(error);
    }
    emailPending = Boolean(changes.email && data.user?.email?.toLowerCase() !== email);
  }

  const row = one(
    await sb
      .from('profiles')
      .update({ full_name: fullName, ...(changes.email && !emailPending ? { email } : {}) })
      .eq('id', authUser.id)
      .select()
      .single(),
  );
  return { user: toUser(row), emailPending } satisfies AccountUpdateResult;
});

/* ----- Kurslar (matnlar koddagi lugʻat bilan tarjima qilinadi) ----- */
on('GET', '/courses', () => COURSES);
on('GET', '/courses/:id', ({ params }) => findCourse(params.id));

/* ----- Oʻquvchilar ----- */
on('GET', '/users', async ({ query }) => {
  let q = sb.from('profiles').select('*').order('created_at').order('full_name');
  const role = query.get('role');
  if (role) q = q.eq('role', role);
  return (must(await q) as Row[]).map(toUser);
});

on('POST', '/users', async ({ body }) => {
  const p = body as NewStudentPayload;
  const fullName = requireText(p.fullName, 'Ism-familiya');
  const phone = ensurePhone(p.phone);
  const password = ensurePassword(p.password?.trim());
  if (await findStudentByPhone(phone)) fail(409, PHONE_TAKEN);
  const group = p.groupId ? await getGroup(p.groupId) : null;
  const id = await createStudentAccount({ fullName, phone, email: p.email?.trim(), password });
  if (group) await addToGroup(group, id);
  return getProfile(id);
});

on('DELETE', '/users/:id', async ({ params }) => {
  must(await sb.rpc('delete_student', { p_id: params.id }));
});

on('PUT', '/users/:id/password', async ({ params, body }) => {
  const password = ensurePassword((body as { password?: string }).password?.trim());
  must(await sb.rpc('set_student_password', { p_id: params.id, p_password: password }));
});

on('GET', '/students/:id/cabinet', async ({ params }) => {
  const user = await getProfile(params.id);
  const [groups, attendance, payments, applications] = await Promise.all([
    sb.from('groups').select('*').contains('student_ids', [user.id]),
    sb.from('attendance').select('*').eq('student_id', user.id).order('date', { ascending: false }),
    sb.from('payments').select('*').eq('student_id', user.id),
    sb.from('applications').select('*').order('created_at', { ascending: false }),
  ]);
  const cabinet: StudentCabinet = {
    user,
    groups: (must(groups) as Row[]).map(toGroup).map((group) => ({
      group,
      course: COURSES.find((c) => c.id === group.courseId) ?? null,
    })),
    attendance: (must(attendance) as Row[]).map(toAttendance),
    payments: (must(payments) as Row[]).map(toPayment),
    // RLS faqat oʻzining (yoki oʻz telefonidagi) arizalarini qaytaradi
    applications: (must(applications) as Row[])
      .map(toApplication)
      .filter((a) => a.userId === user.id || phoneKey(a.phone) === phoneKey(user.phone)),
  };
  return cabinet;
});

/* ----- Guruhlar ----- */
function validateGroup(p: GroupPayload): GroupPayload {
  findCourse(p.courseId);
  return normalizeGroup(p);
}

on('GET', '/groups', async () =>
  (must(await sb.from('groups').select('*').order('created_at').order('name')) as Row[]).map(toGroup),
);

on('POST', '/groups', async ({ body }) => {
  const data = validateGroup(body as GroupPayload);
  const row = one(await sb.from('groups').insert({ ...groupRow(data), created_at: today() }).select().single());
  return toGroup(row);
});

on('PUT', '/groups/:id', async ({ params, body }) => {
  const data = validateGroup(body as GroupPayload);
  const row = must(await sb.from('groups').update(groupRow(data)).eq('id', params.id).select().maybeSingle());
  return row ? toGroup(row) : fail(404, 'Guruh topilmadi');
});

on('DELETE', '/groups/:id', async ({ params }) => {
  must(await sb.from('groups').delete().eq('id', params.id));
});

on('POST', '/groups/:id/students', async ({ params, body }) => {
  const group = await getGroup(params.id);
  const studentId = String((body as { studentId?: string }).studentId ?? '');
  if (!studentId) fail(404, 'Oʻquvchi topilmadi');
  if (group.studentIds.includes(studentId)) fail(409, 'Oʻquvchi bu guruhda allaqachon bor');
  return addToGroup(group, studentId);
});

on('DELETE', '/groups/:id/students/:studentId', async ({ params }) => {
  const group = await getGroup(params.id);
  const row = one(
    await sb
      .from('groups')
      .update({ student_ids: group.studentIds.filter((s) => s !== params.studentId) })
      .eq('id', group.id)
      .select()
      .single(),
  );
  return toGroup(row);
});

/* ----- Davomat ----- */
on('GET', '/attendance', async ({ query }) => {
  let q = sb.from('attendance').select('*');
  const groupId = query.get('groupId');
  const studentId = query.get('studentId');
  const date = query.get('date');
  if (groupId) q = q.eq('group_id', groupId);
  if (studentId) q = q.eq('student_id', studentId);
  if (date) q = q.eq('date', date);
  return (must(await q) as Row[]).map(toAttendance);
});

on('PUT', '/attendance', async ({ body }) => {
  const p = body as AttendanceSavePayload;
  await getGroup(p.groupId);
  if (!/^\d{4}-\d{2}-\d{2}$/.test(p.date ?? '')) fail(400, 'Sana notoʻgʻri');
  if (p.date > today()) fail(400, 'Kelajakdagi sana uchun davomat belgilab boʻlmaydi');
  must(await sb.from('attendance').delete().eq('group_id', p.groupId).eq('date', p.date));
  if (!p.records.length) return [];
  const rows = must(
    await sb
      .from('attendance')
      .insert(p.records.map((r) => ({ group_id: p.groupId, student_id: r.studentId, date: p.date, status: r.status })))
      .select(),
  );
  return (rows as Row[]).map(toAttendance);
});

/* ----- Toʻlovlar ----- */
function validatePayment(p: Partial<PaymentPayload>, partial: boolean): Partial<PaymentPayload> {
  if (!partial && !p.studentId) fail(404, 'Oʻquvchi topilmadi');
  if (!partial && !p.groupId) fail(404, 'Guruh topilmadi');
  return normalizePayment(p, partial);
}

on('GET', '/payments', async ({ query }) => {
  let q = sb.from('payments').select('*').order('next_payment_date');
  const studentId = query.get('studentId');
  const groupId = query.get('groupId');
  if (studentId) q = q.eq('student_id', studentId);
  if (groupId) q = q.eq('group_id', groupId);
  return (must(await q) as Row[]).map(toPayment);
});

on('POST', '/payments', async ({ body }) => {
  const data = validatePayment(body as PaymentPayload, false);
  return toPayment(one(await sb.from('payments').insert(paymentRow(data)).select().single()));
});

on('PATCH', '/payments/:id', async ({ params, body }) => {
  const data = validatePayment(body as Partial<PaymentPayload>, true);
  const row = must(await sb.from('payments').update(paymentRow(data)).eq('id', params.id).select().maybeSingle());
  return row ? toPayment(row) : fail(404, 'Toʻlov topilmadi');
});

on('POST', '/payments/:id/pay', async ({ params }) => {
  const current = must(await sb.from('payments').select('*').eq('id', params.id).maybeSingle());
  if (!current) fail(404, 'Toʻlov topilmadi');
  const payment = toPayment(current);
  const row = one(await sb.from('payments').update(paymentRow(paidNow(payment))).eq('id', payment.id).select().single());
  return toPayment(row);
});

on('DELETE', '/payments/:id', async ({ params }) => {
  must(await sb.from('payments').delete().eq('id', params.id));
});

/* ----- Arizalar ----- */
on('GET', '/applications', async () =>
  (must(await sb.from('applications').select('*').order('created_at', { ascending: false })) as Row[]).map(toApplication),
);

on('POST', '/applications', async ({ body }) => {
  const p = body as ApplicationPayload;
  findCourse(p.courseId);
  const app: Application = {
    id: crypto.randomUUID(), fullName: requireText(p.fullName, 'Ism-familiya'), phone: ensurePhone(p.phone),
    courseId: p.courseId, email: optionalEmail(p.email), comment: p.comment?.trim() || undefined, userId: p.userId,
    createdAt: today(), status: 'yangi',
  };
  // Mehmon arizalarni oʻqiy olmaydi, shuning uchun javob qaytarilmaydi (select yoʻq)
  must(
    await sb.from('applications').insert({
      id: app.id, full_name: app.fullName, phone: app.phone, course_id: app.courseId, email: app.email ?? null,
      comment: app.comment ?? null, user_id: app.userId ?? null, created_at: app.createdAt, status: app.status,
    }),
  );
  return app;
});

on('PATCH', '/applications/:id', async ({ params, body }) => {
  const status = (body as { status: ApplicationStatus }).status;
  const row = must(await sb.from('applications').update({ status }).eq('id', params.id).select().maybeSingle());
  return row ? toApplication(row) : fail(404, 'Ariza topilmadi');
});

on('POST', '/applications/:id/accept', async ({ params, body }) => {
  const appRow = must(await sb.from('applications').select('*').eq('id', params.id).maybeSingle());
  if (!appRow) fail(404, 'Ariza topilmadi');
  const app = toApplication(appRow);
  const payload = body as AcceptApplicationPayload;
  const group = await getGroup(String(payload.groupId ?? ''));

  let student: User | null = null;
  if (app.userId) {
    const row = must(await sb.from('profiles').select('*').eq('id', app.userId).maybeSingle());
    student = row ? toUser(row) : null;
  }
  student ??= await findStudentByPhone(app.phone);
  const created = !student;
  if (!student) {
    const password = ensurePassword(payload.password?.trim());
    student = await getProfile(
      await createStudentAccount({ fullName: app.fullName, phone: app.phone, email: app.email, password }),
    );
  } else if (!student.email && app.email) {
    // Toʻlov eslatmalari ham shu manzilga borishi uchun email profilga yoziladi
    student = toUser(one(await sb.from('profiles').update({ email: app.email }).eq('id', student.id).select().single()));
  }

  await addToGroup(group, student.id);
  const updated = one(
    await sb.from('applications').update({ status: 'qabul_qilindi', user_id: student.id }).eq('id', app.id).select().single(),
  );
  const emailNotice = await notifyAccepted(app.id);
  return { application: toApplication(updated), student, created, emailNotice } satisfies AcceptApplicationResult;
});

/** Serverdagi funksiyani admin sessiyasi bilan chaqirish (pochta paroli brauzerga tushmaydi). */
async function callFunction(path: string, body: unknown): Promise<Response> {
  const token = (await sb.auth.getSession()).data.session?.access_token;
  return fetch(path, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token ?? ''}` },
    body: JSON.stringify(body),
  });
}

/* ----- Xabarnomalar ----- */
on('POST', '/notifications/overdue', async () => {
  const res = await callFunction('/api/notify-overdue', {});
  const data = (await res.json().catch(() => null)) as (OverdueNotice & { error?: string }) | null;
  if (!res.ok || !data) fail(res.status || 500, data?.error ?? 'Eslatmalar yuborilmadi');
  return data;
});

/**
 * "Ariza qabul qilindi" xatini serverdagi funksiya (api/notify-accept.ts) yuboradi:
 * pochta paroli brauzerga tushmasligi kerak. Xat yuborilmasa ham qabul bekor qilinmaydi.
 */
async function notifyAccepted(applicationId: string): Promise<AcceptApplicationResult['emailNotice']> {
  try {
    const res = await callFunction('/api/notify-accept', { applicationId });
    const data = (await res.json().catch(() => null)) as { status?: string } | null;
    if (res.ok && (data?.status === 'sent' || data?.status === 'no-email')) return data.status;
    return 'failed';
  } catch {
    return 'failed';
  }
}

on('DELETE', '/applications/:id', async ({ params }) => {
  must(await sb.from('applications').delete().eq('id', params.id));
});

/* ----- Statistika ----- */
on('GET', '/stats/dashboard', async () => {
  const [users, groups, payments, applications] = await Promise.all([
    sb.from('profiles').select('role'),
    sb.from('groups').select('student_ids'),
    sb.from('payments').select('*'),
    sb.from('applications').select('status'),
  ]);
  return computeDashboard({
    users: must(users) as Row[] as Pick<User, 'role'>[],
    groups: (must(groups) as Row[]).map((g) => ({ studentIds: g.student_ids ?? [] })),
    payments: (must(payments) as Row[]).map(toPayment),
    applications: must(applications) as Row[] as Pick<Application, 'status'>[],
  });
});

on('GET', '/stats/revenue', async ({ query }) => {
  const rows = must(await sb.from('payments').select('*').eq('status', 'tolangan'));
  return computeRevenue((rows as Row[]).map(toPayment), query.get('months'));
});
