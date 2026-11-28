# Vynthra Web

เว็บดูไพ่ 12 เรือน สร้างด้วย Next.js (App Router), React 19 และ TypeScript
เรียก backend `vynthra_service` ตามที่เป็นอยู่ ไม่มี credential ในโค้ด

รายละเอียดการพัฒนา environment เวอร์ชัน และข้อควรระวังอยู่ใน [CLAUDE.md](CLAUDE.md)
ส่วน spec ของ flow ปัจจุบันอยู่ที่ `docs/superpowers/specs/2026-11-29-vynthra-web-redesign-design.md`
(ส่วนที่ไม่ได้พูดถึงดู `docs/superpowers/specs/2026-11-15-vynthra-web-design.md`)

## เริ่มใช้งาน

```bash
npm install
npm run dev          # http://localhost:3000 ยิง backend ที่ http://localhost:8787
```

รันกับ API dev:

```bash
NEXT_PUBLIC_API_URL=https://vynthra-service-dev.vercel.app NEXT_PUBLIC_APP_ENV=dev npm run dev
```

## ตรวจโค้ด

```bash
npm run typecheck
npm run lint
npm test
npm run build
```

## Flow

ทุกหน้าเป็นเอกสารที่เลื่อนลงได้ ใช้ปุ่มย้อนกลับของเบราว์เซอร์ได้ ไม่มีหัวหรือท้ายจอที่ตรึงไว้

1. `/` หน้าแรก แสดงได้ทันทีโดยไม่ต้องรอข้อมูล กด "เริ่มเปิดไพ่"
2. `/houses` ตั้งจิต อ่านบทนะโม เลือกเรื่องในใจได้ 1 เรื่อง (ไม่เลือกก็ได้ เรือนนั้นจะเปิดก่อน)
   แล้วแตะวงกลมค้างไว้ 3 วินาที ยกนิ้วแล้วแตะต่อได้จากเดิม
3. `/houses/spread` ไพ่ 12 ใบหงายทีละใบตามจังหวะ ไม่ต้องรอคำทำนาย ใบไหนหงายและพร้อมแล้วแตะอ่านได้ทันที
4. `/houses/reading/N` คำทำนายของเรือนที่ N (1–12) แล้วไปเรือนถัดไปได้ บันทึกภาพไพ่ใบนั้นได้
5. `/houses/end` ปิดท้ายเมื่อหงายครบ 12 ใบ บันทึกหรือแชร์ภาพไพ่ของตัวเอง

รีโหลดหรือกดย้อนกลับกลางพิธีแล้วไพ่ชุดเดิมและลำดับเดิมยังอยู่ (เก็บใน `sessionStorage`)
กลไกพิธี ค่าคงที่ และกฎของจอ iOS อยู่ใน [CLAUDE.md](CLAUDE.md)

ภาพหน้าจอใน `docs/screenshots/` ยังเป็นของ flow เดิม จะถ่ายใหม่ภายหลัง

## Deploy

Deploy ผ่าน GitHub Actions ไปยัง Vercel: `rc/**` ขึ้น `vynthra-web-dev`, `main` ขึ้น `vynthra-web`
เลขเวอร์ชันมาจาก tag workflow อยู่ที่ `.github/workflows/deploy.yml`
