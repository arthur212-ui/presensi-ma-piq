import React from "react"
import { getServerSession } from "next-auth/next"
import { authOptions } from "@/lib/auth"
import { getGuruSchedulesToday } from "./actions"
import Link from "next/link"
import { Calendar, Clock, BookOpen, Layers, CheckCircle2, ChevronRight } from "lucide-react"

export const revalidate = 0

export default async function GuruDashboardPage() {
  const session = await getServerSession(authOptions)
  const guruId = session?.user?.guruId || ""
  const guruNama = session?.user?.guruNama || "Guru"

  const schedules = await getGuruSchedulesToday(guruId)

  const today = new Date()
  const days = ["Minggu", "Senin", "Selasa", "Rabu", "Kamis", "Jumat", "Sabtu"]
  const hariIni = days[today.getDay()]
  const tanggal = `${today.getDate()} ${today.toLocaleString("id-ID", { month: "long" })} ${today.getFullYear()}`

  return (
    <div className="space-y-6">
      {/* Welcome banner */}
      <div>
        <h1 className="text-base font-extrabold text-slate-800 tracking-tight">Assalamualaikum, {guruNama}</h1>
        <p className="text-xs text-slate-400 mt-0.5">
          Hari {hariIni}, {tanggal} — Jadwal Mengajar Anda Hari Ini
        </p>
      </div>

      {/* Cards list */}
      <div className="space-y-4 max-w-2xl">
        <h3 className="text-xs font-bold text-slate-400 uppercase tracking-wider">Jadwal Mengajar Hari Ini</h3>
        
        {schedules.length > 0 ? (
          <div className="grid grid-cols-1 gap-3">
            {schedules.map((schedule) => (
              <div 
                key={schedule.id}
                className="bg-white border border-slate-100 p-4 rounded-2xl flex items-center justify-between shadow-sm hover-lift"
              >
                <div className="flex items-start gap-4">
                  <div className="p-3 bg-emerald-50 rounded-2xl text-emerald-600 flex-shrink-0 mt-1">
                    <BookOpen className="w-5 h-5" />
                  </div>
                  <div className="space-y-1">
                    <h4 className="text-sm font-bold text-slate-800 leading-snug">{schedule.mapel}</h4>
                    
                    <div className="flex flex-wrap items-center gap-3 text-slate-400 text-[11px] font-medium">
                      <span className="flex items-center gap-1">
                        <Layers className="w-3.5 h-3.5" />
                        <span>Kelas {schedule.kelas}</span>
                      </span>
                      <span className="flex items-center gap-1">
                        <Clock className="w-3.5 h-3.5" />
                        <span>Jam {schedule.jamKe} ({schedule.waktu})</span>
                      </span>
                    </div>
                  </div>
                </div>

                <div className="flex items-center gap-3">
                  {schedule.sudahIsi && (
                    <span className="hidden sm:inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-[10px] font-bold bg-emerald-50 text-emerald-600 border border-emerald-100">
                      <CheckCircle2 className="w-3.5 h-3.5" />
                      <span>Selesai</span>
                    </span>
                  )}
                  <Link
                    href={`/guru/presensi/${schedule.id}`}
                    className={`flex items-center gap-1 px-4 py-2 rounded-xl text-xs font-bold transition-all shadow-sm ${
                      schedule.sudahIsi
                        ? "border border-slate-200 bg-white hover:bg-slate-50 text-slate-700"
                        : "bg-emerald-600 hover:bg-emerald-500 text-white shadow-emerald-600/10"
                    }`}
                  >
                    <span>{schedule.sudahIsi ? "Ubah Presensi" : "Buka Presensi"}</span>
                    <ChevronRight className="w-3.5 h-3.5" />
                  </Link>
                </div>
              </div>
            ))}
          </div>
        ) : (
          <div className="bg-white border border-slate-100 rounded-2xl p-8 text-center max-w-md shadow-sm">
            <Calendar className="w-10 h-10 text-slate-300 mx-auto mb-2.5" />
            <h4 className="text-xs font-bold text-slate-800">Tidak ada jadwal</h4>
            <p className="text-[11px] text-slate-400 mt-1">Anda tidak memiliki jadwal mengajar terdaftar pada hari {hariIni}.</p>
          </div>
        )}
      </div>
    </div>
  )
}
