import { Menu } from 'lucide-react';
import { useState } from 'react';
import { Button } from '@/components/ui/button';
import { Sheet, SheetContent, SheetDescription, SheetHeader, SheetTitle, SheetTrigger } from '@/components/ui/sheet';
import { useAuth } from '../../context/AuthContext';
import type { Route } from '../../hooks/useHashRoute';
import { cn } from '../../utils/format';
import { Brand } from './Brand';
import { LanguageSwitch } from './LanguageSwitch';
import { ThemeToggle } from './ThemeToggle';
import { t } from '@/i18n';

interface Props {
  route: Route;
  navigate: (r: Route) => void;
}

/** Bosh sahifadagi boʻlimlar (sahifa ichida aylantiriladi). */
const SECTIONS: Array<{ id: string; label: string }> = [
  { id: 'katalog', label: 'Kurslar' },
  { id: 'jadval', label: 'Dars jadvali' },
];

/**
 * Sayt yuqori menyusi (tashrif buyuruvchi va oʻquvchi uchun).
 * Telefonda havolalar oʻng tomondan chiqadigan panelga (shadcn Sheet) joylanadi.
 * Administrator uchun "Admin panel" havolasi qoʻshiladi (boshqalarga koʻrinmaydi).
 */
export function SiteHeader({ route, navigate }: Props) {
  const { session, logout } = useAuth();
  const [menuOpen, setMenuOpen] = useState(false);
  const isAdmin = session?.user.role === 'admin';
  const isStudent = session?.user.role === 'student';

  const goSection = (id: string) => {
    setMenuOpen(false);
    const scroll = () => document.getElementById(id)?.scrollIntoView({ behavior: 'smooth', block: 'start' });
    if (route !== 'kurslar') {
      navigate('kurslar');
      window.setTimeout(scroll, 80);
    } else scroll();
  };

  const go = (r: Route) => {
    setMenuOpen(false);
    navigate(r);
  };

  const links = (mobile: boolean) => {
    const cls = mobile ? 'w-full justify-start text-base' : 'text-muted-foreground hover:text-foreground';
    return (
      <>
        {SECTIONS.map((s) => (
          <Button key={s.id} variant="ghost" className={cls} asChild>
            <a
              href="#kurslar"
              onClick={(e) => {
                e.preventDefault();
                goSection(s.id);
              }}
            >
              {t(s.label)}
            </a>
          </Button>
        ))}
        {isStudent && (
          <Button variant="ghost" className={cn(cls, route === 'kabinet' && 'text-foreground')} asChild>
            <a href="#kabinet" aria-current={route === 'kabinet' ? 'page' : undefined} onClick={() => setMenuOpen(false)}>
              {t('Kabinet')}
            </a>
          </Button>
        )}
        {isAdmin && (
          <Button variant="ghost" className={cls} asChild>
            <a href="#admin" onClick={() => setMenuOpen(false)}>{t('Admin panel')}</a>
          </Button>
        )}
      </>
    );
  };

  const authButton = session ? (
    <Button
      variant="outline"
      onClick={() => {
        setMenuOpen(false);
        logout();
        navigate('kurslar');
      }}
    >
      {t('Chiqish')}
    </Button>
  ) : (
    <Button variant="outline" onClick={() => go('kirish')}>{t('Kirish')}</Button>
  );

  return (
    <header className="sticky top-0 z-40 border-b bg-background/90 backdrop-blur supports-[backdrop-filter]:bg-background/75">
      <div className="mx-auto flex h-16 max-w-6xl items-center gap-2 px-4 md:px-6">
        <Brand />
        <nav aria-label={t('Asosiy menyu')} className="ml-6 hidden items-center gap-1 md:flex">
          {links(false)}
        </nav>
        <div className="ml-auto flex items-center gap-2">
          <LanguageSwitch className="hidden sm:flex" />
          <ThemeToggle />
          {/* Telefonda bu tugma bosh sahifadagi asosiy tugma bilan takrorlanadi, shuning uchun yashiriladi */}
          <Button className="hidden sm:inline-flex" onClick={() => go('ariza')}>{t('Kursga yozilish')}</Button>
          {authButton}
          <Sheet open={menuOpen} onOpenChange={setMenuOpen}>
            <SheetTrigger asChild>
              <Button variant="ghost" size="icon" className="md:hidden" aria-label={t('Menyuni ochish')}>
                <Menu />
              </Button>
            </SheetTrigger>
            <SheetContent side="right" className="w-72">
              <SheetHeader>
                <SheetTitle>{t('Menyu')}</SheetTitle>
                <SheetDescription className="sr-only">{t('Sayt boʻlimlari')}</SheetDescription>
              </SheetHeader>
              <nav aria-label={t('Asosiy menyu')} className="flex flex-col gap-1 px-4">
                {links(true)}
              </nav>
              <div className="mt-auto flex flex-col gap-4 p-4">
                <div className="flex items-center justify-between gap-3">
                  <span className="text-sm text-muted-foreground">{t('Sayt tili')}</span>
                  <LanguageSwitch />
                </div>
                <Button className="w-full" size="lg" onClick={() => go('ariza')}>{t('Kursga yozilish')}</Button>
              </div>
            </SheetContent>
          </Sheet>
        </div>
      </div>
    </header>
  );
}
