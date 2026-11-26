export type TransactionType = 'income' | 'expense'

export type CategoryId =
  | 'food'
  | 'transport'
  | 'shopping'
  | 'bills'
  | 'health'
  | 'entertainment'
  | 'other_expense'
  | 'salary'
  | 'side_income'
  | 'bonus'
  | 'investment'
  | 'other_income'

export interface CategoryDef {
  id: CategoryId
  label: string
  type: TransactionType
  color: string
  bgClass: string
  textClass: string
  iconName:
    | 'Utensils'
    | 'Car'
    | 'ShoppingBag'
    | 'Zap'
    | 'HeartPulse'
    | 'Film'
    | 'MoreHorizontal'
    | 'Wallet'
    | 'Briefcase'
    | 'Gift'
    | 'TrendingUp'
    | 'PlusCircle'
}

export interface Transaction {
  id: string
  type: TransactionType
  amount: number
  categoryId: CategoryId
  date: string // ISO format YYYY-MM-DD
  note: string
  slipImage?: string // Compressed data URL thumbnail for preview
  slipMeta?: {
    bankName?: string
    reference?: string
    detectedText?: string
  }
  createdAt: string
}

export interface SlipScanResult {
  amount: number | null
  date: string | null // YYYY-MM-DD or null if not detected
  bankName: string
  reference: string
  suggestedNote: string
  suggestedCategoryId: CategoryId | null
  confidence: number
  isSimulated: boolean
  rawText: string
  previewDataUrl: string
}

export type ActiveTab = 'dashboard' | 'transactions' | 'yearly'
