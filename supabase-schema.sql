-- =============================================
-- College Teacher Rating System — Supabase SQL
-- Run this in Supabase SQL Editor
-- =============================================

-- Enable UUID extension
create extension if not exists "uuid-ossp";

-- =============================================
-- TABLES
-- =============================================

-- Users profile (extends auth.users)
create table public.profiles (
  id uuid references auth.users(id) on delete cascade primary key,
  email text not null,
  full_name text,
  avatar_url text,
  role text default 'student' check (role in ('student', 'admin')),
  created_at timestamptz default now()
);

-- Teachers
create table public.teachers (
  id uuid default uuid_generate_v4() primary key,
  full_name text not null,
  department text not null,
  subject text not null,
  bio text,
  avatar_url text,
  email text,
  avg_rating numeric(3,2) default 0,
  total_ratings int default 0,
  is_active boolean default true,
  created_at timestamptz default now(),
  updated_at timestamptz default now()
);

-- Ratings (one per user per teacher)
create table public.ratings (
  id uuid default uuid_generate_v4() primary key,
  teacher_id uuid references public.teachers(id) on delete cascade not null,
  user_id uuid references public.profiles(id) on delete cascade not null,
  teaching_quality int check (teaching_quality between 1 and 5) not null,
  availability int check (availability between 1 and 5) not null,
  knowledge int check (knowledge between 1 and 5) not null,
  fairness int check (fairness between 1 and 5) not null,
  overall numeric(3,2) generated always as (
    (teaching_quality + availability + knowledge + fairness)::numeric / 4
  ) stored,
  created_at timestamptz default now(),
  unique (teacher_id, user_id)
);

-- Comments
create table public.comments (
  id uuid default uuid_generate_v4() primary key,
  teacher_id uuid references public.teachers(id) on delete cascade not null,
  user_id uuid references public.profiles(id) on delete cascade not null,
  content text not null check (char_length(content) between 10 and 1000),
  is_anonymous boolean default false,
  is_approved boolean default true,
  created_at timestamptz default now(),
  updated_at timestamptz default now()
);

-- Favorites
create table public.favorites (
  id uuid default uuid_generate_v4() primary key,
  user_id uuid references public.profiles(id) on delete cascade not null,
  teacher_id uuid references public.teachers(id) on delete cascade not null,
  created_at timestamptz default now(),
  unique (user_id, teacher_id)
);

-- Notifications
create table public.notifications (
  id uuid default uuid_generate_v4() primary key,
  user_id uuid references public.profiles(id) on delete cascade not null,
  type text not null check (type in ('new_comment', 'rating_update', 'system')),
  title text not null,
  message text not null,
  is_read boolean default false,
  metadata jsonb,
  created_at timestamptz default now()
);

-- =============================================
-- INDEXES
-- =============================================
create index idx_teachers_department on public.teachers(department);
create index idx_teachers_avg_rating on public.teachers(avg_rating desc);
create index idx_ratings_teacher on public.ratings(teacher_id);
create index idx_comments_teacher on public.comments(teacher_id);
create index idx_favorites_user on public.favorites(user_id);
create index idx_notifications_user on public.notifications(user_id, is_read);

-- =============================================
-- ROW LEVEL SECURITY
-- =============================================
alter table public.profiles enable row level security;
alter table public.teachers enable row level security;
alter table public.ratings enable row level security;
alter table public.comments enable row level security;
alter table public.favorites enable row level security;
alter table public.notifications enable row level security;

-- Profiles: users read own, admins read all
create policy "Users can view own profile" on public.profiles
  for select using (auth.uid() = id);
create policy "Users can update own profile" on public.profiles
  for update using (auth.uid() = id);
create policy "Profiles created on signup" on public.profiles
  for insert with check (auth.uid() = id);

-- Teachers: everyone can read, only admin can write
create policy "Anyone can view active teachers" on public.teachers
  for select using (is_active = true);
create policy "Admins can manage teachers" on public.teachers
  for all using (
    exists (select 1 from public.profiles where id = auth.uid() and role = 'admin')
  );

-- Ratings: authenticated users can rate once
create policy "Anyone can view ratings" on public.ratings
  for select using (true);
create policy "Authenticated users can rate" on public.ratings
  for insert with check (auth.uid() = user_id);
create policy "Users can update own rating" on public.ratings
  for update using (auth.uid() = user_id);
create policy "Users can delete own rating" on public.ratings
  for delete using (auth.uid() = user_id);

-- Comments: all can read approved, own can CRUD
create policy "Anyone can view approved comments" on public.comments
  for select using (is_approved = true);
create policy "Authenticated users can comment" on public.comments
  for insert with check (auth.uid() = user_id);
create policy "Users can update own comment" on public.comments
  for update using (auth.uid() = user_id);
create policy "Users can delete own comment" on public.comments
  for delete using (auth.uid() = user_id);
create policy "Admins can manage comments" on public.comments
  for all using (
    exists (select 1 from public.profiles where id = auth.uid() and role = 'admin')
  );

-- Favorites
create policy "Users can manage own favorites" on public.favorites
  for all using (auth.uid() = user_id);

-- Notifications
create policy "Users can view own notifications" on public.notifications
  for select using (auth.uid() = user_id);
create policy "Users can update own notifications" on public.notifications
  for update using (auth.uid() = user_id);

-- =============================================
-- FUNCTIONS & TRIGGERS
-- =============================================

-- Auto-create profile on signup
create or replace function public.handle_new_user()
returns trigger language plpgsql security definer as $$
begin
  insert into public.profiles (id, email, full_name, avatar_url)
  values (
    new.id,
    new.email,
    coalesce(new.raw_user_meta_data->>'full_name', split_part(new.email, '@', 1)),
    new.raw_user_meta_data->>'avatar_url'
  );
  return new;
end;
$$;

create trigger on_auth_user_created
  after insert on auth.users
  for each row execute function public.handle_new_user();

-- Recalculate teacher avg_rating after rating insert/update/delete
create or replace function public.update_teacher_rating()
returns trigger language plpgsql as $$
declare
  v_teacher_id uuid;
  v_avg numeric(3,2);
  v_count int;
begin
  v_teacher_id := coalesce(new.teacher_id, old.teacher_id);
  select round(avg(overall)::numeric, 2), count(*)
    into v_avg, v_count
    from public.ratings
    where teacher_id = v_teacher_id;
  update public.teachers
    set avg_rating = coalesce(v_avg, 0),
        total_ratings = coalesce(v_count, 0),
        updated_at = now()
    where id = v_teacher_id;
  return coalesce(new, old);
end;
$$;

create trigger after_rating_change
  after insert or update or delete on public.ratings
  for each row execute function public.update_teacher_rating();

-- =============================================
-- SAMPLE DATA
-- =============================================
insert into public.teachers (full_name, department, subject, bio, avg_rating, total_ratings) values
  ('Алмас Бекович Нұрланов', 'Информатика', 'Деректер қоры', 'PhD, 15 жыл тәжірибе. Oracle сертификатталған.', 4.7, 42),
  ('Гүлнар Сейтқалиқызы', 'Математика', 'Жоғары математика', 'Математика ғылымдарының кандидаты. Талантты ұстаз.', 4.5, 38),
  ('Серік Əбдіқазымов', 'Физика', 'Жалпы физика', 'Доцент. Инновациялық оқыту əдістерін қолданады.', 4.2, 29),
  ('Айгерім Дəулетова', 'Экономика', 'Микроэкономика', 'MBA, 10 жылдық іскерлік тəжірибе.', 4.8, 55),
  ('Нурлан Қасымұлы', 'Информатика', 'Алгоритмдер', 'Google-да 3 жыл жұмыс жасаған тəжірибелі инженер.', 4.6, 61),
  ('Зарина Мақсутова', 'Тілдер', 'Ағылшын тілі', 'IELTS 8.5. Оксфорд университетінің түлегі.', 4.9, 77),
  ('Дамир Əлімбеков', 'Химия', 'Органикалық химия', 'Ғылыми зерттеулермен айналысатын доцент.', 3.9, 22),
  ('Меруерт Сұлтанова', 'История', 'Қазақстан тарихы', 'Тарих ғылымдарының докторы. 20 жыл тəжірибе.', 4.3, 34);
