<template>
  <div class="product-card" :class="{ updating: priceStore.loading }">

    <!-- 圖片區 4:5 -->
    <RouterLink :to="`/products/${product.id}`" class="image-wrap">
      <img
        :src="resolveImage(product.image_url)"
        :alt="product.name"
        class="product-image"
        @error="(e: any) => { e.target.src = '/placeholder.svg' }"
      />
      <div class="image-overlay" />
      <span class="type-badge" :class="product.product_type === 'pre_order' ? 'pre-order' : (product.stock_qty === 0 ? 'restocking' : 'in-stock')">
        {{ product.product_type === 'pre_order' ? t('product.preOrder') : (product.stock_qty === 0 ? t('product.insufficientStock') : t('product.inStock')) }}
      </span>
    </RouterLink>

    <!-- 資訊區 -->
    <div class="product-body">
      <RouterLink :to="`/products/${product.id}`" class="product-name-link">
        <h3 class="product-name">{{ product.name }}</h3>
      </RouterLink>
      <p class="product-desc">{{ product.description }}</p>

      <div class="product-meta">
        <span>{{ t('product.weight') }}: {{ product.weight }} toz</span>
        <span v-if="product.product_type === 'in_stock' && product.stock_qty === 0" class="out-of-stock">
          {{ t('product.insufficientStock') }}
        </span>
        <span v-else-if="product.product_type === 'pre_order' && product.expected_arrival" class="arrival">
          {{ t('product.expectedArrival') }}: {{ product.expected_arrival }}
        </span>
      </div>

      <div class="price-row" :class="{ flash: flashing }">
        <span class="price-label">NT$</span>
        <span class="price-value">{{ product.price.toLocaleString() }}</span>
      </div>

      <!-- 數量 + 加入購物車 -->
      <div class="cart-row" :class="{ disabled: isSoldOut || isCartFull }">
        <QtyInput
          v-model="qty"
          :max="product.product_type === 'in_stock' ? remaining : undefined"
          :disabled="isSoldOut || isCartFull"
        />
        <button class="add-btn" :disabled="isSoldOut || isCartFull" @click.prevent="addToCart">
          <i class="pi pi-shopping-cart" />
          {{ isCartFull ? t('product.cartFull') : t('product.addToCart') }}
        </button>
      </div>

      <div class="countdown-bar">
        <ProgressBar :value="countdownPercent" :show-value="false" class="countdown-progress" />
      </div>
    </div>
  </div>
</template>

<script setup lang="ts">
import { computed, ref, watch } from 'vue'
import { useI18n } from 'vue-i18n'
import { useToast } from 'primevue/usetoast'
import { RouterLink } from 'vue-router'
import ProgressBar from 'primevue/progressbar'
import { usePriceStore } from '@/stores/price'
import { useCartStore } from '@/stores/cart'
import { resolveImage } from '@/api/image'
import QtyInput from '@/components/shared/QtyInput.vue'

interface Product {
  id: number
  name: string
  description: string
  image_url: string
  image_url_2?: string
  image_url_3?: string
  weight: number
  price: number
  product_type: string
  stock_qty: number
  expected_arrival: string
}

const props = defineProps<{ product: Product }>()

const { t } = useI18n()
const toast = useToast()
const priceStore = usePriceStore()
const cartStore = useCartStore()

const qty = ref(1)
const flashing = ref(false)

const countdownPercent = computed(() => (priceStore.countdown / 60) * 100)
const isSoldOut = computed(() => props.product.product_type === 'in_stock' && props.product.stock_qty === 0)

const cartQty = computed(() => cartStore.items.find(i => i.product_id === props.product.id)?.quantity ?? 0)
const remaining = computed(() =>
  props.product.product_type === 'in_stock' ? props.product.stock_qty - cartQty.value : Infinity
)
const isCartFull = computed(() => props.product.product_type === 'in_stock' && remaining.value <= 0)

watch(
  () => props.product.price,
  () => {
    flashing.value = true
    setTimeout(() => (flashing.value = false), 800)
  },
)

// 報價更新時，若數量超過最新庫存則自動修正
watch(
  () => props.product.stock_qty,
  (newQty) => {
    if (props.product.product_type === 'in_stock' && qty.value > newQty) {
      qty.value = Math.max(1, newQty)
    }
  },
)

function addToCart() {
  if (isSoldOut.value || isCartFull.value) return
  const addQty = isFinite(remaining.value) ? Math.min(qty.value, remaining.value) : qty.value
  cartStore.addItem({
    product_id: props.product.id,
    product_name: props.product.name,
    quantity: addQty,
    unit_price: props.product.price,
    image_url: props.product.image_url,
    stock_qty: props.product.product_type === 'in_stock' ? props.product.stock_qty : undefined,
  })
  toast.add({ severity: 'success', summary: props.product.name, detail: `× ${addQty} ${t('product.addToCart')}`, life: 2000 })
  qty.value = 1
}
</script>

<style scoped>
.product-card {
  background: white;
  border-radius: 2px;
  overflow: hidden;
  box-shadow: 0 1px 6px rgba(0,0,0,0.06);
  border: 1px solid #e8e3dc;
  transition: box-shadow 0.2s, transform 0.2s;
  display: flex;
  flex-direction: column;
}
@media (hover: hover) and (pointer: fine) {
  .product-card:hover {
    box-shadow: 0 10px 30px rgba(0,0,0,0.11);
    transform: translateY(-4px);
  }
  .product-card:hover .product-image { transform: scale(1.04); }
}

/* ── Image 4:5 ── */
.image-wrap {
  position: relative;
  display: block;
  overflow: hidden;
  background: #e2e8f0;
}
.product-image {
  width: 100%;
  aspect-ratio: 4 / 5;
  object-fit: cover;
  display: block;
  transition: transform 0.5s ease;
}
.image-overlay {
  position: absolute;
  inset: 0;
  background: linear-gradient(to top, rgba(0,0,0,0.12) 0%, transparent 45%);
  pointer-events: none;
}
.type-badge {
  position: absolute;
  top: 12px;
  left: 12px;
  font-size: 0.78rem;
  font-weight: 700;
  padding: 4px 12px;
  border-radius: 9999px;
  pointer-events: none;
  letter-spacing: 0.03em;
  box-shadow: 0 2px 6px rgba(0,0,0,0.2);
}
.type-badge.in-stock   { background: #15803d; color: white; }
.type-badge.pre-order  { background: #1d4ed8; color: white; }
.type-badge.restocking { background: #f87171; color: white; }

/* ── Body ── */
.product-body {
  padding: 1.1rem 1.1rem 1rem;
  display: flex;
  flex-direction: column;
  flex: 1;
}

.product-name-link { text-decoration: none; color: inherit; }
.product-name {
  font-family: var(--site-display);
  font-size: 1.05rem;
  font-weight: 600;
  color: #0f172a;
  margin-bottom: 0.35rem;
  line-height: 1.4;
  transition: color 0.15s;
  letter-spacing: 0.01em;
}
.product-name-link:hover .product-name { color: #3d3529; }

.product-desc {
  font-family: var(--site-body);
  color: #64748b;
  font-size: 0.95rem;
  line-height: 1.65;
  margin-bottom: 0.65rem;
  min-height: 2.8em;
  display: -webkit-box;
  -webkit-line-clamp: 2;
  -webkit-box-orient: vertical;
  overflow: hidden;
}

.product-meta {
  font-size: 0.78rem;
  color: #94a3b8;
  display: flex;
  flex-direction: column;
  gap: 0.15rem;
  margin-bottom: 0.65rem;
}
.out-of-stock { color: #ef4444; font-weight: 600; }
.arrival { color: #3b82f6; }

/* Price */
.price-row {
  display: flex;
  align-items: baseline;
  gap: 0.3rem;
  margin-bottom: 0.9rem;
}
.price-label,
.price-value {
  font-family: var(--site-thin);
  font-weight: 100;
}
.price-label { font-size: 0.85rem; color: #475569; letter-spacing: 0.03em; }
.price-value { font-size: 1.55rem; color: #0f172a; line-height: 1; -webkit-text-stroke: 0.008em currentColor; }
.price-row.flash { animation: flash-price 0.8s ease; }
@keyframes flash-price {
  30% { background: #fef9c3; border-radius: 6px; }
  100% { background: transparent; }
}

/* ── Cart Row ── */
.cart-row {
  display: flex;
  flex-wrap: wrap;
  gap: 0.6rem;
  align-items: center;
  margin-bottom: 0.75rem;
}
.cart-row.disabled { opacity: 0.45; pointer-events: none; }


.add-btn {
  flex: 1 1 max-content;
  box-sizing: border-box;
  max-width: 100%;
  background: var(--charcoal);
  color: white;
  border: none;
  border-radius: 8px;
  padding: 0.45rem 0.85rem;
  min-height: 2.2rem;
  font-size: 0.82rem;
  font-weight: 700;
  cursor: pointer;
  display: flex;
  align-items: center;
  justify-content: center;
  gap: 0.4rem;
  transition: background 0.15s;
}
.add-btn:hover:not(:disabled) { background: var(--charcoal-800); }
.add-btn:disabled { background: #94a3b8; cursor: not-allowed; }

/* Countdown */
.countdown-bar { margin-top: auto; }
.countdown-progress { height: 3px !important; }

@media (max-width: 640px) {
  .product-name, .price-value {
    -webkit-text-stroke: 0.034em currentColor;
  }
  .product-desc, .product-meta, .price-label, .type-badge, .add-btn,
  .product-card :deep(.qty-input) {
    -webkit-text-stroke: 0.03em currentColor;
  }
  .product-card :deep(.pi) { -webkit-text-stroke: 0; }
}

@media (max-width: 640px), (pointer: coarse) and (max-width: 60rem) and (max-height: 32rem) {
  .product-card {
    box-sizing: border-box;
    display: grid;
    grid-template-rows: auto 1fr;
    min-height: calc(100vh - var(--storefront-header-height));
    min-height: calc(100dvh - var(--storefront-header-height));
    scroll-margin-top: var(--storefront-header-height);
  }

  /* All cards on this screen use the same photo area, including sold-out rows. */
  .image-wrap {
    --product-info-space: 15rem;
    height: clamp(7rem, calc(100vh - var(--storefront-header-height) - var(--product-info-space) - 2px), 125cqi);
    height: clamp(7rem, calc(100dvh - var(--storefront-header-height) - var(--product-info-space) - 2px), 125cqi);
  }
  @container (max-width: 20rem) {
    .image-wrap { --product-info-space: 18.5rem; }
  }

  .product-image {
    position: absolute;
    inset: 0;
    height: 100%;
    aspect-ratio: auto;
    object-fit: contain;
    background-color: #000;
  }

  .product-body {
    box-sizing: border-box;
    min-width: 0;
    padding: 0.9rem 1rem;
    justify-content: space-between;
  }
  .product-name { margin-top: 0; overflow-wrap: anywhere; }
  .product-desc { margin-top: 0; min-height: 0; }
  .countdown-bar { margin-top: 0; }
  .add-btn { min-height: 2.75rem; }
}

@media (pointer: coarse) and (min-width: 31rem) and (max-width: 60rem) and (max-height: 32rem) and (orientation: landscape) {
  .product-card {
    grid-template-columns: repeat(2, minmax(0, 1fr));
    grid-template-rows: auto;
  }
  .product-body { min-height: 0; }
  .image-wrap { height: auto; }
}
</style>
