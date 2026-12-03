<template>
  <header class="nav-wrapper">
    <!-- 即時報價 Ticker -->
    <div class="ticker-bar">
      <div class="ticker-inner">
        <span class="ticker-live">
          <i class="pi pi-circle-fill ticker-dot" />
          <span class="ticker-live-text">即時市場報價</span>
        </span>
        <span class="ticker-sep">|</span>
        <span>
          XAG/USD：
          <b class="ticker-val">{{ xagUsd }}</b>
        </span>
        <span class="ticker-sep">|</span>
        <span>
          USD/TWD：
          <b class="ticker-val">{{ usdTwd }}</b>
        </span>
      </div>
    </div>

    <RouterLink to="/" class="navbar-brand">
      <img src="@/assets/img/logo.png" alt="" class="brand-logo" />
      <span class="brand-text storefront-titling" lang="en">SILVER LORD</span>
    </RouterLink>

    <nav class="navbar-links" :lang="locale">
      <RouterLink to="/order-query" class="nav-link nav-hide-xs" :class="{ active: route.path === '/order-query' }">
        {{ t('orderQuery.title') }}
      </RouterLink>
      <RouterLink to="/payment" class="nav-link nav-hide-xs" exact-active-class="active">
        {{ t('payment.title') }}
      </RouterLink>

      <RouterLink to="/cart" class="cart-btn" :aria-label="t('nav.cart')">
        <i class="pi pi-shopping-cart" />
        <span v-if="cartCount > 0" class="cart-badge">{{ cartCount }}</span>
      </RouterLink>

      <Select
        v-model="currentLocale"
        :options="localeOptions"
        option-label="label"
        option-value="value"
        class="language-select locale-select nav-hide-xs"
        overlay-class="language-options"
        aria-label="語言 / Language"
        @change="onLocaleChange" />

      <button ref="menuButton" class="hamburger" :aria-label="t('nav.menu')" :aria-expanded="drawerOpen" @click="drawerOpen = true">
        <i class="pi pi-bars" />
      </button>
    </nav>

    <!-- Drawer -->
    <Drawer v-model:visible="drawerOpen" position="right" class="nav-drawer"
      :aria-label="t('nav.menu')" :show-close-icon="false" @after-hide="menuButton?.focus()"
      :pt="{ root: { style: 'width: min(10.5rem, 100vw); background: #0f172a; border: 0;' } }">
      <nav class="drawer-nav">
        <RouterLink to="/" class="drawer-link" :class="{ active: route.path === '/' }" autofocus @click="drawerOpen = false">
          <span class="drawer-link-content">
            <i class="pi pi-home" />
            {{ t('nav.products') }}
          </span>
        </RouterLink>
        <RouterLink to="/order-query" class="drawer-link" :class="{ active: route.path === '/order-query' }"
          @click="drawerOpen = false">
          <span class="drawer-link-content">
            <i class="pi pi-search" />
            {{ t('orderQuery.title') }}
          </span>
        </RouterLink>
        <RouterLink to="/payment" class="drawer-link" exact-active-class="active" @click="drawerOpen = false">
          <span class="drawer-link-content">
            <i class="pi pi-credit-card" aria-hidden="true" />
            {{ t('payment.title') }}
          </span>
        </RouterLink>
        <RouterLink to="/cart" class="drawer-link" :class="{ active: route.path === '/cart' }"
          @click="drawerOpen = false">
          <span class="drawer-link-content">
            <i class="pi pi-shopping-cart" />
            {{ t('nav.cart') }}
            <span v-if="cartCount > 0" class="drawer-badge">{{ cartCount }}</span>
          </span>
        </RouterLink>
      </nav>

      <template #footer>
        <Select v-model="currentLocale" :options="localeOptions" option-label="label" option-value="value"
          class="language-select drawer-language"
          overlay-class="language-options drawer-language-options"
          aria-label="語言 / Language"
          @change="onLocaleChange" />
        <button class="drawer-close" type="button" :aria-label="t('nav.closeMenu')" @click="drawerOpen = false">
          <i class="pi pi-times" aria-hidden="true" />
        </button>
      </template>
    </Drawer>
  </header>
</template>

<script setup lang="ts">
import { computed, ref, onMounted } from 'vue'
import { useI18n } from 'vue-i18n'
import { RouterLink, useRoute } from 'vue-router'
import Select from 'primevue/select'
import Drawer from 'primevue/drawer'
import { useCartStore } from '@/stores/cart'
import { usePriceStore } from '@/stores/price'
import { setLocale, type Locale } from '@/i18n'

const { t, locale } = useI18n()
const route = useRoute()
const cart = useCartStore()
const priceStore = usePriceStore()

const drawerOpen = ref(false)
const menuButton = ref<HTMLButtonElement | null>(null)

const cartCount = computed(() => cart.items.reduce((sum, i) => sum + i.quantity, 0))

const xagUsd = computed(() =>
  priceStore.snapshot?.xag_usd ? priceStore.snapshot.xag_usd.toFixed(2) : '—'
)
const usdTwd = computed(() =>
  priceStore.snapshot?.usd_twd ? priceStore.snapshot.usd_twd.toFixed(2) : '—'
)

const currentLocale = ref<Locale>(locale.value as Locale)
const localeOptions = [
  { label: '中文', value: 'zh-TW' },
  { label: 'English', value: 'en' },
  { label: '日本語', value: 'ja' },
]
function onLocaleChange() {
  setLocale(currentLocale.value)
}

onMounted(() => {
  if (!priceStore.snapshot) priceStore.fetchPrice()
})
</script>

<style scoped>
.nav-wrapper {
  box-sizing: border-box;
  position: sticky;
  top: 0;
  z-index: 100;
  display: grid;
  grid-template-columns: minmax(0, 1fr) auto minmax(0, 1fr);
  grid-template-areas: "quotes brand links";
  align-items: center;
  gap: 0 0.75rem;
  min-height: var(--storefront-header-height);
  padding: 0 clamp(0.75rem, 1.4vw, 1.5rem);
  background: #0f172a;
}

/* ── Ticker ── */
.ticker-bar {
  grid-area: quotes;
  min-width: 0;
  color: #94a3b8;
  font-size: 0.72rem;
  font-family: var(--site-type), 'Courier New', monospace;
  letter-spacing: 0.02em;
  overflow: hidden;
}

.ticker-inner {
  display: flex;
  align-items: center;
  gap: clamp(0.4rem, 0.72vw, 0.85rem);
  white-space: nowrap;
  overflow-x: auto;
  scrollbar-width: none;
}

.ticker-inner::-webkit-scrollbar {
  display: none;
}

.ticker-live {
  display: flex;
  align-items: center;
  gap: 0.4rem;
  color: #e2e8f0;
  font-weight: 600;
  font-family: var(--site-type), Inter, system-ui, sans-serif;
  white-space: nowrap;
}

.ticker-dot {
  font-size: 0.5rem;
  color: #4ade80;
  animation: pulse-dot 2s infinite;
}

@keyframes pulse-dot {

  0%,
  100% {
    opacity: 1;
  }

  50% {
    opacity: 0.3;
  }
}

.ticker-sep {
  color: #334155;
  user-select: none;
}

.ticker-val {
  color: #f8fafc;
  font-weight: 700;
}

/* ── Navbar ── */
.navbar-brand {
  grid-area: brand;
  justify-self: center;
  display: flex;
  align-items: center;
  gap: 0.6rem;
  white-space: nowrap;
  color: #f1f5f9;
  text-decoration: none;
}

.brand-logo {
  height: 1.65rem;
  width: auto;
  filter: brightness(0) invert(1);
  opacity: 0.85;
}

.brand-text {
  position: relative;
  top: 2px;
  font-size: 1.5rem;
  letter-spacing: 0.13em;
  line-height: 1.15;
  color: #f1f5f9;
}

.navbar-links {
  grid-area: links;
  justify-self: end;
  display: flex;
  align-items: center;
  gap: 0.25rem;
}

.nav-link {
  color: #94a3b8;
  font-size: 0.9rem;
  font-weight: 500;
  padding: 0.4rem 0.75rem;
  border-radius: 6px;
  transition: color 0.15s, background 0.15s;
  text-decoration: none;
  white-space: nowrap;
  position: relative;
}

.nav-link:hover {
  color: #f1f5f9;
  background: rgba(255, 255, 255, 0.06);
}

.nav-link.active {
  color: #fff;
  font-weight: 600;
}

.nav-link.active::after {
  content: '';
  position: absolute;
  bottom: -4px;
  left: 0.75rem;
  right: 0.75rem;
  height: 2px;
  background: white;
  border-radius: 2px;
}

.cart-btn {
  position: relative;
  display: flex;
  align-items: center;
  justify-content: center;
  width: 2.5rem;
  height: 2.5rem;
  color: #94a3b8;
  border-radius: 8px;
  transition: color 0.15s, background 0.15s;
  margin: 0 0.25rem;
  font-size: 1.15rem;
}

.cart-btn:hover {
  color: white;
  background: rgba(255, 255, 255, 0.08);
}

.cart-badge {
  position: absolute;
  top: 2px;
  right: 2px;
  background: #ef4444;
  color: white;
  font-size: 0.6rem;
  font-weight: 700;
  border-radius: 9999px;
  min-width: 1.1rem;
  height: 1.1rem;
  display: flex;
  align-items: center;
  justify-content: center;
  padding: 0 3px;
  line-height: 1;
}

.locale-select {
  width: 5.75rem;
  margin-left: 0.25rem;
}

.drawer-language {
  width: 6rem;
  min-height: 2.75rem;
  align-items: center;
}

.drawer-language :deep(.p-select-label) {
  padding-inline-end: 0.25rem;
}

.language-select.p-select {
  --p-select-background: transparent;
  --p-select-border-color: transparent;
  --p-select-hover-border-color: #475569;
  --p-select-focus-border-color: #94a3b8;
  --p-select-color: #e2e8f0;
  --p-select-dropdown-color: #94a3b8;
  --p-select-dropdown-width: 1.5rem;
  --p-select-shadow: none;
  font-size: 0.85rem;
}

/* ── 漢堡 ── */
.hamburger {
  display: none;
  align-items: center;
  justify-content: center;
  width: 2.5rem;
  height: 2.5rem;
  background: none;
  border: none;
  color: #94a3b8;
  font-size: 1.2rem;
  border-radius: 8px;
  cursor: pointer;
  transition: color 0.15s, background 0.15s;
  margin-left: 0.25rem;
}

.hamburger:hover {
  color: white;
  background: rgba(255, 255, 255, 0.08);
}

/* ── Drawer 內容 ── */
.drawer-nav {
  display: flex;
  flex-direction: column;
  gap: 0.25rem;
  padding: max(1rem, env(safe-area-inset-top)) 0 1rem;
}

.drawer-link {
  display: flex;
  border-radius: 8px;
  color: #dee6ef;
  font-size: 0.95rem;
  letter-spacing: 0.045em;
  text-decoration: none;
  transition: color 0.15s;
}

.drawer-link-content {
  display: flex;
  align-items: center;
  width: min-content;
  word-break: keep-all;
  gap: 0.55rem;
  padding: 0.85rem 0.625rem;
  border-radius: inherit;
  transition: background-color 0.15s;
}

.drawer-link:hover {
  color: #f1f5f9;
}

.drawer-link:hover .drawer-link-content {
  background: rgba(255, 255, 255, 0.07);
}

.drawer-link.active {
  color: #fff;
}

.drawer-link.active .drawer-link-content {
  background: rgba(255, 255, 255, 0.1);
}

.drawer-badge {
  margin-left: auto;
  background: #ef4444;
  color: white;
  font-size: 0.7rem;
  border-radius: 9999px;
  min-width: 1.3rem;
  height: 1.3rem;
  display: flex;
  align-items: center;
  justify-content: center;
  padding: 0 4px;
}

.drawer-close {
  display: grid;
  place-items: center;
  width: 2.75rem;
  height: 2.75rem;
  padding: 0;
  border: 0;
  border-radius: 50%;
  background: transparent;
  color: #cbd5e1;
  cursor: pointer;
}

.drawer-close:hover,
.drawer-close:focus-visible {
  color: #fff;
  background: rgba(255, 255, 255, 0.08);
}

/* ── RWD ── */
@media (60rem < width <= 80rem) {
  .navbar-links { gap: 0; }
  .nav-link { padding-inline: 0.3rem; }
  .nav-link.active::after { inset-inline: 0.3rem; }
  .cart-btn { margin: 0; }
}

@media (60rem < width <= 70rem) {
  .navbar-links:lang(en) .nav-link {
    width: min-content;
    text-align: center;
    white-space: normal;
    line-height: 1.15;
  }
}

@media (max-width: 60rem) {
  .nav-wrapper {
    grid-template-areas: "quotes quotes quotes" ". brand links";
    grid-template-rows: 1.5rem 3rem;
    gap: 0;
    padding: 0 0.5rem;
  }

  .ticker-bar {
    justify-self: center;
    max-width: 100%;
  }

  .nav-hide-xs {
    display: none;
  }

  .hamburger {
    display: flex;
  }

  .brand-text {
    font-size: 1.18rem;
  }

  .brand-logo {
    height: 1.45rem;
  }

  .navbar-links {
    gap: 0;
  }

  .cart-btn, .hamburger {
    width: 2.25rem;
    margin: 0;
  }
}

@media (max-width: 640px) {
  .ticker-live-text, .ticker-val { -webkit-text-stroke: 0.032em currentColor; }
  .brand-text { -webkit-text-stroke: 0.013em currentColor; }
}

@media (max-width: 22rem) {
  .ticker-live-text { display: none; }
  .navbar-brand { gap: 0.35rem; }
  .brand-text { font-size: 1rem; }
}
</style>

<!-- Drawer 深色主題覆寫（non-scoped） -->
<style>
body:has(.nav-wrapper) {
  margin: 0;
  --storefront-header-height: 3rem;
}

@media (max-width: 60rem) {
  body:has(.nav-wrapper) {
    --storefront-header-height: 4.5rem;
  }
}

.language-options.p-select-overlay {
  --p-select-overlay-background: #0f172a;
  --p-select-option-selected-background: #1e293b;
  --p-select-option-selected-focus-background: #334155;
  --p-select-option-selected-color: #f1f5f9;
  --p-select-option-selected-focus-color: #fff;
}

.nav-drawer .p-drawer-header {
  display: none;
}

.nav-drawer .p-drawer-content {
  background: #0f172a;
  padding: 0 0.875rem;
  display: flex;
  flex-direction: column;
  flex: 1;
  overflow-y: auto;
}

.nav-drawer .p-drawer-footer {
  display: flex;
  align-items: center;
  justify-content: space-between;
  padding: 0 0.25rem max(1.5rem, env(safe-area-inset-bottom)) 0.875rem;
}

@font-face {
  font-family: 'Drawer Sans Thin';
  src: url('@/assets/fonts/drawer-sans-thin.woff') format('woff');
  font-weight: 100;
  font-display: swap;
}

.nav-drawer .drawer-link,
.nav-drawer .drawer-badge,
.nav-drawer .p-select-label,
.drawer-language-options .p-select-option-label {
  font-family: var(--site-type), 'Drawer Sans Thin', 'PingFang TC', sans-serif;
  font-weight: 100;
}

/* locale select panel */
.p-select-overlay {
  --p-select-overlay-background: #1e293b;
  --p-select-overlay-border-color: #334155;
  --p-select-overlay-color: #94a3b8;
  --p-select-option-color: #94a3b8;
  --p-select-option-focus-background: rgba(255, 255, 255, 0.08);
  --p-select-option-focus-color: #f1f5f9;
  --p-select-option-selected-background: rgba(255, 255, 255, 0.1);
  --p-select-option-selected-color: #f1f5f9;
  --p-select-option-selected-focus-background: rgba(255, 255, 255, 0.12);
  font-size: 0.85rem;
}
</style>
