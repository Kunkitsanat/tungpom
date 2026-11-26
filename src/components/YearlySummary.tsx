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
  ChevronRightCircle,
} from 'lucide-react'
import type { Transaction } from '../types/finance'
import {
  THAI_MONTHS,
  THAI_SHORT_MONTHS,
  formatCompactTHB,
  formatSignedTHB,
  formatTHB,
  toBuddhistYear,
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
  const { monthlyData, totalIncome, totalExpense, netSavings, activeMonths } = useMemo(() => {
    const rows: MonthRow[] = THAI_SHORT_MONTHS.map((shortName, idx) => ({
      monthIndex: idx,
      shortName,
      fullName: THAI_MONTHS[idx],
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
  }, [transactions, selectedYear])

  const isPositive = netSavings >= 0
  const savingsRate = totalIncome > 0 ? (netSavings / totalIncome) * 100 : 0
  const avgMonthlyNet = activeMonths > 0 ? netSavings / activeMonths : 0

  return (
    <div className="space-y-5">
      {/* Year Selector Bar */}
      <div className="flex items-center justify-between bg-white rounded-2xl border border-emerald-100/90 px-4 py-3 shadow-2xs">
        <div>
          <h2 className="text-base sm:text-lg font-semibold text-[#112A22]">
            สรุปภาพรวมรายปี พ.ศ. {toBuddhistYear(selectedYear)}
          </h2>
          <p className="text-xs text-[#5A756A]">
            เปรียบเทียบรายรับ-รายจ่าย และเงินออมสุทธิทั้ง 12 เดือน
          </p>
        </div>

        <div className="flex items-center gap-1 bg-[#EEF7F2] p-1 rounded-xl border border-emerald-100">
          <button
            type="button"
            onClick={() => onChangeYear(selectedYear - 1)}
            className="w-8 h-8 rounded-lg flex items-center justify-center text-[#456357] hover:bg-white hover:text-emerald-800 transition-colors cursor-pointer"
            aria-label="ปีก่อนหน้า"
          >
            <ChevronLeft className="w-4 h-4" />
          </button>
          <span className="px-2.5 text-sm font-bold tabular-nums text-emerald-900">
            {toBuddhistYear(selectedYear)}
          </span>
          <button
            type="button"
            onClick={() => onChangeYear(selectedYear + 1)}
            className="w-8 h-8 rounded-lg flex items-center justify-center text-[#456357] hover:bg-white hover:text-emerald-800 transition-colors cursor-pointer"
            aria-label="ปีถัดไป"
          >
            <ChevronRight className="w-4 h-4" />
          </button>
        </div>
      </div>

      {/* Annual KPI Summary Cards */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        {/* Annual Income */}
        <div className="bg-white rounded-3xl border border-emerald-100/90 p-5 shadow-xs">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold text-[#547266]">รายรับรวมทั้งปี</span>
            <span className="w-9 h-9 rounded-2xl bg-emerald-100 text-emerald-700 flex items-center justify-center">
              <ArrowDownLeft className="w-4 h-4" />
            </span>
          </div>
          <p className="text-2xl font-bold tabular-nums text-emerald-700 mt-3">
            {formatTHB(totalIncome)}
          </p>
          <p className="text-xs text-[#6A867A] mt-1 tabular-nums">
            เฉลี่ย {formatTHB(activeMonths > 0 ? totalIncome / activeMonths : 0)} / เดือน
          </p>
        </div>

        {/* Annual Expense */}
        <div className="bg-white rounded-3xl border border-emerald-100/90 p-5 shadow-xs">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold text-[#547266]">รายจ่ายรวมทั้งปี</span>
            <span className="w-9 h-9 rounded-2xl bg-rose-100 text-rose-600 flex items-center justify-center">
              <ArrowUpRight className="w-4 h-4" />
            </span>
          </div>
          <p className="text-2xl font-bold tabular-nums text-rose-600 mt-3">
            {formatTHB(totalExpense)}
          </p>
          <p className="text-xs text-[#6A867A] mt-1 tabular-nums">
            เฉลี่ย {formatTHB(activeMonths > 0 ? totalExpense / activeMonths : 0)} / เดือน
          </p>
        </div>

        {/* Annual Net Savings */}
        <div
          className={`rounded-3xl border p-5 shadow-sm ${
            isPositive
              ? 'bg-gradient-to-br from-emerald-500 to-teal-600 text-white border-emerald-400/50 shadow-emerald-600/15'
              : 'bg-gradient-to-br from-rose-500 to-rose-600 text-white border-rose-400/50 shadow-rose-600/15'
          }`}
        >
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold text-white/90">เงินออมสุทธิทั้งปี</span>
            <span className="w-9 h-9 rounded-2xl bg-white/20 text-white flex items-center justify-center">
              <PiggyBank className="w-4 h-4" />
            </span>
          </div>
          <p className="text-2xl font-bold tabular-nums mt-3">
            {formatSignedTHB(netSavings)}
          </p>
          <div className="flex items-center justify-between text-xs text-white/90 mt-1">
            <span className="inline-flex items-center gap-1">
              {isPositive ? (
                <TrendingUp className="w-3.5 h-3.5" />
              ) : (
                <TrendingDown className="w-3.5 h-3.5" />
              )}
              {totalIncome > 0 ? `อัตราออม ${savingsRate.toFixed(1)}%` : 'ยังไม่มีรายรับ'}
            </span>
            <span className="tabular-nums">เฉลี่ย {formatSignedTHB(avgMonthlyNet)}/ด.</span>
          </div>
        </div>
      </div>

      {/* 12-Month Grouped Bar Chart */}
      <div className="bg-white rounded-3xl border border-emerald-100/90 shadow-xs p-5">
        <div className="flex flex-wrap items-center justify-between gap-2 mb-5">
          <div>
            <h3 className="text-base font-semibold text-[#112A22]">
              กราฟเปรียบเทียบรายรับ - รายจ่าย 12 เดือน
            </h3>
            <p className="text-xs text-[#5A756A]">
              แตะแท่งกราฟหรือตารางด้านล่างเพื่อดูรายละเอียดรายเดือน
            </p>
          </div>
          <div className="flex items-center gap-4 text-xs font-medium text-[#476458]">
            <span className="inline-flex items-center gap-1.5">
              <span className="w-3 h-3 rounded-xs bg-emerald-500" />
              รายรับ
            </span>
            <span className="inline-flex items-center gap-1.5">
              <span className="w-3 h-3 rounded-xs bg-rose-400" />
              รายจ่าย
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
              <CartesianGrid strokeDasharray="4 4" vertical={false} stroke="#E4F2EB" />
              <XAxis
                dataKey="shortName"
                axisLine={false}
                tickLine={false}
                tick={{ fill: '#547266', fontSize: 12 }}
              />
              <YAxis
                axisLine={false}
                tickLine={false}
                tickFormatter={(v) => formatCompactTHB(Number(v))}
                tick={{ fill: '#6A867A', fontSize: 11 }}
              />
              <Tooltip
                cursor={{ fill: '#ECFDF5', radius: 8 }}
                content={({ active, payload }) => {
                  if (!active || !payload || !payload.length) return null
                  const row = payload[0].payload as MonthRow
                  return (
                    <div className="bg-white rounded-2xl border border-emerald-200 shadow-lg p-3 text-xs space-y-1.5 min-w-[175px]">
                      <p className="font-semibold text-[#112A22] border-b border-emerald-100 pb-1">
                        {row.fullName} {toBuddhistYear(selectedYear)}
                      </p>
                      <div className="flex justify-between gap-4">
                        <span className="text-[#5A756A]">รายรับ</span>
                        <span className="font-bold tabular-nums text-emerald-600">
                          {formatTHB(row.income)}
                        </span>
                      </div>
                      <div className="flex justify-between gap-4">
                        <span className="text-[#5A756A]">รายจ่าย</span>
                        <span className="font-bold tabular-nums text-rose-500">
                          {formatTHB(row.expense)}
                        </span>
                      </div>
                      <div className="flex justify-between gap-4 pt-1 border-t border-emerald-100">
                        <span className="font-medium text-[#112A22]">สุทธิ</span>
                        <span
                          className={`font-bold tabular-nums ${
                            row.net >= 0 ? 'text-emerald-700' : 'text-rose-600'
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
                name="รายรับ"
                fill="#10B981"
                radius={[6, 6, 0, 0]}
                maxBarSize={20}
              />
              <Bar
                dataKey="expense"
                name="รายจ่าย"
                fill="#FB7185"
                radius={[6, 6, 0, 0]}
                maxBarSize={20}
              />
            </BarChart>
          </ResponsiveContainer>
        </div>
      </div>

      {/* 12-Month Breakdown Table */}
      <div className="bg-white rounded-3xl border border-emerald-100/90 shadow-xs overflow-hidden">
        <div className="px-5 py-4 border-b border-emerald-100">
          <h3 className="text-base font-semibold text-[#112A22]">รายละเอียดแยกตามเดือน</h3>
          <p className="text-xs text-[#5A756A]">คลิกแต่ละเดือนเพื่อเปิดดูหน้าสรุปรายเดือน</p>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="bg-[#F4FBF7] text-[11px] font-semibold text-[#547266] border-b border-emerald-100">
                <th className="py-3 px-4">เดือน</th>
                <th className="py-3 px-3 text-right">รายรับ</th>
                <th className="py-3 px-3 text-right">รายจ่าย</th>
                <th className="py-3 px-4 text-right">คงเหลือสุทธิ</th>
                <th className="py-3 pr-4 w-8" />
              </tr>
            </thead>
            <tbody className="divide-y divide-emerald-50 text-sm">
              {monthlyData.map((row) => {
                const hasData = row.count > 0
                return (
                  <tr
                    key={row.monthIndex}
                    onClick={() => onSelectMonth(selectedYear, row.monthIndex)}
                    className={`transition-colors cursor-pointer ${
                      hasData ? 'hover:bg-[#F2FAF6]' : 'opacity-60 hover:opacity-100 hover:bg-[#F8FCFA]'
                    }`}
                  >
                    <td className="py-3 px-4">
                      <span className="font-semibold text-[#112A22]">{row.fullName}</span>
                      {hasData && (
                        <span className="ml-2 text-[11px] text-[#6A867A] hidden sm:inline">
                          ({row.count} รายการ)
                        </span>
                      )}
                    </td>
                    <td className="py-3 px-3 text-right tabular-nums text-emerald-700 font-medium">
                      {row.income > 0 ? formatTHB(row.income) : '-'}
                    </td>
                    <td className="py-3 px-3 text-right tabular-nums text-rose-500 font-medium">
                      {row.expense > 0 ? formatTHB(row.expense) : '-'}
                    </td>
                    <td className="py-3 px-4 text-right">
                      {hasData ? (
                        <span
                          className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-bold tabular-nums ${
                            row.net >= 0
                              ? 'bg-emerald-50 text-emerald-700'
                              : 'bg-rose-50 text-rose-600'
                          }`}
                        >
                          {formatSignedTHB(row.net)}
                        </span>
                      ) : (
                        <span className="text-xs text-slate-400">-</span>
                      )}
                    </td>
                    <td className="py-3 pr-4 text-right text-emerald-500">
                      <ChevronRightCircle className="w-4 h-4 inline-block opacity-60" />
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
