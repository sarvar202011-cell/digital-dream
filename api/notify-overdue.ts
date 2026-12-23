/* =====================================================================
   POST /api/notify-overdue — admin panel ochilganda (kuniga bir marta)
   chaqiriladi va muddati oʻtgan toʻlovlar boʻyicha eslatma xatlarini yuboradi.
   Faqat administrator: toʻlovlar uning sessiyasi (RLS) bilan oʻqiladi va
   belgilanadi, shuning uchun Supabase maxfiy kaliti kerak emas.
   ===================================================================== */

import { adminClient, json, mailConfigured } from './_lib/mail.js';
import { sendOverdueReminders } from './_lib/overdue.js';

export async function POST(request: Request): Promise<Response> {
  const db = await adminClient(request);
  if (db instanceof Response) return db;
  if (!mailConfigured()) return json(503, { error: 'Pochta sozlanmagan' });
  try {
    return json(200, await sendOverdueReminders(db));
  } catch (e) {
    console.error('notify-overdue:', e);
    return json(500, { error: e instanceof Error ? e.message : String(e) });
  }
}
