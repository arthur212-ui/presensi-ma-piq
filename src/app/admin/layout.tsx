import Sidebar from "@/components/Sidebar"

export default function AdminLayout({ children }: { children: React.ReactNode }) {
  return (
    <div className="min-h-screen bg-slate-50/50 flex">
      {/* Sidebar Navigation */}
      <Sidebar />

      {/* Main Content Area */}
      <div className="flex-1 md:pl-64 transition-all duration-300 pb-20 md:pb-6">
        {/* Desktop Header */}
        <header className="hidden md:flex h-16 bg-white border-b border-slate-100 items-center justify-between px-6 sticky top-0 z-20">
          <div>
            <h1 className="text-[10px] font-semibold text-slate-500 uppercase tracking-wider">MA Pendidikan Ilmu Alquran</h1>
            <h2 className="text-xs font-bold text-slate-800">Sistem Presensi & Jurnal Online</h2>
          </div>
        </header>

        {/* Page Content */}
        <main className="p-4 md:p-6 mt-14 md:mt-0">
          {children}
        </main>
      </div>
    </div>
  )
}
