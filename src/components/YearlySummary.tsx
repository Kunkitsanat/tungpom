import { useMemo } from 'react'
import {
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
} from 'recharts'
import {
  ChevronLeft,
  ChevronRight,
  PiggyBank,
  ArrowDownLeft,
  ArrowUpRight,
  TrendingUp,
  TrendingDown,
  ChevronRight as ChevronRightSmall,
} from 'lucide-react'
import type { Transaction } from '../types/finance'
import { useLanguage } from '../i18n/LanguageContext'
import {
  formatCompactTHB,
  formatDisplayYear,
  formatSignedTHB,
  formatTHB,
  getMonths,
  getShortMonths,
} from '../utils/format'

interface YearlySummaryProps {
  transactions: Transaction[]
  selectedYear: number
  onChangeYear: (year: number) => void
  onSelectMonth: (year: number, monthIndex: number) => void
}

interface MonthRow {
  monthIndex: number
  shortName: string
  fullName: string
  income: number
  expense: number
  net: number
  count: number
}

export function YearlySummary({
  transactions,
  selectedYear,
  onChangeYear,
  onSelectMonth,
}: YearlySummaryProps) {
  const { lang, t } = useLanguage()
  const months = getMonths(lang)
  const shortMonths = getShortMonths(lang)
  const displayYear = formatDisplayYear(selectedYear, lang)

  const { monthlyData, totalIncome, totalExpense, netSavings, activeMonths } = useMemo(() => {
    const rows: MonthRow[] = shortMonths.map((shortName, idx) => ({
      monthIndex: idx,
      shortName,
      fullName: months[idx],
      income: 0,
      expense: 0,
      net: 0,
      count: 0,
    }))

    const yearPrefix = `${selectedYear}-`
    for (const tx of transactions) {
      if (!tx.date.startsWith(yearPrefix)) continue
      const mIdx = Number(tx.date.slice(5, 7)) - 1
      if (mIdx < 0 || mIdx > 11) continue
      if (tx.type === 'income') rows[mIdx].income += tx.amount
      else rows[mIdx].expense += tx.amount
      rows[mIdx].count += 1
    }

    let inc = 0
    let exp = 0
    let nonEmpty = 0
    for (const r of rows) {
      r.income = Math.round(r.income * 100) / 100
      r.expense = Math.round(r.expense * 100) / 100
      r.net = Math.round((r.income - r.expense) * 100) / 100
      inc += r.income
      exp += r.expense
      if (r.count > 0) nonEmpty += 1
    }

    return {
      monthlyData: rows,
      totalIncome: inc,
      totalExpense: exp,
      netSavings: inc - exp,
      activeMonths: nonEmpty,
    }
  }, [transactions, selectedYear, months, shortMonths])

  const isPositive = netSavings >= 0
  const avgMonthlyNet = activeMonths > 0 ? netSavings / activeMonths : 0

  return (
    <div className="space-y-8">
      {/* Editorial Year Header */}
      <div className="flex flex-wrap items-end justify-between gap-4 pb-5 border-b border-[#E2E6DC]">
        <div>
          <p className="text-[11px] font-semibold uppercase tracking-[0.14em] text-[#7D8A80]">
            {t.yearly.eyebrow}
          </p>
          <h2 className="text-xl sm:text-2xl font-semibold text-[#1C241E] mt-1">
            {t.yearly.titlePrefix}{' '}
            <span className="font-num text-[#397D54]">{displayYear}</span>
          </h2>
          <p className="text-xs text-[#637066] mt-0.5">{t.yearly.subtitle}</p>
        </div>

        <div className="flex items-center gap-1 bg-[#EFF2E9] p-1 rounded-xl border border-[#E2E6DC]">
          <button
            type="button"
            onClick={() => onChangeYear(selectedYear - 1)}
            className="w-8 h-8 rounded-lg flex items-center justify-center text-[#4C5950] hover:bg-white hover:text-[#1C241E] active:scale-95 transition-all duration-150 cursor-pointer"
            aria-label={t.yearly.prevYear}
          >
            <ChevronLeft className="w-4 h-4" strokeWidth={1.5} />
          </button>
          <span className="px-3 text-sm font-semibold font-num text-[#1C241E]">
            {displayYear}
          </span>
          <button
            type="button"
            onClick={() => onChangeYear(selectedYear + 1)}
            className="w-8 h-8 rounded-lg flex items-center justify-center text-[#4C5950] hover:bg-white hover:text-[#1C241E] active:scale-95 transition-all duration-150 cursor-pointer"
            aria-label={t.yearly.nextYear}
          >
            <ChevronRight className="w-4 h-4" strokeWidth={1.5} />
          </button>
        </div>
      </div>

      {/* Asymmetric Bento Annual KPI Row (5 : 7 split) */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
        <div
          className={`lg:col-span-5 rounded-2xl border p-6 flex flex-col justify-between ${
            isPositive
              ? 'bg-[#397D54] text-[#F6F7F2] border-[#2E6644]'
              : 'bg-[#8E3631] text-[#F6F7F2] border-[#752B27]'
          }`}
        >
          <div className="flex items-center justify-between">
            <span className="text-[11px] font-medium uppercase tracking-wider text-[#DCE6D5]/90">
              {t.yearly.annualNet}
            </span>
            <span className="w-8 h-8 rounded-lg bg-[#F6F7F2]/12 border border-[#F6F7F2]/20 text-[#F6F7F2] flex items-center justify-center">
              <PiggyBank className="w-4 h-4" strokeWidth={1.5} />
            </span>
          </div>

          <p className="text-3xl sm:text-4xl font-semibold font-num tracking-tight my-4">
            {formatSignedTHB(netSavings)}
          </p>

          <div className="flex items-center justify-between text-xs text-[#DCE6D5]/90 pt-3.5 border-t border-dashed border-[#F6F7F2]/25">
            <span className="inline-flex items-center gap-1.5 font-num">
              {isPositive ? (
                <TrendingUp className="w-3.5 h-3.5" strokeWidth={1.5} />
              ) : (
                <TrendingDown className="w-3.5 h-3.5" strokeWidth={1.5} />
              )}
              {activeMonths > 0 ? t.yearly.recordedMonths(activeMonths) : t.yearly.noItems}
            </span>
            <span className="font-num">
              {t.yearly.avgPerMonthShort(formatSignedTHB(avgMonthlyNet))}
            </span>
          </div>
        </div>

        <div className="lg:col-span-7 grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div className="bg-white rounded-2xl border border-[#E2E6DC] p-6 flex flex-col justify-between">
            <div className="flex items-center justify-between">
              <span className="text-[11px] font-medium uppercase tracking-wider text-[#637066]">
                {t.yearly.annualIncome}
              </span>
              <span className="w-8 h-8 rounded-lg bg-[#EAF0E6] border border-[#D4E0CE] text-[#397D54] flex items-center justify-center">
                <ArrowDownLeft className="w-4 h-4" strokeWidth={1.5} />
              </span>
            </div>
            <div className="mt-5">
              <p className="text-2xl sm:text-3xl font-semibold font-num text-[#397D54] tracking-tight">
                {formatTHB(totalIncome)}
              </p>
              <p className="text-xs text-[#7D8A80] mt-2 font-num pt-3 border-t border-dashed border-[#E2E6DC]">
                {t.yearly.avgPerMonth(formatTHB(activeMonths > 0 ? totalIncome / activeMonths : 0))}
              </p>
            </div>
          </div>

          <div className="bg-[#EFF2E9] rounded-2xl border border-[#DCE1D6] p-6 flex flex-col justify-between">
            <div className="flex items-center justify-between">
              <span className="text-[11px] font-medium uppercase tracking-wider text-[#637066]">
                {t.yearly.annualExpense}
              </span>
              <span className="w-8 h-8 rounded-lg bg-[#F9ECEA] border border-[#E7CFCB] text-[#A8423B] flex items-center justify-center">
                <ArrowUpRight className="w-4 h-4" strokeWidth={1.5} />
              </span>
            </div>
            <div className="mt-5">
              <p className="text-2xl sm:text-3xl font-semibold font-num text-[#A8423B] tracking-tight">
                {formatTHB(totalExpense)}
              </p>
              <p className="text-xs text-[#7D8A80] mt-2 font-num pt-3 border-t border-dashed border-[#D6DDD0]">
                {t.yearly.avgPerMonth(formatTHB(activeMonths > 0 ? totalExpense / activeMonths : 0))}
              </p>
            </div>
          </div>
        </div>
      </div>

      {/* 12-Month Grouped Bar Chart */}
      <div className="bg-white rounded-2xl border border-[#E2E6DC] p-5 sm:p-6">
        <div className="flex flex-wrap items-center justify-between gap-2 mb-6">
          <div>
            <p className="text-[10px] font-semibold uppercase tracking-[0.12em] text-[#7D8A80]">
              {t.yearly.chartEyebrow}
            </p>
            <h3 className="text-base font-semibold text-[#1C241E] mt-0.5">
              {t.yearly.chartTitle}
            </h3>
          </div>
          <div className="flex items-center gap-4 text-xs font-medium text-[#637066]">
            <span className="inline-flex items-center gap-1.5">
              <span className="w-2.5 h-2.5 rounded-xs bg-[#397D54]" />
              {t.common.income}
            </span>
            <span className="inline-flex items-center gap-1.5">
              <span className="w-2.5 h-2.5 rounded-xs bg-[#C4635C]" />
              {t.common.expense}
            </span>
          </div>
        </div>

        <div className="h-72 sm:h-80 w-full">
          <ResponsiveContainer width="100%" height="100%">
            <BarChart
              data={monthlyData}
              margin={{ top: 8, right: 8, left: -12, bottom: 0 }}
              barGap={4}
            >
              <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#E2E6DC" />
              <XAxis
                dataKey="shortName"
                axisLine={false}
                tickLine={false}
                tick={{ fill: '#637066', fontSize: 12 }}
              />
              <YAxis
                axisLine={false}
                tickLine={false}
                tickFormatter={(v) => formatCompactTHB(Number(v))}
                tick={{ fill: '#7D8A80', fontSize: 11, fontFamily: 'IBM Plex Mono, monospace' }}
              />
              <Tooltip
                cursor={{ fill: '#EFF2E9', radius: 6 }}
                content={({ active, payload }) => {
                  if (!active || !payload || !payload.length) return null
                  const row = payload[0].payload as MonthRow
                  return (
                    <div className="bg-white rounded-xl border border-[#D4DCCE] p-3 text-xs space-y-1.5 min-w-[185px]">
                      <p className="font-semibold text-[#1C241E] border-b border-dashed border-[#DCE1D6] pb-1.5">
                        {row.fullName} {displayYear}
                      </p>
                      <div className="flex justify-between gap-4">
                        <span className="text-[#637066]">{t.common.income}</span>
                        <span className="font-semibold font-num text-[#397D54]">
                          {formatTHB(row.income)}
                        </span>
                      </div>
                      <div className="flex justify-between gap-4">
                        <span className="text-[#637066]">{t.common.expense}</span>
                        <span className="font-semibold font-num text-[#A8423B]">
                          {formatTHB(row.expense)}
                        </span>
                      </div>
                      <div className="flex justify-between gap-4 pt-1.5 border-t border-dashed border-[#DCE1D6]">
                        <span className="font-medium text-[#1C241E]">{t.common.net}</span>
                        <span
                          className={`font-semibold font-num ${
                            row.net >= 0 ? 'text-[#397D54]' : 'text-[#A8423B]'
                          }`}
                        >
                          {formatSignedTHB(row.net)}
                        </span>
                      </div>
                    </div>
                  )
                }}
              />
              <Bar
                dataKey="income"
                name={t.common.income}
                fill="#397D54"
                radius={[4, 4, 0, 0]}
                maxBarSize={18}
              />
              <Bar
                dataKey="expense"
                name={t.common.expense}
                fill="#C4635C"
                radius={[4, 4, 0, 0]}
                maxBarSize={18}
              />
            </BarChart>
          </ResponsiveContainer>
        </div>
      </div>

      {/* 12-Month Breakdown Ledger Table */}
      <div className="bg-white rounded-2xl border border-[#E2E6DC] overflow-hidden">
        <div className="px-5 sm:px-6 py-4 border-b border-[#E2E6DC]">
          <p className="text-[10px] font-semibold uppercase tracking-[0.12em] text-[#7D8A80]">
            {t.yearly.tableEyebrow}
          </p>
          <h3 className="text-base font-semibold text-[#1C241E] mt-0.5">{t.yearly.tableTitle}</h3>
          <p className="text-xs text-[#637066] mt-0.5">{t.yearly.tableSubtitle}</p>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="bg-[#EFF2E9] text-[11px] font-medium text-[#637066] border-b border-[#E2E6DC]">
                <th className="py-3 px-5">{t.yearly.colMonth}</th>
                <th className="py-3 px-3 text-right">{t.yearly.colIncome}</th>
                <th className="py-3 px-3 text-right">{t.yearly.colExpense}</th>
                <th className="py-3 px-4 text-right">{t.yearly.colNet}</th>
                <th className="py-3 pr-4 w-8" />
              </tr>
            </thead>
            <tbody className="divide-y divide-dashed divide-[#E2E6DC] text-sm">
              {monthlyData.map((row) => {
                const hasData = row.count > 0
                return (
                  <tr
                    key={row.monthIndex}
                    onClick={() => onSelectMonth(selectedYear, row.monthIndex)}
                    className={`transition-colors cursor-pointer ${
                      hasData ? 'hover:bg-[#F6F7F2]' : 'opacity-55 hover:opacity-100 hover:bg-[#F6F7F2]'
                    }`}
                  >
                    <td className="py-3.5 px-5">
                      <span className="font-medium text-[#1C241E]">{row.fullName}</span>
                      {hasData && (
                        <span className="ml-2 text-[11px] text-[#7D8A80] font-num hidden sm:inline">
                          ({row.count})
                        </span>
                      )}
                    </td>
                    <td className="py-3.5 px-3 text-right font-num text-[#397D54] font-medium">
                      {row.income > 0 ? formatTHB(row.income) : '—'}
                    </td>
                    <td className="py-3.5 px-3 text-right font-num text-[#A8423B] font-medium">
                      {row.expense > 0 ? formatTHB(row.expense) : '—'}
                    </td>
                    <td className="py-3.5 px-4 text-right">
                      {hasData ? (
                        <span
                          className={`inline-flex items-center px-2.5 py-0.5 rounded-md text-xs font-semibold font-num border ${
                            row.net >= 0
                              ? 'bg-[#DCE6D5]/70 text-[#2E6644] border-[#C6D5BC]'
                              : 'bg-[#F9ECEA] text-[#923832] border-[#E7CFCB]'
                          }`}
                        >
                          {formatSignedTHB(row.net)}
                        </span>
                      ) : (
                        <span className="text-xs text-[#8A968D] font-num">—</span>
                      )}
                    </td>
                    <td className="py-3.5 pr-4 text-right text-[#7D8A80]">
                      <ChevronRightSmall className="w-4 h-4 inline-block" strokeWidth={1.5} />
                    </td>
                  </tr>
                )
              })}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  )
}
