import { useMemo, useState } from 'react'
import { PieChart, Pie, Cell, ResponsiveContainer, Tooltip } from 'recharts'
import { PieChart as PieChartIcon } from 'lucide-react'
import type { Transaction, TransactionType } from '../types/finance'
import { CATEGORY_MAP } from '../constants/categories'
import { formatTHB } from '../utils/format'
import { CategoryIcon } from './CategoryIcon'

interface CategoryDonutChartProps {
  transactions: Transaction[]
}

interface SliceDatum {
  categoryId: Transaction['categoryId']
  name: string
  value: number
  percent: number
  color: string
  count: number
}

export function CategoryDonutChart({ transactions }: CategoryDonutChartProps) {
  const [chartType, setChartType] = useState<TransactionType>('expense')
  const [activeIndex, setActiveIndex] = useState<number | null>(null)

  const { slices, total } = useMemo(() => {
    const filtered = transactions.filter((t) => t.type === chartType)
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
          name: cat?.label ?? 'อื่นๆ',
          value: Math.round(info.sum * 100) / 100,
          percent: grandTotal > 0 ? (info.sum / grandTotal) * 100 : 0,
          color: cat?.color ?? '#94A3B8',
          count: info.count,
        }
      })
      .sort((a, b) => b.value - a.value)

    return { slices: items, total: grandTotal }
  }, [transactions, chartType])

  const activeSlice = activeIndex !== null ? slices[activeIndex] : null

  return (
    <div className="bg-white rounded-3xl border border-emerald-100/90 shadow-xs p-5">
      <div className="flex flex-wrap items-center justify-between gap-2 mb-4">
        <div>
          <h3 className="text-base font-semibold text-[#112A22]">สัดส่วนตามหมวดหมู่</h3>
          <p className="text-xs text-[#5A756A]">
            เปอร์เซ็นต์{chartType === 'expense' ? 'การใช้จ่าย' : 'รายรับ'}ในเดือนที่เลือก
          </p>
        </div>

        <div className="inline-flex p-1 rounded-xl bg-[#EEF7F2] border border-emerald-100">
          <button
            type="button"
            onClick={() => {
              setChartType('expense')
              setActiveIndex(null)
            }}
            className={`px-3 py-1 rounded-lg text-xs font-semibold transition-all cursor-pointer ${
              chartType === 'expense'
                ? 'bg-white text-rose-600 shadow-xs'
                : 'text-[#5A756A] hover:text-[#112A22]'
            }`}
          >
            รายจ่าย
          </button>
          <button
            type="button"
            onClick={() => {
              setChartType('income')
              setActiveIndex(null)
            }}
            className={`px-3 py-1 rounded-lg text-xs font-semibold transition-all cursor-pointer ${
              chartType === 'income'
                ? 'bg-white text-emerald-700 shadow-xs'
                : 'text-[#5A756A] hover:text-[#112A22]'
            }`}
          >
            รายรับ
          </button>
        </div>
      </div>

      {slices.length === 0 ? (
        <div className="py-12 flex flex-col items-center justify-center text-center">
          <div className="w-14 h-14 rounded-2xl bg-[#EEF7F2] text-emerald-600 flex items-center justify-center mb-3">
            <PieChartIcon className="w-7 h-7 opacity-75" />
          </div>
          <p className="text-sm font-medium text-[#355347]">
            ยังไม่มีรายการ{chartType === 'expense' ? 'รายจ่าย' : 'รายรับ'}ในเดือนนี้
          </p>
          <p className="text-xs text-[#6B877B] mt-1">
            เพิ่มรายการใหม่เพื่อดูสัดส่วนกราฟวงกลมแยกตามหมวดหมู่
          </p>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-12 gap-5 items-center">
          {/* Donut Chart */}
          <div className="md:col-span-5 relative h-56 flex items-center justify-center">
            <ResponsiveContainer width="100%" height="100%">
              <PieChart>
                <Pie
                  data={slices}
                  dataKey="value"
                  nameKey="name"
                  cx="50%"
                  cy="50%"
                  innerRadius="62%"
                  outerRadius="86%"
                  paddingAngle={slices.length > 1 ? 3 : 0}
                  cornerRadius={6}
                  stroke="none"
                  onMouseEnter={(_, idx) => setActiveIndex(idx)}
                  onMouseLeave={() => setActiveIndex(null)}
                >
                  {slices.map((entry, idx) => (
                    <Cell
                      key={entry.categoryId}
                      fill={entry.color}
                      opacity={activeIndex === null || activeIndex === idx ? 1 : 0.45}
                      style={{ cursor: 'pointer', transition: 'opacity 180ms ease' }}
                    />
                  ))}
                </Pie>
                <Tooltip
                  formatter={(value: number, name: string) => [formatTHB(value), name]}
                  contentStyle={{
                    borderRadius: '14px',
                    border: '1px solid #D1FAE5',
                    boxShadow: '0 10px 25px -5px rgba(6, 78, 59, 0.12)',
                    fontSize: '12px',
                    padding: '8px 12px',
                  }}
                />
              </PieChart>
            </ResponsiveContainer>

            {/* Center label */}
            <div className="absolute inset-0 flex flex-col items-center justify-center pointer-events-none px-8 text-center">
              <span className="text-[11px] font-medium text-[#5A756A] truncate max-w-full">
                {activeSlice ? activeSlice.name : chartType === 'expense' ? 'รายจ่ายรวม' : 'รายรับรวม'}
              </span>
              <span className="text-lg font-bold tabular-nums text-[#112A22] mt-0.5">
                {formatTHB(activeSlice ? activeSlice.value : total)}
              </span>
              {activeSlice && (
                <span className="text-xs font-semibold text-emerald-700 mt-0.5 tabular-nums">
                  {activeSlice.percent.toFixed(1)}%
                </span>
              )}
            </div>
          </div>

          {/* Ranked Category Breakdown */}
          <div className="md:col-span-7 space-y-2.5">
            {slices.map((slice, idx) => {
              const cat = CATEGORY_MAP[slice.categoryId]
              const isHighlighted = activeIndex === idx
              return (
                <div
                  key={slice.categoryId}
                  onMouseEnter={() => setActiveIndex(idx)}
                  onMouseLeave={() => setActiveIndex(null)}
                  className={`p-2.5 rounded-2xl transition-colors ${
                    isHighlighted ? 'bg-[#F0FAF5]' : 'hover:bg-[#F7FCF9]'
                  }`}
                >
                  <div className="flex items-center justify-between gap-2 mb-1.5">
                    <div className="flex items-center gap-2.5 min-w-0">
                      <span
                        className={`w-8 h-8 rounded-xl flex items-center justify-center shrink-0 ${cat?.bgClass ?? 'bg-slate-100'} ${cat?.textClass ?? 'text-slate-600'}`}
                      >
                        <CategoryIcon name={cat?.iconName ?? 'MoreHorizontal'} className="w-4 h-4" />
                      </span>
                      <div className="min-w-0">
                        <p className="text-sm font-semibold text-[#112A22] truncate">
                          {slice.name}
                        </p>
                        <p className="text-[11px] text-[#6A867A]">{slice.count} รายการ</p>
                      </div>
                    </div>

                    <div className="text-right shrink-0">
                      <p className="text-sm font-bold tabular-nums text-[#112A22]">
                        {formatTHB(slice.value)}
                      </p>
                      <p className="text-xs font-semibold tabular-nums" style={{ color: slice.color }}>
                        {slice.percent.toFixed(1)}%
                      </p>
                    </div>
                  </div>

                  {/* Progress bar */}
                  <div className="h-1.5 w-full rounded-full bg-emerald-50 overflow-hidden">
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
