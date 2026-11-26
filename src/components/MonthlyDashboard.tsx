import { useMemo } from 'react'
import {
  ChevronLeft,
  ChevronRight,
  TrendingUp,
  TrendingDown,
  ArrowDownLeft,
  ArrowUpRight,
  Plus,
  ScanLine,
  CalendarDays,
} from 'lucide-react'
import type { Transaction } from '../types/finance'
import {
  THAI_MONTHS,
  formatMonthYearTH,
  formatSignedTHB,
  formatTHB,
  toBuddhistYear,
} from '../utils/format'
import { CategoryDonutChart } from './CategoryDonutChart'
import { TransactionList } from './TransactionList'
import { TodaySummaryCard } from './TodaySummaryCard'

interface MonthlyDashboardProps {
  transactions: Transaction[]
  selectedYear: number
  selectedMonth: number // 0..11
  onChangeMonth: (year: number, month: number) => void
  onOpenAdd: (mode: 'manual' | 'slip', defaultDate?: string) => void
  onOpenCalendar: (dateIso: string) => void
  onEdit: (tx: Transaction) => void
  onDelete: (id: string) => void
  onPreviewSlip: (tx: Transaction) => void
  onViewAllTransactions: () => void
}

export function MonthlyDashboard({
  transactions,
  selectedYear,
  selectedMonth,
  onChangeMonth,
  onOpenAdd,
  onOpenCalendar,
  onEdit,
  onDelete,
  onPreviewSlip,
  onViewAllTransactions,
}: MonthlyDashboardProps) {
  const now = new Date()
  const isCurrentMonth =
    selectedYear === now.getFullYear() && selectedMonth === now.getMonth()

  const monthKey = `${selectedYear}-${String(selectedMonth + 1).padStart(2, '0')}`

  const monthTransactions = useMemo(
    () => transactions.filter((t) => t.date.startsWith(monthKey)),
    [transactions, monthKey],
  )

  const { totalIncome, totalExpense, netBalance, savingsRate } = useMemo(() => {
    let income = 0
    let expense = 0
    for (const tx of monthTransactions) {
      if (tx.type === 'income') income += tx.amount
      else expense += tx.amount
    }
    const net = income - expense
    const rate = income > 0 ? (net / income) * 100 : 0
    return {
      totalIncome: income,
      totalExpense: expense,
      netBalance: net,
      savingsRate: rate,
    }
  }, [monthTransactions])

  const isPositive = netBalance >= 0

  const handlePrevMonth = () => {
    if (selectedMonth === 0) onChangeMonth(selectedYear - 1, 11)
    else onChangeMonth(selectedYear, selectedMonth - 1)
  }

  const handleNextMonth = () => {
    if (selectedMonth === 11) onChangeMonth(selectedYear + 1, 0)
    else onChangeMonth(selectedYear, selectedMonth + 1)
  }

  const yearOptions = useMemo(() => {
    const years = new Set<number>([now.getFullYear() - 1, now.getFullYear(), now.getFullYear() + 1])
    for (const tx of transactions) {
      const y = Number(tx.date.slice(0, 4))
      if (!Number.isNaN(y)) years.add(y)
    }
    return Array.from(years).sort((a, b) => b - a)
  }, [transactions, now])

  return (
    <div className="space-y-5">
      {/* Today's Summary Card — instant daily snapshot right on Home */}
      <TodaySummaryCard
        transactions={transactions}
        onOpenCalendar={onOpenCalendar}
        onAddToday={(dateIso) => onOpenAdd('manual', dateIso)}
      />

      {/* Month Navigator Bar */}
      <div className="flex flex-wrap items-center justify-between gap-3 bg-white rounded-2xl border border-emerald-100/90 px-3.5 py-2.5 shadow-2xs">
        <div className="flex items-center gap-1.5">
          <button
            type="button"
            onClick={handlePrevMonth}
            className="w-9 h-9 rounded-xl flex items-center justify-center text-[#456357] hover:bg-emerald-50 hover:text-emerald-800 transition-colors cursor-pointer"
            aria-label="เดือนก่อนหน้า"
          >
            <ChevronLeft className="w-5 h-5" />
          </button>

          <div className="flex items-center gap-1.5 px-1">
            <CalendarDays className="w-4 h-4 text-emerald-600 hidden sm:block" />
            <select
              value={selectedMonth}
              onChange={(e) => onChangeMonth(selectedYear, Number(e.target.value))}
              aria-label="เลือกเดือน"
              className="font-display text-sm sm:text-base font-semibold text-[#112A22] bg-transparent hover:bg-emerald-50 rounded-lg px-1.5 py-1 focus:outline-none cursor-pointer"
            >
              {THAI_MONTHS.map((m, idx) => (
                <option key={m} value={idx}>
                  {m}
                </option>
              ))}
            </select>
            <select
              value={selectedYear}
              onChange={(e) => onChangeMonth(Number(e.target.value), selectedMonth)}
              aria-label="เลือกปี พ.ศ."
              className="font-display text-sm sm:text-base font-semibold text-emerald-700 bg-transparent hover:bg-emerald-50 rounded-lg px-1.5 py-1 focus:outline-none cursor-pointer"
            >
              {yearOptions.map((y) => (
                <option key={y} value={y}>
                  {toBuddhistYear(y)}
                </option>
              ))}
            </select>
          </div>

          <button
            type="button"
            onClick={handleNextMonth}
            className="w-9 h-9 rounded-xl flex items-center justify-center text-[#456357] hover:bg-emerald-50 hover:text-emerald-800 transition-colors cursor-pointer"
            aria-label="เดือนถัดไป"
          >
            <ChevronRight className="w-5 h-5" />
          </button>
        </div>

        <div className="flex items-center gap-2">
          {!isCurrentMonth && (
            <button
              type="button"
              onClick={() => onChangeMonth(now.getFullYear(), now.getMonth())}
              className="text-xs font-semibold text-emerald-700 bg-emerald-50 hover:bg-emerald-100 px-3 py-1.5 rounded-xl transition-colors cursor-pointer"
            >
              เดือนนี้
            </button>
          )}
          <div className="hidden sm:flex items-center gap-2">
            <button
              type="button"
              onClick={() => onOpenAdd('slip')}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl border border-emerald-200 bg-emerald-50/70 hover:bg-emerald-100/80 text-emerald-800 text-xs font-semibold transition-colors cursor-pointer"
            >
              <ScanLine className="w-4 h-4" />
              สแกนสลิป
            </button>
            <button
              type="button"
              onClick={() => onOpenAdd('manual')}
              className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-gradient-to-r from-emerald-500 to-teal-500 hover:from-emerald-600 hover:to-teal-600 text-white text-xs font-semibold shadow-sm shadow-emerald-500/25 transition-all cursor-pointer"
            >
              <Plus className="w-4 h-4" />
              บันทึกรายการ
            </button>
          </div>
        </div>
      </div>

      {/* Hero Balance + Income / Expense KPI Cards */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-4">
        {/* Net Balance Hero Card — clearly highlights Positive (Green) vs Negative (Rose/Red) */}
        <div
          className={`lg:col-span-6 rounded-3xl p-5 sm:p-6 border relative overflow-hidden transition-colors ${
            isPositive
              ? 'bg-gradient-to-br from-[#10B981] via-[#059669] to-[#047857] text-white border-emerald-400/40 shadow-lg shadow-emerald-600/20'
              : 'bg-gradient-to-br from-[#F43F5E] via-[#E11D48] to-[#BE123C] text-white border-rose-400/40 shadow-lg shadow-rose-600/20'
          }`}
        >
          {/* Decorative soft circles */}
          <div className="absolute -right-8 -top-10 w-36 h-36 rounded-full bg-white/10 pointer-events-none" />
          <div className="absolute -right-2 -bottom-12 w-28 h-28 rounded-full bg-white/10 pointer-events-none" />

          <div className="relative z-10 flex flex-col justify-between h-full gap-4">
            <div className="flex items-start justify-between gap-2">
              <div>
                <p className="text-xs font-medium text-white/85">
                  ยอดคงเหลือสุทธิ • {formatMonthYearTH(selectedYear, selectedMonth)}
                </p>
                <p className="text-3xl sm:text-4xl font-bold tabular-nums tracking-tight mt-1.5">
                  {formatSignedTHB(netBalance)}
                </p>
              </div>
              <span
                className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full text-xs font-semibold backdrop-blur-xs shrink-0 ${
                  isPositive
                    ? 'bg-white/20 text-white'
                    : 'bg-white/20 text-white'
                }`}
              >
                {isPositive ? (
                  <>
                    <TrendingUp className="w-3.5 h-3.5" />
                    เป็นบวก
                  </>
                ) : (
                  <>
                    <TrendingDown className="w-3.5 h-3.5" />
                    ติดลบ
                  </>
                )}
              </span>
            </div>

            <div className="flex flex-wrap items-center justify-between gap-2 pt-3 border-t border-white/20 text-xs text-white/90">
              <span>
                {isPositive
                  ? totalIncome > 0
                    ? `ออมได้ ${savingsRate.toFixed(1)}% ของรายรับเดือนนี้`
                    : 'ยังไม่มีรายรับในเดือนนี้'
                  : `รายจ่ายเกินรายรับอยู่ ${formatTHB(Math.abs(netBalance))}`}
              </span>
              <span className="font-medium">{monthTransactions.length} รายการ</span>
            </div>
          </div>
        </div>

        {/* Income & Expense Summary Cards */}
        <div className="lg:col-span-6 grid grid-cols-2 gap-4">
          {/* Total Income */}
          <div className="bg-white rounded-3xl border border-emerald-100/90 p-5 shadow-xs flex flex-col justify-between">
            <div className="flex items-center justify-between gap-2">
              <span className="text-xs font-semibold text-[#547266]">รายรับรวม</span>
              <span className="w-9 h-9 rounded-2xl bg-emerald-100 text-emerald-700 flex items-center justify-center shrink-0">
                <ArrowDownLeft className="w-4 h-4" />
              </span>
            </div>
            <div className="mt-4">
              <p className="text-xl sm:text-2xl font-bold tabular-nums text-emerald-700">
                {formatTHB(totalIncome)}
              </p>
              <p className="text-[11px] text-[#6A867A] mt-1">
                {monthTransactions.filter((t) => t.type === 'income').length} รายการรับเข้า
              </p>
            </div>
          </div>

          {/* Total Expense */}
          <div className="bg-white rounded-3xl border border-emerald-100/90 p-5 shadow-xs flex flex-col justify-between">
            <div className="flex items-center justify-between gap-2">
              <span className="text-xs font-semibold text-[#547266]">รายจ่ายรวม</span>
              <span className="w-9 h-9 rounded-2xl bg-rose-100 text-rose-600 flex items-center justify-center shrink-0">
                <ArrowUpRight className="w-4 h-4" />
              </span>
            </div>
            <div className="mt-4">
              <p className="text-xl sm:text-2xl font-bold tabular-nums text-rose-600">
                {formatTHB(totalExpense)}
              </p>
              <p className="text-[11px] text-[#6A867A] mt-1">
                {monthTransactions.filter((t) => t.type === 'expense').length} รายการจ่ายออก
              </p>
            </div>
          </div>
        </div>
      </div>

      {/* Mobile Quick Action Row */}
      <div className="grid grid-cols-2 gap-2.5 sm:hidden">
        <button
          type="button"
          onClick={() => onOpenAdd('manual')}
          className="flex items-center justify-center gap-2 py-3 rounded-2xl bg-emerald-500 text-white text-sm font-semibold shadow-sm shadow-emerald-500/20 active:scale-[0.99] transition-all cursor-pointer"
        >
          <Plus className="w-4 h-4" />
          จดรายการใหม่
        </button>
        <button
          type="button"
          onClick={() => onOpenAdd('slip')}
          className="flex items-center justify-center gap-2 py-3 rounded-2xl bg-white border border-emerald-200 text-emerald-800 text-sm font-semibold active:scale-[0.99] transition-all cursor-pointer"
        >
          <ScanLine className="w-4 h-4 text-emerald-600" />
          อัปโหลดสลิป
        </button>
      </div>

      {/* Donut Chart */}
      <CategoryDonutChart transactions={monthTransactions} />

      {/* Recent Transactions of Selected Month */}
      <TransactionList
        transactions={monthTransactions}
        title={`รายการเดือน${THAI_MONTHS[selectedMonth]}`}
        showFilters={false}
        maxItems={6}
        onViewAll={onViewAllTransactions}
        onEdit={onEdit}
        onDelete={onDelete}
        onPreviewSlip={onPreviewSlip}
      />
    </div>
  )
}
