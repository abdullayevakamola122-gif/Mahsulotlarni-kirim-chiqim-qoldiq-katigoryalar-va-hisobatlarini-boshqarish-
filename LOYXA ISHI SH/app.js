/**
 * Ombor Boshqaruv Tizimi (Inventory Management System)
 * To'liq JavaScript kodi (Vanilla ES6+)
 * Barcha ma'lumotlar localStorage da saqlanadi
 */

// ========== DATA LAYER ==========
const DB = {
  get(key) {
    try {
      return JSON.parse(localStorage.getItem(key) || '[]');
    } catch (e) {
      console.error(`Xatolik ${key} ni o'qishda:`, e);
      return [];
    }
  },
  set(key, data) {
    try {
      localStorage.setItem(key, JSON.stringify(data));
    } catch (e) {
      console.error(`Xatolik ${key} ni saqlashda:`, e);
    }
  },
  genId() {
    return Date.now().toString(36) + Math.random().toString(36).substring(2, 9);
  }
};

// ========== STATE ==========
let state = {
  categories: DB.get('categories'),
  products: DB.get('products'),
  incomes: DB.get('incomes'),
  expenses: DB.get('expenses'),
  currentSection: 'dashboard',
  editingId: null
};

function saveState() {
  DB.set('categories', state.categories);
  DB.set('products', state.products);
  DB.set('incomes', state.incomes);
  DB.set('expenses', state.expenses);
}

// ========== NAVIGATION ==========
function initNavigation() {
  document.querySelectorAll('.nav-item').forEach(item => {
    item.addEventListener('click', (e) => {
      e.preventDefault();
      const section = item.dataset.section;
      if (section) {
        navigateTo(section);
      }
    });
  });
}

function navigateTo(section) {
  state.currentSection = section;

  // Nav aktiv holatini yangilash
  document.querySelectorAll('.nav-item').forEach(el => el.classList.remove('active'));
  const activeNav = document.querySelector(`.nav-item[data-section="${section}"]`);
  if (activeNav) activeNav.classList.add('active');

  // Bo'limlarni ko'rsatish/yashirish
  document.querySelectorAll('.content-section').forEach(el => el.classList.remove('active'));
  const targetSection = document.getElementById(`section-${section}`);
  if (targetSection) targetSection.classList.add('active');

  // Mobil menyuni yopish
  const sidebar = document.querySelector('.sidebar');
  if (sidebar && sidebar.classList.contains('open')) {
    sidebar.classList.remove('open');
  }

  // Bo'lim kontentini render qilish
  renderSection(section);
}

function renderSection(section) {
  switch (section) {
    case 'dashboard':
      renderDashboard();
      break;
    case 'products':
      renderProducts();
      break;
    case 'categories':
      renderCategories();
      break;
    case 'income':
      renderIncomes();
      break;
    case 'expense':
      renderExpenses();
      break;
    case 'stock':
      renderStock();
      break;
    case 'reports':
      renderReports();
      break;
  }
}

// ========== TOAST NOTIFICATIONS ==========
function showToast(message, type = 'success') {
  let container = document.getElementById('toast-container');
  if (!container) {
    container = document.createElement('div');
    container.id = 'toast-container';
    document.body.appendChild(container);
  }

  const toast = document.createElement('div');
  toast.className = `toast toast-${type}`;
  const icon = type === 'success' ? 'check-circle' : type === 'error' ? 'exclamation-circle' : 'info-circle';
  toast.innerHTML = `<i class="fas fa-${icon}"></i><span>${message}</span>`;
  container.appendChild(toast);

  setTimeout(() => toast.classList.add('show'), 10);
  setTimeout(() => {
    toast.classList.remove('show');
    setTimeout(() => toast.remove(), 400);
  }, 3000);
}

// ========== MODAL HELPERS ==========
function openModal(modalId) {
  const modal = document.getElementById(modalId);
  if (modal) {
    modal.classList.add('active');
  }
}

function closeModal(modalId) {
  const modal = document.getElementById(modalId);
  if (modal) {
    modal.classList.remove('active');
  }
  state.editingId = null;
}

function initModals() {
  // Modal orqa fonga bosilganda yopish
  document.querySelectorAll('.modal-overlay').forEach(overlay => {
    overlay.addEventListener('click', (e) => {
      if (e.target === overlay) {
        overlay.classList.remove('active');
        state.editingId = null;
      }
    });
  });

  // Yopish tugmalari
  document.querySelectorAll('.modal-close').forEach(btn => {
    btn.addEventListener('click', () => {
      const modal = btn.closest('.modal-overlay');
      if (modal) modal.classList.remove('active');
      state.editingId = null;
    });
  });

  // Formalarni submit bo'lganda sahifa qayta yuklanishini oldini olish
  const formBindings = [
    { id: 'form-product', handler: saveProduct },
    { id: 'form-category', handler: saveCategory },
    { id: 'form-income', handler: saveIncome },
    { id: 'form-expense', handler: saveExpense }
  ];

  formBindings.forEach(({ id, handler }) => {
    const form = document.getElementById(id);
    if (form) {
      form.addEventListener('submit', (e) => {
        e.preventDefault();
        handler();
      });
    }
  });
}

// ========== HELPER FUNCTIONS ==========
function getProductStock(productId) {
  const totalIn = state.incomes
    .filter(i => i.productId === productId)
    .reduce((sum, i) => sum + Number(i.quantity || 0), 0);

  const totalOut = state.expenses
    .filter(e => e.productId === productId)
    .reduce((sum, e) => sum + Number(e.quantity || 0), 0);

  return totalIn - totalOut;
}

function getCategoryName(categoryId) {
  const cat = state.categories.find(c => c.id === categoryId);
  return cat ? cat.name : 'Nomaʼlum';
}

function getProductName(productId) {
  const prod = state.products.find(p => p.id === productId);
  return prod ? prod.name : 'Nomaʼlum';
}

function formatNumber(num) {
  return Number(num || 0).toLocaleString('uz-UZ');
}

function formatDate(dateStr) {
  if (!dateStr) return '-';
  const d = new Date(dateStr);
  if (isNaN(d.getTime())) return dateStr;
  return d.toLocaleDateString('uz-UZ', { year: 'numeric', month: '2-digit', day: '2-digit' });
}

function getTodayStr() {
  return new Date().toISOString().split('T')[0];
}

// ========== DASHBOARD ==========
function renderDashboard() {
  const totalProducts = state.products.length;

  const today = getTodayStr();
  const todayIncomes = state.incomes.filter(i => i.date === today);
  const todayExpenses = state.expenses.filter(e => e.date === today);
  const todayIncomeSum = todayIncomes.reduce((s, i) => s + (Number(i.quantity) * Number(i.price)), 0);
  const todayExpenseSum = todayExpenses.reduce((s, e) => s + (Number(e.quantity) * Number(e.price)), 0);

  let totalStockValue = 0;
  state.products.forEach(p => {
    const stock = getProductStock(p.id);
    totalStockValue += stock * Number(p.price || 0);
  });

  // Statistika kartochkalarini yangilash
  const statProducts = document.getElementById('stat-products');
  const statIncomeToday = document.getElementById('stat-income-today');
  const statExpenseToday = document.getElementById('stat-expense-today');
  const statStockValue = document.getElementById('stat-stock-value');

  if (statProducts) statProducts.textContent = formatNumber(totalProducts);
  if (statIncomeToday) statIncomeToday.textContent = formatNumber(todayIncomeSum) + " so'm";
  if (statExpenseToday) statExpenseToday.textContent = formatNumber(todayExpenseSum) + " so'm";
  if (statStockValue) statStockValue.textContent = formatNumber(totalStockValue) + " so'm";

  // Kam qolgan mahsulotlar ogohlantirishi
  renderLowStockAlerts();

  // Grafiklar
  renderDashboardCharts();

  // So'nggi amallar
  renderRecentActivity();
}

function renderLowStockAlerts() {
  const container = document.getElementById('low-stock-alerts');
  if (!container) return;

  const lowStockProducts = state.products.filter(p => {
    const stock = getProductStock(p.id);
    return stock <= Number(p.minStock || 0);
  });

  if (lowStockProducts.length === 0) {
    container.innerHTML = '';
    return;
  }

  container.innerHTML = `
    <div class="low-stock-alert">
      <div class="alert-icon"><i class="fas fa-exclamation-triangle"></i></div>
      <div>
        <strong>Ogohlantirish!</strong> ${lowStockProducts.length} ta mahsulot kam qolgan:
        ${lowStockProducts.map(p => `<span class="badge badge-danger">${p.name} (${getProductStock(p.id)} ${p.unit})</span>`).join(' ')}
      </div>
    </div>
  `;
}

function renderDashboardCharts() {
  if (typeof Chart === 'undefined') return;

  // So'nggi 7 kunlik kirim va chiqim grafigi
  const days = [];
  const incomeData = [];
  const expenseData = [];

  for (let i = 6; i >= 0; i--) {
    const d = new Date();
    d.setDate(d.getDate() - i);
    const dateStr = d.toISOString().split('T')[0];
    days.push(d.toLocaleDateString('uz-UZ', { day: '2-digit', month: 'short' }));

    const dayIncome = state.incomes
      .filter(inc => inc.date === dateStr)
      .reduce((s, inc) => s + (Number(inc.quantity) * Number(inc.price)), 0);

    const dayExpense = state.expenses
      .filter(exp => exp.date === dateStr)
      .reduce((s, exp) => s + (Number(exp.quantity) * Number(exp.price)), 0);

    incomeData.push(dayIncome);
    expenseData.push(dayExpense);
  }

  // Oldingi chiziqli grafik mavjud bo'lsa tozalash
  if (window.dashboardLineChart) {
    window.dashboardLineChart.destroy();
  }

  const ctx = document.getElementById('dashboard-line-chart');
  if (ctx) {
    window.dashboardLineChart = new Chart(ctx, {
      type: 'line',
      data: {
        labels: days,
        datasets: [
          {
            label: 'Kirim',
            data: incomeData,
            borderColor: '#2ECC71',
            backgroundColor: 'rgba(46,204,113,0.1)',
            fill: true,
            tension: 0.4,
            borderWidth: 2,
            pointRadius: 4,
            pointBackgroundColor: '#2ECC71'
          },
          {
            label: 'Chiqim',
            data: expenseData,
            borderColor: '#E74C3C',
            backgroundColor: 'rgba(231,76,60,0.1)',
            fill: true,
            tension: 0.4,
            borderWidth: 2,
            pointRadius: 4,
            pointBackgroundColor: '#E74C3C'
          }
        ]
      },
      options: {
        responsive: true,
        maintainAspectRatio: false,
        plugins: {
          legend: { labels: { color: '#e0e0e0', usePointStyle: true } }
        },
        scales: {
          x: { ticks: { color: '#888' }, grid: { color: 'rgba(255,255,255,0.05)' } },
          y: { ticks: { color: '#888' }, grid: { color: 'rgba(255,255,255,0.05)' } }
        }
      }
    });
  }

  // Kategoriya bo'yicha doiraviy grafik
  if (window.dashboardPieChart) {
    window.dashboardPieChart.destroy();
  }

  const pieCtx = document.getElementById('dashboard-pie-chart');
  if (pieCtx) {
    const catData = state.categories.map(c => ({
      name: c.name,
      count: state.products.filter(p => p.categoryId === c.id).length
    })).filter(c => c.count > 0);

    const pieColors = ['#4F8EF7', '#2ECC71', '#F1C40F', '#E74C3C', '#9B59B6', '#1ABC9C', '#E67E22', '#3498DB'];

    window.dashboardPieChart = new Chart(pieCtx, {
      type: 'doughnut',
      data: {
        labels: catData.map(c => c.name),
        datasets: [{
          data: catData.map(c => c.count),
          backgroundColor: pieColors.slice(0, catData.length),
          borderWidth: 0
        }]
      },
      options: {
        responsive: true,
        maintainAspectRatio: false,
        plugins: {
          legend: { position: 'bottom', labels: { color: '#e0e0e0', padding: 16 } }
        },
        cutout: '65%'
      }
    });
  }
}

function renderRecentActivity() {
  const container = document.getElementById('recent-activity');
  if (!container) return;

  const allOps = [
    ...state.incomes.map(i => ({ ...i, type: 'income', sortDate: i.createdAt || i.date })),
    ...state.expenses.map(e => ({ ...e, type: 'expense', sortDate: e.createdAt || e.date }))
  ].sort((a, b) => new Date(b.sortDate) - new Date(a.sortDate)).slice(0, 8);

  if (allOps.length === 0) {
    container.innerHTML = '<div class="empty-state"><i class="fas fa-inbox"></i><p>Hozircha faoliyat yo\'q</p></div>';
    return;
  }

  container.innerHTML = allOps.map(op => `
    <div style="display:flex;align-items:center;gap:12px;padding:12px 0;border-bottom:1px solid rgba(255,255,255,0.05)">
      <div class="stat-icon" style="width:36px;height:36px;border-radius:10px;display:flex;align-items:center;justify-content:center;background:${op.type === 'income' ? 'rgba(46,204,113,0.15)' : 'rgba(231,76,60,0.15)'};color:${op.type === 'income' ? '#2ECC71' : '#E74C3C'};font-size:0.9rem">
        <i class="fas fa-${op.type === 'income' ? 'arrow-down' : 'arrow-up'}"></i>
      </div>
      <div style="flex:1">
        <div style="font-weight:500;font-size:0.9rem">${getProductName(op.productId)}</div>
        <div style="font-size:0.8rem;opacity:0.5">${op.type === 'income' ? 'Kirim' : 'Chiqim'} · ${formatDate(op.date)}</div>
      </div>
      <div style="text-align:right">
        <div style="font-weight:600;color:${op.type === 'income' ? '#2ECC71' : '#E74C3C'}">${op.type === 'income' ? '+' : '-'}${formatNumber(op.quantity)}</div>
        <div style="font-size:0.8rem;opacity:0.5">${formatNumber(Number(op.quantity) * Number(op.price))} so'm</div>
      </div>
    </div>
  `).join('');
}

// ========== CATEGORIES ==========
function renderCategories() {
  const tbody = document.getElementById('categories-tbody');
  if (!tbody) return;

  if (state.categories.length === 0) {
    tbody.innerHTML = `<tr><td colspan="5" class="empty-state"><i class="fas fa-folder-open"></i><p>Kategoriyalar mavjud emas</p></td></tr>`;
    return;
  }

  tbody.innerHTML = state.categories.map((cat, index) => {
    const productCount = state.products.filter(p => p.categoryId === cat.id).length;
    return `
      <tr>
        <td>${index + 1}</td>
        <td><strong>${cat.name}</strong></td>
        <td>${cat.description || '-'}</td>
        <td><span class="badge badge-info">${productCount} ta</span></td>
        <td>
          <div class="action-btns">
            <button class="btn btn-sm btn-primary" onclick="editCategory('${cat.id}')" title="Tahrirlash"><i class="fas fa-edit"></i></button>
            <button class="btn btn-sm btn-danger" onclick="deleteCategory('${cat.id}')" title="O'chirish"><i class="fas fa-trash"></i></button>
          </div>
        </td>
      </tr>
    `;
  }).join('');
}

function openCategoryModal(editId = null) {
  state.editingId = editId;
  const modal = document.getElementById('modal-category');
  if (!modal) return;

  const title = modal.querySelector('.modal-title');
  const form = document.getElementById('form-category');
  if (form) form.reset();

  if (editId) {
    const cat = state.categories.find(c => c.id === editId);
    if (cat) {
      if (title) title.textContent = 'Kategoriyani tahrirlash';
      const nameInput = document.getElementById('cat-name');
      const descInput = document.getElementById('cat-desc');
      if (nameInput) nameInput.value = cat.name;
      if (descInput) descInput.value = cat.description || '';
    }
  } else {
    if (title) title.textContent = 'Yangi kategoriya';
  }

  openModal('modal-category');
}

function editCategory(id) {
  openCategoryModal(id);
}

function saveCategory() {
  const nameEl = document.getElementById('cat-name');
  const descEl = document.getElementById('cat-desc');

  const name = nameEl ? nameEl.value.trim() : '';
  const description = descEl ? descEl.value.trim() : '';

  if (!name) {
    showToast('Kategoriya nomini kiriting!', 'error');
    return;
  }

  if (state.editingId) {
    const idx = state.categories.findIndex(c => c.id === state.editingId);
    if (idx !== -1) {
      state.categories[idx] = { ...state.categories[idx], name, description };
      showToast('Kategoriya yangilandi!', 'success');
    }
  } else {
    state.categories.push({
      id: DB.genId(),
      name,
      description,
      createdAt: new Date().toISOString()
    });
    showToast("Kategoriya qo'shildi!", 'success');
  }

  saveState();
  closeModal('modal-category');
  renderCategories();

  // Mahsulot filteridagi kategoriya ro'yxatini ham yangilash
  updateProductCategoryFilters();
}

function deleteCategory(id) {
  const productsInCat = state.products.filter(p => p.categoryId === id).length;
  if (productsInCat > 0) {
    showToast(`Bu kategoriyada ${productsInCat} ta mahsulot bor! Avval mahsulotlarni o'chiring.`, 'error');
    return;
  }

  if (!confirm("Haqiqatan ham bu kategoriyani o'chirmoqchimisiz?")) return;

  state.categories = state.categories.filter(c => c.id !== id);
  saveState();
  showToast("Kategoriya o'chirildi!", 'success');
  renderCategories();
  updateProductCategoryFilters();
}

// ========== PRODUCTS ==========
function updateProductCategoryFilters() {
  const filterSelect = document.getElementById('product-filter-cat');
  if (!filterSelect) return;

  const currentVal = filterSelect.value;
  filterSelect.innerHTML = '<option value="">Barcha kategoriyalar</option>' +
    state.categories.map(c => `<option value="${c.id}" ${c.id === currentVal ? 'selected' : ''}>${c.name}</option>`).join('');
}

function renderProducts() {
  const tbody = document.getElementById('products-tbody');
  if (!tbody) return;

  const searchVal = document.getElementById('product-search')?.value?.toLowerCase().trim() || '';
  const filterCat = document.getElementById('product-filter-cat')?.value || '';

  // Kategoriya filter menyusi options tekshirish
  updateProductCategoryFilters();

  let filtered = state.products;
  if (searchVal) {
    filtered = filtered.filter(p => p.name.toLowerCase().includes(searchVal));
  }
  if (filterCat) {
    filtered = filtered.filter(p => p.categoryId === filterCat);
  }

  if (filtered.length === 0) {
    tbody.innerHTML = `<tr><td colspan="7" class="empty-state"><i class="fas fa-box-open"></i><p>Mahsulotlar mavjud emas</p></td></tr>`;
    return;
  }

  tbody.innerHTML = filtered.map((p, index) => {
    const stock = getProductStock(p.id);
    const isLow = stock <= Number(p.minStock || 0);
    return `
      <tr>
        <td>${index + 1}</td>
        <td><strong>${p.name}</strong></td>
        <td><span class="badge badge-info">${getCategoryName(p.categoryId)}</span></td>
        <td>${p.unit}</td>
        <td>${formatNumber(p.price)} so'm</td>
        <td><span class="${isLow ? 'stock-low' : 'stock-ok'}">${formatNumber(stock)} ${p.unit}</span></td>
        <td>
          <div class="action-btns">
            <button class="btn btn-sm btn-primary" onclick="editProduct('${p.id}')" title="Tahrirlash"><i class="fas fa-edit"></i></button>
            <button class="btn btn-sm btn-danger" onclick="deleteProduct('${p.id}')" title="O'chirish"><i class="fas fa-trash"></i></button>
          </div>
        </td>
      </tr>
    `;
  }).join('');
}

function openProductModal(editId = null) {
  state.editingId = editId;
  const modal = document.getElementById('modal-product');
  if (!modal) return;

  const title = modal.querySelector('.modal-title');
  const form = document.getElementById('form-product');
  if (form) form.reset();

  // Kategoriya selectini to'ldirish
  const catSelect = document.getElementById('prod-category');
  if (catSelect) {
    catSelect.innerHTML = '<option value="">Kategoriya tanlang</option>' +
      state.categories.map(c => `<option value="${c.id}">${c.name}</option>`).join('');
  }

  if (editId) {
    const p = state.products.find(pr => pr.id === editId);
    if (p) {
      if (title) title.textContent = 'Mahsulotni tahrirlash';
      document.getElementById('prod-name').value = p.name;
      if (catSelect) catSelect.value = p.categoryId;
      document.getElementById('prod-unit').value = p.unit;
      document.getElementById('prod-price').value = p.price;
      document.getElementById('prod-min-stock').value = p.minStock || 0;
    }
  } else {
    if (title) title.textContent = 'Yangi mahsulot';
  }

  openModal('modal-product');
}

function editProduct(id) {
  openProductModal(id);
}

function saveProduct() {
  const name = document.getElementById('prod-name')?.value.trim();
  const categoryId = document.getElementById('prod-category')?.value;
  const unit = document.getElementById('prod-unit')?.value.trim();
  const price = document.getElementById('prod-price')?.value;
  const minStock = document.getElementById('prod-min-stock')?.value || 0;

  if (!name || !categoryId || !unit || !price) {
    showToast("Barcha majburiy maydonlarni to'ldiring!", 'error');
    return;
  }

  if (state.editingId) {
    const idx = state.products.findIndex(p => p.id === state.editingId);
    if (idx !== -1) {
      state.products[idx] = {
        ...state.products[idx],
        name,
        categoryId,
        unit,
        price: Number(price),
        minStock: Number(minStock)
      };
      showToast('Mahsulot yangilandi!', 'success');
    }
  } else {
    state.products.push({
      id: DB.genId(),
      name,
      categoryId,
      unit,
      price: Number(price),
      minStock: Number(minStock),
      createdAt: new Date().toISOString()
    });
    showToast("Mahsulot qo'shildi!", 'success');
  }

  saveState();
  closeModal('modal-product');
  renderProducts();
}

function deleteProduct(id) {
  const hasIncomes = state.incomes.some(i => i.productId === id);
  const hasExpenses = state.expenses.some(e => e.productId === id);

  if (hasIncomes || hasExpenses) {
    showToast("Bu mahsulot bilan bog'liq kirim/chiqim operatsiyalari bor! Uni o'chirib bo'lmaydi.", 'error');
    return;
  }

  if (!confirm("Haqiqatan ham bu mahsulotni o'chirmoqchimisiz?")) return;

  state.products = state.products.filter(p => p.id !== id);
  saveState();
  showToast("Mahsulot o'chirildi!", 'success');
  renderProducts();
}

// ========== INCOMES (KIRIM) ==========
function renderIncomes() {
  const tbody = document.getElementById('incomes-tbody');
  if (!tbody) return;

  const searchVal = document.getElementById('income-search')?.value?.toLowerCase().trim() || '';

  let filtered = [...state.incomes].sort((a, b) => new Date(b.createdAt || b.date) - new Date(a.createdAt || a.date));

  if (searchVal) {
    filtered = filtered.filter(i => {
      const pName = getProductName(i.productId).toLowerCase();
      const supplier = (i.supplier || '').toLowerCase();
      return pName.includes(searchVal) || supplier.includes(searchVal);
    });
  }

  if (filtered.length === 0) {
    tbody.innerHTML = `<tr><td colspan="8" class="empty-state"><i class="fas fa-inbox"></i><p>Kirim operatsiyalari mavjud emas</p></td></tr>`;
    return;
  }

  tbody.innerHTML = filtered.map((inc, index) => `
    <tr>
      <td>${index + 1}</td>
      <td><strong>${getProductName(inc.productId)}</strong></td>
      <td>${formatNumber(inc.quantity)}</td>
      <td>${formatNumber(inc.price)} so'm</td>
      <td>${formatNumber(Number(inc.quantity) * Number(inc.price))} so'm</td>
      <td>${inc.supplier || '-'}</td>
      <td>${formatDate(inc.date)}</td>
      <td>
        <div class="action-btns">
          <button class="btn btn-sm btn-danger" onclick="deleteIncome('${inc.id}')" title="O'chirish"><i class="fas fa-trash"></i></button>
        </div>
      </td>
    </tr>
  `).join('');
}

function openIncomeModal() {
  const form = document.getElementById('form-income');
  if (form) form.reset();

  const prodSelect = document.getElementById('inc-product');
  if (prodSelect) {
    prodSelect.innerHTML = '<option value="">Mahsulot tanlang</option>' +
      state.products.map(p => `<option value="${p.id}">${p.name} (${p.unit})</option>`).join('');
  }

  const dateInput = document.getElementById('inc-date');
  if (dateInput) dateInput.value = getTodayStr();

  openModal('modal-income');
}

function saveIncome() {
  const productId = document.getElementById('inc-product')?.value;
  const quantity = document.getElementById('inc-quantity')?.value;
  const price = document.getElementById('inc-price')?.value;
  const supplier = document.getElementById('inc-supplier')?.value.trim() || '';
  const date = document.getElementById('inc-date')?.value;
  const note = document.getElementById('inc-note')?.value.trim() || '';

  if (!productId || !quantity || !price || !date) {
    showToast("Barcha majburiy maydonlarni to'ldiring!", 'error');
    return;
  }

  state.incomes.push({
    id: DB.genId(),
    productId,
    quantity: Number(quantity),
    price: Number(price),
    supplier,
    date,
    note,
    createdAt: new Date().toISOString()
  });

  saveState();
  closeModal('modal-income');
  showToast("Kirim muvaffaqiyatli qo'shildi!", 'success');
  renderIncomes();
}

function deleteIncome(id) {
  if (!confirm("Haqiqatan ham bu kirim operatsiyasini o'chirmoqchimisiz?")) return;

  state.incomes = state.incomes.filter(i => i.id !== id);
  saveState();
  showToast("Kirim o'chirildi!", 'success');
  renderIncomes();
}

// ========== EXPENSES (CHIQIM) ==========
function renderExpenses() {
  const tbody = document.getElementById('expenses-tbody');
  if (!tbody) return;

  const searchVal = document.getElementById('expense-search')?.value?.toLowerCase().trim() || '';

  let filtered = [...state.expenses].sort((a, b) => new Date(b.createdAt || b.date) - new Date(a.createdAt || a.date));

  if (searchVal) {
    filtered = filtered.filter(e => {
      const pName = getProductName(e.productId).toLowerCase();
      const customer = (e.customer || '').toLowerCase();
      return pName.includes(searchVal) || customer.includes(searchVal);
    });
  }

  if (filtered.length === 0) {
    tbody.innerHTML = `<tr><td colspan="8" class="empty-state"><i class="fas fa-inbox"></i><p>Chiqim operatsiyalari mavjud emas</p></td></tr>`;
    return;
  }

  tbody.innerHTML = filtered.map((exp, index) => `
    <tr>
      <td>${index + 1}</td>
      <td><strong>${getProductName(exp.productId)}</strong></td>
      <td>${formatNumber(exp.quantity)}</td>
      <td>${formatNumber(exp.price)} so'm</td>
      <td>${formatNumber(Number(exp.quantity) * Number(exp.price))} so'm</td>
      <td>${exp.customer || '-'}</td>
      <td>${formatDate(exp.date)}</td>
      <td>
        <div class="action-btns">
          <button class="btn btn-sm btn-danger" onclick="deleteExpense('${exp.id}')" title="O'chirish"><i class="fas fa-trash"></i></button>
        </div>
      </td>
    </tr>
  `).join('');
}

function openExpenseModal() {
  const form = document.getElementById('form-expense');
  if (form) form.reset();

  const prodSelect = document.getElementById('exp-product');
  if (prodSelect) {
    prodSelect.innerHTML = '<option value="">Mahsulot tanlang</option>' +
      state.products.map(p => {
        const stock = getProductStock(p.id);
        return `<option value="${p.id}">${p.name} (Qoldiq: ${stock} ${p.unit})</option>`;
      }).join('');
  }

  const dateInput = document.getElementById('exp-date');
  if (dateInput) dateInput.value = getTodayStr();

  openModal('modal-expense');
}

function saveExpense() {
  const productId = document.getElementById('exp-product')?.value;
  const quantity = document.getElementById('exp-quantity')?.value;
  const price = document.getElementById('exp-price')?.value;
  const customer = document.getElementById('exp-customer')?.value.trim() || '';
  const date = document.getElementById('exp-date')?.value;
  const note = document.getElementById('exp-note')?.value.trim() || '';

  if (!productId || !quantity || !price || !date) {
    showToast("Barcha majburiy maydonlarni to'ldiring!", 'error');
    return;
  }

  // Ombor qoldig'ini tekshirish
  const currentStock = getProductStock(productId);
  if (Number(quantity) > currentStock) {
    showToast(`Yetarli qoldiq yo'q! Joriy qoldiq: ${currentStock}`, 'error');
    return;
  }

  state.expenses.push({
    id: DB.genId(),
    productId,
    quantity: Number(quantity),
    price: Number(price),
    customer,
    date,
    note,
    createdAt: new Date().toISOString()
  });

  saveState();
  closeModal('modal-expense');
  showToast("Chiqim muvaffaqiyatli qo'shildi!", 'success');
  renderExpenses();
}

function deleteExpense(id) {
  if (!confirm("Haqiqatan ham bu chiqim operatsiyasini o'chirmoqchimisiz?")) return;

  state.expenses = state.expenses.filter(e => e.id !== id);
  saveState();
  showToast("Chiqim o'chirildi!", 'success');
  renderExpenses();
}

// ========== STOCK (QOLDIQ) ==========
function renderStock() {
  const tbody = document.getElementById('stock-tbody');
  if (!tbody) return;

  const searchVal = document.getElementById('stock-search')?.value?.toLowerCase().trim() || '';

  let stockData = state.products.map(p => {
    const stock = getProductStock(p.id);
    return { ...p, stock, isLow: stock <= Number(p.minStock || 0) };
  });

  if (searchVal) {
    stockData = stockData.filter(p => p.name.toLowerCase().includes(searchVal));
  }

  if (stockData.length === 0) {
    tbody.innerHTML = `<tr><td colspan="6" class="empty-state"><i class="fas fa-warehouse"></i><p>Mahsulotlar mavjud emas</p></td></tr>`;
    return;
  }

  tbody.innerHTML = stockData.map((p, index) => `
    <tr>
      <td>${index + 1}</td>
      <td><strong>${p.name}</strong></td>
      <td><span class="badge badge-info">${getCategoryName(p.categoryId)}</span></td>
      <td>${p.unit}</td>
      <td><span class="${p.isLow ? 'stock-low' : 'stock-ok'}">${formatNumber(p.stock)} ${p.unit}</span></td>
      <td>
        ${p.isLow ? '<span class="badge badge-danger"><i class="fas fa-exclamation-triangle"></i> Kam</span>' : '<span class="badge badge-success"><i class="fas fa-check"></i> Yetarli</span>'}
      </td>
    </tr>
  `).join('');
}

function exportStockCSV() {
  let csv = 'No,Mahsulot,Kategoriya,Birlik,Qoldiq,Holat\n';
  state.products.forEach((p, i) => {
    const stock = getProductStock(p.id);
    const isLow = stock <= Number(p.minStock || 0);
    const cleanName = (p.name || '').replace(/"/g, '""');
    const cleanCat = getCategoryName(p.categoryId).replace(/"/g, '""');
    csv += `${i + 1},"${cleanName}","${cleanCat}","${p.unit}",${stock},${isLow ? 'Kam' : 'Yetarli'}\n`;
  });

  // UTF-8 BOM qo'shish (Excelda to'g'ri ko'rinishi uchun)
  const blob = new Blob(['\uFEFF' + csv], { type: 'text/csv;charset=utf-8;' });
  const link = document.createElement('a');
  link.href = URL.createObjectURL(blob);
  link.download = `ombor_qoldiq_${getTodayStr()}.csv`;
  link.click();
  showToast('CSV fayl muvaffaqiyatli yuklandi!', 'success');
}

// ========== REPORTS (HISOBOTLAR) ==========
function renderReports() {
  const dateFromEl = document.getElementById('report-date-from');
  const dateToEl = document.getElementById('report-date-to');

  if (dateFromEl && !dateFromEl.value) {
    const d = new Date();
    d.setMonth(d.getMonth() - 1);
    dateFromEl.value = d.toISOString().split('T')[0];
  }
  if (dateToEl && !dateToEl.value) {
    dateToEl.value = getTodayStr();
  }

  renderReportSummary();
  renderReportCharts();
}

function renderReportSummary() {
  const dateFrom = document.getElementById('report-date-from')?.value || '';
  const dateTo = document.getElementById('report-date-to')?.value || '';

  const filteredIncomes = state.incomes.filter(i => (!dateFrom || i.date >= dateFrom) && (!dateTo || i.date <= dateTo));
  const filteredExpenses = state.expenses.filter(e => (!dateFrom || e.date >= dateFrom) && (!dateTo || e.date <= dateTo));

  const totalIncome = filteredIncomes.reduce((s, i) => s + (Number(i.quantity) * Number(i.price)), 0);
  const totalExpense = filteredExpenses.reduce((s, e) => s + (Number(e.quantity) * Number(e.price)), 0);
  const totalIncomeQty = filteredIncomes.reduce((s, i) => s + Number(i.quantity), 0);
  const totalExpenseQty = filteredExpenses.reduce((s, e) => s + Number(e.quantity), 0);

  const elTotalIncome = document.getElementById('report-total-income');
  const elTotalExpense = document.getElementById('report-total-expense');
  const elTotalIncomeQty = document.getElementById('report-total-income-qty');
  const elTotalExpenseQty = document.getElementById('report-total-expense-qty');
  const elBalance = document.getElementById('report-balance');

  if (elTotalIncome) elTotalIncome.textContent = formatNumber(totalIncome) + " so'm";
  if (elTotalExpense) elTotalExpense.textContent = formatNumber(totalExpense) + " so'm";
  if (elTotalIncomeQty) elTotalIncomeQty.textContent = formatNumber(totalIncomeQty) + ' ta';
  if (elTotalExpenseQty) elTotalExpenseQty.textContent = formatNumber(totalExpenseQty) + ' ta';
  if (elBalance) elBalance.textContent = formatNumber(totalIncome - totalExpense) + " so'm";
}

function renderReportCharts() {
  if (typeof Chart === 'undefined') return;

  const dateFrom = document.getElementById('report-date-from')?.value || '';
  const dateTo = document.getElementById('report-date-to')?.value || '';

  // Bar chart - oylik kirim/chiqim
  if (window.reportBarChart) {
    window.reportBarChart.destroy();
  }

  const barCtx = document.getElementById('report-bar-chart');
  if (barCtx) {
    const months = {};
    const start = dateFrom ? new Date(dateFrom) : new Date(Date.now() - 30 * 86400000);
    const end = dateTo ? new Date(dateTo) : new Date();

    let d = new Date(start.getFullYear(), start.getMonth(), 1);
    while (d <= end) {
      const key = d.toISOString().slice(0, 7);
      months[key] = { income: 0, expense: 0 };
      d.setMonth(d.getMonth() + 1);
    }

    state.incomes
      .filter(i => (!dateFrom || i.date >= dateFrom) && (!dateTo || i.date <= dateTo))
      .forEach(i => {
        const key = i.date ? i.date.slice(0, 7) : '';
        if (months[key]) months[key].income += Number(i.quantity) * Number(i.price);
      });

    state.expenses
      .filter(e => (!dateFrom || e.date >= dateFrom) && (!dateTo || e.date <= dateTo))
      .forEach(e => {
        const key = e.date ? e.date.slice(0, 7) : '';
        if (months[key]) months[key].expense += Number(e.quantity) * Number(e.price);
      });

    const monthNames = ['Yan', 'Fev', 'Mar', 'Apr', 'May', 'Iyun', 'Iyul', 'Avg', 'Sen', 'Okt', 'Noy', 'Dek'];
    const labels = Object.keys(months).map(k => {
      const [y, m] = k.split('-');
      return (monthNames[parseInt(m, 10) - 1] || m) + ' ' + y;
    });

    window.reportBarChart = new Chart(barCtx, {
      type: 'bar',
      data: {
        labels,
        datasets: [
          {
            label: 'Kirim',
            data: Object.values(months).map(m => m.income),
            backgroundColor: 'rgba(46,204,113,0.7)',
            borderRadius: 6
          },
          {
            label: 'Chiqim',
            data: Object.values(months).map(m => m.expense),
            backgroundColor: 'rgba(231,76,60,0.7)',
            borderRadius: 6
          }
        ]
      },
      options: {
        responsive: true,
        maintainAspectRatio: false,
        plugins: {
          legend: { labels: { color: '#e0e0e0' } }
        },
        scales: {
          x: { ticks: { color: '#888' }, grid: { color: 'rgba(255,255,255,0.05)' } },
          y: { ticks: { color: '#888' }, grid: { color: 'rgba(255,255,255,0.05)' } }
        }
      }
    });
  }

  // Pie chart - kategoriyalar bo'yicha chiqim
  if (window.reportPieChart) {
    window.reportPieChart.destroy();
  }

  const pieCtx = document.getElementById('report-pie-chart');
  if (pieCtx) {
    const catExpenses = {};
    state.expenses
      .filter(e => (!dateFrom || e.date >= dateFrom) && (!dateTo || e.date <= dateTo))
      .forEach(e => {
        const p = state.products.find(pr => pr.id === e.productId);
        if (p) {
          const catName = getCategoryName(p.categoryId);
          catExpenses[catName] = (catExpenses[catName] || 0) + (Number(e.quantity) * Number(e.price));
        }
      });

    const pieColors = ['#4F8EF7', '#2ECC71', '#F1C40F', '#E74C3C', '#9B59B6', '#1ABC9C', '#E67E22', '#3498DB'];
    const labels = Object.keys(catExpenses);
    const dataVals = Object.values(catExpenses);

    window.reportPieChart = new Chart(pieCtx, {
      type: 'doughnut',
      data: {
        labels: labels.length > 0 ? labels : ['Chiqim yo\'q'],
        datasets: [{
          data: dataVals.length > 0 ? dataVals : [1],
          backgroundColor: dataVals.length > 0 ? pieColors.slice(0, labels.length) : ['rgba(255,255,255,0.1)'],
          borderWidth: 0
        }]
      },
      options: {
        responsive: true,
        maintainAspectRatio: false,
        plugins: {
          legend: { position: 'bottom', labels: { color: '#e0e0e0', padding: 12 } }
        },
        cutout: '65%'
      }
    });
  }
}

function filterReports() {
  renderReportSummary();
  renderReportCharts();
}

// ========== SEARCH & FILTER HANDLERS ==========
function initSearchFilters() {
  // Mahsulot qidiruv va filter
  document.getElementById('product-search')?.addEventListener('input', renderProducts);
  document.getElementById('product-filter-cat')?.addEventListener('change', renderProducts);

  // Kirim qidiruv
  document.getElementById('income-search')?.addEventListener('input', renderIncomes);

  // Chiqim qidiruv
  document.getElementById('expense-search')?.addEventListener('input', renderExpenses);

  // Qoldiq qidiruv
  document.getElementById('stock-search')?.addEventListener('input', renderStock);

  // Hisobot filter sanalari
  document.getElementById('report-date-from')?.addEventListener('change', filterReports);
  document.getElementById('report-date-to')?.addEventListener('change', filterReports);
}

// ========== MOBILE MENU ==========
function toggleSidebar() {
  const sidebar = document.querySelector('.sidebar');
  if (sidebar) {
    sidebar.classList.toggle('open');
  }
}

// ========== SAMPLE DATA ==========
function loadSampleData() {
  // Agar ma'lumotlar avvaldan bo'lsa, qayta yuklamaymiz
  if (state.categories.length > 0 || state.products.length > 0) return;

  state.categories = [
    { id: 'cat1', name: 'Oziq-ovqat', description: 'Oziq-ovqat mahsulotlari', createdAt: new Date().toISOString() },
    { id: 'cat2', name: 'Ichimliklar', description: 'Ichimlik turlari', createdAt: new Date().toISOString() },
    { id: 'cat3', name: 'Maishiy texnika', description: 'Elektronika va maishiy texnika', createdAt: new Date().toISOString() },
    { id: 'cat4', name: 'Kiyim-kechak', description: 'Kiyim va poyabzallar', createdAt: new Date().toISOString() }
  ];

  state.products = [
    { id: 'p1', name: 'Guruch', categoryId: 'cat1', unit: 'kg', price: 15000, minStock: 50, createdAt: new Date().toISOString() },
    { id: 'p2', name: 'Shakar', categoryId: 'cat1', unit: 'kg', price: 12000, minStock: 30, createdAt: new Date().toISOString() },
    { id: 'p3', name: 'Coca-Cola 1L', categoryId: 'cat2', unit: 'dona', price: 8000, minStock: 20, createdAt: new Date().toISOString() },
    { id: 'p4', name: 'Televizor Samsung', categoryId: 'cat3', unit: 'dona', price: 5500000, minStock: 3, createdAt: new Date().toISOString() },
    { id: 'p5', name: 'Futbolka', categoryId: 'cat4', unit: 'dona', price: 65000, minStock: 10, createdAt: new Date().toISOString() }
  ];

  const today = getTodayStr();
  const yesterday = new Date(Date.now() - 86400000).toISOString().split('T')[0];
  const twoDaysAgo = new Date(Date.now() - 172800000).toISOString().split('T')[0];
  const threeDaysAgo = new Date(Date.now() - 259200000).toISOString().split('T')[0];

  state.incomes = [
    { id: 'i1', productId: 'p1', quantity: 200, price: 14000, supplier: 'Agro Supply', date: threeDaysAgo, note: 'Ulgurji kirim', createdAt: new Date(Date.now() - 259200000).toISOString() },
    { id: 'i2', productId: 'p2', quantity: 100, price: 11000, supplier: 'SugarTrade', date: twoDaysAgo, note: '', createdAt: new Date(Date.now() - 172800000).toISOString() },
    { id: 'i3', productId: 'p3', quantity: 60, price: 7500, supplier: 'Coca-Cola Dist', date: yesterday, note: 'Yangi partiya', createdAt: new Date(Date.now() - 86400000).toISOString() },
    { id: 'i4', productId: 'p4', quantity: 10, price: 5000000, supplier: 'Samsung Uz', date: today, note: '', createdAt: new Date().toISOString() },
    { id: 'i5', productId: 'p5', quantity: 50, price: 55000, supplier: 'Tekstil Fabrika', date: today, note: '', createdAt: new Date().toISOString() }
  ];

  state.expenses = [
    { id: 'e1', productId: 'p1', quantity: 150, price: 15000, customer: 'Supermarket Alfa', date: twoDaysAgo, note: '', createdAt: new Date(Date.now() - 172800000).toISOString() },
    { id: 'e2', productId: 'p2', quantity: 80, price: 12000, customer: 'Minimarket Beta', date: yesterday, note: '', createdAt: new Date(Date.now() - 86400000).toISOString() },
    { id: 'e3', productId: 'p3', quantity: 45, price: 8000, customer: "Do'kon Gamma", date: today, note: 'Chegirmali', createdAt: new Date().toISOString() },
    { id: 'e4', productId: 'p4', quantity: 8, price: 5500000, customer: 'Texnomart', date: today, note: '', createdAt: new Date().toISOString() }
  ];

  saveState();
}

// ========== INITIALIZATION ==========
document.addEventListener('DOMContentLoaded', () => {
  loadSampleData();
  initNavigation();
  initModals();
  initSearchFilters();
  navigateTo('dashboard');
});

// ========== GLOBAL EXPOSURE FOR INLINE HTML HANDLERS ==========
window.navigateTo = navigateTo;
window.renderSection = renderSection;
window.openModal = openModal;
window.closeModal = closeModal;
window.showToast = showToast;
window.toggleSidebar = toggleSidebar;
window.openProductModal = openProductModal;
window.editProduct = editProduct;
window.saveProduct = saveProduct;
window.deleteProduct = deleteProduct;
window.openCategoryModal = openCategoryModal;
window.editCategory = editCategory;
window.saveCategory = saveCategory;
window.deleteCategory = deleteCategory;
window.openIncomeModal = openIncomeModal;
window.saveIncome = saveIncome;
window.deleteIncome = deleteIncome;
window.openExpenseModal = openExpenseModal;
window.saveExpense = saveExpense;
window.deleteExpense = deleteExpense;
window.exportStockCSV = exportStockCSV;
window.filterReports = filterReports;
