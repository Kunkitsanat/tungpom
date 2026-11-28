import { useMemo, useState } from 'react'
import { PieChart, Pie, Cell, ResponsiveContainer, Tooltip } from 'recharts'
import { PieChart as PieChartIcon } from 'lucide-react'
import type { Transaction, TransactionType } from '../types/finance'
import { CATEGORY_MAP } from '../constants/categories'
import { useLanguage } from '../i18n/LanguageContext'
import { formatTHB } from '../utils/format'
import { CategoryIcon } from './CategoryIcon'

interface CategoryDonutChartProps {
  transactions: Transaction[]
  compact?: boolean
}

interface SliceDatum {
  categoryId: Transaction['categoryId']
  name: string
  value: number
  percent: number
  color: string
  count: number
}

export function CategoryDonutChart({ transactions, compact = false }: CategoryDonutChartProps) {
  const { t, getCategoryLabel } = useLanguage()
  const [chartType, setChartType] = useState<TransactionType>('expense')
  const [activeIndex, setActiveIndex] = useState<number | null>(null)

  const { slices, total } = useMemo(() => {
    const filtered = transactions.filter((tx) => tx.type === chartType)
    const totals = new Map<Transaction['categoryId'], { sum: number; count: number }>()
    let grandTotal = 0

    for (const tx of filtered) {
      grandTotal += tx.amount
      const prev = totals.get(tx.categoryId) ?? { sum: 0, count: 0 }
      totals.set(tx.categoryId, { sum: prev.sum + tx.amount, count: prev.count + 1 })
    }

    const items: SliceDatum[] = Array.from(totals.entries())
      .map(([catId, info]) => {
        const cat = CATEGORY_MAP[catId]
        return {
          categoryId: catId,
          name: getCategoryLabel(catId),
          value: Math.round(info.sum * 100) / 100,
          percent: grandTotal > 0 ? (info.sum / grandTotal) * 100 : 0,
          color: cat?.color ?? '#637066',
          count: info.count,
        }
      })
      .sort((a, b) => b.value - a.value)

    return { slices: items, total: grandTotal }
  }, [transactions, chartType, getCategoryLabel])

  const activeSlice = activeIndex !== null ? slices[activeIndex] : null

  return (
    <div className="bg-white rounded-2xl border border-[#E2E6DC] p-5 sm:p-6">
      <div className="flex flex-wrap items-center justify-between gap-2 mb-5">
        <div>
          <p className="text-[10px] font-semibold uppercase tracking-[0.12em] text-[#7D8A80]">
            {t.donut.eyebrow}
          </p>
          <h3 className="text-base font-semibold text-[#1C241E] mt-0.5">{t.donut.title}</h3>
        </div>

        <div className="inline-flex p-0.5 rounded-xl bg-[#EFF2E9] border border-[#E2E6DC]">
          <button
            type="button"
            onClick={() => {
              setChartType('expense')
              setActiveIndex(null)
            }}
            className={`px-3 py-1 rounded-lg text-xs font-medium border active:scale-95 transition-all duration-150 cursor-pointer ${
              chartType === 'expense'
                ? 'bg-white text-[#A8423B] border-[#D5DDD0]'
                : 'border-transparent text-[#637066] hover:text-[#1C241E]'
            }`}
          >
            {t.common.expense}
          </button>
          <button
            type="button"
            onClick={() => {
              setChartType('income')
              setActiveIndex(null)
            }}
            className={`px-3 py-1 rounded-lg text-xs font-medium border active:scale-95 transition-all duration-150 cursor-pointer ${
              chartType === 'income'
                ? 'bg-white text-[#397D54] border-[#D5DDD0]'
                : 'border-transparent text-[#637066] hover:text-[#1C241E]'
            }`}
          >
            {t.common.income}
          </button>
        </div>
      </div>

      {slices.length === 0 ? (
        <div className="py-12 flex flex-col items-center justify-center text-center border border-dashed border-[#D6DDD0] rounded-xl bg-[#F6F7F2]/60">
          <div className="w-11 h-11 rounded-xl bg-[#EFF2E9] border border-[#E2E6DC] text-[#397D54] flex items-center justify-center mb-3">
            <PieChartIcon className="w-5 h-5" strokeWidth={1.5} />
          </div>
          <p className="text-sm font-medium text-[#1C241E]">
            {chartType === 'expense' ? t.donut.emptyExpense : t.donut.emptyIncome}
          </p>
          <p className="text-xs text-[#637066] mt-1">{t.donut.emptyHint}</p>
        </div>
      ) : (
        <div
          className={
            compact
              ? 'space-y-5'
              : 'grid grid-cols-1 md:grid-cols-12 gap-6 items-center'
          }
        >
          {/* Donut Chart */}
          <div
            className={`${
              compact ? 'h-52' : 'md:col-span-5 h-56'
            } relative flex items-center justify-center`}
          >
            <ResponsiveContainer width="100%" height="100%">
              <PieChart>
                <Pie
                  data={slices}
                  dataKey="value"
                  nameKey="name"
                  cx="50%"
                  cy="50%"
                  innerRadius="66%"
                  outerRadius="88%"
                  paddingAngle={slices.length > 1 ? 2.5 : 0}
                  cornerRadius={4}
                  stroke="#FFFFFF"
                  strokeWidth={2}
                  onMouseEnter={(_, idx) => setActiveIndex(idx)}
                  onMouseLeave={() => setActiveIndex(null)}
                >
                  {slices.map((entry, idx) => (
                    <Cell
                      key={entry.categoryId}
                      fill={entry.color}
                      opacity={activeIndex === null || activeIndex === idx ? 1 : 0.35}
                      style={{ cursor: 'pointer', transition: 'opacity 160ms ease' }}
                    />
                  ))}
                </Pie>
                <Tooltip
                  formatter={(value: number, name: string) => [formatTHB(value), name]}
                  contentStyle={{
                    borderRadius: '12px',
                    border: '1px solid #D5DDD0',
                    backgroundColor: '#FFFFFF',
                    boxShadow: 'none',
                    fontSize: '12px',
                    fontFamily: 'IBM Plex Mono, monospace',
                    padding: '8px 12px',
                  }}
                />
              </PieChart>
            </ResponsiveContainer>

            {/* Center label */}
            <div className="absolute inset-0 flex flex-col items-center justify-center pointer-events-none px-10 text-center">
              <span className="text-[11px] font-medium text-[#637066] truncate max-w-full">
                {activeSlice
                  ? activeSlice.name
                  : chartType === 'expense'
                    ? t.donut.totalExpense
                    : t.donut.totalIncome}
              </span>
              <span className="text-base sm:text-lg font-semibold font-num text-[#1C241E] mt-0.5">
                {formatTHB(activeSlice ? activeSlice.value : total)}
              </span>
              {activeSlice && (
                <span className="text-[11px] font-semibold font-num text-[#397D54] mt-0.5">
                  {activeSlice.percent.toFixed(1)}%
                </span>
              )}
            </div>
          </div>

          {/* Ranked Category Breakdown */}
          <div
            className={`${
              compact ? '' : 'md:col-span-7'
            } divide-y divide-dashed divide-[#E2E6DC] border-t border-dashed border-[#E2E6DC]`}
          >
            {slices.map((slice, idx) => {
              const cat = CATEGORY_MAP[slice.categoryId]
              const isHighlighted = activeIndex === idx
              return (
                <div
                  key={slice.categoryId}
                  onMouseEnter={() => setActiveIndex(idx)}
                  onMouseLeave={() => setActiveIndex(null)}
                  className={`py-3 px-2 -mx-2 rounded-lg transition-colors ${
                    isHighlighted ? 'bg-[#F6F7F2]' : 'hover:bg-[#F6F7F2]/70'
                  }`}
                >
                  <div className="flex items-center justify-between gap-2 mb-2">
                    <div className="flex items-center gap-2.5 min-w-0">
                      <span
                        className={`w-7 h-7 rounded-lg flex items-center justify-center shrink-0 border border-black/5 ${cat?.bgClass ?? 'bg-[#EFF2E9]'} ${cat?.textClass ?? 'text-[#4F5B52]'}`}
                      >
                        <CategoryIcon name={cat?.iconName ?? 'MoreHorizontal'} className="w-3.5 h-3.5" />
                      </span>
                      <div className="min-w-0">
                        <p className="text-xs sm:text-sm font-medium text-[#1C241E] truncate">
                          {slice.name}
                        </p>
                        <p className="text-[10px] text-[#7D8A80] font-num">
                          {t.common.itemsCount(slice.count)}
                        </p>
                      </div>
                    </div>

                    <div className="text-right shrink-0">
                      <p className="text-xs sm:text-sm font-semibold font-num text-[#1C241E]">
                        {formatTHB(slice.value)}
                      </p>
                      <p
                        className="text-[11px] font-medium font-num"
                        style={{ color: slice.color }}
                      >
                        {slice.percent.toFixed(1)}%
                      </p>
                    </div>
                  </div>

                  {/* Minimal Hairline Bar */}
                  <div className="h-1 w-full rounded-full bg-[#EFF2E9] overflow-hidden">
                    <div
                      className="h-full rounded-full transition-all duration-300"
                      style={{
                        width: `${Math.max(slice.percent, 2)}%`,
                        backgroundColor: slice.color,
                      }}
                    />
                  </div>
                </div>
              )
            })}
          </div>
        </div>
      )}
    </div>
  )
}
