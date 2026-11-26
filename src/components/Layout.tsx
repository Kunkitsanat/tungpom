import {
  LayoutDashboard,
  ListOrdered,
  BarChart3,
  Plus,
  ScanLine,
  Sprout,
  Database,
} from 'lucide-react'
import type { ActiveTab } from '../types/finance'

interface LayoutProps {
  activeTab: ActiveTab
  onTabChange: (tab: ActiveTab) => void
  onOpenAdd: (mode: 'manual' | 'slip') => void
  onOpenDataModal: () => void
  storageWarning: string | null
  children: React.ReactNode
}

const NAV_ITEMS: { id: ActiveTab; label: string; shortLabel: string; icon: typeof LayoutDashboard }[] = [
  { id: 'dashboard', label: 'สรุปรายเดือน', shortLabel: 'รายเดือน', icon: LayoutDashboard },
  { id: 'transactions', label: 'รายการทั้งหมด', shortLabel: 'รายการ', icon: ListOrdered },
  { id: 'yearly', label: 'สรุปรายปี', shortLabel: 'รายปี', icon: BarChart3 },
]

export function Layout({
  activeTab,
  onTabChange,
  onOpenAdd,
  onOpenDataModal,
  storageWarning,
  children,
}: LayoutProps) {
  return (
    <div className="min-h-dvh bg-[#F3FAF6] text-[#112A22] flex flex-col lg:flex-row">
      {/* Desktop Left Sidebar */}
      <aside className="hidden lg:flex lg:flex-col lg:w-68 lg:fixed lg:inset-y-0 bg-white border-r border-emerald-100/90 px-4 py-6 z-30">
        {/* Brand */}
        <div className="flex items-center gap-3 px-2 mb-7">
          <div className="w-11 h-11 rounded-2xl bg-gradient-to-br from-emerald-400 to-teal-500 text-white flex items-center justify-center shadow-md shadow-emerald-500/25">
            <Sprout className="w-6 h-6" />
          </div>
          <div>
            <h1 className="text-lg font-bold tracking-tight text-[#112A22] leading-tight">
              ตังค์พร้อม
            </h1>
            <p className="text-[11px] font-medium text-emerald-700">
              TungPom • รายรับ-รายจ่าย
            </p>
          </div>
        </div>

        {/* Quick Actions */}
        <div className="space-y-2 mb-6">
          <button
            type="button"
            onClick={() => onOpenAdd('manual')}
            className="w-full flex items-center justify-center gap-2 py-3 px-4 rounded-2xl bg-gradient-to-r from-emerald-500 to-teal-500 hover:from-emerald-600 hover:to-teal-600 text-white text-sm font-semibold shadow-md shadow-emerald-500/20 transition-all cursor-pointer"
          >
            <Plus className="w-4 h-4" />
            บันทึกรายการใหม่
          </button>
          <button
            type="button"
            onClick={() => onOpenAdd('slip')}
            className="w-full flex items-center justify-center gap-2 py-2.5 px-4 rounded-2xl bg-emerald-50 hover:bg-emerald-100/80 border border-emerald-200/80 text-emerald-800 text-xs font-semibold transition-colors cursor-pointer"
          >
            <ScanLine className="w-4 h-4 text-emerald-600" />
            อัปโหลด / สแกนสลิป
          </button>
        </div>

        {/* Navigation Links */}
        <nav className="space-y-1.5 flex-1">
          {NAV_ITEMS.map((item) => {
            const Icon = item.icon
            const active = activeTab === item.id
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => onTabChange(item.id)}
                className={`w-full flex items-center gap-3 px-3.5 py-3 rounded-2xl text-sm font-semibold transition-all cursor-pointer ${
                  active
                    ? 'bg-[#E8F8F0] text-emerald-800 shadow-2xs'
                    : 'text-[#547266] hover:bg-[#F5FBF8] hover:text-[#112A22]'
                }`}
              >
                <Icon className={`w-5 h-5 ${active ? 'text-emerald-600' : 'text-[#6A867A]'}`} />
                {item.label}
              </button>
            )
          })}
        </nav>

        {/* Bottom Storage Card */}
        <div className="pt-4 border-t border-emerald-100">
          <button
            type="button"
            onClick={onOpenDataModal}
            className="w-full flex items-center gap-3 px-3.5 py-2.5 rounded-2xl text-xs font-semibold text-[#547266] hover:bg-[#F2FAF6] hover:text-emerald-800 transition-colors cursor-pointer"
          >
            <Database className="w-4 h-4 text-emerald-600" />
            สำรอง / จัดการข้อมูลในเครื่อง
          </button>
        </div>
      </aside>

      {/* Mobile Top Header */}
      <header className="lg:hidden sticky top-0 z-30 bg-white/90 backdrop-blur-md border-b border-emerald-100/90 px-4 py-3 flex items-center justify-between">
        <div className="flex items-center gap-2.5">
          <div className="w-9 h-9 rounded-xl bg-gradient-to-br from-emerald-400 to-teal-500 text-white flex items-center justify-center shadow-sm shadow-emerald-500/20">
            <Sprout className="w-5 h-5" />
          </div>
          <div>
            <h1 className="text-base font-bold text-[#112A22] leading-tight">ตังค์พร้อม</h1>
            <p className="text-[11px] text-emerald-700 leading-tight">บันทึกรายรับ-รายจ่าย (THB)</p>
          </div>
        </div>

        <button
          type="button"
          onClick={onOpenDataModal}
          className="w-9 h-9 rounded-xl bg-[#EEF7F2] text-emerald-700 flex items-center justify-center hover:bg-emerald-100 transition-colors cursor-pointer"
          aria-label="จัดการข้อมูล LocalStorage"
          title="จัดการข้อมูล"
        >
          <Database className="w-4 h-4" />
        </button>
      </header>

      {/* Main Content Area */}
      <main className="flex-1 lg:pl-68 pb-24 lg:pb-10">
        <div className="max-w-5xl mx-auto px-4 sm:px-6 py-5 sm:py-7">
          {storageWarning && (
            <div className="mb-4 px-4 py-3 rounded-2xl bg-amber-50 border border-amber-200 text-xs font-medium text-amber-800">
              {storageWarning}
            </div>
          )}
          {children}
        </div>
      </main>

      {/* Mobile Bottom Navigation Bar */}
      <nav className="lg:hidden fixed bottom-0 inset-x-0 z-30 bg-white/95 backdrop-blur-md border-t border-emerald-100 px-2 pt-1.5 pb-safe shadow-[0_-8px_24px_-12px_rgba(6,78,59,0.12)]">
        <div className="max-w-md mx-auto grid grid-cols-5 items-end">
          <button
            type="button"
            onClick={() => onTabChange('dashboard')}
            className={`flex flex-col items-center justify-center py-1.5 gap-0.5 cursor-pointer ${
              activeTab === 'dashboard' ? 'text-emerald-700 font-semibold' : 'text-[#6A867A]'
            }`}
          >
            <LayoutDashboard className="w-5 h-5" />
            <span className="text-[10px]">รายเดือน</span>
          </button>

          <button
            type="button"
            onClick={() => onTabChange('transactions')}
            className={`flex flex-col items-center justify-center py-1.5 gap-0.5 cursor-pointer ${
              activeTab === 'transactions' ? 'text-emerald-700 font-semibold' : 'text-[#6A867A]'
            }`}
          >
            <ListOrdered className="w-5 h-5" />
            <span className="text-[10px]">รายการ</span>
          </button>

          {/* Center FAB */}
          <div className="flex justify-center -mt-6">
            <button
              type="button"
              onClick={() => onOpenAdd('manual')}
              className="w-13 h-13 rounded-2xl bg-gradient-to-br from-emerald-500 to-teal-500 text-white flex items-center justify-center shadow-lg shadow-emerald-500/35 active:scale-95 transition-transform cursor-pointer ring-4 ring-[#F3FAF6]"
              aria-label="เพิ่มรายการใหม่"
            >
              <Plus className="w-6 h-6" />
            </button>
          </div>

          <button
            type="button"
            onClick={() => onTabChange('yearly')}
            className={`flex flex-col items-center justify-center py-1.5 gap-0.5 cursor-pointer ${
              activeTab === 'yearly' ? 'text-emerald-700 font-semibold' : 'text-[#6A867A]'
            }`}
          >
            <BarChart3 className="w-5 h-5" />
            <span className="text-[10px]">รายปี</span>
          </button>

          <button
            type="button"
            onClick={() => onOpenAdd('slip')}
            className="flex flex-col items-center justify-center py-1.5 gap-0.5 text-emerald-700 cursor-pointer"
          >
            <ScanLine className="w-5 h-5" />
            <span className="text-[10px] font-medium">สแกนสลิป</span>
          </button>
        </div>
      </nav>
    </div>
  )
}
