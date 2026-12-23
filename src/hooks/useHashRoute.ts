import { useCallback, useEffect, useState } from 'react';

/** Sahifalar (URL dagi #nom). Har biri xatcho‘p qilinadigan alohida koʻrinish. */
export type Route =
  | 'kurslar'
  | 'ariza'
  | 'kabinet'
  | 'kirish'
  | 'admin'
  | 'admin-guruhlar'
  | 'admin-oquvchilar'
  | 'admin-davomat'
  | 'admin-tolovlar'
  | 'admin-arizalar'
  | 'admin-profil';

const ROUTES: Route[] = [
  'kurslar', 'ariza', 'kabinet', 'kirish',
  'admin', 'admin-guruhlar', 'admin-oquvchilar', 'admin-davomat', 'admin-tolovlar', 'admin-arizalar', 'admin-profil',
];

const read = (): Route => {
  const h = window.location.hash.slice(1) as Route;
  return ROUTES.includes(h) ? h : 'kurslar';
};

/** Oddiy hash-router: kutubxonasiz, istalgan hostingda ishlaydi. */
export function useHashRoute(): [Route, (r: Route) => void] {
  const [route, setRoute] = useState<Route>(read);

  useEffect(() => {
    const onChange = () => {
      setRoute(read());
      window.scrollTo({ top: 0 });
    };
    window.addEventListener('hashchange', onChange);
    return () => window.removeEventListener('hashchange', onChange);
  }, []);

  const navigate = useCallback((r: Route) => {
    if (window.location.hash.slice(1) === r) setRoute(r);
    else window.location.hash = r;
  }, []);

  return [route, navigate];
}

export const isAdminRoute = (r: Route): boolean => r.startsWith('admin');

/** Brauzer yorligʻidagi sarlavha — har bir sahifa uchun alohida (WCAG 2.4.2). */
export const ROUTE_TITLE: Record<Route, string> = {
  kurslar: 'Kurslar',
  ariza: 'Kursga yozilish',
  kabinet: 'Shaxsiy kabinet',
  kirish: 'Kirish',
  admin: 'Boshqaruv paneli',
  'admin-guruhlar': 'Guruhlar',
  'admin-oquvchilar': 'Oʻquvchilar',
  'admin-davomat': 'Davomat',
  'admin-tolovlar': 'Toʻlovlar',
  'admin-arizalar': 'Arizalar',
  'admin-profil': 'Profil',
};
