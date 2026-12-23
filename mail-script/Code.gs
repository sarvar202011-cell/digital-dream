/**
 * Digital Dream — xat yuboruvchi Google Apps Script.
 * Markaz Gmail hisobida ishlaydi: sayt serveri (api/_lib/mail.ts) shu skriptga
 * xat matnini yuboradi, skript esa uni markaz Gmail manzilidan joʻnatadi.
 *
 * Oʻrnatish:
 *   1) Markaz Gmail hisobi bilan script.google.com → "New project".
 *   2) Shu kodni qoʻying, TOKEN ga Vercel dagi MAIL_WEBHOOK_TOKEN qiymatini yozing.
 *   3) Deploy → New deployment → turi "Web app":
 *        Execute as: Me;  Who has access: Anyone.
 *      Ruxsat soʻralganda: Advanced → Go to … (unsafe) → Allow.
 *   4) Chiqqan "Web app URL" (…/exec) ni Vercel dagi MAIL_WEBHOOK_URL ga yozing.
 * Cheklov: oddiy Gmail hisobi kuniga ~100 ta xat yuboradi.
 */
const TOKEN = 'BU_YERGA_MAIL_WEBHOOK_TOKEN';

function doPost(e) {
  try {
    const data = JSON.parse(e.postData.contents);
    if (!TOKEN || data.token !== TOKEN) return reply({ ok: false, error: 'token' });
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(String(data.to || ''))) return reply({ ok: false, error: 'to' });
    MailApp.sendEmail({
      to: data.to,
      subject: String(data.subject || '').slice(0, 250),
      body: String(data.text || ''),
      htmlBody: String(data.html || ''),
      name: String(data.name || 'Digital Dream'),
    });
    return reply({ ok: true, quota: MailApp.getRemainingDailyQuota() });
  } catch (err) {
    return reply({ ok: false, error: String(err) });
  }
}

/** Brauzerda ochib tekshirish uchun: skript ishlayotganini va qolgan kunlik limitni koʻrsatadi. */
function doGet() {
  return reply({ ok: true, quota: MailApp.getRemainingDailyQuota() });
}

function reply(obj) {
  return ContentService.createTextOutput(JSON.stringify(obj)).setMimeType(ContentService.MimeType.JSON);
}
