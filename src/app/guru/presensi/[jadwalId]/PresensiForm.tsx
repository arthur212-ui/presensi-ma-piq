"use client"
import React, { useState } from "react"
import { useRouter } from "next/navigation"
import { ArrowLeft, BookOpen, Layers, CheckCircle2, Save, FileText, UserMinus } from "lucide-react"
import { useToast } from "@/components/Toast"
import { submitPresensi } from "../../actions"

interface Student {
  id: string
  nama: string
  status: string
  catatan: string
}

interface InitialData {
  kelasNama: string
  mapelNama: string
  jamKe: number
  jurnal: string
  students: Student[]
}

interface Props {
  jadwalId: string
  tanggal: string
  guruId: string
  initialData: InitialData
}

export default function PresensiForm({ jadwalId, tanggal, guruId, initialData }: Props) {
  const router = useRouter()
  const { toast } = useToast()

  // Form states
  const [jurnal, setJurnal] = useState(initialData.jurnal)
  const [students, setStudents] = useState<Student[]>(initialData.students)
  const [submitting, setSubmitting] = useState(false)

  // Status modifier
  const handleStatusChange = (studentId: string, status: string) => {
    setStudents(prev =>
      prev.map(s => {
        if (s.id === studentId) {
          return {
            ...s,
            status,
            // Clear note if no longer Alfa
            catatan: status === "ALFA" ? s.catatan : ""
          }
        }
        return s
      })
    )
  }

  // Note modifier
  const handleNoteChange = (studentId: string, catatan: string) => {
    setStudents(prev =>
      prev.map(s => (s.id === studentId ? { ...s, catatan } : s))
    )
  }

  // Submit form
  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!jurnal.trim()) {
      toast("Jurnal pembelajaran wajib diisi.", "error")
      return
    }

    setSubmitting(true)
    try {
      await submitPresensi({
        jadwalId,
        tanggal,
        guruId,
        jurnal,
        details: students.map(s => ({
          siswaId: s.id,
          status: s.status,
          catatan: s.catatan
        }))
      })

      toast("Presensi & Jurnal mengajar berhasil disimpan!")
      router.push("/guru")
      router.refresh()
    } catch (err) {
      toast("Gagal menyimpan presensi.", "error")
    } finally {
      setSubmitting(false)
    }
  }

  const statusOptions = [
    { label: "Hadir", value: "HADIR", color: "peer-checked:bg-emerald-600 peer-checked:text-white border-emerald-100 hover:bg-emerald-50 text-emerald-700 bg-emerald-50/20" },
    { label: "Izin", value: "IZIN", color: "peer-checked:bg-blue-600 peer-checked:text-white border-blue-100 hover:bg-blue-50 text-blue-700 bg-blue-50/20" },
    { label: "Sakit", value: "SAKIT", color: "peer-checked:bg-amber-500 peer-checked:text-white border-amber-100 hover:bg-amber-50 text-amber-700 bg-amber-50/20" },
    { label: "Alfa", value: "ALFA", color: "peer-checked:bg-rose-600 peer-checked:text-white border-rose-100 hover:bg-rose-50 text-rose-700 bg-rose-50/20" }
  ]

  // Count summary
  const totalHadir = students.filter(s => s.status === "HADIR").length
  const totalIzin = students.filter(s => s.status === "IZIN").length
  const totalSakit = students.filter(s => s.status === "SAKIT").length
  const totalAlfa = students.filter(s => s.status === "ALFA").length

  return (
    <div className="space-y-6 max-w-2xl">
      {/* Header section */}
      <div className="flex items-center gap-3">
        <button
          onClick={() => router.push("/guru")}
          className="p-2 border border-slate-200 bg-white hover:bg-slate-50 text-slate-600 rounded-xl transition-colors"
        >
          <ArrowLeft className="w-4 h-4" />
        </button>
        <div>
          <h1 className="text-base font-extrabold text-slate-800 tracking-tight">Presensi Siswa</h1>
          <p className="text-xs text-slate-400 mt-0.5">
            Kelas {initialData.kelasNama} — Mapel {initialData.mapelNama}
          </p>
        </div>
      </div>

      {/* Stats Quick Overview */}
      <div className="grid grid-cols-4 gap-2 bg-white border border-slate-100 p-3 rounded-2xl shadow-sm text-center">
        <div>
          <span className="text-[9px] text-slate-400 font-semibold block uppercase tracking-wider">Hadir</span>
          <span className="text-xs font-bold text-emerald-600">{totalHadir}</span>
        </div>
        <div>
          <span className="text-[9px] text-slate-400 font-semibold block uppercase tracking-wider">Izin</span>
          <span className="text-xs font-bold text-blue-600">{totalIzin}</span>
        </div>
        <div>
          <span className="text-[9px] text-slate-400 font-semibold block uppercase tracking-wider">Sakit</span>
          <span className="text-xs font-bold text-amber-500">{totalSakit}</span>
        </div>
        <div>
          <span className="text-[9px] text-slate-400 font-semibold block uppercase tracking-wider">Alfa</span>
          <span className="text-xs font-bold text-rose-600">{totalAlfa}</span>
        </div>
      </div>

      <form onSubmit={handleSubmit} className="space-y-6">
        {/* Student list card */}
        <div className="bg-white border border-slate-100 rounded-2xl shadow-sm overflow-hidden">
          <div className="p-4 border-b border-slate-50 bg-slate-50/20">
            <h3 className="text-xs font-bold text-slate-500 uppercase tracking-wider">Daftar Absensi Murid</h3>
          </div>
          
          <div className="divide-y divide-slate-50">
            {students.map((student, sIdx) => (
              <div key={student.id} className="p-4 space-y-3 transition-colors hover:bg-slate-50/20">
                <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
                  {/* Student Name */}
                  <div className="space-y-0.5">
                    <div className="flex items-center gap-1.5">
                      <span className="text-xs font-semibold text-slate-400 w-5 block">
                        {sIdx + 1}.
                      </span>
                      <h4 className="text-xs font-bold text-slate-800 leading-normal">
                        {student.nama}
                      </h4>
                    </div>
                    <span className="text-[10px] text-slate-400 font-medium pl-5 block">
                      IDS: {student.id}
                    </span>
                  </div>

                  {/* Status Options Pills */}
                  <div className="flex gap-1 pl-5 sm:pl-0">
                    {statusOptions.map(opt => (
                      <label key={opt.value} className="relative cursor-pointer">
                        <input
                          type="radio"
                          name={`status-${student.id}`}
                          value={opt.value}
                          className="peer sr-only"
                          checked={student.status === opt.value}
                          onChange={() => handleStatusChange(student.id, opt.value)}
                        />
                        <span className={`inline-flex px-3 py-1.5 rounded-xl border text-[11px] font-bold transition-all ${opt.color}`}>
                          {opt.label}
                        </span>
                      </label>
                    ))}
                  </div>
                </div>

                {/* Conditional "Catatan Guru" when student is Alfa */}
                {student.status === "ALFA" && (
                  <div className="pl-5 animate-in slide-in-from-top-2 duration-200">
                    <label className="block text-[9px] font-bold text-rose-600 uppercase tracking-wider mb-1 flex items-center gap-1">
                      <UserMinus className="w-3.5 h-3.5" />
                      <span>Catatan Khusus Alfa untuk {student.nama}</span>
                    </label>
                    <input
                      type="text"
                      placeholder="Contoh: Tanpa Keterangan / Membolos jam pelajaran"
                      required
                      className="w-full px-3 py-2 text-xs bg-rose-50/30 border border-rose-100 rounded-xl text-slate-800 placeholder-slate-400 focus:outline-none focus:border-rose-400 focus:ring-1 focus:ring-rose-400"
                      value={student.catatan}
                      onChange={(e) => handleNoteChange(student.id, e.target.value)}
                    />
                  </div>
                )}
              </div>
            ))}
          </div>
        </div>

        {/* Jurnal Pembelajaran Card */}
        <div className="bg-white border border-slate-100 p-5 rounded-2xl shadow-sm space-y-3">
          <div className="flex items-center gap-2 border-b border-slate-50 pb-2">
            <FileText className="w-4 h-4 text-emerald-500" />
            <h3 className="text-xs font-bold text-slate-500 uppercase tracking-wider">Jurnal Pembelajaran</h3>
          </div>
          
          <div>
            <label className="block text-[10px] font-semibold text-slate-500 uppercase tracking-wider mb-1">
              Jurnal Pelajaran Hari Ini (Wajib)
            </label>
            <textarea
              rows={3}
              required
              placeholder="Tuliskan materi pelajaran dan catatan jurnal kelas hari ini... Contoh: Membahas Quran Surah Al-Kahfi ayat 1-10, semua siswa mengulang hafalan."
              className="w-full px-3.5 py-3 text-xs bg-slate-50 border border-slate-100 rounded-xl text-slate-800 placeholder-slate-400 focus:outline-none focus:border-emerald-500 focus:ring-1 focus:ring-emerald-500 leading-relaxed"
              value={jurnal}
              onChange={(e) => setJurnal(e.target.value)}
            />
          </div>
        </div>

        {/* Submit */}
        <div className="flex justify-end gap-2 pt-2">
          <button
            type="button"
            onClick={() => router.push("/guru")}
            className="px-4 py-2.5 border border-slate-200 bg-white hover:bg-slate-50 text-slate-600 rounded-xl text-xs font-semibold transition-colors"
          >
            Batal
          </button>
          <button
            type="submit"
            disabled={submitting}
            className="flex items-center gap-1.5 px-5 py-2.5 bg-emerald-600 hover:bg-emerald-500 disabled:bg-emerald-800 text-white rounded-xl text-xs font-bold transition-colors shadow-lg shadow-emerald-600/10"
          >
            <Save className="w-4 h-4" />
            <span>{submitting ? "Menyimpan..." : "Simpan Presensi"}</span>
          </button>
        </div>
      </form>
    </div>
  )
}
