import { useState, useMemo } from 'react'
import { CheckCircle2, Plus, ScanLine } from 'lucide-react'
import type { ActiveTab, Transaction } from './types/finance'
import { useTransactions } from './hooks/useTransactions'
import { Layout } from './components/Layout'
import { MonthlyDashboard } from './components/MonthlyDashboard'
import { TransactionList } from './components/TransactionList'
import { YearlySummary } from './components/YearlySummary'
import { TransactionModal } from './components/TransactionModal'
import { SlipPreviewModal } from './components/SlipPreviewModal'
import { DataManagementModal } from './components/DataManagementModal'
import { THAI_MONTHS, toBuddhistYear } from './utils/format'

export function App() {
  const now = new Date()
  const [activeTab, setActiveTab] = useState<ActiveTab>('dashboard')
  const [selectedYear, setSelectedYear] = useState(now.getFullYear())
  const [selectedMonth, setSelectedMonth] = useState(now.getMonth())

  const [isAddModalOpen, setIsAddModalOpen] = useState(false)
  const [addModalMode, setAddModalMode] = useState<'manual' | 'slip'>('manual')
  const [editingTx, setEditingTx] = useState<Transaction | null>(null)
  const [previewSlipTx, setPreviewSlipTx] = useState<Transaction | null>(null)
  const [isDataModalOpen, setIsDataModalOpen] = useState(false)
  const [toastMessage, setToastMessage] = useState<string | null>(null)

  const {
    transactions,
    storageWarning,
    addTransaction,
    updateTransaction,
    deleteTransaction,
    resetToDemo,
    clearAll,
    importTransactions,
  } = useTransactions()

  const showToast = (msg: string) => {
    setToastMessage(msg)
    window.setTimeout(() => {
      setToastMessage((prev) => (prev === msg ? null : prev))
    }, 2600)
  }

  const handleOpenAdd = (mode: 'manual' | 'slip') => {
    setEditingTx(null)
    setAddModalMode(mode)
    setIsAddModalOpen(true)
  }

  const handleOpenEdit = (tx: Transaction) => {
    setEditingTx(tx)
    setAddModalMode('manual')
    setIsAddModalOpen(true)
  }

  const handleSaveTransaction = (
    data: Omit<Transaction, 'id' | 'createdAt'>,
    editingId?: string,
  ) => {
    if (editingId) {
      updateTransaction(editingId, data)
      showToast('อัปเดตรายการเรียบร้อยแล้ว')
    } else {
      addTransaction(data)
      // Automatically switch selected month/year to the saved transaction's month
      const [yStr, mStr] = data.date.split('-')
      const y = Number(yStr)
      const m = Number(mStr) - 1
      if (!Number.isNaN(y) && !Number.isNaN(m) && m >= 0 && m <= 11) {
        setSelectedYear(y)
        setSelectedMonth(m)
      }
      showToast('บันทึกรายการใหม่เรียบร้อยแล้ว')
    }
  }

  const handleDeleteTransaction = (id: string) => {
    deleteTransaction(id)
    showToast('ลบรายการเรียบร้อยแล้ว')
  }

  const monthFilterKey = `${selectedYear}-${String(selectedMonth + 1).padStart(2, '0')}`
  const [showAllMonthsInList, setShowAllMonthsInList] = useState(true)

  const listTransactions = useMemo(() => {
    if (showAllMonthsInList) return transactions
    return transactions.filter((t) => t.date.startsWith(monthFilterKey))
  }, [transactions, showAllMonthsInList, monthFilterKey])

  return (
    <Layout
      activeTab={activeTab}
      onTabChange={setActiveTab}
      onOpenAdd={handleOpenAdd}
      onOpenDataModal={() => setIsDataModalOpen(true)}
      storageWarning={storageWarning}
    >
      {activeTab === 'dashboard' && (
        <MonthlyDashboard
          transactions={transactions}
          selectedYear={selectedYear}
          selectedMonth={selectedMonth}
          onChangeMonth={(y, m) => {
            setSelectedYear(y)
            setSelectedMonth(m)
          }}
          onOpenAdd={handleOpenAdd}
          onEdit={handleOpenEdit}
          onDelete={handleDeleteTransaction}
          onPreviewSlip={setPreviewSlipTx}
          onViewAllTransactions={() => {
            setShowAllMonthsInList(false)
            setActiveTab('transactions')
          }}
        />
      )}

      {activeTab === 'transactions' && (
        <div className="space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-3 bg-white rounded-2xl border border-emerald-100/90 px-4 py-3 shadow-2xs">
            <div className="inline-flex p-1 rounded-xl bg-[#EEF7F2] border border-emerald-100">
              <button
                type="button"
                onClick={() => setShowAllMonthsInList(true)}
                className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition-all cursor-pointer ${
                  showAllMonthsInList
                    ? 'bg-white text-emerald-800 shadow-xs'
                    : 'text-[#5A756A] hover:text-[#112A22]'
                }`}
              >
                ทุกเดือนทั้งหมด
              </button>
              <button
                type="button"
                onClick={() => setShowAllMonthsInList(false)}
                className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition-all cursor-pointer ${
                  !showAllMonthsInList
                    ? 'bg-white text-emerald-800 shadow-xs'
                    : 'text-[#5A756A] hover:text-[#112A22]'
                }`}
              >
                เฉพาะ {THAI_MONTHS[selectedMonth]} {toBuddhistYear(selectedYear)}
              </button>
            </div>

            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => handleOpenAdd('slip')}
                className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl border border-emerald-200 bg-emerald-50/70 hover:bg-emerald-100 text-emerald-800 text-xs font-semibold transition-colors cursor-pointer"
              >
                <ScanLine className="w-3.5 h-3.5" />
                สแกนสลิป
              </button>
              <button
                type="button"
                onClick={() => handleOpenAdd('manual')}
                className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-emerald-500 hover:bg-emerald-600 text-white text-xs font-semibold shadow-xs transition-colors cursor-pointer"
              >
                <Plus className="w-3.5 h-3.5" />
                เพิ่มรายการ
              </button>
            </div>
          </div>

          <TransactionList
            transactions={listTransactions}
            title={
              showAllMonthsInList
                ? 'ประวัติรายรับ-รายจ่ายทั้งหมด'
                : `รายการเดือน${THAI_MONTHS[selectedMonth]} ${toBuddhistYear(selectedYear)}`
            }
            showFilters
            onEdit={handleOpenEdit}
            onDelete={handleDeleteTransaction}
            onPreviewSlip={setPreviewSlipTx}
          />
        </div>
      )}

      {activeTab === 'yearly' && (
        <YearlySummary
          transactions={transactions}
          selectedYear={selectedYear}
          onChangeYear={setSelectedYear}
          onSelectMonth={(y, m) => {
            setSelectedYear(y)
            setSelectedMonth(m)
            setActiveTab('dashboard')
          }}
        />
      )}

      {/* Modals */}
      <TransactionModal
        isOpen={isAddModalOpen}
        initialMode={addModalMode}
        editingTransaction={editingTx}
        onClose={() => {
          setIsAddModalOpen(false)
          setEditingTx(null)
        }}
        onSave={handleSaveTransaction}
      />

      <SlipPreviewModal
        transaction={previewSlipTx}
        onClose={() => setPreviewSlipTx(null)}
      />

      <DataManagementModal
        isOpen={isDataModalOpen}
        totalCount={transactions.length}
        transactions={transactions}
        onClose={() => setIsDataModalOpen(false)}
        onResetDemo={resetToDemo}
        onClearAll={clearAll}
        onImport={importTransactions}
      />

      {/* Floating Toast Notification */}
      {toastMessage && (
        <div className="fixed bottom-20 lg:bottom-6 right-4 sm:right-6 z-50 animate-modal-up">
          <div className="flex items-center gap-2 px-4 py-3 rounded-2xl bg-[#0F2C22] text-emerald-50 text-xs font-semibold shadow-xl border border-emerald-700/50">
            <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0" />
            {toastMessage}
          </div>
        </div>
      )}
    </Layout>
  )
}

export default App
