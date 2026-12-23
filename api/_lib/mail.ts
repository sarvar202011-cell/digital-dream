/* =====================================================================
   Serverdagi pochta yordamchilari (Vercel Functions).
   Brauzerga tushmaydigan sozlamalar — Vercel → Settings → Environment Variables.
   Xat yuborishning ikki yoʻli (bittasi yetarli):
     1) Google Apps Script (mail-script/Code.gs) — markaz Gmail hisobida ishlaydi:
        MAIL_WEBHOOK_URL    skriptning "Web app" manzili (…/exec)
        MAIL_WEBHOOK_TOKEN  skriptdagi TOKEN bilan bir xil
     2) Gmail SMTP:
        SMTP_USER           markaz Gmail manzili
        SMTP_PASS           Google "App password" (16 ta belgi)
   Ixtiyoriy — kunlik avtomatik tekshiruv (admin kirmasa ham):
     SUPABASE_SECRET_KEY    Supabase → Project Settings → API Keys → Secret key
     CRON_SECRET            kunlik tekshiruvni faqat Vercel chaqira olishi uchun
   Fayl nomi "_" bilan boshlangani uchun bu fayl alohida endpoint boʻlmaydi.
   ===================================================================== */

import { createClient, type SupabaseClient } from '@supabase/supabase-js';
import nodemailer, { type Transporter } from 'nodemailer';

export const env = (name: string): string => process.env[name]?.trim() ?? '';

/** Markaz maʼlumotlari (src/config/site.ts bilan bir xil). */
const CENTER = {
  name: 'Digital Dream',
  phone: '+998 94 245 72 62',
  address: { uz: 'Buxoro viloyati, Kogon shahri', ru: 'Бухарская область, г. Каган' },
};

const SITE_URL = (env('SITE_URL') || 'https://digital-dream-one.vercel.app').replace(/\/+$/, '');

/* ---------- Javoblar ---------- */

export const json = (status: number, body: unknown): Response =>
  new Response(JSON.stringify(body), { status, headers: { 'Content-Type': 'application/json; charset=utf-8' } });

/* ---------- Supabase ---------- */

const SUPABASE_URL = env('VITE_SUPABASE_URL') || env('SUPABASE_URL');
const SUPABASE_KEY = env('VITE_SUPABASE_PUBLISHABLE_KEY') || env('VITE_SUPABASE_ANON_KEY') || env('SUPABASE_ANON_KEY');
const NO_SESSION = { persistSession: false, autoRefreshToken: false, detectSessionInUrl: false };

/** Soʻrov yuborgan foydalanuvchi nomidan ishlaydigan mijoz (RLS amal qiladi). */
export function userClient(token: string): SupabaseClient | null {
  if (!SUPABASE_URL || !SUPABASE_KEY) return null;
  return createClient(SUPABASE_URL, SUPABASE_KEY, {
    auth: NO_SESSION,
    global: { headers: { Authorization: `Bearer ${token}` } },
  });
}

/**
 * Soʻrov administratordan kelganini tekshiradi (Authorization: Bearer <sessiya tokeni>).
 * Muvaffaqiyatda shu admin nomidan ishlaydigan mijoz, aks holda tayyor xato javobi qaytadi.
 */
export async function adminClient(request: Request): Promise<SupabaseClient | Response> {
  const token = request.headers.get('authorization')?.replace(/^Bearer\s+/i, '').trim();
  if (!token) return json(401, { error: 'Kirish talab qilinadi' });
  const db = userClient(token);
  if (!db) return json(503, { error: 'Supabase sozlanmagan' });
  const { data: auth } = await db.auth.getUser(token);
  if (!auth.user) return json(401, { error: 'Sessiya tugagan' });
  const { data: me } = await db.from('profiles').select('role').eq('id', auth.user.id).maybeSingle();
  if (me?.role !== 'admin') return json(403, { error: 'Faqat administrator uchun' });
  return db;
}

/** Maxfiy kalit bilan ishlaydigan mijoz (RLS chetlab oʻtiladi) — faqat serverda. */
export function serviceClient(): SupabaseClient | null {
  const key = env('SUPABASE_SECRET_KEY') || env('SUPABASE_SERVICE_ROLE_KEY');
  if (!SUPABASE_URL || !key) return null;
  return createClient(SUPABASE_URL, key, { auth: NO_SESSION });
}

/* ---------- Pochta ---------- */

const webhookConfigured = () => !!(env('MAIL_WEBHOOK_URL') && env('MAIL_WEBHOOK_TOKEN'));

export const mailConfigured = (): boolean => webhookConfigured() || !!(env('SMTP_USER') && env('SMTP_PASS'));

let transport: Transporter | null = null;

type Mail = { subject: string; html: string; text: string };

/** Google Apps Script orqali: xat markaz Gmail hisobidan ketadi. */
async function sendViaWebhook(to: string, mail: Mail): Promise<void> {
  // Apps Script POST ga 302 bilan javob beradi; fetch natijani GET bilan oladi
  const res = await fetch(env('MAIL_WEBHOOK_URL'), {
    method: 'POST',
    headers: { 'Content-Type': 'text/plain;charset=utf-8' },
    body: JSON.stringify({ token: env('MAIL_WEBHOOK_TOKEN'), to, name: CENTER.name, ...mail }),
    redirect: 'follow',
    signal: AbortSignal.timeout(20_000),
  });
  const data = (await res.json().catch(() => null)) as { ok?: boolean; error?: string } | null;
  if (!res.ok || !data?.ok) throw new Error(`Apps Script: ${res.status} ${data?.error ?? 'javob notoʻgʻri'}`);
}

export async function sendMail(to: string, mail: Mail): Promise<void> {
  if (webhookConfigured()) return sendViaWebhook(to, mail);
  const user = env('SMTP_USER');
  transport ??= nodemailer.createTransport({
    host: env('SMTP_HOST') || 'smtp.gmail.com',
    port: Number(env('SMTP_PORT') || 465),
    secure: (env('SMTP_PORT') || '465') === '465',
    auth: { user, pass: env('SMTP_PASS').replace(/\s+/g, '') },
  });
  await transport.sendMail({ from: { name: CENTER.name, address: user }, to, ...mail });
}

/* ---------- Formatlash ---------- */

/** Toshkent vaqti boʻyicha bugungi sana, "YYYY-MM-DD". */
export const tashkentToday = (): string => new Date().toLocaleDateString('en-CA', { timeZone: 'Asia/Tashkent' });

const esc = (s: unknown): string =>
  String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]!);

const money = (n: number) => String(Math.round(n)).replace(/\B(?=(\d{3})+(?!\d))/g, ' ');
const date = (iso: string) => iso.split('-').reverse().join('.');

const DAYS = {
  uz: ['Yakshanba', 'Dushanba', 'Seshanba', 'Chorshanba', 'Payshanba', 'Juma', 'Shanba'],
  ru: ['воскресенье', 'понедельник', 'вторник', 'среда', 'четверг', 'пятница', 'суббота'],
};
const MON_FIRST = (d: number) => (d + 6) % 7;

function scheduleText(lang: 'uz' | 'ru', days: number[], time: string): string {
  const list = [...days].sort((a, b) => MON_FIRST(a) - MON_FIRST(b)).map((d) => DAYS[lang][d]);
  return `${list.join(', ')}, ${time}`;
}

/** Ikki tilli xat: avval oʻzbekcha, chiziqdan keyin ruscha. */
function layout(uz: { title: string; rows: string[] }, ru: { title: string; rows: string[] }): { html: string; text: string } {
  const block = (b: { title: string; rows: string[] }) =>
    `<h2 style="margin:0 0 12px;font-size:18px">${b.title}</h2>` +
    b.rows.map((r) => `<p style="margin:0 0 10px;line-height:1.5">${r}</p>`).join('');
  const footer = (lang: 'uz' | 'ru') =>
    `${CENTER.name}, ${CENTER.address[lang]}. ${lang === 'uz' ? 'Telefon' : 'Телефон'}: ${CENTER.phone}`;
  const html = `<!doctype html><html><body style="margin:0;background:#f5f5f5">
<div style="max-width:560px;margin:0 auto;padding:24px 16px;font-family:Arial,Helvetica,sans-serif;font-size:15px;color:#171717">
<div style="background:#fff;border:1px solid #e5e5e5;border-radius:12px;padding:24px">
${block(uz)}
<hr style="border:0;border-top:1px solid #e5e5e5;margin:20px 0">
${block(ru)}
</div>
<p style="margin:16px 4px 0;font-size:13px;color:#737373;line-height:1.5">${esc(footer('uz'))}<br>${esc(footer('ru'))}<br>
<a href="${SITE_URL}" style="color:#737373">${SITE_URL.replace(/^https?:\/\//, '')}</a></p>
</div></body></html>`;
  const strip = (s: string) => s.replace(/<br>/g, '\n').replace(/<[^>]+>/g, '').replace(/&amp;/g, '&').replace(/&lt;/g, '<')
    .replace(/&gt;/g, '>').replace(/&quot;/g, '"').replace(/&#39;/g, "'");
  const text = [uz.title, ...uz.rows, '', '———', '', ru.title, ...ru.rows, '', footer('uz'), footer('ru'), SITE_URL]
    .map(strip)
    .join('\n');
  return { html, text };
}

const link = (href: string, label: string) => `<a href="${href}" style="color:#2563eb">${esc(label)}</a>`;

/* ---------- Xat shablonlari ---------- */

export interface AcceptedMail {
  fullName: string;
  phone: string;
  course: string;
  group?: { name: string; teacher: string; days: number[]; time: string };
}

export function acceptedMail(m: AcceptedMail) {
  const cabinet = `${SITE_URL}/#kirish`;
  const g = m.group;
  const body = layout(
    {
      title: `Assalomu alaykum, ${esc(m.fullName)}!`,
      rows: [
        `<b>${esc(m.course)}</b> kursiga arizangiz qabul qilindi.`,
        ...(g
          ? [`Guruh: <b>${esc(g.name)}</b>. Darslar: ${esc(scheduleText('uz', g.days, g.time))}. Ustoz: ${esc(g.teacher)}.`]
          : []),
        `Shaxsiy kabinetga kirish uchun login — telefon raqamingiz: <b style="white-space:nowrap">${esc(m.phone)}</b>. Parolni administrator beradi.`,
        `Kabinet: ${link(cabinet, cabinet.replace(/^https?:\/\//, ''))}`,
      ],
    },
    {
      title: `Здравствуйте, ${esc(m.fullName)}!`,
      rows: [
        `Ваша заявка на курс <b>${esc(m.course)}</b> принята.`,
        ...(g
          ? [`Группа: <b>${esc(g.name)}</b>. Занятия: ${esc(scheduleText('ru', g.days, g.time))}. Преподаватель: ${esc(g.teacher)}.`]
          : []),
        `Логин для входа в личный кабинет — ваш номер телефона: <b style="white-space:nowrap">${esc(m.phone)}</b>. Пароль выдаст администратор.`,
        `Кабинет: ${link(cabinet, cabinet.replace(/^https?:\/\//, ''))}`,
      ],
    },
  );
  return { subject: `Arizangiz qabul qilindi / Заявка принята: ${m.course}`, ...body };
}

export interface OverdueMail {
  fullName: string;
  amount: number;
  dueDate: string;
  course?: string;
  group?: string;
}

export function overdueMail(m: OverdueMail) {
  const what = [m.course, m.group].filter(Boolean).map(esc).join(', ');
  const body = layout(
    {
      title: `Assalomu alaykum, ${esc(m.fullName)}!`,
      rows: [
        `${what ? `${what} boʻyicha t` : 'T'}oʻlov muddati <b>${date(m.dueDate)}</b> kuni tugagan.`,
        `Summa: <b>${money(m.amount)} soʻm</b>.`,
        `Iltimos, toʻlovni markazda amalga oshiring. Agar toʻlagan boʻlsangiz, bu xatga eʼtibor bermang. Savollar boʻlsa, qoʻngʻiroq qiling: ${esc(CENTER.phone)}.`,
      ],
    },
    {
      title: `Здравствуйте, ${esc(m.fullName)}!`,
      rows: [
        `Срок оплаты${what ? ` (${what})` : ''} истёк <b>${date(m.dueDate)}</b>.`,
        `Сумма: <b>${money(m.amount)} сум</b>.`,
        `Пожалуйста, внесите оплату в центре. Если вы уже оплатили, не обращайте внимания на это письмо. Вопросы — по телефону ${esc(CENTER.phone)}.`,
      ],
    },
  );
  return { subject: `Toʻlov muddati oʻtdi / Срок оплаты истёк: ${date(m.dueDate)}`, ...body };
}
