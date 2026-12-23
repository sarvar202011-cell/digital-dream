import { SITE } from '../../config/site';
import { Logo } from '../Logo';

export function Footer() {
  return (
    <footer className="mt-16 bg-night text-[#c8cde4]">
      <div className="mx-auto grid max-w-[1240px] gap-8 px-4 py-12 sm:grid-cols-2 md:grid-cols-4 md:px-6">
        <div className="sm:col-span-2">
          <Logo light />
          <p className="mt-4 max-w-sm text-sm">{SITE.description}</p>
        </div>
        <div className="text-sm">
          <p className="font-semibold text-white">Aloqa</p>
          <p className="mt-3">{SITE.phone}</p>
          <p className="mt-1">{SITE.address}</p>
          <p className="mt-1">{SITE.hours}</p>
        </div>
        <div className="text-sm">
          <p className="font-semibold text-white">Boʻlimlar</p>
          <ul className="mt-3 space-y-1">
            <li><a className="hover:text-white" href="#kurslar">Kurslar</a></li>
            <li><a className="hover:text-white" href="#ariza">Kursga yozilish</a></li>
            <li><a className="hover:text-white" href="#kabinet">Shaxsiy kabinet</a></li>
          </ul>
        </div>
      </div>
      <p className="border-t border-white/10 px-4 py-4 text-center text-[13px] text-[#959dc0]">
        Saytdagi kurslar, ismlar va raqamlar — namuna maʼlumotlar.
      </p>
    </footer>
  );
}
