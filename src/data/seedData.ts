import type { Transaction } from '../types/finance'
import { getTodayISO, shiftDateISO } from '../utils/format'

export function createSeedTransactions(): Transaction[] {
  const today = getTodayISO()
  const [currentYearStr, currentMonthStr] = today.split('-')
  const currentYear = Number(currentYearStr)
  const currentMonth = Number(currentMonthStr) // 1..12

  const makeDate = (month: number, day: number) => {
    const safeDay = Math.min(day, 28)
    return `${currentYear}-${String(month).padStart(2, '0')}-${String(safeDay).padStart(2, '0')}`
  }

  const list: Transaction[] = []
  let seq = 1
  const push = (
    type: Transaction['type'],
    amount: number,
    categoryId: Transaction['categoryId'],
    date: string,
    note: string,
  ) => {
    list.push({
      id: `seed-${seq++}`,
      type,
      amount,
      categoryId,
      date,
      note,
      createdAt: `${date}T12:00:00.000Z`,
    })
  }

  // Generate realistic monthly entries for earlier months of the current year
  const monthlyProfiles = [
    { salary: 38000, side: 4500, food: 6800, transport: 2400, shopping: 3200, bills: 3900, health: 800, ent: 1400 },
    { salary: 38000, side: 3200, food: 6400, transport: 2200, shopping: 5500, bills: 3850, health: 450, ent: 1600 },
    { salary: 38000, side: 6000, food: 7100, transport: 2800, shopping: 4100, bills: 4200, health: 1200, ent: 1900 },
    { salary: 38000, side: 2500, food: 7600, transport: 3600, shopping: 6800, bills: 4600, health: 900, ent: 2800 },
    { salary: 40000, side: 5000, food: 6900, transport: 2500, shopping: 3600, bills: 4100, health: 600, ent: 1500 },
    { salary: 40000, side: 4000, food: 7200, transport: 2700, shopping: 4800, bills: 4050, health: 1500, ent: 1700 },
    { salary: 40000, side: 3500, food: 6700, transport: 2400, shopping: 3100, bills: 3950, health: 700, ent: 1300 },
    // Make one month slightly negative so users can see negative net balance state clearly!
    { salary: 40000, side: 1500, food: 8200, transport: 4500, shopping: 19500, bills: 4400, health: 3200, ent: 4200 },
    { salary: 40000, side: 5500, food: 6900, transport: 2600, shopping: 3900, bills: 4150, health: 850, ent: 1600 },
    { salary: 40000, side: 4800, food: 7300, transport: 2900, shopping: 5200, bills: 4000, health: 1100, ent: 2100 },
    { salary: 40000, side: 6200, food: 6500, transport: 2400, shopping: 3400, bills: 3900, health: 500, ent: 1400 },
    { salary: 40000, side: 8000, food: 8000, transport: 3200, shopping: 7200, bills: 4200, health: 900, ent: 2500 },
  ]

  for (let m = 1; m < currentMonth; m++) {
    const p = monthlyProfiles[(m - 1) % monthlyProfiles.length]
    push('income', p.salary, 'salary', makeDate(m, 25), 'เงินเดือนประจำ')
    if (p.side > 0) {
      push('income', p.side, 'side_income', makeDate(m, 14), 'งานฟรีแลนซ์ออกแบบ')
    }
    if (m === 6) {
      push('income', 12000, 'bonus', makeDate(m, 28), 'โบนัสกลางปี')
    }
    push('expense', Math.round(p.food * 0.55), 'food', makeDate(m, 8), 'ค่าอาหารและกาแฟช่วงต้นเดือน')
    push('expense', Math.round(p.food * 0.45), 'food', makeDate(m, 21), 'ค่าอาหารและซูเปอร์มาร์เก็ต')
    push('expense', p.transport, 'transport', makeDate(m, 12), 'ค่าน้ำมัน & รถไฟฟ้า BTS/MRT')
    push('expense', p.shopping, 'shopping', makeDate(m, 16), m === 8 ? 'ซื้ออุปกรณ์ทำงานและของใช้บ้าน' : 'ช้อปปิ้งของใช้ส่วนตัว')
    push('expense', p.bills, 'bills', makeDate(m, 5), 'ค่าไฟฟ้า ค่าน้ำ และอินเทอร์เน็ต')
    push('expense', p.health, 'health', makeDate(m, 19), 'ยาและฟิตเนส')
    push('expense', p.ent, 'entertainment', makeDate(m, 22), 'ดูหนัง & สตรีมมิ่งรายเดือน')
  }

  // Detailed realistic items for the current month
  const curDay = Number(today.split('-')[2])
  const d1 = makeDate(currentMonth, 1)
  const d3 = makeDate(currentMonth, Math.min(3, curDay))
  const d5 = makeDate(currentMonth, Math.min(5, curDay))
  const d10 = makeDate(currentMonth, Math.min(10, curDay))
  const d15 = makeDate(currentMonth, Math.min(15, curDay))
  const yesterday = shiftDateISO(today, -1)
  const twoDaysAgo = shiftDateISO(today, -2)

  push('income', 42000, 'salary', d1, 'เงินเดือนประจำเดือน')
  push('income', 6500, 'side_income', d10, 'รายได้เสริมรับงานออกแบบ UI')
  push('income', 850, 'investment', d15, 'เงินปันผลกองทุนรวม')

  push('expense', 1450, 'bills', d3, 'ค่าไฟฟ้าประจำเดือน')
  push('expense', 699, 'bills', d5, 'ค่าอินเทอร์เน็ตบ้านไฟเบอร์')
  push('expense', 240, 'bills', d5, 'ค่าน้ำประปา')
  push('expense', 1850, 'shopping', d10, 'ซื้อเสื้อผ้าและของใช้เข้าบ้าน')
  push('expense', 950, 'transport', d15, 'เติมน้ำมันรถยนต์')
  push('expense', 690, 'entertainment', twoDaysAgo, 'ดูหนัง IMAX กับเพื่อน + ป๊อปคอร์น')
  push('expense', 420, 'health', twoDaysAgo, 'วิตามินและเวชภัณฑ์')
  push('expense', 360, 'food', yesterday, 'บุฟเฟต์ชาบูมื้อเย็น')
  push('expense', 145, 'transport', yesterday, 'ค่าเดินทาง BTS + วินมอเตอร์ไซค์')
  push('expense', 185, 'food', today, 'ข้าวมันไก่ + อเมริกาโน่เย็น')
  push('expense', 590, 'shopping', today, 'สั่งของใช้จากร้านค้าออนไลน์')

  return list.sort((a, b) => b.date.localeCompare(a.date))
}
