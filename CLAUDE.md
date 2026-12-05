# Vynthra Web (Next.js)

เว็บดูไพ่ 12 เรือน ข้อมูลไพ่และคำทำนายมาจาก backend `vynthra_service`
(repo แยก อยู่ที่ `../vynthra_service` มี CLAUDE.md ของตัวเอง)
เว็บไม่ต่อ MongoDB หรือ Gemini ตรง ไม่มี Route Handler หรือ server action
และต้องไม่มี credential ใด ๆ ในโค้ด

เว็บนี้มาแทนแอป Flutter (`../flutter_vynthra`) ที่เลิกทำแล้ว รอบแรกยกหน้าตาแอปมาทั้งชุด
รอบที่สองออกแบบใหม่ให้เป็นเว็บมือถือ (เลื่อนลงได้ทุกหน้า ใช้ปุ่มย้อนกลับของเบราว์เซอร์)

Spec: `docs/superpowers/specs/2026-11-29-vynthra-web-redesign-design.md` (ตัวจริงของ flow ปัจจุบัน)
ส่วนที่ spec นั้นไม่ได้พูดถึงให้ยึด `docs/superpowers/specs/2026-11-15-vynthra-web-design.md`

## คำสั่งพื้นฐาน

- รันในเครื่อง (พอร์ต 3000): `npm run dev` ใช้ `.env.development` (`NEXT_PUBLIC_APP_ENV=local`)
  และยิง backend ที่ `http://localhost:8787` ถ้าไม่ตั้ง `NEXT_PUBLIC_API_URL`
- รันกับ API dev:
  `NEXT_PUBLIC_API_URL=https://vynthra-service-dev.vercel.app NEXT_PUBLIC_APP_ENV=dev npm run dev`
- ตรวจ: `npm run typecheck`, `npm run lint`, `npm test` (Vitest) และ `npm run build`
- `npm run build` อ่าน `.env.production` ซึ่งชี้ API prod ใช้ตรวจการ build เท่านั้น
- Next.js เวอร์ชันนี้ต่างจากที่รู้จัก ก่อนเขียนโค้ดให้อ่านคู่มือใน
  `node_modules/next/dist/docs/` (ดู `AGENTS.md`)

## โครงสร้าง

- `app/`: หน้าและเส้นทาง `/` (หน้าแรก), `/houses` (ตั้งจิต), `/houses/spread` (ไพ่ 12 ใบ),
  `/houses/reading/[n]` (คำทำนายเรือนที่ n = 1–12), `/houses/end` (ปิดท้าย)
  `app/houses/layout.tsx` ห่อทุกหน้าด้วย `DataGate` และ `RitualProvider` และต้องมี `export const instant = false`
- `components/`:
  - `ui/`: `SiteNav`, `HeroBand`, `CardFan`, `FramedBox`, `GoldButton`, `GoldLink`
  - `cards/`: `CardFace`, `CardBack`
  - `home/`: `HouseWheel` (วงล้อ 12 เรือนบนหน้าแรก)
  - `houses/`: หน้าของพิธี (`FocusPage`, `SpreadPage`, `ReadingPage`, `ReadingRoute`, `EndPage`)
    ส่วนประกอบ (`TopicChips`, `HoldCircle`, `SpreadStatus`, `FocusCard`, `HouseGrid`, `NextHouse`, `ShareCard`),
    `RitualProvider` (ถือ engine และมี `useRitual`, `useRequireRitual`), `LeaveRitual`, `useShareImage`
  - `data/`: `DataProvider` (โหลดไพ่และเรือนครั้งเดียว) กับ `DataGate` (แสดง "กำลังโหลดข้อมูล..."
    หรือ "เชื่อมต่อไม่สำเร็จ" ในเนื้อหา ไม่บังทั้งแอป)
- `lib/ritual/`: ตรรกะพิธีที่ไม่ผูกกับ UI ทดสอบด้วยนาฬิกาปลอมใน `test/`
  `engine.ts` (engine), `view.ts` (สถานะช่อง ข้อความกล่องสถานะ เรือนถัดไป), `houses.ts` (ชื่อเรือน ชิป `TOPICS`
  `revealOrder`), `draw.ts` (สุ่มไพ่), `snapshot.ts` (อ่าน snapshot จาก sessionStorage), `fetch-reading.ts`
  (ดึงคำทำนายพร้อมลองใหม่และแคช), `storage.ts`, `constants.ts`
- `lib/api.ts`: เรียก backend, `lib/sanitize.ts`: กรอง HTML ของคำทำนาย (DOMPurify คง `class` ไว้)
- `lib/reading-lead.ts` / `lib/house-lead.ts`: ดึงประโยคนำ (`.lead`) ออกจากคำทำนาย
- `lib/share-image.ts` / `lib/share-file.ts`: วาดภาพแชร์ลง canvas / บันทึกหรือแชร์ไฟล์ภาพ
- `lib/hold.ts`: ตัวนับการกดค้าง, `lib/wake-lock.ts`: กันจอดับระหว่างพิธี
- CSS Modules อย่างเดียว ไม่ใช้ Tailwind

## Environment

ค่าต่อ environment มีแค่สามตัว เป็น URL สาธารณะ ไม่ใช่ความลับ อ่านผ่าน `lib/env.ts`

| ตัวแปร | ความหมาย |
|---|---|
| `NEXT_PUBLIC_API_URL` | ที่อยู่ backend (ถ้าไม่ตั้งใช้ `http://localhost:8787`) |
| `NEXT_PUBLIC_APP_ENV` | `local` \| `dev` \| `prod` |
| `NEXT_PUBLIC_APP_VERSION` | เลขเวอร์ชัน CI ใส่ให้ ถ้าไม่ตั้งใช้ `version` ใน `package.json` |

| Environment | API | Web |
|---|---|---|
| local (ไม่ใส่ตัวแปร) | `http://localhost:8787` | `http://localhost:3000` |
| dev | https://vynthra-service-dev.vercel.app | https://vynthra-web-dev.vercel.app |
| prod | https://vynthra-service.vercel.app | https://vynthra-web.vercel.app |

เลขเวอร์ชันแสดงที่หน้าแรกเป็น `Version 1.2.3 (dev)` prod ไม่แสดง `(prod)`

## เวอร์ชัน

รูปแบบ `major.minor.patch` เช่น `1.2.3` เลข patch มาจาก CI ไม่ต้องแก้มือ
`package.json` เก็บแค่ฐาน `major.minor.0` (ตอนนี้ `1.2.0`)

ตรรกะอยู่ที่ `.github/scripts/resolve-version.mjs` (เหมือน `../flutter_vynthra`):

- **push เข้า `rc/**`**: patch +1 จาก tag ล่าสุดของสายนั้น (`v1.2.2` -> `1.2.3`)
  เมื่อ deploy ผ่านติด tag `v1.2.3`
- **push เข้า `main`**: ไม่บวกเลข CI อ่าน tag ของ commit ที่ merge เข้ามาแล้วใช้เลขนั้น
  prod จึงได้เลขเดียวกับตัวที่ tester ทดสอบ ถ้า commit ไม่มี tag CI ต้อง fail
- ขึ้น minor/major ใหม่: แก้ฐานใน `package.json` แล้ว patch เริ่มที่ 0 ใหม่
- อย่าติด tag `v*` ด้วยมือ และอย่าลบ tag
- เลข patch ของเว็บกับ backend นับแยกกัน ตรงกันแค่ `major.minor`

## ขั้นตอน release

1. ทำงานบน `rc/x.y.0` (รอบแรกคือ `rc/1.2.0`)
2. push เข้า `rc/**` -> deploy ขึ้น `vynthra-web-dev` ทันที
3. แก้ bug บน branch เดิมจนผ่าน ทุก push ได้เลขใหม่
4. รอให้ CI ของ commit ล่าสุดบน rc ผ่านและติด tag แล้ว merge เข้า `main`
   -> deploy ขึ้น `vynthra-web`
5. ถ้า release รอบนั้นแก้ backend ด้วย ใช้ชื่อ branch `rc/x.y.0` เดียวกันใน `vynthra_service`
   และ merge backend เข้า `main` ก่อนหรือพร้อมกับเว็บ

## CI (`.github/workflows/deploy.yml`)

- ทำงานเมื่อ push เข้า `main` หรือ `rc/**` (และรันเฉพาะเทสต์เมื่อเป็น pull request)
- ขั้นตอน: resolve version, typecheck, lint, test, `vercel pull`, `vercel build --prod`,
  `vercel deploy --prebuilt --prod` แล้วติด tag เมื่อเป็น rc (เหมือน `../vynthra_service/.github/workflows/deploy.yml`)
- project Vercel `vynthra-web-dev` และ `vynthra-web` ไม่ผูก Git
  (`vercel.json` ตั้ง `git.deploymentEnabled: false`) จึง deploy ได้ทาง workflow เท่านั้น
- ใช้ secret `VERCEL_TOKEN` และ variables `VERCEL_ORG_ID`, `VERCEL_PROJECT_ID_DEV`,
  `VERCEL_PROJECT_ID_PROD` ต้องตั้งใน repo นี้เอง
- ทุก push เข้า `rc/**` อัปเดต web dev ทันที อย่า push งานที่ยังไม่พร้อมทดสอบ
- ห้าม push เข้า `rc/**` หรือ `main` จนกว่าเจ้าของสั่ง

## กลไกพิธี (`lib/ritual/engine.ts`)

ไพ่ที่จับได้รู้ตั้งแต่เริ่ม ที่ต้องรอคือคำทำนาย จึงแยก "ไพ่หงาย" ออกจาก "คำทำนายพร้อม"

- **`focus`**: เลขเรือน 0–11 ที่ผู้ใช้เลือกจากชิป 6 อัน (`TOPICS` ใน `lib/ritual/houses.ts`:
  ความรัก→6, การเงิน→1, การงาน→9, สุขภาพ→7, ครอบครัว→3, ภาพรวม→11) หรือ `null` เมื่อไม่เลือก
- **`order`**: เลขเรือน 12 ตัวตามลำดับที่ไพ่หงาย (`revealOrder(focus)`) เรือน `focus` มาก่อน
  แล้วตามด้วยเรือนที่เหลือเรียง 0–11 ถ้าไม่มี `focus` ก็เรียง 0–11
  `cards[i]` กับ `positions[i]` ยังเรียงตามเรือน 0–11 เสมอ มีแค่ลำดับการหงายที่เปลี่ยน
- **ไพ่หงายตามนาฬิกา ไม่รอคำทำนาย**: `start()` หงายใบแรกทันที แล้วใบถัดไปทุก `REVEAL_STEP_MS`
  เรือน `i` หงายแล้วเมื่อ `order.indexOf(i) < revealed` (`isRevealed`) `start()` เรียกซ้ำได้โดยไม่เร่งนาฬิกา
- **คำทำนายขอพร้อมกันทั้ง 12 เรือนตั้งแต่ `start()` ครั้งแรก** แต่ละเรือนมี `ready[i]` กับ `failed[i]` ของตัวเอง
  เรือนที่ล้มเหลวไม่หยุดพิธีและไม่กระทบเรือนอื่น `retry(i)` ยิงเฉพาะเรือนที่ `failed[i]` เป็นจริง
  (ไม่ยิงซ้ำเรือนที่สำเร็จหรือกำลังขอ) และ `start()` รอบหลังไม่ขอเรือนที่ล้มเหลวซ้ำ
- **อ่านได้เมื่อ** เรือนนั้นหงายแล้วและ `ready[i]` ไม่ต้องรอใบอื่น (`tileKind` ใน `lib/ritual/view.ts`:
  `down`, `turning`, `waiting`, `ready`, `read`, `failed`)
- **phase** มีสองค่า: `'revealing'` และ `'open'` (หงายครบ 12 ใบ) ไม่มี `'dealing'`, `'paused'`, `selected`,
  `tapCard`, `placed` ถ้าทุกเรือนล้มเหลว กล่องสถานะแสดง "เชื่อมต่อไม่สำเร็จ" และแต่ละช่องมี "ลองอีกครั้ง"
- **snapshot ใน `sessionStorage` key `vynthra.houses`** เก็บ `cards`, `positions`, `focus`, `order`, `revealed`,
  `phase`, `readSet` ไม่เก็บข้อความคำทำนาย (อยู่ในแคช `localStorage`) snapshot รูปแบบเก่า (ไม่มี `order`)
  หรือข้อมูลที่ไม่ถูกต้อง `parseSnapshot` คืน `null` ซึ่งถือว่าไม่มีพิธี
- **หลังรีโหลด**: ไพ่ที่หงายแล้วยังหงายและลำดับเดิม จังหวะหงายเดินต่อจากใบถัดไป ไม่เริ่มนับใหม่
  คำทำนายดึงจากแคชก่อน ไม่มีค่อยขอใหม่ และขอ wake lock ใหม่
- **กล่องสถานะหน้าไพ่ 12 ใบ** (`SpreadStatus`) สูงคงที่ตลอดที่หน้าแสดง: ถ้ามีไพ่ใบใดมีเรื่องเล่า (`description`)
  จะกันที่ของ "ระหว่างรอ รู้จักไพ่ที่เพิ่งเปิด" ไว้ตั้งแต่แรก และคงไว้ (ว่าง) เมื่อพร้อมครบ เพื่อไม่ให้ช่องด้านล่างขยับ
  `aria-live` ครอบเฉพาะหัวข้อกับรายละเอียด
- **wake lock** เปิดระหว่าง `'revealing'` และจนกว่าคำทำนายจะ ready หรือ failed ครบทุกเรือน
- **`RitualProvider`** สร้างและ `dispose` engine ใน effect เท่านั้น (ไม่สร้างตอน render เพราะ StrictMode)
  `beginNew(focus)` สุ่มไพ่แล้วบันทึก snapshot ทันที พิธีใหม่เริ่มเมื่อการกดค้างที่ `/houses` ครบเท่านั้น
  (เข้าหน้านั้นเฉย ๆ ยังไม่แตะพิธีเดิม) หน้าแรกลบ snapshot (`LeaveRitual`) หน้าใต้ `/houses` ที่ต้องมีพิธีใช้ `useRequireRitual()`
  ซึ่งส่งกลับไปหน้าแรกเมื่อไม่มีพิธี
- **หน้าถูกซ่อนด้วย `<Activity>` ไม่ได้ unmount** (`cacheComponents` เปิดอยู่) state ของหน้าที่ต้องเริ่มสะอาดเมื่อกลับมา
  (เช่น หน้าตั้งจิต: ความคืบหน้าของการกดค้างและชิปที่เลือก) ต้อง reset ใน cleanup ของ `useLayoutEffect`
- **ห้ามอ่านเลขเรือนจาก `useParams()`** บน Vercel การกดลิงก์ไป `/houses/reading/N` ได้โครงหน้าที่ build ไว้ล่วงหน้ามาก่อน
  ซึ่งค่า `n` ยังเป็นตัวแทน (`%%drp:n:…%%`) ให้ใช้ `readingHouseFromPath(usePathname())` จาก `lib/ritual/houses.ts`
  อาการนี้ไม่เกิดกับ `next start` ในเครื่อง ต้องลองบน dev

### ค่าคงที่ (`lib/ritual/constants.ts`)

`HOUSE_COUNT = 12`, `HOLD_MS = 3000`, `REVEAL_STEP_MS = 2500`, `RETRY_DELAYS_MS = [4000, 8000]`,
`BUSY_DELAY_MS = 15000`, `BUSY_RETRIES = 5` อย่าปรับโดยไม่ตกลงกัน
ค่า `READ_SECONDS`, `DEAL_STEP_MS`, `MIN_REVEAL_STEP_MS`, `SPLASH_MIN_MS` ถูกลบแล้ว อย่าเอากลับมา

### การกดค้าง (`HoldCircle`, `lib/hold.ts`)

ครบเมื่อกดสะสมได้ `HOLD_MS` ยกนิ้วแล้วความคืบหน้าค้างไว้ แตะอีกครั้งนับต่อ (ไม่เริ่มใหม่) ไม่มีการบังคับรอก่อนกด
ความคืบหน้าต้องหยุดเมื่อ pointer ถูกยกหรือยกเลิก (`pointerup`, `pointercancel`, `lostpointercapture`, `blur`)
หรือหน้าไปอยู่เบื้องหลัง วงกลมเป็น `<button>` กด Space หรือ Enter ค้างได้
`touch-action: none` ใช้เฉพาะบนวงกลม

## รูปแบบคำทำนาย (`.lead`)

backend ส่ง HTML ก้อนเดียว เว็บใช้ element แรกที่มี class `lead` (เช่น `<p class="lead">…</p>`) เป็น "ประโยคนำ"
(`splitLead` ใน `lib/reading-lead.ts` ทำงานกับ HTML ที่ผ่าน `sanitizeReading` แล้ว)

- ประโยคนำแสดงในกล่อง "ไพ่บอกว่า" และถูกตัดออกจากบทความ แคชเก็บ HTML เดิมไม่แก้
- ไม่มี `.lead` หรือ `.lead` ว่าง: ไม่มีกล่อง "ไพ่บอกว่า" ไม่มีกล่อง "ภาพรวมจากไพ่สรุปคำทำนาย" ที่หน้าปิดท้าย
  และภาพแชร์ใช้ประโยคสำรอง "ไพ่บอกทางไว้ให้แล้ว" (ภาพรวมใช้ประโยคนำของเรือน `focus` ก็ต่อเมื่อผู้ใช้เลือก "บอกชื่อเรือน" ดูหัวข้อภาพแชร์)
- `sanitizeReading` ต้องคง `class` ไว้ ห้ามตัดออก
- backend ยังไม่ส่ง `.lead` (เป็นงานของ `vynthra_service`) กล่องเหล่านี้จึงยังไม่ขึ้นจนกว่า backend จะทำ

## รูปไพ่และภาพแชร์

- **แสดงรูปไพ่ด้วย `<img src={card.imageUrl}>` ธรรมดาเท่านั้น** ห้าม `next/image` ห้าม fetch
  ถ้าไม่มี `imageUrl` ใช้ `CardFace` (หน้าไพ่สีครีมมีดาว ชื่อไพ่ 12–16px ตัดที่ 4 บรรทัด
  และซ่อนชื่อเมื่อกล่องแคบกว่า 70px เหลือแต่ดาว `aria-label` ยังมีชื่อเต็ม)
- **canvas และพาธ `/card-img/` ใช้ได้เฉพาะใน `lib/share-image.ts`** เพราะรูปมาจาก S3 bucket `vynthra`
  ซึ่งไม่ได้เปิด CORS วาดรูปจากโดเมนนั้นลง canvas แล้ว export ไม่ได้
  จึงมี rewrite ใน `next.config.ts`: `/card-img/:path*` → `https://vynthra.s3.ap-southeast-2.amazonaws.com/:path*`
  และวาดผ่านพาธนี้ (โดเมนเดียวกับเว็บ ไม่ต้องใส่ `crossOrigin`) ที่อื่นห้ามใช้
- ภาพแชร์วาดในเบราว์เซอร์ ขนาด 1080×1920 PNG: ภาพรวม (หน้าปิดท้าย) ไพ่ 3 ใบ เรือน `focus` (ถ้าไม่มีใช้เรือน 1) อยู่กลาง
  กับสองใบถัดไปใน `order` ชื่อเรือนแสดงเมื่อผู้ใช้เลือก "บอกชื่อเรือน" เท่านั้น (ค่าเริ่มต้นไม่บอก ไม่เก็บค่านี้)
  และภาพไพ่ใบเดียว (หน้าคำทำนาย) ไม่แสดงชื่อเรือนเลย
- **ความเป็นส่วนตัวของภาพรวม**: ถ้าไม่เลือก "บอกชื่อเรือน" ข้อความในภาพเป็น "ไพ่บอกทางไว้ให้แล้ว" เสมอ ไม่มีป้าย "ไพ่บอกว่า"
  เพราะประโยคนำของเรือน `focus` เผยเรื่องที่ผู้ใช้ดู ภาพไพ่ใบเดียวใช้ประโยคนำของไพ่ใบนั้นเอง (ไม่บอกเรือน)
  ตัวอย่างบนหน้า (`ShareCard`) กับภาพจริงใช้ `ShareSpec` ตัวเดียวกัน จึงตรงกัน
- ไฟล์ที่บันทึกจากหน้าคำทำนายชื่อ `vynthra-card.png` (ไม่ใส่เลขเรือนในชื่อ) จากหน้าปิดท้ายชื่อ `vynthra-12-houses.png`
- ข้อความในภาพตัดบรรทัดและตัด "…" ตามกลุ่มอักขระ (grapheme) ไม่แยกพยัญชนะจากสระหรือวรรณยุกต์
- `useShareImage` เคลียร์ `busy` กับ error และทิ้งการแตะที่ค้างรอภาพเมื่อหน้าถูกซ่อนด้วย `<Activity>`
  (cleanup ของ `useLayoutEffect`) กลับมาแล้วปุ่มใช้ได้ทันที
- รูปไพ่ที่โหลดไม่ได้หรือไม่มี `imageUrl` ต้องได้หน้าไพ่สำรอง ไม่ค้าง ถ้าสร้างภาพไม่สำเร็จแสดง "สร้างภาพไม่สำเร็จ ลองอีกครั้ง"

## ข้อความ

กฎ "คัดลอกจาก Flutter ห้ามแต่งใหม่" (`../flutter_vynthra/lib/`) ยังใช้กับข้อความเดิม
ข้อความใหม่ด้านล่างอยู่ใน spec รอบออกแบบใหม่ ถือเป็นข้อยกเว้นที่อนุมัติแล้ว นอกเหนือจากนี้ห้ามแต่งเพิ่ม
(ข้อความเดิมที่ไม่ได้ระบุไว้ที่นี่ให้คงของเดิม)

- **หน้าแรก**: "ไพ่ 12 เรือน", "ดูภาพรวมชีวิตครบ 12 ด้าน", "เริ่มเปิดไพ่", "แต่ละเรือน\nเล่าชีวิตหนึ่งด้าน"
  (ส่วน "เร็ว ๆ นี้" ถูกเอาออกแล้ว)
- **ตั้งจิต**: "ตั้งจิตให้สงบ", "ตั้งนะโม 3 จบ แล้วอธิษฐานในใจ", บทนะโม "นะโม ตัสสะ ภะคะวะโต / อะระหะโต สัมมาสัมพุทธัสสะ"
  (สองบรรทัด), "ไม่ต้องรีบ พร้อมแล้วค่อยเลื่อนลง", "ตอนนี้ใจคุณอยู่กับเรื่องไหนที่สุด",
  "ไพ่จะเปิดเรือน{ชื่อสั้น}ให้คุณก่อน", "เอานิ้วแตะวงกลมค้างไว้ อย่ายกออก", "ไพ่กำลังรับคำอธิษฐาน",
  "นิ่งไว้ อย่าเพิ่งยกนิ้ว"
  (หน้านี้ยังมีบรรทัด "ค้างไว้จนวงทองเต็ม ราว 3 วินาที แล้วไพ่จะเริ่มวางเอง" และ "นิ้วหลุดก็ไม่เป็นไร แตะต่อได้จากเดิม"
  ซึ่งอยู่ในโค้ดแต่ไม่อยู่ใน spec)
- **ไพ่ 12 ใบ**: "ไพ่ 12 เรือน\nของคุณ", "กำลังเปิดเรือนที่ N {ชื่อสั้น}", "เปิดแล้ว K จาก 12 ใบ เหลืออีก M ใบ",
  "กำลังอ่านไพ่ของคุณ", "พร้อมอ่านแล้ว R จาก 12 เรือน", "ไพ่ของคุณพร้อมครบ 12 เรือนแล้ว",
  "เชื่อมต่อไม่สำเร็จ", "ปิดหน้านี้แล้วกลับมาได้ ไพ่ของคุณยังอยู่ครบ", "ระหว่างรอ รู้จักไพ่ที่เพิ่งเปิด",
  "เรื่องในใจคุณ", "เรือนที่ N", "เปิดให้ก่อนเพราะคุณอธิษฐานถึงเรื่องนี้ จากนั้นไพ่เปิดเรียงจากเรือนที่ 1",
  "อ่านเลย", "ทั้ง 12 เรือน" และป้ายช่อง "ในใจคุณ", "กำลังเปิด", "กำลังอ่าน", "แตะอ่าน", "อ่านแล้ว", "ลองอีกครั้ง"
- **คำทำนาย**: "เรือนที่ N จาก 12", "ไพ่{ชื่อไพ่}", "ไพ่บอกว่า", "ความหมายของไพ่", "การเชื่อมต่อขาดหายไป",
  "ลองอีกครั้ง", "บันทึกภาพไพ่ใบนี้", "เรือนถัดไป", "ไพ่ใบถัดไปกำลังเปิด", "เรือนสุดท้าย",
  "อ่านแล้ว K จาก 12 เรือน", "ไพ่ทั้ง 12 ใบ"
- **ปิดท้าย**: "ไพ่บอกทางไว้ให้แล้ว", "ที่เหลือคือก้าวเดินของคุณเอง\nขอให้พบแต่สิ่งดี ๆ ในทุกเรือนของชีวิต",
  "ภาพรวมจากไพ่สรุปคำทำนาย", "เก็บไพ่ของคุณไว้", "ไม่บอกเรื่องที่ดู", "บอกชื่อเรือน", "บันทึกภาพ", "แชร์ให้เพื่อน",
  "ไพ่ 12 เรือน ของคุณ", "ขอบคุณไพ่และองค์เทพที่ชี้ทางให้ในวันนี้"
- **ภาพแชร์**: "ไพ่ 12 เรือน ของฉัน", "ไพ่บอกว่า", "ไพ่บอกทางไว้ให้แล้ว", "สร้างภาพไม่สำเร็จ ลองอีกครั้ง"
- **ชื่อเรือนสั้น** (`HOUSE_SHORT`) ใช้ตรงกันทุกหน้า: วาสนา, การเงิน, บ้านเรือน, ญาติมิตร, บุตรบริวาร, อุปสรรค,
  ความรัก, สุขภาพ, ความสุข, การงาน, ชื่อเสียง, ภาพรวม ส่วนชื่อเต็มจาก API (`positions[i].name.th`)
  ใช้เป็นบรรทัดรองในหน้าคำทำนายเท่านั้น

## ข้อควรระวัง

- **ห้ามใส่ credential ในโค้ด** secret ทั้งหมดอยู่ที่ backend ตัวแปรที่ขึ้นต้น
  `NEXT_PUBLIC_` ถูกฝังในไฟล์ที่ส่งให้ผู้ใช้ จึงใส่ได้แค่ค่าสาธารณะ
- **ห้ามมีคำว่า "AI", "Gemini", "ประมวลผล" ใน UI** ห้ามมีปุ่มสับ เลือกไพ่ใหม่ หรือข้ามพิธี และห้ามมี "เร็ว ๆ นี้"
  ตรวจด้วย `grep -rniE "\bAI\b|gemini|ประมวลผล|สับใหม่|เร็ว ๆ นี้" app components lib` ต้องไม่มีผล
- **กฎของจอ iOS 26 (Safari)**: viewport ต้องเป็น `width=device-width, initial-scale=1,
  viewport-fit=cover` และ `themeColor: '#05060A'` `html` กับ `body` มีพื้นหลัง `#05060A` ทึบ
  ห้าม `body { overflow: hidden }` (ให้เลื่อนด้วย scroll ปกติของเอกสาร ทุกหน้าเป็นเอกสารที่เลื่อนลงได้)
  **ห้ามมี `position: fixed` เลย** ไม่มีหัวหรือท้ายจอที่ตรึงไว้ ตรวจด้วย
  `grep -rn "position: fixed" app components` ต้องไม่มีผล และเว้นระยะด้วย `env(safe-area-inset-*)`
  ไม่งั้น Safari ย้อมแถบเป็นสีขาว
  `body` สูงอย่างน้อย `calc(100lvh + 24px)` ทุกหน้า รวมหน้าที่เนื้อหาสั้น เพื่อให้ปัดหน้าได้ แถบล่างของ Safari
  (แบบ Bottom) จะย่อเหลือชื่อเว็บก็ต่อเมื่อผู้ใช้เลื่อนหน้าเท่านั้น สั่งด้วย `scrollTo` ไม่ได้
  และหน้าที่สูงแค่ `100dvh` เลื่อนไม่ได้ แถบจึงค้างเป็นสีเทาตามโหมดสว่างของเครื่อง
- **ตัวอักษร** เนื้อหาไม่เล็กกว่า 15px และสีข้อความจางสุดคือ `#CFC8BB` ทุกหน้ากว้างไม่เกิน 560px อยู่กลางจอ
- **การทำนายใช้เวลาราว 35 วินาทีต่อใบ** timeout ฝั่งเว็บตั้งไว้ 150000 ms ใน `lib/api.ts`
  พิธีขอคำทำนาย 12 ครั้งพร้อมกันจาก IP เดียว (backend จำกัด `PREDICTION_RATE_LIMIT`
  ซึ่ง spec ให้ขอเพิ่มจาก 10 เป็น 30 ต่อนาที) ทดสอบซ้ำหลายรอบอาจเจอ 429
  และ 502 (`ai_unavailable`) จาก backend ให้รอสักครู่ก่อนลองใหม่
- **การเก็บข้อมูลในเบราว์เซอร์**: คำทำนาย `localStorage` key `${cardId}_${positionId}`
  (คำทำนายตัวอย่างจากโหมด mock ไม่ถูกแคช), สถานะพิธี `sessionStorage` key `vynthra.houses`
  เคารพ `prefers-reduced-motion` ทุกแอนิเมชัน
- `next dev` เขียน `AGENTS.md` และ `next-env.d.ts` เองบางครั้ง อย่ารวมเข้า commit โดยไม่ได้ตั้งใจ
- ห้ามแก้ไฟล์ใน repo `flutter_vynthra` และ `vynthra_service` จาก repo นี้
- ห้ามเขียน comment ในโค้ด ยกเว้น directive ที่เครื่องมือต้องใช้ เช่น `eslint-disable` และ `@vitest-environment`
