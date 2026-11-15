# Vynthra Web: หน้าเว็บ Next.js ที่เรียก backend เดิม

วันที่: 2026-11-15
สถานะ: รออนุมัติ

## เจตนาและเหตุผล

Vynthra เป็นบริการดูไพ่ ตอนนี้ประกอบด้วยแอป Flutter (`../flutter_vynthra`)
และ API แยกอีก repo (`../vynthra_service` เขียนด้วย Hono บน Vercel)
ปัญหาคือ Flutter web เปิดบน iPhone (Safari 26) แล้วไม่เต็มจอ แถบสถานะและแถบเครื่องมือเป็นสีขาว
ลองแก้หลายรอบแล้วไม่หาย เพราะ Flutter วาดทั้งแอปลงผืนเดียวที่ตรึงตำแหน่งไว้ ไม่ใช่เอกสาร HTML ปกติ

เจ้าของตัดสินใจดังนี้
- **เลิกทำแอป เหลือเว็บอย่างเดียว:** ไม่มีแผนเก็บเงินผ่าน store และไม่มีแผนแจ้งเตือนรายวัน
- **ทำหน้าเว็บใหม่ด้วย Next.js:** เรียก backend `vynthra_service` ตัวเดิมตามที่เป็นอยู่
  การรวม backend เข้า Next.js เลื่อนไปทำทีหลัง
- **รุ่นแรกมีแค่ flow ไพ่ 12 เรือน:** พร้อม Splash และหน้าแรก อีกสามเมนูขึ้นว่า "เร็ว ๆ นี้"

ประสบการณ์ต้องรู้สึกเหมือนนั่งดูไพ่กับหมอดูจริง
เจ้าของให้น้ำหนักความรู้สึกของผู้ใช้มากกว่าความสะดวกในการจัดวาง

## เป้าหมาย

1. **เต็มจอบน iPhone:** เปิดบน Safari 26 แล้วไม่มีแถบขาวด้านบนหรือด้านล่าง
   เนื้อหาไหลลอดใต้แถบลอยของ Safari แบบเว็บ HTML ปกติ
2. **flow ไพ่ 12 เรือนเหมือนเวอร์ชัน Flutter:** ยึดเวอร์ชันที่ทดสอบกับ API จริงแล้ว
   (`flutter_vynthra` commit `e8edc0f`) ทั้งจังหวะเวลา ลำดับขั้น การลองใหม่ และข้อความ
3. **deploy ด้วย CI:** ผ่าน GitHub Actions ขึ้น dev และ prod ด้วยระบบเลขเวอร์ชันจาก tag แบบเดียวกับ repo อื่นของ Vynthra

## สิ่งที่ไม่อยู่ในขอบเขต

- **flow อื่น:** ไพ่ตอบคำถาม ไพ่เสี่ยงทาย และหน้าไพ่ทั้งหมด
- **backend:** ไม่แก้ `vynthra_service` ในงานนี้
  ยกเว้นค่า env ที่ระบุในหัวข้อ "ค่าที่ต้องตั้งบน backend" ซึ่งต้องให้เจ้าของอนุมัติก่อน
- **Route Handler หรือ server action ที่ต่อ database หรือ Gemini:** หน้าเว็บนี้ไม่มี credential ใด ๆ
- **PWA เต็มรูปแบบ:** การแจ้งเตือน, service worker และการใช้งานออฟไลน์
  ใส่แค่ manifest ให้เพิ่มไว้หน้าจอโฮมได้
- **ระบบผู้ใช้ ล็อกอิน และการเก็บเงิน**

## สิ่งที่ถ้าเกิดขึ้น ถือว่างานล้มเหลว แม้โค้ดจะทำงาน

- **บอกว่าอะไรเป็นตัวทำนาย:** มีคำว่า AI, Gemini หรือ "ประมวลผล" โผล่ให้ผู้ใช้เห็น
- **สับไพ่ใหม่ได้:** มีปุ่มสับไพ่ใหม่หรือเลือกไพ่ใหม่ การสับเกิดครั้งเดียวและบังคับ
- **ผู้ใช้งง:** เห็นข้อความ error ทางเทคนิค หรือหน้าค้างโดยไม่รู้ว่ากำลังรออะไร
- **credential หลุด:** มี secret หรือ credential อยู่ในโค้ดหรือใน bundle
  repo ของ Vynthra เป็น public และเคยมี credential หลุดมาแล้ว

## ข้อจำกัด

- **backend ที่ใช้:** `vynthra_service` ตามที่ deploy อยู่
  - dev: https://vynthra-service-dev.vercel.app
  - prod: https://vynthra-service.vercel.app
  - endpoint:
    - `GET /v1/cards`: ไพ่ทั้งหมด
    - `GET /v1/positions`: ตำแหน่ง เรียงตาม `seq` แล้ว
    - `POST /v1/predictions`: body `{ type: "standard", cardId, positionId }` คืน `{ html }`
    - `GET /health`
  - error มีรูปแบบ `{ error: { code, message } }`
    code ที่มีคือ `bad_request`, `not_found`, `rate_limited` (429), `ai_unavailable` (502) และ `internal_error`
  - ชนิดข้อมูลดูที่ `../vynthra_service/src/types.ts`
    ชื่อเป็น `{ th, en }` ข้อมูลเกือบทุก field เป็น optional
- **browser เรียก backend ตรงข้าม origin:** ต้องพึ่ง CORS ของ backend (`ALLOWED_ORIGINS`)
  - backend จำกัดการทำนายต่อ IP ของผู้ใช้ ตอนนี้ 10 ครั้งต่อนาที เก็บในหน่วยความจำ
    ถือเป็นเพดานแบบหลวม ๆ
  - ห้ามส่ง request ผ่าน proxy ของ Next.js เพราะ backend จะเห็นทุกคนเป็น IP เดียวกัน
- **เวลาทำนาย:** ราว 35 วินาทีต่อครั้ง client ต้องให้ timeout ไม่ต่ำกว่า 150 วินาทีเหมือนแอปเดิม
- **รูปไพ่:** มาจาก S3 bucket `vynthra` ซึ่งไม่ได้เปิด CORS ให้ใช้ `<img>` ธรรมดา
  ห้ามใช้ fetch หรือ canvas และห้ามใช้ `next/image` optimizer เพื่อไม่ต้องตั้ง remotePatterns และไม่เปลือง quota
  ไพ่ในฐานข้อมูลมีรูปแค่ 9 จาก 67 ใบ
- **การ push:** push เข้า `rc/**` จะ deploy ขึ้น dev ทันที ห้าม push งานที่ยังไม่พร้อมทดสอบ

## แนวทางที่พิจารณา

- **A. รวมหน้าเว็บกับ API ใน Next.js โปรเจกต์เดียว:**
  ทั้งแบบเสียบ Hono และแบบเขียน route ใหม่ เจ้าของเลื่อนไปทำทีหลัง
- **B. Next.js เป็น repo ใหม่ที่เรียก backend เดิม:** **เลือกทางนี้**
  ได้หน้าเว็บที่เต็มจอเร็วที่สุด และไม่เสี่ยงกับ backend ที่ใช้งานอยู่
- **C. แก้ Flutter web ต่อ:** ลองมาแล้วไม่สำเร็จ ข้อจำกัดอยู่ที่วิธีวาดของ Flutter **ตัดทิ้ง**

## สิ่งที่ตัดสินแล้ว

### ที่ตั้ง (การตัดสินใจของ Claude ให้เจ้าของตรวจ)

- **repo:** repo ใหม่ `vynthra_web` อยู่ข้าง repo อื่น (`../vynthra_web`)
  GitHub repo ปลายทางคือ `nopparatma/vynthra_web` เจ้าของต้องอนุมัติก่อนสร้าง
- **stack:** Next.js (App Router), React 19, TypeScript, CSS Modules (ไม่ใช้ Tailwind)
  ใช้ Next.js เวอร์ชัน stable ล่าสุด
- **branch และเวอร์ชัน:**
  - ใช้แบบเดียวกับ repo อื่น คือ `rc/x.y.0` และ `main`
  - รอบแรกคือ `rc/1.2.0` ฐานเวอร์ชันใน `package.json` เป็น `1.2.0`
    เพราะเป็นรุ่นถัดจากแอป `1.1.x` และเลข minor ตรงกับ backend รอบหน้า
  - ระหว่างพัฒนาทำงานบน `main` ในเครื่อง ยังไม่ต้อง push
- **ไฟล์ resolver:** ยืม `.github/scripts/resolve-version.mjs` จาก `../flutter_vynthra` มาใช้ (ไฟล์เดียวกับใน backend)

### ค่าตั้งต่อ environment

- **ค่าที่ต้องตั้ง:** `NEXT_PUBLIC_API_URL` และ `NEXT_PUBLIC_APP_ENV` (`local`, `dev`, `prod`)
  - เป็น URL สาธารณะ ไม่ใช่ความลับ
  - เก็บใน `.env.development` และ `.env.production` หรือตั้งจาก CI
  - ไม่ใส่ตัวแปรลับใด ๆ
- **ค่า local:** ถ้าไม่ได้ตั้ง ใช้ `http://localhost:8787`
  คือ backend ที่รันในเครื่องด้วย `npm run dev` ของ `vynthra_service`
- **เลขเวอร์ชันและ env:** แสดงที่หน้า Splash และหน้าแรก
  - ใช้รูปแบบ "Version 1.2.3 (dev)" เหมือนแอปเดิม
  - prod ไม่ต้องแสดง `(prod)`

### Deploy (การตัดสินใจของ Claude ให้เจ้าของตรวจ)

- **Vercel project:** ใช้ `vynthra-web-dev` และ `vynthra-web` ที่มีอยู่แล้ว
  - ตอนนี้ Flutter web deploy ขึ้น project เหล่านี้อยู่
  - URL และ origin เดิมที่ backend อนุญาต CORS อยู่แล้วจึงใช้ต่อได้ทันที ผู้ทดสอบใช้ลิงก์เดิม
  - ทั้งสอง project ไม่ได้ผูก Git ให้ deploy ผ่าน GitHub Actions เท่านั้น ใส่ `git.deploymentEnabled: false` ใน `vercel.json`
- **workflow:**
  - push เข้า `rc/**` deploy ขึ้น `vynthra-web-dev`
  - push เข้า `main` deploy ขึ้น `vynthra-web`
  - ขั้นตอนคือ typecheck, lint, test, `vercel pull`, `vercel build --prod` แล้ว `vercel deploy --prebuilt --prod`
    เหมือน `../vynthra_service/.github/workflows/deploy.yml`
  - ติด tag `v<version>` เมื่อ deploy rc ผ่าน
  - ใช้ secret `VERCEL_TOKEN` และ variables `VERCEL_ORG_ID`, `VERCEL_PROJECT_ID_DEV`, `VERCEL_PROJECT_ID_PROD`
    ค่าเดียวกับ repo Flutter แต่ต้องตั้งใหม่ใน repo นี้
- **framework preset:** project ทั้งสองเคยรับไฟล์ static จาก Flutter
  ใส่ `"framework": "nextjs"` ใน `vercel.json` และตรวจค่า Build/Output/Node ของ project ก่อน deploy ครั้งแรก
  ถ้าต้องแก้ค่าในหน้า Vercel ต้องให้เจ้าของอนุมัติก่อน
- **ถ้า deploy ครั้งแรกพัง:** ใช้ Instant Rollback ของ Vercel กลับไป deployment Flutter ล่าสุด
  (`vercel rollback` หรือในหน้า Deployments) ลิงก์ของ tester จึงกลับมาใช้ได้ทันที
  ลอง deploy ขึ้น dev ก่อนเสมอ prod ทำหลัง dev ผ่านแล้วเท่านั้น
- **หยุด CI ของ Flutter ทั้งหมด (เจ้าของตัดสินใจแล้ว):** แอปเลิกทำแล้ว
  - ก่อน deploy เว็บใหม่ครั้งแรก ให้ปิด workflow ของ repo Flutter ด้วย
    `gh workflow disable main.yml --repo nopparatma/flutter_vynthra`
  - วิธีนี้ไม่ต้อง push อะไรเข้า repo Flutter จึงไม่ปล่อย APK หรือ tag ใหม่ และเปิดกลับได้ด้วย `gh workflow enable`
  - ห้ามแก้ไฟล์ใน repo Flutter
  - tester ใช้ APK ตัวล่าสุดที่ติดตั้งไว้ต่อได้ ซึ่งชี้ไปที่ backend เดิม

### ค่าที่ต้องตั้งบน backend (ต้องให้เจ้าของอนุมัติก่อนทำ)

- **`PREDICTION_RATE_LIMIT`:** ทั้งสอง project ของ backend จาก 10 เป็น 30
  เพราะพิธีขอคำทำนาย 12 ครั้งพร้อมกันจาก IP เดียว
  แก้แล้วต้อง redeploy ตามขั้นใน `../vynthra_service/CLAUDE.md`
- **`ALLOWED_ORIGINS`:** ตรวจว่าครอบคลุม `http://localhost:3000` สำหรับพัฒนาในเครื่อง
  และโดเมนของ `vynthra-web-dev` / `vynthra-web`
  ถ้าเป็น `*` อยู่แล้วไม่ต้องแก้

### กฎของจอ

- **viewport:** `width=device-width, initial-scale=1, viewport-fit=cover` ตั้งผ่าน `export const viewport` ของ Next.js
  ใส่ `themeColor: '#05060A'` ด้วย แม้ Safari 26 จะไม่ใช้
- **พื้นหลัง:** `html` และ `body` มีสี `#05060A` ทึบ
- **การเลื่อนหน้า:**
  - ใช้ scroll ปกติของเอกสาร ห้ามล็อก `body { overflow: hidden }` ทั้งแอป
  - หน้าที่ไม่ควรเลื่อน เช่นหน้าวงไพ่ ให้จัดสูงพอดีจอด้วย `100dvh`
- **element ที่ตรึงตำแหน่ง:**
  - Safari 26 อ่านสีแถบจาก element `position: fixed` ที่แตะขอบจอ
    ตัว fixed จึงต้องโปร่งใส แล้ววางชั้นกระจกเป็นลูกแบบ `absolute`
  - ต้องเว้นระยะด้วย `env(safe-area-inset-*)`
- **ฟอนต์:** Cloud (Light 400, Bold 700) คัดลอกจาก `../flutter_vynthra/assets/fonts/cloud/`
  โหลดผ่าน `next/font/local`
- **รูปภาพ:** คัดลอกจาก `../flutter_vynthra/assets/images/cosmos/` (`nebula.jpg`, `eclipse.jpg`, `galaxy.jpg`, `card_back.png`)
  และ `../flutter_vynthra/assets/images/vynthra_logo.png` ไปไว้ใน `public/`
- **ไพ่ที่ไม่มี `imageUrl`:** ใช้หน้าไพ่สีครีมมีดาวทอง เหมือน `VyCardFace` ใน Flutter

### ภาพและข้อความ

ใช้สองแหล่งอ้างอิง
1. **ดีไซน์:** Claude Design canvas https://claude.ai/artifact/1G14W6AACZhXLjk1Gg1AxH เวอร์ชัน 80
   artboard `Set-Splash`, `Set-Home`, `Set-Standard-Start-Reading`, `Set-Standard-Start`,
   `Set-Standard-Start-Holding`, `Set-Standard-Dealing`, `Set-Standard-Revealing`,
   `Set-Standard-Paused`, `Set-Standard`, `Set-Standard-Selected`, `Set-Result-Position`,
   `Set-Result-Love`, `Set-Result-Summary`, `Set-Standard-End`
   อ่านด้วยเครื่องมือ Artifact action `read`
2. **พฤติกรรม ข้อความ สี และขนาด ที่ทดสอบแล้ว:**
   - โค้ด Flutter: `../flutter_vynthra/lib/ui/vy.dart`, `lib/ui/vy_cards.dart`,
     `lib/modules/landing/splash.dart`, `lib/modules/landing/home.dart`, `lib/modules/houses/*.dart`
   - ภาพจริงใน `../flutter_vynthra/design_screenshots/app-mvp/`

ถ้าสองแหล่งขัดกัน **ให้ยึดโค้ด Flutter** เพราะเป็นของที่ทดสอบกับ API จริงแล้ว
ข้อความภาษาไทยทุกจุดคัดลอกจากโค้ด Flutter ห้ามแต่งใหม่

### หน้าและเส้นทาง

| เส้นทาง | หน้า |
|---|---|
| `/` | หน้าแรก: โลโก้, "วันนี้อยากเปิดไพ่แบบไหน", เมนูกระจก 4 รายการ, เลขเวอร์ชัน |
| `/houses` | หน้าตั้งจิต: นับถอยหลัง 10 วินาที แล้ววางนิ้วโป้ง |
| `/houses/spread` | วางไพ่, เปิดไพ่, วงไพ่, เลือกไพ่ |
| `/houses/reading/[n]` | คำทำนายเรือนที่ n (1-12) |
| `/houses/end` | หน้าปิดท้าย |

**หน้าแรก**
- "ไพ่ 12 เรือน" พาไป `/houses`
- อีกสามรายการแสดงตามเดิม แต่จางลง มีป้าย "เร็ว ๆ นี้" และกดไม่ได้

**Splash (การตัดสินใจของ Claude)**
- แสดงทับหน้าแรกครั้งแรกของ session (`sessionStorage`) อย่างน้อย 1.5 วินาที
  หรือนานกว่านั้นถ้ายังโหลด `cards` และ `positions` ไม่เสร็จ แล้วจางหายไป
- ถ้าโหลดไม่สำเร็จ แสดง "เชื่อมต่อไม่สำเร็จ" พร้อมปุ่ม "ลองอีกครั้ง" เหมือน Flutter
- ข้อมูลไพ่และตำแหน่งที่โหลดแล้ว เก็บไว้ใช้ทั้ง session

### พิธีเปิดไพ่ (port จาก `houses_controller.dart` และหน้าใน `lib/modules/houses/`)

**สถานะของพิธี**
- อยู่ใน client provider ของ `app/houses/layout.tsx` จึงคงอยู่ระหว่างหน้าย่อย
- **รีโหลดแล้วไพ่ชุดเดิมต้องอยู่ (การตัดสินใจของ Claude):** การรีโหลดต้องไม่กลายเป็นการสับไพ่ใหม่
  - เก็บสถานะใน `sessionStorage` ทุกครั้งที่เปลี่ยน ได้แก่ ไพ่ 12 ใบ, ตำแหน่ง, จำนวนที่วางแล้ว,
    จำนวนที่เปิดแล้ว, เรือนที่อ่านแล้ว และขั้นของพิธี
  - คำทำนายอยู่ในแคช `localStorage` อยู่แล้ว
  - **รีโหลดระหว่างวางหรือเปิดไพ่:** กลับมาต่อจากจุดเดิม
    ไพ่ที่วางแล้วแสดงทันทีโดยไม่เล่นแอนิเมชันซ้ำ แล้วขอเฉพาะคำทำนายที่ยังไม่มี
  - **รีโหลดที่วงไพ่ หน้าคำทำนาย หรือหน้าปิดท้าย:** อยู่หน้าเดิม
  - **เปิด `/houses/spread`, `/houses/reading/[n]` หรือ `/houses/end` โดยไม่มีพิธีใน `sessionStorage`:**
    ให้ redirect ไปหน้าแรก `/` เหมือน `housesReadingMissing()` ใน Flutter
  - ล้างสถานะเมื่อกด "กลับหน้าแรก" ที่หน้าปิดท้าย หรือออกจากพิธีด้วยปุ่มย้อนกลับที่วงไพ่
  - เข้า `/houses` ใหม่เริ่มพิธีใหม่เสมอ และล้างพิธีเก่าเมื่อนิ้วโป้งครบเวลาเท่านั้น
- **ข้อมูลไพ่และตำแหน่ง:** ทุกหน้าที่ต้องใช้แต่ยังไม่มีในหน่วยความจำ (เช่นหลังรีโหลด)
  ให้แสดง Splash ทับเพื่อโหลดและแสดง error แบบเดียวกัน
  Splash จึงเป็นด่านโหลดข้อมูลกลางของทั้งแอป ไม่ได้ผูกกับหน้าแรกอย่างเดียว

**หน้าตั้งจิต**
- นับถอยหลังอ่านข้อความ 10 วินาที ทุกครั้งที่เข้าหน้านี้
- จากนั้นแสดงแผ่นรองนิ้วโป้งซ้ายและขวา ต้องกดค้างพร้อมกัน 3 วินาที ยกนิ้วข้างใดข้างหนึ่งแล้วเริ่มนับใหม่
- **อุปกรณ์ที่ไม่มีจอสัมผัส** (ตรวจด้วย `matchMedia('(any-pointer: coarse)')`): กดค้างแผ่นเดียวก็พอ
- **การรับนิ้ว:**
  - ใช้ Pointer Events ใส่ `touch-action: none` บนแผ่น
  - กันเมนูกดค้างและการเลือกข้อความของ iOS (`-webkit-touch-callout: none`, `user-select: none`)
- **เมื่อครบเวลา:**
  - สั่น `navigator.vibrate` ถ้ามี (iOS ไม่มี ไม่ต้องทำอะไรแทน)
  - เริ่มพิธีแล้วไปหน้าวงไพ่ ใช้ `router.replace` เพื่อให้ปุ่มย้อนกลับไม่พากลับหน้าตั้งจิต

**เริ่มพิธี**
- สุ่มไพ่ 12 ใบไม่ซ้ำกันจาก `cards` และเรียง `positions` ตาม `seq` แล้วใช้ 12 ตำแหน่งแรก
- ขอคำทำนายทั้ง 12 เรือนพร้อมกันทันที
- **กันจอดับ:** ใช้ `navigator.wakeLock`
  - ใส่ try/catch และขอใหม่ตอน `visibilitychange`
  - ปล่อยเมื่อพิธีจบหรือผู้ใช้ออก

**การขอคำทำนายแต่ละเรือน**
- ส่งทั้ง 12 ครั้งพร้อมกันเหมือน Flutter ถ้า backend ยังจำกัด 10 ครั้งต่อนาที
  2 ใบสุดท้ายจะรอเพิ่มราว 15 วินาที ซึ่งรับได้ ไม่ต้องทยอยส่ง
- ดูแคชก่อน (`localStorage` key `${cardId}_${positionId}`)
- error ทั่วไปลองใหม่ 2 ครั้ง ห่าง 4 วินาที แล้ว 8 วินาที
- `rate_limited` ลองใหม่ได้สูงสุด 5 ครั้ง ห่างครั้งละ 15 วินาที
- ได้แล้วเก็บลงแคช

**วางไพ่**
- วางใบละ 2.5 วินาทีตามลำดับเรือน บนผังดวงที่มีลำแสงทองชี้เรือนปัจจุบัน
- ผังวงรีอ้างอิงกล่อง 440×676: จุดกลาง (220, 348), รัศมีแนวนอน 162, แนวตั้ง 236
  ย่อขยายทั้งกล่องให้พอดีจอ
- ขนาดและตำแหน่งดูจาก `houses_spread_page.dart`

**เปิดไพ่**
- เปิดตามลำดับ แต่ละใบรอจนคำทำนายของเรือนนั้นมาถึง และห่างกันอย่างน้อย 1.8 วินาที
- ใบที่กำลังเปิดยกขึ้นกลางจอในรัศมีสุริยะ
- ระหว่างนี้แสดงแถบความคืบหน้าพร้อมข้อความ "กำลังอ่านไพ่ของคุณ"

**ถ้าเรือนไหนล้มเหลวหลังลองครบ**
- หยุดชั่วคราว ใบนั้นเรืองแสงบอกว่าค้าง
- แสดงปุ่ม "เปิดไพ่ต่อ" ซึ่งขอใหม่เฉพาะเรือนที่ล้มเหลว แล้วเปิดต่อจากจุดเดิม

**เปิดครบแล้ว**
- แตะไพ่เพื่อเลือก ใบที่เลือกยกขึ้นในรัศมี ใบอื่นจางลง
- ปุ่ม "อ่านคำทำนายเรื่องนี้" พาไปหน้าคำทำนายของเรือนนั้น
- ก่อนเลือก ปุ่มหลักคือ "เริ่มอ่านจากเรือนวาสนา" พร้อมคำแนะนำ
- เรือนที่อ่านแล้วมีเครื่องหมายถูก

**หน้าคำทำนาย**
- หัวการ์ดแสดงรูปไพ่, "เรือนที่ n จาก 12", ชื่อเรือน, คำอธิบายเรือน (`houseAbout` ใน Flutter) และชื่อไพ่
- ใต้เส้นคั่นเป็น HTML จาก API
- **กรอง HTML ก่อนแสดง (การตัดสินใจของ Claude):** ใช้ DOMPurify ฝั่ง client
  เพราะ HTML มาจากโมเดลภาษาผ่าน backend
  - allowlist: `h1`–`h4`, `p`, `ul`, `ol`, `li`, `strong`, `em`, `b`, `i`, `br`, `div`, `span` และ attribute `class`
  - ซ่อน `.header` ที่ backend ส่งมา
  - จัดสไตล์ตาม tag เหมือน `customStylesBuilder` ใน Flutter
- **แถบเลื่อนเรือนด้านล่าง:** ปุ่มย้อนกลับ, จุด 12 จุด, "ถัดไป: <ชื่อเรือน>" และปุ่มถัดไป
  เรือนสุดท้ายเปลี่ยนเป็นปุ่ม "จบการอ่านไพ่" ซึ่งพาไปหน้าปิดท้าย
  เลื่อนระหว่างเรือนด้วย `router.replace`

**หน้าปิดท้าย**
- "ไพ่บอกทางไว้ให้แล้ว" พร้อมคำอวยพร
- "ดูวงไพ่อีกครั้ง" กลับวงไพ่
- "กลับหน้าแรก" ล้างพิธีแล้วไปหน้าแรก

**ปุ่มย้อนกลับ** (ของเบราว์เซอร์และของหน้า)
- จากวงไพ่: ออกจากพิธี กลับหน้าแรก
- จากหน้าคำทำนาย: กลับวงไพ่

## เกณฑ์ว่าเสร็จ

1. **ตรวจผ่าน:** `npm run typecheck`, `npm run lint`, `npm test` และ `next build` ผ่าน
   - มีเทสต์ของตรรกะพิธีที่ไม่ผูกกับ UI: การสุ่มไม่ซ้ำ, ลำดับการเปิด, การลองใหม่และการหยุดชั่วคราว
     (ใช้นาฬิกาปลอม), และการกรอง HTML
2. **เดินครบ flow:** บน browser ขนาดมือถือ กับ backend dev จริง ตั้งแต่หน้าแรกถึงหน้าปิดท้าย ได้คำทำนายครบ 12 เรือน
   ทดสอบกรณีรีโหลดกลางพิธี และกรณี backend ตอบ error ด้วย (จำลองได้)
3. **ข้อความ:** ไม่มีข้อความต้องห้ามตามหัวข้อ "สิ่งที่ถ้าเกิดขึ้น ถือว่างานล้มเหลว" ใน UI
4. **บน iPhone จริง:** หลัง deploy ขึ้น dev เจ้าของเปิดบน iPhone (Safari 26) แล้วไม่มีแถบขาว
   ข้อนี้ต้องให้เจ้าของยืนยัน

## สิ่งที่ให้ผู้สร้างตัดสินใจ

- โครงสร้าง component และ CSS ภายในขอบเขตด้านบน
- วิธีวาดผังดวง รัศมี และขอบแผ่นนิ้ว: SVG หรือ canvas ก็ได้ ขอให้ภาพตรงกับดีไซน์
- library ทดสอบ (Vitest หรือ `node:test`)
- รายละเอียดแอนิเมชันที่ดีไซน์ไม่ได้ระบุ แต่ต้องเคารพ `prefers-reduced-motion`
- `README.md` และ `CLAUDE.md` ของ repo ใหม่ เขียนตามแบบของ repo อื่นใน Vynthra
