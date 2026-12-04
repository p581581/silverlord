<template>
  <div class="products-page">
    <div class="section-card">
      <DataTable :value="products" data-key="id" :loading="tableBusy" :pt="productTablePT" :table-style="{ minWidth: '1200px' }" striped-rows @row-reorder="saveProductOrder">
        <Column :header="t('admin.image')" style="width: 100px; white-space: nowrap">
          <template #body="{ data }">
            <img :src="resolveImage(data.image_url)" class="product-thumb" :alt="data.name" :draggable="false" />
          </template>
        </Column>
        <Column :header="t('admin.name')" field="name" style="min-width: 240px" />
        <Column :header="t('admin.productTypeHeader')" class="product-spec-column">
          <template #body="{ data }">
            <Tag
              :value="data.product_type === 'pre_order' ? t('product.preOrder') : t('product.inStock')"
              :severity="data.product_type === 'pre_order' ? 'info' : 'success'"
            />
          </template>
        </Column>
        <Column :header="t('admin.stockQtyHeader')" class="product-spec-column">
          <template #body="{ data }">
            <span v-if="data.product_type === 'in_stock'">
              <span :class="data.stock_qty === 0 ? 'stock-zero' : ''">{{ data.stock_qty }}</span>
            </span>
            <span v-else class="text-muted">—</span>
          </template>
        </Column>
        <Column :header="t('admin.weightHeader')" class="product-spec-column">
          <template #body="{ data }">{{ data.weight }}toz</template>
        </Column>
        <Column :header="t('admin.premiumPercent')">
          <template #body="{ data }">{{ data.premium_percent }}%</template>
        </Column>
        <Column :header="t('admin.laborCost')">
          <template #body="{ data }">NT$ {{ data.labor_cost }}</template>
        </Column>
        <Column header="Price">
          <template #body="{ data }">
            <span class="price-tag">NT$ {{ data.price?.toLocaleString() ?? '-' }}</span>
          </template>
        </Column>
        <Column :header="t('admin.isActive')" style="white-space: nowrap">
          <template #body="{ data }">
            <Tag
              :value="data.is_active ? t('admin.isActive') : t('product.outOfStock')"
              :severity="data.is_active ? 'success' : 'secondary'"
            />
          </template>
        </Column>
        <Column style="width: 180px; min-width: 180px">
          <template #header>
            <div class="actions-header">
              <span>{{ t('admin.config') }}</span>
              <Button
                icon="pi pi-plus"
                class="product-add-btn"
                size="small"
                text
                severity="contrast"
                :aria-label="t('admin.addProduct')"
                :title="t('admin.addProduct')"
                :disabled="tableBusy"
                @click="openDialog()"
              />
            </div>
          </template>
          <template #body="{ data }">
            <div class="action-btns">
              <Button icon="pi pi-pencil" size="small" text :aria-label="t('admin.editProduct')" :disabled="tableBusy" @click="openDialog(data)" />
              <Button
                v-if="data.product_type === 'in_stock'"
                icon="pi pi-warehouse"
                size="small"
                text
                severity="info"
                :disabled="tableBusy"
                :aria-label="t('admin.stockAdjust')"
                :title="t('admin.stockAdjust')"
                @click="openStockModal(data)"
              />
              <span v-else aria-hidden="true" />
              <Button
                :icon="data.is_active ? 'pi pi-eye-slash' : 'pi pi-eye'"
                size="small"
                text
                :severity="data.is_active ? 'warn' : 'success'"
                :disabled="tableBusy"
                :aria-label="t('admin.toggleActive')"
                @click="toggleProduct(data)"
              />
              <Button
                icon="pi pi-trash"
                size="small"
                text
                severity="danger"
                :disabled="tableBusy"
                :aria-label="t('admin.deleteProduct')"
                @click="confirmDelete(data)"
              />
            </div>
          </template>
        </Column>
      </DataTable>
    </div>

    <!-- 新增/編輯 Dialog -->
    <Dialog
      v-model:visible="dialogVisible"
      :header="editTarget ? t('admin.editProduct') : t('admin.addProduct')"
      :style="{ width: '560px' }"
      modal
      :draggable="false"
    >
      <form @submit.prevent="saveProduct" class="dialog-form">
        <div class="field">
          <label>{{ t('admin.name') }} *</label>
          <InputText v-model="form.name" class="w-full" required />
        </div>
        <div class="field">
          <label>{{ t('admin.description') }}</label>
          <Textarea v-model="form.description" class="w-full" rows="3" />
        </div>

        <!-- 商品性質 -->
        <div class="field">
          <label>{{ t('admin.productType') }} *</label>
          <div class="type-options">
            <div
              class="type-option"
              :class="{ active: form.product_type === 'in_stock' }"
              @click="form.product_type = 'in_stock'"
            >
              <i class="pi pi-box" />
              <span>{{ t('product.inStock') }}</span>
            </div>
            <div
              class="type-option"
              :class="{ active: form.product_type === 'pre_order' }"
              @click="form.product_type = 'pre_order'"
            >
              <i class="pi pi-clock" />
              <span>{{ t('product.preOrder') }}</span>
            </div>
          </div>
        </div>

        <!-- 庫存品：庫存數量 -->
        <div v-if="form.product_type === 'in_stock'" class="field">
          <label>{{ t('admin.stockQty') }}</label>
          <InputNumber v-model="form.stock_qty" :min="0" class="w-full" />
        </div>

        <!-- 預購：預計到貨 -->
        <div v-if="form.product_type === 'pre_order'" class="field">
          <label>{{ t('admin.expectedArrival') }}</label>
          <DatePicker v-model="expectedArrivalDate" date-format="yy-mm-dd" class="w-full" />
        </div>

        <div class="field-row">
          <div class="field">
            <label>{{ t('admin.weight') }} *</label>
            <InputNumber v-model="form.weight" :min="0.001" :min-fraction-digits="3" suffix=" oz t" />
          </div>
          <div class="field">
            <label>{{ t('admin.laborCost') }}</label>
            <InputNumber v-model="form.labor_cost" :min="0" prefix="NT$ " />
          </div>
          <div class="field">
            <label>{{ t('admin.premiumPercent') }}</label>
            <InputNumber v-model="form.premium_percent" :min="0" :min-fraction-digits="1" suffix=" %" />
          </div>
        </div>
        <div class="field">
          <label>{{ t('admin.image') }} <span class="field-hint">（最多 3 張，第 1 張為列表主圖）</span></label>
          <div class="image-slots">
            <div v-for="i in 3" :key="i" class="image-slot">
              <div class="slot-preview">
                <button
                  v-if="slotUrl(i - 1)"
                  type="button"
                  class="slot-edit"
                  :aria-label="t('admin.adjustPhoto') + ' ' + i"
                  :title="t('admin.adjustPhoto')"
                  @click="openPhoto(resolveImage(slotUrl(i - 1)), i - 1, 'product-photo.jpg')"
                >
                  <img :src="resolveImage(slotUrl(i - 1))" class="slot-thumb" :alt="`圖片 ${i}`" />
                  <i class="pi pi-pencil" aria-hidden="true" />
                </button>
                <div v-else class="slot-empty">
                  <i class="pi pi-image" />
                </div>
                <Button
                  v-if="slotUrl(i - 1)"
                  icon="pi pi-times"
                  class="slot-remove"
                  rounded
                  text
                  severity="danger"
                  size="small"
                  @click="clearSlot(i - 1)"
                />
              </div>
              <FileUpload
                mode="basic"
                accept="image/*"
                :max-file-size="5000000"
                :auto="true"
                :custom-upload="true"
                :choose-label="i === 1 ? t('admin.upload') : '+'"
                class="slot-upload"
                @uploader="onUpload($event, i - 1)"
              />
              <span class="slot-label">{{ i === 1 ? '主圖' : `圖 ${i}` }}</span>
            </div>
          </div>
        </div>

        <!-- 裁切 Dialog -->
        <Dialog
          v-model:visible="cropVisible"
          :header="t('admin.adjustPhoto')"
          :style="{ width: '760px', maxWidth: '96vw' }"
          modal
          :draggable="false"
          :closable="!cropUploading"
          :close-on-escape="!cropUploading"
          append-to="body"
        >
          <div class="crop-layout">
            <div class="crop-wrap">
              <Cropper
                ref="cropperRef"
                :src="cropSrc"
                :canvas="photoCanvas"
                :stencil-props="{ aspectRatio: photoRatio }"
                :default-size="initialCropSize"
                image-restriction="none"
                :transitions="false"
                :debounce="100"
                class="cropper"
                @change="updateCropPreview"
                @error="photoReadError"
              />
            </div>
            <figure class="crop-preview">
              <figcaption>{{ t('admin.mobilePhotoPreview') }}</figcaption>
              <div class="photo-frame">
                <canvas ref="previewCanvas" width="320" height="400" role="img" :aria-label="t('admin.mobilePhotoPreview')" />
              </div>
              <small>{{ t('admin.photoSize') }} · {{ photoCanvas.width }} × {{ photoCanvas.height }} px</small>
              <Button
                type="button" icon="pi pi-bullseye" :label="t('admin.centreCoin')"
                outlined class="centre-coin" :loading="findingCoin"
                :disabled="!cropReady || findingCoin || cropUploading" @click="centreCoin"
              />
              <small role="status" aria-live="polite">{{ coinStatus && t(coinStatus) }}</small>
            </figure>
          </div>
          <template #footer>
            <Button :label="t('admin.cancelPhoto')" severity="secondary" outlined :disabled="cropUploading" @click="cropVisible = false" />
            <Button :label="t('admin.confirmPhoto')" icon="pi pi-check" :disabled="!cropReady || findingCoin || cropUploading" :loading="cropUploading" @click="confirmCrop" />
          </template>
        </Dialog>
        <div class="field-check">
          <Checkbox v-model="form.is_active" binary input-id="is_active" />
          <label for="is_active">{{ t('admin.isActive') }}</label>
        </div>
      </form>

      <template #footer>
        <Button :label="t('admin.save')" icon="pi pi-save" :loading="saving" @click="saveProduct" />
      </template>
    </Dialog>

    <!-- 庫存調整 Modal -->
    <Dialog
      v-model:visible="stockModalVisible"
      :header="t('admin.stockAdjust')"
      :style="{ width: '360px' }"
      modal
      :draggable="false"
    >
      <div class="stock-modal">
        <p class="stock-product-name">{{ stockTarget?.name }}</p>
        <div class="field">
          <label>{{ t('admin.stockQty') }}</label>
          <InputNumber v-model="stockQtyInput" :min="0" class="w-full" />
        </div>
      </div>
      <template #footer>
        <Button :label="t('admin.save')" icon="pi pi-save" :loading="stockSaving" @click="saveStock" />
      </template>
    </Dialog>

    <ConfirmDialog />
  </div>
</template>

<script setup lang="ts">
import { computed, nextTick, ref, watch, onMounted } from 'vue'
import { useI18n } from 'vue-i18n'
import { useToast } from 'primevue/usetoast'
import { useConfirm } from 'primevue/useconfirm'
import DataTable from 'primevue/datatable'
import type { DataTableRowReorderEvent } from 'primevue/datatable'
import Column from 'primevue/column'
import Button from 'primevue/button'
import Dialog from 'primevue/dialog'
import InputText from 'primevue/inputtext'
import InputNumber from 'primevue/inputnumber'
import Textarea from 'primevue/textarea'
import FileUpload, { type FileUploadUploaderEvent } from 'primevue/fileupload'
import Checkbox from 'primevue/checkbox'
import Tag from 'primevue/tag'
import DatePicker from 'primevue/datepicker'
import ConfirmDialog from 'primevue/confirmdialog'
import { Cropper, type CropperResult } from 'vue-advanced-cropper'
import 'vue-advanced-cropper/dist/style.css'
import api from '@/api'
import { resolveImage } from '@/api/image'
import { detectCoinCrop } from './coinFraming'

const { t } = useI18n()
const toast = useToast()
const confirm = useConfirm()

const products = ref<any[]>([])
const loading = ref(false)
const dialogVisible = ref(false)
const saving = ref(false)
const editTarget = ref<any>(null)
const orderSaving = ref(false)
const actionSaving = ref(false)

// 日期 picker 綁定（DatePicker 用 Date 物件）
const expectedArrivalDate = ref<Date | null>(null)

const emptyForm = () => ({
  name: '',
  description: '',
  weight: 1,
  labor_cost: 0,
  premium_percent: 5.0,
  image_url: '',
  image_url_2: '',
  image_url_3: '',
  is_active: true,
  product_type: 'in_stock',
  stock_qty: 0,
  expected_arrival: '',
})
const form = ref(emptyForm())

// 同步 DatePicker → form.expected_arrival
watch(expectedArrivalDate, (d) => {
  if (d) {
    const y = d.getFullYear()
    const m = String(d.getMonth() + 1).padStart(2, '0')
    const day = String(d.getDate()).padStart(2, '0')
    form.value.expected_arrival = `${y}-${m}-${day}`
  } else {
    form.value.expected_arrival = ''
  }
})

// 庫存調整
const stockModalVisible = ref(false)
const stockTarget = ref<any>(null)
const stockQtyInput = ref(0)
const stockSaving = ref(false)
const tableBusy = computed(() => loading.value || orderSaving.value || saving.value || stockSaving.value || actionSaving.value)
const productTablePT = computed(() => ({
  bodyRow: {
    draggable: !tableBusy.value,
    class: { 'product-draggable-row': !tableBusy.value },
    onMousedown: prepareProductDrag,
  },
}))

function prepareProductDrag(event: MouseEvent) {
  const row = event.currentTarget as HTMLElement
  const target = event.target as HTMLElement
  // PrimeVue enables row dragging on mousedown; allow the whole row except controls.
  row.draggable = !tableBusy.value && event.button === 0 &&
    !target.closest('button, a, input, textarea, select, [role="button"], [contenteditable="true"]')
}

async function saveProductOrder(event: DataTableRowReorderEvent) {
  if (tableBusy.value) return
  const previous = products.value
  const reordered = event.value
  if (reordered.every((product, index) => product.id === previous[index]?.id)) return

  products.value = reordered
  orderSaving.value = true
  try {
    await api.put('/api/admin/products/order', {
      product_ids: reordered.map((product) => product.id),
    })
    products.value = reordered.map((product, index) => ({ ...product, sort_order: index + 1 }))
    toast.add({ severity: 'success', summary: t('admin.productOrderSaved'), life: 2000 })
  } catch (err: any) {
    products.value = previous
    toast.add({ severity: 'error', summary: t('admin.productOrder'), detail: err.userMessage, life: 5000 })
    if (err.response?.status === 409) {
      await fetchProducts().catch(() => {})
    }
  } finally {
    orderSaving.value = false
  }
}

function openStockModal(product: any) {
  stockTarget.value = product
  stockQtyInput.value = product.stock_qty ?? 0
  stockModalVisible.value = true
}

async function saveStock() {
  stockSaving.value = true
  try {
    await api.patch(`/api/admin/products/${stockTarget.value.id}/stock`, {
      stock_qty: stockQtyInput.value,
    })
    toast.add({ severity: 'success', summary: t('admin.stockAdjust'), detail: 'OK', life: 2000 })
    stockModalVisible.value = false
    await fetchProducts()
  } catch (err: any) {
    toast.add({ severity: 'error', summary: 'Error', detail: err.userMessage, life: 3000 })
  } finally {
    stockSaving.value = false
  }
}

async function fetchProducts() {
  loading.value = true
  try {
    const res = await api.get('/api/admin/products')
    products.value = res.data
  } finally {
    loading.value = false
  }
}

function openDialog(product?: any) {
  editTarget.value = product || null
  if (product) {
    form.value = { ...product }
    expectedArrivalDate.value = product.expected_arrival
      ? new Date(product.expected_arrival)
      : null
  } else {
    form.value = emptyForm()
    expectedArrivalDate.value = null
  }
  dialogVisible.value = true
}

async function saveProduct() {
  saving.value = true
  try {
    const payload = { ...form.value }
    if (editTarget.value) {
      await api.put(`/api/admin/products/${editTarget.value.id}`, payload)
    } else {
      await api.post('/api/admin/products', payload)
    }
    toast.add({ severity: 'success', summary: t('admin.save'), detail: 'OK', life: 2000 })
    dialogVisible.value = false
    await fetchProducts()
  } catch (err: any) {
    toast.add({ severity: 'error', summary: 'Error', detail: err.userMessage, life: 3000 })
  } finally {
    saving.value = false
  }
}

async function toggleProduct(product: any) {
  if (tableBusy.value) return
  actionSaving.value = true
  try {
    await api.patch(`/api/admin/products/${product.id}/toggle`)
    await fetchProducts()
  } catch (err: any) {
    toast.add({ severity: 'error', summary: 'Error', detail: err.userMessage, life: 3000 })
  } finally {
    actionSaving.value = false
  }
}

function confirmDelete(product: any) {
  confirm.require({
    message: `刪除「${product.name}」？`,
    header: t('admin.deleteProduct'),
    icon: 'pi pi-exclamation-triangle',
    acceptProps: { severity: 'danger' },
    accept: () => deleteProduct(product.id),
  })
}

async function deleteProduct(id: number) {
  if (tableBusy.value) return
  actionSaving.value = true
  try {
    await api.delete(`/api/admin/products/${id}`)
    await fetchProducts()
  } catch (err: any) {
    toast.add({ severity: 'error', summary: 'Error', detail: err.userMessage, life: 3000 })
  } finally {
    actionSaving.value = false
  }
}

// ── 圖片裁切 ──────────────────────────────────────────────
const cropVisible = ref(false)
const cropSrc = ref('')
const photoCanvas = { width: 800, height: 1000, fillColor: '#000' }
const photoRatio = photoCanvas.width / photoCanvas.height
const cropperRef = ref<InstanceType<typeof Cropper> | null>(null)
const previewCanvas = ref<HTMLCanvasElement | null>(null)
const cropReady = ref(false)
const findingCoin = ref(false)
const coinStatus = ref('')
const cropUploading = ref(false)
const cropTargetSlot = ref(0)
let pendingFileName = 'crop.jpg'

function slotUrl(slot: number): string {
  if (slot === 0) return form.value.image_url
  if (slot === 1) return form.value.image_url_2
  return form.value.image_url_3
}

function setSlotUrl(slot: number, url: string) {
  if (slot === 0) form.value.image_url = url
  else if (slot === 1) form.value.image_url_2 = url
  else form.value.image_url_3 = url
}

function clearSlot(slot: number) {
  setSlotUrl(slot, '')
}

function initialCropSize({ imageSize }: { imageSize: { width: number, height: number } }) {
  const height = Math.min(imageSize.height, imageSize.width / photoRatio)
  return { width: height * photoRatio, height }
}

function updateCropPreview(result: CropperResult) {
  const preview = previewCanvas.value
  const source = result.canvas
  const ctx = preview?.getContext('2d')
  if (!preview || !source || !ctx) return
  ctx.drawImage(source, 0, 0, preview.width, preview.height)
  cropReady.value = true
}

function photoReadError() {
  cropReady.value = false
  toast.add({ severity: 'error', summary: t('admin.upload'), detail: t('admin.photoReadError'), life: 3000 })
}

function openPhoto(src: string, slot: number, name: string) {
  cropTargetSlot.value = slot
  pendingFileName = name
  coinStatus.value = ''
  findingCoin.value = false
  cropReady.value = false
  cropSrc.value = src
  cropVisible.value = true
}

async function centreCoin() {
  const cropper = cropperRef.value
  if (!cropper || findingCoin.value || !cropReady.value) return
  const isCurrentPhoto = () => cropVisible.value && cropperRef.value === cropper
  findingCoin.value = true
  coinStatus.value = ''
  try {
    const crop = await detectCoinCrop(cropSrc.value, photoRatio)
    if (!isCurrentPhoto()) return
    if (crop) {
      cropper.setCoordinates([{ width: crop.width, height: crop.height }, { left: crop.left, top: crop.top }])
      await nextTick()
      updateCropPreview(cropper.getResult())
      coinStatus.value = 'admin.coinCentred'
    } else {
      coinStatus.value = 'admin.coinNotFound'
    }
  } catch {
    if (isCurrentPhoto()) coinStatus.value = 'admin.coinNotFound'
  } finally {
    if (isCurrentPhoto()) findingCoin.value = false
  }
}

function onUpload(event: FileUploadUploaderEvent, slot: number) {
  const file = Array.isArray(event.files) ? event.files[0] : event.files
  if (!file) return
  const reader = new FileReader()
  reader.onerror = photoReadError
  reader.onload = () => {
    openPhoto(reader.result as string, slot, file.name.replace(/\.[^.]+$/, '') + '.jpg')
  }
  reader.readAsDataURL(file)
}

async function confirmCrop() {
  const canvas = cropperRef.value?.getResult().canvas
  if (!canvas || !cropReady.value || cropUploading.value) return
  cropUploading.value = true
  try {
    const blob = await new Promise<Blob | null>(resolve => canvas.toBlob(resolve, 'image/jpeg', 0.92))
    if (!blob) throw new Error()
    const formData = new FormData()
    formData.append('file', blob, pendingFileName)
    const res = await api.post('/api/admin/upload', formData)
    setSlotUrl(cropTargetSlot.value, res.data.url)
    toast.add({ severity: 'success', summary: t('admin.upload'), detail: 'OK', life: 2000 })
    cropVisible.value = false
  } catch (err: any) {
    toast.add({ severity: 'error', summary: t('admin.upload'), detail: err?.userMessage || t('errors.INTERNAL_ERROR'), life: 3000 })
  } finally {
    cropUploading.value = false
  }
}

onMounted(fetchProducts)
</script>

<style scoped>
.products-page { margin-top: 3rem; }
.section-card :deep(table) { -webkit-text-stroke: 0.03em currentColor; }
.section-card :deep(.pi) { -webkit-text-stroke: 0; }
.section-card :deep(th.product-spec-column) { white-space: pre; }
.section-card :deep(td.product-spec-column) { white-space: nowrap; }
.section-card {
  background: white;
  border-radius: 12px;
  padding: 1rem;
  box-shadow: 0 2px 8px rgba(0,0,0,0.06);
}
.product-thumb { width: 48px; height: 48px; object-fit: cover; border-radius: 6px; }
:deep(.product-draggable-row) { cursor: grab; user-select: none; }
:deep(.product-draggable-row:active) { cursor: grabbing; }
.price-tag { color: #c0392b; font-weight: 600; }
.stock-zero { color: #e74c3c; font-weight: 700; }
.text-muted { color: #aaa; }
.actions-header, .action-btns { display: grid; grid-template-columns: repeat(4, 2rem); gap: 0.25rem; align-items: center; }
.actions-header > span { grid-column: span 3; white-space: nowrap; font-weight: 600; }
.actions-header :deep(.p-button), .action-btns :deep(.p-button) { width: 2rem; height: 2rem; padding: 0; }
.product-add-btn { color: #1a1a2e; }
.dialog-form { display: flex; flex-direction: column; gap: 1rem; }
.field { display: flex; flex-direction: column; gap: 0.4rem; }
.field label { font-weight: 600; font-size: 0.85rem; }
.field-row { display: flex; gap: 1rem; flex-wrap: wrap; }
.field-check { display: flex; align-items: center; gap: 0.5rem; }
.field-hint { font-size: 0.78rem; color: #999; font-weight: 400; margin-left: 0.4rem; }
.image-slots { display: flex; gap: 1rem; flex-wrap: wrap; }
.image-slot { display: flex; flex-direction: column; align-items: center; gap: 0.4rem; }
.slot-preview {
  position: relative;
  width: 120px;
  aspect-ratio: 325 / 201;
  border: 2px dashed #e0e0e0;
  border-radius: 8px;
  overflow: visible;
  background: #fafafa;
  display: flex;
  align-items: center;
  justify-content: center;
}
.slot-preview:has(.slot-thumb) { border: 0; background: #000; }
.slot-thumb { width: 100%; height: 100%; position: absolute; inset: 0; object-fit: contain; border-radius: inherit; display: block; }
.slot-edit { position: absolute; inset: 0; border: 0; padding: 0; border-radius: inherit; cursor: pointer; background: #000; }
.slot-edit i { position: absolute; bottom: 3px; right: 3px; padding: 4px; border-radius: 50%; background: #111b; color: #fff; font-size: 0.75rem; }
.slot-empty { display: flex; align-items: center; justify-content: center; color: #ccc; font-size: 1.8rem; width: 100%; height: 100%; }
.slot-remove {
  position: absolute !important;
  top: -8px !important;
  right: -8px !important;
  width: 1.6rem !important;
  height: 1.6rem !important;
  padding: 0 !important;
  background: white !important;
  box-shadow: 0 1px 4px rgba(0,0,0,0.2) !important;
  z-index: 1;
}
.slot-label { font-size: 0.72rem; color: #999; }

.type-options { display: flex; gap: 0.75rem; }
.type-option {
  flex: 1;
  display: flex;
  align-items: center;
  justify-content: center;
  gap: 0.5rem;
  padding: 0.75rem;
  border: 2px solid #e0e0e0;
  border-radius: 10px;
  cursor: pointer;
  font-weight: 600;
  color: #666;
  background: white;
  transition: all 0.15s;
}
.type-option:hover { border-color: #aaa; color: #333; }
.type-option.active { border-color: #1a1a2e; background: #1a1a2e; color: white; }

.stock-modal { display: flex; flex-direction: column; gap: 1rem; padding: 0.5rem 0; }
.stock-product-name { font-weight: 600; font-size: 1rem; color: #1a1a2e; margin: 0; }

.crop-layout {
  display: grid;
  grid-template-columns: minmax(0, 1.15fr) minmax(0, 1fr);
  gap: 1rem;
  align-items: center;
}
.crop-preview { margin: 0; display: grid; gap: 0.5rem; }
.crop-preview small { color: #586174; }
.centre-coin { justify-self: start; }
.crop-preview [role=status]:empty { display: none; }
.photo-frame {
  width: min(100%, 325px);
  aspect-ratio: 325 / 201;
  background: #000;
  display: flex;
  justify-content: center;
}
.photo-frame canvas { display: block; height: 100%; width: auto; }
.crop-wrap {
  width: 100%;
  height: min(420px, 55vh);
  background: #1a1a1a;
  border-radius: 8px;
  overflow: hidden;
}
.cropper {
  width: 100%;
  height: 100%;
}
@media (max-width: 600px) {
  .crop-layout { grid-template-columns: minmax(0, 1fr); }
  .crop-wrap { height: min(300px, 35vh); }
  .crop-preview { width: min(100%, 325px); margin-inline: auto; }
}
</style>
