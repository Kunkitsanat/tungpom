import { useState, useMemo } from 'react'
import { CheckCircle2, Plus, ScanLine, CalendarDays, ListOrdered } from 'lucide-react'
import type { ActiveTab, Transaction } from './types/finance'
import { useTransactions } from './hooks/useTransactions'
import { Layout } from './components/Layout'
import { MonthlyDashboard } from './components/MonthlyDashboard'
import { TransactionList } from './components/TransactionList'
import { DailyCalendarView } from './components/DailyCalendarView'
import { YearlySummary } from './components/YearlySummary'
import { TransactionModal } from './components/TransactionModal'
import { SlipPreviewModal } from './components/SlipPreviewModal'
import { DataManagementModal } from './components/DataManagementModal'
import { THAI_MONTHS, getTodayISO, toBuddhistYear } from './utils/format'

export function App() {
  const now = new Date()
  const [activeTab, setActiveTab] = useState<ActiveTab>('dashboard')
  const [selectedYear, setSelectedYear] = useState(now.getFullYear())
  const [selectedMonth, setSelectedMonth] = useState(now.getMonth())

  const [historyViewMode, setHistoryViewMode] = useState<'list' | 'calendar'>('list')
  const [selectedDailyDate, setSelectedDailyDate] = useState(getTodayISO())

  const [isAddModalOpen, setIsAddModalOpen] = useState(false)
  const [addModalMode, setAddModalMode] = useState<'manual' | 'slip'>('manual')
  const [modalDefaultDate, setModalDefaultDate] = useState<string | undefined>(undefined)
  const [editingTx, setEditingTx] = useState<Transaction | null>(null)
  const [previewSlipTx, setPreviewSlipTx] = useState<Transaction | null>(null)
  const [isDataModalOpen, setIsDataModalOpen] = useState(false)
  const [toastMessage, setToastMessage] = useState<string | null>(null)

  const {
    transactions,
    storageWarning,
    addTransaction,
    addTransactionsBatch,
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

  const handleOpenAdd = (mode: 'manual' | 'slip', defaultDate?: string) => {
    setEditingTx(null)
    setAddModalMode(mode)
    setModalDefaultDate(defaultDate)
    setIsAddModalOpen(true)
  }

  const handleOpenCalendar = (dateIso: string) => {
    setSelectedDailyDate(dateIso)
    setHistoryViewMode('calendar')
    setActiveTab('transactions')
  }

  const handleOpenEdit = (tx: Transaction) => {
    setEditingTx(tx)
    setAddModalMode('manual')
    setModalDefaultDate(undefined)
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
      setSelectedDailyDate(data.date)
      showToast('บันทึกรายการใหม่เรียบร้อยแล้ว')
    }
  }

  const handleSaveBatch = (items: Omit<Transaction, 'id' | 'createdAt'>[]) => {
    if (items.length === 0) return
    addTransactionsBatch(items)
    // Focus the most recent date in the saved batch
    const latestDate = items
      .map((i) => i.date)
      .sort((a, b) => b.localeCompare(a))[0]
    if (latestDate) {
      const [yStr, mStr] = latestDate.split('-')
      const y = Number(yStr)
      const m = Number(mStr) - 1
      if (!Number.isNaN(y) && !Number.isNaN(m) && m >= 0 && m <= 11) {
        setSelectedYear(y)
        setSelectedMonth(m)
      }
      setSelectedDailyDate(latestDate)
    }
    showToast(`บันทึกสลิปทั้งหมด ${items.length} รายการเรียบร้อยแล้ว`)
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
          onOpenCalendar={handleOpenCalendar}
          onEdit={handleOpenEdit}
          onDelete={handleDeleteTransaction}
          onPreviewSlip={setPreviewSlipTx}
          onViewAllTransactions={() => {
            setShowAllMonthsInList(false)
            setHistoryViewMode('list')
            setActiveTab('transactions')
          }}
        />
      )}

      {activeTab === 'transactions' && (
        <div className="space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-3 bg-white rounded-2xl border border-emerald-100/90 px-4 py-3 shadow-2xs">
            <div className="flex flex-wrap items-center gap-2">
              {/* Switch between Daily List & Calendar View */}
              <div className="inline-flex p-1 rounded-xl bg-[#EEF7F2] border border-emerald-100">
                <button
                  type="button"
                  onClick={() => setHistoryViewMode('list')}
                  className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold transition-all cursor-pointer ${
                    historyViewMode === 'list'
                      ? 'bg-white text-emerald-800 shadow-xs'
                      : 'text-[#5A756A] hover:text-[#112A22]'
                  }`}
                >
                  <ListOrdered className="w-3.5 h-3.5" />
                  ประวัติรายวัน
                </button>
                <button
                  type="button"
                  onClick={() => setHistoryViewMode('calendar')}
                  className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold transition-all cursor-pointer ${
                    historyViewMode === 'calendar'
                      ? 'bg-white text-emerald-800 shadow-xs'
                      : 'text-[#5A756A] hover:text-[#112A22]'
                  }`}
                >
                  <CalendarDays className="w-3.5 h-3.5" />
                  ปฏิทินรายวัน
                </button>
              </div>

              {/* Scope filter for list mode */}
              {historyViewMode === 'list' && (
                <div className="inline-flex p-1 rounded-xl bg-[#F5FBF8] border border-emerald-100">
                  <button
                    type="button"
                    onClick={() => setShowAllMonthsInList(true)}
                    className={`px-2.5 py-1.5 rounded-lg text-xs font-semibold transition-all cursor-pointer ${
                      showAllMonthsInList
                        ? 'bg-white text-emerald-800 shadow-xs'
                        : 'text-[#5A756A] hover:text-[#112A22]'
                    }`}
                  >
                    ทุกเดือน
                  </button>
                  <button
                    type="button"
                    onClick={() => setShowAllMonthsInList(false)}
                    className={`px-2.5 py-1.5 rounded-lg text-xs font-semibold transition-all cursor-pointer ${
                      !showAllMonthsInList
                        ? 'bg-white text-emerald-800 shadow-xs'
                        : 'text-[#5A756A] hover:text-[#112A22]'
                    }`}
                  >
                    {THAI_MONTHS[selectedMonth]} {toBuddhistYear(selectedYear)}
                  </button>
                </div>
              )}
            </div>

            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() =>
                  handleOpenAdd(
                    'slip',
                    historyViewMode === 'calendar' ? selectedDailyDate : undefined,
                  )
                }
                className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl border border-emerald-200 bg-emerald-50/70 hover:bg-emerald-100 text-emerald-800 text-xs font-semibold transition-colors cursor-pointer"
              >
                <ScanLine className="w-3.5 h-3.5" />
                สแกนสลิป
              </button>
              <button
                type="button"
                onClick={() =>
                  handleOpenAdd(
                    'manual',
                    historyViewMode === 'calendar' ? selectedDailyDate : undefined,
                  )
                }
                className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-emerald-500 hover:bg-emerald-600 text-white text-xs font-semibold shadow-xs transition-colors cursor-pointer"
              >
                <Plus className="w-3.5 h-3.5" />
                เพิ่มรายการ
              </button>
            </div>
          </div>

          {historyViewMode === 'calendar' ? (
            <DailyCalendarView
              transactions={transactions}
              selectedDate={selectedDailyDate}
              onSelectDate={setSelectedDailyDate}
              onAddForDate={(dateIso) => handleOpenAdd('manual', dateIso)}
              onEdit={handleOpenEdit}
              onDelete={handleDeleteTransaction}
              onPreviewSlip={setPreviewSlipTx}
            />
          ) : (
            <TransactionList
              transactions={listTransactions}
              title={
                showAllMonthsInList
                  ? 'ประวัติรายรับ-รายจ่าย (สรุปแยกตามวัน)'
                  : `รายการเดือน${THAI_MONTHS[selectedMonth]} ${toBuddhistYear(selectedYear)}`
              }
              showFilters
              onEdit={handleOpenEdit}
              onDelete={handleDeleteTransaction}
              onPreviewSlip={setPreviewSlipTx}
            />
          )}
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
        defaultDate={modalDefaultDate}
        onClose={() => {
          setIsAddModalOpen(false)
          setEditingTx(null)
          setModalDefaultDate(undefined)
        }}
        onSave={handleSaveTransaction}
        onSaveBatch={handleSaveBatch}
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
