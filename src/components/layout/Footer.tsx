import { SITE } from '../../config/site';
import { Logo } from '../Logo';

export function Footer() {
  return (
    <footer className="mt-20 bg-night text-[#c8cde4]">
      <div className="mx-auto grid max-w-[1240px] gap-10 px-4 py-14 sm:grid-cols-2 md:grid-cols-[1.6fr_1fr_1fr] md:px-6">
        <div>
          <Logo light />
          <p className="mt-4 max-w-sm text-[15px]">{SITE.description}</p>
        </div>
        <div className="text-[15px]">
          <h2 className="font-semibold text-white">Aloqa</h2>
          <ul className="mt-3 space-y-1.5">
            <li>{SITE.phone}</li>
            <li>{SITE.address}</li>
            <li>{SITE.hours}</li>
          </ul>
        </div>
        <div className="text-[15px]">
          <h2 className="font-semibold text-white">Sahifalar</h2>
          <ul className="mt-3 space-y-1.5">
            <li><a className="hover:text-white" href="#ariza">Kursga yozilish</a></li>
            <li><a className="hover:text-white" href="#kabinet">Shaxsiy kabinet</a></li>
            <li><a className="hover:text-white" href="#admin">Xodimlar uchun kirish</a></li>
          </ul>
        </div>
      </div>
      <p className="border-t border-white/10 px-4 py-5 text-center text-[13px] text-[#a4abc4]">
        Saytdagi kurslar, ismlar va raqamlar namuna sifatida berilgan.
      </p>
    </footer>
  );
}
