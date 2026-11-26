import type { CategoryDef, CategoryId, TransactionType } from '../types/finance'

export const CATEGORIES: CategoryDef[] = [
  // Expense categories
  {
    id: 'food',
    label: 'อาหาร',
    type: 'expense',
    color: '#10B981',
    bgClass: 'bg-emerald-100',
    textClass: 'text-emerald-700',
    iconName: 'Utensils',
  },
  {
    id: 'transport',
    label: 'เดินทาง',
    type: 'expense',
    color: '#0EA5E9',
    bgClass: 'bg-sky-100',
    textClass: 'text-sky-700',
    iconName: 'Car',
  },
  {
    id: 'shopping',
    label: 'ช้อปปิ้ง',
    type: 'expense',
    color: '#F59E0B',
    bgClass: 'bg-amber-100',
    textClass: 'text-amber-700',
    iconName: 'ShoppingBag',
  },
  {
    id: 'bills',
    label: 'บิล/ค่าน้ำไฟ',
    type: 'expense',
    color: '#8B5CF6',
    bgClass: 'bg-violet-100',
    textClass: 'text-violet-700',
    iconName: 'Zap',
  },
  {
    id: 'health',
    label: 'สุขภาพ',
    type: 'expense',
    color: '#F43F5E',
    bgClass: 'bg-rose-100',
    textClass: 'text-rose-700',
    iconName: 'HeartPulse',
  },
  {
    id: 'entertainment',
    label: 'บันเทิง',
    type: 'expense',
    color: '#EC4899',
    bgClass: 'bg-pink-100',
    textClass: 'text-pink-700',
    iconName: 'Film',
  },
  {
    id: 'other_expense',
    label: 'อื่นๆ',
    type: 'expense',
    color: '#64748B',
    bgClass: 'bg-slate-100',
    textClass: 'text-slate-700',
    iconName: 'MoreHorizontal',
  },

  // Income categories
  {
    id: 'salary',
    label: 'เงินเดือน',
    type: 'income',
    color: '#059669',
    bgClass: 'bg-emerald-100',
    textClass: 'text-emerald-800',
    iconName: 'Wallet',
  },
  {
    id: 'side_income',
    label: 'รายได้เสริม',
    type: 'income',
    color: '#14B8A6',
    bgClass: 'bg-teal-100',
    textClass: 'text-teal-700',
    iconName: 'Briefcase',
  },
  {
    id: 'bonus',
    label: 'โบนัส/รางวัล',
    type: 'income',
    color: '#84CC16',
    bgClass: 'bg-lime-100',
    textClass: 'text-lime-700',
    iconName: 'Gift',
  },
  {
    id: 'investment',
    label: 'ดอกเบี้ย/ปันผล',
    type: 'income',
    color: '#06B6D4',
    bgClass: 'bg-cyan-100',
    textClass: 'text-cyan-700',
    iconName: 'TrendingUp',
  },
  {
    id: 'other_income',
    label: 'รายรับอื่นๆ',
    type: 'income',
    color: '#34D399',
    bgClass: 'bg-green-100',
    textClass: 'text-green-700',
    iconName: 'PlusCircle',
  },
]

export const CATEGORY_MAP: Record<CategoryId, CategoryDef> = CATEGORIES.reduce(
  (acc, cat) => {
    acc[cat.id] = cat
    return acc
  },
  {} as Record<CategoryId, CategoryDef>,
)

export function getCategoriesByType(type: TransactionType): CategoryDef[] {
  return CATEGORIES.filter((c) => c.type === type)
}
