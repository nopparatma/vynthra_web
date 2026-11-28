# Vynthra Web Redesign Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** เปลี่ยนหน้าเว็บ Vynthra จากหน้าตาแอปเป็นเว็บมือถือตามแบบรอบที่ 5 และปรับกลไกพิธีให้ไพ่หงายตามจังหวะ อ่านได้ทีละใบ เลือกเรื่องในใจได้ และบันทึกภาพไพ่ได้

**Architecture:**
- **กลไกพิธี (`lib/ritual/`):** TypeScript ล้วนเหมือนเดิม แยก "ไพ่หงาย" (เดินตามนาฬิกา) ออกจาก "คำทำนายพร้อม" (ต่อเรือน)
- **ตรรกะของหน้าจอ:** ฟังก์ชันล้วนใน `lib/` (สถานะช่อง ข้อความสถานะ เรือนถัดไป ประโยคนำ การวาดภาพ) หน้าจอแค่เรียกใช้
- **หน้าจอ:** เขียน component ใหม่ทั้งหมดด้วย CSS Modules เป็นเอกสารเลื่อนได้ ไม่มี element ตรึงตำแหน่ง
- **ภาพแชร์:** วาดด้วย canvas ในเบราว์เซอร์ รูปไพ่ดึงผ่าน rewrite `/card-img/` ให้เป็น origin เดียวกัน

**Tech Stack:** Next.js 16.4 (App Router, `cacheComponents`), React 19, TypeScript, CSS Modules, DOMPurify 3, Vitest 5 + jsdom

**Spec:** `docs/superpowers/specs/2026-11-29-vynthra-web-redesign-design.md`
อ่าน spec คู่กับแผนทุกครั้ง แผนนี้ไม่ทวนข้อความ ขนาด และลำดับบนหน้าที่ spec เขียนไว้แล้ว
แบบอ้างอิง: ภาพ `../flutter_vynthra/.playwright-mcp/redesign-v5/{1-Main,2-Start,3-Spread,4-Reading,5-End}.png`
และ canvas https://claude.ai/artifact/LLCNoLTC3DFC1Fvj2bxhxe

## Global Constraints

- **ที่ตั้งและ branch:** repo `../vynthra_web` แตก branch `redesign` จาก `rc/1.2.0` ในเครื่อง
  **ห้าม push** ทุก push เข้า `rc/**` deploy ขึ้น dev ทันที การ push ต้องให้เจ้าของสั่ง
- **ห้ามมี credential ในโค้ด** env มีแค่ `NEXT_PUBLIC_API_URL`, `NEXT_PUBLIC_APP_ENV`, `NEXT_PUBLIC_APP_VERSION`
- **คำต้องห้ามใน UI:** "AI", "Gemini", "ประมวลผล" ห้ามมีปุ่มสับ เลือกไพ่ใหม่ หรือข้ามพิธี
- **ข้อความ:** ใช้ตามที่ spec เขียนไว้ในเครื่องหมายคำพูดทุกตัวอักษร ข้อความเดิมที่ spec ไม่ได้เปลี่ยนให้คงของเดิม ห้ามแต่งเพิ่ม
- **กฎของจอ iOS 26:** viewport `width=device-width, initial-scale=1, viewport-fit=cover`, `themeColor` และพื้น `html`/`body` = `#05060A`,
  ห้าม `body { overflow: hidden }`, `body` สูงอย่างน้อย `calc(100lvh + 24px)`, **ห้ามมี `position: fixed`** ในงานนี้,
  เว้นขอบด้วย `env(safe-area-inset-*)`
- **ตัวอักษร:** เนื้อหาไม่เล็กกว่า 15px สีข้อความจางสุด `#CFC8BB`
- **รูปไพ่:** แสดงด้วย `<img src={card.imageUrl}>` ธรรมดา ห้าม `next/image`
  canvas และพาธ `/card-img/` ใช้ได้เฉพาะใน `lib/share-image.ts`
- **ค่าคงที่ (`lib/ritual/constants.ts`):** `HOUSE_COUNT` 12, `HOLD_MS` 3000, `REVEAL_STEP_MS` 2500,
  `RETRY_DELAYS_MS` `[4000, 8000]`, `BUSY_DELAY_MS` 15000, `BUSY_RETRIES` 5
  ลบ `READ_SECONDS`, `DEAL_STEP_MS`, `MIN_REVEAL_STEP_MS`, `SPLASH_MIN_MS`
- **key ที่เก็บข้อมูล:** แคชคำทำนาย `localStorage` `${cardId}_${positionId}`, พิธี `sessionStorage` `vynthra.houses`
- **ทุกหน้าใต้ `/houses` ต้องมี `export const instant = false`** (มีอยู่แล้วใน `app/houses/layout.tsx`)
- **หน้าถูกซ่อนด้วย `<Activity>` ไม่ได้ unmount:** state ของหน้าที่ต้องเริ่มใหม่เมื่อกลับมา ต้อง reset ใน cleanup ของ `useLayoutEffect`
- **เคารพ `prefers-reduced-motion`**
- ทุก task จบด้วย `npm run typecheck && npm run lint && npm test` ผ่าน แล้ว commit

## Review Focus

1. **รีโหลดกลางพิธีขณะหงายได้บางใบ:** ไพ่ที่หงายแล้วต้องยังหงาย ลำดับไม่เปลี่ยน และใบถัดไปหงายต่อ ไม่เริ่มนับใหม่จากใบแรก
2. **คำทำนายของเรือนหนึ่งล้มเหลวขณะใบอื่นสำเร็จ:** เรือนอื่นต้องอ่านได้ตามปกติ และ `retry(i)` ต้องไม่ยิงซ้ำเรือนที่สำเร็จแล้ว
3. **ผู้ใช้สลับแอปขณะกดค้าง หรือ pointer ถูกยกเลิก:** ความคืบหน้าต้องหยุด ไม่วิ่งต่อจนครบเอง
4. **HTML คำทำนายไม่มี `.lead`, มีหลายอัน หรือ `.lead` ว่าง:** หน้าต้องไม่พัง ไม่มีกล่องว่าง และไม่ตัดเนื้อหาผิดส่วน
5. **สร้างภาพแชร์เมื่อรูปไพ่โหลดไม่ได้ หรือไพ่ไม่มี `imageUrl`:** ต้องได้ภาพที่ใช้หน้าไพ่สำรอง หรือแจ้งข้อผิดพลาด ไม่ค้างเงียบ

---

### Task 1: กลไกพิธีใหม่

**Files:**
- Modify: `lib/ritual/constants.ts`, `lib/ritual/houses.ts`, `lib/ritual/engine.ts`, `lib/ritual/snapshot.ts`
- Test: rewrite `test/engine.test.ts`; modify `test/snapshot-wakelock.test.ts`, `test/ritual-parts.test.ts` (เฉพาะส่วนที่อ้างของที่เปลี่ยน)

**Interfaces — Produces:**
```ts
// constants.ts: ตาม Global Constraints
// houses.ts
export const HOUSE_SHORT: readonly string[]; // ชุดใหม่ตาม spec หัวข้อ "ชื่อเรือน"
export const TOPICS: readonly { label: string; house: number }[];
// ความรัก 6, การเงิน 1, การงาน 9, สุขภาพ 7, ครอบครัว 3, ภาพรวม 11
export function revealOrder(focus: number | null): number[]; // focus ก่อน แล้ว 0..11 ที่เหลือ
// engine.ts
export type Phase = 'revealing' | 'open';
export interface RitualSnapshot { cards: Card[]; positions: Position[]; focus: number | null; order: number[]; revealed: number; phase: Phase; readSet: number[] }
export interface RitualState extends RitualSnapshot { ready: boolean[]; failed: boolean[] }
export interface Ritual { getState(): RitualState; reading(i: number): string | null; subscribe(fn: () => void): () => void;
  start(): void; retry(i: number): void; markRead(i: number): void; dispose(): void }
export function newSnapshot(drawn: { cards: Card[]; positions: Position[] }, focus: number | null): RitualSnapshot;
export function isRevealed(s: Pick<RitualSnapshot, 'order' | 'revealed'>, i: number): boolean;
export function createRitual(snapshot: RitualSnapshot, deps: RitualDeps): Ritual; // RitualDeps คงเดิม
```
พฤติกรรม: `start()` ขอคำทำนายทุกเรือนที่ยังไม่มี แล้วถ้า phase เป็น `revealing` ให้หงายใบถัดไปทันทีเมื่อ `revealed === 0`
จากนั้นทุก `REVEAL_STEP_MS` จนครบ 12 แล้วเป็น `open` การหงายไม่รอคำทำนาย `start()` เรียกซ้ำได้โดยไม่เร่งจังหวะ
`retry(i)` ขอใหม่เฉพาะเรือนที่ `failed[i]` wake lock: เปิดเมื่อ `start()` ปิดเมื่อ phase เป็น `open` และทุกเรือน `ready` หรือ `failed`

- [ ] **Step 1: เขียนเทสต์ที่ fail** ใน `test/engine.test.ts` (ใช้ `setup()` แบบเดิม ปรับให้ตรง interface ใหม่ และ `vi.useFakeTimers()`):
  - `revealOrder(null)` เท่ากับ `[0..11]`; `revealOrder(6)` เท่ากับ `[6,0,1,2,3,4,5,7,8,9,10,11]`
  - "turns the first card at once and one more every REVEAL_STEP_MS without waiting for readings": ไม่ settle คำทำนายเลย หลัง `start()` `revealed === 1`; เดินเวลา 2500 → 2; เดินอีก 2500×10 → 12 และ `phase === 'open'`
  - "opens the chosen house first": focus 6 → หลัง `start()` `isRevealed(state, 6)` จริง และ `isRevealed(state, 0)` เท็จ
  - "asks for all 12 readings at start": `fetchReading` ถูกเรียกครบ 12 เรือนก่อนเดินเวลา
  - "a failed house does not stop the others": เรือน 2 reject → `failed[2]`, เรือนอื่น `ready`, `revealed` ยังเดินถึง 12
  - "retry asks again only for the failed house": หลัง `retry(2)` network มีเรือน 2 เพิ่มครั้งเดียว และ `retry(3)` (ไม่ได้ fail) ไม่ยิง
  - "a second start does not speed up the reveal": เรียก `start()` สองครั้ง เดินเวลา 2500 → `revealed === 2`
  - "restores mid-reveal and carries on": snapshot `revealed: 5, phase: 'revealing'` → หลัง `start()` ยัง 5 แล้วเดิน 2500 → 6 (Review Focus 1)
  - "restored open ritual refetches every reading": snapshot `open` → `fetchReading` ครบ 12 และ phase คง `open`
  - "saves the snapshot on each change" และ "keeps the wake lock until readings settle"
  - ใน `test/snapshot-wakelock.test.ts`: snapshot ใหม่ parse ได้; snapshot ที่ไม่มี `order`, `order` ไม่ใช่ permutation ของ 0..11, `focus` นอกช่วง, หรือ phase `'dealing'` → `null`
- [ ] **Step 2:** `npm test` ต้อง fail ที่เทสต์ใหม่
- [ ] **Step 3:** แก้ `constants.ts`, `houses.ts` (คง `HOUSE_ABOUT`, `parseHouseNumber`), `engine.ts`, `snapshot.ts` ตาม interface
  ไฟล์ที่ยัง import ของเก่า (`StartScreen`, `Spread`, `Reading`, `RitualProvider`) ให้แก้เท่าที่ typecheck ผ่าน
  ใน `RitualProvider` เปลี่ยน `beginNew` เป็น `beginNew(focus: number | null)`; หน้าจอเก่าที่เหลือจะถูกแทนใน Task 4–6
  ถ้าหน้าจอเก่าแก้ให้ผ่านไม่ได้โดยง่าย ให้แทนเนื้อหาด้วย component ว่างที่คืน `null` พร้อมลบเทสต์ของมัน
- [ ] **Step 4:** `npm run typecheck && npm run lint && npm test` ผ่าน
- [ ] **Step 5:** commit `Reveal cards on a clock and let each house be read on its own`

### Task 2: ตรรกะของหน้าจอ

**Files:**
- Create: `lib/ritual/view.ts`, `lib/reading-lead.ts`
- Modify: `lib/sanitize.ts` (ไม่เปลี่ยนพฤติกรรม เพิ่มเทสต์ว่า class `lead` รอด)
- Test: `test/ritual-view.test.ts`, `test/reading-lead.test.ts`, `test/sanitize.test.ts`

**Interfaces — Consumes:** `RitualState`, `isRevealed`, `HOUSE_SHORT` จาก Task 1
**Produces:**
```ts
// view.ts
export type TileKind = 'down' | 'turning' | 'waiting' | 'ready' | 'read' | 'failed';
export function tileKind(s: RitualState, i: number): TileKind;
// down: ยังไม่หงาย; turning: ใบถัดไปใน order (order[revealed] === i) ขณะ revealing
// หงายแล้ว: failed > read (อยู่ใน readSet และ ready) > ready > waiting
export const TILE_LABEL: Record<TileKind, string>; // '', 'กำลังเปิด', 'กำลังอ่าน', 'แตะอ่าน', 'อ่านแล้ว', 'ลองอีกครั้ง'
export interface SpreadStatus { title: string; detail: string; progress: number; latest: number | null; allFailed: boolean }
export function spreadStatus(s: RitualState): SpreadStatus;
// revealing: title 'กำลังเปิดเรือนที่ N {ชื่อสั้น}' (N = order[revealed]+1), detail 'เปิดแล้ว K จาก 12 ใบ เหลืออีก M ใบ', progress K/12
// open ยังไม่ครบ: 'กำลังอ่านไพ่ของคุณ', 'พร้อมอ่านแล้ว R จาก 12 เรือน', progress R/12
// open ครบ: 'ไพ่ของคุณพร้อมครบ 12 เรือนแล้ว', detail '', progress 1
// allFailed: ทุกเรือน failed → title 'เชื่อมต่อไม่สำเร็จ'
// latest: เรือนที่หงายล่าสุด (order[revealed-1]) หรือ null; เป็น null เมื่อทุกเรือน ready
export function nextHouse(s: RitualState, i: number): { kind: 'house'; index: number } | { kind: 'turning' } | { kind: 'end' };
// ตัวถัดไปใน order; ถ้ายังไม่หงาย → 'turning'; ถ้า i เป็นตัวสุดท้ายของ order → 'end'
export function readCount(s: RitualState): number;
// reading-lead.ts (ใช้ DOMParser, ฝั่ง client)
export function splitLead(html: string): { lead: string | null; body: string };
```

- [ ] **Step 1: เขียนเทสต์ที่ fail**
  - `tileKind`: ครบ 6 ชนิด และลำดับความสำคัญ failed > read > ready > waiting; เรือน focus ที่ยังไม่หงายเป็น `down`
  - `spreadStatus`: ข้อความตรงตัวอักษรทั้ง 4 กรณี ด้วย state ที่ `revealed: 4, order: revealOrder(6)` ได้ title `'กำลังเปิดเรือนที่ 4 ญาติมิตร'` และ detail `'เปิดแล้ว 4 จาก 12 ใบ เหลืออีก 8 ใบ'`
  - `nextHouse`: order ของ focus 6 → จาก 6 ไป 0; จาก 5 ไป 7; จาก 11 เป็น `end`; ตัวถัดไปยังไม่หงายเป็น `turning`
  - `splitLead` (Review Focus 4):
    - `'<p class="lead">ก</p><p>ข</p>'` → `{ lead: 'ก', body: '<p>ข</p>' }`
    - ไม่มี `.lead` → `{ lead: null, body: html เดิม }`
    - `.lead` สองอัน → ใช้อันแรก อันที่สองยังอยู่ใน body
    - `.lead` ว่างหรือมีแต่ช่องว่าง → `lead: null` และตัด element ว่างนั้นออก
    - `.lead` ซ้อนอยู่ใน `<div>` → ยังดึงได้
  - `sanitizeReading('<p class="lead" onclick="x()">ก</p><script>1</script>')` → `'<p class="lead">ก</p>'`
- [ ] **Step 2:** `npm test` ต้อง fail
- [ ] **Step 3:** เขียน `view.ts` และ `reading-lead.ts`
- [ ] **Step 4:** ตรวจผ่านทั้งสามคำสั่ง
- [ ] **Step 5:** commit `Add the view logic for the spread and the reading lead`

### Task 3: โครงร่วมและหน้าแรก

**Files:**
- Create: `components/ui/{SiteNav,HeroBand,CardFan,GoldLink,FramedBox}.tsx` + `.module.css`, `components/home/HouseWheel.tsx` + `.module.css`
- Modify: `app/globals.css`, `app/page.tsx`, `app/page.module.css`, `components/data/DataProvider.tsx`, `app/houses/layout.tsx`
- Delete: `components/data/Splash.tsx` + css, เทสต์ที่อ้าง Splash
- Test: `test/data-provider.test.tsx`, `test/house-wheel.test.ts`

**Interfaces — Produces:**
```tsx
<SiteNav right={{ label: 'ไพ่ 12 เรือน' } | { label: 'ไพ่ทั้ง 12 ใบ', href: '/houses/spread' }} />
<HeroBand>{children}</HeroBand>            // ภาพเนบิวลาไล่ลงเป็น #05060A เลื่อนไปกับหน้า
<CardFan faces={[src?, src?]} size="s"|"m" /> // หลังไพ่กลาง + ซ้ายขวา (รูปหน้าไพ่หรือหลังไพ่)
<GoldLink href="..." >label</GoldLink>; <GoldButton onClick>label</GoldButton> // หน้าตาเดียวกัน
<FramedBox>{children}</FramedBox>          // กรอบทองสองชั้น
// DataProvider
export function useAppData(): AppData | null;            // null = ยังไม่มา
export function useAppDataStatus(): 'loading' | 'ready' | 'error';
export function useRetryAppData(): () => void;
<DataGate>{children}</DataGate> // แสดง 'กำลังโหลดข้อมูล...' หรือ 'เชื่อมต่อไม่สำเร็จ' + 'ลองอีกครั้ง' จนข้อมูลมา แล้วจึงเรนเดอร์ children
// home/HouseWheel
export function wheelPoints(count: number, cx: number, cy: number, r: number): { x: number; y: number }[]; // เริ่มที่ 12 นาฬิกา ตามเข็ม
```
`DataProvider` อยู่ใน root layout เหมือนเดิมแต่เรนเดอร์ children เสมอ และเริ่มโหลดทันทีที่ mount
`app/houses/layout.tsx` ครอบ `<DataGate><RitualProvider>` (RitualProvider ใช้ข้อมูลที่ไม่ null ผ่าน gate)

- [ ] **Step 1: เขียนเทสต์ที่ fail**
  - `wheelPoints(12, 0, 0, 100)[0]` ≈ `{0, -100}`, `[3]` ≈ `{100, 0}`, `[6]` ≈ `{0, 100}`
  - DataProvider: children เรนเดอร์ทันทีก่อนข้อมูลมา; `DataGate` แสดง "กำลังโหลดข้อมูล..." แล้วเปลี่ยนเป็น children เมื่อ `getCards`/`getPositions` resolve; reject → "เชื่อมต่อไม่สำเร็จ" และกด "ลองอีกครั้ง" แล้วโหลดใหม่
- [ ] **Step 2:** `npm test` ต้อง fail
- [ ] **Step 3:** ทำ component และหน้าแรกตาม spec ข้อ 1 และภาพ `1-Main.png`
  หน้าแรกคง `<LeaveRitual />` และป้ายเวอร์ชัน `globals.css`: คงกฎเดิมของ `html`/`body`
- [ ] **Step 4:** ตรวจผ่านทั้งสามคำสั่ง แล้ว `npm run dev` เปิด `/` ที่ 390×844: ปุ่ม "เริ่มเปิดไพ่" อยู่ในจอแรก ไม่มี scroll แนวนอน
- [ ] **Step 5:** commit `Rebuild the home page as a scrolling page without a splash`

### Task 4: หน้าตั้งจิต

**Files:**
- Create: `components/houses/{FocusPage,TopicChips,HoldCircle}.tsx` + css, `lib/hold.ts`
- Modify: `app/houses/page.tsx`
- Delete: `components/houses/StartScreen.*`, `components/cards/ThumbPad.*`, `test/start-screen-activity.test.tsx`
- Test: `test/hold.test.ts`, `test/focus-page.test.tsx`

**Interfaces — Consumes:** `TOPICS`, `HOLD_MS`, `useRitual().beginNew(focus)`
**Produces:**
```ts
// lib/hold.ts: ตัวสะสมเวลากดค้าง ไม่ผูก React
export interface Hold { press(now: number): void; release(now: number): void; progress(now: number): number; reset(): void }
export function createHold(totalMs: number): Hold; // progress 0..1 สะสมข้ามการยกนิ้ว ไม่ลดลง
```
`HoldCircle` props: `{ progress: number; held: boolean; onPress(): void; onRelease(): void }` เป็น `<button>` จับ pointer ด้วย `setPointerCapture`
ปล่อยเมื่อ `pointerup`, `pointercancel`, `lostpointercapture`, `blur` และเมื่อ `document.visibilitychange` เป็น hidden (Review Focus 3)
`FocusPage` เดิน progress ด้วย `requestAnimationFrame` ขณะกด ครบ 1 แล้วเรียก `beginNew(focus)` ครั้งเดียว และ `router.push('/houses/spread')`

- [ ] **Step 1: เขียนเทสต์ที่ fail**
  - `createHold(3000)`: กดที่ 0 ปล่อยที่ 1000 → `progress(5000)` = 1/3; กดอีกที่ 5000 → `progress(7000)` = 1; ไม่เกิน 1; `release` โดยไม่ได้กดไม่มีผล; `reset()` กลับเป็น 0
  - FocusPage (fake timers, mock `beginNew` และ router): กดค้าง 1000 ms ปล่อย กดอีก 2000 ms → `beginNew` ถูกเรียกครั้งเดียว
  - เลือกชิป "ความรัก" แล้วกดครบ → `beginNew(6)`; ไม่เลือก → `beginNew(null)`; แตะชิปเดิมซ้ำ → ยกเลิก
  - ใต้ชิปแสดง "ไพ่จะเปิดเรือนความรักให้คุณก่อน" เมื่อเลือก
  - ซ่อนหน้าด้วย `<Activity mode="hidden">` แล้วแสดงใหม่ → progress 0 และไม่มีชิปที่เลือก
  - ส่ง `visibilitychange` (hidden) ขณะกด → progress หยุดเพิ่ม
- [ ] **Step 2:** `npm test` ต้อง fail
- [ ] **Step 3:** ทำตาม spec ข้อ 2 และภาพ `2-Start.png` ส่วนบนให้เตี้ยพอที่หัวข้อของชิปอยู่ในจอแรกที่ 390×844
- [ ] **Step 4:** ตรวจผ่านทั้งสามคำสั่ง แล้วลองใน dev: กดค้างด้วยเมาส์และ Space ได้ ยกแล้วกดต่อได้
- [ ] **Step 5:** commit `Rebuild the focus page with topic chips and a hold that resumes`

### Task 5: หน้าไพ่ 12 ใบ

**Files:**
- Create: `components/houses/{SpreadPage,SpreadStatus,FocusCard,HouseGrid}.tsx` + css
- Modify: `app/houses/spread/page.tsx`, `components/cards/CardFace.tsx` (ถ้าต้องปรับขนาด)
- Delete: `components/houses/{Spread,Dial}.*`, `spread-geometry.ts`, `components/cards/{Halo,RaisedCard}.*`, `components/ui/useFitScale.ts`, `test/spread-geometry.test.ts`, `test/spread-animations.test.tsx`
- Test: `test/spread-page.test.tsx`

**Interfaces — Consumes:** `useRequireRitual()`, `tileKind`, `TILE_LABEL`, `spreadStatus`, `HOUSE_SHORT`

- [ ] **Step 1: เขียนเทสต์ที่ fail** (เรนเดอร์ด้วย ritual ปลอมที่คืน state ที่กำหนด)
  - ช่อง `ready` และ `read` เป็นลิงก์ไป `/houses/reading/N`; ช่อง `down`, `turning`, `waiting` ไม่มี `<a>` และไม่มี `<button>`
  - ช่อง `failed` เป็นปุ่ม กดแล้วเรียก `retry(i)`
  - ตารางเรียงเรือน 1–12 เสมอแม้ `order` เริ่มที่ 6
  - มี focus: การ์ดเรื่องในใจแสดงชื่อสั้นของเรือนนั้น; พร้อมแล้วมีลิงก์ "อ่านเลย" ไปเรือนนั้น; ยังไม่พร้อมแสดง "กำลังอ่านไพ่ของคุณ" และไม่มีลิงก์; ไม่มี focus ไม่มีการ์ดนี้
  - กล่องสถานะแสดง title/detail จาก `spreadStatus` และ "ปิดหน้านี้แล้วกลับมาได้ ไพ่ของคุณยังอยู่ครบ"
  - `latest` ไม่ null: แสดง "ระหว่างรอ รู้จักไพ่ที่เพิ่งเปิด" กับ `description[0].category.th` ของไพ่ใบนั้น; ไพ่ไม่มี description ไม่แสดงส่วนนี้
- [ ] **Step 2:** `npm test` ต้อง fail
- [ ] **Step 3:** ทำตาม spec ข้อ 3 และภาพ `3-Spread.png`
  ภาพพลิกไพ่เล่นครั้งเดียวต่อใบ: จำใบที่เคยแสดงเป็นหน้าแล้วใน ref ระดับ module (รอด Activity) ใบที่จำไว้ไม่ใส่ class animation
- [ ] **Step 4:** ตรวจผ่านทั้งสามคำสั่ง
- [ ] **Step 5:** commit `Rebuild the spread as a scrolling grid that can be read card by card`

### Task 6: หน้าคำทำนาย

**Files:**
- Create: `components/houses/{ReadingPage,NextHouse}.tsx` + css
- Modify: `app/houses/reading/[n]/page.tsx`
- Delete: `components/houses/{Reading,Pager}.*`, `lib/ritual/nav.ts`, `components/ui/{Background,Glass,GlassPair,Header,FootFade,Progress}.*`, `test/reading-retry.test.tsx`
- Test: `test/reading-page.test.tsx`

**Interfaces — Consumes:** `useRequireRitual()`, `isRevealed`, `nextHouse`, `readCount`, `splitLead`, `sanitizeReading`, `HOUSE_SHORT`, `HOUSE_ABOUT`, `parseHouseNumber`
**Produces:** `ReadingPage` มี prop `onSaveImage?: (house: number) => void` ปุ่ม "บันทึกภาพไพ่ใบนี้" แสดงเมื่อมี prop นี้ (Task 7 ต่อสาย)

- [ ] **Step 1: เขียนเทสต์ที่ fail**
  - เรือนยังไม่หงาย หรือ `n` เป็น `0`, `13`, `abc` → `router.replace('/houses/spread')`
  - หงายแล้วยังไม่ `ready` → "กำลังอ่านไพ่ของคุณ"; `failed` → "การเชื่อมต่อขาดหายไป" และกด "ลองอีกครั้ง" เรียก `retry(i)`
  - คำทำนายมี `.lead` → มีกล่อง "ไพ่บอกว่า" และประโยคนั้นปรากฏครั้งเดียวบนหน้า; ไม่มี `.lead` → ไม่มีข้อความ "ไพ่บอกว่า"
  - ไพ่มี description หมวด "ความหมายของไพ่" → แสดงหัวข้อและเนื้อหา; ไม่มี → ไม่แสดงหัวข้อ
  - `markRead(i)` ถูกเรียกเมื่อคำทำนายแสดง และไม่ถูกเรียกขณะยังรอ
  - การ์ดถัดไป: `house` → ลิงก์ `/houses/reading/M` พร้อมชื่อสั้น; `turning` → ลิงก์ `/houses/spread` กับ "ไพ่ใบถัดไปกำลังเปิด"; `end` → "เรือนสุดท้าย" ลิงก์ `/houses/end`
  - ป้าย "เรื่องในใจคุณ" แสดงเฉพาะเรือน focus
- [ ] **Step 2:** `npm test` ต้อง fail
- [ ] **Step 3:** ทำตาม spec ข้อ 4 และภาพ `4-Reading.png` สไตล์ของ HTML คำทำนายกำหนดตาม tag ใน CSS Module (`.body :global(h2)` ฯลฯ)
  เปลี่ยนเรือนแล้ว `window.scrollTo(0, 0)`
- [ ] **Step 4:** ตรวจผ่านทั้งสามคำสั่ง
- [ ] **Step 5:** commit `Rebuild the reading page as an article with the card's own meaning`

### Task 7: ภาพแชร์และหน้าปิดท้าย

**Files:**
- Create: `lib/share-image.ts`, `lib/share-file.ts`, `components/houses/{EndPage,ShareCard}.tsx` + css
- Modify: `next.config.ts`, `app/houses/end/page.tsx`, `components/houses/ReadingPage.tsx` (ต่อสายปุ่มบันทึก)
- Delete: `components/houses/End.*`
- Test: `test/share-image.test.ts`, `test/share-file.test.ts`, `test/end-page.test.tsx`

**Interfaces — Produces:**
```ts
// next.config.ts: async rewrites() → [{ source: '/card-img/:path*', destination: 'https://vynthra.s3.ap-southeast-2.amazonaws.com/:path*' }]
// share-image.ts
export const CARD_IMG_HOST = 'vynthra.s3.ap-southeast-2.amazonaws.com';
export function sameOriginCardUrl(imageUrl: string | undefined): string | null; // host ตรง → '/card-img' + pathname; อื่น ๆ หรือ undefined → null
export function wrapThai(text: string, maxWidth: number, measure: (s: string) => number): string[];
export interface ShareSpec { kind: 'overview' | 'single'; cards: { name: string; imageUrl?: string }[]; // overview 3 ใบ (กลางก่อน), single 1 ใบ
  quote: string; houseLabel: string | null; host: string }
export function overviewSpec(s: RitualState, leadOf: (i: number) => string | null, showHouse: boolean, host: string): ShareSpec;
export function singleSpec(s: RitualState, i: number, lead: string | null, host: string): ShareSpec;
export async function renderShareImage(spec: ShareSpec): Promise<Blob>; // canvas 1080×1920 → PNG; reject เมื่อวาดไม่ได้
// share-file.ts
export async function saveImage(blob: Blob, filename: string): Promise<void>;          // ลิงก์ download
export async function shareImage(blob: Blob, filename: string): Promise<'shared' | 'saved'>; // navigator.share ถ้า canShare({files}) ไม่งั้น saveImage
```
`overviewSpec`: ใบกลาง = เรือน focus หรือเรือน 0, อีกสองใบ = ตัวถัดไปใน `order`; `quote` = lead ของใบกลาง หรือ `'ไพ่บอกทางไว้ให้แล้ว'`;
`houseLabel` = `'เรือน' + ชื่อสั้น` เมื่อ `showHouse` ไม่งั้น `null`
`singleSpec`: `houseLabel` เป็น `null` เสมอ; `quote` = lead หรือ `'ไพ่บอกทางไว้ให้แล้ว'`
`renderShareImage`: ไพ่ที่ `sameOriginCardUrl` เป็น null หรือโหลดรูปไม่ได้ ให้วาดหน้าไพ่สำรองสีครีมพร้อมชื่อไพ่ (Review Focus 5)

- [ ] **Step 1: เขียนเทสต์ที่ fail**
  - `sameOriginCardUrl('https://vynthra.s3.ap-southeast-2.amazonaws.com/cards/a.png')` → `'/card-img/cards/a.png'`; host อื่น, `undefined`, สตริงที่ไม่ใช่ URL → `null`
  - `wrapThai`: ข้อความสั้นได้บรรทัดเดียว; ข้อความยาวไม่มีบรรทัดไหนกว้างเกิน `maxWidth`; ต่อทุกบรรทัดกลับได้ข้อความเดิม (ไม่นับช่องว่างขอบ)
  - `overviewSpec`: focus 6 → ใบกลางเป็นไพ่เรือน 6 และ `cards.length === 3`; `showHouse: false` → `houseLabel === null`; `true` → `'เรือนความรัก'`; ไม่มี lead → quote สำรอง
  - `singleSpec`: `houseLabel === null` แม้เป็นเรือน focus
  - `shareImage`: `navigator.canShare` คืน true → เรียก `navigator.share` พร้อมไฟล์ คืน `'shared'`; ไม่มี `share` → คืน `'saved'`; ผู้ใช้ยกเลิก share (`AbortError`) → ไม่ throw และไม่ดาวน์โหลดซ้ำ
  - EndPage: phase ไม่ใช่ `open` → `router.replace('/houses/spread')`; สารบัญมี 12 ลิงก์ไป `/houses/reading/1..12` ด้วยชื่อสั้น;
    ตัวเลือกเริ่มที่ "ไม่บอกเรื่องที่ดู" และตัวอย่างการ์ดไม่มีชื่อเรือน; เลือก "บอกชื่อเรือน" แล้วมี; ซ่อนหน้าด้วย Activity แล้วกลับมา → กลับเป็นไม่บอก;
    เรือน 12 มี lead → มีกล่อง "ภาพรวมจากไพ่สรุปคำทำนาย"; ไม่มี → ไม่มีกล่อง;
    `renderShareImage` reject → แสดง "สร้างภาพไม่สำเร็จ ลองอีกครั้ง"
- [ ] **Step 2:** `npm test` ต้อง fail
- [ ] **Step 3:** ทำตาม spec ข้อ 5 กับหัวข้อ "ภาพสำหรับบันทึกและแชร์" และภาพ `5-End.png`
  ใน canvas: รอ `document.fonts.ready`; ฟอนต์อ่านชื่อจริงจาก `getComputedStyle(document.body).fontFamily`; โลโก้และเนบิวลาจาก `/images/`
  `renderShareImage` ไม่เทสต์ด้วย jsdom (ไม่มี canvas) ตรวจด้วยตาใน Step 4
- [ ] **Step 4:** ตรวจผ่านทั้งสามคำสั่ง แล้วใน dev กับ backend dev: เล่นจนจบ กด "บันทึกภาพ" ได้ไฟล์ PNG 1080×1920 ที่มีรูปไพ่จริง
  ตรวจว่า `/card-img/cards/venus_god.png` ตอบ 200 เป็นรูป
- [ ] **Step 5:** commit `Add the closing page with a card image to save and share`

### Task 8: เก็บกวาด เอกสาร และตรวจบน Safari

**Files:**
- Modify: `CLAUDE.md`, `README.md`, `docs/screenshots/*`
- Delete: ไฟล์ component, css และเทสต์เก่าที่ไม่มีใคร import แล้ว

- [ ] **Step 1:** หาไฟล์ที่ไม่ถูก import: ทุกไฟล์ในรายการ "ลบเมื่อไม่มีที่ใช้" ของ spec ต้องหายไป
  และ `grep -rn "position: fixed" app components` ต้องไม่มีผล
- [ ] **Step 2:** `grep -rniE "\bAI\b|gemini|ประมวลผล|สับใหม่|เร็ว ๆ นี้" app components lib` ต้องไม่มีผล
- [ ] **Step 3:** แก้ `CLAUDE.md` ตามข้อสุดท้ายของ spec หัวข้อ "ข้อที่ตัดสินใจหลังการตรวจของผู้ลงมือ" และแก้ `README.md` ส่วน flow
- [ ] **Step 4:** `npm run build` ผ่าน แล้วตรวจบน iOS Simulator (Safari) ด้วย `npm run dev` ชี้ backend dev (โหมด mock):
  - ทั้ง 5 หน้าเทียบกับภาพ `redesign-v5` ที่กว้าง 390 ไม่มี scroll แนวนอน ไม่มีแถบขาว ปัดแล้วแถบล่างของ Safari ย่อ
  - เล่นครบ flow สองรอบ: เลือก "ความรัก" (เรือน 7 หงายก่อน) และไม่เลือก (เรือน 1 หงายก่อน)
  - อ่านใบแรกได้ก่อนหงายครบ 12 ใบ
  - รีโหลดและกดย้อนกลับที่ทุกหน้า: ไพ่ชุดเดิม ลำดับเดิม
  - ย้อนกลับไปหน้าตั้งจิต: วงว่าง ไม่มีชิปที่เลือก
  - บันทึกภาพจากหน้าคำทำนายและหน้าปิดท้าย
  ถ่ายภาพหน้าจอทั้ง 5 หน้าลง `docs/screenshots/` แทนของเดิม
- [ ] **Step 5:** commit `Update the docs for the redesigned flow` แล้ว**หยุด** รายงานเจ้าของ: ยังไม่ push,
  backend ยังไม่ส่ง `<p class="lead">` กล่อง "ไพ่บอกว่า" และกล่องภาพรวมจึงยังไม่ขึ้นจนกว่างานฝั่ง `vynthra_service` จะทำ
