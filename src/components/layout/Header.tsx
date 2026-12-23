import { Button } from '@astryxdesign/core/Button';
import { HStack } from '@astryxdesign/core/HStack';
import { Icon } from '@astryxdesign/core/Icon';
import { IconButton } from '@astryxdesign/core/IconButton';
import { NavIcon } from '@astryxdesign/core/NavIcon';
import { TopNav, TopNavHeading, TopNavItem } from '@astryxdesign/core/TopNav';
import { GraduationCap, Moon, Sun } from 'lucide-react';
import { SITE } from '../../config/site';
import { useAuth } from '../../context/AuthContext';
import { useTheme } from '../../context/ThemeContext';
import { isAdminRoute, type Route } from '../../hooks/useHashRoute';

interface Props {
  route: Route;
  navigate: (r: Route) => void;
}

/** Bosh sahifadagi boʻlimlar (sahifa ichida aylantiriladi). */
const SECTIONS: Array<{ id: string; label: string }> = [
  { id: 'katalog', label: 'Kurslar' },
  { id: 'jadval', label: 'Dars jadvali' },
  { id: 'ustozlar', label: 'Ustoz' },
];

function ThemeToggle() {
  const { resolved, setMode } = useTheme();
  const dark = resolved === 'dark';
  return (
    <IconButton
      variant="ghost"
      label={dark ? 'Kunduzgi rejimga oʻtish' : 'Tungi rejimga oʻtish'}
      tooltip={dark ? 'Kunduzgi rejim' : 'Tungi rejim'}
      icon={<Icon icon={dark ? Sun : Moon} />}
      onClick={() => setMode(dark ? 'light' : 'dark')}
    />
  );
}

/**
 * Yuqori menyu (Astryx TopNav). Telefonda AppShell uni oʻzi yigʻma menyuga aylantiradi.
 * • Tashrif buyuruvchi: boʻlimlar, "Kursga yozilish", kirish.
 * • Oʻquvchi: + "Kabinet".
 * • Administrator: "Sayt / Admin panel" (boshqalarga koʻrinmaydi).
 */
export function SiteTopNav({ route, navigate }: Props) {
  const { session, logout } = useAuth();
  const admin = isAdminRoute(route);
  const isAdmin = session?.user.role === 'admin';
  const isStudent = session?.user.role === 'student';

  const goSection = (id: string) => {
    const scroll = () => document.getElementById(id)?.scrollIntoView({ behavior: 'smooth', block: 'start' });
    if (route !== 'kurslar') {
      navigate('kurslar');
      window.setTimeout(scroll, 80);
    } else scroll();
  };

  return (
    <TopNav
      label="Asosiy menyu"
      heading={
        <TopNavHeading
          heading={SITE.name}
          subheading={SITE.tagline}
          headingHref="#kurslar"
          logo={<NavIcon icon={<Icon icon={GraduationCap} size="sm" />} />}
        />
      }
      startContent={
        <>
          {!admin &&
            SECTIONS.map((s) => (
              <TopNavItem
                key={s.id}
                label={s.label}
                href="#kurslar"
                onClick={(e) => {
                  e.preventDefault();
                  goSection(s.id);
                }}
              />
            ))}
          {isStudent && <TopNavItem label="Kabinet" href="#kabinet" isSelected={route === 'kabinet'} />}
          {isAdmin && (
            <>
              <TopNavItem label="Sayt" href="#kurslar" isSelected={!admin} />
              <TopNavItem label="Admin panel" href="#admin" isSelected={admin} />
            </>
          )}
        </>
      }
      endContent={
        <HStack gap={2} vAlign="center">
          <ThemeToggle />
          {!admin && (
            // Telefonda bu tugma bosh sahifadagi asosiy tugma bilan takrorlanadi, shuning uchun yashiriladi.
            <span className="hidden sm:inline-flex">
              <Button label="Kursga yozilish" variant="primary" onClick={() => navigate('ariza')} />
            </span>
          )}
          {session ? (
            <Button
              label="Chiqish"
              variant="secondary"
              onClick={() => {
                logout();
                navigate('kurslar');
              }}
            />
          ) : (
            <Button label="Kirish" variant="secondary" onClick={() => navigate('kirish')} />
          )}
        </HStack>
      }
    />
  );
}
