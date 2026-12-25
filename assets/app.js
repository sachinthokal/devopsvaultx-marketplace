(() => {
  'use strict';

  const NEW_BADGE_DAYS = 15;
  const MS_PER_DAY = 24 * 60 * 60 * 1000;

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
    email: 'support@devopsvaultx.com',
    showcaseVideo: {
      title: 'Featured Product Demo & Promo',
      subtitle: 'Add a YouTube link or MP4 path in data/products.json',
      url: ''
    }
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
    showcaseTitle: document.getElementById('showcase-title'),
    showcaseSubtitle: document.getElementById('showcase-subtitle'),
    showcaseScreen: document.getElementById('showcase-screen'),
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

  function parseYouTubeUrl(rawUrl) {
    if (!rawUrl) return null;
    try {
      const url = new URL(rawUrl);
      const host = url.hostname.replace(/^www\./, '');
      if (host === 'youtu.be') {
        const id = url.pathname.slice(1).split('/')[0] || null;
        return id ? { id, isShorts: false } : null;
      }
      if (host === 'youtube.com' || host === 'm.youtube.com' || host === 'youtube-nocookie.com') {
        if (url.pathname.startsWith('/embed/')) {
          const id = url.pathname.split('/embed/')[1].split('/')[0] || null;
          return id ? { id, isShorts: false } : null;
        }
        if (url.pathname.startsWith('/shorts/')) {
          const id = url.pathname.split('/shorts/')[1].split('/')[0] || null;
          return id ? { id, isShorts: true } : null;
        }
        const id = url.searchParams.get('v');
        return id ? { id, isShorts: false } : null;
      }
    } catch {
      return null;
    }
    return null;
  }

  function renderShowcase(videoConfig) {
    if (!dom.showcaseScreen) return;
    const cfg = { ...DEFAULT_CONFIG.showcaseVideo, ...(videoConfig || {}) };
    if (dom.showcaseTitle) dom.showcaseTitle.textContent = cfg.title || DEFAULT_CONFIG.showcaseVideo.title;
    if (dom.showcaseSubtitle) dom.showcaseSubtitle.textContent = cfg.subtitle || '';

    dom.showcaseScreen.innerHTML = '';
    dom.showcaseScreen.classList.remove('is-shorts');
    const url = String(cfg.url || '').trim();

    if (!url) {
      const placeholder = document.createElement('div');
      placeholder.className = 'showcase-placeholder';

      const playBadge = document.createElement('div');
      playBadge.className = 'showcase-play-badge';
      playBadge.innerHTML =
        '<svg width="28" height="28" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="M8 5v14l11-7z"/></svg>';

      const title = document.createElement('p');
      title.className = 'showcase-placeholder-title';
      title.textContent = 'Your Advertisement & Demo Screen';

      const desc = document.createElement('p');
      desc.className = 'showcase-placeholder-desc';
      desc.textContent =
        'Add a YouTube URL or MP4 video path under config.showcaseVideo.url in data/products.json to play your promo video here.';

      placeholder.appendChild(playBadge);
      placeholder.appendChild(title);
      placeholder.appendChild(desc);
      dom.showcaseScreen.appendChild(placeholder);
      return;
    }

    const yt = parseYouTubeUrl(url);
    if (yt) {
      if (yt.isShorts) {
        dom.showcaseScreen.classList.add('is-shorts');
      }
      const iframe = document.createElement('iframe');
      iframe.src = `https://www.youtube-nocookie.com/embed/${encodeURIComponent(yt.id)}?rel=0`;
      iframe.title = cfg.title || 'Product Showcase Video';
      iframe.allow = 'accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture';
      iframe.allowFullscreen = true;
      dom.showcaseScreen.appendChild(iframe);
      return;
    }

    const video = document.createElement('video');
    video.src = url;
    video.controls = true;
    video.playsInline = true;
    video.preload = 'metadata';
    dom.showcaseScreen.appendChild(video);
  }

  function buildWhatsAppUrl(product) {
    const number = sanitizePhone(state.config.whatsappNumber);
    const text = `Hi ${state.config.brandName}, I want to buy "${product.title}" (${product.price} - ${product.billing}). Please share payment and delivery/download details.`;
    return `https://wa.me/${number}?text=${encodeURIComponent(text)}`;
  }

  function buildEmailUrl(product) {
    const email = state.config.email || DEFAULT_CONFIG.email;
    const subject = `Inquiry: ${product.title} (${product.price} - ${product.billing})`;
    const body = `Hello ${state.config.brandName} Team,\n\nI would like to buy "${product.title}" listed at ${product.price} (${product.billing}).\n\nPlease share payment and delivery details.\n\nThanks,`;
    return `mailto:${email}?subject=${encodeURIComponent(subject)}&body=${encodeURIComponent(body)}`;
  }

  function applyConfig(config) {
    state.config = { ...DEFAULT_CONFIG, ...(config || {}) };
    document.title = state.config.brandName;
    if (dom.brandName) dom.brandName.textContent = state.config.brandName;
    if (dom.brandTagline) dom.brandTagline.textContent = state.config.tagline;

    const cleanPhone = sanitizePhone(state.config.whatsappNumber);
    if (dom.headerWhatsapp) {
      dom.headerWhatsapp.href = `https://wa.me/${cleanPhone}?text=${encodeURIComponent(`Hi ${state.config.brandName}, I have a question about your products.`)}`;
    }
    const mailHref = `mailto:${state.config.email}?subject=${encodeURIComponent(`${state.config.brandName} Support Inquiry`)}`;
    if (dom.headerEmail) dom.headerEmail.href = mailHref;
    if (dom.fallbackEmail) dom.fallbackEmail.href = mailHref;

    renderShowcase(state.config.showcaseVideo);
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

    // Price & Billing
    const priceBox = document.createElement('div');
    priceBox.className = 'card-price-row';

    const price = document.createElement('span');
    price.className = 'card-price';
    price.textContent = product.price || '';
    priceBox.appendChild(price);

    const billing = document.createElement('span');
    billing.className = 'card-billing';
    billing.textContent = `/ ${product.billing || 'One-time'}`;
    priceBox.appendChild(billing);

    top.appendChild(priceBox);

    // Compact Feature Checklist (up to 3 items so 30+ cards stay scannable)
    const features = Array.isArray(product.features) ? product.features.slice(0, 3) : [];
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

    // CTAs
    const actions = document.createElement('div');
    actions.className = 'card-actions';

    const waBtn = document.createElement('a');
    waBtn.href = buildWhatsAppUrl(product);
    waBtn.target = '_blank';
    waBtn.rel = 'noopener noreferrer';
    waBtn.className = 'btn-wa';
    waBtn.textContent = 'Buy · WhatsApp';

    const mailBtn = document.createElement('a');
    mailBtn.href = buildEmailUrl(product);
    mailBtn.className = 'btn-mail';
    mailBtn.textContent = 'Email';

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
    dom.resultsCount.textContent = `Showing ${filtered.length} of ${state.products.length} listings`;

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
      applyConfig(DEFAULT_CONFIG);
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
