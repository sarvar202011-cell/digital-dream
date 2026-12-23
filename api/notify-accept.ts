/* =====================================================================
   POST /api/notify-accept  { applicationId }
   Administrator arizani qabul qilgach, oʻquvchiga "ariza qabul qilindi" xati.
   Faqat administrator chaqira oladi: maʼlumotlar uning sessiyasi (RLS) bilan
   oʻqiladi, xat esa faqat ariza yoki oʻquvchi profilidagi emailga ketadi.
   Javob: { status: 'sent' | 'no-email' } yoki { error }.
   ===================================================================== */

import { acceptedMail, json, mailConfigured, sendMail, userClient } from './_lib/mail.js';

export async function POST(request: Request): Promise<Response> {
  const token = request.headers.get('authorization')?.replace(/^Bearer\s+/i, '').trim();
  if (!token) return json(401, { error: 'Kirish talab qilinadi' });
  const db = userClient(token);
  if (!db) return json(503, { error: 'Supabase sozlanmagan' });

  const { data: auth } = await db.auth.getUser(token);
  if (!auth.user) return json(401, { error: 'Sessiya tugagan' });
  const { data: me } = await db.from('profiles').select('role').eq('id', auth.user.id).maybeSingle();
  if (me?.role !== 'admin') return json(403, { error: 'Faqat administrator uchun' });

  const body = (await request.json().catch(() => null)) as { applicationId?: unknown } | null;
  const id = typeof body?.applicationId === 'string' ? body.applicationId : '';
  const { data: app, error } = await db
    .from('applications')
    .select('full_name, phone, email, course_id, user_id, status')
    .eq('id', id)
    .maybeSingle();
  if (error || !app) return json(404, { error: 'Ariza topilmadi' });
  if (app.status !== 'qabul_qilindi') return json(409, { error: 'Ariza hali qabul qilinmagan' });

  const [student, course, groups] = await Promise.all([
    app.user_id ? db.from('profiles').select('full_name, phone, email').eq('id', app.user_id).maybeSingle() : null,
    db.from('courses').select('title').eq('id', app.course_id).maybeSingle(),
    app.user_id
      ? db.from('groups').select('name, course_id, teacher, days, time, created_at').contains('student_ids', [app.user_id])
      : null,
  ]);

  const to = (app.email || student?.data?.email || '').trim();
  if (!to) return json(200, { status: 'no-email' });
  if (!mailConfigured()) return json(503, { error: 'Pochta sozlanmagan (SMTP_USER, SMTP_PASS)' });

  // Qabulda tanlangan guruh: shu kursdagi eng yangi guruh (oʻquvchi bir nechta guruhda boʻlishi mumkin)
  const group = (groups?.data ?? [])
    .filter((g) => g.course_id === app.course_id)
    .sort((a, b) => String(b.created_at).localeCompare(String(a.created_at)))[0];

  try {
    await sendMail(
      to,
      acceptedMail({
        fullName: student?.data?.full_name || app.full_name,
        phone: student?.data?.phone || app.phone,
        course: course.data?.title ?? app.course_id,
        group: group && { name: group.name, teacher: group.teacher, days: group.days ?? [], time: group.time },
      }),
    );
  } catch (e) {
    console.error('notify-accept: xat yuborilmadi', e);
    return json(502, { error: 'Xat yuborilmadi' });
  }
  return json(200, { status: 'sent' });
}
