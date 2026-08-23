# 🌌 AURORA — Luxury Obsidian Apparel Online Store & Seller Hub

A modern, high-performance web application engineered for **AURORA**, featuring a deep luxury obsidian black theme, glowing Aurora Borealis visual canvas effects, next-level animations, an interactive shopping cart with Sri Lanka islandwide WhatsApp direct checkout, and a **Daraz-style Seller Center** with drag-and-drop photo upload capabilities.

---

## ✨ Features & Capabilities

### 🛍️ 1. Customer Storefront (`index.html`)
- **Luxury Obsidian Theme**: Deep dark matte background (`#06070a`), glassmorphic panels, and glowing cyan/purple aurora gradients.
- **Interactive Canvas Engine**: Flowing fluid Aurora Borealis gradient waves and responsive stardust particles with mouse flashlight interaction.
- **Flash Deals & Countdown**: Daraz-style live ticking countdown timers with percentage discount badges.
- **Dynamic Catalog & Filtering**:
  - Filter drops by category: *Streetwear, T-Shirts, Jackets, Pants, Women's Luxury, Accessories*.
  - Instant live keyword search.
  - Sorting by Price (Low/High), Highest Discount, and Newest Drops.
- **Quick View Modal**: High-res image zoom, size selectors (XS–XXL), quantity controls, stock indicators, and customer reviews.
- **Shopping Cart Drawer**:
  - Auto-calculates subtotal, islandwide delivery fees (Colombo vs. Outstation), and promo discounts (Try code `AURORA10`).
- **Instant WhatsApp Checkout**:
  - Generates a pre-formatted, professional invoice with product names, sizes, quantities, and customer shipping details.
  - Opens WhatsApp Web or the WhatsApp App with one click.
  - Triggers celebratory confetti animations on order placement.

---

### 📦 2. Daraz-Style Seller Center (`seller.html`)
- **Easy Photo Uploading**:
  - Drag-and-drop high-resolution photos or click to browse.
  - Automatic client-side image compression & optimization so photos load blazing fast.
  - Set primary covers, delete images, or paste external image URLs.
- **Real-Time Live Card Preview**:
  - Watch the product card update live as you type product names, prices, discounts, and upload pictures.
- **Automatic Discount Calculator**:
  - Computes the discount percentage in real time from Original vs. Selling price.
- **Inventory Management Table**:
  - Search and filter all listings.
  - 1-click **Stock Toggle** (In Stock / Out of Stock).
  - Edit existing products with instant prefilled forms.
  - Delete items with confirmation.
- **Offline & Persistent Storage**:
  - Powered by **IndexedDB**, allowing storage of hundreds of megabytes of high-quality product photos right in the browser without 5MB localStorage limits.
- **Store & WhatsApp Configuration**:
  - Update the Seller WhatsApp number where orders arrive.
  - Adjust Colombo and Outstation delivery fees.
  - Export/Import full store backups to JSON.

---

## 🚀 How to Run & Use the Store

No Node.js or Python installation is required! You can open the files directly in any web browser:

1. **To view the Customer Store**: Double-click [`index.html`](file:///c:/Users/USER/Documents/New%20folder/AURORA%20ONLINE%20STORE/AURORA%20ONLINE%20STORE/index.html) or open it with Google Chrome / Microsoft Edge / Firefox / Safari.
2. **To add products & manage inventory**: Double-click [`seller.html`](file:///c:/Users/USER/Documents/New%20folder/AURORA%20ONLINE%20STORE/AURORA%20ONLINE%20STORE/seller.html) or click the **"Seller Center"** button in the header.

---

## 📂 Project Architecture

```
AURORA ONLINE STORE/
│
├── index.html                 # Customer shopping storefront
├── seller.html                # Daraz-style Seller Center & upload studio
├── README.md                  # Documentation and user guide
│
└── assets/
    ├── css/
    │   └── style.css          # Luxury dark theme, glowing borders & glassmorphism
    │
    ├── js/
    │   ├── db.js              # IndexedDB storage layer for products & images
    │   ├── aurora-canvas.js   # Interactive Aurora Borealis canvas particle engine
    │   ├── app.js             # Storefront catalog, cart & WhatsApp checkout engine
    │   └── seller.js          # Seller upload studio, live preview & inventory CRUD
    │
    └── images/
        ├── logo.jpg           # Luxury AURORA glowing brand logo
        ├── hoodie.jpg         # Sample 450GSM Cyber Glow Hoodie
        ├── tshirt.jpg         # Sample Hologram Oversized Tee
        └── jacket.jpg         # Sample Tech-Nomad Bomber Jacket
```

---

## 💡 Promo Codes Included
- `AURORA10` — 10% Discount
- `VIP20` — 20% Discount

---

## 📱 Active Dispatch Contact
- **Seller WhatsApp Number:** `+94 74 219 7320` (`0742197320`)
- **Configured In:** `db.js`, `app.js`, `seller.js`, and `seller.html`

