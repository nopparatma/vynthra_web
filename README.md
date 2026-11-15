# Vynthra Web

เว็บดูไพ่ 12 เรือน สร้างด้วย Next.js (App Router), React 19 และ TypeScript
เรียก backend `vynthra_service` ตามที่เป็นอยู่ ไม่มี credential ในโค้ด

รายละเอียดการพัฒนา environment เวอร์ชัน และข้อควรระวังอยู่ใน [CLAUDE.md](CLAUDE.md)
ส่วน spec อยู่ที่ `docs/superpowers/specs/2026-11-15-vynthra-web-design.md`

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

หน้าแรก -> Splash (โหลดข้อมูลไพ่) -> `/houses` ตั้งจิตและวางนิ้ว -> `/houses/spread`
วางไพ่ลง 12 เรือน -> `/houses/reading` อ่านคำทำนายทีละเรือน -> `/houses/end` หน้าปิดท้าย

ภาพหน้าจอของ flow ที่ตรวจแล้วอยู่ใน `docs/screenshots/`

## Deploy

Deploy ผ่าน GitHub Actions ไปยัง Vercel: `rc/**` ขึ้น `vynthra-web-dev`, `main` ขึ้น `vynthra-web`
เลขเวอร์ชันมาจาก tag workflow จะถูกเพิ่มในขั้น deploy ตอนนี้ยังไม่มีใน repo
