"use client"
import React, { useState, useEffect, useCallback } from "react"
import { 
  FileSpreadsheet, 
  FileDown, 
  Calendar, 
  Layers, 
  User, 
  Loader2,
  TrendingUp,
  Award
} from "lucide-react"
import { useToast } from "@/components/Toast"
import { TableSkeleton } from "@/components/Skeletons"
import { exportDailyToExcel, exportMonthlyToExcel, exportSemesterToExcel, exportTeacherToExcel } from "@/lib/excelClient"
import { exportDailyToPDF, exportMonthlyToPDF, exportSemesterToPDF, exportTeacherToPDF } from "@/lib/pdfClient"
import { getDailyReportData, getMonthlyReportData, getSemesterReportData, getTeacherReportData } from "./actions"

interface Option {
  id: string
  nama: string
}

interface Props {
  kelasList: Option[]
  guruList: Option[]
}

type TabType = "daily" | "monthly" | "semester" | "teacher"

export default function LaporanClient({ kelasList, guruList }: Props) {
  const { toast } = useToast()

  // Tab State
  const [activeTab, setActiveTab] = useState<TabType>("daily")
  const [loading, setLoading] = useState(false)

  // Filter States
  const [tanggal, setTanggal] = useState("")
  const [kelasId, setKelasId] = useState("")
  const [bulan, setBulan] = useState("")
  const [semester, setSemester] = useState<"Ganjil" | "Genap">("Ganjil")
  const [tahun, setTahun] = useState("2026")
  const [guruId, setGuruId] = useState("")

  // Data States
  const [dailyData, setDailyData] = useState<{ headers: any[]; rows: any[]; kelasNama?: string }>({ headers: [], rows: [] })
  const [monthlyData, setMonthlyData] = useState<any[]>([])
  const [semesterData, setSemesterData] = useState<any[]>([])
  const [teacherData, setTeacherData] = useState<any[]>([])

  // Set default values on client mount
  useEffect(() => {
    const today = new Date()
    const y = today.getFullYear()
    const m = String(today.getMonth() + 1).padStart(2, "0")
    const d = String(today.getDate()).padStart(2, "0")
    
    setTanggal(`${y}-${m}-${d}`)
    setBulan(`${y}-${m}`)
    setTahun(String(y))

    if (kelasList.length > 0) setKelasId(kelasList[0].id)
    if (guruList.length > 0) setGuruId(guruList[0].id)
  }, [kelasList, guruList])

  // Fetch report data based on active tab and filters
  const loadReport = useCallback(async () => {
    if (!kelasId && !guruId) return
    setLoading(true)
    try {
      if (activeTab === "daily") {
        const res = await getDailyReportData(tanggal, kelasId)
        setDailyData(res)
      } else if (activeTab === "monthly") {
        const res = await getMonthlyReportData(bulan, kelasId)
        setMonthlyData(res)
      } else if (activeTab === "semester") {
        const res = await getSemesterReportData(tahun, semester, kelasId)
        setSemesterData(res)
      } else if (activeTab === "teacher") {
        const res = await getTeacherReportData(guruId, bulan)
        setTeacherData(res)
      }
    } catch (err) {
      toast("Gagal memuat data laporan.", "error")
    } finally {
      setLoading(false)
    }
  }, [activeTab, tanggal, kelasId, bulan, semester, tahun, guruId, toast])

  // Trigger loads on filter change
  useEffect(() => {
    loadReport()
  }, [loadReport])

  // EXPORT HANDLERS
  const handleExportExcel = () => {
    if (activeTab === "daily") {
      const selectedKelas = kelasList.find(k => k.id === kelasId)?.nama || "Kelas"
      const title = `Rekap Harian Kelas ${selectedKelas} Tanggal ${tanggal}`
      // Format daily report grid rows to flat structure for Excel
      const excelRows = dailyData.rows.map(row => {
        // We'll summarize their day
        let summary = ""
        dailyData.headers.slice(1).forEach(h => {
          summary += `${h.label}: ${row[h.key]?.status || "-"}; `
        })
        return {
          siswaId: row.siswaId,
          siswaNama: row.nama,
          status: "Terlampir di kolom catatan",
          catatan: summary
        }
      })
      exportDailyToExcel(excelRows, title)
    } else if (activeTab === "monthly") {
      const selectedKelas = kelasList.find(k => k.id === kelasId)?.nama || "Kelas"
      const title = `Rekap Bulanan Kelas ${selectedKelas} Bulan ${bulan}`
      exportMonthlyToExcel(monthlyData, title)
    } else if (activeTab === "semester") {
      const selectedKelas = kelasList.find(k => k.id === kelasId)?.nama || "Kelas"
      const title = `Rekap Semester ${semester} Kelas ${selectedKelas} Tahun ${tahun}`
      exportSemesterToExcel(semesterData, title)
    } else if (activeTab === "teacher") {
      const selectedGuru = guruList.find(g => g.id === guruId)?.nama || "Guru"
      const title = `Rekap Mengajar & Jurnal ${selectedGuru} ${bulan ? `Bulan ${bulan}` : ""}`
      exportTeacherToExcel(teacherData, title)
    }
    toast("Dokumen Excel berhasil diexport.")
  }

  const handleExportPDF = () => {
    if (activeTab === "daily") {
      const selectedKelas = kelasList.find(k => k.id === kelasId)?.nama || "Kelas"
      const title = `Rekap Harian Kelas ${selectedKelas} Tanggal ${tanggal}`
      const pdfRows = dailyData.rows.map(row => {
        let summary = ""
        dailyData.headers.slice(1).forEach(h => {
          summary += `${h.label.split(" ")[1]}:${row[h.key]?.status?.substring(0,1) || "-"} `
        })
        return {
          siswaId: row.siswaId,
          siswaNama: row.nama,
          status: "Absensi jam detail",
          catatan: summary
        }
      })
      exportDailyToPDF(pdfRows, title)
    } else if (activeTab === "monthly") {
      const selectedKelas = kelasList.find(k => k.id === kelasId)?.nama || "Kelas"
      const title = `Rekap Bulanan Kelas ${selectedKelas} Bulan ${bulan}`
      exportMonthlyToPDF(monthlyData, title)
    } else if (activeTab === "semester") {
      const selectedKelas = kelasList.find(k => k.id === kelasId)?.nama || "Kelas"
      const title = `Rekap Semester ${semester} Kelas ${selectedKelas} Tahun ${tahun}`
      exportSemesterToPDF(semesterData, title)
    } else if (activeTab === "teacher") {
      const selectedGuru = guruList.find(g => g.id === guruId)?.nama || "Guru"
      const title = `Rekap Jurnal ${selectedGuru} ${bulan ? `Bulan ${bulan}` : ""}`
      exportTeacherToPDF(teacherData, title)
    }
    toast("Dokumen PDF berhasil diexport.")
  }

  // Attendance status badge helper
  const getStatusBadge = (status: string) => {
    switch (status) {
      case "HADIR":
        return <span className="text-emerald-600 font-bold">H</span>
      case "IZIN":
        return <span className="text-blue-600 font-bold">I</span>
      case "SAKIT":
        return <span className="text-amber-500 font-bold">S</span>
      case "ALFA":
        return <span className="text-rose-600 font-bold">A</span>
      default:
        return <span className="text-slate-300 font-medium">-</span>
    }
  }

  return (
    <div className="space-y-6">
      {/* Title */}
      <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-4">
        <div>
          <h1 className="text-base font-extrabold text-slate-800 tracking-tight">Rekap Laporan</h1>
          <p className="text-xs text-slate-400 mt-0.5">Analisis presensi kelas, rekap harian/bulanan/semester, dan jurnal guru</p>
        </div>
        <div className="flex gap-2">
          <button
            onClick={handleExportExcel}
            className="flex items-center gap-1.5 px-3.5 py-2 border border-slate-200 bg-white hover:bg-slate-50 text-slate-700 rounded-xl text-xs font-semibold transition-colors"
          >
            <FileSpreadsheet className="w-4 h-4 text-emerald-600" />
            <span>Export Excel</span>
          </button>
          <button
            onClick={handleExportPDF}
            className="flex items-center gap-1.5 px-3.5 py-2 border border-slate-200 bg-white hover:bg-slate-50 text-slate-700 rounded-xl text-xs font-semibold transition-colors"
          >
            <FileDown className="w-4 h-4 text-rose-500" />
            <span>Export PDF</span>
          </button>
        </div>
      </div>

      {/* Tabs */}
      <div className="flex gap-1.5 p-1 bg-slate-100 rounded-xl max-w-lg">
        <button
          onClick={() => setActiveTab("daily")}
          className={`flex-1 py-2 text-center rounded-lg text-xs font-semibold transition-all ${
            activeTab === "daily" ? "bg-white text-emerald-700 shadow-sm" : "text-slate-500 hover:text-slate-800"
          }`}
        >
          Harian
        </button>
        <button
          onClick={() => setActiveTab("monthly")}
          className={`flex-1 py-2 text-center rounded-lg text-xs font-semibold transition-all ${
            activeTab === "monthly" ? "bg-white text-emerald-700 shadow-sm" : "text-slate-500 hover:text-slate-800"
          }`}
        >
          Bulanan
        </button>
        <button
          onClick={() => setActiveTab("semester")}
          className={`flex-1 py-2 text-center rounded-lg text-xs font-semibold transition-all ${
            activeTab === "semester" ? "bg-white text-emerald-700 shadow-sm" : "text-slate-500 hover:text-slate-800"
          }`}
        >
          Semester
        </button>
        <button
          onClick={() => setActiveTab("teacher")}
          className={`flex-1 py-2 text-center rounded-lg text-xs font-semibold transition-all ${
            activeTab === "teacher" ? "bg-white text-emerald-700 shadow-sm" : "text-slate-500 hover:text-slate-800"
          }`}
        >
          Jurnal Guru
        </button>
      </div>

      {/* Dynamic Filters Bar */}
      <div className="bg-white border border-slate-100 p-4 rounded-2xl shadow-sm grid grid-cols-1 sm:grid-cols-2 md:grid-cols-4 gap-3">
        {/* Kelas Filter (Used in Daily, Monthly, Semester) */}
        {activeTab !== "teacher" && (
          <div className="space-y-1">
            <label className="block text-[9px] font-bold text-slate-400 uppercase tracking-wider">Kelas</label>
            <div className="relative">
              <span className="absolute inset-y-0 left-0 pl-3 flex items-center text-slate-400 pointer-events-none">
                <Layers className="w-4 h-4" />
              </span>
              <select
                className="w-full pl-9 pr-3 py-2 bg-slate-50 border border-slate-100 rounded-xl text-xs text-slate-700 focus:outline-none focus:border-emerald-500 appearance-none font-medium"
                value={kelasId}
                onChange={e => setKelasId(e.target.value)}
              >
                {kelasList.map(k => (
                  <option key={k.id} value={k.id}>{k.nama}</option>
                ))}
              </select>
            </div>
          </div>
        )}

        {/* Guru Filter (Only used in Teacher Jurnal tab) */}
        {activeTab === "teacher" && (
          <div className="space-y-1">
            <label className="block text-[9px] font-bold text-slate-400 uppercase tracking-wider">Guru Pengajar</label>
            <div className="relative">
              <span className="absolute inset-y-0 left-0 pl-3 flex items-center text-slate-400 pointer-events-none">
                <User className="w-4 h-4" />
              </span>
              <select
                className="w-full pl-9 pr-3 py-2 bg-slate-50 border border-slate-100 rounded-xl text-xs text-slate-700 focus:outline-none focus:border-emerald-500 appearance-none font-medium"
                value={guruId}
                onChange={e => setGuruId(e.target.value)}
              >
                {guruList.map(g => (
                  <option key={g.id} value={g.id}>{g.nama}</option>
                ))}
              </select>
            </div>
          </div>
        )}

        {/* Date Selector (Only used in Daily Tab) */}
        {activeTab === "daily" && (
          <div className="space-y-1">
            <label className="block text-[9px] font-bold text-slate-400 uppercase tracking-wider">Tanggal</label>
            <div className="relative">
              <span className="absolute inset-y-0 left-0 pl-3 flex items-center text-slate-400 pointer-events-none">
                <Calendar className="w-4 h-4" />
              </span>
              <input
                type="date"
                className="w-full pl-9 pr-3 py-2 bg-slate-50 border border-slate-100 rounded-xl text-xs text-slate-700 focus:outline-none focus:border-emerald-500 font-medium"
                value={tanggal}
                onChange={e => setTanggal(e.target.value)}
              />
            </div>
          </div>
        )}

        {/* Month Selector (Used in Monthly & Teacher tabs) */}
        {(activeTab === "monthly" || activeTab === "teacher") && (
          <div className="space-y-1">
            <label className="block text-[9px] font-bold text-slate-400 uppercase tracking-wider">Bulan</label>
            <div className="relative">
              <span className="absolute inset-y-0 left-0 pl-3 flex items-center text-slate-400 pointer-events-none">
                <Calendar className="w-4 h-4" />
              </span>
              <input
                type="month"
                className="w-full pl-9 pr-3 py-2 bg-slate-50 border border-slate-100 rounded-xl text-xs text-slate-700 focus:outline-none focus:border-emerald-500 font-medium"
                value={bulan}
                onChange={e => setBulan(e.target.value)}
              />
            </div>
          </div>
        )}

        {/* Year Selector (Only used in Semester Tab) */}
        {activeTab === "semester" && (
          <div className="space-y-1">
            <label className="block text-[9px] font-bold text-slate-400 uppercase tracking-wider">Tahun</label>
            <div className="relative">
              <span className="absolute inset-y-0 left-0 pl-3 flex items-center text-slate-400 pointer-events-none">
                <Calendar className="w-4 h-4" />
              </span>
              <input
                type="number"
                min="2020"
                max="2030"
                className="w-full pl-9 pr-3 py-2 bg-slate-50 border border-slate-100 rounded-xl text-xs text-slate-700 focus:outline-none focus:border-emerald-500 font-medium"
                value={tahun}
                onChange={e => setTahun(e.target.value)}
              />
            </div>
          </div>
        )}

        {/* Semester Selection (Only used in Semester Tab) */}
        {activeTab === "semester" && (
          <div className="space-y-1">
            <label className="block text-[9px] font-bold text-slate-400 uppercase tracking-wider">Semester</label>
            <div className="grid grid-cols-2 gap-1 bg-slate-50 p-1 rounded-xl border border-slate-100 h-9">
              <button
                type="button"
                onClick={() => setSemester("Ganjil")}
                className={`py-0.5 text-center rounded-lg text-[10px] font-bold transition-all ${
                  semester === "Ganjil" ? "bg-white text-emerald-700 shadow-sm" : "text-slate-500 hover:text-slate-800"
                }`}
              >
                Ganjil
              </button>
              <button
                type="button"
                onClick={() => setSemester("Genap")}
                className={`py-0.5 text-center rounded-lg text-[10px] font-bold transition-all ${
                  semester === "Genap" ? "bg-white text-emerald-700 shadow-sm" : "text-slate-500 hover:text-slate-800"
                }`}
              >
                Genap
              </button>
            </div>
          </div>
        )}
      </div>

      {/* Report content */}
      {loading ? (
        <TableSkeleton rows={5} cols={5} />
      ) : (
        <div className="bg-white border border-slate-100 rounded-2xl overflow-hidden shadow-sm">
          {/* TAB 1: DAILY MATRIX REPORT */}
          {activeTab === "daily" && (
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse min-w-[700px]">
                <thead>
                  <tr className="bg-slate-50/50 border-b border-slate-100 text-[10px] font-bold text-slate-400 uppercase tracking-wider">
                    <th className="p-3 w-16 text-center">No</th>
                    <th className="p-3 w-48">Nama Siswa</th>
                    {dailyData.headers.slice(1).map((h, i) => (
                      <th key={i} className="p-3 text-center border-l border-slate-100/50">{h.label}</th>
                    ))}
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-50 text-xs">
                  {dailyData.rows.length > 0 ? (
                    dailyData.rows.map((row, idx) => (
                      <tr key={row.siswaId} className="hover:bg-slate-50/30 text-slate-700">
                        <td className="p-3 text-center text-slate-400 font-semibold">{idx + 1}</td>
                        <td className="p-3 font-semibold text-slate-800">{row.nama}</td>
                        {dailyData.headers.slice(1).map((h) => {
                          const val = row[h.key]
                          return (
                            <td 
                              key={h.key} 
                              className="p-3 text-center border-l border-slate-50 last:border-r-0 group cursor-default"
                              title={val?.catatan ? `Catatan: ${val.catatan}` : undefined}
                            >
                              <div className="flex flex-col items-center justify-center">
                                {getStatusBadge(val?.status)}
                                {val?.catatan && (
                                  <span className="text-[8px] text-slate-400 truncate max-w-[80px] mt-0.5">
                                    {val.catatan}
                                  </span>
                                )}
                              </div>
                            </td>
                          )
                        })}
                      </tr>
                    ))
                  ) : (
                    <tr>
                      <td colSpan={2 + dailyData.headers.length} className="p-8 text-center text-slate-400">
                        Tidak ada data presensi terisi untuk kelas dan tanggal terpilih.
                      </td>
                    </tr>
                  )}
                </tbody>
              </table>
            </div>
          )}

          {/* TAB 2 & 3: MONTHLY & SEMESTER REPORT */}
          {(activeTab === "monthly" || activeTab === "semester") && (
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse">
                <thead>
                  <tr className="bg-slate-50/50 border-b border-slate-100 text-[10px] font-bold text-slate-400 uppercase tracking-wider">
                    <th className="p-3 w-16 text-center">No</th>
                    <th className="p-3 w-32">IDS</th>
                    <th className="p-3">Nama Siswa</th>
                    <th className="p-3 w-20 text-center text-emerald-600">Hadir</th>
                    <th className="p-3 w-20 text-center text-amber-500">Sakit</th>
                    <th className="p-3 w-20 text-center text-blue-600">Izin</th>
                    <th className="p-3 w-20 text-center text-rose-600">Alfa</th>
                    <th className="p-3 w-36 text-center">% Kehadiran</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-50 text-xs text-slate-700">
                  {((activeTab === "monthly" ? monthlyData : semesterData)).length > 0 ? (
                    ((activeTab === "monthly" ? monthlyData : semesterData)).map((row, idx) => (
                      <tr key={row.siswaId} className="hover:bg-slate-50/30">
                        <td className="p-3 text-center text-slate-400 font-semibold">{idx + 1}</td>
                        <td className="p-3 font-semibold text-slate-800">{row.siswaId}</td>
                        <td className="p-3 font-medium text-slate-800">{row.siswaNama}</td>
                        <td className="p-3 text-center font-bold text-emerald-600">{row.hadir}</td>
                        <td className="p-3 text-center font-bold text-amber-500">{row.sakit}</td>
                        <td className="p-3 text-center font-bold text-blue-600">{row.izin}</td>
                        <td className="p-3 text-center font-bold text-rose-600">{row.alfa}</td>
                        <td className="p-3 text-center">
                          <span className={`px-2 py-0.5 rounded-full font-bold text-[10px] ${
                            row.presentase >= 85 
                              ? "bg-emerald-50 text-emerald-700 border border-emerald-100" 
                              : row.presentase >= 70 
                              ? "bg-amber-50 text-amber-700 border border-amber-100"
                              : "bg-rose-50 text-rose-700 border border-rose-100"
                          }`}>
                            {row.presentase}%
                          </span>
                        </td>
                      </tr>
                    ))
                  ) : (
                    <tr>
                      <td colSpan={8} className="p-8 text-center text-slate-400">
                        Tidak ada rekaman data presensi untuk periode filter terpilih.
                      </td>
                    </tr>
                  )}
                </tbody>
              </table>
            </div>
          )}

          {/* TAB 4: TEACHER JOURNAL LOGS */}
          {activeTab === "teacher" && (
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse">
                <thead>
                  <tr className="bg-slate-50/50 border-b border-slate-100 text-[10px] font-bold text-slate-400 uppercase tracking-wider">
                    <th className="p-3 w-16 text-center">No</th>
                    <th className="p-3 w-28 text-center">Tanggal</th>
                    <th className="p-3 w-20 text-center">Hari</th>
                    <th className="p-3 w-16 text-center">Jam</th>
                    <th className="p-3 w-20 text-center">Kelas</th>
                    <th className="p-3 w-32">Mapel</th>
                    <th className="p-3">Jurnal Pembelajaran</th>
                    <th className="p-3 w-24 text-center">Status</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-50 text-xs text-slate-700">
                  {teacherData.length > 0 ? (
                    teacherData.map((row, idx) => (
                      <tr key={idx} className="hover:bg-slate-50/30">
                        <td className="p-3 text-center text-slate-400 font-semibold">{idx + 1}</td>
                        <td className="p-3 text-center font-medium text-slate-800">{row.tanggal}</td>
                        <td className="p-3 text-center font-medium text-slate-700">{row.hari}</td>
                        <td className="p-3 text-center font-semibold text-slate-700">Ke-{row.jamKe}</td>
                        <td className="p-3 text-center font-semibold text-slate-800">{row.kelas}</td>
                        <td className="p-3 font-semibold text-slate-800">{row.mapel}</td>
                        <td className="p-3 text-slate-600 leading-relaxed font-medium">{row.jurnal || "-"}</td>
                        <td className="p-3 text-center">
                          <span className="inline-flex px-2 py-0.5 rounded-full text-[9px] font-bold bg-emerald-50 text-emerald-600 border border-emerald-100">
                            Isi
                          </span>
                        </td>
                      </tr>
                    ))
                  ) : (
                    <tr>
                      <td colSpan={8} className="p-8 text-center text-slate-400">
                        Guru belum melakukan pengisian absensi & jurnal mengajar untuk filter bulan ini.
                      </td>
                    </tr>
                  )}
                </tbody>
              </table>
            </div>
          )}
        </div>
      )}
    </div>
  )
}
