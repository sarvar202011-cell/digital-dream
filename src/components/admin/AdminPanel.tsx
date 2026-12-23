import { useEffect } from 'react';
import { useToast } from '../../context/ToastContext';
import type { Route } from '../../hooks/useHashRoute';
import { ApiError, api } from '../../services/api';
import { today } from '../../utils/date';
import { t } from '@/i18n';
import { ApplicationsTab } from './ApplicationsTab';
import { AttendanceTab } from './AttendanceTab';
import { DashboardTab } from './DashboardTab';
import { GroupsTab } from './GroupsTab';
import { PaymentsTab } from './PaymentsTab';
import { ProfileTab } from './ProfileTab';
import { StudentsTab } from './StudentsTab';

const OVERDUE_CHECK_KEY = 'kursxona.overdueCheck';

/**
 * Admin panel ochilganda (kuniga bir marta) muddati oʻtgan toʻlovlar boʻyicha
 * oʻquvchilarga eslatma xatlari yuboriladi. Har bir muddat uchun xat bir marta ketadi.
 */
function useOverdueReminders() {
  const notify = useToast();
  useEffect(() => {
    const day = today();
    if (localStorage.getItem(OVERDUE_CHECK_KEY) === day) return;
    localStorage.setItem(OVERDUE_CHECK_KEY, day);
    api.notifications
      .sendOverdue()
      .then((r) => {
        if (r.sent) notify(t('Toʻlov muddati oʻtgan oʻquvchilarga eslatma yuborildi: {n}', { n: r.sent }));
      })
      .catch((e) => {
        // Pochta hali ulanmagan boʻlsa (503) — ertaga qayta urinadi; boshqa xatoda keyingi ochilishda
        if (!(e instanceof ApiError && e.status === 503)) localStorage.removeItem(OVERDUE_CHECK_KEY);
      });
  }, [notify]);
}

interface Props {
  route: Route;
  navigate: (r: Route) => void;
}

/**
 * ADMIN PANELI — tanlangan boʻlim mazmuni.
 * App.tsx uni React.lazy orqali yuklaydi: tashrif buyuruvchilar diagramma va jadval kodini yuklamaydi.
 */
export default function AdminPanel({ route, navigate }: Props) {
  useOverdueReminders();
  return (
    <>
      {route === 'admin' && <DashboardTab navigate={navigate} />}
      {route === 'admin-guruhlar' && <GroupsTab />}
      {route === 'admin-oquvchilar' && <StudentsTab />}
      {route === 'admin-davomat' && <AttendanceTab />}
      {route === 'admin-tolovlar' && <PaymentsTab />}
      {route === 'admin-arizalar' && <ApplicationsTab />}
      {route === 'admin-profil' && <ProfileTab />}
    </>
  );
}
