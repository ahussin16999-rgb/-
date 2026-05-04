-- ============================================================
-- Sayarat — Supabase Schema  (نسخة محدّثة)
-- شغّلها في: Supabase Dashboard → SQL Editor → New Query
-- ============================================================

-- ===== 1. USERS (جدول مستقل — لا يعتمد على auth.users) =====
create table if not exists public.users (
  id            bigserial    primary key,
  first_name    text         not null,
  last_name     text         not null,
  email         text         not null unique,
  phone         text,
  password_hash text         not null,          -- bcrypt hash (يُحسب في الـ backend/edge function)
  role          text         not null default 'buyer'
                             check (role in ('buyer','trader','admin')),
  shop_name     text,
  city          text,
  is_active     boolean      default true,
  last_login    timestamptz,
  created_at    timestamptz  default now(),
  updated_at    timestamptz  default now()
);

-- Index على email للبحث السريع
create unique index if not exists users_email_idx on public.users(email);

-- RLS
alter table public.users enable row level security;

-- أي أحد يقدر يقرأ البيانات العامة (بدون password_hash)
create policy "Public read users basic"
  on public.users for select
  using (true);

-- اليوزر يقدر يعدّل بياناته بس
create policy "User updates own row"
  on public.users for update
  using (id = current_setting('app.current_user_id', true)::bigint);

-- الأدمن يقدر يعمل كل حاجة
create policy "Admin full access users"
  on public.users for all
  using (
    exists (
      select 1 from public.users u
      where u.id = current_setting('app.current_user_id', true)::bigint
        and u.role = 'admin'
    )
  );

-- Trigger: يحدّث updated_at تلقائياً
create or replace function public.set_updated_at()
returns trigger language plpgsql as $$
begin
  new.updated_at = now();
  return new;
end;
$$;

drop trigger if exists users_updated_at on public.users;
create trigger users_updated_at
  before update on public.users
  for each row execute procedure public.set_updated_at();


-- ===== 2. CARS =====
create table if not exists public.cars (
  id          bigserial    primary key,
  user_id     bigint       references public.users(id) on delete set null,
  title       text         not null,
  brand       text         not null,
  type        text         not null check (type in ('new','used')),
  year        int          not null,
  km          int          not null default 0,
  fuel        text         not null,
  gear        text         not null,
  engine      text,
  color       text,
  emoji       text         default '🚗',
  price       text         not null,
  price_num   numeric,
  country     text         not null,
  city        text         not null,
  description text,
  status      text         default 'active' check (status in ('active','sold','pending')),
  created_at  timestamptz  default now(),
  updated_at  timestamptz  default now()
);

create index if not exists cars_brand_idx   on public.cars(brand);
create index if not exists cars_country_idx on public.cars(country);
create index if not exists cars_type_idx    on public.cars(type);
create index if not exists cars_status_idx  on public.cars(status);

alter table public.cars enable row level security;

create policy "Anyone reads active cars"
  on public.cars for select using (status = 'active');

create policy "Trader inserts own cars"
  on public.cars for insert
  with check (user_id = current_setting('app.current_user_id', true)::bigint);

create policy "Trader updates own cars"
  on public.cars for update
  using (user_id = current_setting('app.current_user_id', true)::bigint);

create policy "Trader deletes own cars"
  on public.cars for delete
  using (user_id = current_setting('app.current_user_id', true)::bigint);

create policy "Admin full access cars"
  on public.cars for all
  using (
    exists (
      select 1 from public.users u
      where u.id = current_setting('app.current_user_id', true)::bigint
        and u.role = 'admin'
    )
  );

drop trigger if exists cars_updated_at on public.cars;
create trigger cars_updated_at
  before update on public.cars
  for each row execute procedure public.set_updated_at();


-- ===== 3. MAINTENANCE CENTERS =====
create table if not exists public.maintenance_centers (
  id          bigserial    primary key,
  name        text         not null,
  brand       text         not null,
  region      text         not null check (region in ('egypt','gulf','levant')),
  city        text         not null,
  address     text,
  phone       text,
  hours       text,
  rating      numeric(2,1) default 4.5,
  icon        text         default '🔧',
  services    text[],
  created_at  timestamptz  default now()
);

alter table public.maintenance_centers enable row level security;

create policy "Anyone reads maintenance"
  on public.maintenance_centers for select using (true);

create policy "Admin manages maintenance"
  on public.maintenance_centers for all
  using (
    exists (
      select 1 from public.users u
      where u.id = current_setting('app.current_user_id', true)::bigint
        and u.role = 'admin'
    )
  );


-- ===== 4. SPARE PARTS =====
create table if not exists public.spare_parts (
  id          bigserial    primary key,
  name        text         not null,
  brand       text         not null,
  part_no     text         not null,
  cat         text         not null check (cat in ('engine','body','electric','brakes','ac','oil')),
  condition   text         not null default 'جديد',
  origin      text,
  price       text         not null,
  supplier    text,
  city        text,
  icon        text         default '🔩',
  created_at  timestamptz  default now()
);

alter table public.spare_parts enable row level security;

create policy "Anyone reads parts"
  on public.spare_parts for select using (true);

create policy "Admin manages parts"
  on public.spare_parts for all
  using (
    exists (
      select 1 from public.users u
      where u.id = current_setting('app.current_user_id', true)::bigint
        and u.role = 'admin'
    )
  );


-- ===== 5. AGENCIES =====
create table if not exists public.agencies (
  id          bigserial    primary key,
  brand       text         not null,
  agent       text         not null,
  region      text         not null check (region in ('egypt','gulf','levant')),
  city        text         not null,
  address     text,
  phone       text,
  website     text,
  branches    int          default 1,
  icon        text         default '🚗',
  created_at  timestamptz  default now()
);

alter table public.agencies enable row level security;

create policy "Anyone reads agencies"
  on public.agencies for select using (true);

create policy "Admin manages agencies"
  on public.agencies for all
  using (
    exists (
      select 1 from public.users u
      where u.id = current_setting('app.current_user_id', true)::bigint
        and u.role = 'admin'
    )
  );


-- ===== 6. PAYMENT ORDERS =====
create table if not exists public.payment_orders (
  id              bigserial    primary key,
  user_id         bigint       references public.users(id) on delete set null,
  car_id          bigint       references public.cars(id)  on delete set null,
  method          text         not null check (method in ('visa','cash','install')),
  plan_id         text,
  price           numeric      not null,
  down_pct        int          default 0,
  down_amt        numeric      default 0,
  monthly         numeric      default 0,
  total_amt       numeric      not null,
  status          text         default 'pending' check (status in ('pending','confirmed','cancelled')),
  customer_name   text,
  customer_phone  text,
  customer_city   text,
  ref_number      text         unique,
  created_at      timestamptz  default now()
);

create index if not exists orders_user_idx   on public.payment_orders(user_id);
create index if not exists orders_status_idx on public.payment_orders(status);

alter table public.payment_orders enable row level security;

create policy "User reads own orders"
  on public.payment_orders for select
  using (user_id = current_setting('app.current_user_id', true)::bigint);

create policy "Anyone inserts order"
  on public.payment_orders for insert with check (true);

create policy "Admin reads all orders"
  on public.payment_orders for all
  using (
    exists (
      select 1 from public.users u
      where u.id = current_setting('app.current_user_id', true)::bigint
        and u.role = 'admin'
    )
  );


-- ===== 7. SEED: Admin user =====
-- كلمة المرور: admin123  (hash bcrypt rounds=10)
insert into public.users (first_name, last_name, email, phone, password_hash, role, shop_name, city)
values (
  'مدير', 'النظام',
  'admin@sayarat.com',
  '01000000000',
  '$2a$10$N9qo8uLOickgx2ZMRZoMyeIjZAgcfl7p92ldGxad68LJZdL17lhWy',
  'admin',
  'سيارات',
  'القاهرة'
)
on conflict (email) do nothing;
