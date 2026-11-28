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
import { useLanguage } from '../i18n/LanguageContext'
import {
  formatDisplayYear,
  formatMonthYear,
  formatSignedTHB,
  formatTHB,
  getMonths,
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
  const { lang, t } = useLanguage()
  const months = getMonths(lang)
  const now = new Date()
  const isCurrentMonth =
    selectedYear === now.getFullYear() && selectedMonth === now.getMonth()

  const monthKey = `${selectedYear}-${String(selectedMonth + 1).padStart(2, '0')}`

  const monthTransactions = useMemo(
    () => transactions.filter((t) => t.date.startsWith(monthKey)),
    [transactions, monthKey],
  )

  const { totalIncome, totalExpense, netBalance, incomeCount, expenseCount } =
    useMemo(() => {
      let income = 0
      let expense = 0
      let incCount = 0
      let expCount = 0
      for (const tx of monthTransactions) {
        if (tx.type === 'income') {
          income += tx.amount
          incCount += 1
        } else {
          expense += tx.amount
          expCount += 1
        }
      }
      const net = income - expense
      return {
        totalIncome: income,
        totalExpense: expense,
        netBalance: net,
        incomeCount: incCount,
        expenseCount: expCount,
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
    <div className="space-y-8">
      {/* Editorial Top Bar — Quiet Month Navigation & Primary Actions */}
      <div className="flex flex-wrap items-end justify-between gap-4 pb-5 border-b border-[#E2E6DC]">
        <div>
          <p className="text-[11px] font-semibold uppercase tracking-[0.14em] text-[#7D8A80]">
            {t.dashboard.eyebrow}
          </p>
          <div className="flex items-center gap-1.5 mt-1.5">
            <button
              type="button"
              onClick={handlePrevMonth}
              className="w-8 h-8 rounded-lg border border-[#E2E6DC] bg-white hover:bg-[#EFF2E9] text-[#4C5950] hover:text-[#1C241E] flex items-center justify-center active:scale-95 transition-all duration-150 cursor-pointer"
              aria-label={t.dashboard.prevMonth}
            >
              <ChevronLeft className="w-4 h-4" strokeWidth={1.5} />
            </button>

            <div className="flex items-center gap-1 px-2 py-1 rounded-lg bg-white border border-[#E2E6DC]">
              <CalendarDays className="w-3.5 h-3.5 text-[#397D54] hidden sm:block ml-0.5" strokeWidth={1.5} />
              <select
                value={selectedMonth}
                onChange={(e) => onChangeMonth(selectedYear, Number(e.target.value))}
                aria-label={t.dashboard.selectMonth}
                className="font-display text-sm sm:text-base font-semibold text-[#1C241E] bg-transparent hover:bg-[#F6F7F2] rounded-md px-1.5 py-0.5 focus:outline-none cursor-pointer"
              >
                {months.map((m, idx) => (
                  <option key={m} value={idx}>
                    {m}
                  </option>
                ))}
              </select>
              <select
                value={selectedYear}
                onChange={(e) => onChangeMonth(Number(e.target.value), selectedMonth)}
                aria-label={t.dashboard.selectYear}
                className="font-num text-sm sm:text-base font-semibold text-[#397D54] bg-transparent hover:bg-[#F6F7F2] rounded-md px-1.5 py-0.5 focus:outline-none cursor-pointer"
              >
                {yearOptions.map((y) => (
                  <option key={y} value={y}>
                    {formatDisplayYear(y, lang)}
                  </option>
                ))}
              </select>
            </div>

            <button
              type="button"
              onClick={handleNextMonth}
              className="w-8 h-8 rounded-lg border border-[#E2E6DC] bg-white hover:bg-[#EFF2E9] text-[#4C5950] hover:text-[#1C241E] flex items-center justify-center active:scale-95 transition-all duration-150 cursor-pointer"
              aria-label={t.dashboard.nextMonth}
            >
              <ChevronRight className="w-4 h-4" strokeWidth={1.5} />
            </button>

            {!isCurrentMonth && (
              <button
                type="button"
                onClick={() => onChangeMonth(now.getFullYear(), now.getMonth())}
                className="ml-1 text-xs font-medium text-[#397D54] bg-[#DCE6D5] hover:bg-[#CFE0C5] border border-[#C6D5BC] px-3 py-1.5 rounded-lg active:scale-95 transition-all duration-150 cursor-pointer"
              >
                {t.common.thisMonth}
              </button>
            )}
          </div>
        </div>

        <div className="hidden sm:flex items-center gap-2">
          <button
            type="button"
            onClick={() => onOpenAdd('slip')}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl border border-[#D7DDD0] bg-white hover:bg-[#EFF2E9] text-[#397D54] text-xs font-medium active:scale-95 transition-all duration-150 cursor-pointer"
          >
            <ScanLine className="w-4 h-4" strokeWidth={1.5} />
            {t.dashboard.scanSlip}
          </button>
          <button
            type="button"
            onClick={() => onOpenAdd('manual')}
            className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-[#397D54] hover:bg-[#2E6644] border border-[#2E6644] text-[#F6F7F2] text-xs font-medium active:scale-95 transition-all duration-150 cursor-pointer"
          >
            <Plus className="w-4 h-4" strokeWidth={1.5} />
            {t.dashboard.recordItem}
          </button>
        </div>
      </div>

      {/* Bento Row 1: Asymmetric 8 : 4 Split */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-stretch">
        {/* Left Bento Stack (8 cols) */}
        <div className="lg:col-span-8 flex flex-col gap-4">
          {/* Hero Net Balance — Solid Flat Matcha (or Calm Terracotta if negative) */}
          <div
            className={`rounded-2xl p-6 sm:p-8 border transition-colors ${
              isPositive
                ? 'bg-[#397D54] text-[#F6F7F2] border-[#2E6644]'
                : 'bg-[#8E3631] text-[#F6F7F2] border-[#752B27]'
            }`}
          >
            <div className="flex items-start justify-between gap-3">
              <div>
                <p className="text-[11px] font-medium tracking-wide text-[#DCE6D5]/90">
                  {t.dashboard.netBalanceTitle(formatMonthYear(selectedYear, selectedMonth, lang))}
                </p>
                <p className="text-3xl sm:text-5xl font-semibold font-num tracking-tight mt-2.5 leading-none">
                  {formatSignedTHB(netBalance)}
                </p>
              </div>
              <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-lg text-[11px] font-medium bg-[#F6F7F2]/12 border border-[#F6F7F2]/20 text-[#F6F7F2] shrink-0">
                {isPositive ? (
                  <>
                    <TrendingUp className="w-3.5 h-3.5" strokeWidth={1.5} />
                    {t.dashboard.positiveBadge}
                  </>
                ) : (
                  <>
                    <TrendingDown className="w-3.5 h-3.5" strokeWidth={1.5} />
                    {t.dashboard.negativeBadge}
                  </>
                )}
              </span>
            </div>

            <div className="flex flex-wrap items-center justify-between gap-2 pt-4 mt-7 border-t border-dashed border-[#F6F7F2]/25 text-xs text-[#DCE6D5]/90">
              <span>
                {isPositive
                  ? monthTransactions.length > 0
                    ? t.dashboard.countsBreakdown(incomeCount, expenseCount)
                    : t.dashboard.noItemsInMonth
                  : t.dashboard.deficitNotice(formatTHB(Math.abs(netBalance)))}
              </span>
              <span className="font-num font-medium">
                {t.common.itemsCount(monthTransactions.length)}
              </span>
            </div>
          </div>

          {/* Asymmetric 7 : 5 Sub-Row for Income & Expense */}
          <div className="grid grid-cols-1 sm:grid-cols-12 gap-4 flex-1">
            <div className="sm:col-span-7 bg-white rounded-2xl border border-[#E2E6DC] p-5 flex flex-col justify-between">
              <div className="flex items-center justify-between gap-2">
                <span className="text-[11px] font-medium uppercase tracking-wider text-[#637066]">
                  {t.dashboard.totalIncome}
                </span>
                <span className="w-8 h-8 rounded-lg bg-[#EAF0E6] border border-[#D4E0CE] text-[#397D54] flex items-center justify-center shrink-0">
                  <ArrowDownLeft className="w-4 h-4" strokeWidth={1.5} />
                </span>
              </div>
              <div className="mt-5 flex items-baseline justify-between gap-2 flex-wrap">
                <p className="text-2xl sm:text-[26px] font-semibold font-num text-[#397D54] tracking-tight">
                  {formatTHB(totalIncome)}
                </p>
                <p className="text-[11px] text-[#7D8A80] font-num">
                  {t.common.itemsCount(incomeCount)}
                </p>
              </div>
            </div>

            <div className="sm:col-span-5 bg-[#EFF2E9] rounded-2xl border border-[#DCE1D6] p-5 flex flex-col justify-between">
              <div className="flex items-center justify-between gap-2">
                <span className="text-[11px] font-medium uppercase tracking-wider text-[#637066]">
                  {t.dashboard.totalExpense}
                </span>
                <span className="w-8 h-8 rounded-lg bg-[#F9ECEA] border border-[#E7CFCB] text-[#A8423B] flex items-center justify-center shrink-0">
                  <ArrowUpRight className="w-4 h-4" strokeWidth={1.5} />
                </span>
              </div>
              <div className="mt-5 flex items-baseline justify-between gap-2 flex-wrap">
                <p className="text-2xl sm:text-[26px] font-semibold font-num text-[#A8423B] tracking-tight">
                  {formatTHB(totalExpense)}
                </p>
                <p className="text-[11px] text-[#7D8A80] font-num">
                  {t.common.itemsCount(expenseCount)}
                </p>
              </div>
            </div>
          </div>
        </div>

        {/* Right Bento Column (4 cols): Daily Receipt Snapshot */}
        <div className="lg:col-span-4">
          <TodaySummaryCard
            transactions={transactions}
            onOpenCalendar={onOpenCalendar}
            onAddToday={(dateIso) => onOpenAdd('manual', dateIso)}
          />
        </div>
      </div>

      {/* Mobile Quick Action Row */}
      <div className="grid grid-cols-2 gap-3 sm:hidden">
        <button
          type="button"
          onClick={() => onOpenAdd('manual')}
          className="flex items-center justify-center gap-2 py-3 rounded-xl bg-[#397D54] text-[#F6F7F2] border border-[#2E6644] text-sm font-medium active:scale-95 transition-all duration-150 cursor-pointer"
        >
          <Plus className="w-4 h-4" strokeWidth={1.5} />
          {t.dashboard.recordItemMobile}
        </button>
        <button
          type="button"
          onClick={() => onOpenAdd('slip')}
          className="flex items-center justify-center gap-2 py-3 rounded-xl bg-white border border-[#D7DDD0] text-[#397D54] text-sm font-medium active:scale-95 transition-all duration-150 cursor-pointer"
        >
          <ScanLine className="w-4 h-4" strokeWidth={1.5} />
          {t.dashboard.uploadSlipMobile}
        </button>
      </div>

      {/* Bento Row 2: Asymmetric 5 : 7 Split */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        <div className="lg:col-span-5">
          <CategoryDonutChart transactions={monthTransactions} compact />
        </div>

        <div className="lg:col-span-7">
          <TransactionList
            transactions={monthTransactions}
            title={t.dashboard.recentTitle(months[selectedMonth])}
            showFilters={false}
            maxItems={6}
            onViewAll={onViewAllTransactions}
            onEdit={onEdit}
            onDelete={onDelete}
            onPreviewSlip={onPreviewSlip}
          />
        </div>
      </div>
    </div>
  )
}
