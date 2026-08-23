/**
 * AURORA Online Store - Daraz-style Seller Center & Inventory Studio Engine
 * Allows easy drag-and-drop image upload, instant product creation, live card preview, and inventory management.
 */

class AuroraSellerHub {
    constructor() {
        this.products = [];
        this.currentUploadedImages = [];
        this.editingProductId = null;
        this.selectedSizes = ['M', 'L'];
        this.selectedColors = ['#000000'];
        this.activeTab = 'add-product';

        this.init();
    }

    async init() {
        await this.loadProducts();
        await this.loadSettings();
        this.setupEventListeners();
        this.setupDropzone();
        this.renderInventoryTable();
        this.updateStats();
        this.updateLivePreview();
    }

    async loadProducts() {
        if (window.auroraDB) {
            this.products = await window.auroraDB.getAllProducts();
        }
    }

    async loadSettings() {
        if (window.auroraDB) {
            const settings = await window.auroraDB.getSetting('storeInfo');
            if (settings) {
                const waInput = document.getElementById('setting-whatsapp');
                const storeNameInput = document.getElementById('setting-store-name');
                const colomboFee = document.getElementById('setting-fee-colombo');
                const islandFee = document.getElementById('setting-fee-islandwide');

                if (waInput) waInput.value = settings.whatsapp || '+94742197320';
                if (storeNameInput) storeNameInput.value = settings.name || 'AURORA CLOTHING STORE';
                if (colomboFee) colomboFee.value = settings.deliveryFeeColombo || 350;
                if (islandFee) islandFee.value = settings.deliveryFeeIslandwide || 450;
            }
        }
    }

    setupEventListeners() {
        // Tab switching
        document.querySelectorAll('.seller-tab-btn').forEach(btn => {
            btn.addEventListener('click', (e) => {
                const tab = btn.dataset.tab;
                this.switchTab(tab);
            });
        });

        // Form Inputs Live Preview bindings
        const inputsToBind = [
            'prod-name', 'prod-tagline', 'prod-category', 'prod-price',
            'prod-orig-price', 'prod-stock', 'prod-desc', 'prod-featured', 'prod-flash'
        ];

        inputsToBind.forEach(id => {
            const el = document.getElementById(id);
            if (el) {
                el.addEventListener('input', () => {
                    this.updateLivePreview();
                });
                el.addEventListener('change', () => {
                    this.updateLivePreview();
                });
            }
        });

        // Auto calculate discount badge in form
        const priceInput = document.getElementById('prod-price');
        const origPriceInput = document.getElementById('prod-orig-price');
        const discountBadge = document.getElementById('form-discount-calc');

        const calculateDiscount = () => {
            const p = parseFloat(priceInput?.value) || 0;
            const op = parseFloat(origPriceInput?.value) || 0;
            if (op > p && p > 0) {
                const discount = Math.round(((op - p) / op) * 100);
                if (discountBadge) {
                    discountBadge.textContent = `${discount}% OFF`;
                    discountBadge.classList.remove('hidden');
                }
            } else {
                if (discountBadge) discountBadge.classList.add('hidden');
            }
        };

        if (priceInput) priceInput.addEventListener('input', calculateDiscount);
        if (origPriceInput) origPriceInput.addEventListener('input', calculateDiscount);

        // Size checkboxes
        document.querySelectorAll('.size-checkbox').forEach(cb => {
            cb.addEventListener('change', () => {
                this.selectedSizes = Array.from(document.querySelectorAll('.size-checkbox:checked')).map(c => c.value);
                this.updateLivePreview();
            });
        });

        // Search inventory
        const searchInv = document.getElementById('inventory-search');
        if (searchInv) {
            searchInv.addEventListener('input', (e) => {
                this.renderInventoryTable(e.target.value.toLowerCase().trim());
            });
        }
    }

    switchTab(tabName) {
        this.activeTab = tabName;
        document.querySelectorAll('.seller-tab-btn').forEach(b => {
            if (b.dataset.tab === tabName) {
                b.classList.add('bg-cyan-500/20', 'text-cyan-300', 'border-cyan-500/40');
                b.classList.remove('text-slate-400', 'border-transparent');
            } else {
                b.classList.remove('bg-cyan-500/20', 'text-cyan-300', 'border-cyan-500/40');
                b.classList.add('text-slate-400', 'border-transparent');
            }
        });

        document.querySelectorAll('.seller-tab-content').forEach(c => {
            c.classList.toggle('hidden', c.id !== `tab-${tabName}`);
        });

        if (tabName === 'inventory') {
            this.renderInventoryTable();
        }
    }

    // Drag & Drop Image Uploader
    setupDropzone() {
        const dropzone = document.getElementById('image-dropzone');
        const fileInput = document.getElementById('image-file-input');

        if (!dropzone || !fileInput) return;

        // Click to open picker
        dropzone.addEventListener('click', () => fileInput.click());

        // File change
        fileInput.addEventListener('change', (e) => {
            this.handleFiles(e.target.files);
            fileInput.value = '';
        });

        // Drag events
        ['dragenter', 'dragover'].forEach(eventName => {
            dropzone.addEventListener(eventName, (e) => {
                e.preventDefault();
                e.stopPropagation();
                dropzone.classList.add('dragover');
            });
        });

        ['dragleave', 'drop'].forEach(eventName => {
            dropzone.addEventListener(eventName, (e) => {
                e.preventDefault();
                e.stopPropagation();
                dropzone.classList.remove('dragover');
            });
        });

        dropzone.addEventListener('drop', (e) => {
            const dt = e.dataTransfer;
            if (dt.files && dt.files.length > 0) {
                this.handleFiles(dt.files);
            }
        });
    }

    handleFiles(files) {
        Array.from(files).forEach(file => {
            if (!file.type.startsWith('image/')) {
                this.showToast('Please upload valid image files (JPG, PNG, WebP).', 'error');
                return;
            }

            // Compress & convert to Base64 for instant storage
            const reader = new FileReader();
            reader.onload = (e) => {
                const img = new Image();
                img.onload = () => {
                    // Resize to max 1200px width/height for optimal performance and crisp quality
                    const canvas = document.createElement('canvas');
                    let width = img.width;
                    let height = img.height;
                    const maxDim = 1200;

                    if (width > maxDim || height > maxDim) {
                        if (width > height) {
                            height = Math.round((height * maxDim) / width);
                            width = maxDim;
                        } else {
                            width = Math.round((width * maxDim) / height);
                            height = maxDim;
                        }
                    }

                    canvas.width = width;
                    canvas.height = height;
                    const ctx = canvas.getContext('2d');
                    ctx.drawImage(img, 0, 0, width, height);

                    const compressedBase64 = canvas.toDataURL('image/jpeg', 0.88);
                    this.currentUploadedImages.push(compressedBase64);
                    this.renderUploadedThumbnails();
                    this.updateLivePreview();
                    this.showToast('📸 Photo added successfully!', 'success');
                };
                img.src = e.target.result;
            };
            reader.readAsDataURL(file);
        });
    }

    addExternalImageUrl() {
        const urlInput = document.getElementById('image-url-input');
        if (!urlInput) return;
        const url = urlInput.value.trim();
        if (url) {
            this.currentUploadedImages.push(url);
            this.renderUploadedThumbnails();
            this.updateLivePreview();
            urlInput.value = '';
            this.showToast('Image URL added!', 'success');
        }
    }

    removeUploadedImage(index) {
        this.currentUploadedImages.splice(index, 1);
        this.renderUploadedThumbnails();
        this.updateLivePreview();
    }

    renderUploadedThumbnails() {
        const container = document.getElementById('uploaded-thumbnails');
        if (!container) return;

        if (this.currentUploadedImages.length === 0) {
            container.innerHTML = `<p class="text-xs text-slate-500 italic">No photos uploaded yet. Upload at least one high-res photo.</p>`;
            return;
        }

        container.innerHTML = this.currentUploadedImages.map((src, idx) => `
            <div class="relative w-20 h-24 rounded-xl overflow-hidden border border-slate-700 group bg-slate-950 flex-shrink-0">
                <img src="${src}" class="w-full h-full object-cover" />
                <button type="button" onclick="window.auroraSeller.removeUploadedImage(${idx})" class="absolute top-1 right-1 w-5 h-5 rounded-full bg-rose-600/90 text-white flex items-center justify-center opacity-0 group-hover:opacity-100 transition-opacity" title="Remove">
                    &times;
                </button>
                ${idx === 0 ? `<span class="absolute bottom-0 inset-x-0 bg-cyan-600/90 text-[9px] font-bold text-black text-center py-0.5 uppercase">Primary</span>` : ''}
            </div>
        `).join('');
    }

    // Live Product Card Preview
    updateLivePreview() {
        const name = document.getElementById('prod-name')?.value.trim() || 'AURORA Luxury Item Name';
        const tagline = document.getElementById('prod-tagline')?.value.trim() || 'Short luxury description & fit details';
        const category = document.getElementById('prod-category')?.value || 'Streetwear';
        const price = parseFloat(document.getElementById('prod-price')?.value) || 0;
        const origPrice = parseFloat(document.getElementById('prod-orig-price')?.value) || 0;
        const isFeatured = document.getElementById('prod-featured')?.checked || false;
        const isFlash = document.getElementById('prod-flash')?.checked || false;

        const previewContainer = document.getElementById('live-card-preview');
        if (!previewContainer) return;

        const mainImage = (this.currentUploadedImages.length > 0) ? this.currentUploadedImages[0] : 'assets/images/logo.jpg';
        
        let discount = 0;
        if (origPrice > price && price > 0) {
            discount = Math.round(((origPrice - price) / origPrice) * 100);
        }

        previewContainer.innerHTML = `
            <div class="product-card glow-box glass-panel rounded-2xl overflow-hidden flex flex-col w-full max-w-sm mx-auto">
                <div class="relative w-full pt-[115%] bg-slate-950 overflow-hidden">
                    <img src="${mainImage}" class="absolute inset-0 w-full h-full object-cover" />
                    <div class="absolute top-3 left-3 flex flex-col gap-1.5 z-10">
                        ${discount > 0 ? `<span class="badge-discount">-${discount}% OFF</span>` : ''}
                        ${isFlash ? `<span class="badge-flash">⚡ Flash Deal</span>` : ''}
                        ${isFeatured ? `<span class="bg-cyan-500/20 text-cyan-300 border border-cyan-500/40 text-[10px] font-bold uppercase px-2 py-0.5 rounded-md backdrop-blur-md">Exclusive</span>` : ''}
                    </div>
                </div>
                <div class="p-4 flex-1 flex flex-col justify-between">
                    <div>
                        <div class="flex items-center justify-between text-xs text-slate-400 mb-1">
                            <span class="text-cyan-400 font-mono uppercase tracking-wider text-[11px]">${category}</span>
                            <span class="text-amber-400 font-semibold text-[11px]">★ 5.0 (New)</span>
                        </div>
                        <h4 class="font-heading text-base font-bold text-white line-clamp-1 mb-1">${name}</h4>
                        <p class="text-xs text-slate-400 line-clamp-1 mb-3">${tagline}</p>
                        
                        <div class="flex flex-wrap gap-1 mb-3">
                            ${this.selectedSizes.map(s => `<span class="text-[10px] font-mono px-1.5 py-0.5 rounded bg-slate-800 border border-slate-700 text-slate-300">${s}</span>`).join('')}
                        </div>
                    </div>
                    <div class="pt-3 border-t border-white/5 flex items-center justify-between">
                        <div>
                            <span class="text-lg font-bold font-mono text-cyan-400">Rs. ${price.toLocaleString()}</span>
                            ${origPrice > price ? `<div class="text-[11px] text-slate-500 line-through font-mono">Rs. ${origPrice.toLocaleString()}</div>` : ''}
                        </div>
                        <button type="button" class="p-2 rounded-xl bg-cyan-500/10 text-cyan-400 border border-cyan-500/30">
                            <i data-lucide="shopping-bag" class="w-4 h-4"></i>
                        </button>
                    </div>
                </div>
            </div>
        `;

        if (window.lucide) window.lucide.createIcons();
    }

    // Save or Update Product
    async handleProductSubmit(e) {
        e.preventDefault();

        const name = document.getElementById('prod-name')?.value.trim();
        const tagline = document.getElementById('prod-tagline')?.value.trim() || '';
        const category = document.getElementById('prod-category')?.value || 'Streetwear';
        const price = parseFloat(document.getElementById('prod-price')?.value) || 0;
        const origPrice = parseFloat(document.getElementById('prod-orig-price')?.value) || 0;
        const stock = parseInt(document.getElementById('prod-stock')?.value) || 10;
        const description = document.getElementById('prod-desc')?.value.trim() || '';
        const isFeatured = document.getElementById('prod-featured')?.checked || false;
        const isFlash = document.getElementById('prod-flash')?.checked || false;

        if (!name || price <= 0) {
            this.showToast('Please provide a valid product name and price.', 'error');
            return;
        }

        if (this.currentUploadedImages.length === 0) {
            this.showToast('Please upload at least one image for the product.', 'error');
            return;
        }

        const productData = {
            id: this.editingProductId || `aurora-prod-${Date.now().toString(36)}`,
            name: name,
            tagline: tagline,
            category: category,
            price: price,
            originalPrice: origPrice > price ? origPrice : null,
            stock: stock,
            sizes: this.selectedSizes.length > 0 ? this.selectedSizes : ['M', 'L', 'XL'],
            colors: ['#000000'],
            images: [...this.currentUploadedImages],
            description: description,
            isFeatured: isFeatured,
            isFlashDeal: isFlash,
            createdAt: Date.now()
        };

        if (window.auroraDB) {
            await window.auroraDB.saveProduct(productData);
            await this.loadProducts();
            this.renderInventoryTable();
            this.updateStats();
            this.resetForm();

            this.showToast(`🎉 Product "${name}" saved to store!`, 'success');
            
            // Switch to inventory tab to view listing
            this.switchTab('inventory');
        }
    }

    resetForm() {
        this.editingProductId = null;
        this.currentUploadedImages = [];
        this.selectedSizes = ['M', 'L'];
        
        document.getElementById('product-form')?.reset();
        document.querySelectorAll('.size-checkbox').forEach(cb => {
            cb.checked = (cb.value === 'M' || cb.value === 'L');
        });

        const formTitle = document.getElementById('form-mode-title');
        const submitBtn = document.getElementById('submit-btn-text');
        if (formTitle) formTitle.textContent = 'Add New Product Listing';
        if (submitBtn) submitBtn.textContent = 'Publish Product to Store';

        this.renderUploadedThumbnails();
        this.updateLivePreview();
    }

    editProduct(id) {
        const prod = this.products.find(p => p.id === id);
        if (!prod) return;

        this.editingProductId = prod.id;
        this.switchTab('add-product');

        document.getElementById('prod-name').value = prod.name;
        document.getElementById('prod-tagline').value = prod.tagline || '';
        document.getElementById('prod-category').value = prod.category;
        document.getElementById('prod-price').value = prod.price;
        document.getElementById('prod-orig-price').value = prod.originalPrice || '';
        document.getElementById('prod-stock').value = prod.stock || 10;
        document.getElementById('prod-desc').value = prod.description || '';
        document.getElementById('prod-featured').checked = !!prod.isFeatured;
        document.getElementById('prod-flash').checked = !!prod.isFlashDeal;

        this.currentUploadedImages = [...(prod.images || [])];
        this.selectedSizes = [...(prod.sizes || ['M'])];

        document.querySelectorAll('.size-checkbox').forEach(cb => {
            cb.checked = this.selectedSizes.includes(cb.value);
        });

        const formTitle = document.getElementById('form-mode-title');
        const submitBtn = document.getElementById('submit-btn-text');
        if (formTitle) formTitle.textContent = `Edit Product: ${prod.name}`;
        if (submitBtn) submitBtn.textContent = 'Update Changes';

        this.renderUploadedThumbnails();
        this.updateLivePreview();
        this.showToast(`Editing "${prod.name}"`, 'info');
    }

    async deleteProduct(id) {
        const prod = this.products.find(p => p.id === id);
        if (!confirm(`Are you sure you want to delete "${prod?.name || 'this product'}"?`)) return;

        if (window.auroraDB) {
            await window.auroraDB.deleteProduct(id);
            await this.loadProducts();
            this.renderInventoryTable();
            this.updateStats();
            this.showToast('Product deleted from catalog.', 'info');
        }
    }

    async toggleStock(id) {
        const prod = this.products.find(p => p.id === id);
        if (!prod) return;

        prod.stock = (prod.stock > 0) ? 0 : 20;
        if (window.auroraDB) {
            await window.auroraDB.saveProduct(prod);
            await this.loadProducts();
            this.renderInventoryTable();
            this.updateStats();
            this.showToast(`Stock updated for "${prod.name}"`, 'success');
        }
    }

    renderInventoryTable(filterQuery = '') {
        const tbody = document.getElementById('inventory-table-body');
        if (!tbody) return;

        let list = [...this.products];
        if (filterQuery) {
            list = list.filter(p => p.name.toLowerCase().includes(filterQuery) || p.category.toLowerCase().includes(filterQuery));
        }

        if (list.length === 0) {
            tbody.innerHTML = `
                <tr>
                    <td colspan="7" class="py-12 text-center text-slate-500">
                        <i data-lucide="inbox" class="w-8 h-8 mx-auto mb-2 opacity-50"></i>
                        <p class="text-sm">No products found in inventory.</p>
                    </td>
                </tr>
            `;
            if (window.lucide) window.lucide.createIcons();
            return;
        }

        tbody.innerHTML = list.map(prod => {
            const img = (prod.images && prod.images[0]) || 'assets/images/logo.jpg';
            const inStock = (prod.stock > 0);

            return `
                <tr class="border-b border-slate-800/60 hover:bg-slate-900/40 transition-colors">
                    <td class="py-3 px-4">
                        <div class="flex items-center gap-3">
                            <img src="${img}" alt="${prod.name}" class="w-12 h-14 rounded-lg object-cover bg-slate-950 border border-slate-800" />
                            <div>
                                <div class="font-bold text-white text-sm line-clamp-1">${prod.name}</div>
                                <div class="text-xs text-slate-500 font-mono">${prod.id}</div>
                            </div>
                        </div>
                    </td>
                    <td class="py-3 px-4">
                        <span class="px-2.5 py-1 rounded-md bg-slate-800 text-cyan-300 font-mono text-xs">${prod.category}</span>
                    </td>
                    <td class="py-3 px-4 font-mono font-bold text-cyan-400">
                        Rs. ${prod.price.toLocaleString()}
                        ${prod.originalPrice ? `<div class="text-[11px] text-slate-500 line-through">Rs. ${prod.originalPrice.toLocaleString()}</div>` : ''}
                    </td>
                    <td class="py-3 px-4">
                        <button onclick="window.auroraSeller.toggleStock('${prod.id}')" class="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-semibold ${inStock ? 'bg-emerald-500/10 text-emerald-400 border border-emerald-500/30' : 'bg-rose-500/10 text-rose-400 border border-rose-500/30'}">
                            <span class="w-1.5 h-1.5 rounded-full ${inStock ? 'bg-emerald-400' : 'bg-rose-400'}"></span>
                            ${inStock ? `${prod.stock} In Stock` : 'Out of Stock'}
                        </button>
                    </td>
                    <td class="py-3 px-4">
                        <div class="flex gap-1">
                            ${prod.isFeatured ? `<span class="px-1.5 py-0.5 rounded bg-cyan-900/40 text-cyan-300 text-[10px] border border-cyan-700/50">Featured</span>` : ''}
                            ${prod.isFlashDeal ? `<span class="px-1.5 py-0.5 rounded bg-amber-900/40 text-amber-300 text-[10px] border border-amber-700/50">⚡ Flash</span>` : ''}
                        </div>
                    </td>
                    <td class="py-3 px-4 text-right">
                        <div class="flex items-center justify-end gap-2">
                            <button onclick="window.auroraSeller.editProduct('${prod.id}')" class="p-2 rounded-lg bg-slate-800 hover:bg-cyan-500 hover:text-black text-slate-300 transition-colors" title="Edit">
                                <i data-lucide="edit-3" class="w-4 h-4"></i>
                            </button>
                            <button onclick="window.auroraSeller.deleteProduct('${prod.id}')" class="p-2 rounded-lg bg-slate-800 hover:bg-rose-600 text-slate-300 hover:text-white transition-colors" title="Delete">
                                <i data-lucide="trash" class="w-4 h-4"></i>
                            </button>
                        </div>
                    </td>
                </tr>
            `;
        }).join('');

        if (window.lucide) window.lucide.createIcons();
    }

    updateStats() {
        const totalProds = this.products.length;
        const totalValue = this.products.reduce((sum, p) => sum + (p.price * (p.stock || 0)), 0);
        const outOfStock = this.products.filter(p => !p.stock || p.stock <= 0).length;

        const statProdsEl = document.getElementById('stat-total-products');
        const statValueEl = document.getElementById('stat-total-value');
        const statOutEl = document.getElementById('stat-out-stock');

        if (statProdsEl) statProdsEl.textContent = totalProds;
        if (statValueEl) statValueEl.textContent = `Rs. ${totalValue.toLocaleString()}`;
        if (statOutEl) statOutEl.textContent = outOfStock;
    }

    // Save Store Settings
    async saveStoreSettings(e) {
        if (e) e.preventDefault();

        const whatsapp = document.getElementById('setting-whatsapp')?.value.trim();
        const name = document.getElementById('setting-store-name')?.value.trim();
        const colombo = parseFloat(document.getElementById('setting-fee-colombo')?.value) || 350;
        const island = parseFloat(document.getElementById('setting-fee-islandwide')?.value) || 450;

        const settingsData = {
            whatsapp: whatsapp || '+94742197320',
            name: name || 'AURORA CLOTHING STORE',
            currency: 'LKR',
            currencySymbol: 'Rs.',
            deliveryFeeColombo: colombo,
            deliveryFeeIslandwide: island,
            freeDeliveryThreshold: 15000
        };

        if (window.auroraDB) {
            await window.auroraDB.saveSetting('storeInfo', settingsData);
            this.showToast('✅ Store Settings & WhatsApp Saved!', 'success');
        }
    }

    // Data Export & Import
    async exportStoreData() {
        if (window.auroraDB) {
            await window.auroraDB.exportJSON();
            this.showToast('📁 Store backup exported to JSON!', 'success');
        }
    }

    async importStoreData(event) {
        const file = event.target.files[0];
        if (!file) return;

        const reader = new FileReader();
        reader.onload = async (e) => {
            try {
                await window.auroraDB.importJSON(e.target.result);
                await this.loadProducts();
                this.renderInventoryTable();
                this.updateStats();
                this.showToast('🎉 Backup restored successfully!', 'success');
            } catch (err) {
                this.showToast('Failed to parse backup file.', 'error');
            }
        };
        reader.readAsText(file);
    }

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

// Global Singleton Seller Hub
document.addEventListener('DOMContentLoaded', () => {
    window.auroraSeller = new AuroraSellerHub();
});
