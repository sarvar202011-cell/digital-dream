/* =====================================================================
   GET /api/cron-overdue — har kuni Vercel Cron chaqiradi (vercel.json).
   Muddati oʻtgan toʻlov boʻyicha oʻquvchiga bitta eslatma xat yuboradi.
   Bir muddat uchun xat bir marta ketadi: payments.overdue_notified_for ga
   shu muddat yoziladi. Keyingi oyning muddati oʻtsa, yana bitta xat ketadi.
   ===================================================================== */

import { env, json, mailConfigured, overdueMail, sendMail, serviceClient, tashkentToday } from './_lib/mail.js';

/** Gmail kunlik chegarasi va funksiya vaqti uchun bir ishga tushishdagi xatlar soni. */
const MAX_PER_RUN = 50;

interface Row {
  id: string;
  amount: number;
  status: string;
  next_payment_date: string;
  overdue_notified_for: string | null;
  student: { full_name: string; email: string | null } | null;
  group: { name: string; course_id: string } | null;
}

export async function GET(request: Request): Promise<Response> {
  const secret = env('CRON_SECRET');
  if (!secret || request.headers.get('authorization') !== `Bearer ${secret}`) {
    return json(401, { error: 'Ruxsat yoʻq' });
  }
  const db = serviceClient();
  if (!db) return json(503, { error: 'SUPABASE_SECRET_KEY sozlanmagan' });
  if (!mailConfigured()) return json(503, { error: 'Pochta sozlanmagan (SMTP_USER, SMTP_PASS)' });

  const today = tashkentToday();
  const [payments, courses] = await Promise.all([
    db
      .from('payments')
      .select('id, amount, status, next_payment_date, overdue_notified_for, student:profiles(full_name, email), group:groups(name, course_id)')
      .neq('status', 'tolangan')
      .order('next_payment_date'),
    db.from('courses').select('id, title'),
  ]);
  if (payments.error) {
    console.error('cron-overdue:', payments.error);
    return json(500, { error: payments.error.message });
  }
  const courseTitle = new Map((courses.data ?? []).map((c) => [c.id as string, c.title as string]));

  // Sayt bilan bir xil qoida: muddati oʻtgan "kutilmoqda" yoki qoʻlda "kechikkan" deb belgilangan
  const due = (payments.data as unknown as Row[]).filter(
    (p) => (p.status === 'kechikkan' || p.next_payment_date < today) && p.overdue_notified_for !== p.next_payment_date,
  );
  const result = { overdue: due.length, sent: 0, noEmail: 0, failed: 0, postponed: 0 };

  for (const p of due) {
    const to = p.student?.email?.trim();
    if (!to) {
      result.noEmail++;
      continue;
    }
    if (result.sent + result.failed >= MAX_PER_RUN) {
      result.postponed++;
      continue;
    }
    try {
      await sendMail(
        to,
        overdueMail({
          fullName: p.student!.full_name,
          amount: p.amount,
          dueDate: p.next_payment_date,
          course: p.group ? courseTitle.get(p.group.course_id) : undefined,
          group: p.group?.name,
        }),
      );
      await db.from('payments').update({ overdue_notified_for: p.next_payment_date }).eq('id', p.id);
      result.sent++;
    } catch (e) {
      console.error(`cron-overdue: ${p.id} uchun xat yuborilmadi`, e);
      result.failed++;
    }
  }

  console.log('cron-overdue', today, result);
  return json(200, result);
}
