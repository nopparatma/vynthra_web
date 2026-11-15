# Vynthra Web Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** สร้างหน้าเว็บ Vynthra ด้วย Next.js ใน repo ใหม่ `vynthra_web` ให้มี Splash, หน้าแรก และ flow ไพ่ 12 เรือน เรียก backend `vynthra_service` ที่มีอยู่ และเต็มจอบน iPhone Safari 26

**Architecture:**
- **ตรรกะพิธี:** เขียนเป็น TypeScript ล้วนใน `lib/ritual/` ไม่ผูกกับ React
  รับนาฬิกา, ตัวเรียก API และที่เก็บข้อมูลเข้ามาเป็น dependency จึงทดสอบด้วยนาฬิกาปลอมได้
- **ฝั่ง React:** `app/houses/layout.tsx` ถือ engine ของพิธีผ่าน context
  แต่ละหน้าอ่านสถานะด้วย `useSyncExternalStore`
- **ข้อมูลไพ่และตำแหน่ง:** โหลดครั้งเดียวผ่าน DataProvider ที่มี Splash เป็นด่าน
- **การเรียก API:** browser เรียก backend ตรงข้าม origin ไม่มี proxy

**Tech Stack:** Next.js 16.4 (App Router), React 19, TypeScript, CSS Modules, DOMPurify 3, Vitest 5 (+ jsdom), GitHub Actions, Vercel

**Spec:** `docs/superpowers/specs/2026-11-15-vynthra-web-design.md` (อยู่ใน repo นี้)
อ่าน spec คู่กับแผนทุกครั้ง แผนนี้ไม่ทวนรายละเอียดที่ spec เขียนไว้แล้ว

## Global Constraints

- **ที่ตั้ง:** repo `../vynthra_web` (ข้าง `flutter_vynthra` และ `vynthra_service`)
  ทำงานบน branch `main` ในเครื่อง ห้าม push จนถึง Task 10
- **ห้ามมี credential หรือ secret ใด ๆ ในโค้ด:** env ที่ใช้มีแค่ `NEXT_PUBLIC_API_URL`, `NEXT_PUBLIC_APP_ENV` (`local` | `dev` | `prod`) และ `NEXT_PUBLIC_APP_VERSION`
- **URL ของ API:** ค่าเริ่มต้นคือ `http://localhost:8787`
  dev คือ `https://vynthra-service-dev.vercel.app` และ prod คือ `https://vynthra-service.vercel.app`
- **ข้อความต้องห้ามใน UI:** "AI", "Gemini", "ประมวลผล" และห้ามมีปุ่มสับหรือเลือกไพ่ใหม่
- **ข้อความภาษาไทย:** คัดลอกจากโค้ด Flutter ใน `../flutter_vynthra/lib/` ห้ามแต่งใหม่
  ยกเว้นป้าย "เร็ว ๆ นี้" ที่ spec กำหนดไว้
- **viewport และพื้นหลัง:**
  - viewport คือ `width=device-width, initial-scale=1, viewport-fit=cover` และ `themeColor: '#05060A'`
  - `html` และ `body` มีพื้นหลัง `#05060A` ห้ามใช้ `body { overflow: hidden }`
- **element ที่ `position: fixed`:** ต้องโปร่งใส แล้ววางชั้นกระจกเป็นลูกแบบ `absolute`
  และเว้นระยะด้วย `env(safe-area-inset-*)`
- **รูปไพ่:** ใช้ `<img>` ธรรมดาเท่านั้น ห้าม `next/image`, ห้าม fetch และห้าม canvas
- **timeout:** request คำทำนายใช้ 150000 ms
- **ค่าเวลา:**

  | ชื่อ | ค่า (ms) |
  |---|---|
  | `READ_SECONDS` | 10 (วินาที) |
  | `HOLD_MS` | 3000 |
  | `DEAL_STEP_MS` | 2500 |
  | `MIN_REVEAL_STEP_MS` | 1800 |
  | `RETRY_DELAYS_MS` | `[4000, 8000]` |
  | `BUSY_DELAY_MS` | 15000 |
  | `BUSY_RETRIES` | 5 |
  | `SPLASH_MIN_MS` | 1500 |

- **key ของที่เก็บข้อมูล:**
  - แคชคำทำนาย: `localStorage` key `${cardId}_${positionId}`
  - สถานะพิธี: `sessionStorage` key `vynthra.houses`
  - Splash ที่เล่นแล้ว: `sessionStorage` key `vynthra.splashSeen`
- **เคารพ `prefers-reduced-motion`**
- **เมื่อ spec กับ canvas ขัดกัน:** ยึดโค้ด Flutter ทั้งค่าตำแหน่ง ขนาด สี และข้อความ

## Review Focus

1. **ผู้ใช้สลับแอปหรือล็อกจอกลางพิธี:** iOS หยุด timer ไว้ แล้วกลับมาทีหลัง
   พิธีต้องเดินต่อ ไม่เปิดไพ่ซ้ำหรือข้ามใบ
   เทสต์อยู่ใน Task 4 (`advance เวลาก้อนใหญ่ครั้งเดียว`)
2. **Safari โหมดส่วนตัวหรือที่เก็บเต็ม:** `localStorage` หรือ `sessionStorage` โยน error ตอน `setItem`
   พิธีต้องทำงานต่อได้ แค่ไม่มีแคช
   เทสต์อยู่ใน Task 3 (`storage ที่โยน error`)
3. **กด "เปิดไพ่ต่อ" ซ้ำเร็ว ๆ:** ต้องไม่ยิง request ซ้ำต่อเรือน
   เทสต์อยู่ใน Task 4 (`resume ซ้ำไม่ยิงซ้ำ`)
4. **backend ตอบ 200 แต่ `html` ว่าง, body ไม่ใช่ JSON หรือเน็ตหลุด:** นับเป็น error ปกติที่ลองใหม่ได้ ไม่ทำให้หน้าพัง
   เทสต์อยู่ใน Task 2 และ Task 3
5. **URL หน้าคำทำนายผิด** เช่น `/houses/reading/0`, `/13`, `/abc`: ต้องไม่พัง ให้กลับวงไพ่
   เทสต์อยู่ใน Task 3 (`parseHouseNumber`)

---

### Task 1: Scaffold โปรเจกต์ กฎของจอ ฟอนต์ และรูป

**Files:**
- Create: `package.json`, `tsconfig.json`, `next.config.ts`, `eslint.config.mjs`, `vitest.config.ts`, `.gitignore`, `.env.development`, `.env.production`, `vercel.json`
- Create: `app/layout.tsx`, `app/globals.css`, `app/page.tsx` (ชั่วคราว: พื้นหลังเปล่า)
- Create: `public/fonts/Cloud-Light.otf`, `public/fonts/Cloud-Bold.otf`
- Create: `public/images/nebula.jpg`, `public/images/eclipse.jpg`, `public/images/galaxy.jpg`, `public/images/card_back.png`, `public/images/vynthra_logo.png`
- Create: `lib/env.ts`
- Test: `test/env.test.ts`

**Interfaces:**
- Produces:
  - `API_URL: string`
  - `APP_ENV: 'local' | 'dev' | 'prod'`
  - `versionLabel(version: string, env: AppEnv): string`
  - `APP_VERSION_LABEL: string`
  - CSS variables ใน `globals.css` ตามตาราง

  | ตัวแปร | ค่า |
  |---|---|
  | `--ink` | `#05060A` |
  | `--text` | `#F4F1EA` |
  | `--text-soft` | `#E4DFD4` |
  | `--text-muted` | `#D4CFC4` |
  | `--gold` | `#E9D18B` |
  | `--gold-deep` | `#C9963A` |
  | `--gold-pale` | `#FBEFC4` |
  | `--on-gold` | `#14122B` |
  | `--violet` | `#8E6BE8` |
  | `--card-cream` | `#F3EBD8` |
  | `--gold-fill` | ค่า gradient จาก `Vy.goldFill` ใน `vy.dart` |
  | `--ring-fill` | ค่า gradient จาก `Vy.ringFill` ใน `vy.dart` |

  และ font family `var(--font-cloud)`

- [ ] **Step 1: สร้าง repo และโปรเจกต์**

  ```bash
  cd ../vynthra_web && git init -b main
  npx create-next-app@16.4.6 . --ts --eslint --app --no-tailwind --no-src-dir --import-alias "@/*" --use-npm
  ```

  - ถ้าเครื่องมือไม่ยอมเพราะโฟลเดอร์มี `docs/` อยู่ ให้ย้าย `docs/` ออกชั่วคราวแล้วย้ายกลับ
  - เพิ่ม dev dependency `vitest@5.1.0` และ `jsdom`
  - เพิ่ม dependency `dompurify@3.4.18`
  - ตั้ง `version` ใน `package.json` เป็น `1.2.0`
  - เพิ่ม script `typecheck` (`tsc --noEmit`) และ `test` (`vitest run`)

- [ ] **Step 2: เขียนเทสต์ที่ fail ใน `test/env.test.ts`**

  ```ts
  expect(versionLabel('1.2.3', 'dev')).toBe('Version 1.2.3 (dev)');
  expect(versionLabel('1.2.3', 'prod')).toBe('Version 1.2.3');
  expect(versionLabel('1.2.0', 'local')).toBe('Version 1.2.0 (local)');
  ```

- [ ] **Step 3: รัน `npx vitest run test/env.test.ts`**
  ผลที่ควรได้: FAIL เพราะ `versionLabel` ยังไม่มี

- [ ] **Step 4: เขียน `lib/env.ts`**
  - อ่าน `process.env.NEXT_PUBLIC_API_URL` ถ้าไม่มีใช้ `http://localhost:8787` และตัด `/` ท้ายออก
  - อ่าน `NEXT_PUBLIC_APP_ENV` ถ้าไม่มีใช้ `local`
  - อ่าน `NEXT_PUBLIC_APP_VERSION` ถ้าไม่มีใช้ `version` จาก `package.json`
  - ไฟล์ `.env.development` และ `.env.production` ใส่ `NEXT_PUBLIC_API_URL` และ `NEXT_PUBLIC_APP_ENV`
    - ค่า local: ไม่ใส่ URL (ใช้ค่าเริ่มต้น `http://localhost:8787`), `APP_ENV=local`
    - ค่า production: `https://vynthra-service.vercel.app`, `prod`
    - CI จะทับค่าตอน build ของ dev

- [ ] **Step 5: รันเทสต์อีกครั้ง** ผลที่ควรได้: PASS

- [ ] **Step 6: เขียน `app/layout.tsx` และ `app/globals.css`**
  - `export const viewport` และ `metadata` (title "Vynthra", `manifest: '/manifest.webmanifest'`)
  - ตั้ง `appleWebApp` เป็น `{ capable: true, statusBarStyle: 'black-translucent' }`
  - โหลดฟอนต์ Cloud ด้วย `next/font/local` (Light 400, Bold 700) ตั้งชื่อตัวแปร `--font-cloud`
  - ใน `globals.css` ตั้งตัวแปรสีตาม Interfaces และพื้นหลัง `#05060A` ให้ `html, body`
    ตั้ง `color-scheme: dark` และ `-webkit-tap-highlight-color: transparent`
  - เพิ่ม `app/manifest.ts` ใส่ name, `display: 'standalone'` และ `background_color`/`theme_color` เป็น `#05060A`
    icon ใช้ `vynthra_logo.png`
  - `vercel.json`: `{ "framework": "nextjs", "git": { "deploymentEnabled": false } }`

- [ ] **Step 7: คัดลอกฟอนต์และรูป** จาก `../flutter_vynthra/assets/fonts/cloud/` และ `../flutter_vynthra/assets/images/` ไปตาม Files

- [ ] **Step 8: ตรวจ**
  - รัน `npm run typecheck && npm run lint && npm test && npx next build`
    ผลที่ควรได้: ทุกคำสั่งผ่าน
  - รัน `npx next dev -p 3000` เปิดที่ขนาด 375×812 ต้องเห็นพื้นดำทั้งจอ

- [ ] **Step 9: Commit**

  ```bash
  git add -A && git commit -m "Scaffold Next.js app with screen rules, fonts and images"
  ```

---

### Task 2: API client, ชนิดข้อมูล และการกรอง HTML

**Files:**
- Create: `lib/types.ts`, `lib/api.ts`, `lib/sanitize.ts`
- Test: `test/api.test.ts`, `test/sanitize.test.ts` (ใส่ `// @vitest-environment jsdom`)

**Interfaces:**
- Consumes: `API_URL` (Task 1)
- Produces:
  - `I18nText { th?: string; en?: string }`
  - `Card`, `Position` คัดลอก field จาก `../vynthra_service/src/types.ts`
  - `class ApiError extends Error { code: string; status: number }`
  - `getCards(fetchImpl?: typeof fetch): Promise<Card[]>`
  - `getPositions(fetchImpl?: typeof fetch): Promise<Position[]>`
  - `postStandardPrediction(cardId: string, positionId: string, fetchImpl?: typeof fetch): Promise<string>` คืนค่า html
  - `sanitizeReading(html: string): string`

- [ ] **Step 1: เขียนเทสต์ที่ fail ใน `test/api.test.ts`** ใช้ `fetch` ปลอม
  - `postStandardPrediction('c1','p1', f)`
    - ส่ง `POST ${API_URL}/v1/predictions`
    - body คือ `{"type":"standard","cardId":"c1","positionId":"p1"}` และ header `content-type: application/json`
    - คืน `'<p>x</p>'` เมื่อ response คือ `{html:'<p>x</p>'}`
  - response 429 `{error:{code:'rate_limited',message:'…'}}` ต้อง reject ด้วย `ApiError` ที่ `code === 'rate_limited'` และ `status === 429`
  - response 200 `{html:''}` ต้อง reject ด้วย `ApiError` ที่ `code === 'empty_reading'`
  - response 502 ที่ body ไม่ใช่ JSON ต้อง reject ด้วย `ApiError` ที่ `code === 'http_502'`
  - `fetch` โยน `TypeError` (เน็ตหลุด) ต้อง reject ด้วย `ApiError` ที่ `code === 'network'`
  - `getPositions` คืน array ตามลำดับที่ backend ส่ง

- [ ] **Step 2: รัน `npx vitest run test/api.test.ts`** ผลที่ควรได้: FAIL

- [ ] **Step 3: เขียน `lib/api.ts`**
  - ทุก request ตั้ง timeout ด้วย `AbortSignal.timeout(150000)`
  - timeout ให้ reject ด้วย code `timeout`

- [ ] **Step 4: เขียนเทสต์ที่ fail ใน `test/sanitize.test.ts`**
  - `<script>`, `<img onerror>`, `<a href="javascript:">`, `<iframe>` และ attribute `style`/`onclick` ต้องหายไปหมด
  - `<h3 class="x">หัว</h3><ul><li><strong>ก</strong></li></ul>` ต้องผ่านมาเหมือนเดิม
  - `<div class="header">x</div>` ต้องยังอยู่ (ซ่อนด้วย CSS ไม่ได้ลบทิ้ง)

- [ ] **Step 5: เขียน `lib/sanitize.ts`**
  - ใช้ DOMPurify
  - `ALLOWED_TAGS` คือ `h1 h2 h3 h4 p ul ol li strong em b i br div span`
  - `ALLOWED_ATTR` คือ `['class']`
  - เรียกได้ฝั่ง client เท่านั้น

- [ ] **Step 6: รัน `npm test`** ผลที่ควรได้: PASS ทั้งหมด

- [ ] **Step 7: Commit**

  ```bash
  git add -A && git commit -m "Add API client and reading sanitizer"
  ```

---

### Task 3: ส่วนประกอบของพิธี: ข้อมูลเรือน การสุ่ม การขอคำทำนาย และการเก็บสถานะ

**Files:**
- Create: `lib/ritual/constants.ts`, `lib/ritual/houses.ts`, `lib/ritual/draw.ts`, `lib/ritual/fetch-reading.ts`, `lib/ritual/storage.ts`
- Test: `test/ritual-parts.test.ts`

**Interfaces:**
- Consumes: `Card`, `Position`, `ApiError`, `postStandardPrediction` (Task 2)
- Produces:
  - ค่าเวลาทั้งหมดใน Global Constraints export จาก `constants.ts` ใช้ชื่อเดียวกัน
    และ `HOUSE_COUNT = 12`
  - `HOUSE_SHORT: readonly string[]` และ `HOUSE_ABOUT: readonly string[]`
    คัดลอกตรงจาก `houseShort`/`houseAbout` ใน `../flutter_vynthra/lib/modules/houses/houses_controller.dart`
  - `parseHouseNumber(raw: string): number | null` รับ `'1'`–`'12'` คืน index 0–11 ค่าอื่นคืน `null`
  - `drawReading(cards: Card[], positions: Position[], random?: () => number): { cards: Card[]; positions: Position[] }`
    - คืนไพ่ 12 ใบไม่ซ้ำ (Fisher–Yates)
    - คืนตำแหน่งที่เรียงตาม `seq` (ไม่มี `seq` ไว้ท้าย) แล้วเอา 12 ตัวแรก
    - throw ถ้ามีไพ่น้อยกว่า 12 ใบหรือตำแหน่งน้อยกว่า 12 ตัว
  - `interface KeyValueStore { get(key: string): string | null; set(key: string, value: string): void; remove(key: string): void }`
  - `safeStore(storage: () => Storage): KeyValueStore` กลืน error ทุกตัว (get คืน `null`)
  - `interface Sleep { (ms: number): Promise<void> }`
  - `fetchReadingWithRetry(cardId: string, positionId: string, deps: { post: typeof postStandardPrediction; cache: KeyValueStore; sleep: Sleep; isCancelled: () => boolean }): Promise<string>`
    - ถ้าลองครบแล้วยังไม่ได้ หรือถูกยกเลิก reject ด้วย `ReadingFailed`
  - `class ReadingFailed extends Error`

- [ ] **Step 1: เขียนเทสต์ที่ fail**
  - `parseHouseNumber`: `'1'` คืน `0`, `'12'` คืน `11`; `'0'`, `'13'`, `'abc'`, `'1.5'`, `''` คืน `null`
  - `drawReading` กับ random แบบกำหนดค่า (seeded): ได้ไพ่ 12 ใบ `_id` ไม่ซ้ำ ตำแหน่งเรียง `seq` 1..12
    ไพ่ 11 ใบต้อง throw
  - `fetchReadingWithRetry` ใช้ `sleep` ปลอมที่จดค่า ms ที่ถูกเรียก
    - มีแคชอยู่: คืนค่าแคช ไม่เรียก `post`
    - error ทั่วไป 2 ครั้งแล้วสำเร็จ: เรียก `sleep` ด้วย `[4000, 8000]` แล้วบันทึกแคชที่ key `c1_p1`
    - error ทั่วไป 3 ครั้ง: reject ด้วย `ReadingFailed` และเรียก `post` 3 ครั้ง
    - `rate_limited` 5 ครั้งแล้วสำเร็จ: เรียก `sleep(15000)` 5 ครั้ง
    - `rate_limited` 6 ครั้ง: ครั้งที่ 6 นับเป็น error ทั่วไป
      ลองต่ออีก 2 ครั้ง (4000, 8000) แล้ว reject เหมือน Flutter
    - `isCancelled()` เป็น `true` หลังครั้งแรก: reject ด้วย `ReadingFailed` โดยไม่เรียก `post` อีก
    - **Review Focus 2:** `cache` ที่โยน error ทั้ง get และ set ผ่าน `safeStore` แล้ว ยังคืนคำทำนายได้

- [ ] **Step 2: รัน `npx vitest run test/ritual-parts.test.ts`** ผลที่ควรได้: FAIL

- [ ] **Step 3: เขียนไฟล์ทั้งห้า** ตาม Interfaces ลำดับการลองใหม่ให้ตรงกับ `_fetch` ใน `houses_controller.dart`

- [ ] **Step 4: รันเทสต์** ผลที่ควรได้: PASS

- [ ] **Step 5: Commit**

  ```bash
  git add -A && git commit -m "Add house data, draw, reading fetch with retries and safe storage"
  ```

---

### Task 4: Engine ของพิธี

**Files:**
- Create: `lib/ritual/engine.ts`
- Test: `test/engine.test.ts`

**Interfaces:**
- Consumes: ทุกอย่างจาก Task 3
- Produces:
  - `type Phase = 'dealing' | 'revealing' | 'paused' | 'open'`
  - `interface RitualSnapshot { cards: Card[]; positions: Position[]; placed: number; revealed: number; phase: Phase; readSet: number[]; selected: number | null }`
    ส่วนนี้ถูกเก็บลง `sessionStorage`
  - `interface RitualState extends RitualSnapshot { ready: boolean[]; failed: boolean[] }`
    `ready[i]` คือมีคำทำนายของเรือน i แล้ว
  - `interface RitualDeps { fetchReading(i: number, isCancelled: () => boolean): Promise<string>; sleep: Sleep; now(): number; setAwake(on: boolean): void; save(s: RitualSnapshot): void }`
  - `createRitual(snapshot: RitualSnapshot, deps: RitualDeps): Ritual`
  - `interface Ritual { getState(): RitualState; reading(i: number): string | null; subscribe(fn: () => void): () => void; start(): void; resume(): void; tapCard(i: number): void; markRead(i: number): void; dispose(): void }`
  - `newSnapshot(drawn: { cards: Card[]; positions: Position[] }): RitualSnapshot`
    ค่าเริ่มต้นคือ `placed 0`, `revealed 0`, `phase 'dealing'`, `readSet []`, `selected null`
  - `getState()` ต้องคืน object เดิมจนกว่าสถานะจะเปลี่ยน เพื่อให้ใช้กับ `useSyncExternalStore` ได้

**พฤติกรรม** ตาม `HousesController` ใน `houses_controller.dart` มีข้อเพิ่มดังนี้
- **`start()` ใช้ได้ทั้งพิธีใหม่และพิธีที่กู้คืน:**
  - ยิง `fetchReading` เฉพาะเรือนที่ยังไม่มีคำทำนาย และยิงได้ครั้งเดียวต่อเรือนพร้อมกัน
  - วางไพ่ต่อจาก `placed` แล้วเปิดต่อจาก `revealed`
  - ถ้า `phase` เป็น `open` ไม่ต้องทำอะไรเพิ่ม
  - ถ้า `phase` เป็น `paused` ให้ทำงานเหมือน `resume()`
- **`setAwake`:** เรียก `setAwake(true)` ตอนเริ่มวางหรือเปิดไพ่
  เรียก `setAwake(false)` ตอนเข้า `paused`, ตอนเข้า `open` และตอน `dispose`
- **`save`:** เรียกทุกครั้งที่ `RitualSnapshot` เปลี่ยน
- **`tapCard`:** ใช้ได้เฉพาะ phase `open` แตะใบเดิมซ้ำเพื่อยกเลิกการเลือก
- **`markRead`:** ทำซ้ำได้โดยไม่มีผลเพิ่ม

- [ ] **Step 1: เขียนเทสต์ที่ fail** ใช้ `vi.useFakeTimers()` ผูก `sleep` กับ `now` เข้ากับนาฬิกาปลอม
  และใช้ `fetchReading` ปลอมที่ควบคุมได้ว่าเรือนไหนสำเร็จเมื่อไหร่
  - **วางไพ่:** หลัง `start()` เดินเวลา 2500 ms ได้ `placed === 1`, เดิน 30000 ms ได้ `placed === 12` และ `phase === 'revealing'`
  - **เปิดไพ่:** คำทำนายมาครบทันที หลังวางครบ ไพ่เปิดห่างกันไม่ต่ำกว่า 1800 ms
    คือที่ +1799 ms นับจากใบแรกยังเป็น `revealed === 1` และที่ +1800 ms เป็น `2`
    เปิดครบแล้วได้ `phase === 'open'` และเรียก `setAwake(false)`
  - **รอคำทำนาย:** เรือนที่ 3 ยังไม่มา ต้องได้ `revealed` ค้างที่ 2 พอเรือนที่ 3 มาจึงเปิดต่อ
  - **หยุดชั่วคราว:** เรือนที่ 5 reject ด้วย `ReadingFailed` ต้องได้ `phase === 'paused'` ที่ `revealed === 4`
    และ `failed[4] === true`
    จากนั้นเรียก `resume()` แล้วให้ fetch รอบใหม่สำเร็จ ต้องเปิดต่อจนครบ 12
  - **Review Focus 3:** เรียก `resume()` สองครั้งติดกัน `fetchReading(4)` ถูกเรียกครั้งเดียว
  - **กู้คืนพิธี:** สร้างจาก snapshot ที่ `placed 12`, `revealed 6`, `phase 'revealing'`
    ที่ 6 เรือนแรกมีแคชแล้ว แล้วเรียก `start()`
    ต้องยิง `fetchReading` เฉพาะ 6 เรือนหลัง และ `placed` ไม่ย้อนกลับ
  - **Review Focus 1:** เดินเวลาก้อนใหญ่ครั้งเดียว 120000 ms กลางการวางไพ่ (คำทำนายมาครบ)
    ได้ `revealed === 12` โดย `revealed` ไม่เคยเกิน 12 และไม่ข้ามค่า
    ตรวจจากค่าที่ subscribe จดไว้ ต้องเพิ่มทีละ 1
  - **`tapCard`:** ช่วง `revealing` ไม่มีผล ช่วง `open` เลือกได้ แตะซ้ำแล้ว `selected` กลับเป็น `null`
  - **`save`:** ถูกเรียกด้วย `placed` ล่าสุดทุกครั้งที่วางไพ่
  - **`dispose()`:** หลังเรียก ไม่มี timer หรือการเปลี่ยนสถานะเกิดขึ้นอีก

- [ ] **Step 2: รัน `npx vitest run test/engine.test.ts`** ผลที่ควรได้: FAIL

- [ ] **Step 3: เขียน `lib/ritual/engine.ts`**
  - ใช้ลูป async สองตัว (วาง, เปิด) ที่เช็ก `disposed` หลังทุก `await`
  - ใช้ตัวนับรอบ (generation) กันลูปซ้อน เมื่อมีการเรียก `resume` หรือ `start` ซ้ำ
  - การรอคำทำนายใช้ promise ต่อเรือน ไม่ใช่ stream

- [ ] **Step 4: รันเทสต์** ผลที่ควรได้: PASS

- [ ] **Step 5: Commit**

  ```bash
  git add -A && git commit -m "Add the 12-house ritual engine"
  ```

---

### Task 5: ชุด UI, DataProvider, Splash และหน้าแรก

**Files:**
- Create: `components/ui/` ได้แก่ `Background.tsx`, `Glass.tsx`, `Header.tsx`, `GoldButton.tsx`, `GlassPair.tsx`, `FootFade.tsx`, `Progress.tsx` และ `*.module.css` คู่กัน
- Create: `components/cards/` ได้แก่ `CardFace.tsx`, `CardBack.tsx`, `RaisedCard.tsx`, `Halo.tsx` และ css คู่กัน
- Create: `components/data/DataProvider.tsx`, `components/data/Splash.tsx`, `components/data/Splash.module.css`
- Modify: `app/layout.tsx` (ห่อด้วย `DataProvider`), `app/page.tsx`
- Create: `app/page.module.css`

**Interfaces:**
- Consumes: `getCards`, `getPositions`, `Card`, `Position` (Task 2), `APP_VERSION_LABEL` (Task 1)
- Produces:
  - `useAppData(): { cards: Card[]; positions: Position[] }`
    - เรียกได้ใต้ `DataProvider` เท่านั้น
    - `DataProvider` ไม่ render children จนกว่าข้อมูลพร้อม ระหว่างนั้นแสดง `<Splash>`
  - ส่วนประกอบ UI ทั้งหมดตั้งชื่อตามคลาสใน `../flutter_vynthra/lib/ui/vy.dart` และ `vy_cards.dart` โดยตัด `Vy` ออก
    และใช้ props ตาม constructor ของ Flutter
    เช่น `Background({ image, scrim = 0.42, children })`, `Header({ title, onBack })`, `Halo({ size })` (SVG 36 ซี่)
  - `CardFace({ card })` ใช้ `<img>` เมื่อมี `imageUrl`
    ไม่มีให้ใช้พื้น `--card-cream` กับดาวทอง และ `alt` เป็นชื่อไพ่ภาษาไทย

**พฤติกรรมของ Splash และ DataProvider**
- ตาม `splash.dart` และหัวข้อ Splash ใน spec
- แสดงอย่างน้อย `SPLASH_MIN_MS` เฉพาะเมื่อ `vynthra.splashSeen` ยังไม่ถูกตั้ง
  ถ้าตั้งแล้ว แสดงเฉพาะตอนที่ยังโหลดอยู่
- เมื่อโหลดล้มเหลว แสดง "เชื่อมต่อไม่สำเร็จ" และปุ่ม "ลองอีกครั้ง"
- ข้อมูลเก็บในหน่วยความจำของ provider ตลอด session

**หน้าแรก**
- ตาม `home.dart` (โลโก้ 236px, ข้อความ, เมนูกระจก 4 รายการ และเลขเวอร์ชัน)
- รายการ 2–4 ใส่ `aria-disabled="true"` จางลงที่ opacity 0.5 และมีป้าย "เร็ว ๆ นี้"
- ส่วนประกอบใดที่วาง `position: fixed` ชิดขอบจอ ต้องทำตามกฎใน Global Constraints

- [ ] **Step 1: เขียนส่วนประกอบ UI ทั้งหมด**
  ค่าขนาด สี เงา และ blur คัดลอกจากโค้ด Flutter (เช่น `VyGlass` blur 18, radius 28, tint 0.07, ขอบ white 0.2)

- [ ] **Step 2: เขียน `DataProvider` และ `Splash`** แล้วห่อ `app/layout.tsx`

- [ ] **Step 3: เขียนหน้าแรก**

- [ ] **Step 4: ตรวจบน browser**
  - เปิด backend ในเครื่อง (`cd ../vynthra_service && npm run dev`) และ `npx next dev -p 3000` ขนาด 375×812
  - เปิด `/`: ต้องเห็น Splash แล้วต่อด้วยหน้าแรก ตรงกับ `../flutter_vynthra/design_screenshots/app-mvp/1-home.jpg`
  - ปิด backend แล้วเปิดแท็บใหม่: ต้องเห็น "เชื่อมต่อไม่สำเร็จ"
    เปิด backend แล้วกด "ลองอีกครั้ง" ต้องเข้าหน้าแรกได้
  - console ต้องไม่มี error

- [ ] **Step 5: รัน `npm run typecheck && npm run lint && npm test`** ผลที่ควรได้: ผ่านทั้งหมด

- [ ] **Step 6: Commit**

  ```bash
  git add -A && git commit -m "Add UI kit, data gate with splash, and home"
  ```

---

### Task 6: Provider ของพิธีและหน้าตั้งจิต

**Files:**
- Create: `app/houses/layout.tsx`, `components/houses/RitualProvider.tsx`, `lib/wake-lock.ts`
- Create: `app/houses/page.tsx`, `components/houses/StartScreen.tsx`, `components/houses/StartScreen.module.css`
- Create: `components/cards/ThumbPad.tsx`, `components/cards/ThumbPad.module.css`

**Interfaces:**
- Consumes: `createRitual`, `newSnapshot`, `RitualSnapshot`, `Ritual` (Task 4), `drawReading`, `fetchReadingWithRetry`, `safeStore` (Task 3), `postStandardPrediction` (Task 2), `useAppData` (Task 5)
- Produces:
  - `useRitual(): { ritual: Ritual | null; state: RitualState | null; beginNew(): void; clear(): void }`
  - `useRequireRitual(): { ritual: Ritual; state: RitualState } | null`
    - คืน `null` และสั่ง `router.replace('/')` เมื่อไม่มีพิธี
  - `setWakeLock(on: boolean): void`
    - ใช้ `navigator.wakeLock` กลืน error ทุกตัว
    - ขอใหม่ตอน `visibilitychange` เมื่อยังต้องการให้จอติดอยู่

**RitualProvider**
- ตอน mount อ่าน `vynthra.houses` จาก `sessionStorage`
  ถ้ามี ให้ `createRitual(snapshot, deps)` แล้วเรียก `start()`
- `beginNew()` ทำตามลำดับ:
  1. dispose engine เดิม
  2. `drawReading`
  3. `createRitual(newSnapshot(...))`
  4. `start()`
- `clear()` dispose engine แล้วลบ key ใน `sessionStorage`
- เมื่อ provider unmount (ออกจาก `/houses/*`) ให้ dispose engine และปล่อย wake lock
  ส่วนสถานะใน `sessionStorage` ไม่ต้องลบตรงนี้
- `deps.save` เขียนลง `sessionStorage` ผ่าน `safeStore`
- `deps.fetchReading` เรียก `fetchReadingWithRetry` ด้วย `localStorage` ผ่าน `safeStore`

**หน้าตั้งจิต**
- ตาม `houses_start_page.dart` ทั้งข้อความ จังหวะ และขนาดในกล่อง 440×620
- พื้นที่ด้านล่างสูง 150 บวกระยะ safe-area
- นิ้วโป้งต้องกดพร้อมกันสองข้าง
  - ยกเว้นเมื่อ `!matchMedia('(any-pointer: coarse)').matches` กดแผ่นเดียวก็พอ
- รับนิ้วด้วย `pointerdown`/`pointerup`/`pointercancel`/`lostpointercapture` และ `setPointerCapture`
- นับเวลา `HOLD_MS` ด้วย `requestAnimationFrame` เพื่อให้วงแหวนขยับลื่น
- เมื่อครบ:
  1. `navigator.vibrate?.(40)`
  2. `beginNew()`
  3. `router.replace('/houses/spread')`

- [ ] **Step 1: เขียน `lib/wake-lock.ts` และ `RitualProvider`** แล้วใส่ใน `app/houses/layout.tsx`

- [ ] **Step 2: เขียน `ThumbPad` และหน้าตั้งจิต**

- [ ] **Step 3: ตรวจบน browser** ขนาด 375×812
  - นับถอยหลังจาก 10 ถึง 0 แล้วแผ่นนิ้วโป้งจึงปรากฏ
  - กดแผ่นค้างด้วยเมาส์ 3 วินาที: ไปหน้า `/houses/spread` (หน้านั้นยังว่าง ไม่เป็นไร)
    และ `sessionStorage['vynthra.houses']` มีไพ่ 12 ใบ
  - ยกนิ้วที่ 2 วินาที: วงแหวนกลับไปเริ่มนับใหม่
  - ใน DevTools ที่เปิด touch emulation ต้องกดสองจุดพร้อมกัน
    ทดสอบด้วยการส่ง PointerEvent `pointerType: 'touch'` สองตัวที่ `pointerId` ต่างกันผ่าน JS

- [ ] **Step 4: รัน `npm run typecheck && npm run lint && npm test`** ผลที่ควรได้: ผ่านทั้งหมด

- [ ] **Step 5: Commit**

  ```bash
  git add -A && git commit -m "Add ritual provider and the thumb-hold start screen"
  ```

---

### Task 7: หน้าวงไพ่

**Files:**
- Create: `app/houses/spread/page.tsx`
- Create: `components/houses/Spread.tsx`, `components/houses/Spread.module.css`, `components/houses/Dial.tsx`, `components/houses/spread-geometry.ts`
- Test: `test/spread-geometry.test.ts`

**Interfaces:**
- Consumes: `useRequireRitual`, `useRitual` (Task 6), `HOUSE_SHORT` (Task 3), ส่วนประกอบใน `components/cards` และ `components/ui` (Task 5)
- Produces:
  - `cardRect(i: number): { x: number; y: number; w: number; h: number }`
    อยู่ในพิกัดกล่อง 440×676 คัดลอกสูตรจาก `cardRect` ใน `houses_spread_page.dart`
    - จุดกลาง (220,348), รัศมี rx 162, ry 236
    - ใบที่ 12 ขนาด 66×119 ใบอื่น 58×90

- [ ] **Step 1: เขียนเทสต์ที่ fail**
  - `cardRect(11)` ได้ `w === 66` และ `h === 119`, `cardRect(0)` ได้ `w === 58` และ `h === 90`
  - ค่า `x`, `y` ของ `cardRect(0)` และ `cardRect(6)` ตรงกับที่คำนวณจากสูตร Flutter
    เขียนค่าที่ได้จากสูตรลงในเทสต์

- [ ] **Step 2: รันเทสต์** ผลที่ควรได้: FAIL แล้วเขียน `spread-geometry.ts` ให้ผ่าน

- [ ] **Step 3: เขียน `Dial` (SVG)**
  - มีวงแสง วงแหวน ขีดเรือน และลำแสงทองพร้อมเพชรชี้เรือนที่กำลังวางหรือเปิด
  - ตาม `_DialPainter`

- [ ] **Step 4: เขียน `Spread`** ทั้งกล่อง 440×676 ย่อขยายด้วย CSS ให้พอดีความกว้างและความสูงที่เหลือของจอ
  - **ชั้นภาพ:** ช่องเส้นประ, หลังไพ่, หน้าไพ่, แสงของใบที่ค้าง, จางที่ opacity 0.36, เครื่องหมายถูก, ป้ายทองของเรือนสำคัญ
  - **รัศมี:** ที่ (220,308) r 107 ช่วงเปิดไพ่ และที่ (220,278) r 96 ตอนเลือกไพ่
  - **ไพ่ที่ยกขึ้น:** ที่ (164,206) ขนาด 112×204 ตอนเปิด และที่ (168,184) ขนาด 104×188 ตอนเลือก
  - **ข้อความกลางผัง:** ตามแต่ละ phase
  - **ท้ายจอ:** ใช้ `FootFade` แล้ววางตามกฎ fixed
    แสดงแถบความคืบหน้า "กำลังอ่านไพ่ของคุณ", ปุ่ม "เปิดไพ่ต่อ" (paused)
    หรือ "เริ่มอ่านจากเรือนวาสนา" พร้อมคำแนะนำ หรือ "อ่านคำทำนายเรื่องนี้"
  - **การแตะ:** แตะไพ่เรียก `ritual.tapCard(i)`
  - **ปุ่มอ่าน:** พาไป `/houses/reading/${n}` ด้วย `router.push`
  - **ปุ่มย้อนกลับที่หัวจอ:** เรียก `clear()` แล้ว `router.replace('/')`
  - **ปุ่มย้อนกลับของเบราว์เซอร์:** ต้องได้ผลเดียวกัน
    เพราะหน้าตั้งจิตถูก `replace` ไปแล้ว ย้อนกลับจะไป `/`
    - หน้าแรกอยู่นอก `app/houses/layout.tsx` จึงเรียก `useRitual` ไม่ได้
    - ให้ `app/page.tsx` ลบ `vynthra.houses` ออกจาก `sessionStorage` ผ่าน `safeStore` ใน `useEffect` ตอน mount
      การมาถึงหน้าแรกจึงแปลว่าออกจากพิธีเสมอ
    - engine เดิมถูก dispose ตอน layout ของ houses unmount (Task 6)
  - **เคารพ `prefers-reduced-motion`:** ไม่มีแอนิเมชันการบิน ใช้การจางแทน

- [ ] **Step 5: ตรวจบน browser** กับ backend dev (`NEXT_PUBLIC_API_URL=https://vynthra-service-dev.vercel.app`) ขนาด 375×812
  - เทียบภาพกับ `2-dealing.jpg`, `3-revealing.jpg` และ `4-selected.jpg` ใน `../flutter_vynthra/design_screenshots/app-mvp/`
  - รีโหลดระหว่างเปิดไพ่: ไพ่ชุดเดิมกลับมา เปิดต่อจากใบเดิม
  - ใน DevTools บล็อก URL `*/v1/predictions` แล้วเริ่มพิธีใหม่:
    ต้องเข้าสถานะหยุดชั่วคราวพร้อมปุ่ม "เปิดไพ่ต่อ"
    ปลดบล็อกแล้วกดปุ่ม ต้องเปิดต่อจนครบ
  - ข้อความในหน้าไม่มีคำต้องห้าม
  - ถ้า browser บล็อก request ไป backend dev ด้วย CORS แปลว่า `ALLOWED_ORIGINS` ของ `vynthra-service-dev`
    ไม่ได้รวม `http://localhost:3000` ให้หยุดและ **[ขออนุมัติ]** เจ้าของก่อนแก้ค่า
    ระหว่างรอ ใช้ backend ในเครื่องที่ตั้ง `ALLOWED_ORIGINS=*` ไปก่อน

- [ ] **Step 6: รัน `npm run typecheck && npm run lint && npm test`** ผลที่ควรได้: ผ่านทั้งหมด

- [ ] **Step 7: Commit**

  ```bash
  git add -A && git commit -m "Add the spread: dealing, revealing, pause and selection"
  ```

---

### Task 8: หน้าคำทำนายและหน้าปิดท้าย

**Files:**
- Create: `app/houses/reading/[n]/page.tsx`, `components/houses/Reading.tsx`, `components/houses/Reading.module.css`, `components/houses/Pager.tsx`
- Create: `app/houses/end/page.tsx`, `components/houses/End.tsx`, `components/houses/End.module.css`

**Interfaces:**
- Consumes: `useRequireRitual`, `useRitual` (Task 6), `parseHouseNumber`, `HOUSE_ABOUT` (Task 3), `sanitizeReading` (Task 2), ส่วนประกอบ UI (Task 5)

**หน้าคำทำนาย**
- ตาม `house_reading_page.dart`
- **พารามิเตอร์ `n`:** ถ้า `parseHouseNumber(n)` เป็น `null` หรือเรือนนั้นยังไม่เปิด ให้ `router.replace('/houses/spread')`
- **เมื่อเข้าหน้า:** เรียก `ritual.markRead(i)` ใน `useEffect`
- **เนื้อหา:** แสดง `sanitizeReading(ritual.reading(i))` ด้วย `dangerouslySetInnerHTML`
  - ใน CSS Module ใช้ `:global(.header) { display: none }`
  - สไตล์ตาม tag ให้ตรงกับ `customStylesBuilder` ใน Flutter
    เช่น h2/h3 ขนาด 19px น้ำหนัก 700 margin `22px 0 8px` และ li margin-bottom 8px
- **`Pager`:**
  - ต้องไม่ล้นที่ความกว้าง 320px ให้จุดหดลงได้
  - เลื่อนเรือนด้วย `router.replace(`/houses/reading/${n±1}`)`
  - เรือนสุดท้ายใช้ปุ่ม "จบการอ่านไพ่" พาไป `/houses/end`
- **ปุ่มย้อนกลับ:** ของหัวจอและของเบราว์เซอร์ กลับวงไพ่
  ใช้ `router.back()` เมื่อมาจากวงไพ่ ถ้าไม่ใช่ให้ `router.replace('/houses/spread')`

**หน้าปิดท้าย**
- ตาม `houses_end_page.dart`
- "ดูวงไพ่อีกครั้ง" ทำ `router.replace('/houses/spread')`
- "กลับหน้าแรก" เรียก `clear()` แล้ว `router.replace('/')`

- [ ] **Step 1: เขียนหน้าคำทำนายและ `Pager`**

- [ ] **Step 2: เขียนหน้าปิดท้าย**

- [ ] **Step 3: ตรวจบน browser** กับ backend dev ขนาด 375×812 และ 320×640
  - เทียบภาพกับ `5-reading.jpg` และ `6-end.jpg`
  - เปิด `/houses/reading/0`, `/houses/reading/13` และ `/houses/reading/abc` ต้องกลับไปวงไพ่
  - รีโหลดหน้าคำทำนาย: ยังอยู่หน้าเดิม คำทำนายแสดงจากแคช
  - เปิด `/houses/end` ในแท็บใหม่ (ไม่มีพิธี) ต้องไปหน้าแรก
  - "กลับหน้าแรก" แล้วเปิด `/houses/spread`: ต้องไปหน้าแรก เพราะสถานะถูกล้างแล้ว

- [ ] **Step 4: รัน `npm run typecheck && npm run lint && npm test && npx next build`** ผลที่ควรได้: ผ่านทั้งหมด

- [ ] **Step 5: Commit**

  ```bash
  git add -A && git commit -m "Add reading pages with pager and the closing screen"
  ```

---

### Task 9: ตรวจทั้ง flow และเอกสาร

**Files:**
- Create: `README.md`, `CLAUDE.md`

- [ ] **Step 1: เดินครบ flow กับ backend dev** ที่ 375×812 ตั้งแต่ `/` จนถึงหน้าปิดท้าย
  - ต้องได้คำทำนายครบ 12 เรือน
  - ถ่ายภาพหน้าจอ 6 ขั้นเก็บไว้ที่ `docs/screenshots/`
- [ ] **Step 2: ค้นข้อความต้องห้ามในโค้ด UI**
  รัน `grep -rniE "\bAI\b|gemini|ประมวลผล|สับใหม่" app components`
  ผลที่ควรได้: ไม่มีผลลัพธ์
- [ ] **Step 3: ค้น credential**
  รัน `grep -rniE "mongodb|api[_-]?key|secret|password" app components lib`
  ผลที่ควรได้: ไม่มีผลลัพธ์
- [ ] **Step 4: เขียน `README.md` และ `CLAUDE.md`** แบบเดียวกับ `../flutter_vynthra/CLAUDE.md`
  - คำสั่งพื้นฐาน: `npm run dev` ที่พอร์ต 3000
  - environment ตาม Global Constraints
  - เวอร์ชันและขั้นตอน release
  - CI
  - ข้อควรระวัง ได้แก่ กฎของจอ iOS 26, รูปไพ่ใช้ `<img>`, ไม่มี credential และเวลาทำนาย 35 วินาที
- [ ] **Step 5: Commit**

  ```bash
  git add -A && git commit -m "Document the web app and record the verified flow"
  ```

---

### Task 10: CI, deploy ขึ้น dev และส่งให้เจ้าของตรวจบน iPhone

ทุกขั้นที่มีป้าย **[ขออนุมัติ]** ต้องหยุดถามเจ้าของก่อน และใช้คำตอบจากเจ้าของในแชตเท่านั้น

**Files:**
- Create: `.github/workflows/deploy.yml`
- Create: `.github/scripts/resolve-version.mjs` (คัดลอกจาก `../flutter_vynthra/.github/scripts/resolve-version.mjs`)

**Workflow**
- ใช้ `../vynthra_service/.github/workflows/deploy.yml` เป็นแม่แบบ: job `test`, `deploy`, `tag` และ concurrency
- ใน job `test` รัน `npm ci`, `npm run typecheck`, `npm run lint` และ `npm test`
- ก่อน `vercel build` ส่ง env ดังนี้
  - `NEXT_PUBLIC_APP_VERSION=<version จาก resolver>`
  - `NEXT_PUBLIC_APP_ENV`: `dev` สำหรับ `rc/**` และ `prod` สำหรับ `main`
  - `NEXT_PUBLIC_API_URL` ตาม env
- project id มาจาก `vars.VERCEL_PROJECT_ID_DEV` และ `vars.VERCEL_PROJECT_ID_PROD`
  เป็นค่าเดียวกับใน repo Flutter ดูได้ด้วย `gh variable list --repo nopparatma/flutter_vynthra`

- [ ] **Step 1: เขียน workflow และ resolver** แล้ว commit บน `main` ในเครื่อง

- [ ] **Step 2: [ขออนุมัติ] สร้าง GitHub repo และ push `main`**
  - คำสั่ง: `gh repo create nopparatma/vynthra_web --public --source . --push`
  - ตั้ง secret `VERCEL_TOKEN` ให้เจ้าของเป็นคนใส่ค่าเอง ส่วน variables ทั้งสามตัวคัดลอกค่ามาจาก repo Flutter ได้
  - push `main` ครั้งแรกจะ deploy prod จึงต้องปิด trigger ของ `main` ใน workflow ไว้ก่อน
    หรือ push แค่ branch `rc/1.2.0`
    เลือกวิธีที่ปลอดภัยกว่า: สร้าง repo โดยไม่ push แล้ว push เฉพาะ `rc/1.2.0` ใน Step 5

- [ ] **Step 3: [ขออนุมัติ] ตรวจค่าของ Vercel project**
  - ตรวจ framework, output และ Node ของ `vynthra-web-dev` ด้วย `vercel project inspect` หรือเครื่องมือ Vercel
  - ถ้าต้องแก้ค่า ให้ขออนุมัติก่อน
  - จดเลข deployment ปัจจุบัน (Flutter) ไว้สำหรับ rollback

- [ ] **Step 4: [ขออนุมัติ] ปิด workflow ของ Flutter และตั้งค่า backend**
  - ปิด workflow ของ Flutter ด้วย `gh workflow disable main.yml --repo nopparatma/flutter_vynthra`
  - ตั้ง `PREDICTION_RATE_LIMIT=30` ของ `vynthra-service-dev` แล้ว redeploy ตาม `../vynthra_service/CLAUDE.md`
  - prod ทำหลังรอบนี้ผ่าน

- [ ] **Step 5: push `rc/1.2.0` แล้วตรวจผล**
  - `git checkout -b rc/1.2.0 && git push -u origin rc/1.2.0`
  - ดูผลด้วย `gh run watch`: ทุก job ต้องผ่าน และ tag `v1.2.1` ถูกติด
  - เปิด https://vynthra-web-dev.vercel.app ที่ขนาดมือถือ หน้าแรกต้องขึ้น "Version 1.2.1 (dev)"
  - ถ้าพัง ใช้ `vercel rollback` กลับไป deployment ที่จดไว้

- [ ] **Step 6: ส่งให้เจ้าของตรวจบน iPhone**
  - ให้เจ้าของเปิดลิงก์บน iPhone (Safari 26) โดยปิดแท็บเดิมก่อน
  - ต้องไม่มีแถบขาว และเล่นได้ครบ flow
  - งานเสร็จเมื่อเจ้าของยืนยันข้อนี้
