import type { CategoryDef, CategoryId, TransactionType } from '../types/finance'

export const CATEGORIES: CategoryDef[] = [
  // Expense categories — Muted botanical & mineral stationery palette
  {
    id: 'food',
    label: 'อาหาร',
    type: 'expense',
    color: '#397D54',
    bgClass: 'bg-[#EAF0E6]',
    textClass: 'text-[#397D54]',
    iconName: 'Utensils',
  },
  {
    id: 'transport',
    label: 'เดินทาง',
    type: 'expense',
    color: '#4A6B7C',
    bgClass: 'bg-[#EBF0F2]',
    textClass: 'text-[#3B5968]',
    iconName: 'Car',
  },
  {
    id: 'shopping',
    label: 'ช้อปปิ้ง',
    type: 'expense',
    color: '#A67C37',
    bgClass: 'bg-[#F5EFE2]',
    textClass: 'text-[#8A6427]',
    iconName: 'ShoppingBag',
  },
  {
    id: 'bills',
    label: 'บิล/ค่าน้ำไฟ',
    type: 'expense',
    color: '#6B5E7B',
    bgClass: 'bg-[#F0EDF3]',
    textClass: 'text-[#5A4E69]',
    iconName: 'Zap',
  },
  {
    id: 'health',
    label: 'สุขภาพ',
    type: 'expense',
    color: '#A8423B',
    bgClass: 'bg-[#F7EAE8]',
    textClass: 'text-[#923832]',
    iconName: 'HeartPulse',
  },
  {
    id: 'entertainment',
    label: 'บันเทิง',
    type: 'expense',
    color: '#8C635A',
    bgClass: 'bg-[#F3ECEA]',
    textClass: 'text-[#755149]',
    iconName: 'Film',
  },
  {
    id: 'other_expense',
    label: 'อื่นๆ',
    type: 'expense',
    color: '#637066',
    bgClass: 'bg-[#ECEFE9]',
    textClass: 'text-[#4F5B52]',
    iconName: 'MoreHorizontal',
  },

  // Income categories — Layered matcha & herbal sage tones
  {
    id: 'salary',
    label: 'เงินเดือน',
    type: 'income',
    color: '#397D54',
    bgClass: 'bg-[#DCE6D5]',
    textClass: 'text-[#2E6644]',
    iconName: 'Wallet',
  },
  {
    id: 'side_income',
    label: 'รายได้เสริม',
    type: 'income',
    color: '#3F6E58',
    bgClass: 'bg-[#E6EFEA]',
    textClass: 'text-[#2E5442]',
    iconName: 'Briefcase',
  },
  {
    id: 'bonus',
    label: 'โบนัส/รางวัล',
    type: 'income',
    color: '#6E7F47',
    bgClass: 'bg-[#EEF1E4]',
    textClass: 'text-[#556335]',
    iconName: 'Gift',
  },
  {
    id: 'investment',
    label: 'ดอกเบี้ย/ปันผล',
    type: 'income',
    color: '#496F70',
    bgClass: 'bg-[#E8F0F0]',
    textClass: 'text-[#375657]',
    iconName: 'TrendingUp',
  },
  {
    id: 'other_income',
    label: 'รายรับอื่นๆ',
    type: 'income',
    color: '#5E7C64',
    bgClass: 'bg-[#EAF0EB]',
    textClass: 'text-[#46614B]',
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
