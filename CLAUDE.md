# Vynthra Web (Next.js)

เว็บดูไพ่ 12 เรือน ข้อมูลไพ่และคำทำนายมาจาก backend `vynthra_service`
(repo แยก อยู่ที่ `../vynthra_service` มี CLAUDE.md ของตัวเอง)
เว็บไม่ต่อ MongoDB หรือ Gemini ตรง ไม่มี Route Handler หรือ server action
และต้องไม่มี credential ใด ๆ ในโค้ด

เว็บนี้มาแทนแอป Flutter (`../flutter_vynthra`) ที่เลิกทำแล้ว ดีไซน์ ข้อความ และจังหวะเวลา
ยึดตามโค้ด Flutter commit `e8edc0f` ถ้า spec กับ canvas ขัดกัน ยึดโค้ด Flutter

Spec: `docs/superpowers/specs/2026-11-15-vynthra-web-design.md`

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

- `app/`: หน้าและเส้นทาง (`/`, `/houses`, `/houses/spread`, `/houses/reading`, `/houses/end`)
- `components/`: `ui/` (กระจก ปุ่ม พื้นหลัง), `cards/` (ไพ่ ฮาโล แผ่นวางนิ้ว),
  `houses/` (พิธีและหน้าต่าง ๆ), `data/` (โหลดข้อมูลและ Splash)
- `lib/ritual/`: ตรรกะพิธีที่ไม่ผูกกับ UI (สุ่มไพ่ ลำดับเปิด ลองใหม่ หยุดชั่วคราว)
  ทดสอบด้วยนาฬิกาปลอมใน `test/`
- `lib/api.ts`: เรียก backend, `lib/sanitize.ts`: กรอง HTML ของคำทำนาย (DOMPurify)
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

เลขเวอร์ชันแสดงที่ Splash และหน้าแรกเป็น `Version 1.2.3 (dev)` prod ไม่แสดง `(prod)`

## เวอร์ชัน

รูปแบบ `major.minor.patch` เช่น `1.2.3` เลข patch มาจาก CI ไม่ต้องแก้มือ
`package.json` เก็บแค่ฐาน `major.minor.0` (ตอนนี้ `1.2.0`)

> Task deploy เป็นขั้นถัดไป ตอนนี้ยังไม่มี workflow และไฟล์ resolver ใน repo
> ส่วนนี้และส่วน CI จึงเป็นแผนตาม spec จะมีจริงเมื่อเพิ่ม CI ในขั้น deploy

แผน (เหมือน `../flutter_vynthra`):

- **push เข้า `rc/**`**: patch +1 จาก tag ล่าสุดของสายนั้น (`v1.2.2` -> `1.2.3`)
  เมื่อ deploy ผ่านติด tag `v1.2.3`
- **push เข้า `main`**: ไม่บวกเลข CI อ่าน tag ของ commit ที่ merge เข้ามาแล้วใช้เลขนั้น
  prod จึงได้เลขเดียวกับตัวที่ tester ทดสอบ ถ้า commit ไม่มี tag CI ต้อง fail
- ขึ้น minor/major ใหม่: แก้ฐานใน `package.json` แล้ว patch เริ่มที่ 0 ใหม่
- อย่าติด tag `v*` ด้วยมือ และอย่าลบ tag
- เลข patch ของเว็บกับ backend นับแยกกัน ตรงกันแค่ `major.minor`

## ขั้นตอน release (แผน)

1. ทำงานบน `rc/x.y.0` (รอบแรกคือ `rc/1.2.0`)
2. push เข้า `rc/**` -> deploy ขึ้น `vynthra-web-dev` ทันที
3. แก้ bug บน branch เดิมจนผ่าน ทุก push ได้เลขใหม่
4. รอให้ CI ของ commit ล่าสุดบน rc ผ่านและติด tag แล้ว merge เข้า `main`
   -> deploy ขึ้น `vynthra-web`
5. ถ้า release รอบนั้นแก้ backend ด้วย ใช้ชื่อ branch `rc/x.y.0` เดียวกันใน `vynthra_service`
   และ merge backend เข้า `main` ก่อนหรือพร้อมกับเว็บ

## CI (แผน ยังไม่มีใน repo)

- workflow จะทำงานเมื่อ push เข้า `main` หรือ `rc/**` เท่านั้น
- ขั้นตอน: typecheck, lint, test, `vercel pull`, `vercel build --prod`,
  `vercel deploy --prebuilt --prod` (เหมือน `../vynthra_service/.github/workflows/deploy.yml`)
- project Vercel `vynthra-web-dev` และ `vynthra-web` ไม่ผูก Git
  (`vercel.json` ตั้ง `git.deploymentEnabled: false`) จึง deploy ได้ทาง workflow เท่านั้น
- ใช้ secret `VERCEL_TOKEN` และ variables `VERCEL_ORG_ID`, `VERCEL_PROJECT_ID_DEV`,
  `VERCEL_PROJECT_ID_PROD` ต้องตั้งใน repo นี้เอง
- ทุก push เข้า `rc/**` อัปเดต web dev ทันที อย่า push งานที่ยังไม่พร้อมทดสอบ
- ห้าม push จนกว่าจะถึงขั้น deploy และเจ้าของอนุมัติ

## ข้อควรระวัง

- **ห้ามใส่ credential ในโค้ด** secret ทั้งหมดอยู่ที่ backend ตัวแปรที่ขึ้นต้น
  `NEXT_PUBLIC_` ถูกฝังในไฟล์ที่ส่งให้ผู้ใช้ จึงใส่ได้แค่ค่าสาธารณะ
- **ห้ามมีคำว่า "AI", "Gemini", "ประมวลผล" ใน UI** และห้ามมีปุ่มสับหรือเลือกไพ่ใหม่
  ตรวจด้วย `grep -rniE "\bAI\b|gemini|ประมวลผล|สับใหม่" app components` ต้องไม่มีผล
- **ข้อความภาษาไทย** คัดลอกจากโค้ด Flutter ใน `../flutter_vynthra/lib/` ห้ามแต่งใหม่
  (ยกเว้น "เร็ว ๆ นี้")
- **กฎของจอ iOS 26 (Safari)**: viewport ต้องเป็น `width=device-width, initial-scale=1,
  viewport-fit=cover` และ `themeColor: '#05060A'` `html` กับ `body` มีพื้นหลัง `#05060A` ทึบ
  ห้าม `body { overflow: hidden }` (ให้เลื่อนด้วย scroll ปกติของเอกสาร หน้าวงไพ่จัดสูง `100dvh`)
  element ที่ `position: fixed` ต้องโปร่งใส ชั้นกระจกเป็นลูก `absolute` และเว้นระยะด้วย
  `env(safe-area-inset-*)` ไม่งั้น Safari ย้อมแถบเป็นสีขาว
  `body` สูงอย่างน้อย `calc(100lvh + 24px)` เพื่อให้ปัดหน้าได้ แถบล่างของ Safari
  (แบบ Bottom) จะย่อเหลือชื่อเว็บก็ต่อเมื่อผู้ใช้เลื่อนหน้าเท่านั้น สั่งด้วย `scrollTo` ไม่ได้
  และหน้าที่สูงแค่ `100dvh` เลื่อนไม่ได้ แถบจึงค้างเป็นสีเทาตามโหมดสว่างของเครื่อง
- **รูปไพ่ใช้ `<img>` ธรรมดาเท่านั้น** ห้าม `next/image` ห้าม fetch ห้าม canvas
  เพราะรูปมาจาก S3 bucket `vynthra` ซึ่งไม่ได้เปิด CORS
- **การทำนายใช้เวลาราว 35 วินาทีต่อใบ** timeout ฝั่งเว็บตั้งไว้ 150000 ms ใน `lib/api.ts`
  พิธีขอคำทำนาย 12 ครั้งพร้อมกันจาก IP เดียว (backend จำกัด `PREDICTION_RATE_LIMIT`
  ซึ่ง spec ให้ขอเพิ่มจาก 10 เป็น 30 ต่อนาที) ทดสอบซ้ำหลายรอบอาจเจอ 429
  และ 502 (`ai_unavailable`) จาก backend ให้รอสักครู่ก่อนลองใหม่
- **ค่าเวลาพิธี** (`READ_SECONDS = 10`, `HOLD_MS = 3000`, `DEAL_STEP_MS = 2500`,
  `MIN_REVEAL_STEP_MS = 1800`, `RETRY_DELAYS_MS = [4000, 8000]`, `BUSY_DELAY_MS = 15000`,
  `BUSY_RETRIES = 5`, `SPLASH_MIN_MS = 1500`) มาจาก Flutter อย่าปรับโดยไม่ตกลงกัน
- **การเก็บข้อมูลในเบราว์เซอร์**: คำทำนาย `localStorage` key `${cardId}_${positionId}`,
  สถานะพิธี `sessionStorage` key `vynthra.houses`, Splash ที่เล่นแล้ว
  `sessionStorage` key `vynthra.splashSeen` เคารพ `prefers-reduced-motion` ทุกแอนิเมชัน
- `next dev` เขียน `AGENTS.md` และ `next-env.d.ts` เองบางครั้ง อย่ารวมเข้า commit โดยไม่ได้ตั้งใจ
- ห้ามแก้ไฟล์ใน repo `flutter_vynthra` และ `vynthra_service` จาก repo นี้
