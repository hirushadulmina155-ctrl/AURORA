/**
 * AURORA Online Store - Customer Storefront Application Engine
 * Handles Product Catalog, Filtering, Cart Drawer, Wishlist, Quick View, and WhatsApp Checkout.
 */

class AuroraStoreApp {
    constructor() {
        this.products = [];
        this.filteredProducts = [];
        this.cart = JSON.parse(localStorage.getItem('aurora_cart')) || [];
        this.wishlist = JSON.parse(localStorage.getItem('aurora_wishlist')) || [];
        
        this.activeCategory = 'All';
        this.searchQuery = '';
        this.maxPrice = 30000;
        this.sortBy = 'featured';
        this.appliedPromo = null;
        this.deliveryOption = 'colombo'; // 'colombo' or 'islandwide'

        this.storeSettings = {
            name: 'AURORA CLOTHING STORE',
            whatsapp: '+94742197320',
            currency: 'Rs.',
            deliveryFeeColombo: 350,
            deliveryFeeIslandwide: 450,
            freeDeliveryThreshold: 15000
        };

        this.init();
    }

    async init() {
        await this.loadSettings();
        await this.loadProducts();
        this.setupEventListeners();
        this.startFlashSaleTimer();
        this.renderCatalog();
        this.renderFlashDeals();
        this.updateCartBadge();
        this.updateWishlistBadge();
    }

    async loadSettings() {
        if (window.auroraDB) {
            const savedSettings = await window.auroraDB.getSetting('storeInfo');
            if (savedSettings) {
                this.storeSettings = { ...this.storeSettings, ...savedSettings };
            }
        }
    }

    async loadProducts() {
        if (window.auroraDB) {
            this.products = await window.auroraDB.getAllProducts();
        } else {
            this.products = [];
        }
        this.applyFilters();
    }

    setupEventListeners() {
        // Category Filter Buttons
        document.querySelectorAll('.cat-btn').forEach(btn => {
            btn.addEventListener('click', (e) => {
                document.querySelectorAll('.cat-btn').forEach(b => b.classList.remove('active-cat'));
                btn.classList.add('active-cat');
                this.activeCategory = btn.dataset.category || 'All';
                this.applyFilters();
            });
        });

        // Search Input
        const searchInput = document.getElementById('search-input');
        if (searchInput) {
            searchInput.addEventListener('input', (e) => {
                this.searchQuery = e.target.value.toLowerCase().trim();
                this.applyFilters();
            });
        }

        // Sort Select
        const sortSelect = document.getElementById('sort-select');
        if (sortSelect) {
            sortSelect.addEventListener('change', (e) => {
                this.sortBy = e.target.value;
                this.applyFilters();
            });
        }

        // Listen for DB updates from Seller Center
        window.addEventListener('aurora-db-updated', async () => {
            await this.loadProducts();
            this.renderCatalog();
            this.renderFlashDeals();
        });
    }

    applyFilters() {
        let results = [...this.products];

        // Category Filter
        if (this.activeCategory !== 'All') {
            results = results.filter(p => p.category.toLowerCase() === this.activeCategory.toLowerCase());
        }

        // Search Query
        if (this.searchQuery) {
            results = results.filter(p => 
                p.name.toLowerCase().includes(this.searchQuery) ||
                (p.tagline && p.tagline.toLowerCase().includes(this.searchQuery)) ||
                (p.description && p.description.toLowerCase().includes(this.searchQuery)) ||
                p.category.toLowerCase().includes(this.searchQuery)
            );
        }

        // Sorting
        if (this.sortBy === 'price-low') {
            results.sort((a, b) => a.price - b.price);
        } else if (this.sortBy === 'price-high') {
            results.sort((a, b) => b.price - a.price);
        } else if (this.sortBy === 'discount') {
            results.sort((a, b) => (b.discount || 0) - (a.discount || 0));
        } else if (this.sortBy === 'newest') {
            results.sort((a, b) => (b.createdAt || 0) - (a.createdAt || 0));
        } else {
            // Featured first
            results.sort((a, b) => (b.isFeatured ? 1 : 0) - (a.isFeatured ? 1 : 0));
        }

        this.filteredProducts = results;
        this.renderCatalog();
    }

    renderCatalog() {
        const grid = document.getElementById('products-grid');
        const countSpan = document.getElementById('product-count');
        if (!grid) return;

        if (countSpan) {
            countSpan.textContent = `${this.filteredProducts.length} Exclusive Items`;
        }

        if (this.filteredProducts.length === 0) {
            grid.innerHTML = `
                <div class="col-span-full py-16 text-center">
                    <div class="inline-flex p-4 rounded-full bg-slate-900/80 border border-slate-800 text-cyan-400 mb-4">
                        <i data-lucide="package-x" class="w-10 h-10"></i>
                    </div>
                    <h3 class="text-xl font-bold text-white mb-2 font-heading">No Luxury Items Found</h3>
                    <p class="text-slate-400 text-sm max-w-md mx-auto mb-6">Try searching with different keywords or switch categories to explore other drops.</p>
                    <button onclick="window.auroraApp.resetFilters()" class="btn-aurora text-xs">Reset All Filters</button>
                </div>
            `;
            if (window.lucide) window.lucide.createIcons();
            return;
        }

        grid.innerHTML = this.filteredProducts.map(prod => this.createProductCardHTML(prod)).join('');
        if (window.lucide) window.lucide.createIcons();
    }

    renderFlashDeals() {
        const flashGrid = document.getElementById('flash-deals-grid');
        if (!flashGrid) return;

        const flashDeals = this.products.filter(p => p.isFlashDeal || p.discount >= 20).slice(0, 4);

        if (flashDeals.length === 0) {
            flashGrid.innerHTML = `<p class="text-slate-500 text-sm">No active flash drops right now. Stay tuned!</p>`;
            return;
        }

        flashGrid.innerHTML = flashDeals.map(prod => this.createProductCardHTML(prod, true)).join('');
        if (window.lucide) window.lucide.createIcons();
    }

    createProductCardHTML(prod, isFlash = false) {
        const isWishlisted = this.wishlist.some(w => w.id === prod.id);
        const imageSrc = (prod.images && prod.images.length > 0) ? prod.images[0] : 'assets/images/logo.jpg';
        const formattedPrice = (prod.price || 0).toLocaleString();
        const formattedOriginal = prod.originalPrice ? prod.originalPrice.toLocaleString() : null;

        return `
            <div class="product-card glow-box glass-panel rounded-2xl overflow-hidden flex flex-col group relative" data-id="${prod.id}">
                <!-- Image & Badges -->
                <div class="relative w-full pt-[115%] bg-slate-950 overflow-hidden cursor-pointer" onclick="window.auroraApp.openQuickView('${prod.id}')">
                    <img src="${imageSrc}" alt="${prod.name}" class="absolute inset-0 w-full h-full object-cover transition-transform duration-700 group-hover:scale-105" loading="lazy" />
                    
                    <!-- Gradient overlay on hover -->
                    <div class="absolute inset-0 bg-gradient-to-t from-black/80 via-transparent to-black/20 opacity-0 group-hover:opacity-100 transition-opacity duration-300"></div>

                    <!-- Top Badges -->
                    <div class="absolute top-3 left-3 flex flex-col gap-1.5 z-10">
                        ${prod.discount > 0 ? `<span class="badge-discount">-${prod.discount}% OFF</span>` : ''}
                        ${prod.isFlashDeal ? `<span class="badge-flash">⚡ Flash Deal</span>` : ''}
                        ${prod.isFeatured ? `<span class="bg-cyan-500/20 text-cyan-300 border border-cyan-500/40 text-[10px] font-bold uppercase px-2 py-0.5 rounded-md backdrop-blur-md">Exclusive</span>` : ''}
                    </div>

                    <!-- Wishlist Button -->
                    <button onclick="event.stopPropagation(); window.auroraApp.toggleWishlist('${prod.id}')" class="absolute top-3 right-3 w-9 h-9 rounded-full bg-slate-900/80 backdrop-blur-md border border-white/10 flex items-center justify-center text-slate-300 hover:text-rose-400 hover:scale-110 transition-all z-10 shadow-lg">
                        <i data-lucide="heart" class="w-4 h-4 ${isWishlisted ? 'fill-rose-500 text-rose-500' : ''}"></i>
                    </button>

                    <!-- Quick View Overlay Button -->
                    <div class="absolute bottom-3 inset-x-3 opacity-0 group-hover:opacity-100 transition-all duration-300 transform translate-y-2 group-hover:translate-y-0 flex gap-2">
                        <button onclick="event.stopPropagation(); window.auroraApp.openQuickView('${prod.id}')" class="w-full py-2 bg-slate-900/90 hover:bg-slate-800 text-cyan-300 border border-cyan-500/30 text-xs font-semibold rounded-xl backdrop-blur-md flex items-center justify-center gap-1.5 transition-all shadow-xl">
                            <i data-lucide="eye" class="w-3.5 h-3.5"></i> Quick View
                        </button>
                    </div>
                </div>

                <!-- Product Content -->
                <div class="p-4 flex-1 flex flex-col justify-between">
                    <div>
                        <div class="flex items-center justify-between text-xs text-slate-400 mb-1">
                            <span class="text-cyan-400/90 font-mono uppercase tracking-wider text-[11px]">${prod.category}</span>
                            <div class="flex items-center gap-1 text-amber-400 text-[11px] font-semibold">
                                <i data-lucide="star" class="w-3 h-3 fill-amber-400"></i>
                                <span>${prod.rating || '5.0'}</span>
                                <span class="text-slate-500">(${prod.reviewsCount || 12})</span>
                            </div>
                        </div>

                        <h4 class="font-heading text-base font-bold text-white group-hover:text-cyan-300 transition-colors line-clamp-1 mb-1" title="${prod.name}">${prod.name}</h4>
                        <p class="text-xs text-slate-400 line-clamp-1 mb-3">${prod.tagline || prod.description || ''}</p>

                        <!-- Available Sizes Tags -->
                        ${prod.sizes && prod.sizes.length > 0 ? `
                            <div class="flex flex-wrap gap-1 mb-3">
                                ${prod.sizes.slice(0, 4).map(s => `<span class="text-[10px] font-mono px-1.5 py-0.5 rounded bg-slate-800/80 border border-slate-700 text-slate-300">${s}</span>`).join('')}
                                ${prod.sizes.length > 4 ? `<span class="text-[10px] font-mono px-1.5 py-0.5 rounded bg-slate-800/40 text-slate-400">+${prod.sizes.length - 4}</span>` : ''}
                            </div>
                        ` : ''}
                    </div>

                    <!-- Price and Add to Cart -->
                    <div class="pt-3 border-t border-white/5 flex items-center justify-between mt-auto">
                        <div>
                            <div class="flex items-baseline gap-1.5">
                                <span class="text-lg font-bold font-mono text-cyan-400">Rs. ${formattedPrice}</span>
                            </div>
                            ${formattedOriginal ? `
                                <div class="text-[11px] text-slate-500 line-through font-mono">Rs. ${formattedOriginal}</div>
                            ` : ''}
                        </div>

                        <button onclick="window.auroraApp.addToCart('${prod.id}')" class="p-2.5 rounded-xl bg-cyan-500/10 hover:bg-cyan-500 border border-cyan-500/30 text-cyan-400 hover:text-black transition-all duration-300 shadow-md flex items-center justify-center" title="Add to Cart">
                            <i data-lucide="shopping-bag" class="w-4 h-4"></i>
                        </button>
                    </div>
                </div>
            </div>
        `;
    }

    resetFilters() {
        this.activeCategory = 'All';
        this.searchQuery = '';
        this.sortBy = 'featured';
        const searchInput = document.getElementById('search-input');
        if (searchInput) searchInput.value = '';
        document.querySelectorAll('.cat-btn').forEach(b => {
            if (b.dataset.category === 'All') b.classList.add('active-cat');
            else b.classList.remove('active-cat');
        });
        this.applyFilters();
    }

    // Quick View Modal Logic
    openQuickView(productId) {
        const prod = this.products.find(p => p.id === productId);
        if (!prod) return;

        const modal = document.getElementById('quick-view-modal');
        const container = document.getElementById('quick-view-content');
        if (!modal || !container) return;

        const images = (prod.images && prod.images.length > 0) ? prod.images : ['assets/images/logo.jpg'];
        const mainImage = images[0];
        const defaultSize = (prod.sizes && prod.sizes.length > 0) ? prod.sizes[0] : 'Free Size';

        container.innerHTML = `
            <div class="grid grid-cols-1 md:grid-cols-2 gap-8">
                <!-- Gallery Section -->
                <div class="space-y-4">
                    <div class="aspect-[4/5] rounded-2xl overflow-hidden bg-slate-950 border border-slate-800 relative zoom-container">
                        <img id="qv-main-img" src="${mainImage}" alt="${prod.name}" class="w-full h-full object-cover" />
                        ${prod.discount > 0 ? `<span class="badge-discount absolute top-4 left-4">-${prod.discount}% OFF</span>` : ''}
                    </div>
                    ${images.length > 1 ? `
                        <div class="flex gap-2 overflow-x-auto pb-2">
                            ${images.map((img, idx) => `
                                <button onclick="document.getElementById('qv-main-img').src='${img}'" class="w-16 h-16 rounded-lg overflow-hidden border-2 border-slate-700 hover:border-cyan-400 flex-shrink-0 transition-all">
                                    <img src="${img}" class="w-full h-full object-cover" />
                                </button>
                            `).join('')}
                        </div>
                    ` : ''}
                </div>

                <!-- Details Section -->
                <div class="flex flex-col justify-between">
                    <div>
                        <div class="flex items-center justify-between text-xs text-slate-400 mb-2">
                            <span class="text-cyan-400 font-mono tracking-wider uppercase font-semibold">${prod.category}</span>
                            <div class="flex items-center gap-1 text-amber-400 font-semibold">
                                <i data-lucide="star" class="w-3.5 h-3.5 fill-amber-400"></i>
                                <span>${prod.rating || '5.0'}</span>
                                <span class="text-slate-500">(${prod.reviewsCount || 18} reviews)</span>
                            </div>
                        </div>

                        <h2 class="text-2xl font-bold font-heading text-white mb-2">${prod.name}</h2>
                        <p class="text-slate-400 text-sm mb-4 leading-relaxed">${prod.description || prod.tagline || 'Experience the future of luxury apparel designed with precision engineering and high-grade materials.'}</p>

                        <!-- Price block -->
                        <div class="p-4 rounded-xl bg-slate-900/80 border border-slate-800 flex items-center justify-between mb-6">
                            <div>
                                <div class="text-2xl font-bold font-mono text-cyan-400">Rs. ${(prod.price || 0).toLocaleString()}</div>
                                ${prod.originalPrice ? `<div class="text-xs text-slate-500 line-through font-mono">Original: Rs. ${prod.originalPrice.toLocaleString()}</div>` : ''}
                            </div>
                            <div class="text-right">
                                <span class="inline-flex items-center gap-1.5 text-xs font-semibold px-2.5 py-1 rounded-full bg-emerald-500/10 text-emerald-400 border border-emerald-500/30">
                                    <span class="w-1.5 h-1.5 rounded-full bg-emerald-400 animate-pulse"></span>
                                    In Stock (${prod.stock || 20}+ units)
                                </span>
                            </div>
                        </div>

                        <!-- Sizes Selection -->
                        ${prod.sizes && prod.sizes.length > 0 ? `
                            <div class="mb-6">
                                <label class="block text-xs font-semibold text-slate-300 uppercase tracking-wider mb-2">Select Size</label>
                                <div class="flex flex-wrap gap-2" id="qv-sizes-container">
                                    ${prod.sizes.map((s, i) => `
                                        <button onclick="window.auroraApp.selectQuickViewSize(this, '${s}')" class="qv-size-btn px-4 py-2 rounded-xl text-xs font-mono font-semibold border ${i === 0 ? 'border-cyan-400 bg-cyan-500/20 text-cyan-300' : 'border-slate-800 bg-slate-900/80 text-slate-300'} hover:border-cyan-400 transition-all">
                                            ${s}
                                        </button>
                                    `).join('')}
                                </div>
                            </div>
                        ` : ''}

                        <!-- Quantity Selector -->
                        <div class="mb-6 flex items-center gap-4">
                            <label class="text-xs font-semibold text-slate-300 uppercase tracking-wider">Quantity</label>
                            <div class="flex items-center border border-slate-800 rounded-xl bg-slate-900/90 overflow-hidden">
                                <button onclick="window.auroraApp.adjustQvQty(-1)" class="px-3 py-1.5 text-slate-300 hover:bg-slate-800 transition-colors">-</button>
                                <span id="qv-qty-count" class="px-4 py-1.5 font-mono text-sm text-white font-bold">1</span>
                                <button onclick="window.auroraApp.adjustQvQty(1)" class="px-3 py-1.5 text-slate-300 hover:bg-slate-800 transition-colors">+</button>
                            </div>
                        </div>
                    </div>

                    <!-- Action Buttons -->
                    <div class="space-y-3 pt-4 border-t border-slate-800">
                        <button onclick="window.auroraApp.addQuickViewToCart('${prod.id}')" class="btn-aurora w-full py-3 text-sm">
                            <i data-lucide="shopping-cart" class="w-4 h-4"></i> Add to Shopping Bag
                        </button>
                        <button onclick="window.auroraApp.quickWhatsAppOrder('${prod.id}')" class="w-full py-3 rounded-full bg-emerald-600/90 hover:bg-emerald-500 text-white font-bold text-sm border border-emerald-400/40 flex items-center justify-center gap-2 transition-all shadow-lg">
                            <i data-lucide="message-circle" class="w-4 h-4"></i> Order Instantly on WhatsApp
                        </button>
                    </div>
                </div>
            </div>
        `;

        this.currentQvSize = defaultSize;
        this.currentQvQty = 1;
        modal.classList.remove('hidden');
        modal.classList.add('flex');
        if (window.lucide) window.lucide.createIcons();
    }

    closeQuickView() {
        const modal = document.getElementById('quick-view-modal');
        if (modal) {
            modal.classList.add('hidden');
            modal.classList.remove('flex');
        }
    }

    selectQuickViewSize(button, size) {
        document.querySelectorAll('.qv-size-btn').forEach(btn => {
            btn.classList.remove('border-cyan-400', 'bg-cyan-500/20', 'text-cyan-300');
            btn.classList.add('border-slate-800', 'bg-slate-900/80', 'text-slate-300');
        });
        button.classList.add('border-cyan-400', 'bg-cyan-500/20', 'text-cyan-300');
        button.classList.remove('border-slate-800', 'bg-slate-900/80', 'text-slate-300');
        this.currentQvSize = size;
    }

    adjustQvQty(delta) {
        this.currentQvQty = Math.max(1, (this.currentQvQty || 1) + delta);
        const countSpan = document.getElementById('qv-qty-count');
        if (countSpan) countSpan.textContent = this.currentQvQty;
    }

    addQuickViewToCart(productId) {
        this.addToCart(productId, this.currentQvSize || 'M', this.currentQvQty || 1);
        this.closeQuickView();
    }

    // Cart Operations
    addToCart(productId, size = 'M', quantity = 1) {
        const prod = this.products.find(p => p.id === productId);
        if (!prod) return;

        const defaultSize = size || (prod.sizes && prod.sizes[0]) || 'M';
        const existingIndex = this.cart.findIndex(item => item.id === productId && item.size === defaultSize);

        if (existingIndex > -1) {
            this.cart[existingIndex].quantity += quantity;
        } else {
            this.cart.push({
                id: prod.id,
                name: prod.name,
                price: prod.price,
                originalPrice: prod.originalPrice,
                image: (prod.images && prod.images[0]) || 'assets/images/logo.jpg',
                category: prod.category,
                size: defaultSize,
                quantity: quantity
            });
        }

        this.saveCart();
        this.showToast(`✨ "${prod.name}" added to bag!`, 'success');
        this.openCartDrawer();
    }

    removeFromCart(index) {
        this.cart.splice(index, 1);
        this.saveCart();
        this.renderCartDrawer();
    }

    updateCartQuantity(index, delta) {
        if (!this.cart[index]) return;
        this.cart[index].quantity += delta;
        if (this.cart[index].quantity <= 0) {
            this.cart.splice(index, 1);
        }
        this.saveCart();
        this.renderCartDrawer();
    }

    saveCart() {
        localStorage.setItem('aurora_cart', JSON.stringify(this.cart));
        this.updateCartBadge();
    }

    updateCartBadge() {
        const totalCount = this.cart.reduce((sum, item) => sum + item.quantity, 0);
        document.querySelectorAll('.cart-badge').forEach(b => {
            b.textContent = totalCount;
            b.classList.toggle('hidden', totalCount === 0);
        });
    }

    openCartDrawer() {
        const drawer = document.getElementById('cart-drawer');
        if (drawer) {
            drawer.classList.remove('translate-x-full');
            document.getElementById('cart-backdrop')?.classList.remove('hidden');
            this.renderCartDrawer();
        }
    }

    closeCartDrawer() {
        const drawer = document.getElementById('cart-drawer');
        if (drawer) {
            drawer.classList.add('translate-x-full');
            document.getElementById('cart-backdrop')?.classList.add('hidden');
        }
    }

    renderCartDrawer() {
        const container = document.getElementById('cart-items-container');
        const subtotalSpan = document.getElementById('cart-subtotal');
        const deliverySpan = document.getElementById('cart-delivery');
        const discountSpan = document.getElementById('cart-discount');
        const totalSpan = document.getElementById('cart-total');

        if (!container) return;

        if (this.cart.length === 0) {
            container.innerHTML = `
                <div class="py-20 text-center">
                    <div class="w-16 h-16 mx-auto mb-4 rounded-full bg-slate-900 border border-slate-800 flex items-center justify-center text-cyan-400">
                        <i data-lucide="shopping-bag" class="w-8 h-8"></i>
                    </div>
                    <h4 class="font-heading text-lg font-bold text-white mb-1">Your Bag is Empty</h4>
                    <p class="text-xs text-slate-400 mb-6">Discover our latest luxury streetwear drops.</p>
                    <button onclick="window.auroraApp.closeCartDrawer()" class="btn-aurora text-xs">Explore Catalog</button>
                </div>
            `;
            if (subtotalSpan) subtotalSpan.textContent = 'Rs. 0';
            if (deliverySpan) deliverySpan.textContent = 'Rs. 0';
            if (discountSpan) discountSpan.textContent = '- Rs. 0';
            if (totalSpan) totalSpan.textContent = 'Rs. 0';
            if (window.lucide) window.lucide.createIcons();
            return;
        }

        container.innerHTML = this.cart.map((item, index) => `
            <div class="flex gap-4 p-3 rounded-2xl bg-slate-900/60 border border-slate-800/80 items-center">
                <img src="${item.image}" alt="${item.name}" class="w-16 h-20 rounded-xl object-cover bg-slate-950 flex-shrink-0" />
                <div class="flex-1 min-w-0">
                    <h5 class="text-sm font-heading font-bold text-white truncate">${item.name}</h5>
                    <div class="flex items-center gap-2 text-xs text-slate-400 mt-0.5 mb-2">
                        <span class="px-1.5 py-0.5 rounded bg-slate-800 font-mono text-[10px] text-cyan-300">Size: ${item.size}</span>
                        <span class="font-mono text-slate-300">Rs. ${item.price.toLocaleString()}</span>
                    </div>
                    <div class="flex items-center justify-between">
                        <div class="flex items-center border border-slate-800 rounded-lg bg-slate-950">
                            <button onclick="window.auroraApp.updateCartQuantity(${index}, -1)" class="px-2 py-0.5 text-xs text-slate-400 hover:text-white">-</button>
                            <span class="px-2.5 py-0.5 font-mono text-xs text-white font-bold">${item.quantity}</span>
                            <button onclick="window.auroraApp.updateCartQuantity(${index}, 1)" class="px-2 py-0.5 text-xs text-slate-400 hover:text-white">+</button>
                        </div>
                        <button onclick="window.auroraApp.removeFromCart(${index})" class="text-slate-500 hover:text-rose-400 transition-colors p-1" title="Remove">
                            <i data-lucide="trash-2" class="w-4 h-4"></i>
                        </button>
                    </div>
                </div>
            </div>
        `).join('');

        const subtotal = this.cart.reduce((sum, item) => sum + (item.price * item.quantity), 0);
        let deliveryFee = (subtotal >= this.storeSettings.freeDeliveryThreshold) ? 0 : (this.deliveryOption === 'colombo' ? this.storeSettings.deliveryFeeColombo : this.storeSettings.deliveryFeeIslandwide);
        
        let discount = 0;
        if (this.appliedPromo) {
            discount = Math.round(subtotal * (this.appliedPromo.percent / 100));
        }

        const grandTotal = Math.max(0, subtotal - discount + deliveryFee);

        if (subtotalSpan) subtotalSpan.textContent = `Rs. ${subtotal.toLocaleString()}`;
        if (deliverySpan) deliverySpan.textContent = deliveryFee === 0 ? 'FREE' : `Rs. ${deliveryFee}`;
        if (discountSpan) discountSpan.textContent = `- Rs. ${discount.toLocaleString()}`;
        if (totalSpan) totalSpan.textContent = `Rs. ${grandTotal.toLocaleString()}`;

        if (window.lucide) window.lucide.createIcons();
    }

    applyPromoCode() {
        const input = document.getElementById('promo-input');
        if (!input) return;
        const code = input.value.trim().toUpperCase();

        if (code === 'AURORA10' || code === 'DARAZ') {
            this.appliedPromo = { code: code, percent: 10 };
            this.showToast(`🎉 Promo code "${code}" applied! 10% Discount`, 'success');
            this.renderCartDrawer();
        } else if (code === 'VIP20') {
            this.appliedPromo = { code: code, percent: 20 };
            this.showToast(`👑 VIP code "${code}" applied! 20% Discount`, 'success');
            this.renderCartDrawer();
        } else {
            this.showToast('❌ Invalid or expired promo code', 'error');
        }
    }

    // Wishlist Operations
    toggleWishlist(productId) {
        const prod = this.products.find(p => p.id === productId);
        if (!prod) return;

        const idx = this.wishlist.findIndex(w => w.id === productId);
        if (idx > -1) {
            this.wishlist.splice(idx, 1);
            this.showToast(`Removed "${prod.name}" from wishlist`, 'info');
        } else {
            this.wishlist.push({
                id: prod.id,
                name: prod.name,
                price: prod.price,
                image: (prod.images && prod.images[0]) || 'assets/images/logo.jpg',
                category: prod.category
            });
            this.showToast(`❤️ Added "${prod.name}" to wishlist!`, 'success');
        }

        localStorage.setItem('aurora_wishlist', JSON.stringify(this.wishlist));
        this.updateWishlistBadge();
        this.renderCatalog();
    }

    updateWishlistBadge() {
        const count = this.wishlist.length;
        document.querySelectorAll('.wishlist-badge').forEach(b => {
            b.textContent = count;
            b.classList.toggle('hidden', count === 0);
        });
    }

    // Checkout & WhatsApp Order Generation
    openCheckoutModal() {
        if (this.cart.length === 0) {
            this.showToast('Please add items to your cart before checkout.', 'error');
            return;
        }
        this.closeCartDrawer();
        const modal = document.getElementById('checkout-modal');
        if (modal) {
            modal.classList.remove('hidden');
            modal.classList.add('flex');
            this.updateCheckoutSummary();
        }
    }

    closeCheckoutModal() {
        const modal = document.getElementById('checkout-modal');
        if (modal) {
            modal.classList.add('hidden');
            modal.classList.remove('flex');
        }
    }

    updateCheckoutSummary() {
        const subtotal = this.cart.reduce((sum, item) => sum + (item.price * item.quantity), 0);
        const regionSelect = document.getElementById('checkout-region');
        const region = regionSelect ? regionSelect.value : 'colombo';
        
        let delivery = (subtotal >= this.storeSettings.freeDeliveryThreshold) ? 0 : (region === 'colombo' ? this.storeSettings.deliveryFeeColombo : this.storeSettings.deliveryFeeIslandwide);
        let discount = this.appliedPromo ? Math.round(subtotal * (this.appliedPromo.percent / 100)) : 0;
        let total = subtotal - discount + delivery;

        document.getElementById('co-subtotal').textContent = `Rs. ${subtotal.toLocaleString()}`;
        document.getElementById('co-delivery').textContent = delivery === 0 ? 'FREE' : `Rs. ${delivery}`;
        document.getElementById('co-discount').textContent = `- Rs. ${discount.toLocaleString()}`;
        document.getElementById('co-total').textContent = `Rs. ${total.toLocaleString()}`;
    }

    async submitOrderViaWhatsApp(event) {
        if (event) event.preventDefault();

        const name = document.getElementById('cust-name')?.value.trim();
        const phone = document.getElementById('cust-phone')?.value.trim();
        const address = document.getElementById('cust-address')?.value.trim();
        const city = document.getElementById('cust-city')?.value.trim();
        const region = document.getElementById('checkout-region')?.value || 'Colombo';
        const paymentMethod = document.querySelector('input[name="payment-method"]:checked')?.value || 'Cash on Delivery (COD)';
        const notes = document.getElementById('cust-notes')?.value.trim() || 'None';

        if (!name || !phone || !address || !city) {
            this.showToast('Please fill in all required customer fields.', 'error');
            return;
        }

        const subtotal = this.cart.reduce((sum, item) => sum + (item.price * item.quantity), 0);
        let deliveryFee = (subtotal >= this.storeSettings.freeDeliveryThreshold) ? 0 : (region === 'colombo' ? this.storeSettings.deliveryFeeColombo : this.storeSettings.deliveryFeeIslandwide);
        let discount = this.appliedPromo ? Math.round(subtotal * (this.appliedPromo.percent / 100)) : 0;
        let grandTotal = subtotal - discount + deliveryFee;

        // Save order to IndexedDB
        const orderRecord = {
            customerName: name,
            phone: phone,
            address: `${address}, ${city}`,
            region: region,
            paymentMethod: paymentMethod,
            items: [...this.cart],
            subtotal: subtotal,
            discount: discount,
            deliveryFee: deliveryFee,
            total: grandTotal,
            notes: notes,
            status: 'Pending'
        };

        if (window.auroraDB) {
            await window.auroraDB.saveOrder(orderRecord);
        }

        // Format WhatsApp Message
        let msg = `🛍️ *NEW ORDER - AURORA ONLINE STORE*\n`;
        msg += `----------------------------------------\n`;
        msg += `👤 *Customer:* ${name}\n`;
        msg += `📞 *Phone:* ${phone}\n`;
        msg += `📍 *Delivery Address:* ${address}, ${city}\n`;
        msg += `🚚 *Region:* ${region === 'colombo' ? 'Colombo & Suburbs' : 'Islandwide Delivery'}\n`;
        msg += `💳 *Payment Method:* ${paymentMethod}\n`;
        msg += `----------------------------------------\n`;
        msg += `📦 *ORDER ITEMS:*\n`;
        
        this.cart.forEach((item, index) => {
            msg += `${index + 1}. *${item.name}* (Size: ${item.size}) x ${item.quantity} = Rs. ${(item.price * item.quantity).toLocaleString()}\n`;
        });

        msg += `----------------------------------------\n`;
        msg += `💰 *Subtotal:* Rs. ${subtotal.toLocaleString()}\n`;
        if (discount > 0) {
            msg += `🎟️ *Promo Discount:* -Rs. ${discount.toLocaleString()} (${this.appliedPromo?.code})\n`;
        }
        msg += `🚚 *Delivery Fee:* ${deliveryFee === 0 ? 'FREE' : `Rs. ${deliveryFee}`}\n`;
        msg += `⭐ *TOTAL PAYABLE:* Rs. ${grandTotal.toLocaleString()}\n`;
        msg += `----------------------------------------\n`;
        msg += `📝 *Notes:* ${notes}\n`;
        msg += `----------------------------------------\n`;
        msg += `✨ _Order placed via AURORA Web Store_`;

        // Clear cart
        this.cart = [];
        this.saveCart();
        this.closeCheckoutModal();

        // Trigger Confetti Celebrations
        if (window.confetti) {
            window.confetti({
                particleCount: 120,
                spread: 70,
                origin: { y: 0.6 }
            });
        }

        this.showToast('🚀 Order created successfully! Opening WhatsApp...', 'success');

        // Redirect to WhatsApp
        const sellerPhone = (this.storeSettings.whatsapp || '+94770000000').replace(/[^0-9+]/g, '');
        const encodedMsg = encodeURIComponent(msg);
        const whatsappUrl = `https://wa.me/${sellerPhone}?text=${encodedMsg}`;

        setTimeout(() => {
            window.open(whatsappUrl, '_blank');
        }, 800);
    }

    quickWhatsAppOrder(productId) {
        const prod = this.products.find(p => p.id === productId);
        if (!prod) return;

        const size = this.currentQvSize || (prod.sizes && prod.sizes[0]) || 'M';
        const qty = this.currentQvQty || 1;
        const total = (prod.price * qty).toLocaleString();

        let msg = `⚡ *QUICK INQUIRY / DIRECT ORDER - AURORA*\n\n`;
        msg += `Hi AURORA, I would like to order this item directly:\n`;
        msg += `• *Product:* ${prod.name}\n`;
        msg += `• *Size:* ${size}\n`;
        msg += `• *Quantity:* ${qty}\n`;
        msg += `• *Total Price:* Rs. ${total}\n\n`;
        msg += `Please send me the delivery and payment confirmation!`;

        const sellerPhone = (this.storeSettings.whatsapp || '+94770000000').replace(/[^0-9+]/g, '');
        const whatsappUrl = `https://wa.me/${sellerPhone}?text=${encodeURIComponent(msg)}`;
        window.open(whatsappUrl, '_blank');
    }

    // Flash Sale Timer
    startFlashSaleTimer() {
        const hoursEl = document.getElementById('timer-hours');
        const minsEl = document.getElementById('timer-mins');
        const secsEl = document.getElementById('timer-secs');

        let targetTime = Date.now() + (2 * 24 * 60 * 60 * 1000) + (14 * 60 * 60 * 1000);

        setInterval(() => {
            const now = Date.now();
            const diff = Math.max(0, targetTime - now);

            const hours = Math.floor(diff / (1000 * 60 * 60));
            const mins = Math.floor((diff % (1000 * 60 * 60)) / (1000 * 60));
            const secs = Math.floor((diff % (1000 * 60)) / 1000);

            if (hoursEl) hoursEl.textContent = String(hours).padStart(2, '0');
            if (minsEl) minsEl.textContent = String(mins).padStart(2, '0');
            if (secsEl) secsEl.textContent = String(secs).padStart(2, '0');
        }, 1000);
    }

    // Toast Notification System
    showToast(message, type = 'info') {
        const toast = document.createElement('div');
        toast.className = `fixed bottom-6 right-6 z-50 px-5 py-3.5 rounded-2xl glass-panel text-white text-sm font-semibold flex items-center gap-3 shadow-2xl border transition-all duration-300 transform translate-y-10 opacity-0 ${
            type === 'success' ? 'border-cyan-500/50 text-cyan-300' :
            type === 'error' ? 'border-rose-500/50 text-rose-300' :
            'border-purple-500/50 text-purple-300'
        }`;

        const icon = type === 'success' ? 'check-circle' : (type === 'error' ? 'alert-circle' : 'info');
        toast.innerHTML = `<i data-lucide="${icon}" class="w-5 h-5 flex-shrink-0"></i> <span>${message}</span>`;
        document.body.appendChild(toast);
        if (window.lucide) window.lucide.createIcons();

        setTimeout(() => {
            toast.classList.remove('translate-y-10', 'opacity-0');
        }, 50);

        setTimeout(() => {
            toast.classList.add('translate-y-10', 'opacity-0');
            setTimeout(() => toast.remove(), 350);
        }, 3500);
    }
}

// Global Singleton Application
document.addEventListener('DOMContentLoaded', () => {
    window.auroraApp = new AuroraStoreApp();
});
