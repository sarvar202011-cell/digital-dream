# Digital Dream — oʻquv markazi sayti

React + TypeScript + Tailwind CSS v4 + Recharts (Vite).

## Ishga tushirish

```bash
npm install
npm run dev        # http://localhost:5173
npm run build      # tekshiruv (tsc) + dist/ papkaga build
```

Kalitlarsiz ilova mock rejimida ishlaydi (maʼlumotlar shu brauzerning localStorage ida): **admin / admin123**.

## Tuzilma

```
src/
  types/index.ts          # User, Course, Group, AttendanceRecord, Payment, Application …
  services/api.ts         # BARCHA soʻrovlar shu yerda (REST)
  services/logic.ts       # umumiy biznes-qoidalar (toʻlov holati, statistika, tekshiruvlar)
  services/supabaseServer.ts # Supabase (Postgres + Auth) qatlami
  services/mockServer.ts  # brauzer ichidagi "backend" (localStorage)
  data/mockData.ts        # kurslar va mock administrator
supabase/schema.sql       # jadvallar, ruxsatlar (RLS), triggerlar
  context/                # AuthContext (login/sessiya), ToastContext
  hooks/                  # useApi, useHashRoute
  components/
    ui.tsx                # Button, Modal, Badge, Field …
    layout/               # Header, Footer
    auth/AuthPage.tsx     # kirish / roʻyxatdan oʻtish
    user/                 # UserPanel, CourseCatalog, CourseDetail, EnrollForm, Cabinet
    admin/                # AdminPanel, DashboardTab, GroupsTab, StudentsTab,
                          # AttendanceTab, PaymentsTab, PaymentChart, ApplicationsTab
```

## Supabase ga ulash

1. [supabase.com](https://supabase.com) da yangi loyiha oching.
2. **Authentication → Users → Add user → Create new user**: administrator emaili va paroli,
   "Auto Confirm User" belgilangan boʻlsin.
3. **SQL Editor** da `supabase/schema.sql` ni toʻliq ishga tushiring. 2-bosqichdagi
   foydalanuvchi administrator boʻladi.
4. **Authentication → Sign In / Providers → Email**: "Confirm email" ni oʻchiring
   (oʻquvchilar telefon raqami bilan kiradi, ularga xat yuborilmaydi).
5. **Project Settings → API**: Project URL va anon (publishable) kalitni `.env` ga
   (Vercel da — Environment Variables ga) yozing:

```
VITE_SUPABASE_URL=https://xxxx.supabase.co
VITE_SUPABASE_ANON_KEY=eyJ...
```

Administrator saytga `admin` yoki oʻz emaili bilan kiradi. Oʻquvchilar telefon raqami bilan
kiradi: Supabase Auth da ularga `998XXXXXXXXX@digitaldream.uz` koʻrinishidagi texnik email
beriladi (xat yuborilmaydi). Supabase bu domenni rad etsa, `VITE_SUPABASE_AUTH_DOMAIN` bering.
Saytda roʻyxatdan oʻtish yoʻq: oʻquvchi faqat ariza qoldiradi. Kabinetni administrator ochadi —
arizani qabul qilganda yoki oʻquvchini qoʻshganda parol beradi (kamida 6 ta belgi), login — telefon
raqami. Bazada buni `student_invites` jadvali va `handle_new_user` triggeri taʼminlaydi: administrator
taklif qilmagan raqamga kabinet ochilmaydi.

## Oʻz REST backendiga ulash

`.env.example` ni `.env` ga nusxalab, `VITE_API_URL` ni yozing. Shunda mock oʻchadi va
`fetch` ishlaydi (`Authorization: Bearer <token>` bilan). Backend quyidagi endpointlarni
`src/types` dagi JSON shaklida qaytarishi kerak:

| Metod | Yoʻl | Vazifa |
|---|---|---|
| POST | `/auth/login`, `/auth/register` | `AuthSession` qaytaradi |
| GET | `/courses`, `/courses/:id` | kurslar |
| GET/POST | `/users?role=student`, `/users` | oʻquvchilar |
| DELETE | `/users/:id` | oʻquvchini oʻchirish |
| GET | `/students/:id/cabinet` | `StudentCabinet` |
| GET/POST | `/groups` | guruhlar |
| PUT/DELETE | `/groups/:id` | tahrirlash / oʻchirish |
| POST | `/groups/:id/students` | `{ studentId }` qoʻshish |
| DELETE | `/groups/:id/students/:studentId` | guruhdan chiqarish |
| GET | `/attendance?groupId=&date=&studentId=` | davomat |
| PUT | `/attendance` | `{ groupId, date, records[] }` saqlash |
| GET/POST | `/payments?studentId=&groupId=`, `/payments` | toʻlovlar |
| PATCH/DELETE | `/payments/:id` | yangilash / oʻchirish |
| POST | `/payments/:id/pay` | "toʻlandi" deb belgilash |
| GET/POST | `/applications` | arizalar |
| PATCH | `/applications/:id` | `{ status }` |
| POST | `/applications/:id/accept` | `{ groupId }` — guruhga qabul |
| GET | `/stats/dashboard`, `/stats/revenue?months=12` | statistika |

Biznes-qoidalar (`kechikkan` holatini hisoblash, validatsiya) `logic.ts` da, endpointlar namunasi `mockServer.ts` da.
Firebase kabi SDK ishlatilsa, faqat `api.ts` dagi `request` funksiyasini almashtirish kifoya.
