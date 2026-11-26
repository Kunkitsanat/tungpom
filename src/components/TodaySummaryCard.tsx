import { useMemo } from 'react'
import {
  Sun,
  CalendarDays,
  Plus,
  TrendingUp,
  TrendingDown,
  ArrowDownLeft,
  ArrowUpRight,
} from 'lucide-react'
import type { Transaction } from '../types/finance'
import {
  formatFullDateTH,
  formatSignedTHB,
  formatTHB,
  getTodayISO,
} from '../utils/format'

interface TodaySummaryCardProps {
  transactions: Transaction[]
  onOpenCalendar: (dateIso: string) => void
  onAddToday: (dateIso: string) => void
}

export function TodaySummaryCard({
  transactions,
  onOpenCalendar,
  onAddToday,
}: TodaySummaryCardProps) {
  const todayIso = getTodayISO()

  const { income, expense, net, count } = useMemo(() => {
    let inc = 0
    let exp = 0
    let cnt = 0
    for (const tx of transactions) {
      if (tx.date !== todayIso) continue
      cnt += 1
      if (tx.type === 'income') inc += tx.amount
      else exp += tx.amount
    }
    return {
      income: Math.round(inc * 100) / 100,
      expense: Math.round(exp * 100) / 100,
      net: Math.round((inc - exp) * 100) / 100,
      count: cnt,
    }
  }, [transactions, todayIso])

  const isPositive = net >= 0

  return (
    <div className="bg-white rounded-3xl border border-emerald-200/80 shadow-xs p-4 sm:p-5 relative overflow-hidden">
      {/* Soft decorative mint glow */}
      <div className="absolute -right-10 -top-10 w-36 h-36 rounded-full bg-emerald-100/60 blur-2xl pointer-events-none" />

      <div className="relative z-10 space-y-4">
        {/* Header row */}
        <div className="flex flex-wrap items-center justify-between gap-2.5">
          <div className="flex items-center gap-2.5">
            <span className="w-10 h-10 rounded-2xl bg-gradient-to-br from-emerald-100 to-teal-100 text-emerald-700 flex items-center justify-center shrink-0">
              <Sun className="w-5 h-5" />
            </span>
            <div>
              <div className="flex items-center gap-2">
                <h3 className="text-sm sm:text-base font-semibold text-[#112A22]">
                  สรุปวันนี้
                </h3>
                <span className="text-[11px] font-semibold px-2 py-0.5 rounded-full bg-emerald-50 text-emerald-700 border border-emerald-200/70">
                  {count} รายการ
                </span>
              </div>
              <p className="text-xs text-[#5A756A]">{formatFullDateTH(todayIso)}</p>
            </div>
          </div>

          <div className="flex items-center gap-1.5">
            <button
              type="button"
              onClick={() => onOpenCalendar(todayIso)}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-[#EEF7F2] hover:bg-emerald-100 text-emerald-800 text-xs font-semibold transition-colors cursor-pointer"
            >
              <CalendarDays className="w-3.5 h-3.5" />
              ปฏิทินรายวัน
            </button>
            <button
              type="button"
              onClick={() => onAddToday(todayIso)}
              className="inline-flex items-center gap-1 px-3 py-1.5 rounded-xl bg-emerald-500 hover:bg-emerald-600 text-white text-xs font-semibold shadow-2xs transition-colors cursor-pointer"
            >
              <Plus className="w-3.5 h-3.5" />
              จดวันนี้
            </button>
          </div>
        </div>

        {/* 3 Daily Metrics */}
        <div className="grid grid-cols-3 gap-2.5 sm:gap-3">
          {/* Today Income */}
          <div className="rounded-2xl bg-[#F4FBF7] border border-emerald-100 px-3 py-2.5 sm:px-4 sm:py-3">
            <div className="flex items-center gap-1 text-[11px] font-semibold text-[#547266]">
              <ArrowDownLeft className="w-3.5 h-3.5 text-emerald-600 shrink-0" />
              <span className="truncate">รายรับวันนี้</span>
            </div>
            <p className="text-sm sm:text-lg font-bold tabular-nums text-emerald-700 mt-1 truncate">
              +{formatTHB(income)}
            </p>
          </div>

          {/* Today Expense */}
          <div className="rounded-2xl bg-[#FFF6F7] border border-rose-100 px-3 py-2.5 sm:px-4 sm:py-3">
            <div className="flex items-center gap-1 text-[11px] font-semibold text-[#7A5259]">
              <ArrowUpRight className="w-3.5 h-3.5 text-rose-500 shrink-0" />
              <span className="truncate">รายจ่ายวันนี้</span>
            </div>
            <p className="text-sm sm:text-lg font-bold tabular-nums text-rose-600 mt-1 truncate">
              -{formatTHB(expense)}
            </p>
          </div>

          {/* Today Net */}
          <div
            className={`rounded-2xl border px-3 py-2.5 sm:px-4 sm:py-3 ${
              count === 0
                ? 'bg-slate-50/80 border-slate-200/70'
                : isPositive
                  ? 'bg-emerald-50 border-emerald-200'
                  : 'bg-rose-50 border-rose-200'
            }`}
          >
            <div className="flex items-center gap-1 text-[11px] font-semibold text-[#476458]">
              {isPositive ? (
                <TrendingUp className="w-3.5 h-3.5 text-emerald-600 shrink-0" />
              ) : (
                <TrendingDown className="w-3.5 h-3.5 text-rose-500 shrink-0" />
              )}
              <span className="truncate">คงเหลือวันนี้</span>
            </div>
            <p
              className={`text-sm sm:text-lg font-bold tabular-nums mt-1 truncate ${
                count === 0
                  ? 'text-slate-500'
                  : isPositive
                    ? 'text-emerald-700'
                    : 'text-rose-600'
              }`}
            >
              {formatSignedTHB(net)}
            </p>
          </div>
        </div>
      </div>
    </div>
  )
}
