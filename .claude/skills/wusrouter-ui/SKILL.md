---
name: wusrouter-ui
description: Design system và quy tắc UI/UX của wusrouter.com (WusRouter — Free AI Model Gateway). Dùng khi cần tạo, sửa hoặc replicate giao diện giống WusRouter: token màu light/dark, typography Inter, component ws-*, hiệu ứng glass/gradient, motion, layout app-shell + landing page.
version: 1.0.0
source: https://wusrouter.com/ (trích xuất trực tiếp từ production build ngày 2026-11-27)
---

# WusRouter UI Design System — Quy tắc giao diện

Tài liệu này mô tả **toàn bộ quy tắc UI** trích xuất từ CSS thật của `wusrouter.com` (25 file CSS bundle, ~1.66 MB sau gộp, kèm computed styles đo trực tiếp trên DOM). Mục tiêu: khi được yêu cầu code UI "style WusRouter", hãy tuân thủ **nguyên văn** các token, quy ước đặt tên và pattern dưới đây.

---

## 1. Tech Stack (đã xác minh từ production build)

| Hạng mục | Công nghệ | Bằng chứng |
|---|---|---|
| Framework | **Vue 3.5.42** (SPA) | `vendor-vue-*.js`, version string `"3.5.42"`, `createApp` |
| Build tool | **Vite** | asset hash `-BUlOcLKj.js`, `<link rel="modulepreload">`, code-split theo route |
| State | **Pinia** | chuỗi `pinia` trong vendor bundle |
| Router | **Vue Router 4** | `RouterLink`, `createRouter` |
| UI library | **Ant Design Vue 4** + `@ant-design/cssinjs` (runtime CSS-in-JS) | `vendor-antd-*.js`; style antd inject runtime, file CSS tĩnh chỉ chứa reset |
| Prefix AntD | `prefixCls: "efm_ant"` → class override kiểu `.efm_ant-btn-primary` | 190+ selector `.efm_ant-*` |
| CSS chính | **CSS thuần tự viết** (scoped SFC `<style scoped>` có hash `data-v-*`), KHÔNG dùng Tailwind ở app chính | token `--ws-*`, keyframe hash suffix |
| Tailwind (cục bộ) | Chỉ trong `.stream-markdown` (lib render markdown AI), Tailwind v4 utilities scoped | `.stream-markdown .text-sm`, `--spacing:.25rem` |
| Font | **Google Fonts Inter** wght 400/500/600/700 (preload + swap) | `<link href="fonts.googleapis.com/css2?family=Inter...">` |
| Icons | SVG inline (phong cách Lucide), `flag-icons` (CSS cờ quốc gia, 421 KB) | `flag-icons-*.css` |
| Markdown AI | `stream-markdown` (render streaming, animation chữ từng dòng) | `.stream-markdown-*` |
| i18n | **GTranslate** widget | preconnect `cdn.gtranslate.net` |
| HTTP | axios, dayjs | vendor bundle |
| Auth | GitHub OAuth, Telegram login/bind | `/api/user/telegram/bind` |
| Infra | **Cloudflare** (CDN + challenge), HTTP/2 + HTTP/3, SPF/XSS headers | response headers `server: cloudflare` |
| Backend API | REST `/api/...`, endpoint tương thích OpenAI `/v1/...` | routes + api list trong JS |

**Kiến trúc trang**: SPA 2 chế độ —
1. **Landing `/`** (route root luôn ép `data-theme="light"`, class `html.light.is-landing-route`, nền trắng tuyệt đối).
2. **App shell** (còn lại: `/models`, `/pricing`, `/terms`, `/topup`, `/documents`, `/auth/callback`, `/r/:aff_code`...) — có sidebar, header, hỗ trợ dark mode.

---

## 2. Theme System (bắt buộc nắm trước)

- Theme switch bằng **2 cơ chế song song** trên `<html>`: attribute `data-theme="light|dark"` **và** class `.light` / `.dark`.
- Lưu `localStorage` key **`wusrouter:theme`** (giá trị `light` / `dark` / `system`; `system` đọc `prefers-color-scheme`).
- Script anti-FOUC chạy **đầu `<head>`** (inline, trước mọi CSS) — luôn replicate nếu làm dark mode.
- Splash screen `#wusrouter-splash` (logo giữa màn hình, `z-index: 100000`, `100dvh`, nền trắng / `#0a0a0a` khi dark, shimmer sweep qua logo, tự ẩn khi landing).
- `<meta name="theme-color" content="#6366F1">`.

```html
<!-- Inline đầu <head> — chống flash sai theme -->
<script>
!function(){try{
  if(location.pathname === "/" || location.pathname === ""){
    document.documentElement.classList.remove("dark");
    document.documentElement.classList.add("light");
    document.documentElement.setAttribute("data-theme","light");
    return;
  }
  const t = localStorage.getItem("wusrouter:theme");
  let e = "light";
  e = (t === "dark" || (t === "system" && matchMedia("(prefers-color-scheme: dark)").matches)) ? "dark" : "light";
  const a = document.documentElement;
  a.classList.remove("light","dark");
  a.classList.add(e);
  a.setAttribute("data-theme", e);
}catch(e){}}()
</script>
```

---

## 3. Design Tokens — MÀU (nguồn: `:root` / `html.dark` của `index.css`)

### 3.1 Nguyên tắc màu

- Nền tảng: **slate xám lạnh** (Tailwind slate) cho text/border + **tím indigo** (#615ced / #6366f1) làm brand + **emerald/amber/red** làm trạng thái.
- App tokens dùng hex/rgba; token hệ thống mới (theme.css) dùng **OKLCH** và **LAB**; có dùng `color-mix()` (32 chỗ) để tính tint động.
- Trạng thái luôn là cặp: màu solid + nền rgba 15% (badge/tag).

### 3.2 Brand & Action (light)

| Token | Giá trị | Dùng cho |
|---|---|---|
| `--ws-primary` | `#0f172a` (slate-900) | Nút chính, nền action đậm |
| `--ws-primary-hover` | `#1e293b` | Hover nút chính |
| `--ws-primary-active` | `#020617` | Active |
| `--ws-primary-text` | `#ffffff` | Chữ trên nút chính |
| `--efm_ant-color-primary` | `#615ced` | Brand tím — primary của toàn bộ Ant Design |
| `--ws-focus-border` | `#9197ff` | Viền focus |
| `--ws-focus-shadow` | `0 0 0 2px rgba(145,151,255,.2)` | Ring focus |
| `--accent-secondary` | `#6366f1` (indigo-500) | Accent phụ, progress brand |
| `--accent-primary` | `#10b981` (emerald-500) | Accent success |

Dark mode: nút chính **đảo màu** → `--ws-primary: #fafafa`, `--ws-primary-text: #000000`; accent tím thành `#818cf8` / `#a5b4fc`.

### 3.3 Nền & bề mặt (surface)

| Token | Light | Dark |
|---|---|---|
| `--ws-bg` / `--ws-bg-page` | `#ffffff` | `lab(2.75% 0 0)` ≈ `#0a0a0a` |
| body app (thực đo) | `#f9fafd` | `rgb(10,10,10)` |
| `--ws-bg-muted` | `#f8fafc` | `#1a1a1a` |
| `--ws-bg-subtle` / `--ws-bg-card` (dark) | `#f1f5f9` | `#1a1a1a` |
| `--ws-modal-bg` / `--ws-drawer-bg` | `#ffffff` | `#151515` |
| `--ws-popup-bg` / dropdown / popover / toast | `#f4f4f5` (toast/dropdown) / `#ffffff` (popup) | `#1f1f22` |
| `--ws-bg-elevated` | `#ffffff` | `#222428` |
| `--surface` | `lab(93.95% .195 -.729)` ≈ `#f4f4f2` (sidebar) | `lab(8.59%)` ≈ `#17171a` |

### 3.4 Text

| Token | Light | Dark |
|---|---|---|
| `--ws-text` / `--ws-text-primary` | `#0f172a` | `#f8fafc` |
| `--ws-text-secondary` | `#64748b` | `#cacaca` |
| `--ws-text-muted` | `#9ca3af` | `#a1a1aa` |
| Landing riêng | `--ws-l-text-primary: #212121`, secondary `#3d3d3d`, muted `#a1a1a1` | (landing không có dark) |

### 3.5 Border

| Token | Light | Dark |
|---|---|---|
| `--ws-border` | `#e2e8f0` | `lab(15.2%)` ≈ `#2b2b2e` |
| `--ws-border-divider` | `#f0f0f0` | tương tự |
| `--ws-border-subtle` | `#f1f5f9` | `#1a1a1a` |
| theme.css | `--border: oklch(.92 .004 286.32)` | `oklch(1 0 0 / 10%)` (viền trắng 10%) |

### 3.6 Trạng thái & Badge (đối x ứng light/dark)

| Trạng thái | Màu solid (L/D) | Nền tint | Chữ badge (L/D) |
|---|---|---|---|
| Positive/OK | `#10b981` / `#34d399` | `rgba(16,185,129,.15)` | `#059669` / `#34d399` |
| Warning | `#f59e0b` / `#fbbf24` | `rgba(245,158,11,.15)` | `#d97706` / `#fbbf24` |
| Danger/Error | `#ef4444` / `#f87171` | `rgba(239,68,68,.15)` | `#dc2626` / `#f87171` |
| Brand | `#615ced` | `rgba(97,92,237,.15)` | `#5b54e6` / `#a5b4fc` |
| Neutral | — | `rgba(15,23,42,.07)` / `rgba(255,255,255,.07)` | `#64748b` / `#a1a1aa` |
| Uptime OK/Warn/Err | `#10b981` / `#f59e0b` / `#ef4444` | nodata: `#e2e8f0` | — |

Badge "FREE" đặc trưng (gradient vàng): `background: linear-gradient(135deg,#fde047,#f59e0b); color:#713f12; border-radius:10px; font-size:10px; font-weight:800; padding:2px 7px`.

### 3.7 Token hệ thống shadcn/OKLCH (`theme.css` — cho khu markdown `.stream-markdown`)

Light: `--background: oklch(1 0 0)`, `--foreground: oklch(.141 .005 285.823)`, `--primary: oklch(.488 .243 264.376)` (≈ indigo-600), `--muted-foreground: oklch(.552 .016 285.938)`, `--border: oklch(.92 .004 286.32)`, chart-1…5 là dải indigo `.809/.623/.546/.488/.424` chroma giảm dần.
Dark: `--background: oklch(.141 .005 285.823)`, `--card/--popover: oklch(.21 .006 285.885)`, `--border: oklch(1 0 0 / 10%)`, `--input: oklch(1 0 0 / 15%)`.

### 3.8 Palette riêng các tính năng

- **Landing hero**: indigo `--ws-l-teal/--ws-l-indigo: #6366f1`, violet `#8b5cf6`, lavender `#c4b5fd`; gradient chữ `#4f46e5 → #a5b4fc → #fff → #a5b4fc → #4f46e5` (shimmer sweep 280%).
- **Nút Framer landing**: gradient `#6262fe → #381ac9` (primary) và `#282828 → #060606` (secondary); shadow nhiều lớp màu `#2810a2` ở nhiều alpha.
- **Mascot "jelly"** (blob SFX): dải tím `--jelly-body-mid: #cb84f5`, outline `#8a4fd9`, má `#f9a9d4`, mắt `#170d25`…
- **Quota ring**: ok/warn/danger = `#10b981/#f59e0b/#ef4444` với nền `.18`.

---

## 4. Typography

- **Font duy nhất: Inter** (Google Fonts, 400/500/600/700). Fallback: `-apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif`.
- Mono: `SFMono-Regular, Consolas, "Liberation Mono", Menlo, monospace`.
- Body base: `16px`, line-height mặc định.
- **Hero landing (chữ ký thương hiệu)**:

```css
.ws-landing-main-title{
  font-family: Inter, sans-serif;
  font-size: 62px;        /* tablet 810–1200px: 50px · mobile <810px: 33px */
  font-weight: 600;
  letter-spacing: -0.07em; /* tracking âm đậm — kiểu Linear/Vercel */
  line-height: 0.9em;
  text-align: center;
}
```

- Thang chữ app (thực đo): badge `10px/w800`, meta `11–12px`, nút & label `13px/w500–600`, body `13.5–14px`, tiêu đề card `16px/w600`, heading lớn `18–34px`.
- Tiêu đề landing dùng **gradient text**: `background-clip:text; -webkit-text-fill-color:transparent` + animation `ws-text-shimmer` quét sáng.

---

## 5. Spacing, Radius, Shadow

### 5.1 Radius (thang đo chuẩn)

| Mức | Giá trị | Dùng cho |
|---|---|---|
| `--ws-radius-sm` | `6px` | checkbox, mục nhỏ |
| `--ws-radius-md` | `8px` | input, control |
| `--ws-radius-lg` | `10px` | select, control lớn, badge 10px |
| `--ws-cut` | `12px` | modal, settings layout |
| Card | `16px` | model card, khối nội dung |
| **Pill** | `9999px` / `100px` / `999px` | **mặc định cho nút, menu item, capsule** — dùng nhiều nhất (137+65+46 chỗ) |

> Quy tắc: **nút và item điều hướng luôn là pill tròn hoàn toàn**; card 16px; modal 12px; input 8–10px (trừ `--ws-control-radius: 9999px` cho pill-input).

### 5.2 Shadow

```css
--ws-shadow-sm: 0 1px 4px rgba(0,0,0,.08);            /* card nghỉ */
--ws-shadow-md: 0 2px 8px rgba(0,0,0,.08);
--ws-modal-shadow: 0 24px 64px -16px rgba(0,0,0,.35);  /* modal */
--ws-popup-shadow: 0 12px 32px -12px rgba(0,0,0,.28);  /* dropdown/popover */
/* Dark: tăng mạnh opacity (vd modal .8, popup .7) */
```

Nút chính: `box-shadow: 0 2px 6px rgba(15,23,42,.15)`.
Nút Framer landing (shadow 4–5 tầng xếp lớp — chữ ký visual):

```css
.ws-framer-primary .ws-framer-btn-main{
  background: linear-gradient(180deg,#6262fe,#381ac9);
  box-shadow: #fff 0 1px 1px inset, #28109b 0 -2px 2px inset, #cbc4ea80 0 0 8px inset;
}
.ws-framer-primary .ws-framer-btn-squish{
  background: linear-gradient(180deg,#6d55e2,#28119c);
  box-shadow:#2810a25e 0 1px 2px,#2810a252 0 3px 3px,#2810a230 0 8px 5px,#2810a20f 0 13px 5px;
}
```

### 5.3 Z-index (đã dùng trên site)

`50` (capsule nav) · `52` · `60` · `100` · `999` · `1000–1100` (dropdown/popover/modal antd) · `2500–2600` · `9999` · `10000–10001` · `99999` · `100000` (splash) · `100005` · `999999`

---

## 6. Motion & Animation

- **Duration chuẩn**: `150ms` (phổ biến nhất), hover `200–250ms`, chuyển động lớn `300–500ms`, toast pop `971ms` (spring).
- **Easing chữ ký**: `cubic-bezier(.16,1,.3,1)` (ease-out-expo — mọi hover/transform của landing); chuẩn: `cubic-bezier(.4,0,.2,1)`. Toast dùng **`linear()` spring easing** vật lý thật (đo từ motion curve).
- **Luôn tôn trọng** `@media (prefers-reduced-motion: reduce)` → tắt animation (30 chỗ).
- 159 keyframes, nhóm chính:
  - `ws-reveal-up / ws-reveal-fade / ws-reveal-top` — entrance scroll landing
  - `ws-skeleton-pulse` — `2s cubic-bezier(.4,0,.6,1) infinite` (skeleton shimmer)
  - `ws-marquee-slide`, `ws-yodl-marquee` — chạy chữ model/providers
  - `ws-text-shimmer`, `ws-text-light-sweep` — quét sáng chữ gradient
  - `ws-slime-shoot / ws-slime-squish` — CTA mascot bắn slime
  - `wsToastSnapIn/SnapOut/PillExpand/IconPop` — hệ toast spring
  - `wsSeq*` (WordRise, LineDraw, Wipe, TocCascade…) — reveal tài liệu Terms theo từng dòng
  - `wsStreak*` (EmberFloat, FlameBlow, GlassShardFly…) — hiệu ứng streak lửa
  - `wsOrigami*`, `wsPaperTearFlutterDrop`, `wsRipSeamSweep` — hiệu ứng giấy
  - `shimmerSweep` — logo splash; `wsSplashPulseDark` — splash dark glow
- Hover model pill: `transform: translateY(-2px) scale(1.1)` + shadow tím `0 6px 16px -2px rgba(99,102,241,.22)`.

---

## 7. Layout & Responsive

### 7.1 App shell

```
+--------------------------------------------------+
| Header cố định — height 56px (absolute, trong suốt)|
+----------+---------------------------------------+
| Sidebar  |  Body (scroll)                         |
| 240px    |  background: #f9fafd (light) / #0a0a0a |
| padding- |                                        |
| top:56px |                                        |
+----------+---------------------------------------+
Notice bar gradient 30px trên đầu body khi có thông báo
```

- Sidebar: `width: 240px`, nền `--surface` (#f4f4f2), `border-right: 1px solid #f0f0f0`, có nút collapse, footer "Community" links, group có chevron + label nhóm chữ nhỏ.
- Menu item: `height 36px`, `border-radius: 100px`, `padding: 0 12px`, màu chữ `#334155` (light)/`#fdfdfd` (dark); active = đậm chữ + nền `--ws-sidebar-tab-active-bg`; hover nền `rgba(20,21,28,.04)` (light) / `rgba(255,255,255,.04)` (dark).
- Header: brand logo trái, nút "Upgrade" pill, nút login `ws-btn-primary` pill `#0f172a` nền + chữ trắng, badge "FREE" gradient vàng.
- Mobile: sidebar biến thành drawer (`ws-drawer-*`, backdrop, close btn), header có hamburger.

### 7.2 Landing page

- Header `position: absolute` cao 48px, brand trái, **nav capsule thủy tinh** giữa:

```css
.ws-landing-nav-capsule{
  border-radius: 9999px;
  border: 1px solid rgba(255,255,255,.75);
  background: linear-gradient(135deg, rgba(255,255,255,.675), rgba(255,255,255,.45));
  backdrop-filter: blur(20px) saturate(180%);
  -webkit-backdrop-filter: blur(20px) saturate(180%);
  padding: 4.5px;
  box-shadow: inset 0 1px 2px #fff, 0 8px 28px -4px rgba(99,102,241,.16), 0 3px 12px -2px rgba(0,0,0,.08);
}
```

- Hero: badge "Special Offer / Free Daily Quota" (pill blur 16px, nền `rgba(255,255,255,.57)`, có icon gift + sparkle + countdown) → H1 62px tracking -0.07em → mô tả → 2 nút Framer (primary + secondary, có arrow icon trượt khi hover) → nút endpoint `/v1/audio/transcriptions` (ticker chạy) → **models dock**: dải pill icon các AI provider 32px tròn, hover nhảy `-2px scale(1.1)`; sau đó là dải logo provider chạy marquee, khối 3D Earth/globe canvas (`.ws-landing-earth-*`), section "Supported AI Providers".
- Landing là **light-only** (`html.is-landing-route` ép nền trắng bằng `!important`).

### 7.3 Breakpoints (thực đo, mobile-first max-width)

`480px` (điện thoại nhỏ) · `520px` · `540px` · `600px` · `640px` (sm — 19 rules) · `768px` (md — chính, 27+ rules) · `809/810px` (nav) · `900/960px` · `1024px` (lg) · `1180px` · `1200px` · `1280px` (xl, min-width) · `1536px` (2xl, min-width)

Dùng đơn vị hiện đại: `100dvh`/`100svh` (18 chỗ), `safe-area-inset-*` (22 chỗ, notch iPhone), `env()`.

---

## 8. Component Patterns (sao chép đúng cấu trúc)

### 8.1 Quy ước đặt tên class

- Prefix thiết kế: **`ws-`** (WusTeam System) — toàn bộ component tự viết. Kiểu `ws-<block>-<element>` (BEM-lite bằng gạch ngang, không dùng `__`): `ws-model-item`, `ws-model-title`, `ws-sidebar-menu-item`.
- Override Ant Design: **`.efm_ant-*`** (đặt `prefixCls` của antd thành `efm_ant` rồi ghi đè, luôn kèm `!important` và `:not(.ant-btn-dangerous)` guard).
- Modal hệ riêng: **`.spark-modal`** (+ `.spark-modal-btn-cancel`...).
- Markdown AI: `.stream-markdown` (scope tất cả util Tailwind v4 bên trong).
- Landing riêng: `ws-landing-*` + token `--ws-l-*`.
- Keyframe scoped có hash suffix (tránh đụng độ khi nhiều bản cùng trang): `ws-skeleton-pulse-31d8bf52`.

### 8.2 Nút

```css
/* Nút chính app — pill, nền slate-900 */
.ws-btn-primary{
  background-color: var(--ws-primary);        /* #0f172a */
  color: var(--ws-primary-text);              /* #fff */
  border: 1px solid var(--ws-primary);
  border-radius: 100px;
  padding: 6px 16px;
  font-size: 13px; font-weight: 500;
  box-shadow: 0 2px 6px rgba(15,23,42,.15);
  transition: all .15s cubic-bezier(.4,0,.2,1);
}
/* Dark: nền #fafafa, chữ #000 */
/* Bi thể: .ws-btn-remove (đỏ), .ws-clean-btn (ghost), .ws-icon-btn (icon tròn) */
```

Nút Framer landing = 3 lớp lồng nhau (dùng lại đúng cấu trúc DOM):

```html
<a class="ws-framer-btn ws-framer-primary">
  <span class="ws-framer-btn-squish">   <!-- lớp shadow ngoài -->
    <span class="ws-framer-btn-main">   <!-- lớp gradient chính -->
      <span class="ws-framer-btn-text">Get started</span>
      <svg class="ws-framer-btn-arrow"/>  <!-- arrow trượt .22s khi hover -->
    </span>
  </span>
</a>
```

### 8.3 Card / Model item

```css
.ws-model-item{
  background: #ffffff;              /* dark: #151515 */
  border-radius: 16px;
  padding: 15px;
  box-shadow: var(--ws-shadow-sm);  /* 0 1px 4px rgba(0,0,0,.08) */
  transition: all .2s;
}
/* Bên trong: logo + title 16px/600 + subinfo + data-grid + footer
   (cache-hit, uptime dùng màu --ws-uptime-*) */
```

### 8.4 Input / Control

- Control nền xám alpha (không viền): `--ws-control-bg: rgba(15,23,42,.06)` (dark `rgba(255,255,255,.06)`), hover `.08`, focus `.1` + ring `--ws-focus-shadow`.
- Pill input: `border-radius: 9999px`; textarea `16px`; select nhiều `10px`.
- Placeholder: `rgba(15,23,42,.45)` (dark `rgba(248,250,252,.45)`).

### 8.5 Table (hệ riêng `--ws-table-*`)

- Shell nền `--surface`, inset trắng, header chữ `rgba(15,23,42,.56)` 13px, row stripe `rgba(15,23,42,.025)`, row hover `rgba(15,23,42,.075)`, spin overlay `rgba(255,255,255,.72)`.

### 8.6 Skeleton loading

```css
.ws-skeleton-{shimmer,bg,avatar,title,desc}{
  background: var(--ws-skeleton-bg);   /* light: rgba(15,23,42,.06) */
  animation: ws-skeleton-pulse 2s cubic-bezier(.4,0,.6,1) infinite;
  border-radius: 8px;
}
```

### 8.7 Toast (spring physics)

Nền `#f4f4f5` (light) / `#1f1f22` (dark), shadow riêng, vào/ra bằng keyframe `wsToastSnapIn/Out` với easing `linear(...)` mô phỏng spring thật (971ms), icon pop + pill expand đồng bộ.

### 8.8 Notice bar

`height: 30px; font-size: 13px; color: #475569; background: linear-gradient(90deg, rgba(97,92,237,.12), #eef2ff);` — có nút đóng, marquee chạy chữ khi dài.

### 8.9 Glassmorphism (kỹ thuật đặc trưng — 58 chỗ)

```css
glass: {
  background: rgba(255,255,255,.5–.68),
  backdrop-filter: blur(16–20px) saturate(180%),
  border: 1px solid rgba(255,255,255,.3–.75),
  box-shadow: inset 0 1px 2px #fff, 0 8px 32px -4px rgba(99,102,241,.12–.19)
}
```

Dùng cho: nav capsule, badge hero, header mobile, các panel nổi trên landing.

### 8.10 Custom scrollbar

```css
::-webkit-scrollbar{ width: 6px; height: 6px; }
::-webkit-scrollbar-thumb{
  background: rgba(15,23,42,.18);         /* dark: rgba(255,255,255,.16) */
  border-radius: 9999px;
}
::-webkit-scrollbar-thumb:hover{ background: rgba(15,23,42,.32); }
::-webkit-scrollbar-track{ background: transparent; }
```

### 8.11 Kỹ thuật CSS hiện đại đang dùng (được phép dùng)

`oklch()` (62) · `lab()` (84) · `color-mix()` (32) · `:has()` (212) · `mask-image` (36) · `will-change` (76) · `100dvh/svh` · `safe-area-inset` · `backdrop-filter` (58) · `@supports` · `text-underline-offset` · `aspect-ratio` · gradient text `background-clip:text` · `repeating-linear-gradient` sọc progress (-45°, trắng .16).

---

## 9. Quy tắc khi code UI mới theo style WusRouter

**PHẢI (MUST)**

1. Dùng token `var(--ws-*)` có sẵn — không hardcode màu trừ khi là giá trị landing `--ws-l-*`.
2. Nút/menu item **luôn pill** (`border-radius: 9999px`), font 13px/500, dark slate `#0f172a` (light) hoặc `#fafafa` (dark).
3. Card nền solid + `border-radius: 16px` + `--ws-shadow-sm`; KHÔNG viền card ở light (bóng thay viền), dark thêm viền trắng 10% nếu cần tách lớp.
4. Màu trạng thái theo cặp solid + tint 15%; xanh `#10b981`, vàng `#f59e0b`, đỏ `#ef4444`.
5. Hover transition `150–250ms` `cubic-bezier(.4,0,.2,1)`; hiệu ứng showcase dùng `cubic-bezier(.16,1,.3,1)`.
6. Mọi animation phải có nhánh `@media (prefers-reduced-motion: reduce){ animation: none }`.
7. Dark mode qua `html.dark, [data-theme="dark"]` override token — **không viết rule màu riêng cho dark component**, chỉ override biến.
8. Component mới đặt tên `ws-<tên>-<phần>`; override antd qua `.efm_ant-*` kèm `!important`.
9. Mobile: drawer thay sidebar, hamburger header, breakpoint chính 768px và 640px, dùng `dvh` + `safe-area-inset`.
10. Skeleton loading cho mọi khối dữ liệu async (pulse 2s).

**KHÔNG (DON'T)**

1. Không dùng Tailwind/Bootstrap class trong app shell (chỉ `.stream-markdown` được dùng util scoped).
2. Không dùng màu brand đỏ/cam cho CTA — CTA luôn slate-900 hoặc gradient indigo `#6262fe→#381ac9`.
3. Không dùng `border-radius` vuông cho nút/Menu/Tag — chỉ card (16px), modal (12px), input (8–10px) được bo góc.
4. Không dùng font khác Inter (trừ mono cho code).
5. Không tracking dương ở heading lớn — heading dùng tracking âm (-0.05 đến -0.07em).
6. Không animation lắc/flash dài > 600ms cho UI chức năng (chỉ landing marketing).
7. Không ghi đè `.ant-*` gốc — luôn qua `.efm_ant-*`.

---

## 10. Checklist nghiệm thu UI

- [ ] Light + Dark đều đúng token (test bằng toggle `data-theme`)
- [ ] Nút pill, hover có feedback (đổi nền/đổ bóng, 150–250ms)
- [ ] Card 16px radius, shadow-sm, không viền light
- [ ] Focus ring `0 0 0 2px rgba(145,151,255,.2)` hiện rõ khi tab
- [ ] Skeleton khi load; empty state; error state đỏ `#ef4444`/nền `#fef2f2`
- [ ] Mobile 768px/640px/480px: drawer, stack dọc, chữ hero co về 50px/33px
- [ ] `prefers-reduced-motion` tắt hết animation
- [ ] Scrollbar mảnh 6px bo tròn
- [ ] Overlay/modal có shadow `0 24px 64px -16px` và nền `--ws-modal-bg`

---

## Phụ lục A — Nguồn CSS gốc (production, ngày 2026-11-27)

File gộp đầy đủ: `wusrouter-all-css.css` (1.66 MB, 26 nguồn). Cấu trúc bundle Vite:

```
/assets/index-oWFplVRA.css            (700KB — toàn bộ token + app shell + override antd)
/assets/vendor-antd-B6snAd4S.css      (reset antd, 1.2KB — style component inject runtime)
/assets/theme-CsHuUA1U.css            (34KB — token OKLCH shadcn-style + .stream-markdown)
/assets/Landing-BFd_wluw.css          (41KB — landing page)
/assets/Playground-lP4JXfAT.css       (54KB — chat AI, composer, history)
/assets/Models-BPu_gQeE.css           (35KB)  /assets/PublicModels-CRDHJLNc.css (27KB)
/assets/AccountPool-*.css (48KB) /assets/Settings--*.css (39KB) /assets/ApiKeys-*.css (22KB)
/assets/PaymentGateways-*.css (23KB) /assets/Usage-s*.css (16+22KB) /assets/Usage-s64z*.css
/assets/SubscriptionPlans-*.css (21KB) /assets/Subscription-*.css (20KB) /assets/Terms-*.css (18KB)
/assets/PartnerPortal-*.css (16KB) /assets/LoginModal-*.css (15KB) /assets/CommunityShare-*.css
/assets/Documents-*.css (24KB) /assets/Giftcodes-*.css (12KB) /assets/Topup-*.css (8.6KB)
/assets/Apps-*.css (10KB) /assets/Members-*.css /assets/ChannelModelTable-*.css
/assets/usageRealtime-*.css (5.8KB) /assets/flag-icons-*.css (421KB — cờ quốc gia)
+ inline <style> trong index.html (splash + anti-FOUC + landing force-light)
```

## Phụ lục B — Cài đặt vào Claude Code

Đặt file này thành skill của project:

```
<project>/.claude/skills/wusrouter-ui/SKILL.md      (đổi tên file skills.md → SKILL.md)
```

Hoặc global: `~/.claude/skills/wusrouter-ui/SKILL.md`. Sau đó trong Claude Code chỉ cần nói *"làm UI theo skill wusrouter-ui"* khi code màn hình mới.
