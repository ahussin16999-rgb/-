// ===== auth.js — User Auth via localStorage =====

const USERS_KEY = 'sayarat_users';
const SESSION_KEY = 'sayarat_session';

// Seed admin account on first load
(function seedAdmin() {
  const users = _getUsers();
  if (!users.find(u => u.email === 'admin@sayarat.com')) {
    users.push({
      id: 1,
      firstName: 'مدير',
      lastName:  'النظام',
      email:     'admin@sayarat.com',
      phone:     '01000000000',
      role:      'admin',
      shopName:  'سيارات',
      city:      'القاهرة',
      password:  'admin123',
      createdAt: new Date().toISOString(),
    });
    _saveUsers(users);
  }
})();

function _getUsers() {
  return JSON.parse(localStorage.getItem(USERS_KEY) || '[]');
}
function _saveUsers(users) {
  localStorage.setItem(USERS_KEY, JSON.stringify(users));
}

// ===== Register =====
function registerUser(data) {
  const users = _getUsers();
  if (users.find(u => u.email === data.email)) {
    return { success: false, message: 'البريد الإلكتروني مسجل بالفعل' };
  }
  const user = {
    ...data,
    id: Date.now(),
    createdAt: new Date().toISOString(),
  };
  users.push(user);
  _saveUsers(users);
  _startSession(user);
  return { success: true, user };
}

// ===== Login =====
function loginUser(email, password) {
  const users = _getUsers();
  const user  = users.find(u => u.email === email && u.password === password);
  if (!user) return { success: false, message: 'البريد الإلكتروني أو كلمة المرور غير صحيحة' };
  _startSession(user);
  return { success: true, role: user.role, user };
}

// ===== Session =====
function _startSession(user) {
  const session = {
    id:        user.id,
    name:      user.firstName + ' ' + user.lastName,
    email:     user.email,
    role:      user.role,
    shopName:  user.shopName || '',
    city:      user.city || '',
    loggedAt:  new Date().toISOString(),
  };
  localStorage.setItem(SESSION_KEY, JSON.stringify(session));
}

function getSession() {
  return JSON.parse(localStorage.getItem(SESSION_KEY) || 'null');
}

function logoutUser() {
  localStorage.removeItem(SESSION_KEY);
}

function isLoggedIn() {
  return !!getSession();
}

// ===== UI Helpers =====
function togglePass(inputId, btn) {
  const input = document.getElementById(inputId);
  const icon  = btn.querySelector('i');
  if (input.type === 'password') {
    input.type = 'text';
    icon.classList.replace('fa-eye', 'fa-eye-slash');
  } else {
    input.type = 'password';
    icon.classList.replace('fa-eye-slash', 'fa-eye');
  }
}

function showError(elId, msg) {
  const el = document.getElementById(elId);
  el.textContent = msg;
  el.style.display = 'block';
  setTimeout(() => { el.style.display = 'none'; }, 4000);
}

function showToast(msg) {
  let t = document.querySelector('.auth-toast');
  if (!t) {
    t = document.createElement('div');
    t.className = 'auth-toast';
    document.body.appendChild(t);
  }
  t.textContent = msg;
  t.classList.add('show');
  setTimeout(() => t.classList.remove('show'), 3000);
}
