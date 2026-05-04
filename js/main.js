// ===== Car Data — loaded from localStorage via db.js =====
// getCars() is provided by db.js

let currentFilter = 'all';
let currentBrand = null;

function renderCars(cars) {
  const grid = document.getElementById('carsGrid');
  if (!cars.length) {
    grid.innerHTML = '<p style="text-align:center;color:#888;grid-column:1/-1;padding:40px">لا توجد سيارات مطابقة للبحث</p>';
    return;
  }
  grid.innerHTML = cars.map(car => `
    <div class="car-card" onclick="openModal(${car.id})">
      <div class="car-img-placeholder">${car.emoji}</div>
      <div class="car-body">
        <span class="car-badge ${car.type === 'new' ? 'badge-new' : 'badge-used'}">
          ${car.type === 'new' ? 'جديدة' : 'مستعملة'}
        </span>
        <div class="car-title">${car.title}</div>
        <div class="car-meta">
          <span><i class="fas fa-calendar"></i> ${car.year}</span>
          <span><i class="fas fa-tachometer-alt"></i> ${car.km.toLocaleString()} كم</span>
          <span><i class="fas fa-gas-pump"></i> ${car.fuel}</span>
          <span><i class="fas fa-cog"></i> ${car.gear}</span>
        </div>
        <div class="car-footer">
          <span class="car-price">${car.price}</span>
          <span class="car-location"><i class="fas fa-map-marker-alt"></i> ${car.city}، ${car.country}</span>
        </div>
        <a href="payment/calculator.html?price=${parsePriceStr(car.price)}" class="calc-quick-btn">
          <i class="fas fa-calculator"></i> احسب القسط
        </a>
      </div>
    </div>
  `).join('');
}

function filterCars(type, btn) {
  currentFilter = type;
  currentBrand = null;
  document.querySelectorAll('.tab').forEach(t => t.classList.remove('active'));
  btn.classList.add('active');
  applyFilters();
}

function filterByBrand(brand) {
  currentBrand = brand;
  currentFilter = 'all';
  document.querySelectorAll('.tab').forEach(t => t.classList.remove('active'));
  document.querySelector('.tab').classList.add('active');
  applyFilters();
  document.getElementById('listings').scrollIntoView({ behavior: 'smooth' });
}

function applyFilters() {
  let filtered = getCars();
  if (currentFilter !== 'all') filtered = filtered.filter(c => c.type === currentFilter);
  if (currentBrand) filtered = filtered.filter(c => c.brand === currentBrand);
  renderCars(filtered);
}

function searchCars() {
  const country = document.getElementById('searchCountry').value;
  const brand = document.getElementById('searchBrand').value;
  const type = document.getElementById('searchType').value;

  let filtered = getCars();
  if (country) filtered = filtered.filter(c => c.country === country);
  if (brand) filtered = filtered.filter(c => c.brand === brand);
  if (type) filtered = filtered.filter(c => (type === 'جديدة' ? c.type === 'new' : c.type === 'used'));

  currentFilter = 'all';
  currentBrand = null;
  renderCars(filtered);
  document.getElementById('listings').scrollIntoView({ behavior: 'smooth' });
}

function openModal(id) {
  const car = getCars().find(c => c.id === id);
  if (!car) return;
  document.getElementById('modalBody').innerHTML = `
    <div class="modal-car-img">${car.emoji}</div>
    <div class="modal-title">${car.title}</div>
    <div class="modal-price">${car.price}</div>
    <div class="modal-details">
      <div class="modal-detail"><label>السنة</label><span>${car.year}</span></div>
      <div class="modal-detail"><label>المسافة</label><span>${car.km.toLocaleString()} كم</span></div>
      <div class="modal-detail"><label>الوقود</label><span>${car.fuel}</span></div>
      <div class="modal-detail"><label>ناقل الحركة</label><span>${car.gear}</span></div>
      <div class="modal-detail"><label>اللون</label><span>${car.color}</span></div>
      <div class="modal-detail"><label>المحرك</label><span>${car.engine}</span></div>
      <div class="modal-detail"><label>الدولة</label><span>${car.country}</span></div>
      <div class="modal-detail"><label>المدينة</label><span>${car.city}</span></div>
    </div>
    <p class="modal-desc">${car.desc}</p>
    <div class="modal-actions">
      <button class="btn btn-primary" onclick="showToast('تم إرسال طلب التواصل مع البائع')">
        <i class="fas fa-phone"></i> تواصل مع البائع
      </button>
      <button class="btn btn-outline" style="color:#333;border-color:#ddd" onclick="showToast('تمت إضافة السيارة للمفضلة ❤️')">
        <i class="fas fa-heart"></i> أضف للمفضلة
      </button>
    </div>
  `;
  document.getElementById('carModal').classList.add('open');
  document.body.style.overflow = 'hidden';
}

function closeModal() {
  document.getElementById('carModal').classList.remove('open');
  document.body.style.overflow = '';
}

document.getElementById('carModal').addEventListener('click', function(e) {
  if (e.target === this) closeModal();
});

// ===== Contact Form =====
function submitForm(e) {
  e.preventDefault();
  showToast('تم إرسال رسالتك بنجاح، سنتواصل معك قريباً ✅');
  e.target.reset();
}

// ===== Toast =====
function showToast(msg) {
  let toast = document.querySelector('.toast');
  if (!toast) {
    toast = document.createElement('div');
    toast.className = 'toast';
    document.body.appendChild(toast);
  }
  toast.textContent = msg;
  toast.classList.add('show');
  setTimeout(() => toast.classList.remove('show'), 3000);
}

// ===== Mobile Menu =====
document.getElementById('menuToggle').addEventListener('click', () => {
  document.querySelector('.nav-links').classList.toggle('open');
});

// ===== Smooth Scroll =====
document.querySelectorAll('a[href^="#"]').forEach(a => {
  a.addEventListener('click', e => {
    e.preventDefault();
    const target = document.querySelector(a.getAttribute('href'));
    if (target) target.scrollIntoView({ behavior: 'smooth' });
    document.querySelector('.nav-links').classList.remove('open');
  });
});

// ===== Init =====
renderCars(getCars());

// ===== Maintenance =====
function renderMaintenance(region) {
  const centers = getMaintenanceCenters(region);
  document.getElementById('maintenanceGrid').innerHTML = centers.map(c => `
    <div class="service-card">
      <div class="service-icon">${c.icon}</div>
      <div class="service-body">
        <div class="service-name">${c.name}</div>
        <div class="service-brand"><i class="fas fa-tag"></i> ${c.brand}</div>
        <div class="service-meta"><i class="fas fa-map-marker-alt"></i> ${c.city} — ${c.address}</div>
        <div class="service-meta"><i class="fas fa-phone"></i> ${c.phone}</div>
        <div class="service-meta"><i class="fas fa-clock"></i> ${c.hours}</div>
        <div class="service-tags">
          ${c.services.map(s => `<span class="stag">${s}</span>`).join('')}
        </div>
        <div class="service-footer">
          <span class="service-rating">⭐ ${c.rating}</span>
          <button class="btn btn-primary" style="padding:7px 16px;font-size:.85rem" onclick="showToast('سيتم التواصل مع ${c.name}')">احجز موعد</button>
        </div>
      </div>
    </div>
  `).join('');
}

function filterMaintenance(region, btn) {
  document.querySelectorAll('#maintenance .tab').forEach(t => t.classList.remove('active'));
  btn.classList.add('active');
  renderMaintenance(region);
}

// ===== Parts =====
function renderParts(cat) {
  const parts = getSpareParts(cat);
  document.getElementById('partsGrid').innerHTML = parts.map(p => `
    <div class="part-card">
      <div class="part-icon">${p.icon}</div>
      <div class="part-body">
        <div class="part-name">${p.name}</div>
        <div class="part-no">رقم القطعة: <strong>${p.partNo}</strong></div>
        <div class="part-meta"><i class="fas fa-industry"></i> ${p.brand} — المنشأ: ${p.origin}</div>
        <div class="part-meta"><i class="fas fa-store"></i> ${p.supplier}، ${p.city}</div>
        <span class="part-cond ${p.condition === 'جديد' ? 'cond-new' : 'cond-used'}">${p.condition}</span>
        <div class="part-footer">
          <span class="part-price">${p.price}</span>
          <button class="btn btn-primary" style="padding:7px 16px;font-size:.85rem" onclick="showToast('تم إضافة ${p.name} للطلب')">اطلب الآن</button>
        </div>
      </div>
    </div>
  `).join('');
}

function filterParts(cat) {
  document.querySelectorAll('.parts-cat-card').forEach(c => c.classList.remove('active'));
  event.currentTarget.classList.add('active');
  renderParts(cat);
}

// ===== Agencies =====
function renderAgencies(region) {
  const list = getAgencies(region);
  document.getElementById('agenciesGrid').innerHTML = list.map(a => `
    <div class="agency-card">
      <div class="agency-header">
        <span class="agency-icon">${a.icon}</span>
        <div>
          <div class="agency-brand">${a.brand}</div>
          <div class="agency-city"><i class="fas fa-map-marker-alt"></i> ${a.city}</div>
        </div>
      </div>
      <div class="agency-agent">${a.agent}</div>
      <div class="agency-meta"><i class="fas fa-map-marker-alt"></i> ${a.address}</div>
      <div class="agency-meta"><i class="fas fa-phone"></i> ${a.phone}</div>
      <div class="agency-meta"><i class="fas fa-globe"></i> ${a.website}</div>
      <div class="agency-footer">
        <span class="agency-branches"><i class="fas fa-building"></i> ${a.branches} فرع</span>
        <button class="btn btn-primary" style="padding:7px 16px;font-size:.85rem" onclick="showToast('سيتم التواصل مع توكيل ${a.brand}')">تواصل</button>
      </div>
    </div>
  `).join('');
}

function filterAgencies(region, btn) {
  document.querySelectorAll('.ag-tab').forEach(t => t.classList.remove('active'));
  btn.classList.add('active');
  renderAgencies(region);
}

// ===== Init new sections =====
renderMaintenance('all');
renderParts('engine');
renderAgencies('egypt');
