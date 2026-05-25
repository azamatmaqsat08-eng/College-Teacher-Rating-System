# 🎓 RateMyTeacher KZ

> Студенттер оқытушыларға баға беретін және пікір қалдыратын платформа

[![Deploy](https://img.shields.io/badge/deploy-vercel-black)](https://vercel.com)
[![Supabase](https://img.shields.io/badge/database-supabase-green)](https://supabase.com)
[![React](https://img.shields.io/badge/react-18-blue)](https://react.dev)
[![TypeScript](https://img.shields.io/badge/typescript-5-blue)](https://typescriptlang.org)

## 🔗 Сілтемелер

- **Demo:** [https://rate-my-teacher-kz.vercel.app](https://rate-my-teacher-kz.vercel.app)
- **GitHub:** [https://github.com/yourusername/college-teacher-rating](https://github.com/yourusername/college-teacher-rating)

## ✨ Функциялар

| Функция | Статус |
|---------|--------|
| 🔐 Тіркелу / Кіру (Email + Google OAuth) | ✅ |
| 📋 Оқытушылар тізімі | ✅ |
| ⭐ 4 критерий бойынша рейтинг жүйесі | ✅ |
| 💬 Пікірлер CRUD (жасау/оқу/өзгерту/жою) | ✅ |
| 🔍 Іздеу және фильтрлеу | ✅ |
| ❤️ Таңдаулы оқытушылар | ✅ |
| 🛡️ Админ панель | ✅ |
| ⚡ Realtime пікірлер | ✅ |
| 📊 Аналитика және графиктер | ✅ |
| 🔔 Хабарлама жүйесі | ✅ |

## 🛠️ Технологиялар

- **Frontend:** React 18, TypeScript, Vite
- **Styling:** Tailwind CSS
- **State:** Zustand
- **Database:** Supabase (PostgreSQL)
- **Auth:** Supabase Auth (Email + Google OAuth)
- **Realtime:** Supabase Realtime
- **Charts:** Recharts
- **Router:** React Router v6
- **Deploy:** Vercel

## 🚀 Жергілікті орнату

### 1. Репозиторийді клондаңыз

```bash
git clone https://github.com/yourusername/college-teacher-rating.git
cd college-teacher-rating
npm install
```

### 2. Supabase жобасын жасаңыз

1. [supabase.com](https://supabase.com) сайтына кіріп, жаңа жоба жасаңыз
2. **SQL Editor** → `supabase-schema.sql` файлының мазмұнын іске қосыңыз
3. **Settings → API** бөлімінен `URL` мен `anon key` мәндерін алыңыз

### 3. Environment variables

```bash
cp .env.example .env
```

`.env` файлын толтырыңыз:

```env
VITE_SUPABASE_URL=https://your-project.supabase.co
VITE_SUPABASE_ANON_KEY=your-anon-key
```

### 4. Google OAuth қосу (міндетті емес)

Supabase Dashboard → **Authentication → Providers → Google** бөлімінде Google OAuth баптаңыз.

### 5. Іске қосу

```bash
npm run dev
```

Браузерде `http://localhost:5173` ашыңыз.

## 📊 Деректер қоры схемасы

```
profiles        — пайдаланушы профильдері
teachers        — оқытушылар
ratings         — бағалар (4 критерий)
comments        — пікірлер
favorites       — таңдаулылар
notifications   — хабарламалар
```

### Row Level Security

Барлық кестелерде RLS қосылған:
- Студенттер тек өз деректерін өзгерте алады
- Adminдер барлық деректерді басқара алады
- Бекітілмеген пікірлер тек adminге көрінеді

## 🌐 Vercel Deploy

```bash
npm run build
```

Vercel Dashboard → **New Project → Import GitHub repo** → Environment variables қосыңыз.

## 👤 Admin рөлін беру

Supabase SQL Editor-да:

```sql
UPDATE profiles SET role = 'admin' WHERE email = 'your@email.com';
```

## 📁 Жоба құрылымы

```
src/
├── components/
│   └── layout/
│       └── Layout.tsx       # Navbar + notifications
├── lib/
│   └── supabase.ts          # Supabase client + types
├── pages/
│   ├── HomePage.tsx         # Іздеу + тізім
│   ├── TeacherPage.tsx      # Оқытушы + рейтинг + пікірлер
│   ├── LoginPage.tsx
│   ├── RegisterPage.tsx
│   ├── FavoritesPage.tsx
│   ├── AnalyticsPage.tsx    # Recharts графиктер
│   ├── AdminPage.tsx        # Басқару панелі
│   └── ProfilePage.tsx
├── store/
│   └── authStore.ts         # Zustand auth state
├── App.tsx                  # Routing
└── main.tsx
```

## 🔒 Қауіпсіздік

- Supabase RLS (Row Level Security) барлық кестелерде
- JWT токендері Supabase арқылы басқарылады
- SQL injection мүмкін емес (Supabase клиент)
- XSS қорғауы React арқылы

## 🤝 Үлес қосу

1. Fork жасаңыз
2. Feature branch жасаңыз (`git checkout -b feature/amazing-feature`)
3. Commit жасаңыз (`git commit -m 'Add amazing feature'`)
4. Push жасаңыз (`git push origin feature/amazing-feature`)
5. Pull Request ашыңыз

## 📄 Лицензия

MIT License — толық мəліметтер [LICENSE](LICENSE) файлында.
