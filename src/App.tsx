import { useState, useMemo } from 'react'
import { CheckCircle2, Plus, ScanLine, CalendarDays, ListOrdered } from 'lucide-react'
import type { ActiveTab, Transaction } from './types/finance'
import { useTransactions } from './hooks/useTransactions'
import { useLanguage } from './i18n/LanguageContext'
import { Layout } from './components/Layout'
import { MonthlyDashboard } from './components/MonthlyDashboard'
import { TransactionList } from './components/TransactionList'
import { DailyCalendarView } from './components/DailyCalendarView'
import { YearlySummary } from './components/YearlySummary'
import { TransactionModal } from './components/TransactionModal'
import { SlipPreviewModal } from './components/SlipPreviewModal'
import { DataManagementModal } from './components/DataManagementModal'
import { formatMonthYear, getTodayISO } from './utils/format'

export function App() {
  const { lang, t } = useLanguage()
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
      showToast(t.toasts.updated)
    } else {
      addTransaction(data)
      const [yStr, mStr] = data.date.split('-')
      const y = Number(yStr)
      const m = Number(mStr) - 1
      if (!Number.isNaN(y) && !Number.isNaN(m) && m >= 0 && m <= 11) {
        setSelectedYear(y)
        setSelectedMonth(m)
      }
      setSelectedDailyDate(data.date)
      showToast(t.toasts.created)
    }
  }

  const handleSaveBatch = (items: Omit<Transaction, 'id' | 'createdAt'>[]) => {
    if (items.length === 0) return
    addTransactionsBatch(items)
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
    showToast(t.toasts.batchSaved(items.length))
  }

  const handleDeleteTransaction = (id: string) => {
    deleteTransaction(id)
    showToast(t.toasts.deleted)
  }

  const monthFilterKey = `${selectedYear}-${String(selectedMonth + 1).padStart(2, '0')}`
  const [showAllMonthsInList, setShowAllMonthsInList] = useState(true)

  const listTransactions = useMemo(() => {
    if (showAllMonthsInList) return transactions
    return transactions.filter((t) => t.date.startsWith(monthFilterKey))
  }, [transactions, showAllMonthsInList, monthFilterKey])

  const selectedMonthYearLabel = formatMonthYear(selectedYear, selectedMonth, lang)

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
        <div className="space-y-6">
          <div className="flex flex-wrap items-center justify-between gap-3 bg-white rounded-2xl border border-[#E2E6DC] px-4 py-3">
            <div className="flex flex-wrap items-center gap-2.5">
              {/* Switch between Daily List & Calendar View */}
              <div className="inline-flex p-1 rounded-xl bg-[#EFF2E9] border border-[#E2E6DC]">
                <button
                  type="button"
                  onClick={() => setHistoryViewMode('list')}
                  className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-medium border active:scale-95 transition-all duration-150 cursor-pointer ${
                    historyViewMode === 'list'
                      ? 'bg-white text-[#1C241E] border-[#D5DDD0]'
                      : 'border-transparent text-[#637066] hover:text-[#1C241E]'
                  }`}
                >
                  <ListOrdered className="w-3.5 h-3.5" strokeWidth={1.5} />
                  {t.transactionsToolbar.dailyList}
                </button>
                <button
                  type="button"
                  onClick={() => setHistoryViewMode('calendar')}
                  className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-medium border active:scale-95 transition-all duration-150 cursor-pointer ${
                    historyViewMode === 'calendar'
                      ? 'bg-white text-[#1C241E] border-[#D5DDD0]'
                      : 'border-transparent text-[#637066] hover:text-[#1C241E]'
                  }`}
                >
                  <CalendarDays className="w-3.5 h-3.5" strokeWidth={1.5} />
                  {t.transactionsToolbar.dailyCalendar}
                </button>
              </div>

              {/* Scope filter for list mode */}
              {historyViewMode === 'list' && (
                <div className="inline-flex p-1 rounded-xl bg-[#EFF2E9] border border-[#E2E6DC]">
                  <button
                    type="button"
                    onClick={() => setShowAllMonthsInList(true)}
                    className={`px-2.5 py-1.5 rounded-lg text-xs font-medium border active:scale-95 transition-all duration-150 cursor-pointer ${
                      showAllMonthsInList
                        ? 'bg-white text-[#1C241E] border-[#D5DDD0]'
                        : 'border-transparent text-[#637066] hover:text-[#1C241E]'
                    }`}
                  >
                    {t.common.allMonths}
                  </button>
                  <button
                    type="button"
                    onClick={() => setShowAllMonthsInList(false)}
                    className={`px-2.5 py-1.5 rounded-lg text-xs font-medium border active:scale-95 transition-all duration-150 cursor-pointer ${
                      !showAllMonthsInList
                        ? 'bg-white text-[#1C241E] border-[#D5DDD0]'
                        : 'border-transparent text-[#637066] hover:text-[#1C241E]'
                    }`}
                  >
                    {selectedMonthYearLabel}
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
                className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl border border-[#D5DDD0] bg-[#F6F7F2] hover:bg-[#DCE6D5] text-[#397D54] text-xs font-medium active:scale-95 transition-all duration-150 cursor-pointer"
              >
                <ScanLine className="w-3.5 h-3.5" strokeWidth={1.5} />
                {t.transactionsToolbar.scanSlip}
              </button>
              <button
                type="button"
                onClick={() =>
                  handleOpenAdd(
                    'manual',
                    historyViewMode === 'calendar' ? selectedDailyDate : undefined,
                  )
                }
                className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-[#397D54] hover:bg-[#2E6644] text-[#F6F7F2] border border-[#2E6644] text-xs font-medium active:scale-95 transition-all duration-150 cursor-pointer"
              >
                <Plus className="w-3.5 h-3.5" strokeWidth={1.5} />
                {t.transactionsToolbar.addItem}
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
                  ? t.transactionsToolbar.allHistoryTitle
                  : t.transactionsToolbar.monthHistoryTitle(selectedMonthYearLabel)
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

      {/* Floating Toast Notification — Flat Ink Pill */}
      {toastMessage && (
        <div className="fixed bottom-20 lg:bottom-6 right-4 sm:right-6 z-50 animate-modal-up">
          <div className="flex items-center gap-2 px-4 py-3 rounded-xl bg-[#1C241E] text-[#F6F7F2] text-xs font-medium border border-[#344238]">
            <CheckCircle2 className="w-4 h-4 text-[#DCE6D5] shrink-0" strokeWidth={1.5} />
            {toastMessage}
          </div>
        </div>
      )}
    </Layout>
  )
}

export default App
