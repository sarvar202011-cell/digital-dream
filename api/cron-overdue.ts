/* =====================================================================
   GET /api/cron-overdue — har kuni Vercel Cron chaqiradi (vercel.json).
   Ixtiyoriy: SUPABASE_SECRET_KEY berilgan boʻlsa, admin kirmagan kunlari ham
   eslatmalar ketadi. Kalit boʻlmasa, eslatmalarni admin panel yuboradi
   (api/notify-overdue.ts), bu yer esa hech narsa qilmaydi.
   ===================================================================== */

import { env, json, mailConfigured, serviceClient } from './_lib/mail.js';
import { sendOverdueReminders } from './_lib/overdue.js';

export async function GET(request: Request): Promise<Response> {
  const secret = env('CRON_SECRET');
  if (!secret || request.headers.get('authorization') !== `Bearer ${secret}`) {
    return json(401, { error: 'Ruxsat yoʻq' });
  }
  const db = serviceClient();
  if (!db || !mailConfigured()) return json(200, { skipped: !db ? 'SUPABASE_SECRET_KEY yoʻq' : 'pochta sozlanmagan' });
  try {
    return json(200, await sendOverdueReminders(db));
  } catch (e) {
    console.error('cron-overdue:', e);
    return json(500, { error: e instanceof Error ? e.message : String(e) });
  }
}
