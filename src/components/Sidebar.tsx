"use client"
import { useState } from "react"
import Link from "next/link"
import { usePathname } from "next/navigation"
import { signOut, useSession } from "next-auth/react"
import { 
  LayoutDashboard, 
  Users, 
  UserCheck, 
  Layers, 
  BookOpen, 
  Clock, 
  Calendar, 
  FileSpreadsheet, 
  LogOut, 
  Menu, 
  ChevronLeft, 
  ChevronRight,
  School
} from "lucide-react"

export default function Sidebar() {
  const pathname = usePathname()
  const { data: session } = useSession()
  const [isCollapsed, setIsCollapsed] = useState(false)

  const role = session?.user?.role || "GURU"

  const adminMenu = [
    { name: "Dashboard", href: "/admin", icon: LayoutDashboard },
    { name: "Data Siswa", href: "/admin/siswa", icon: Users },
    { name: "Data Guru", href: "/admin/guru", icon: UserCheck },
    { name: "Data Kelas", href: "/admin/kelas", icon: Layers },
    { name: "Data Mapel", href: "/admin/mapel", icon: BookOpen },
    { name: "Jam Pelajaran", href: "/admin/jam", icon: Clock },
    { name: "Jadwal Pelajaran", href: "/admin/jadwal", icon: Calendar },
    { name: "Laporan", href: "/admin/laporan", icon: FileSpreadsheet },
  ]

  const guruMenu = [
    { name: "Jadwal Mengajar", href: "/guru", icon: Calendar },
  ]

  const menuItems = role === "ADMIN" ? adminMenu : guruMenu

  const handleLogout = () => {
    signOut({ callbackUrl: "/" })
  }

  return (
    <>
      {/* Mobile Top Navbar */}
      <div className="md:hidden fixed top-0 left-0 right-0 h-14 bg-white border-b border-slate-100 flex items-center justify-between px-4 z-40">
        <div className="flex items-center gap-2">
          <div className="p-1.5 bg-emerald-50 rounded-lg text-emerald-600">
            <School className="w-5 h-5" />
          </div>
          <span className="font-semibold text-xs text-slate-800 tracking-tight">Presensi MA PIQ</span>
        </div>
        <button 
          onClick={handleLogout} 
          className="p-2 text-slate-500 hover:text-slate-700 bg-slate-50 rounded-lg"
          title="Keluar"
        >
          <LogOut className="w-4 h-4 text-rose-500" />
        </button>
      </div>

      {/* Mobile Bottom Navigation Bar */}
      <div className="md:hidden fixed bottom-0 left-0 right-0 h-16 bg-white border-t border-slate-100 flex items-center justify-around px-2 z-40 pb-safe shadow-lg">
        {menuItems.map((item) => {
          const Icon = item.icon
          const isActive = pathname === item.href || (item.href !== "/admin" && pathname.startsWith(item.href))
          return (
            <Link 
              key={item.name} 
              href={item.href}
              className={`flex flex-col items-center justify-center py-2 px-1 text-center flex-1 transition-colors ${
                isActive ? "text-emerald-600 font-semibold" : "text-slate-500 hover:text-slate-800"
              }`}
            >
              <Icon className="w-5 h-5 mb-0.5" />
              <span className="text-[9px] tracking-tight">{item.name}</span>
            </Link>
          )
        })}
      </div>

      {/* Desktop Sidebar */}
      <div 
        className={`hidden md:flex flex-col bg-white border-r border-slate-100 min-h-screen fixed top-0 left-0 z-30 transition-all duration-300 ${
          isCollapsed ? "w-16" : "w-64"
        }`}
      >
        {/* Header */}
        <div className="h-16 flex items-center px-4 justify-between border-b border-slate-50">
          <div className={`flex items-center gap-2 overflow-hidden ${isCollapsed ? "justify-center w-full" : ""}`}>
            <div className="p-1.5 bg-emerald-50 rounded-xl text-emerald-600 flex-shrink-0">
              <School className="w-6 h-6" />
            </div>
            {!isCollapsed && (
              <div className="flex flex-col">
                <span className="font-bold text-xs text-slate-800 leading-tight">Presensi MA PIQ</span>
                <span className="text-[9px] font-medium text-emerald-600 tracking-wider uppercase mt-0.5">
                  {role} PANEL
                </span>
              </div>
            )}
          </div>
          {!isCollapsed && (
            <button 
              onClick={() => setIsCollapsed(true)}
              className="p-1 rounded-md text-slate-400 hover:bg-slate-50 hover:text-slate-600 transition-colors"
            >
              <ChevronLeft className="w-4 h-4" />
            </button>
          )}
        </div>

        {/* Collapsed Toggle Button when sidebar is collapsed */}
        {isCollapsed && (
          <div className="flex justify-center py-2 border-b border-slate-50">
            <button 
              onClick={() => setIsCollapsed(false)}
              className="p-1.5 rounded-md text-slate-400 hover:bg-slate-50 hover:text-slate-600"
            >
              <ChevronRight className="w-4 h-4" />
            </button>
          </div>
        )}

        {/* Navigation Items */}
        <nav className="flex-1 py-4 px-2 space-y-1 overflow-y-auto">
          {menuItems.map((item) => {
            const Icon = item.icon
            const isActive = pathname === item.href || (item.href !== "/admin" && pathname.startsWith(item.href))
            return (
              <Link
                key={item.name}
                href={item.href}
                className={`flex items-center gap-3 px-3 py-2.5 rounded-xl text-xs font-medium transition-all group ${
                  isActive 
                    ? "bg-emerald-50 text-emerald-700 shadow-sm shadow-emerald-100/50" 
                    : "text-slate-600 hover:bg-slate-50 hover:text-slate-900"
                }`}
                title={item.name}
              >
                <Icon className={`w-4 h-4 flex-shrink-0 ${
                  isActive ? "text-emerald-600" : "text-slate-400 group-hover:text-slate-600"
                }`} />
                {!isCollapsed && <span className="truncate">{item.name}</span>}
              </Link>
            )
          })}
        </nav>

        {/* User Info & Sign Out */}
        <div className="p-3 border-t border-slate-50 bg-slate-50/50">
          {!isCollapsed ? (
            <div className="space-y-3">
              <div className="flex items-center gap-2 px-1">
                <div className="w-8 h-8 rounded-full bg-emerald-600 text-white flex items-center justify-center font-bold text-xs uppercase flex-shrink-0">
                  {session?.user?.name?.substring(0, 2) || "US"}
                </div>
                <div className="flex flex-col overflow-hidden">
                  <span className="font-semibold text-xs text-slate-800 truncate">
                    {session?.user?.name || "User"}
                  </span>
                  <span className="text-[10px] text-slate-500 truncate">
                    {session?.user?.username || "@username"}
                  </span>
                </div>
              </div>
              <button
                onClick={handleLogout}
                className="w-full flex items-center justify-center gap-2 px-3 py-2 text-rose-600 hover:bg-rose-50 border border-transparent hover:border-rose-100 rounded-xl text-xs font-medium transition-all"
              >
                <LogOut className="w-4 h-4" />
                <span>Keluar</span>
              </button>
            </div>
          ) : (
            <button
              onClick={handleLogout}
              className="w-full py-2 flex items-center justify-center text-rose-500 hover:text-rose-700 hover:bg-rose-50 rounded-xl transition-all"
              title="Keluar"
            >
              <LogOut className="w-4 h-4" />
            </button>
          )}
        </div>
      </div>
    </>
  )
}
