import { useMemo } from 'react'
import {
  Sun,
  CalendarDays,
  Plus,
  ArrowDownLeft,
  ArrowUpRight,
} from 'lucide-react'
import type { Transaction } from '../types/finance'
import { useLanguage } from '../i18n/LanguageContext'
import {
  formatFullDate,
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
  const { lang, t } = useLanguage()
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
    <div className="bg-white rounded-2xl border border-[#E2E6DC] p-5 sm:p-6 flex flex-col justify-between h-full">
      {/* Header */}
      <div className="space-y-4">
        <div className="flex items-start justify-between gap-2">
          <div className="flex items-center gap-2.5">
            <span className="w-9 h-9 rounded-xl bg-[#EFF2E9] border border-[#E2E6DC] text-[#397D54] flex items-center justify-center shrink-0">
              <Sun className="w-4 h-4" strokeWidth={1.5} />
            </span>
            <div>
              <p className="text-[10px] font-semibold uppercase tracking-[0.12em] text-[#7D8A80]">
                {t.todayCard.eyebrow}
              </p>
              <h3 className="text-sm font-semibold text-[#1C241E] leading-snug">
                {t.todayCard.title}
              </h3>
            </div>
          </div>

          <span className="text-[11px] font-medium font-num px-2.5 py-1 rounded-lg bg-[#EFF2E9] text-[#397D54] border border-[#E2E6DC] shrink-0">
            {t.common.itemsCount(count)}
          </span>
        </div>

        <p className="text-xs text-[#637066]">{formatFullDate(todayIso, lang)}</p>

        {/* Receipt-Style Tally Breakdown */}
        <div className="border-t border-dashed border-[#D6DDD0] pt-3.5 space-y-2.5">
          <div className="flex items-center justify-between text-xs">
            <span className="inline-flex items-center gap-1.5 text-[#637066]">
              <ArrowDownLeft className="w-3.5 h-3.5 text-[#397D54]" strokeWidth={1.5} />
              {t.todayCard.incomeToday}
            </span>
            <span className="font-num font-semibold text-[#397D54]">
              +{formatTHB(income)}
            </span>
          </div>

          <div className="flex items-center justify-between text-xs">
            <span className="inline-flex items-center gap-1.5 text-[#637066]">
              <ArrowUpRight className="w-3.5 h-3.5 text-[#A8423B]" strokeWidth={1.5} />
              {t.todayCard.expenseToday}
            </span>
            <span className="font-num font-semibold text-[#A8423B]">
              -{formatTHB(expense)}
            </span>
          </div>

          <div className="border-t border-dashed border-[#D6DDD0] pt-3 flex items-baseline justify-between gap-2">
            <span className="text-xs font-medium text-[#637066]">{t.todayCard.netToday}</span>
            <span
              className={`text-xl font-bold font-num tracking-tight ${
                count === 0
                  ? 'text-[#7D8A80]'
                  : isPositive
                    ? 'text-[#397D54]'
                    : 'text-[#A8423B]'
              }`}
            >
              {formatSignedTHB(net)}
            </span>
          </div>
        </div>
      </div>

      {/* Footer Actions */}
      <div className="grid grid-cols-2 gap-2 pt-5 mt-5 border-t border-[#ECEFE7]">
        <button
          type="button"
          onClick={() => onOpenCalendar(todayIso)}
          className="inline-flex items-center justify-center gap-1.5 px-3 py-2 rounded-xl bg-[#F6F7F2] hover:bg-[#DCE6D5] border border-[#DCE1D6] text-[#1C241E] text-xs font-medium active:scale-95 transition-all duration-150 cursor-pointer"
        >
          <CalendarDays className="w-3.5 h-3.5 text-[#397D54]" strokeWidth={1.5} />
          {t.todayCard.calendarBtn}
        </button>
        <button
          type="button"
          onClick={() => onAddToday(todayIso)}
          className="inline-flex items-center justify-center gap-1.5 px-3 py-2 rounded-xl bg-[#397D54] hover:bg-[#2E6644] border border-[#2E6644] text-[#F6F7F2] text-xs font-medium active:scale-95 transition-all duration-150 cursor-pointer"
        >
          <Plus className="w-3.5 h-3.5" strokeWidth={1.5} />
          {t.todayCard.logTodayBtn}
        </button>
      </div>
    </div>
  )
}
