import {
  LayoutDashboard,
  ListOrdered,
  BarChart3,
  Plus,
  ScanLine,
  Sprout,
  Database,
  Globe,
} from 'lucide-react'
import type { ActiveTab } from '../types/finance'
import type { StorageWarningCode } from '../hooks/useTransactions'
import { useLanguage } from '../i18n/LanguageContext'

interface LayoutProps {
  activeTab: ActiveTab
  onTabChange: (tab: ActiveTab) => void
  onOpenAdd: (mode: 'manual' | 'slip') => void
  onOpenDataModal: () => void
  storageWarning: StorageWarningCode | null
  children: React.ReactNode
}

function LanguageSwitcher({ compact = false }: { compact?: boolean }) {
  const { lang, setLanguage, t } = useLanguage()

  return (
    <div
      role="group"
      aria-label={t.app.switchLanguageAria}
      className="inline-flex items-center p-0.5 rounded-xl bg-[#EFF2E9] border border-[#E2E6DC]"
    >
      {!compact && (
        <Globe className="w-3.5 h-3.5 text-[#7D8A80] ml-2 mr-1 hidden sm:block" strokeWidth={1.5} />
      )}
      <button
        type="button"
        onClick={() => setLanguage('th')}
        aria-pressed={lang === 'th'}
        className={`px-2 py-1 rounded-lg text-[11px] font-semibold font-num border active:scale-95 transition-all duration-150 cursor-pointer ${
          lang === 'th'
            ? 'bg-white text-[#397D54] border-[#D5DDD0]'
            : 'border-transparent text-[#637066] hover:text-[#1C241E]'
        }`}
      >
        TH
      </button>
      <button
        type="button"
        onClick={() => setLanguage('en')}
        aria-pressed={lang === 'en'}
        className={`px-2 py-1 rounded-lg text-[11px] font-semibold font-num border active:scale-95 transition-all duration-150 cursor-pointer ${
          lang === 'en'
            ? 'bg-white text-[#397D54] border-[#D5DDD0]'
            : 'border-transparent text-[#637066] hover:text-[#1C241E]'
        }`}
      >
        EN
      </button>
    </div>
  )
}

export function Layout({
  activeTab,
  onTabChange,
  onOpenAdd,
  onOpenDataModal,
  storageWarning,
  children,
}: LayoutProps) {
  const { t } = useLanguage()

  const navItems: {
    id: ActiveTab
    label: string
    shortLabel: string
    icon: typeof LayoutDashboard
  }[] = [
    { id: 'dashboard', label: t.nav.dashboard, shortLabel: t.nav.dashboardShort, icon: LayoutDashboard },
    { id: 'transactions', label: t.nav.transactions, shortLabel: t.nav.transactionsShort, icon: ListOrdered },
    { id: 'yearly', label: t.nav.yearly, shortLabel: t.nav.yearlyShort, icon: BarChart3 },
  ]

  const warningText = storageWarning ? t.storageWarnings[storageWarning] : null

  return (
    <div className="min-h-dvh bg-[#F6F7F2] text-[#1C241E] flex flex-col lg:flex-row">
      {/* Desktop Left Sidebar — Quiet Ledger Binder Surface */}
      <aside className="hidden lg:flex lg:flex-col lg:w-64 lg:fixed lg:inset-y-0 bg-[#EFF2E9] border-r border-[#E2E6DC] px-5 py-7 z-30">
        {/* Brand */}
        <div className="flex items-center gap-3 px-1 mb-8">
          <div className="w-10 h-10 rounded-xl bg-[#397D54] text-[#F6F7F2] border border-[#2E6644] flex items-center justify-center shrink-0">
            <Sprout className="w-5 h-5" strokeWidth={1.5} />
          </div>
          <div>
            <h1 className="text-base font-semibold tracking-tight text-[#1C241E] leading-tight">
              {t.app.name}
            </h1>
            <p className="text-[11px] font-medium text-[#637066] tracking-wide mt-0.5">
              {t.app.subtitleDesktop}
            </p>
          </div>
        </div>

        {/* Quick Actions */}
        <div className="space-y-2 mb-8">
          <button
            type="button"
            onClick={() => onOpenAdd('manual')}
            className="w-full flex items-center justify-center gap-2 py-2.5 px-4 rounded-xl bg-[#397D54] hover:bg-[#2E6644] text-[#F6F7F2] border border-[#2E6644] text-sm font-medium active:scale-95 transition-all duration-150 cursor-pointer"
          >
            <Plus className="w-4 h-4" strokeWidth={1.5} />
            {t.nav.addNew}
          </button>
          <button
            type="button"
            onClick={() => onOpenAdd('slip')}
            className="w-full flex items-center justify-center gap-2 py-2.5 px-4 rounded-xl bg-white hover:bg-[#F6F7F2] border border-[#D7DDD0] text-[#397D54] text-xs font-medium active:scale-95 transition-all duration-150 cursor-pointer"
          >
            <ScanLine className="w-4 h-4" strokeWidth={1.5} />
            {t.nav.uploadScanSlip}
          </button>
        </div>

        {/* Navigation Links */}
        <div className="mb-2 px-2">
          <span className="text-[10px] font-semibold uppercase tracking-[0.12em] text-[#7D8A80]">
            {t.app.sectionLedger}
          </span>
        </div>
        <nav className="space-y-1 flex-1">
          {navItems.map((item) => {
            const Icon = item.icon
            const active = activeTab === item.id
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => onTabChange(item.id)}
                className={`w-full flex items-center gap-3 px-3 py-2.5 rounded-xl text-sm font-medium border active:scale-95 transition-all duration-150 cursor-pointer ${
                  active
                    ? 'bg-[#DCE6D5] text-[#1C241E] border-[#C8D6BE]'
                    : 'bg-transparent border-transparent text-[#637066] hover:bg-[#E7ECE0] hover:text-[#1C241E]'
                }`}
              >
                <Icon
                  className={`w-[18px] h-[18px] ${active ? 'text-[#397D54]' : 'text-[#738076]'}`}
                  strokeWidth={1.5}
                />
                {item.label}
              </button>
            )
          })}
        </nav>

        {/* Bottom Storage Action */}
        <div className="pt-4 border-t border-dashed border-[#D2D8CA]">
          <button
            type="button"
            onClick={onOpenDataModal}
            className="w-full flex items-center gap-2.5 px-3 py-2.5 rounded-xl text-xs font-medium text-[#637066] hover:bg-white hover:text-[#1C241E] border border-transparent hover:border-[#E2E6DC] active:scale-95 transition-all duration-150 cursor-pointer"
          >
            <Database className="w-4 h-4 text-[#397D54]" strokeWidth={1.5} />
            {t.nav.manageData}
          </button>
        </div>
      </aside>

      {/* Mobile Top Header */}
      <header className="lg:hidden sticky top-0 z-30 bg-[#F6F7F2]/95 backdrop-blur-xs border-b border-[#E2E6DC] px-4 py-3 flex items-center justify-between gap-2">
        <div className="flex items-center gap-2.5 min-w-0">
          <div className="w-8 h-8 rounded-lg bg-[#397D54] text-[#F6F7F2] flex items-center justify-center shrink-0">
            <Sprout className="w-4 h-4" strokeWidth={1.5} />
          </div>
          <div className="min-w-0">
            <h1 className="text-sm font-semibold text-[#1C241E] leading-tight truncate">
              {t.app.name}
            </h1>
            <p className="text-[10px] tracking-wider uppercase text-[#637066] leading-tight truncate">
              {t.app.subtitleMobile}
            </p>
          </div>
        </div>

        <div className="flex items-center gap-2 shrink-0">
          <LanguageSwitcher compact />
          <button
            type="button"
            onClick={onOpenDataModal}
            className="w-8 h-8 rounded-xl bg-white border border-[#E2E6DC] text-[#397D54] flex items-center justify-center hover:bg-[#EFF2E9] active:scale-95 transition-all duration-150 cursor-pointer"
            aria-label={t.nav.manageDataAria}
            title={t.nav.manageData}
          >
            <Database className="w-4 h-4" strokeWidth={1.5} />
          </button>
        </div>
      </header>

      {/* Main Content Area — Generous Editorial Whitespace */}
      <main className="flex-1 lg:pl-64 pb-24 lg:pb-14">
        <div className="max-w-6xl mx-auto px-4 sm:px-8 lg:px-10 py-5 sm:py-7">
          {/* Desktop Top-Right Minimalist Language Switcher Bar */}
          <div className="hidden lg:flex items-center justify-end mb-4">
            <LanguageSwitcher />
          </div>

          {warningText && (
            <div className="mb-6 px-4 py-3 rounded-xl bg-[#FAF3E6] border border-[#E6D4B3] text-xs font-medium text-[#7A531F]">
              {warningText}
            </div>
          )}
          {children}
        </div>
      </main>

      {/* Mobile Bottom Navigation Bar — Flat Hairline Surface */}
      <nav className="lg:hidden fixed bottom-0 inset-x-0 z-30 bg-[#F6F7F2]/95 backdrop-blur-xs border-t border-[#E2E6DC] px-2 pt-1.5 pb-safe">
        <div className="max-w-md mx-auto grid grid-cols-5 items-end">
          <button
            type="button"
            onClick={() => onTabChange('dashboard')}
            className={`flex flex-col items-center justify-center py-1.5 gap-0.5 active:scale-95 transition-all duration-150 cursor-pointer ${
              activeTab === 'dashboard' ? 'text-[#397D54] font-semibold' : 'text-[#738076]'
            }`}
          >
            <LayoutDashboard className="w-5 h-5" strokeWidth={1.5} />
            <span className="text-[10px]">{t.nav.dashboardShort}</span>
          </button>

          <button
            type="button"
            onClick={() => onTabChange('transactions')}
            className={`flex flex-col items-center justify-center py-1.5 gap-0.5 active:scale-95 transition-all duration-150 cursor-pointer ${
              activeTab === 'transactions' ? 'text-[#397D54] font-semibold' : 'text-[#738076]'
            }`}
          >
            <ListOrdered className="w-5 h-5" strokeWidth={1.5} />
            <span className="text-[10px]">{t.nav.transactionsShort}</span>
          </button>

          {/* Center Action Button — Flat Deep Matcha */}
          <div className="flex justify-center -mt-5">
            <button
              type="button"
              onClick={() => onOpenAdd('manual')}
              className="w-12 h-12 rounded-2xl bg-[#397D54] hover:bg-[#2E6644] text-[#F6F7F2] border border-[#2E6644] flex items-center justify-center active:scale-95 transition-all duration-150 cursor-pointer ring-4 ring-[#F6F7F2]"
              aria-label={t.nav.addNewAria}
            >
              <Plus className="w-5 h-5" strokeWidth={1.75} />
            </button>
          </div>

          <button
            type="button"
            onClick={() => onTabChange('yearly')}
            className={`flex flex-col items-center justify-center py-1.5 gap-0.5 active:scale-95 transition-all duration-150 cursor-pointer ${
              activeTab === 'yearly' ? 'text-[#397D54] font-semibold' : 'text-[#738076]'
            }`}
          >
            <BarChart3 className="w-5 h-5" strokeWidth={1.5} />
            <span className="text-[10px]">{t.nav.yearlyShort}</span>
          </button>

          <button
            type="button"
            onClick={() => onOpenAdd('slip')}
            className="flex flex-col items-center justify-center py-1.5 gap-0.5 text-[#397D54] active:scale-95 transition-all duration-150 cursor-pointer"
          >
            <ScanLine className="w-5 h-5" strokeWidth={1.5} />
            <span className="text-[10px] font-medium">{t.nav.scanSlipShort}</span>
          </button>
        </div>
      </nav>
    </div>
  )
}
