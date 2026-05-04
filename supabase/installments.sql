-- ============================================================
-- Sayarat — Installment System
-- شغّلها في: Supabase Dashboard → SQL Editor → New Query
-- بعد schema.sql
-- ============================================================

-- ===== 1. جدول خطط الأقساط (Plans) =====
create table if not exists public.installment_plans (
  id            text         primary key,   -- 'cash','6m','12m','24m','36m','48m','60m'
  label         text         not null,
  months        int          not null default 0,
  annual_rate   numeric(5,2) not null default 0,  -- نسبة الفائدة السنوية %
  discount      numeric(5,2) not null default 0,  -- خصم الكاش %
  is_active     boolean      default true,
  created_at    timestamptz  default now()
);

-- Seed الخطط
insert into public.installment_plans (id, label, months, annual_rate, discount) values
  ('cash', 'كاش',       0,  0,    5),
  ('6m',   '6 أشهر',    6,  8,    0),
  ('12m',  'سنة',       12, 10,   0),
  ('24m',  'سنتين',     24, 13,   0),
  ('36m',  '3 سنوات',   36, 16,   0),
  ('48m',  '4 سنوات',   48, 19,   0),
  ('60m',  '5 سنوات',   60, 22,   0)
on conflict (id) do nothing;

alter table public.installment_plans enable row level security;
create policy "Anyone reads plans" on public.installment_plans for select using (true);
create policy "Admin manages plans" on public.installment_plans for all using (
  exists (select 1 from public.users where id = current_setting('app.current_user_id',true)::bigint and role='admin')
);


-- ===== 2. جدول عقود الأقساط (Contracts) =====
create table if not exists public.installment_contracts (
  id              bigserial    primary key,
  user_id         bigint       references public.users(id) on delete set null,
  car_id          bigint       references public.cars(id)  on delete set null,
  order_id        bigint       references public.payment_orders(id) on delete set null,
  plan_id         text         references public.installment_plans(id),

  -- بيانات العقد
  car_price       numeric      not null,
  down_pct        int          not null default 0,
  down_amount     numeric      not null default 0,
  financed_amount numeric      not null,
  annual_rate     numeric(5,2) not null,
  total_interest  numeric      not null,
  total_amount    numeric      not null,
  monthly_amount  numeric      not null,
  months_count    int          not null,

  -- بيانات العميل
  customer_name   text         not null,
  customer_phone  text         not null,
  customer_email  text,
  customer_city   text,
  national_id     text,
  employer        text,
  salary          numeric,

  -- حالة العقد
  status          text         default 'active'
                               check (status in ('active','completed','defaulted','cancelled')),
  start_date      date         not null default current_date,
  end_date        date,
  paid_months     int          default 0,
  remaining_months int         generated always as (months_count - paid_months) stored,

  ref_number      text         unique,
  notes           text,
  created_at      timestamptz  default now(),
  updated_at      timestamptz  default now()
);

create index if not exists contracts_user_idx   on public.installment_contracts(user_id);
create index if not exists contracts_status_idx on public.installment_contracts(status);
create index if not exists contracts_phone_idx  on public.installment_contracts(customer_phone);

alter table public.installment_contracts enable row level security;
create policy "User reads own contracts"  on public.installment_contracts for select
  using (user_id = current_setting('app.current_user_id',true)::bigint);
create policy "Anyone inserts contract"   on public.installment_contracts for insert with check (true);
create policy "Admin full contracts"      on public.installment_contracts for all using (
  exists (select 1 from public.users where id = current_setting('app.current_user_id',true)::bigint and role='admin')
);

drop trigger if exists contracts_updated_at on public.installment_contracts;
create trigger contracts_updated_at
  before update on public.installment_contracts
  for each row execute procedure public.set_updated_at();


-- ===== 3. جدول جدول الأقساط التفصيلي (Schedule) =====
create table if not exists public.installment_schedule (
  id              bigserial    primary key,
  contract_id     bigint       not null references public.installment_contracts(id) on delete cascade,
  user_id         bigint       references public.users(id) on delete set null,
  installment_no  int          not null,   -- رقم القسط (1, 2, 3, ...)
  due_date        date         not null,   -- تاريخ الاستحقاق
  amount          numeric      not null,   -- مبلغ القسط
  principal       numeric      not null,   -- أصل الدين
  interest        numeric      not null,   -- الفائدة
  balance         numeric      not null,   -- الرصيد المتبقي بعد القسط

  -- حالة الدفع
  status          text         default 'pending'
                               check (status in ('pending','paid','late','partial')),
  paid_date       date,
  paid_amount     numeric      default 0,
  late_days       int          generated always as (
    case when status = 'late' then (current_date - due_date) else 0 end
  ) stored,

  -- الإشعارات
  notified_7days  boolean      default false,  -- تم إرسال تذكير قبل 7 أيام
  notified_1day   boolean      default false,  -- تم إرسال تذكير قبل يوم
  notified_due    boolean      default false,  -- تم إرسال إشعار يوم الاستحقاق
  notified_late   boolean      default false,  -- تم إرسال إشعار التأخير

  created_at      timestamptz  default now()
);

create index if not exists schedule_contract_idx on public.installment_schedule(contract_id);
create index if not exists schedule_due_date_idx on public.installment_schedule(due_date);
create index if not exists schedule_status_idx   on public.installment_schedule(status);
create index if not exists schedule_user_idx     on public.installment_schedule(user_id);

alter table public.installment_schedule enable row level security;
create policy "User reads own schedule"  on public.installment_schedule for select
  using (user_id = current_setting('app.current_user_id',true)::bigint);
create policy "Admin full schedule"      on public.installment_schedule for all using (
  exists (select 1 from public.users where id = current_setting('app.current_user_id',true)::bigint and role='admin')
);


-- ===== 4. جدول سجل الإشعارات (Notifications Log) =====
create table if not exists public.notifications_log (
  id              bigserial    primary key,
  contract_id     bigint       references public.installment_contracts(id) on delete cascade,
  schedule_id     bigint       references public.installment_schedule(id)  on delete cascade,
  user_id         bigint       references public.users(id) on delete set null,
  channel         text         not null check (channel in ('whatsapp','sms','email')),
  type            text         not null check (type in ('reminder_7d','reminder_1d','due_today','late','receipt')),
  recipient_phone text,
  recipient_email text,
  message         text         not null,
  status          text         default 'sent' check (status in ('sent','failed','pending')),
  sent_at         timestamptz  default now()
);

create index if not exists notif_contract_idx on public.notifications_log(contract_id);
create index if not exists notif_sent_idx     on public.notifications_log(sent_at);

alter table public.notifications_log enable row level security;
create policy "Admin reads notifications" on public.notifications_log for select using (
  exists (select 1 from public.users where id = current_setting('app.current_user_id',true)::bigint and role='admin')
);
create policy "System inserts notifications" on public.notifications_log for insert with check (true);


-- ===== 5. Function: توليد جدول الأقساط تلقائياً =====
create or replace function public.generate_schedule(p_contract_id bigint)
returns void language plpgsql as $$
declare
  c         public.installment_contracts%rowtype;
  i         int;
  due       date;
  principal numeric;
  interest  numeric;
  balance   numeric;
  monthly   numeric;
begin
  select * into c from public.installment_contracts where id = p_contract_id;
  if not found then return; end if;

  -- احذف الجدول القديم لو موجود
  delete from public.installment_schedule where contract_id = p_contract_id;

  monthly   := c.monthly_amount;
  balance   := c.financed_amount;
  interest  := c.total_interest / c.months_count;
  principal := monthly - interest;

  for i in 1..c.months_count loop
    due     := c.start_date + (i * interval '1 month')::interval;
    balance := balance - principal;
    if balance < 0 then balance := 0; end if;

    insert into public.installment_schedule
      (contract_id, user_id, installment_no, due_date, amount, principal, interest, balance, status)
    values
      (p_contract_id, c.user_id, i, due, monthly, principal, interest, greatest(balance,0), 'pending');
  end loop;
end;
$$;


-- ===== 6. Function: تحديث حالة الأقساط المتأخرة =====
create or replace function public.update_late_installments()
returns void language plpgsql as $$
begin
  update public.installment_schedule
  set status = 'late'
  where status = 'pending'
    and due_date < current_date;

  -- تحديث حالة العقد لو فيه أقساط متأخرة
  update public.installment_contracts
  set status = 'defaulted'
  where id in (
    select distinct contract_id
    from public.installment_schedule
    where status = 'late'
      and late_days > 30
  )
  and status = 'active';
end;
$$;


-- ===== 7. Function: الأقساط المستحقة خلال N أيام =====
create or replace function public.get_due_soon(days_ahead int default 7)
returns table (
  schedule_id     bigint,
  contract_id     bigint,
  installment_no  int,
  due_date        date,
  amount          numeric,
  customer_name   text,
  customer_phone  text,
  customer_email  text,
  days_remaining  int,
  notified_7days  boolean,
  notified_1day   boolean,
  notified_due    boolean
) language sql as $$
  select
    s.id,
    s.contract_id,
    s.installment_no,
    s.due_date,
    s.amount,
    c.customer_name,
    c.customer_phone,
    c.customer_email,
    (s.due_date - current_date)::int as days_remaining,
    s.notified_7days,
    s.notified_1day,
    s.notified_due
  from public.installment_schedule s
  join public.installment_contracts c on c.id = s.contract_id
  where s.status = 'pending'
    and s.due_date between current_date and (current_date + days_ahead)
  order by s.due_date;
$$;


-- ===== 8. Function: الأقساط المتأخرة =====
create or replace function public.get_late_installments()
returns table (
  schedule_id     bigint,
  contract_id     bigint,
  installment_no  int,
  due_date        date,
  amount          numeric,
  late_days       int,
  customer_name   text,
  customer_phone  text,
  customer_email  text,
  notified_late   boolean
) language sql as $$
  select
    s.id,
    s.contract_id,
    s.installment_no,
    s.due_date,
    s.amount,
    (current_date - s.due_date)::int as late_days,
    c.customer_name,
    c.customer_phone,
    c.customer_email,
    s.notified_late
  from public.installment_schedule s
  join public.installment_contracts c on c.id = s.contract_id
  where s.status = 'late'
  order by s.due_date;
$$;


-- ===== 9. View: ملخص كل عقد =====
create or replace view public.contracts_summary as
select
  c.id,
  c.ref_number,
  c.customer_name,
  c.customer_phone,
  c.plan_id,
  p.label          as plan_label,
  c.car_price,
  c.down_amount,
  c.financed_amount,
  c.annual_rate,
  c.total_interest,
  c.total_amount,
  c.monthly_amount,
  c.months_count,
  c.paid_months,
  c.remaining_months,
  c.status,
  c.start_date,
  c.end_date,
  count(s.id) filter (where s.status = 'paid')    as paid_count,
  count(s.id) filter (where s.status = 'pending') as pending_count,
  count(s.id) filter (where s.status = 'late')    as late_count,
  sum(s.paid_amount)                               as total_paid,
  (c.total_amount - coalesce(sum(s.paid_amount),0)) as remaining_amount
from public.installment_contracts c
join public.installment_plans p on p.id = c.plan_id
left join public.installment_schedule s on s.contract_id = c.id
group by c.id, p.label;
