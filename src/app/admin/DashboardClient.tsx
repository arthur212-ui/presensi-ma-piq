"use client"
import React from "react"
import { 
  Users, 
  UserCheck, 
  Layers, 
  BookOpen, 
  Calendar, 
  CheckCircle, 
  AlertCircle,
  FileText,
  Clock,
  ChevronRight,
  TrendingUp
} from "lucide-react"
import { PieChart, Pie, Cell, ResponsiveContainer, Legend, Tooltip } from "recharts"

interface DashboardProps {
  stats: {
    siswa: number
    guru: number
    kelas: number
    mapel: number
    jadwal: number
    completedSchedules: number
    totalSchedulesToday: number
    percentCompleted: number
    totalChecked: number
    totalHadir: number
    percentHadir: number
    hadirCount: number
    izinCount: number
    sakitCount: number
    alfaCount: number
  }
  unfilledSchedules: Array<{
    id: string
    hari: string
    jamKe: number
    waktuMulai: string
    waktuSelesai: string
    kelas: string
    guru: string
    mapel: string
  }>
}

export default function DashboardClient({ stats, unfilledSchedules }: DashboardProps) {
  // Chart data
  const chartData = [
    { name: "Hadir", value: stats.hadirCount, color: "#10b981" }, // Emerald 500
    { name: "Izin", value: stats.izinCount, color: "#3b82f6" },  // Blue 500
    { name: "Sakit", value: stats.sakitCount, color: "#eab308" }, // Yellow 500
    { name: "Alfa", value: stats.alfaCount, color: "#ef4444" }    // Rose 500
  ].filter(item => item.value > 0)

  const cardStats = [
    { name: "Siswa Terdaftar", value: stats.siswa, icon: Users, color: "text-emerald-600 bg-emerald-50" },
    { name: "Guru Pengajar", value: stats.guru, icon: UserCheck, color: "text-blue-600 bg-blue-50" },
    { name: "Total Kelas", value: stats.kelas, icon: Layers, color: "text-indigo-600 bg-indigo-50" },
    { name: "Mata Pelajaran", value: stats.mapel, icon: BookOpen, color: "text-amber-600 bg-amber-50" },
  ]

  return (
    <div className="space-y-6">
      {/* Overview stats */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        {cardStats.map((stat, i) => {
          const Icon = stat.icon
          return (
            <div key={i} className="bg-white border border-slate-100 p-4 rounded-2xl flex items-center justify-between shadow-sm">
              <div className="space-y-1">
                <span className="text-[10px] font-semibold text-slate-400 uppercase tracking-wider block">
                  {stat.name}
                </span>
                <span className="text-xl font-bold text-slate-800">{stat.value}</span>
              </div>
              <div className={`p-2.5 rounded-xl ${stat.color}`}>
                <Icon className="w-5 h-5" />
              </div>
            </div>
          )
        })}
      </div>

      {/* Attendance Performance Metrics */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Today's Presensi Stats */}
        <div className="bg-white border border-slate-100 p-5 rounded-2xl shadow-sm flex flex-col justify-between">
          <div className="space-y-1.5">
            <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wider">Presensi Hari Ini</span>
            <h3 className="text-sm font-bold text-slate-800">Status Kehadiran Hari Ini</h3>
          </div>

          <div className="py-4 flex flex-col items-center">
            {chartData.length > 0 ? (
              <div className="w-full h-44 relative">
                <ResponsiveContainer width="100%" height="100%">
                  <PieChart>
                    <Pie
                      data={chartData}
                      cx="50%"
                      cy="50%"
                      innerRadius={45}
                      outerRadius={65}
                      paddingAngle={3}
                      dataKey="value"
                    >
                      {chartData.map((entry, index) => (
                        <Cell key={`cell-${index}`} fill={entry.color} />
                      ))}
                    </Pie>
                    <Tooltip 
                      contentStyle={{ background: "#fff", border: "1px solid #e2e8f0", borderRadius: "12px", fontSize: "11px" }}
                    />
                  </PieChart>
                </ResponsiveContainer>
                <div className="absolute inset-0 flex flex-col items-center justify-center pointer-events-none mt-[-10px]">
                  <span className="text-2xl font-extrabold text-slate-800">{stats.percentHadir}%</span>
                  <span className="text-[9px] font-semibold text-slate-400 uppercase tracking-wider">Hadir</span>
                </div>
              </div>
            ) : (
              <div className="h-44 flex flex-col items-center justify-center text-center p-4">
                <AlertCircle className="w-8 h-8 text-slate-300 mb-2" />
                <span className="text-xs font-semibold text-slate-400">Belum ada data presensi terisi hari ini</span>
              </div>
            )}
          </div>

          <div className="border-t border-slate-50 pt-3 flex justify-between text-center">
            <div className="flex-1 border-r border-slate-50">
              <span className="text-[9px] text-slate-400 block font-semibold uppercase tracking-wider">Schedules hari ini</span>
              <span className="text-sm font-bold text-slate-800">{stats.completedSchedules}/{stats.totalSchedulesToday}</span>
            </div>
            <div className="flex-1">
              <span className="text-[9px] text-slate-400 block font-semibold uppercase tracking-wider">Isian Jurnal</span>
              <span className="text-sm font-bold text-slate-800">{stats.percentCompleted}%</span>
            </div>
          </div>
        </div>

        {/* Teachers who haven't completed attendance / Jurnal */}
        <div className="lg:col-span-2 bg-white border border-slate-100 p-5 rounded-2xl shadow-sm flex flex-col">
          <div className="flex items-center justify-between border-b border-slate-50 pb-3 mb-4">
            <div className="space-y-1">
              <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wider text-rose-500">Pemberitahuan Sistem</span>
              <h3 className="text-sm font-bold text-slate-800">Guru Belum Isi Presensi & Jurnal</h3>
            </div>
            <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-rose-50 text-rose-600">
              {unfilledSchedules.length} Jadwal
            </span>
          </div>

          <div className="flex-1 overflow-y-auto max-h-60 space-y-2 pr-1">
            {unfilledSchedules.length > 0 ? (
              unfilledSchedules.map((schedule) => (
                <div key={schedule.id} className="flex items-center justify-between p-3 bg-slate-50/50 hover:bg-slate-50 border border-slate-100 rounded-xl transition-all">
                  <div className="flex items-start gap-3">
                    <div className="p-2 bg-rose-50 text-rose-500 rounded-xl mt-0.5 flex-shrink-0">
                      <Clock className="w-4 h-4" />
                    </div>
                    <div className="space-y-0.5">
                      <h4 className="text-xs font-bold text-slate-800">{schedule.guru}</h4>
                      <p className="text-[11px] text-slate-500">
                        {schedule.mapel} — Kelas <strong className="text-slate-700">{schedule.kelas}</strong>
                      </p>
                    </div>
                  </div>
                  <div className="text-right">
                    <span className="text-[10px] font-bold bg-white border border-slate-200 px-2 py-1 rounded-lg block text-center text-slate-600">
                      Jam Ke-{schedule.jamKe}
                    </span>
                    <span className="text-[9px] text-slate-400 mt-1 block">
                      {schedule.waktuMulai} - {schedule.waktuSelesai}
                    </span>
                  </div>
                </div>
              ))
            ) : (
              <div className="flex flex-col items-center justify-center text-center h-44">
                <CheckCircle className="w-10 h-10 text-emerald-500 mb-2" />
                <h4 className="text-xs font-bold text-slate-800">Luar Biasa!</h4>
                <p className="text-[11px] text-slate-400 mt-1">Semua guru telah mengisi presensi dan jurnal mengajar hari ini.</p>
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  )
}
