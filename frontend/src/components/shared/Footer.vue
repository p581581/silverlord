<template>
  <footer class="footer">
    <div class="footer-inner">
      <div class="footer-grid">

        <!-- 聯絡我們 -->
        <div class="footer-col">
          <h3 class="footer-heading">
            <i class="pi pi-phone" /> 聯絡我們
          </h3>
          <ul class="footer-list">
            <li>
              <i class="pi pi-phone footer-icon" />
              <span>客服專線：0927-066-022<br />（週一至週五 09:00–18:00）</span>
            </li>
            <li>
              <i class="pi pi-envelope footer-icon" />
              <span>service@silverlord.com.tw</span>
            </li>
            <li>
              <i class="pi pi-map-marker footer-icon" />
              <span>暫無</span>
            </li>
          </ul>
        </div>

        <!-- 訂購須知 -->
        <div class="footer-col">
          <h3 class="footer-heading">
            <i class="pi pi-shield" /> 訂購須知
          </h3>
          <ul class="notice-list">
            <li class="notice-single-line">貴金屬商品價格隨國際盤價波動，以結帳當下系統顯示為準。</li>
            <li>請於下單後 48 小時內完成匯款，逾期將自動取消訂單。款項確認後，2個工作天內寄出。</li>
            <li class="notice-single-line">實體貴金屬商品依消保法<strong>不適用七天鑑賞期</strong>，售出概不退換。</li>
          </ul>
        </div>

        <!-- 官方 LINE -->
        <div class="footer-col">
          <h3 class="footer-heading">
            <i class="pi pi-comment" /> 官方 LINE
          </h3>
          <p class="footer-desc">
            加入官方 LINE 帳號，獲得最新國際銀價資訊與專屬優惠通知，並提供一對一客服諮詢。
          </p>
          <a class="line-btn" href="#">
            <i class="pi pi-comment" />
            加入好友 @silverlord
          </a>
        </div>

      </div>

      <div class="footer-bottom">
        &copy; {{ year }} SILVER LORD 貴金屬買賣平台．All rights reserved.
      </div>
    </div>
  </footer>
</template>

<script setup lang="ts">
const year = new Date().getFullYear()
</script>

<style scoped>
.footer {
  background: var(--charcoal);
  color: #fff;
  padding: 3.5rem 0 0;
  border-top: 1px solid var(--charcoal-800);
  margin-top: auto;
}

.footer-inner {
  max-width: 1280px;
  margin: 0 auto;
  padding: 0 1.5rem;
}

.footer-grid {
  display: grid;
  grid-template-columns: minmax(min-content, 1fr) minmax(min-content, 1.1fr) minmax(0, 1fr);
  column-gap: min(2.5rem, 3vw);
  padding-bottom: 3rem;
}

.footer-col {
  display: flex;
  flex-direction: column;
  font-size: 0.9rem;
  line-height: 1.65;
}

.footer-heading {
  font-family: var(--site-type);
  font-size: 1.05rem;
  font-weight: var(--weight-semibold);
  letter-spacing: 0.04em;
  margin: 0 0 1.25rem;
  display: flex;
  align-items: center;
  gap: 0.5rem;
}

.footer-list,
.notice-list {
  display: flex;
  flex: 1;
  flex-direction: column;
  justify-content: space-between;
  gap: 0.6rem;
  margin: 0;
  padding: 0;
}

.footer-list {
  list-style: none;
}

.footer-list li {
  display: flex;
  align-items: flex-start;
  gap: 0.6rem;
}

.footer-icon {
  margin-top: 3px;
  flex-shrink: 0;
}

.notice-list {
  list-style: disc;
  padding-left: 1.2rem;
}

.notice-single-line {
  white-space: nowrap;
}

/* LINE */
.footer-desc {
  margin: 0 0 1.25rem;
}

.line-btn {
  display: inline-flex;
  align-self: flex-start;
  margin-top: auto;
  align-items: center;
  gap: 0.5rem;
  background: #06C755;
  color: inherit;
  font-family: var(--site-type);
  font-weight: 100;
  font-size: 0.9rem;
  padding: 0.6rem 1.2rem;
  border-radius: 8px;
  transition: background 0.15s;
  cursor: pointer;
  text-decoration: none;
}

.line-btn:hover {
  background: #05a547;
}

/* Bottom bar */
.footer-bottom {
  border-top: 1px solid var(--charcoal-800);
  padding: 1.5rem 0;
  text-align: center;
  font-size: 0.8rem;
}

@media (max-width: 56rem) {
  .footer-grid {
    grid-template-columns: minmax(0, 1fr);
    gap: 2rem;
  }

  .notice-list {
    container-type: inline-size;
  }

  .notice-list > li {
    /* Fit the two 27-character notices to the available space after the bullet. */
    font-size: min(1em, 3.65cqi);
  }
}

@media (max-width: 28rem) {
  .footer-inner {
    padding-inline: 0.75rem;
  }
}
</style>
