// ===== api.js — Supabase operations (custom users table) =====
// لا يعتمد على Supabase Auth — كل شيء عبر جدول public.users

const SUPABASE_URL = 'YOUR_SUPABASE_URL';   // ← ضع URL مشروعك
const SUPABASE_KEY = 'YOUR_ANON_KEY';        // ← ضع anon key

const _h = {
  'Content-Type': 'application/json',
  'apikey': SUPABASE_KEY,
  'Authorization': 'Bearer ' + SUPABASE_KEY,
};

// ─── HTTP helpers ───────────────────────────────────────────
async function _get(table, params = '') {
  const r = await fetch(`${SUPABASE_URL}/rest/v1/${table}?${params}`, { headers: _h });
  if (!r.ok) throw await r.json();
  return r.json();
}

async function _post(table, body) {
  const r = await fetch(`${SUPABASE_URL}/rest/v1/${table}`, {
    method: 'POST',
    headers: { ..._h, 'Prefer': 'return=representation' },
    body: JSON.stringify(body),
  });
  if (!r.ok) throw await r.json();
  return r.json();
}

async function _patch(table, id, body) {
  const r = await fetch(`${SUPABASE_URL}/rest/v1/${table}?id=eq.${id}`, {
    method: 'PATCH',
    headers: { ..._h, 'Prefer': 'return=representation' },
    body: JSON.stringify(body),
  });
  if (!r.ok) throw await r.json();
  return r.json();
}

async function _delete(table, id) {
  const r = await fetch(`${SUPABASE_URL}/rest/v1/${table}?id=eq.${id}`, {
    method: 'DELETE',
    headers: _h,
  });
  if (!r.ok) throw await r.json();
  return true;
}

// ─── Session (localStorage) ─────────────────────────────────
const SESSION_KEY = 'sayarat_session';

function saveSession(user) {
  const s = {
    id:       user.id,
    name:     user.first_name + ' ' + user.last_name,
    email:    user.email,
    role:     user.role,
    shopName: user.shop_name || '',
    city:     user.city || '',
    loggedAt: new Date().toISOString(),
  };
  localStorage.setItem(SESSION_KEY, JSON.stringify(s));
  return s;
}

function getSession() {
  return JSON.parse(localStorage.getItem(SESSION_KEY) || 'null');
}

function clearSession() {
  localStorage.removeItem(SESSION_KEY);
}

function isLoggedIn() { return !!getSession(); }

// ─────────────────────────────────────────────────────────────
// AUTH — يعتمد على جدول public.users
// ─────────────────────────────────────────────────────────────

/**
 * تسجيل مستخدم جديد
 * كلمة المرور تُرسل للـ Edge Function اللي تعمل bcrypt hash
 * لو مفيش Edge Function، نحفظها plain text مؤقتاً (للتطوير فقط)
 */
async function registerUser({ firstName, lastName, email, phone, password, role, shopName, city }) {
  try {
    // تحقق إن الإيميل مش موجود
    const existing = await _get('users', `email=eq.${encodeURIComponent(email)}&select=id`);
    if (existing.length > 0) return { success: false, message: 'البريد الإلكتروني مسجل بالفعل' };

    const rows = await _post('users', {
      first_name:    firstName,
      last_name:     lastName,
      email:         email.toLowerCase().trim(),
      phone:         phone || '',
      password_hash: password,   // ⚠️ في الإنتاج: استخدم Edge Function للـ hash
      role:          role || 'buyer',
      shop_name:     shopName || '',
      city:          city || '',
    });

    const user = rows[0];
    const session = saveSession(user);
    return { success: true, session };
  } catch (err) {
    return { success: false, message: err.message || 'حدث خطأ أثناء التسجيل' };
  }
}

/**
 * تسجيل الدخول
 */
async function loginUser(email, password) {
  try {
    const rows = await _get(
      'users',
      `email=eq.${encodeURIComponent(email.toLowerCase().trim())}&select=*`
    );
    if (!rows.length) return { success: false, message: 'البريد الإلكتروني أو كلمة المرور غير صحيحة' };

    const user = rows[0];

    // مقارنة كلمة المرور (plain text للتطوير — في الإنتاج استخدم bcrypt عبر Edge Function)
    if (user.password_hash !== password) {
      return { success: false, message: 'البريد الإلكتروني أو كلمة المرور غير صحيحة' };
    }

    if (!user.is_active) return { success: false, message: 'الحساب موقوف، تواصل مع الإدارة' };

    // تحديث last_login
    await _patch('users', user.id, { last_login: new Date().toISOString() });

    const session = saveSession(user);
    return { success: true, role: user.role, session };
  } catch (err) {
    return { success: false, message: err.message || 'حدث خطأ أثناء تسجيل الدخول' };
  }
}

function logoutUser() {
  clearSession();
}

/**
 * جلب بيانات يوزر بالـ id
 */
async function getUserById(id) {
  try {
    const rows = await _get('users', `id=eq.${id}&select=id,first_name,last_name,email,phone,role,shop_name,city,created_at,last_login,is_active`);
    return rows[0] || null;
  } catch { return null; }
}

/**
 * تحديث بيانات اليوزر
 */
async function updateUser(id, updates) {
  try {
    // لا نسمح بتغيير الـ password_hash من هنا مباشرة
    delete updates.password_hash;
    const rows = await _patch('users', id, updates);
    return { success: true, data: rows[0] };
  } catch (err) {
    return { success: false, message: err.message };
  }
}

/**
 * جلب كل اليوزرز (أدمن فقط)
 */
async function getAllUsers() {
  try {
    return await _get('users', 'select=id,first_name,last_name,email,phone,role,shop_name,city,is_active,created_at,last_login&order=created_at.desc');
  } catch { return []; }
}

// ─────────────────────────────────────────────────────────────
// CARS
// ─────────────────────────────────────────────────────────────

async function getCars(filters = {}) {
  try {
    let params = 'status=eq.active&select=*,users(first_name,last_name,shop_name,phone)&order=created_at.desc';
    if (filters.country) params += `&country=eq.${encodeURIComponent(filters.country)}`;
    if (filters.brand)   params += `&brand=eq.${encodeURIComponent(filters.brand)}`;
    if (filters.type)    params += `&type=eq.${filters.type}`;
    return await _get('cars', params);
  } catch { return []; }
}

async function getCarById(id) {
  try {
    const rows = await _get('cars', `id=eq.${id}&select=*,users(first_name,last_name,shop_name,phone,city)`);
    return rows[0] || null;
  } catch { return null; }
}

async function addCar(car) {
  try {
    const session = getSession();
    const payload = { ...car, user_id: session?.id || null, price_num: _parsePriceNum(car.price) };
    const rows = await _post('cars', payload);
    return { success: true, data: rows[0] };
  } catch (err) { return { success: false, message: err.message }; }
}

async function updateCar(id, updates) {
  try {
    if (updates.price) updates.price_num = _parsePriceNum(updates.price);
    const rows = await _patch('cars', id, updates);
    return { success: true, data: rows[0] };
  } catch (err) { return { success: false, message: err.message }; }
}

async function deleteCar(id) {
  try { await _delete('cars', id); return { success: true }; }
  catch (err) { return { success: false, message: err.message }; }
}

async function getMyCars() {
  try {
    const session = getSession();
    if (!session) return [];
    return await _get('cars', `user_id=eq.${session.id}&select=*&order=created_at.desc`);
  } catch { return []; }
}

// ─────────────────────────────────────────────────────────────
// MAINTENANCE
// ─────────────────────────────────────────────────────────────

async function getMaintenanceCenters(region) {
  try {
    let params = 'select=*&order=id';
    if (region && region !== 'all') params += `&region=eq.${region}`;
    return await _get('maintenance_centers', params);
  } catch { return []; }
}

async function addMaintenanceCenter(item) {
  try { const r = await _post('maintenance_centers', item); return { success: true, data: r[0] }; }
  catch (err) { return { success: false, message: err.message }; }
}

async function updateMaintenanceCenter(id, updates) {
  try { const r = await _patch('maintenance_centers', id, updates); return { success: true, data: r[0] }; }
  catch (err) { return { success: false, message: err.message }; }
}

async function deleteMaintenanceCenter(id) {
  try { await _delete('maintenance_centers', id); return { success: true }; }
  catch (err) { return { success: false, message: err.message }; }
}

// ─────────────────────────────────────────────────────────────
// SPARE PARTS
// ─────────────────────────────────────────────────────────────

async function getSpareParts(cat) {
  try {
    let params = 'select=*&order=id';
    if (cat && cat !== 'all') params += `&cat=eq.${cat}`;
    return await _get('spare_parts', params);
  } catch { return []; }
}

async function addSparePart(item) {
  try { const r = await _post('spare_parts', item); return { success: true, data: r[0] }; }
  catch (err) { return { success: false, message: err.message }; }
}

async function updateSparePart(id, updates) {
  try { const r = await _patch('spare_parts', id, updates); return { success: true, data: r[0] }; }
  catch (err) { return { success: false, message: err.message }; }
}

async function deleteSparePart(id) {
  try { await _delete('spare_parts', id); return { success: true }; }
  catch (err) { return { success: false, message: err.message }; }
}

// ─────────────────────────────────────────────────────────────
// AGENCIES
// ─────────────────────────────────────────────────────────────

async function getAgencies(region) {
  try {
    let params = 'select=*&order=id';
    if (region && region !== 'all') params += `&region=eq.${region}`;
    return await _get('agencies', params);
  } catch { return []; }
}

async function addAgency(item) {
  try { const r = await _post('agencies', item); return { success: true, data: r[0] }; }
  catch (err) { return { success: false, message: err.message }; }
}

async function updateAgency(id, updates) {
  try { const r = await _patch('agencies', id, updates); return { success: true, data: r[0] }; }
  catch (err) { return { success: false, message: err.message }; }
}

async function deleteAgency(id) {
  try { await _delete('agencies', id); return { success: true }; }
  catch (err) { return { success: false, message: err.message }; }
}

// ─────────────────────────────────────────────────────────────
// PAYMENT ORDERS
// ─────────────────────────────────────────────────────────────

async function createOrder(order) {
  try {
    const session = getSession();
    const ref = 'SAY-' + Date.now().toString().slice(-8);
    const payload = { ...order, user_id: session?.id || null, ref_number: ref };
    const r = await _post('payment_orders', payload);
    return { success: true, data: r[0], ref };
  } catch (err) { return { success: false, message: err.message }; }
}

async function getMyOrders() {
  try {
    const session = getSession();
    if (!session) return [];
    return await _get('payment_orders', `user_id=eq.${session.id}&select=*,cars(title,emoji)&order=created_at.desc`);
  } catch { return []; }
}

async function getAllOrders() {
  try {
    return await _get('payment_orders', 'select=*,users(first_name,last_name),cars(title)&order=created_at.desc');
  } catch { return []; }
}

// ─────────────────────────────────────────────────────────────
// DASHBOARD STATS
// ─────────────────────────────────────────────────────────────

async function getDashboardStats() {
  try {
    const [cars, users, maintenance, parts, agencies, orders] = await Promise.all([
      _get('cars',                'select=id,type,country,brand'),
      _get('users',               'select=id,role,created_at'),
      _get('maintenance_centers', 'select=id'),
      _get('spare_parts',         'select=id'),
      _get('agencies',            'select=id'),
      _get('payment_orders',      'select=id,status,total_amt'),
    ]);
    return { cars, users, maintenance, parts, agencies, orders };
  } catch { return {}; }
}

// ─────────────────────────────────────────────────────────────
// INSTALLMENT CONTRACTS
// ─────────────────────────────────────────────────────────────

async function createInstallmentContract(data) {
  try {
    const session = getSession();
    const ref = 'SAY-' + Date.now().toString().slice(-8);
    const payload = {
      user_id:          session?.id || null,
      car_id:           data.car_id || null,
      plan_id:          data.plan_id,
      car_price:        data.car_price,
      down_pct:         data.down_pct,
      down_amount:      data.down_amount,
      financed_amount:  data.financed_amount,
      annual_rate:      data.annual_rate,
      total_interest:   data.total_interest,
      total_amount:     data.total_amount,
      monthly_amount:   data.monthly_amount,
      months_count:     data.months_count,
      customer_name:    data.customer_name,
      customer_phone:   data.customer_phone,
      customer_email:   data.customer_email || session?.email || '',
      customer_city:    data.customer_city || '',
      national_id:      data.national_id || '',
      employer:         data.employer || '',
      salary:           data.salary || null,
      start_date:       new Date().toISOString().split('T')[0],
      end_date:         _addMonths(new Date(), data.months_count).toISOString().split('T')[0],
      ref_number:       ref,
      status:           'active',
    };
    const rows = await _post('installment_contracts', payload);
    const contract = rows[0];

    // توليد جدول الأقساط تلقائياً عبر الـ function
    await _rpc('generate_schedule', { p_contract_id: contract.id });

    return { success: true, data: contract, ref };
  } catch (err) {
    return { success: false, message: err.message };
  }
}

async function getMyContracts() {
  try {
    const session = getSession();
    if (!session) return [];
    return await _get(
      'installment_contracts',
      `user_id=eq.${session.id}&select=*,installment_plans(label)&order=created_at.desc`
    );
  } catch { return []; }
}

async function getContractById(id) {
  try {
    const rows = await _get(
      'installment_contracts',
      `id=eq.${id}&select=*,installment_plans(label)`
    );
    return rows[0] || null;
  } catch { return null; }
}

async function getContractSchedule(contractId) {
  try {
    return await _get(
      'installment_schedule',
      `contract_id=eq.${contractId}&select=*&order=installment_no.asc`
    );
  } catch { return []; }
}

async function markInstallmentPaid(scheduleId, paidAmount) {
  try {
    const rows = await _patch('installment_schedule', scheduleId, {
      status:      'paid',
      paid_date:   new Date().toISOString().split('T')[0],
      paid_amount: paidAmount,
    });
    // تحديث paid_months في العقد
    const schedule = rows[0];
    if (schedule) {
      const contractRows = await _get('installment_contracts', `id=eq.${schedule.contract_id}&select=paid_months`);
      if (contractRows[0]) {
        await _patch('installment_contracts', schedule.contract_id, {
          paid_months: contractRows[0].paid_months + 1,
        });
      }
    }
    return { success: true };
  } catch (err) { return { success: false, message: err.message }; }
}

async function getAllContracts() {
  try {
    return await _get(
      'installment_contracts',
      'select=*,users(first_name,last_name,phone),installment_plans(label)&order=created_at.desc'
    );
  } catch { return []; }
}

// ─── RPC helper ─────────────────────────────────────────────
async function _rpc(fn, params = {}) {
  const r = await fetch(`${SUPABASE_URL}/rest/v1/rpc/${fn}`, {
    method: 'POST',
    headers: { ..._h, 'Prefer': 'return=representation' },
    body: JSON.stringify(params),
  });
  if (!r.ok) throw await r.json();
  return r.json();
}

function _addMonths(date, months) {
  const d = new Date(date);
  d.setMonth(d.getMonth() + months);
  return d;
}

// ─────────────────────────────────────────────────────────────
// HELPERS
// ─────────────────────────────────────────────────────────────

function _parsePriceNum(str) {
  return parseInt(String(str).replace(/[^0-9]/g, '')) || 0;
}
