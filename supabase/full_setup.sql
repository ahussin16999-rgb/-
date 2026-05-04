-- ============================================================
-- SAYARAT — Full Supabase Setup
-- Supabase Dashboard → SQL Editor → New Query → Paste → Run
-- ============================================================


-- ================================================================
-- PART 1: SCHEMA
-- ================================================================

-- ===== PROFILES (extends auth.users) =====
create table if not exists public.profiles (
  id          uuid primary key references auth.users(id) on delete cascade,
  first_name  text not null,
  last_name   text not null,
  phone       text,
  role        text not null default 'buyer' check (role in ('buyer','trader','admin')),
  shop_name   text,
  city        text,
  created_at  timestamptz default now()
);
alter table public.profiles enable row level security;

create policy "Public read profiles"
  on public.profiles for select using (true);

create policy "Own profile insert"
  on public.profiles for insert with check (auth.uid() = id);

create policy "Own profile update"
  on public.profiles for update using (auth.uid() = id);


-- ===== CARS =====
create table if not exists public.cars (
  id          bigserial primary key,
  user_id     uuid references public.profiles(id) on delete set null,
  title       text not null,
  brand       text not null,
  type        text not null check (type in ('new','used')),
  year        int  not null,
  km          int  not null default 0,
  fuel        text not null,
  gear        text not null,
  engine      text,
  color       text,
  emoji       text default '🚗',
  price       text not null,
  price_num   numeric,
  country     text not null,
  city        text not null,
  description text,
  status      text default 'active' check (status in ('active','sold','pending')),
  created_at  timestamptz default now()
);
alter table public.cars enable row level security;

create policy "Anyone reads active cars"
  on public.cars for select using (status = 'active');

create policy "Trader inserts own cars"
  on public.cars for insert with check (auth.uid() = user_id);

create policy "Trader updates own cars"
  on public.cars for update using (auth.uid() = user_id);

create policy "Trader deletes own cars"
  on public.cars for delete using (auth.uid() = user_id);

-- Admin full access to cars
create policy "Admin full cars"
  on public.cars for all using (
    exists (select 1 from public.profiles where id = auth.uid() and role = 'admin')
  );


-- ===== MAINTENANCE CENTERS =====
create table if not exists public.maintenance_centers (
  id          bigserial primary key,
  name        text not null,
  brand       text not null,
  region      text not null check (region in ('egypt','gulf','levant')),
  city        text not null,
  address     text,
  phone       text,
  hours       text,
  rating      numeric(2,1) default 4.5,
  icon        text default '🔧',
  services    text[],
  created_at  timestamptz default now()
);
alter table public.maintenance_centers enable row level security;

create policy "Anyone reads maintenance"
  on public.maintenance_centers for select using (true);

create policy "Admin manages maintenance"
  on public.maintenance_centers for all using (
    exists (select 1 from public.profiles where id = auth.uid() and role = 'admin')
  );


-- ===== SPARE PARTS =====
create table if not exists public.spare_parts (
  id          bigserial primary key,
  name        text not null,
  brand       text not null,
  part_no     text not null,
  cat         text not null check (cat in ('engine','body','electric','brakes','ac','oil')),
  condition   text not null default 'جديد',
  origin      text,
  price       text not null,
  supplier    text,
  city        text,
  icon        text default '🔩',
  created_at  timestamptz default now()
);
alter table public.spare_parts enable row level security;

create policy "Anyone reads parts"
  on public.spare_parts for select using (true);

create policy "Admin manages parts"
  on public.spare_parts for all using (
    exists (select 1 from public.profiles where id = auth.uid() and role = 'admin')
  );


-- ===== AGENCIES =====
create table if not exists public.agencies (
  id          bigserial primary key,
  brand       text not null,
  agent       text not null,
  region      text not null check (region in ('egypt','gulf','levant')),
  city        text not null,
  address     text,
  phone       text,
  website     text,
  branches    int default 1,
  icon        text default '🚗',
  created_at  timestamptz default now()
);
alter table public.agencies enable row level security;

create policy "Anyone reads agencies"
  on public.agencies for select using (true);

create policy "Admin manages agencies"
  on public.agencies for all using (
    exists (select 1 from public.profiles where id = auth.uid() and role = 'admin')
  );


-- ===== PAYMENT ORDERS =====
create table if not exists public.payment_orders (
  id              bigserial primary key,
  user_id         uuid references public.profiles(id) on delete set null,
  car_id          bigint references public.cars(id) on delete set null,
  method          text not null check (method in ('visa','cash','install')),
  plan_id         text,
  price           numeric not null,
  down_pct        int default 0,
  down_amt        numeric default 0,
  monthly         numeric default 0,
  total_amt       numeric not null,
  status          text default 'pending' check (status in ('pending','confirmed','cancelled')),
  customer_name   text,
  customer_phone  text,
  customer_city   text,
  ref_number      text unique,
  created_at      timestamptz default now()
);
alter table public.payment_orders enable row level security;

create policy "Own orders read"
  on public.payment_orders for select using (auth.uid() = user_id);

create policy "Anyone inserts order"
  on public.payment_orders for insert with check (true);

create policy "Admin reads all orders"
  on public.payment_orders for select using (
    exists (select 1 from public.profiles where id = auth.uid() and role = 'admin')
  );

create policy "Admin updates orders"
  on public.payment_orders for update using (
    exists (select 1 from public.profiles where id = auth.uid() and role = 'admin')
  );


-- ================================================================
-- PART 2: TRIGGER — auto-create profile on signup
-- ================================================================

create or replace function public.handle_new_user()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  insert into public.profiles (id, first_name, last_name, phone, role, shop_name, city)
  values (
    new.id,
    coalesce(new.raw_user_meta_data->>'first_name', 'مستخدم'),
    coalesce(new.raw_user_meta_data->>'last_name',  'جديد'),
    coalesce(new.raw_user_meta_data->>'phone',      ''),
    coalesce(new.raw_user_meta_data->>'role',       'buyer'),
    coalesce(new.raw_user_meta_data->>'shop_name',  ''),
    coalesce(new.raw_user_meta_data->>'city',       '')
  );
  return new;
end;
$$;

drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created
  after insert on auth.users
  for each row execute procedure public.handle_new_user();


-- ================================================================
-- PART 3: SEED DATA
-- ================================================================

-- ===== CARS =====
insert into public.cars
  (title, brand, type, year, km, fuel, gear, engine, color, emoji, price, price_num, country, city, description, status)
values
  ('تويوتا كامري 2024',     'تويوتا',   'new',  2024, 0,     'بنزين', 'أوتوماتيك', '2.5L', 'أبيض',  '🚗',  '850,000 ج.م',    850000,  'مصر',      'القاهرة',      'تويوتا كامري 2024 جديدة بالكامل، فل أوبشن، ضمان الوكيل 3 سنوات.',  'active'),
  ('هيونداي توسان 2023',    'هيونداي',  'used', 2023, 25000, 'بنزين', 'أوتوماتيك', '1.6T', 'رمادي', '🚙',  '620,000 ج.م',    620000,  'مصر',      'الإسكندرية',   'هيونداي توسان 2023 بحالة ممتازة، صيانة دورية منتظمة.',              'active'),
  ('BMW X5 2022',           'BMW',      'used', 2022, 40000, 'بنزين', 'أوتوماتيك', '3.0L', 'أسود',  '🏎️', '3,200,000 ج.م', 3200000, 'مصر',      'القاهرة',      'BMW X5 2022 بحالة ممتازة، فل أوبشن، بانوراما، كاميرا 360.',         'active'),
  ('كيا سبورتاج 2024',      'كيا',      'new',  2024, 0,     'بنزين', 'أوتوماتيك', '1.6T', 'أزرق',  '🚗',  '720,000 ج.م',    720000,  'السعودية', 'الرياض',       'كيا سبورتاج 2024 جديدة، ضمان 5 سنوات، فل أوبشن.',                   'active'),
  ('مرسيدس C200 2023',      'مرسيدس',   'used', 2023, 15000, 'بنزين', 'أوتوماتيك', '2.0L', 'فضي',   '🏎️', '2,100,000 ج.م', 2100000, 'الإمارات', 'دبي',          'مرسيدس C200 2023 بحالة ممتازة، وارد الإمارات، فل أوبشن.',           'active'),
  ('نيسان صني 2024',        'نيسان',    'new',  2024, 0,     'بنزين', 'أوتوماتيك', '1.5L', 'أحمر',  '🚗',  '380,000 ج.م',    380000,  'مصر',      'الجيزة',       'نيسان صني 2024 جديدة من الوكيل، اقتصادية في الوقود.',               'active'),
  ('هوندا سيفيك 2023',      'هوندا',    'used', 2023, 30000, 'بنزين', 'أوتوماتيك', '1.5T', 'أبيض',  '🚙',  '550,000 ج.م',    550000,  'الكويت',   'الكويت',       'هوندا سيفيك 2023 بحالة ممتازة، صيانة وكيل، بدون حوادث.',            'active'),
  ('شيفروليه كابتيفا 2024', 'شيفروليه', 'new',  2024, 0,     'بنزين', 'أوتوماتيك', '1.5T', 'أسود',  '🚗',  '680,000 ج.م',    680000,  'مصر',      'المنصورة',     'شيفروليه كابتيفا 2024 جديدة، 7 مقاعد، فل أوبشن.',                   'active');


-- ===== MAINTENANCE CENTERS =====
insert into public.maintenance_centers
  (name, brand, region, city, address, phone, hours, rating, icon, services)
values
  ('مركز صيانة تويوتا مصر',          'تويوتا',  'egypt',  'الجيزة',        'طريق مصر الإسكندرية الصحراوي', '19900',           '8ص - 8م',  4.8, '🔧', array['صيانة دورية','كهرباء','تكييف','إطارات']),
  ('مركز هيونداي الرسمي - القاهرة',  'هيونداي', 'egypt',  'القاهرة',       'مدينة نصر، القاهرة',           '19888',           '8ص - 9م',  4.6, '🔩', array['صيانة دورية','كمبيوتر','هيكل','كهرباء']),
  ('مركز BMW مصر - المعادي',         'BMW',     'egypt',  'القاهرة',       'طريق المعادي الجديدة',          '19700',           '9ص - 7م',  4.9, '⚙️', array['صيانة تخصصية','برمجة','هيكل','محرك']),
  ('مركز كيا الإسكندرية',            'كيا',     'egypt',  'الإسكندرية',    'طريق الكورنيش',                 '03-5551234',      '8ص - 8م',  4.5, '🔧', array['صيانة دورية','كهرباء','تكييف']),
  ('مركز نيسان مصر - المنصورة',      'نيسان',   'egypt',  'المنصورة',      'شارع الجيش',                    '050-2345678',     '8ص - 6م',  4.4, '🔩', array['صيانة دورية','ناقل حركة','فرامل']),
  ('مركز تويوتا الرياض',             'تويوتا',  'gulf',   'الرياض',        'طريق الملك فهد',                '+966-11-4567890', '8ص - 10م', 4.9, '🔧', array['صيانة شاملة','كمبيوتر','هيكل','محرك']),
  ('مركز مرسيدس دبي',                'مرسيدس',  'gulf',   'دبي',           'شيخ زايد رود',                  '+971-4-3456789',  '8ص - 9م',  5.0, '⚙️', array['صيانة فاخرة','برمجة','هيكل','محرك']),
  ('مركز BMW الكويت',                'BMW',     'gulf',   'الكويت',        'شارع الخليج',                   '+965-22345678',   '9ص - 8م',  4.8, '⚙️', array['صيانة تخصصية','كهرباء','محرك']),
  ('مركز هوندا عمّان',               'هوندا',   'levant', 'عمّان',         'شارع الملكة رانيا',             '+962-6-5678901',  '8ص - 7م',  4.6, '🔩', array['صيانة دورية','كهرباء','تكييف']),
  ('مركز كيا المغرب',                'كيا',     'levant', 'الدار البيضاء', 'بوليفار محمد الخامس',           '+212-5-22345678', '9ص - 7م',  4.5, '🔧', array['صيانة دورية','هيكل','فرامل']);


-- ===== SPARE PARTS =====
insert into public.spare_parts
  (name, brand, part_no, cat, condition, origin, price, supplier, city, icon)
values
  ('فلتر زيت تويوتا أصلي',           'تويوتا',  '90915-YZZD4',   'oil',     'جديد',                'اليابان', '85 ج.م',    'مستودع النيل للقطع',    'القاهرة',     '🔩'),
  ('حزام توقيت هيونداي',             'هيونداي', '24312-2G000',   'engine',  'جديد',                'كوريا',   '320 ج.م',   'الشركة العربية للقطع',  'الجيزة',      '⚙️'),
  ('تيل فرامل أمامي BMW',            'BMW',     '34116794300',   'brakes',  'جديد',                'ألمانيا', '1,200 ج.م', 'مستودع أوروبا للقطع',  'القاهرة',     '🛞'),
  ('بطارية 70 أمبير Varta',          'عام',     'VA-570412063',  'electric','جديد',                'ألمانيا', '2,800 ج.م', 'مستودع الكهرباء',       'الإسكندرية',  '🔋'),
  ('كمبروسر تكييف نيسان صني',        'نيسان',   '92600-1HA0A',   'ac',      'جديد',                'اليابان', '3,500 ج.م', 'مستودع التبريد',        'القاهرة',     '❄️'),
  ('زيت موتور موبيل 1 - 5W30',       'موبيل',   'MOB-5W30-4L',   'oil',     'جديد',                'أمريكا',  '650 ج.م',   'مستودع الزيوت',         'الجيزة',      '🛢️'),
  ('بمبر أمامي كيا سبورتاج 2022',    'كيا',     '86511-D9000',   'body',    'جديد',                'كوريا',   '4,200 ج.م', 'مستودع الهيكل',         'القاهرة',     '🚗'),
  ('أقراص فرامل خلفية مرسيدس C200',  'مرسيدس',  '0004230912',    'brakes',  'جديد',                'ألمانيا', '2,100 ج.م', 'مستودع أوروبا للقطع',  'القاهرة',     '🛞'),
  ('دينامو شارج هوندا سيفيك',        'هوندا',   '31100-RNA-A01', 'electric','مستعمل بحالة ممتازة', 'اليابان', '1,800 ج.م', 'سوق قطع الغيار',        'الإسكندرية',  '⚡'),
  ('فلتر هواء تويوتا كامري',         'تويوتا',  '17801-0H020',   'oil',     'جديد',                'اليابان', '120 ج.م',   'مستودع النيل للقطع',    'القاهرة',     '🌬️'),
  ('بوجيهات NGK لكيا',               'NGK',     'NGK-BKR6E-11',  'engine',  'جديد',                'اليابان', '280 ج.م',   'الشركة العربية للقطع',  'الجيزة',      '⚡'),
  ('زجاج أمامي هيونداي توسان',       'هيونداي', '86110-D3000',   'body',    'جديد',                'كوريا',   '3,800 ج.م', 'مستودع الزجاج',         'القاهرة',     '🪟');


-- ===== AGENCIES =====
insert into public.agencies
  (brand, agent, region, city, address, phone, website, branches, icon)
values
  ('تويوتا',   'شركة عبد اللطيف جميل مصر',        'egypt',  'القاهرة',       'طريق مصر الإسكندرية الصحراوي', '19900',           'toyota.com.eg',        12, '🚗'),
  ('هيونداي',  'شركة GB Auto',                    'egypt',  'القاهرة',       'مدينة نصر، القاهرة',           '19888',           'gbauto.com',           18, '🚙'),
  ('كيا',      'شركة GB Auto',                    'egypt',  'القاهرة',       'مدينة نصر، القاهرة',           '19888',           'gbauto.com',           15, '🚗'),
  ('BMW',      'شركة BAVARIAN AUTO',              'egypt',  'القاهرة',       'طريق المعادي',                  '19700',           'bmw.com.eg',            5, '🏎️'),
  ('مرسيدس',   'شركة مرسيدس بنز مصر',             'egypt',  'القاهرة',       'مدينة نصر',                     '19600',           'mercedes-benz.com.eg',  7, '🏎️'),
  ('نيسان',    'شركة عربية للسيارات',              'egypt',  'الجيزة',        'شارع الهرم',                    '19500',           'nissan.com.eg',        10, '🚗'),
  ('هوندا',    'شركة هوندا مصر',                  'egypt',  'القاهرة',       'المعادي',                       '19400',           'honda.com.eg',          8, '🚙'),
  ('شيفروليه', 'شركة GM مصر',                     'egypt',  'الجيزة',        '6 أكتوبر',                      '19300',           'chevrolet.com.eg',      9, '🚗'),
  ('تويوتا',   'شركة عبد اللطيف جميل - السعودية', 'gulf',   'الرياض',        'طريق الملك فهد',                '+966-11-4000000',  'alj.com',             45, '🚗'),
  ('مرسيدس',   'مرسيدس بنز الإمارات',             'gulf',   'دبي',           'شيخ زايد رود',                  '+971-4-2000000',   'mercedes-benz.ae',    12, '🏎️'),
  ('BMW',      'شركة الغانم للسيارات - الكويت',   'gulf',   'الكويت',        'شارع الخليج',                   '+965-22000000',    'bmw-kuwait.com',        6, '🏎️'),
  ('هيونداي',  'شركة الجفالي - السعودية',         'gulf',   'جدة',           'جدة، المملكة العربية السعودية', '+966-12-6000000',  'hyundai.com.sa',       30, '🚙'),
  ('كيا',      'شركة الزايد للسيارات - قطر',      'gulf',   'الدوحة',        'الدوحة، قطر',                   '+974-44000000',    'kia.com.qa',            8, '🚗'),
  ('تويوتا',   'شركة الخضراء - الأردن',           'levant', 'عمّان',         'شارع الملكة رانيا',             '+962-6-5000000',   'toyota.jo',            10, '🚗'),
  ('هيونداي',  'شركة سيماكو - المغرب',            'levant', 'الدار البيضاء', 'الدار البيضاء',                 '+212-5-22000000',  'hyundai.ma',           14, '🚙'),
  ('كيا',      'شركة سوماكا - تونس',              'levant', 'تونس',          'تونس العاصمة',                  '+216-71-000000',   'kia.com.tn',            7, '🚗');
