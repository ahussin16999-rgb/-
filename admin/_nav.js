// Shared Admin Navigation
(function () {
  const path = location.pathname.split('/').pop();
  const links = [
    { href: 'dashboard.html', icon: 'fa-chart-pie',     label: 'الرئيسية' },
    { href: 'cars.html',      icon: 'fa-car',           label: 'السيارات' },
    { href: 'maintenance.html',icon:'fa-wrench',        label: 'الصيانة' },
    { href: 'parts.html',     icon: 'fa-cogs',          label: 'قطع الغيار' },
    { href: 'agencies.html',  icon: 'fa-building',      label: 'التوكيلات' },
  ];
  const nav = document.getElementById('adminNav');
  if (!nav) return;
  nav.innerHTML = `
    <div class="an-logo"><a href="dashboard.html">🚗 <span>سيارات</span><small>Admin</small></a></div>
    <ul class="an-links">
      ${links.map(l => `
        <li>
          <a href="${l.href}" class="${path === l.href ? 'active' : ''}">
            <i class="fas ${l.icon}"></i><span>${l.label}</span>
          </a>
        </li>`).join('')}
    </ul>
    <div class="an-bottom">
      <a href="../index.html" class="an-site-link"><i class="fas fa-external-link-alt"></i> الموقع الرئيسي</a>
    </div>
  `;
})();
