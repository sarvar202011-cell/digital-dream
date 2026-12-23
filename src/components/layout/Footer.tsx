export function Footer() {
  return (
    <footer className="mt-16 bg-ink text-slate-300">
      <div className="mx-auto grid max-w-[1240px] gap-8 px-4 py-10 md:grid-cols-3 md:px-6">
        <div>
          <p className="font-display text-2xl font-bold text-white">Digital Dream</p>
          <p className="mt-2 text-sm">Dasturlash, til va abituriyent kurslari.</p>
        </div>
        <div className="text-sm">
          <p className="font-semibold text-white">Aloqa</p>
          <p className="mt-2">Telefon: +998 71 200 00 00</p>
          <p>Ish vaqti: Du–Sh, 08:00–20:00</p>
        </div>
        <div className="text-sm">
          <p className="font-semibold text-white">Eslatma</p>
          <p className="mt-2">Saytdagi kurslar, ismlar va raqamlar — namuna maʼlumotlar.</p>
        </div>
      </div>
    </footer>
  );
}
