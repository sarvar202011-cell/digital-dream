# Digital Dream — oʻquv markazi sayti

React + TypeScript + Tailwind CSS v4 + Recharts (Vite).

## Ishga tushirish

```bash
npm install
npm run dev        # http://localhost:5173
npm run build      # tekshiruv (tsc) + dist/ papkaga build
```

Sinov uchun hisoblar: **admin / admin123**, **+998 90 123 45 67 / 1234** (oʻquvchi).

## Tuzilma

```
src/
  types/index.ts          # User, Course, Group, AttendanceRecord, Payment, Application …
  services/api.ts         # BARCHA soʻrovlar shu yerda (REST)
  services/mockServer.ts  # brauzer ichidagi "backend" (localStorage)
  data/mockData.ts        # namuna maʼlumotlar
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

## Haqiqiy backendga ulash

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

Biznes-qoidalar namunasi (`kechikkan` holatini hisoblash, validatsiya) `mockServer.ts` da.
Firebase kabi SDK ishlatilsa, faqat `api.ts` dagi `request` funksiyasini almashtirish kifoya.
