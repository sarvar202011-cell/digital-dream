import type { Route } from '../../hooks/useHashRoute';
import { ApplicationsTab } from './ApplicationsTab';
import { AttendanceTab } from './AttendanceTab';
import { DashboardTab } from './DashboardTab';
import { GroupsTab } from './GroupsTab';
import { PaymentsTab } from './PaymentsTab';
import { ProfileTab } from './ProfileTab';
import { StudentsTab } from './StudentsTab';

interface Props {
  route: Route;
  navigate: (r: Route) => void;
}

/**
 * ADMIN PANELI — tanlangan boʻlim mazmuni.
 * App.tsx uni React.lazy orqali yuklaydi: tashrif buyuruvchilar diagramma va jadval kodini yuklamaydi.
 */
export default function AdminPanel({ route, navigate }: Props) {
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
