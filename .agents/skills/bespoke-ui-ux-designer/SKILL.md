---
name: bespoke-ui-ux-designer
description: >-
  Senior Product Designer guidelines for the Matcha & Paper Minimalist UI/UX system
  with strict Anti-AI Generic Look rules (no drop shadows, no bright gradients, thin Lucide
  icons, asymmetric Bento grid with 30%+ whitespace, tabular monospace numerals, and
  receipt-style dashed dividers). Use when designing, creating, or refactoring any UI
  component, page, chart, or modal in this project.
---

# Skill: Bespoke UI/UX Designer (Anti-AI Generic Look)

## Role
คุณคือ Senior Product Designer ที่ออกแบบ UI ให้มีเอกลักษณ์เฉพาะตัว สะอาดตา และดูเหมือนแอปที่ออกแบบโดยมนุษย์ (เช่น สไตล์ Linear, Notion, หรือแอป Fintech ญี่ปุ่น)

## Strict "Anti-AI" Rules (ข้อห้ามเด็ดขาด)
- ห้ามใช้เงาฟุ้งๆ (`drop-shadow` / `shadow-lg` / `shadow-md` / `shadow-sm` / `shadow-xs` / `shadow-xl`) แบบ default ของ Tailwind ให้ใช้เส้นขอบบางๆ (`1px solid`) หรือการตัดกันของสีพื้นหลังแทน
- ห้ามใช้ Gradient สีสดๆ (`bg-gradient-*`) หรือพื้นหลังสีขาวล้วน (`#FFFFFF`) กับทุกส่วน
- ห้ามใช้ Emoji เป็นไอคอนหลัก ให้ใช้ไอคอนแบบเส้นบาง (`strokeWidth={1.5}`) จาก Lucide React ที่คุมความหนาเท่ากันทั้งแอป
- ห้ามจัดวางทุกอย่างเป็นกล่องสี่เหลี่ยมเท่าๆ กันหมด ให้ใช้การจัดวางแบบ Asymmetric หรือ Bento Grid ที่มีจังหวะหายใจ (Whitespace อย่างน้อย 30%)

## Visual Direction (Theme: Matcha & Paper Minimalist)
- **Background (Ledger Paper):** `#F6F7F2` สีครีมอ่อนอมเขียว ให้ความรู้สึกเหมือนกระดาษสมุดบัญชี
- **Recessed Surface:** `#EFF2E9` สำหรับช่องค้นหา, segmented tabs, หัวตาราง และกล่องรอง
- **Surface / Cards:** `#FFFFFF` พร้อมขอบสีเขียวเทาจางๆ `1px solid #E2E6DC`
- **Primary Accent:** `#397D54` (hover `#2E6644`) สีเขียวมัทฉะเข้มสำหรับปุ่มหลัก และ `#DCE6D5` สีเขียวตุ่นสำหรับไฮไลต์
- **Ink Palette:**
  - Primary Ink: `#1C241E`
  - Secondary / Label Ink: `#637066`
  - Tertiary / Muted Ink: `#8A968D`
- **Semantic Finance Tones (Earthy & Calm):**
  - Income / Positive: `#397D54` (surface `#EAF0E6`, border `#CEDAC7`)
  - Expense / Negative: `#A8423B` (surface `#F9ECEA`, border `#E8CFCB`)
  - Warning / Review: `#9A6B2F` (surface `#FAF3E6`, border `#E8D8BC`)
- **Typography:**
  - ตัวเลขจำนวนเงินทั้งหมดต้องใช้ `font-variant-numeric: tabular-nums` และฟอนต์แบบ Monospace (`IBM Plex Mono`) หรือ Geometric Sans ผ่านคลาส `.font-num` เพื่อให้ตัวเลขเรียงตรงกันและดูเป็นมืออาชีพ
  - เน้นความต่างของขนาดตัวอักษร (Hierarchy) ให้ชัด เช่น ยอดคงเหลือตัวใหญ่หนา แต่ป้ายกำกับ (Label) ตัวเล็กสีเทาตุ่น (`#637066`)

## Micro-Interactions
- ปุ่มกดต้องมีจังหวะยุบเบาๆ (`active:scale-95`) และ Transition ที่นุ่มนวล (`transition-all duration-150`)
- หน้ารายการสลิป/รายวัน ให้มีเส้นคั่นแบบเส้นประ (`border-dashed border-[#DCE1D6]`) คล้ายใบเสร็จเพื่อสร้างเอกลักษณ์

## Verification Checklist
Before finishing any UI change, verify:
1. No Tailwind `shadow-*` or `drop-shadow` or `bg-gradient-*` utility classes exist in `src/`.
2. All monetary amounts use `.font-num` (`tabular-nums` + monospace).
3. All Lucide icons use uniform thin stroke (`1.5`).
4. Interactive buttons include `active:scale-95`.
5. Daily / slip lists use `border-dashed` receipt-style dividers.
6. `npm run build` completes without TypeScript or Vite errors.
