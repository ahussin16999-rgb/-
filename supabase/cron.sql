-- ============================================================
-- Supabase Cron — تشغيل إشعارات الأقساط يومياً
-- شغّلها في: Supabase Dashboard → SQL Editor
-- يتطلب: pg_cron extension (مفعّل افتراضياً في Supabase)
-- ============================================================

-- تفعيل pg_cron
create extension if not exists pg_cron;

-- جدولة الـ Edge Function كل يوم الساعة 9 صباحاً (Cairo = UTC+2)
select cron.schedule(
  'notify-installments-daily',       -- اسم الـ job
  '0 7 * * *',                        -- كل يوم 7:00 UTC = 9:00 Cairo
  $$
    select net.http_post(
      url    := current_setting('app.supabase_url') || '/functions/v1/notify-installments',
      headers := '{"Content-Type":"application/json","Authorization":"Bearer ' || current_setting('app.service_role_key') || '"}'::jsonb,
      body   := '{}'::jsonb
    );
  $$
);

-- تحقق من الـ jobs المجدولة
-- select * from cron.job;

-- لإلغاء الـ job:
-- select cron.unschedule('notify-installments-daily');
