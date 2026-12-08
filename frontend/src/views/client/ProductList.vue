<template>
  <div class="page">
    <Navbar />

    <!-- Hero Banner -->
    <section class="hero" :style="heroBgStyle">
      <div class="hero-overlay" />
      <div class="hero-content">
        <h1 class="hero-title storefront-titling" lang="en">Master True Wealth</h1>
        <button class="hero-cta storefront-titling" lang="en" @click="scrollToProducts">Explore</button>
      </div>
    </section>

    <!-- About Section -->
    <!-- <section class="about-section">
      <div class="section-inner">
        <div class="about-inner">
          <p class="about-label">關於我們</p>
          <blockquote class="about-quote">
            源自全球頂尖鑄幣廠，純粹價值，如實呈現。
          </blockquote>
          <div class="about-divider" />
          <p class="about-body">
            我們精選來自國際知名鑄幣廠與美國權威通路的銀條、銀幣，承諾 99.9% 以上的絕對純度。價格同步國際白銀走勢，讓您在下單瞬間即刻鎖定行情，並由我們以最高效率配送，確保這份實體價值，安全、完整地交付予您。
          </p>
          <div class="about-stats">
            <div class="about-stat">
              <span class="stat-value">99.9%</span>
              <span class="stat-label">純度保證</span>
            </div>
            <div class="stat-sep" />
            <div class="about-stat">
              <span class="stat-value">即時</span>
              <span class="stat-label">鎖定行情</span>
            </div>
            <div class="stat-sep" />
            <div class="about-stat">
              <span class="stat-value">迅速</span>
              <span class="stat-label">效率配送</span>
            </div>
          </div>
        </div>
      </div>
    </section> -->

    <!-- Products Section -->
    <section id="products" ref="productsSection" class="products-section">
      <div class="section-inner">
        <div class="products-header">
          <div>
            <h2 class="products-title">熱銷白銀商品</h2>
            <p class="products-sub">實體白銀，掌握在手的真實財富</p>
          </div>
          <div v-if="priceStore.snapshot" class="price-badge">
            <span class="price-badge-label">下次更新</span>
            <span class="price-badge-countdown">{{ priceStore.countdown }}s</span>
          </div>
        </div>

        <div v-if="loading && !products.length" class="center-msg">
          <ProgressSpinner />
        </div>
        <div v-else-if="error" class="center-msg error-msg">{{ error }}</div>
        <div v-else-if="products.length === 0" class="center-msg">目前沒有上架商品</div>
        <div v-else class="product-grid">
          <ProductCard
            v-for="product in products"
            :key="product.id"
            :product="product"
            :data-in-stock="product.product_type === 'in_stock' && product.stock_qty > 0"
          />
        </div>
      </div>
    </section>

    <Footer />

    <!-- Scroll to top button -->
    <button v-show="showScrollTop" class="scroll-top-btn" @click="scrollToTop" aria-label="回到頂部">
      <i class="pi pi-chevron-up" />
    </button>
  </div>
</template>

<script setup lang="ts">
import { ref, computed, nextTick, onMounted, onUnmounted } from 'vue'
import { useScrollTop } from '@/composables/useScrollTop'
import { useI18n } from 'vue-i18n'
import ProgressSpinner from 'primevue/progressspinner'
import Navbar from '@/components/shared/Navbar.vue'
import Footer from '@/components/shared/Footer.vue'
import ProductCard from '@/components/client/ProductCard.vue'
import { usePriceStore } from '@/stores/price'
import { useCartStore } from '@/stores/cart'
import api from '@/api'
import { resolveImage } from '@/api/image'

const { t } = useI18n()
const priceStore = usePriceStore()
const cartStore = useCartStore()

const { showScrollTop, scrollToTop } = useScrollTop()

const FALLBACK_BANNER = 'https://images.unsplash.com/photo-1610375461246-83df859d849d?auto=format&fit=crop&q=80&w=1920&sat=-100'
const bannerUrl = ref(FALLBACK_BANNER)
const heroBgStyle = computed(() => ({ backgroundImage: `url('${bannerUrl.value}')` }))

const products = ref<any[]>([])
const productsSection = ref<HTMLElement | null>(null)
const loading = ref(false)
const error = ref('')

async function fetchProducts() {
  loading.value = true
  error.value = ''
  try {
    const res = await api.get('/api/v1/products')
    products.value = res.data
    const priceMap: Record<number, number> = {}
    res.data.forEach((p: any) => (priceMap[p.id] = p.price))
    cartStore.updatePrices(priceMap)
  } catch (err: any) {
    error.value = err.userMessage || t('errors.INTERNAL_ERROR')
  } finally {
    loading.value = false
  }
}

let productRequest: Promise<void> | undefined
function refreshProducts() {
  productRequest ??= fetchProducts().finally(() => { productRequest = undefined })
}

async function scrollToProducts() {
  // Match the single-card layout, including phones held in landscape.
  const mobile = window.matchMedia('(max-width: 640px), (pointer: coarse) and (max-width: 60rem) and (max-height: 32rem)').matches
  if (mobile && productRequest) {
    await productRequest
    await nextTick()
  }

  const section = productsSection.value
  if (!section) return
  const card = mobile ? section.querySelector<HTMLElement>('[data-in-stock="true"]') : null
  const target = card ?? section
  const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches
  target.scrollIntoView({ block: 'start', behavior: reducedMotion ? 'instant' : 'smooth' })
}

let productTimer: ReturnType<typeof setInterval>

onMounted(async () => {
  priceStore.startAutoRefresh()
  refreshProducts()
  productTimer = setInterval(refreshProducts, 60_000)
  try {
    const res = await api.get('/api/v1/site-config')
    const { banner_url, banner_custom_url } = res.data
    if (banner_url) bannerUrl.value = resolveImage(banner_url)
    else if (banner_custom_url) bannerUrl.value = banner_custom_url
    // else: 維持預設 FALLBACK_BANNER
  } catch { }
})

onUnmounted(() => {
  priceStore.stopAutoRefresh()
  clearInterval(productTimer)
})
</script>

<style scoped>
.page {
  --section-pad: 5rem;
  min-height: 100vh;
  background: #f8fafc;
  display: flex;
  flex-direction: column;
}

/* ── Hero ── */
.hero {
  position: relative;
  background-size: cover;
  background-position: center;
  min-height: 520px;
  display: flex;
  align-items: center;
  overflow: hidden;
}

.hero-overlay {
  position: absolute;
  inset: 0;
  background: linear-gradient(
    to bottom,
    rgba(36, 36, 36, 0.48),
    rgba(36, 36, 36, 0.72) 34%,
    rgba(36, 36, 36, 0.72) 68%,
    rgba(36, 36, 36, 0.48)
  );
}

.hero-content {
  position: relative;
  z-index: 1;
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 2rem;
  text-align: center;
  max-width: 1280px;
  margin: 0 auto;
  padding: 5.5rem 1.5rem;
  width: 100%;
}

.hero-title {
  font-size: clamp(1.2rem, calc(7vw - 0.1875rem), 4.5rem);
  text-transform: uppercase;
  letter-spacing: 0.12em;
  padding-inline-start: 0.12em;
  line-height: 1.14;
  text-wrap: balance;
  color: #f5f0e8;
  text-shadow: 0 1px 4px rgba(10, 14, 28, 0.6);
  margin: 0;
}

@media (max-width: 640px) {
  .page {
    --section-pad: 3rem;
  }
}

@media (max-width: 480px) {
  .page {
    --section-pad: 1.5rem;
  }

  .hero {
    min-height: 0;
    height: calc(100dvh - var(--storefront-header-height));
  }

  .hero-content {
    gap: 1.5rem;
  }
}

.hero-cta {
  position: relative;
  -webkit-appearance: none;
  appearance: none;
  min-width: 6.375rem;
  min-height: 32px;
  line-height: 1.25;
  background: transparent;
  color: #f5f0e8;
  border: 1px solid rgba(200, 191, 168, 0.8);
  border-radius: 8px;
  padding: 0.3rem calc(0.75rem - 0.12em) 0.3rem 0.75rem;
  font-size: 0.95rem;
  letter-spacing: 0.12em;
  text-transform: uppercase;
  -webkit-text-stroke: 0.015em currentColor;
  cursor: pointer;
  transition: background-color 0.2s, border-color 0.2s, color 0.2s;
}

/* Keep the compact outline easy to tap. */
.hero-cta::after {
  content: '';
  position: absolute;
  inset: -7px -1px;
}

.hero-cta:hover {
  background-color: rgba(200, 191, 168, 0.15);
  border-color: #c8bfa8;
  color: #fff;
}

/* ── About ── */
.about-section {
  background: var(--color-surface, #fff);
  padding: var(--section-pad) 0;
  border-bottom: 1px solid #e8e3dc;
}

.section-inner {
  max-width: 1280px;
  margin: 0 auto;
  padding: 0 1.5rem;
}

.about-inner {
  max-width: 680px;
  margin: 0 auto;
  text-align: center;
}

.about-label {
  font-family: var(--site-body);
  font-size: 0.8rem;
  letter-spacing: 0.2em;
  text-transform: uppercase;
  color: #94a3b8;
  margin-bottom: 1.5rem;
}

.about-quote {
  font-family: var(--site-display);
  font-size: clamp(1.3rem, 2.5vw, 1.75rem);
  font-style: italic;
  font-weight: 500;
  color: #0f172a;
  line-height: 1.55;
  margin: 0 0 1.5rem;
}

.about-divider {
  width: 2.5rem;
  height: 1px;
  background: linear-gradient(to right, transparent, #c8bfa8, transparent);
  margin: 0 auto 1.5rem;
}

.about-body {
  font-family: var(--site-body);
  font-size: 1.1rem;
  color: #475569;
  line-height: 2;
  margin-bottom: 2.5rem;
}

.about-stats {
  display: flex;
  justify-content: center;
  align-items: center;
  gap: 2rem;
}

.about-stat {
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 0.25rem;
}

.stat-value {
  font-family: var(--site-display);
  font-size: 1.4rem;
  font-weight: 700;
  color: #0f172a;
  letter-spacing: 0.04em;
}

.stat-label {
  font-family: var(--site-body);
  font-size: 0.82rem;
  color: #94a3b8;
  letter-spacing: 0.08em;
}

.stat-sep {
  width: 1px;
  height: 2rem;
  background: #e2e8f0;
}

/* ── Products ── */
.products-section {
  scroll-margin-top: var(--storefront-header-height);
  padding: var(--section-pad) 0;
  flex: 1;
}

.products-header {
  display: flex;
  justify-content: space-between;
  align-items: flex-end;
  margin-bottom: 2.5rem;
  flex-wrap: wrap;
  gap: 1rem;
}

.products-title {
  font-family: var(--site-display);
  font-size: 1.9rem;
  font-weight: 700;
  color: #0f172a;
  margin-bottom: 0.35rem;
  margin-top: .5rem;
  letter-spacing: 0.02em;
}

.products-sub {
  font-family: var(--site-body);
  font-style: italic;
  color: #64748b;
  font-size: 1.05rem;
}

.price-badge {
  display: flex;
  align-items: center;
  gap: 0.5rem;
  background: var(--charcoal);
  color: white;
  padding: 0.4rem 0.9rem;
  border-radius: 9999px;
  font-size: 0.8rem;
}

.price-badge-label {
  color: #94a3b8;
}

.price-badge-countdown {
  font-weight: 700;
  font-family: var(--site-type), monospace;
}

@media (max-width: 640px) {
  .products-header {
    flex-direction: column;
    align-items: center;
    text-align: center;
    gap: 0.75rem;
    margin-bottom: 1.5rem;
  }

  .products-title {
    font-family: var(--site-type), 'Playfair Display', Georgia, 'PingFang TC', 'Microsoft JhengHei', sans-serif;
    font-size: 1.625rem;
    margin: 0;
  }

  .products-sub {
    display: none;
  }
}

.product-grid {
  display: grid;
  grid-template-columns: repeat(auto-fill, minmax(260px, 1fr));
  gap: 1.75rem;
}

@media (max-width: 640px), (pointer: coarse) and (max-width: 60rem) and (max-height: 32rem) {
  .product-grid {
    grid-template-columns: minmax(0, 1fr);
    container-type: inline-size;
  }

  /* Keep the scroll control clear of the card's purchase buttons. */
  .scroll-top-btn {
    top: calc(var(--storefront-header-height) - 2.75rem);
    left: 0.5rem;
    right: auto;
    bottom: auto;
    border: 0;
    box-shadow: none;
    background: transparent;
    color: #cbd5e1;
  }
}

.center-msg {
  text-align: center;
  padding: 4rem;
  color: #94a3b8;
}

.error-msg {
  color: #ef4444;
}
</style>
