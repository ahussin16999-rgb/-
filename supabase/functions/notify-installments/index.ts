// Supabase Edge Function — notify-installments
// يشتغل كل يوم الساعة 9 صباحاً عبر Supabase Cron
// يرسل إشعارات WhatsApp/SMS للمقسطين

import { createClient } from 'https://esm.sh/@supabase/supabase-js@2';

const supabase = createClient(
  Deno.env.get('SUPABASE_URL')!,
  Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!
);

// ── رسائل الإشعارات ──────────────────────────────────────
function buildMessage(type: string, data: {
  name: string;
  installment_no: number;
  due_date: string;
  amount: number;
  days_remaining?: number;
  late_days?: number;
  ref?: string;
}): string {
  const amt = Number(data.amount).toLocaleString('ar-EG');
  const date = new Date(data.due_date).toLocaleDateString('ar-EG', { year:'numeric', month:'long', day:'numeric' });

  switch (type) {
    case 'reminder_7d':
      return `🚗 سيارات | تذكير بالقسط\nعزيزي ${data.name}،\nتبقّى 7 أيام على موعد القسط رقم ${data.installment_no}\n📅 تاريخ الاستحقاق: ${date}\n💰 المبلغ: ${amt} ج.م\nيُرجى التأكد من توفر المبلغ في حسابك.\nشكراً لثقتك بنا 🙏`;

    case 'reminder_1d':
      return `🚗 سيارات | تذكير هام\nعزيزي ${data.name}،\nغداً موعد سداد القسط رقم ${data.installment_no}\n📅 ${date}\n💰 ${amt} ج.م\nيُرجى السداد في الموعد لتجنب الغرامات.`;

    case 'due_today':
      return `🚗 سيارات | موعد القسط اليوم\nعزيزي ${data.name}،\nاليوم موعد سداد القسط رقم ${data.installment_no}\n💰 المبلغ: ${amt} ج.م\nيمكنك السداد عبر:\n• فروعنا المعتمدة\n• تحويل بنكي\n• الموقع الإلكتروني\nللاستفسار: 19XXX`;

    case 'late':
      return `⚠️ سيارات | قسط متأخر\nعزيزي ${data.name}،\nلم يتم سداد القسط رقم ${data.installment_no} المستحق بتاريخ ${date}\n💰 المبلغ: ${amt} ج.م\n⏰ تأخير: ${data.late_days} يوم\nيُرجى السداد فوراً لتجنب الغرامات.\nللتواصل: 19XXX`;

    default:
      return '';
  }
}

// ── إرسال WhatsApp عبر Twilio ────────────────────────────
async function sendWhatsApp(phone: string, message: string): Promise<boolean> {
  const accountSid = Deno.env.get('TWILIO_ACCOUNT_SID');
  const authToken  = Deno.env.get('TWILIO_AUTH_TOKEN');
  const fromNumber = Deno.env.get('TWILIO_WHATSAPP_FROM'); // 'whatsapp:+14155238886'

  if (!accountSid || !authToken) {
    console.log('[MOCK WhatsApp]', phone, message.substring(0, 50));
    return true; // mock في التطوير
  }

  const to = 'whatsapp:+2' + phone.replace(/^0/, '');
  const body = new URLSearchParams({ From: fromNumber!, To: to, Body: message });

  const res = await fetch(
    `https://api.twilio.com/2010-04-01/Accounts/${accountSid}/Messages.json`,
    {
      method: 'POST',
      headers: {
        'Authorization': 'Basic ' + btoa(`${accountSid}:${authToken}`),
        'Content-Type': 'application/x-www-form-urlencoded',
      },
      body: body.toString(),
    }
  );
  return res.ok;
}

// ── تسجيل الإشعار في قاعدة البيانات ─────────────────────
async function logNotification(data: {
  contract_id: number;
  schedule_id: number;
  user_id?: number;
  channel: string;
  type: string;
  phone: string;
  message: string;
  status: string;
}) {
  await supabase.from('notifications_log').insert({
    contract_id:     data.contract_id,
    schedule_id:     data.schedule_id,
    user_id:         data.user_id,
    channel:         data.channel,
    type:            data.type,
    recipient_phone: data.phone,
    message:         data.message,
    status:          data.status,
  });
}

// ── Main Handler ─────────────────────────────────────────
Deno.serve(async (req) => {
  // يقبل POST من Supabase Cron أو يدوياً
  if (req.method !== 'POST') {
    return new Response('Method Not Allowed', { status: 405 });
  }

  const results = { sent: 0, failed: 0, skipped: 0 };

  try {
    // 1. تحديث الأقساط المتأخرة
    await supabase.rpc('update_late_installments');

    // 2. أقساط خلال 7 أيام (لم يُرسل لها تذكير بعد)
    const { data: due7 } = await supabase.rpc('get_due_soon', { days_ahead: 7 });
    for (const row of (due7 || [])) {
      if (row.days_remaining === 7 && !row.notified_7days) {
        const msg = buildMessage('reminder_7d', {
          name: row.customer_name, installment_no: row.installment_no,
          due_date: row.due_date, amount: row.amount,
        });
        const ok = await sendWhatsApp(row.customer_phone, msg);
        await logNotification({ contract_id: row.contract_id, schedule_id: row.schedule_id, channel: 'whatsapp', type: 'reminder_7d', phone: row.customer_phone, message: msg, status: ok ? 'sent' : 'failed' });
        if (ok) {
          await supabase.from('installment_schedule').update({ notified_7days: true }).eq('id', row.schedule_id);
          results.sent++;
        } else results.failed++;
      }

      // 3. تذكير قبل يوم
      if (row.days_remaining === 1 && !row.notified_1day) {
        const msg = buildMessage('reminder_1d', {
          name: row.customer_name, installment_no: row.installment_no,
          due_date: row.due_date, amount: row.amount,
        });
        const ok = await sendWhatsApp(row.customer_phone, msg);
        await logNotification({ contract_id: row.contract_id, schedule_id: row.schedule_id, channel: 'whatsapp', type: 'reminder_1d', phone: row.customer_phone, message: msg, status: ok ? 'sent' : 'failed' });
        if (ok) {
          await supabase.from('installment_schedule').update({ notified_1day: true }).eq('id', row.schedule_id);
          results.sent++;
        } else results.failed++;
      }

      // 4. إشعار يوم الاستحقاق
      if (row.days_remaining === 0 && !row.notified_due) {
        const msg = buildMessage('due_today', {
          name: row.customer_name, installment_no: row.installment_no,
          due_date: row.due_date, amount: row.amount,
        });
        const ok = await sendWhatsApp(row.customer_phone, msg);
        await logNotification({ contract_id: row.contract_id, schedule_id: row.schedule_id, channel: 'whatsapp', type: 'due_today', phone: row.customer_phone, message: msg, status: ok ? 'sent' : 'failed' });
        if (ok) {
          await supabase.from('installment_schedule').update({ notified_due: true }).eq('id', row.schedule_id);
          results.sent++;
        } else results.failed++;
      }
    }

    // 5. أقساط متأخرة لم يُرسل لها إشعار
    const { data: late } = await supabase.rpc('get_late_installments');
    for (const row of (late || [])) {
      if (!row.notified_late) {
        const msg = buildMessage('late', {
          name: row.customer_name, installment_no: row.installment_no,
          due_date: row.due_date, amount: row.amount, late_days: row.late_days,
        });
        const ok = await sendWhatsApp(row.customer_phone, msg);
        await logNotification({ contract_id: row.contract_id, schedule_id: row.schedule_id, channel: 'whatsapp', type: 'late', phone: row.customer_phone, message: msg, status: ok ? 'sent' : 'failed' });
        if (ok) {
          await supabase.from('installment_schedule').update({ notified_late: true }).eq('id', row.schedule_id);
          results.sent++;
        } else results.failed++;
      }
    }

  } catch (err) {
    console.error('Notification error:', err);
    return new Response(JSON.stringify({ error: err.message }), { status: 500 });
  }

  return new Response(JSON.stringify({ success: true, ...results }), {
    headers: { 'Content-Type': 'application/json' },
  });
});
