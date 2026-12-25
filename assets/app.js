(() => {
  'use strict';

  const DEFAULT_CATEGORIES = [
    'All',
    'DevOps Utility',
    'Chrome Extension',
    'Web App',
    'Scripts',
    'PDF & Notes',
    'Cheatsheet'
  ];
  const DEFAULT_CONFIG = {
    brandName: 'DevOpsVaultX Marketplace',
    tagline: 'Official DevOpsVaultX showcase — tools, scripts, PDFs, notes, and cheatsheets. Click any card to order directly.',
    whatsappNumber: '91XXXXXXXXXX',
    email: 'support@devopsvaultx.com'
  };

  const state = {
    config: { ...DEFAULT_CONFIG },
    categories: [...DEFAULT_CATEGORIES],
    products: [],
    selectedCategory: 'All',
    searchQuery: ''
  };

  const dom = {
    brandName: document.getElementById('brand-name'),
    brandTagline: document.getElementById('brand-tagline'),
    headerWhatsapp: document.getElementById('header-whatsapp'),
    headerEmail: document.getElementById('header-email'),
    fallbackEmail: document.getElementById('fallback-email'),
    searchInput: document.getElementById('search-input'),
    categoryFilters: document.getElementById('category-filters'),
    resultsCount: document.getElementById('results-count'),
    productGrid: document.getElementById('product-grid'),
    emptyState: document.getElementById('empty-state'),
    errorState: document.getElementById('error-state'),
    errorMessage: document.getElementById('error-message'),
    resetFiltersBtn: document.getElementById('reset-filters-btn'),
    retryBtn: document.getElementById('retry-btn'),
    footerYear: document.getElementById('footer-year')
  };

  if (dom.footerYear) {
    dom.footerYear.textContent = String(new Date().getFullYear());
  }

  function sanitizePhone(phone) {
    return String(phone || '').replace(/[^\d]/g, '') || '91XXXXXXXXXX';
  }

  function getBadgeClasses(badge) {
    const normalized = String(badge || '').toLowerCase();
    if (normalized === 'popular') {
      return 'border-amber-500/30 bg-amber-500/10 text-amber-300';
    }
    if (normalized === 'new') {
      return 'border-emerald-500/30 bg-emerald-500/10 text-emerald-300';
    }
    return 'border-indigo-500/30 bg-indigo-500/10 text-indigo-300';
  }

  function buildWhatsAppUrl(product) {
    const number = sanitizePhone(state.config.whatsappNumber);
    const text = `Hi ${state.config.brandName}, I want to buy "${product.title}" (${product.price} - ${product.billing}). Please share payment and delivery/download details.`;
    return `https://wa.me/${number}?text=${encodeURIComponent(text)}`;
  }

  function buildEmailUrl(product) {
    const email = state.config.email || DEFAULT_CONFIG.email;
    const subject = `Inquiry: ${product.title} (${product.price} - ${product.billing})`;
    const body = `Hello ${state.config.brandName} Team,\n\nI would like to inquire about "${product.title}" listed at ${product.price} (${product.billing}).\n\nPlease let me know the next steps.\n\nThanks,`;
    return `mailto:${email}?subject=${encodeURIComponent(subject)}&body=${encodeURIComponent(body)}`;
  }

  function applyConfig(config) {
    state.config = { ...DEFAULT_CONFIG, ...(config || {}) };
    document.title = state.config.brandName;
    if (dom.brandName) dom.brandName.textContent = state.config.brandName;
    if (dom.brandTagline) dom.brandTagline.textContent = state.config.tagline;

    const cleanPhone = sanitizePhone(state.config.whatsappNumber);
    if (dom.headerWhatsapp) {
      dom.headerWhatsapp.href = `https://wa.me/${cleanPhone}?text=${encodeURIComponent(`Hi ${state.config.brandName}, I have a question about your software catalog.`)}`;
    }
    const mailHref = `mailto:${state.config.email}?subject=${encodeURIComponent(`${state.config.brandName} Support Inquiry`)}`;
    if (dom.headerEmail) dom.headerEmail.href = mailHref;
    if (dom.fallbackEmail) dom.fallbackEmail.href = mailHref;
  }

  function renderCategoryPills() {
    dom.categoryFilters.innerHTML = '';
    state.categories.forEach((category) => {
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.textContent = category;
      btn.setAttribute('role', 'tab');
      const isActive = state.selectedCategory === category;
      btn.setAttribute('aria-selected', String(isActive));
      btn.className = isActive
        ? 'rounded-full bg-cyan-500 px-3.5 py-1.5 text-xs font-semibold text-slate-950 shadow-sm shadow-cyan-500/30 transition'
        : 'rounded-full border border-slate-800 bg-surface-900 px-3.5 py-1.5 text-xs font-medium text-slate-300 hover:border-slate-700 hover:text-white transition';

      btn.addEventListener('click', () => {
        state.selectedCategory = category;
        renderCategoryPills();
        renderProducts();
      });

      dom.categoryFilters.appendChild(btn);
    });
  }

  function createCheckIcon() {
    const svg = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
    svg.setAttribute('class', 'mt-0.5 h-4 w-4 shrink-0 text-cyan-400');
    svg.setAttribute('fill', 'none');
    svg.setAttribute('viewBox', '0 0 24 24');
    svg.setAttribute('stroke', 'currentColor');
    svg.setAttribute('stroke-width', '2.5');
    svg.setAttribute('aria-hidden', 'true');

    const path = document.createElementNS('http://www.w3.org/2000/svg', 'path');
    path.setAttribute('stroke-linecap', 'round');
    path.setAttribute('stroke-linejoin', 'round');
    path.setAttribute('d', 'M5 13l4 4L19 7');
    svg.appendChild(path);
    return svg;
  }

  function createProductCard(product) {
    const card = document.createElement('article');
    card.className = 'flex flex-col justify-between rounded-2xl border border-slate-800/90 bg-surface-900/90 p-6 shadow-lg shadow-black/20 transition hover:border-cyan-500/40 hover:bg-surface-900';

    const top = document.createElement('div');

    // Category + Badge row
    const metaRow = document.createElement('div');
    metaRow.className = 'mb-4 flex items-center justify-between gap-2';

    const categorySpan = document.createElement('span');
    categorySpan.className = 'rounded-md border border-slate-700/80 bg-surface-850 px-2.5 py-1 text-[11px] font-medium text-slate-300';
    categorySpan.textContent = product.category || 'Software';
    metaRow.appendChild(categorySpan);

    if (product.badge) {
      const badgeSpan = document.createElement('span');
      badgeSpan.className = `rounded-full border px-2.5 py-0.5 text-[11px] font-semibold ${getBadgeClasses(product.badge)}`;
      badgeSpan.textContent = product.badge;
      metaRow.appendChild(badgeSpan);
    }

    top.appendChild(metaRow);

    // Title & Description
    const title = document.createElement('h2');
    title.className = 'text-xl font-bold tracking-tight text-white';
    title.textContent = product.title || 'Untitled Product';
    top.appendChild(title);

    const desc = document.createElement('p');
    desc.className = 'mt-2 text-sm leading-relaxed text-slate-400';
    desc.textContent = product.description || '';
    top.appendChild(desc);

    // Price & Billing
    const priceBox = document.createElement('div');
    priceBox.className = 'mt-5 flex items-baseline gap-2 border-y border-slate-800/80 py-3.5';

    const price = document.createElement('span');
    price.className = 'text-2xl font-extrabold text-white';
    price.textContent = product.price || '';
    priceBox.appendChild(price);

    const billing = document.createElement('span');
    billing.className = 'text-xs font-medium uppercase tracking-wider text-slate-400';
    billing.textContent = `/ ${product.billing || 'One-time'}`;
    priceBox.appendChild(billing);

    top.appendChild(priceBox);

    // Feature Checklist
    const features = Array.isArray(product.features) ? product.features : [];
    if (features.length > 0) {
      const ul = document.createElement('ul');
      ul.className = 'mt-5 space-y-2.5 text-sm text-slate-300';
      features.forEach((feat) => {
        const li = document.createElement('li');
        li.className = 'flex items-start gap-2.5';
        li.appendChild(createCheckIcon());
        const text = document.createElement('span');
        text.textContent = feat;
        li.appendChild(text);
        ul.appendChild(li);
      });
      top.appendChild(ul);
    }

    card.appendChild(top);

    // CTAs
    const actions = document.createElement('div');
    actions.className = 'mt-7 flex flex-col gap-2.5 sm:flex-row';

    const waBtn = document.createElement('a');
    waBtn.href = buildWhatsAppUrl(product);
    waBtn.target = '_blank';
    waBtn.rel = 'noopener noreferrer';
    waBtn.className = 'inline-flex flex-1 items-center justify-center gap-2 rounded-xl bg-emerald-600 px-4 py-2.5 text-sm font-semibold text-white shadow-sm shadow-emerald-600/20 transition hover:bg-emerald-500 focus:outline-none focus:ring-2 focus:ring-emerald-400/60';
    waBtn.textContent = 'Buy via WhatsApp';

    const mailBtn = document.createElement('a');
    mailBtn.href = buildEmailUrl(product);
    mailBtn.className = 'inline-flex flex-1 items-center justify-center gap-2 rounded-xl border border-slate-700 bg-surface-850 px-4 py-2.5 text-sm font-medium text-slate-200 transition hover:border-cyan-500/50 hover:text-cyan-300 focus:outline-none focus:ring-2 focus:ring-cyan-500/40';
    mailBtn.textContent = 'Inquire via Email';

    actions.appendChild(waBtn);
    actions.appendChild(mailBtn);
    card.appendChild(actions);

    return card;
  }

  function renderProducts() {
    const query = state.searchQuery.trim().toLowerCase();
    const filtered = state.products.filter((product) => {
      const matchesCategory =
        state.selectedCategory === 'All' || product.category === state.selectedCategory;
      if (!matchesCategory) return false;
      if (!query) return true;

      const haystack = [
        product.title,
        product.description,
        product.category,
        product.badge,
        ...(Array.isArray(product.features) ? product.features : [])
      ]
        .join(' ')
        .toLowerCase();
      return haystack.includes(query);
    });

    dom.productGrid.innerHTML = '';
    dom.errorState.classList.add('hidden');

    if (filtered.length === 0) {
      dom.emptyState.classList.remove('hidden');
      dom.resultsCount.textContent = '0 products shown';
      return;
    }

    dom.emptyState.classList.add('hidden');
    dom.resultsCount.textContent = `Showing ${filtered.length} of ${state.products.length} software listings`;

    filtered.forEach((product) => {
      dom.productGrid.appendChild(createProductCard(product));
    });
  }

  function showError(message) {
    dom.productGrid.innerHTML = '';
    dom.emptyState.classList.add('hidden');
    dom.errorState.classList.remove('hidden');
    dom.resultsCount.textContent = 'Catalog unavailable';
    if (message && dom.errorMessage) {
      dom.errorMessage.textContent = message;
    }
  }

  async function loadCatalog() {
    dom.errorState.classList.add('hidden');
    dom.resultsCount.textContent = 'Loading catalog...';

    try {
      const response = await fetch('./data/products.json', { cache: 'no-store' });
      if (!response.ok) {
        throw new Error(`HTTP ${response.status} while loading data/products.json`);
      }
      const data = await response.json();
      if (!data || !Array.isArray(data.products)) {
        throw new Error('Invalid catalog format: expected a "products" array.');
      }

      applyConfig(data.config);
      state.categories =
        Array.isArray(data.categories) && data.categories.length > 0
          ? data.categories
          : [...DEFAULT_CATEGORIES];
      state.products = data.products;

      renderCategoryPills();
      renderProducts();
    } catch (err) {
      showError(
        `Could not load data/products.json (${err instanceof Error ? err.message : 'Unknown error'}). Please retry or contact support directly.`
      );
    }
  }

  if (dom.searchInput) {
    dom.searchInput.addEventListener('input', (event) => {
      state.searchQuery = event.target.value;
      renderProducts();
    });
  }

  if (dom.resetFiltersBtn) {
    dom.resetFiltersBtn.addEventListener('click', () => {
      state.selectedCategory = 'All';
      state.searchQuery = '';
      if (dom.searchInput) dom.searchInput.value = '';
      renderCategoryPills();
      renderProducts();
    });
  }

  if (dom.retryBtn) {
    dom.retryBtn.addEventListener('click', loadCatalog);
  }

  loadCatalog();
})();
