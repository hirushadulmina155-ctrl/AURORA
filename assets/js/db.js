/**
 * AURORA Online Store - IndexedDB Persistent Storage Layer
 * Allows storing large images, products, inventory, orders & settings offline/locally.
 */

const DB_NAME = 'AuroraStoreDB';
const DB_VERSION = 1;

class AuroraDatabase {
    constructor() {
        this.db = null;
        this.initPromise = this.init();
    }

    async init() {
        return new Promise((resolve, reject) => {
            const request = indexedDB.open(DB_NAME, DB_VERSION);

            request.onupgradeneeded = (event) => {
                const db = event.target.result;

                // Products Store
                if (!db.objectStoreNames.contains('products')) {
                    const productStore = db.createObjectStore('products', { keyPath: 'id' });
                    productStore.createIndex('category', 'category', { unique: false });
                    productStore.createIndex('isFeatured', 'isFeatured', { unique: false });
                    productStore.createIndex('createdAt', 'createdAt', { unique: false });
                }

                // Orders Store
                if (!db.objectStoreNames.contains('orders')) {
                    const orderStore = db.createObjectStore('orders', { keyPath: 'id' });
                    orderStore.createIndex('createdAt', 'createdAt', { unique: false });
                }

                // Settings Store
                if (!db.objectStoreNames.contains('settings')) {
                    db.createObjectStore('settings', { keyPath: 'key' });
                }
            };

            request.onsuccess = async (event) => {
                this.db = event.target.result;
                await this.seedInitialDataIfEmpty();
                resolve(this.db);
            };

            request.onerror = (event) => {
                console.error('IndexedDB Error:', event.target.error);
                reject(event.target.error);
            };
        });
    }

    async ready() {
        if (!this.db) {
            await this.initPromise;
        }
        return this.db;
    }

    async seedInitialDataIfEmpty() {
        const count = await this.countProducts();
        if (count === 0) {
            const initialProducts = [
                {
                    id: 'aurora-prod-001',
                    name: 'AURORA Cyber Glow Heavyweight Hoodie',
                    tagline: 'Signature 450GSM Organic French Terry with Iridescent Aurora Back-Print',
                    category: 'Streetwear',
                    price: 8500,
                    originalPrice: 12000,
                    discount: 29,
                    stock: 24,
                    sizes: ['S', 'M', 'L', 'XL'],
                    colors: ['#000000', '#1a102f', '#06202a'],
                    images: ['assets/images/hoodie.jpg'],
                    description: 'Crafted from ultra-heavyweight 450GSM cotton. Features high-definition iridescent Aurora Borealis artwork with luminescent accents that react dynamically under ambient lighting. Relaxed drop-shoulder boxy luxury fit.',
                    isFeatured: true,
                    isFlashDeal: true,
                    rating: 4.9,
                    reviewsCount: 48,
                    createdAt: Date.now() - 1000000
                },
                {
                    id: 'aurora-prod-002',
                    name: 'AURORA Iridescent Hologram Oversized Tee',
                    tagline: 'Premium 280GSM Compact Cotton with Prism Reflective Typography',
                    category: 'T-Shirts',
                    price: 4800,
                    originalPrice: 6500,
                    discount: 26,
                    stock: 35,
                    sizes: ['S', 'M', 'L', 'XL', 'XXL'],
                    colors: ['#000000', '#11131f'],
                    images: ['assets/images/tshirt.jpg'],
                    description: 'The definitive luxury basic. Features holographic micro-prism branding engineered with heat-sealed Japanese vinyl. Pre-shrunk luxury cotton with seamless reinforced crewneck.',
                    isFeatured: true,
                    isFlashDeal: true,
                    rating: 5.0,
                    reviewsCount: 62,
                    createdAt: Date.now() - 2000000
                },
                {
                    id: 'aurora-prod-003',
                    name: 'AURORA Tech-Nomad Glow Bomber Jacket',
                    tagline: 'Waterproof Matte Obsidian Shell with Ambient Cyan Electroluminescent Trims',
                    category: 'Jackets',
                    price: 14900,
                    originalPrice: 19500,
                    discount: 24,
                    stock: 12,
                    sizes: ['M', 'L', 'XL'],
                    colors: ['#000000', '#0a192f'],
                    images: ['assets/images/jacket.jpg'],
                    description: 'Next-generation tactical streetwear. Featuring water-repellent matte obsidian technical nylon, waterproof iridescent dual-zippers, and ergonomic magnetic utility pockets.',
                    isFeatured: true,
                    isFlashDeal: false,
                    rating: 4.9,
                    reviewsCount: 31,
                    createdAt: Date.now() - 3000000
                },
                {
                    id: 'aurora-prod-004',
                    name: 'AURORA Shadow-Mesh Tactical Cargo Pants',
                    tagline: 'Ripstop Heavyweight Technical Cotton with 8-Pocket Modular Layout',
                    category: 'Pants',
                    price: 6900,
                    originalPrice: 9000,
                    discount: 23,
                    stock: 18,
                    sizes: ['30', '32', '34', '36'],
                    colors: ['#050505', '#161922'],
                    images: ['https://images.unsplash.com/photo-1517445312882-bc9910d016b7?w=800&auto=format&fit=crop&q=80'],
                    description: 'Designed for urban movement. Constructed with abrasion-resistant ripstop weave, adjustable tactical cinch cords, metal D-rings, and deep waterproof utility pockets.',
                    isFeatured: false,
                    isFlashDeal: true,
                    rating: 4.8,
                    reviewsCount: 27,
                    createdAt: Date.now() - 4000000
                },
                {
                    id: 'aurora-prod-005',
                    name: 'AURORA Midnight Silk Slip Evening Dress',
                    tagline: 'Pure 22-Momme Mulberry Silk with Shimmering Aurora Drape',
                    category: 'Women',
                    price: 9200,
                    originalPrice: 13000,
                    discount: 29,
                    stock: 15,
                    sizes: ['XS', 'S', 'M', 'L'],
                    colors: ['#09090e', '#1c0d24'],
                    images: ['https://images.unsplash.com/photo-1539109136881-3be0616acf4b?w=800&auto=format&fit=crop&q=80'],
                    description: 'Sophisticated elegance. Premium 100% natural mulberry silk with bias-cut silhouette that gently hugs contours. Drapes gracefully with subtle dual-tone shimmering sheen.',
                    isFeatured: true,
                    isFlashDeal: false,
                    rating: 4.9,
                    reviewsCount: 19,
                    createdAt: Date.now() - 5000000
                },
                {
                    id: 'aurora-prod-006',
                    name: 'AURORA Obsidian Minimalist Metal-Badge Cap',
                    tagline: 'Structured 6-Panel Brushed Twill with Matte Titanium Aurora Plate',
                    category: 'Accessories',
                    price: 2900,
                    originalPrice: 3800,
                    discount: 24,
                    stock: 40,
                    sizes: ['FREE SIZE'],
                    colors: ['#000000'],
                    images: ['https://images.unsplash.com/photo-1588850561407-ed78c282e89b?w=800&auto=format&fit=crop&q=80'],
                    description: 'Sleek luxury headwear. Brushed twill fabric with laser-engraved titanium emblem and adjustable leather buckle back-strap for all-day comfort.',
                    isFeatured: false,
                    isFlashDeal: true,
                    rating: 4.7,
                    reviewsCount: 54,
                    createdAt: Date.now() - 6000000
                }
            ];

            for (const prod of initialProducts) {
                await this.saveProduct(prod);
            }

            // Seed default store settings
            await this.saveSetting('storeInfo', {
                name: 'AURORA CLOTHING STORE',
                whatsapp: '+94742197320', // Seller WhatsApp number (0742197320)
                currency: 'LKR',
                currencySymbol: 'Rs.',
                deliveryFeeColombo: 350,
                deliveryFeeIslandwide: 450,
                freeDeliveryThreshold: 15000,
                flashSaleEnd: Date.now() + (3 * 24 * 60 * 60 * 1000) // 3 days from now
            });

            console.log('AURORA DB initialized with initial luxury catalog!');
        }
    }

    // Product Operations
    async getAllProducts() {
        await this.ready();
        return new Promise((resolve, reject) => {
            const transaction = this.db.transaction(['products'], 'readonly');
            const store = transaction.objectStore('products');
            const request = store.getAll();

            request.onsuccess = () => resolve(request.result || []);
            request.onerror = () => reject(request.error);
        });
    }

    async getProductById(id) {
        await this.ready();
        return new Promise((resolve, reject) => {
            const transaction = this.db.transaction(['products'], 'readonly');
            const store = transaction.objectStore('products');
            const request = store.get(id);

            request.onsuccess = () => resolve(request.result);
            request.onerror = () => reject(request.error);
        });
    }

    async saveProduct(product) {
        await this.ready();
        return new Promise((resolve, reject) => {
            const transaction = this.db.transaction(['products'], 'readwrite');
            const store = transaction.objectStore('products');
            
            // Ensure proper calculations
            if (product.originalPrice && product.price) {
                const orig = parseFloat(product.originalPrice);
                const curr = parseFloat(product.price);
                if (orig > curr) {
                    product.discount = Math.round(((orig - curr) / orig) * 100);
                } else {
                    product.discount = 0;
                }
            }
            if (!product.createdAt) {
                product.createdAt = Date.now();
            }
            if (!product.rating) product.rating = 5.0;
            if (!product.reviewsCount) product.reviewsCount = 1;

            const request = store.put(product);

            request.onsuccess = () => {
                window.dispatchEvent(new CustomEvent('aurora-db-updated', { detail: { type: 'product', data: product } }));
                resolve(product);
            };
            request.onerror = () => reject(request.error);
        });
    }

    async deleteProduct(id) {
        await this.ready();
        return new Promise((resolve, reject) => {
            const transaction = this.db.transaction(['products'], 'readwrite');
            const store = transaction.objectStore('products');
            const request = store.delete(id);

            request.onsuccess = () => {
                window.dispatchEvent(new CustomEvent('aurora-db-updated', { detail: { type: 'delete', id } }));
                resolve(true);
            };
            request.onerror = () => reject(request.error);
        });
    }

    async countProducts() {
        await this.ready();
        return new Promise((resolve, reject) => {
            const transaction = this.db.transaction(['products'], 'readonly');
            const store = transaction.objectStore('products');
            const request = store.count();

            request.onsuccess = () => resolve(request.result);
            request.onerror = () => reject(request.error);
        });
    }

    // Settings Operations
    async getSetting(key) {
        await this.ready();
        return new Promise((resolve, reject) => {
            const transaction = this.db.transaction(['settings'], 'readonly');
            const store = transaction.objectStore('settings');
            const request = store.get(key);

            request.onsuccess = () => resolve(request.result ? request.result.value : null);
            request.onerror = () => reject(request.error);
        });
    }

    async saveSetting(key, value) {
        await this.ready();
        return new Promise((resolve, reject) => {
            const transaction = this.db.transaction(['settings'], 'readwrite');
            const store = transaction.objectStore('settings');
            const request = store.put({ key, value });

            request.onsuccess = () => resolve(true);
            request.onerror = () => reject(request.error);
        });
    }

    // Orders Operations
    async saveOrder(order) {
        await this.ready();
        return new Promise((resolve, reject) => {
            const transaction = this.db.transaction(['orders'], 'readwrite');
            const store = transaction.objectStore('orders');
            if (!order.id) order.id = 'ORD-' + Date.now().toString(36).toUpperCase();
            if (!order.createdAt) order.createdAt = Date.now();

            const request = store.put(order);
            request.onsuccess = () => resolve(order);
            request.onerror = () => reject(request.error);
        });
    }

    async getAllOrders() {
        await this.ready();
        return new Promise((resolve, reject) => {
            const transaction = this.db.transaction(['orders'], 'readonly');
            const store = transaction.objectStore('orders');
            const request = store.getAll();

            request.onsuccess = () => resolve(request.result || []);
            request.onerror = () => reject(request.error);
        });
    }

    // Export & Import backup
    async exportJSON() {
        const products = await this.getAllProducts();
        const settings = await this.getSetting('storeInfo');
        const orders = await this.getAllOrders();

        const backup = {
            brand: 'AURORA',
            version: '1.0',
            timestamp: new Date().toISOString(),
            data: {
                products,
                settings,
                orders
            }
        };

        const blob = new Blob([JSON.stringify(backup, null, 2)], { type: 'application/json' });
        const url = URL.createObjectURL(blob);
        const a = document.createElement('a');
        a.href = url;
        a.download = `aurora_store_backup_${Date.now()}.json`;
        a.click();
        URL.revokeObjectURL(url);
    }

    async importJSON(jsonData) {
        try {
            const parsed = typeof jsonData === 'string' ? JSON.parse(jsonData) : jsonData;
            if (parsed.data && Array.isArray(parsed.data.products)) {
                for (const p of parsed.data.products) {
                    await this.saveProduct(p);
                }
            }
            if (parsed.data && parsed.data.settings) {
                await this.saveSetting('storeInfo', parsed.data.settings);
            }
            window.dispatchEvent(new CustomEvent('aurora-db-updated', { detail: { type: 'imported' } }));
            return true;
        } catch (e) {
            console.error('Import failed:', e);
            throw e;
        }
    }
}

// Global Singleton Instance
window.auroraDB = new AuroraDatabase();
