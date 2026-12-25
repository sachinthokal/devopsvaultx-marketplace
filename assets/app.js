(() => {
  'use strict';

  const NEW_BADGE_DAYS = 15;
  const MS_PER_DAY = 24 * 60 * 60 * 1000;
  const PAGE_SIZE = 8;

  const IS_DEBUG =
    window.location.hostname === 'localhost' ||
    window.location.hostname === '127.0.0.1' ||
    new URLSearchParams(window.location.search).get('debug') === '1';

  function sanitizeLogValue(value) {
    if (value instanceof Error) {
      return sanitizeLogValue(value.message);
    }
    if (typeof value === 'number' || typeof value === 'boolean') {
      return value;
    }
    return String(value).replace(/[\r\n\u0000-\u001f\u007f]/g, ' ');
  }

  const logger = {
    debug: (...args) => {
      if (IS_DEBUG) console.debug('[DVX]', ...args.map(sanitizeLogValue));
    },
    info: (...args) => console.info('[DVX]', ...args.map(sanitizeLogValue)),
    warn: (...args) => console.warn('[DVX]', ...args.map(sanitizeLogValue)),
    error: (...args) => console.error('[DVX]', ...args.map(sanitizeLogValue))
  };

  const DEFAULT_CATEGORIES = [
    'All',
    'Software & Tools',
    'Websites',
    'PDF & Notes',
    'Cheatsheets',
    'Digital Products',
    'DevOps Support'
  ];

  const DEFAULT_CONFIG = {
    brandName: 'DevOpsVaultX Marketplace',
    tagline:
      'Everything your tech team needs — ready-to-use software, crisp PDF notes & cheatsheets, custom websites, and hands-on DevOps support.',
    email: 'sachin.devops99@gmail.com',
    whatsappNumber: '918804171399',
    callNumber: '+918804171399',
    instagramUrl: 'https://www.instagram.com/devopsvaultx/',
    githubUrl: 'https://github.com/sachinthokal'
  };

  const state = {
    config: { ...DEFAULT_CONFIG },
    categories: [...DEFAULT_CATEGORIES],
    products: [],
    selectedCategory: 'All',
    searchQuery: '',
    currentPage: 1
  };

  const dom = {
    brandName: document.getElementById('brand-name'),
    brandTagline: document.getElementById('brand-tagline'),
    headerGithub: document.getElementById('header-github'),
    headerEmail: document.getElementById('header-email'),
    fallbackEmail: document.getElementById('fallback-email'),
    searchInput: document.getElementById('search-input'),
    categoryFilters: document.getElementById('category-filters'),
    productGrid: document.getElementById('product-grid'),
    paginationBar: document.getElementById('pagination-bar'),
    prevPageBtn: document.getElementById('prev-page-btn'),
    nextPageBtn: document.getElementById('next-page-btn'),
    pageIndicator: document.getElementById('page-indicator'),
    productModal: document.getElementById('product-modal'),
    modalFlipCard: document.getElementById('modal-flip-card'),
    modalFrontCategory: document.getElementById('modal-front-category'),
    modalFrontTitle: document.getElementById('modal-front-title'),
    modalCategory: document.getElementById('modal-category'),
    modalBadge: document.getElementById('modal-badge'),
    modalTitle: document.getElementById('modal-title'),
    modalDesc: document.getElementById('modal-desc'),
    modalPrice: document.getElementById('modal-price'),
    modalBilling: document.getElementById('modal-billing'),
    modalFeatures: document.getElementById('modal-features'),
    modalWhatsappBtn: document.getElementById('modal-whatsapp-btn'),
    modalCallBtn: document.getElementById('modal-call-btn'),
    modalEmailBtn: document.getElementById('modal-email-btn'),
    modalInstaBtn: document.getElementById('modal-insta-btn'),
    modalCloseBtn: document.getElementById('modal-close-btn'),
    plansModal: document.getElementById('plans-modal'),
    plansModalTitle: document.getElementById('plans-modal-title'),
    plansGrid: document.getElementById('plans-grid'),
    plansCloseBtn: document.getElementById('plans-close-btn'),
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

  const FIXED_EMAIL_SUBJECT = 'DevOpsVaultX Marketplace — Product & DevOps Support Inquiry';

  function buildGmailUrl(toEmail, subject, body) {
    const params = new URLSearchParams({
      view: 'cm',
      fs: '1',
      to: toEmail,
      su: subject,
      body: body
    });
    return `https://mail.google.com/mail/?${params.toString()}`;
  }

  function buildWhatsAppUrl(product) {
    const number = String(state.config.whatsappNumber || DEFAULT_CONFIG.whatsappNumber).replace(/[^\d]/g, '');
    const text = `Hi ${state.config.brandName}, I want to buy "${product.title}" (${product.price} - ${product.billing}). Please share details.`;
    return `https://wa.me/${number}?text=${encodeURIComponent(text)}`;
  }

  function buildEmailUrl(product) {
    const email = state.config.email || DEFAULT_CONFIG.email;
    const body = `Hello ${state.config.brandName},\n\nI am interested in "${product.title}" (${product.category} — ${product.price} / ${product.billing}).\n\nPlease share the next steps for access, delivery, or project discussion.\n\nThanks,`;
    return buildGmailUrl(email, FIXED_EMAIL_SUBJECT, body);
  }

  function applyConfig(config) {
    state.config = { ...DEFAULT_CONFIG, ...(config || {}) };
    document.title = state.config.brandName;
    if (dom.brandName) dom.brandName.textContent = state.config.brandName;
    if (dom.brandTagline) dom.brandTagline.textContent = state.config.tagline;

    const email = state.config.email || DEFAULT_CONFIG.email;
    const generalBody = `Hello ${state.config.brandName},\n\nI would like to inquire about a product, website, PDF/notes, or DevOps support.\n\nThanks,`;
    const gmailHref = buildGmailUrl(email, FIXED_EMAIL_SUBJECT, generalBody);
    if (dom.headerEmail) dom.headerEmail.href = gmailHref;
    if (dom.fallbackEmail) dom.fallbackEmail.href = gmailHref;
    if (dom.headerGithub && state.config.githubUrl) dom.headerGithub.href = state.config.githubUrl;
  }

  function isWithinNewWindow(createdAt) {
    if (!createdAt) return false;
    const createdTime = Date.parse(createdAt);
    if (Number.isNaN(createdTime)) return false;
    const ageDays = (Date.now() - createdTime) / MS_PER_DAY;
    return ageDays >= 0 && ageDays <= NEW_BADGE_DAYS;
  }

  function resolveBadge(product) {
    if (product.createdAt) {
      if (isWithinNewWindow(product.createdAt)) {
        return { label: 'New', className: 'badge-new' };
      }
      // After 15 days, ignore a "New" badge so it becomes a normal card
      if (String(product.badge || '').toLowerCase() === 'new') {
        return null;
      }
    }
    if (!product.badge) return null;
    const normalized = String(product.badge).toLowerCase();
    if (normalized === 'new') return { label: product.badge, className: 'badge-new' };
    if (normalized === 'popular') return { label: product.badge, className: 'badge-popular' };
    return { label: product.badge, className: 'badge-default' };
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
      btn.className = isActive ? 'cat-pill active' : 'cat-pill';

      btn.addEventListener('click', () => {
        state.selectedCategory = category;
        state.currentPage = 1;
        logger.debug('Category selected:', category);
        renderCategoryPills();
        renderProducts();
      });

      dom.categoryFilters.appendChild(btn);
    });
  }

  function createCheckIcon() {
    const svg = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
    svg.setAttribute('class', 'feature-check');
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

  function createCheckoutIcon() {
    const svg = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
    svg.setAttribute('class', 'icon-sm');
    svg.setAttribute('fill', 'none');
    svg.setAttribute('viewBox', '0 0 24 24');
    svg.setAttribute('stroke', 'currentColor');
    svg.setAttribute('stroke-width', '2');
    svg.setAttribute('aria-hidden', 'true');

    const path = document.createElementNS('http://www.w3.org/2000/svg', 'path');
    path.setAttribute('stroke-linecap', 'round');
    path.setAttribute('stroke-linejoin', 'round');
    path.setAttribute('d', 'M16 11V7a4 4 0 00-8 0v4M5 9h14l1 12H4L5 9z');
    svg.appendChild(path);
    return svg;
  }

  function createProductCard(product) {
    const card = document.createElement('article');
    card.className = 'product-card';

    const top = document.createElement('div');

    // Category + Badge row (top-right corner badge)
    const metaRow = document.createElement('div');
    metaRow.className = 'card-meta';

    const categorySpan = document.createElement('span');
    categorySpan.className = 'card-category';
    categorySpan.textContent = product.category || 'Product';
    metaRow.appendChild(categorySpan);

    const badge = resolveBadge(product);
    if (badge) {
      const badgeSpan = document.createElement('span');
      badgeSpan.className = `card-badge ${badge.className}`;
      badgeSpan.textContent = badge.label;
      metaRow.appendChild(badgeSpan);
    }

    top.appendChild(metaRow);

    // Title & Description
    const title = document.createElement('h2');
    title.className = 'card-title';
    title.textContent = product.title || 'Untitled Product';
    top.appendChild(title);

    const desc = document.createElement('p');
    desc.className = 'card-desc';
    desc.textContent = product.description || '';
    top.appendChild(desc);

    // Price & Billing + optional 'i' Plans button
    const priceBox = document.createElement('div');
    priceBox.className = 'card-price-row';

    const priceLeft = document.createElement('div');
    priceLeft.className = 'card-price-left';

    const price = document.createElement('span');
    price.className = 'card-price';
    price.textContent = product.price || '';
    priceLeft.appendChild(price);

    const billing = document.createElement('span');
    billing.className = 'card-billing';
    billing.textContent = `/ ${product.billing || 'One-time'}`;
    priceLeft.appendChild(billing);

    priceBox.appendChild(priceLeft);

    if (Array.isArray(product.plans) && product.plans.length > 0) {
      const infoBtn = document.createElement('button');
      infoBtn.type = 'button';
      infoBtn.className = 'info-btn';
      infoBtn.textContent = 'i';
      infoBtn.setAttribute('aria-label', `View plans and pricing for ${product.title}`);
      infoBtn.title = 'View Plans & Pricing';
      infoBtn.addEventListener('click', (event) => {
        event.stopPropagation();
        openPlansModal(product);
      });
      priceBox.appendChild(infoBtn);
    }

    top.appendChild(priceBox);

    // Compact Feature Checklist (up to 2 single-line items so 5x2 = 10 cards fit cleanly)
    const features = Array.isArray(product.features) ? product.features.slice(0, 2) : [];
    if (features.length > 0) {
      const ul = document.createElement('ul');
      ul.className = 'feature-list';
      features.forEach((feat) => {
        const li = document.createElement('li');
        li.className = 'feature-item';
        li.appendChild(createCheckIcon());
        const text = document.createElement('span');
        text.textContent = feat;
        li.appendChild(text);
        ul.appendChild(li);
      });
      top.appendChild(ul);
    }

    card.appendChild(top);

    // Card CTA -> Flips to back-side Checkout & Contact options
    const actions = document.createElement('div');
    actions.className = 'card-actions';

    const checkoutBtn = document.createElement('button');
    checkoutBtn.type = 'button';
    checkoutBtn.className = 'btn-email-cta';
    checkoutBtn.appendChild(createCheckoutIcon());
    const btnText = document.createElement('span');
    btnText.textContent = 'CHECKOUT';
    checkoutBtn.appendChild(btnText);

    actions.appendChild(checkoutBtn);
    card.appendChild(actions);

    card.addEventListener('click', () => {
      openProductModal(product);
    });

    return card;
  }

  function openProductModal(product) {
    if (!dom.productModal || !dom.modalFlipCard) return;
    logger.debug('Opened checkout modal for:', product.id, product.price, product.billing);

    if (dom.modalFrontCategory) dom.modalFrontCategory.textContent = product.category || 'Product';
    if (dom.modalFrontTitle) dom.modalFrontTitle.textContent = product.title || 'Untitled Product';
    if (dom.modalCategory) dom.modalCategory.textContent = product.category || 'Product';

    const badge = resolveBadge(product);
    if (dom.modalBadge) {
      if (badge) {
        dom.modalBadge.textContent = badge.label;
        dom.modalBadge.className = `card-badge ${badge.className}`;
      } else {
        dom.modalBadge.className = 'card-badge hidden';
      }
    }

    if (dom.modalTitle) dom.modalTitle.textContent = product.title || 'Untitled Product';
    if (dom.modalDesc) dom.modalDesc.textContent = product.description || '';
    if (dom.modalPrice) dom.modalPrice.textContent = product.price || '';
    if (dom.modalBilling) dom.modalBilling.textContent = `/ ${product.billing || 'One-time'}`;
    if (dom.modalWhatsappBtn) dom.modalWhatsappBtn.href = buildWhatsAppUrl(product);
    if (dom.modalCallBtn) {
      const callNum = state.config.callNumber || DEFAULT_CONFIG.callNumber;
      dom.modalCallBtn.href = `tel:${callNum}`;
    }
    if (dom.modalEmailBtn) dom.modalEmailBtn.href = buildEmailUrl(product);
    if (dom.modalInstaBtn) {
      dom.modalInstaBtn.href = state.config.instagramUrl || DEFAULT_CONFIG.instagramUrl;
    }

    if (dom.modalFeatures) {
      dom.modalFeatures.innerHTML = '';
      const allFeatures = Array.isArray(product.features) ? product.features : [];
      allFeatures.forEach((feat) => {
        const li = document.createElement('li');
        li.className = 'feature-item';
        li.appendChild(createCheckIcon());
        const text = document.createElement('span');
        text.textContent = feat;
        li.appendChild(text);
        dom.modalFeatures.appendChild(li);
      });
    }

    dom.modalFlipCard.classList.remove('is-flipped');
    dom.productModal.classList.remove('hidden');
    requestAnimationFrame(() => {
      requestAnimationFrame(() => {
        dom.modalFlipCard.classList.add('is-flipped');
      });
    });
  }

  function closeProductModal() {
    if (!dom.productModal || !dom.modalFlipCard) return;
    dom.modalFlipCard.classList.remove('is-flipped');
    setTimeout(() => {
      dom.productModal.classList.add('hidden');
    }, 260);
  }

  function openPlansModal(product) {
    if (!dom.plansModal || !dom.plansGrid) return;
    logger.debug('Opened plans modal for:', product.id, 'plans:', (product.plans || []).length);
    if (dom.plansModalTitle) {
      dom.plansModalTitle.textContent = `${product.title} — License Plans & Pricing`;
    }

    dom.plansGrid.innerHTML = '';
    const plans = Array.isArray(product.plans) ? product.plans : [];
    plans.forEach((plan) => {
      const card = document.createElement('div');
      card.className = plan.popular ? 'plan-card is-popular' : 'plan-card';

      const topRow = document.createElement('div');
      topRow.className = 'plan-top-row';

      const code = document.createElement('span');
      code.className = 'plan-code';
      code.textContent = plan.code || 'PLAN';
      topRow.appendChild(code);

      if (plan.popular) {
        const pop = document.createElement('span');
        pop.className = 'card-badge badge-popular';
        pop.textContent = 'POPULAR';
        topRow.appendChild(pop);
      }

      const name = document.createElement('h3');
      name.className = 'plan-name';
      name.textContent = plan.name || '';

      const price = document.createElement('p');
      price.className = 'plan-price';
      price.textContent = plan.price || '';

      const note = document.createElement('p');
      note.className = 'plan-note';
      note.textContent = plan.note || '';

      const chooseBtn = document.createElement('button');
      chooseBtn.type = 'button';
      chooseBtn.className = 'plan-choose-btn';
      chooseBtn.textContent = 'SELECT THIS PLAN';
      chooseBtn.addEventListener('click', () => {
        closePlansModal();
        openProductModal({
          ...product,
          price: plan.price,
          billing: plan.name
        });
      });

      const body = document.createElement('div');
      body.appendChild(topRow);
      body.appendChild(name);
      body.appendChild(price);
      body.appendChild(note);

      card.appendChild(body);
      card.appendChild(chooseBtn);
      dom.plansGrid.appendChild(card);
    });

    dom.plansModal.classList.remove('hidden');
  }

  function closePlansModal() {
    if (!dom.plansModal) return;
    dom.plansModal.classList.add('hidden');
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
      if (dom.paginationBar) dom.paginationBar.classList.add('hidden');
      return;
    }

    dom.emptyState.classList.add('hidden');

    const totalPages = Math.max(1, Math.ceil(filtered.length / PAGE_SIZE));
    if (state.currentPage > totalPages) state.currentPage = totalPages;
    const startIdx = (state.currentPage - 1) * PAGE_SIZE;
    const pageItems = filtered.slice(startIdx, startIdx + PAGE_SIZE);

    pageItems.forEach((product) => {
      dom.productGrid.appendChild(createProductCard(product));
    });

    if (dom.paginationBar) {
      if (totalPages > 1) {
        dom.paginationBar.classList.remove('hidden');
        if (dom.pageIndicator) {
          dom.pageIndicator.textContent = `Page ${state.currentPage} of ${totalPages}`;
        }
        if (dom.prevPageBtn) dom.prevPageBtn.disabled = state.currentPage <= 1;
        if (dom.nextPageBtn) dom.nextPageBtn.disabled = state.currentPage >= totalPages;
      } else {
        dom.paginationBar.classList.add('hidden');
      }
    }
  }

  function showError(message) {
    dom.productGrid.innerHTML = '';
    dom.emptyState.classList.add('hidden');
    if (dom.paginationBar) dom.paginationBar.classList.add('hidden');
    dom.errorState.classList.remove('hidden');
    if (message && dom.errorMessage) {
      dom.errorMessage.textContent = message;
    }
  }

  async function loadCatalog() {
    dom.errorState.classList.add('hidden');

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
      logger.info(`Catalog loaded (${state.products.length} product(s), ${state.categories.length} categories)`);

      renderCategoryPills();
      renderProducts();
    } catch (err) {
      logger.error('Failed to load data/products.json:', err);
      applyConfig(DEFAULT_CONFIG);
      showError(
        `Could not load data/products.json (${err instanceof Error ? err.message : 'Unknown error'}). Please retry or contact support directly.`
      );
    }
  }

  if (dom.searchInput) {
    dom.searchInput.addEventListener('input', (event) => {
      state.searchQuery = event.target.value;
      state.currentPage = 1;
      renderProducts();
    });
  }

  if (dom.resetFiltersBtn) {
    dom.resetFiltersBtn.addEventListener('click', () => {
      state.selectedCategory = 'All';
      state.searchQuery = '';
      state.currentPage = 1;
      if (dom.searchInput) dom.searchInput.value = '';
      renderCategoryPills();
      renderProducts();
    });
  }

  if (dom.prevPageBtn) {
    dom.prevPageBtn.addEventListener('click', () => {
      if (state.currentPage > 1) {
        state.currentPage -= 1;
        renderProducts();
      }
    });
  }

  if (dom.nextPageBtn) {
    dom.nextPageBtn.addEventListener('click', () => {
      state.currentPage += 1;
      renderProducts();
    });
  }

  if (dom.retryBtn) {
    dom.retryBtn.addEventListener('click', loadCatalog);
  }

  if (dom.modalCloseBtn) {
    dom.modalCloseBtn.addEventListener('click', closeProductModal);
  }

  if (dom.productModal) {
    dom.productModal.addEventListener('click', (event) => {
      if (event.target === dom.productModal) {
        closeProductModal();
      }
    });
  }

  if (dom.plansCloseBtn) {
    dom.plansCloseBtn.addEventListener('click', closePlansModal);
  }

  if (dom.plansModal) {
    dom.plansModal.addEventListener('click', (event) => {
      if (event.target === dom.plansModal) {
        closePlansModal();
      }
    });
  }

  document.addEventListener('keydown', (event) => {
    if (event.key === 'Escape') {
      if (dom.plansModal && !dom.plansModal.classList.contains('hidden')) {
        closePlansModal();
      }
      if (dom.productModal && !dom.productModal.classList.contains('hidden')) {
        closeProductModal();
      }
    }
  });

  loadCatalog();
})();
