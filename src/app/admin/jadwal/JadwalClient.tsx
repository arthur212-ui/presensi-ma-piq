"use client"
import React, { useState, useEffect, useCallback } from "react"
import { 
  Plus, 
  Trash2, 
  Edit3, 
  Download, 
  Upload, 
  Calendar,
  AlertTriangle,
  X
} from "lucide-react"
import { useToast } from "@/components/Toast"
import ConfirmDialog from "@/components/ConfirmDialog"
import { TableSkeleton } from "@/components/Skeletons"
import { downloadTemplate } from "@/lib/excelClient"
import * as XLSX from "xlsx"
import { 
  getJadwalList, 
  createJadwal, 
  updateJadwal, 
  deleteJadwal, 
  bulkDeleteJadwal, 
  importJadwal 
} from "../actions"

interface KelasOption {
  id: string
  nama: string
}

interface JamOption {
  id: string
  jamKe: number
  waktuMulai: string
  waktuSelesai: string
}

interface GuruOption {
  id: string
  nama: string
}

interface MapelOption {
  id: string
  nama: string
}

interface Schedule {
  id: string
  kelasId: string
  kelasNama: string
  hari: string
  jamId: string
  jamKe: number
  waktu: string
  guruId: string
  guruNama: string
  mapelId: string
  mapelNama: string
}

interface Props {
  kelasList: KelasOption[]
  jamList: JamOption[]
  guruList: GuruOption[]
  mapelList: MapelOption[]
}

export default function JadwalClient({ kelasList, jamList, guruList, mapelList }: Props) {
  const { toast } = useToast()

  // Day filter (default Monday)
  const [selectedHari, setSelectedHari] = useState("Senin")
  
  // Schedules state
  const [schedules, setSchedules] = useState<Schedule[]>([])
  const [loading, setLoading] = useState(true)

  // Modals
  const [isAddOpen, setIsAddOpen] = useState(false)
  const [isEditOpen, setIsEditOpen] = useState(false)
  const [isImportOpen, setIsImportOpen] = useState(false)
  const [deleteTarget, setDeleteTarget] = useState<string | null>(null)

  // Form states
  const [formKelasId, setFormKelasId] = useState("")
  const [formJamId, setFormJamId] = useState("")
  const [formGuruId, setFormGuruId] = useState("")
  const [formMapelId, setFormMapelId] = useState("")
  const [editId, setEditId] = useState("")

  // Excel
  const [importFile, setImportFile] = useState<File | null>(null)
  const [importErrors, setImportErrors] = useState<string[]>([])
  const [importLoading, setImportLoading] = useState(false)

  // Fetch Schedules for selected day
  const fetchSchedules = useCallback(async () => {
    setLoading(true)
    try {
      const res = await getJadwalList(selectedHari)
      setSchedules(res)
    } catch (err) {
      toast("Gagal memuat jadwal pelajaran.", "error")
    } finally {
      setLoading(false)
    }
  }, [selectedHari, toast])

  useEffect(() => {
    fetchSchedules()
  }, [fetchSchedules])

  // Build grid map key: `${kelasId}-${jamId}` -> Schedule
  const gridMap = new Map<string, Schedule>()
  schedules.forEach(s => {
    gridMap.set(`${s.kelasId}-${s.jamId}`, s)
  })

  // Open add modal at specific cell
  const openAddAtCell = (kelasId: string, jamId: string) => {
    setFormKelasId(kelasId)
    setFormJamId(jamId)
    setFormGuruId("")
    setFormMapelId("")
    setIsAddOpen(true)
  }

  // Create Submit
  const handleAddSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    try {
      await createJadwal({
        kelasId: formKelasId,
        hari: selectedHari,
        jamId: formJamId,
        guruId: formGuruId,
        mapelId: formMapelId
      })
      toast("Jadwal pelajaran berhasil ditambahkan.")
      setIsAddOpen(false)
      fetchSchedules()
    } catch (err: any) {
      toast(err.message || "Gagal menambahkan jadwal.", "error")
    }
  }

  // Open edit
  const openEdit = (schedule: Schedule) => {
    setEditId(schedule.id)
    setFormKelasId(schedule.kelasId)
    setFormJamId(schedule.jamId)
    setFormGuruId(schedule.guruId)
    setFormMapelId(schedule.mapelId)
    setIsEditOpen(true)
  }

  // Edit Submit
  const handleEditSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    try {
      await updateJadwal(editId, {
        kelasId: formKelasId,
        hari: selectedHari,
        jamId: formJamId,
        guruId: formGuruId,
        mapelId: formMapelId
      })
      toast("Jadwal pelajaran berhasil diperbarui.")
      setIsEditOpen(false)
      fetchSchedules()
    } catch (err: any) {
      toast(err.message || "Gagal memperbarui jadwal.", "error")
    }
  }

  // Delete Individual
  const handleDeleteConfirm = async () => {
    if (!deleteTarget) return
    try {
      await deleteJadwal(deleteTarget)
      toast("Jadwal pelajaran berhasil dihapus.")
      setDeleteTarget(null)
      fetchSchedules()
    } catch (err) {
      toast("Gagal menghapus jadwal pelajaran.", "error")
    }
  }

  // Excel Import
  const handleImportSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!importFile) return
    setImportLoading(true)
    setImportErrors([])

    const reader = new FileReader()
    reader.onload = async (evt) => {
      try {
        const buffer = evt.target?.result as ArrayBuffer
        const wb = XLSX.read(buffer, { type: "array" })
        const sheetName = wb.SheetNames[0]
        const ws = wb.Sheets[sheetName]
        const rows = XLSX.utils.sheet_to_json<any>(ws)

        const formattedRows = rows.map((row: any) => ({
          kelasNama: row["Kelas"] || row["kelas"],
          hari: row["Hari"] || row["hari"],
          jamKe: Number(row["Jam Pelajaran Ke"] || row["jamKe"] || row["Jam Ke"]),
          guruNama: row["Nama Guru"] || row["namaGuru"] || row["Guru"],
          mapelNama: row["Mata Pelajaran"] || row["mapel"] || row["Mapel"]
        }))

        const res = await importJadwal(formattedRows)
        if (res.success) {
          toast("Jadwal pelajaran berhasil diimport.")
          setIsImportOpen(false)
          setImportFile(null)
          fetchSchedules()
        } else if (res.errors) {
          setImportErrors(res.errors)
          toast("Gagal mengimport jadwal. Periksa log kesalahan.", "error")
        }
      } catch (err) {
        toast("File Excel tidak valid.", "error")
      } finally {
        setImportLoading(false)
      }
    }
    reader.readAsArrayBuffer(importFile)
  }

  const hariList = ["Senin", "Selasa", "Rabu", "Kamis", "Sabtu"]

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-4">
        <div>
          <h1 className="text-base font-extrabold text-slate-800 tracking-tight">Jadwal Pelajaran</h1>
          <p className="text-xs text-slate-400 mt-0.5">Kelola matriks jadwal pelajaran, edit jadwal, import dari Excel</p>
        </div>
        <div className="flex flex-wrap gap-2">
          <button
            onClick={() => downloadTemplate("jadwal")}
            className="flex items-center gap-1.5 px-3.5 py-2 border border-slate-200 bg-white hover:bg-slate-50 text-slate-700 rounded-xl text-xs font-semibold transition-colors"
          >
            <Download className="w-4 h-4 text-slate-400" />
            <span>Template Excel</span>
          </button>
          <button
            onClick={() => setIsImportOpen(true)}
            className="flex items-center gap-1.5 px-3.5 py-2 border border-slate-200 bg-white hover:bg-slate-50 text-slate-700 rounded-xl text-xs font-semibold transition-colors"
          >
            <Upload className="w-4 h-4 text-emerald-500" />
            <span>Import Excel</span>
          </button>
        </div>
      </div>

      {/* Days tabs selector */}
      <div className="flex gap-1.5 p-1 bg-slate-100 rounded-xl max-w-md">
        {hariList.map(h => (
          <button
            key={h}
            onClick={() => setSelectedHari(h)}
            className={`flex-1 py-1.5 text-center rounded-lg text-xs font-semibold transition-all ${
              selectedHari === h
                ? "bg-white text-emerald-700 shadow-sm"
                : "text-slate-500 hover:text-slate-800"
            }`}
          >
            {h}
          </button>
        ))}
      </div>

      {/* Matrix Table */}
      {loading ? (
        <TableSkeleton rows={5} cols={kelasList.length + 1} />
      ) : (
        <div className="bg-white border border-slate-100 rounded-2xl overflow-hidden shadow-sm">
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse table-fixed min-w-[700px]">
              <thead>
                <tr className="bg-slate-50/50 border-b border-slate-100 text-[10px] font-bold text-slate-400 uppercase tracking-wider">
                  <th className="p-3 w-32 border-r border-slate-100 text-center">Jam Pelajaran</th>
                  {kelasList.map(k => (
                    <th key={k.id} className="p-3 text-center border-r border-slate-50 last:border-0">{k.nama}</th>
                  ))}
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {jamList.map(jam => (
                  <tr key={jam.id} className="text-xs">
                    {/* Time period indicator */}
                    <td className="p-3 bg-slate-50/20 border-r border-slate-100 text-center">
                      <div className="font-bold text-slate-700 text-[11px]">Jam Ke-{jam.jamKe}</div>
                      <div className="text-[10px] text-slate-400 font-medium mt-0.5">{jam.waktuMulai} - {jam.waktuSelesai}</div>
                    </td>

                    {/* Classes cells */}
                    {kelasList.map(kelas => {
                      const cellKey = `${kelas.id}-${jam.id}`
                      const schedule = gridMap.get(cellKey)

                      return (
                        <td key={kelas.id} className="p-3 text-center border-r border-slate-50 last:border-0 vertical-middle relative group">
                          {schedule ? (
                            <div className="bg-slate-50/50 hover:bg-slate-50 border border-slate-100/60 p-2.5 rounded-xl transition-all space-y-1">
                              <div className="font-bold text-slate-800 leading-snug">{schedule.mapelNama}</div>
                              <div className="text-[10px] text-slate-400 truncate">{schedule.guruNama}</div>
                              
                              {/* Row edit/delete shortcuts visible on hover */}
                              <div className="flex gap-1 justify-center mt-1.5 opacity-0 group-hover:opacity-100 transition-opacity">
                                <button
                                  onClick={() => openEdit(schedule)}
                                  className="p-1 text-slate-400 hover:text-blue-600 hover:bg-white rounded-md border border-transparent hover:border-slate-100 transition-all shadow-sm"
                                  title="Ubah"
                                >
                                  <Edit3 className="w-3 h-3" />
                                </button>
                                <button
                                  onClick={() => setDeleteTarget(schedule.id)}
                                  className="p-1 text-slate-400 hover:text-rose-600 hover:bg-white rounded-md border border-transparent hover:border-slate-100 transition-all shadow-sm"
                                  title="Hapus"
                                >
                                  <Trash2 className="w-3 h-3" />
                                </button>
                              </div>
                            </div>
                          ) : (
                            <button
                              onClick={() => openAddAtCell(kelas.id, jam.id)}
                              className="w-8 h-8 rounded-full border border-dashed border-slate-200 text-slate-400 hover:text-emerald-600 hover:border-emerald-300 flex items-center justify-center mx-auto hover:bg-emerald-50/30 transition-all"
                              title="Tambah Jadwal"
                            >
                              <Plus className="w-3.5 h-3.5" />
                            </button>
                          )}
                        </td>
                      )
                    })}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* CONFIRMATION */}
      <ConfirmDialog
        isOpen={deleteTarget !== null}
        message="Apakah Anda yakin ingin menghapus jadwal mengajar ini?"
        onConfirm={handleDeleteConfirm}
        onCancel={() => setDeleteTarget(null)}
      />

      {/* MODALS */}
      {/* 1. Add Modal */}
      {isAddOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
          <div className="absolute inset-0 bg-slate-900/40 backdrop-blur-sm" onClick={() => setIsAddOpen(false)} />
          <div className="bg-white border border-slate-100 rounded-2xl w-full max-w-sm p-6 shadow-2xl relative z-10 animate-in fade-in zoom-in-95 duration-200">
            <div className="flex justify-between items-center border-b border-slate-50 pb-3 mb-4">
              <h3 className="text-sm font-bold text-slate-800 flex items-center gap-1">
                <Calendar className="w-4 h-4 text-emerald-500" />
                <span>Tambah Jadwal ({selectedHari})</span>
              </h3>
              <button onClick={() => setIsAddOpen(false)} className="text-slate-400 hover:text-slate-600">
                <X className="w-4 h-4" />
              </button>
            </div>
            <form onSubmit={handleAddSubmit} className="space-y-4">
              <div>
                <label className="block text-[10px] font-semibold text-slate-500 uppercase tracking-wider mb-1">Kelas</label>
                <select
                  disabled
                  className="w-full px-3 py-2 text-xs bg-slate-100 border border-slate-100 rounded-xl text-slate-500 cursor-not-allowed"
                  value={formKelasId}
                >
                  {kelasList.map(k => (
                    <option key={k.id} value={k.id}>{k.nama}</option>
                  ))}
                </select>
              </div>
              
              <div>
                <label className="block text-[10px] font-semibold text-slate-500 uppercase tracking-wider mb-1">Jam Pelajaran</label>
                <select
                  disabled
                  className="w-full px-3 py-2 text-xs bg-slate-100 border border-slate-100 rounded-xl text-slate-500 cursor-not-allowed"
                  value={formJamId}
                >
                  {jamList.map(j => (
                    <option key={j.id} value={j.id}>Jam Ke-{j.jamKe} ({j.waktuMulai}-{j.waktuSelesai})</option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block text-[10px] font-semibold text-slate-500 uppercase tracking-wider mb-1">Mata Pelajaran</label>
                <select
                  required
                  className="w-full px-3 py-2 text-xs bg-slate-50 border border-slate-100 rounded-xl text-slate-800 focus:outline-none focus:border-emerald-500 focus:ring-1 focus:ring-emerald-500"
                  value={formMapelId}
                  onChange={(e) => setFormMapelId(e.target.value)}
                >
                  <option value="">Pilih Mapel</option>
                  {mapelList.map(m => (
                    <option key={m.id} value={m.id}>{m.nama}</option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block text-[10px] font-semibold text-slate-500 uppercase tracking-wider mb-1">Guru Pengajar</label>
                <select
                  required
                  className="w-full px-3 py-2 text-xs bg-slate-50 border border-slate-100 rounded-xl text-slate-800 focus:outline-none focus:border-emerald-500 focus:ring-1 focus:ring-emerald-500"
                  value={formGuruId}
                  onChange={(e) => setFormGuruId(e.target.value)}
                >
                  <option value="">Pilih Guru</option>
                  {guruList.map(g => (
                    <option key={g.id} value={g.id}>{g.nama}</option>
                  ))}
                </select>
              </div>

              <div className="flex gap-2 justify-end pt-2">
                <button
                  type="button"
                  onClick={() => setIsAddOpen(false)}
                  className="px-3.5 py-2 text-xs font-semibold text-slate-500 hover:bg-slate-100 rounded-xl"
                >
                  Batal
                </button>
                <button
                  type="submit"
                  className="px-3.5 py-2 text-xs font-bold text-white bg-emerald-600 hover:bg-emerald-500 rounded-xl shadow-sm"
                >
                  Simpan Jadwal
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* 2. Edit Modal */}
      {isEditOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
          <div className="absolute inset-0 bg-slate-900/40 backdrop-blur-sm" onClick={() => setIsEditOpen(false)} />
          <div className="bg-white border border-slate-100 rounded-2xl w-full max-w-sm p-6 shadow-2xl relative z-10 animate-in fade-in zoom-in-95 duration-200">
            <div className="flex justify-between items-center border-b border-slate-50 pb-3 mb-4">
              <h3 className="text-sm font-bold text-slate-800 flex items-center gap-1">
                <Calendar className="w-4 h-4 text-emerald-500" />
                <span>Ubah Jadwal ({selectedHari})</span>
              </h3>
              <button onClick={() => setIsEditOpen(false)} className="text-slate-400 hover:text-slate-600">
                <X className="w-4 h-4" />
              </button>
            </div>
            <form onSubmit={handleEditSubmit} className="space-y-4">
              <div>
                <label className="block text-[10px] font-semibold text-slate-500 uppercase tracking-wider mb-1">Kelas</label>
                <select
                  required
                  className="w-full px-3 py-2 text-xs bg-slate-50 border border-slate-100 rounded-xl text-slate-800 focus:outline-none focus:border-emerald-500"
                  value={formKelasId}
                  onChange={(e) => setFormKelasId(e.target.value)}
                >
                  {kelasList.map(k => (
                    <option key={k.id} value={k.id}>{k.nama}</option>
                  ))}
                </select>
              </div>
              
              <div>
                <label className="block text-[10px] font-semibold text-slate-500 uppercase tracking-wider mb-1">Jam Pelajaran</label>
                <select
                  required
                  className="w-full px-3 py-2 text-xs bg-slate-50 border border-slate-100 rounded-xl text-slate-800 focus:outline-none focus:border-emerald-500"
                  value={formJamId}
                  onChange={(e) => setFormJamId(e.target.value)}
                >
                  {jamList.map(j => (
                    <option key={j.id} value={j.id}>Jam Ke-{j.jamKe} ({j.waktuMulai}-{j.waktuSelesai})</option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block text-[10px] font-semibold text-slate-500 uppercase tracking-wider mb-1">Mata Pelajaran</label>
                <select
                  required
                  className="w-full px-3 py-2 text-xs bg-slate-50 border border-slate-100 rounded-xl text-slate-800 focus:outline-none focus:border-emerald-500 focus:ring-1 focus:ring-emerald-500"
                  value={formMapelId}
                  onChange={(e) => setFormMapelId(e.target.value)}
                >
                  {mapelList.map(m => (
                    <option key={m.id} value={m.id}>{m.nama}</option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block text-[10px] font-semibold text-slate-500 uppercase tracking-wider mb-1">Guru Pengajar</label>
                <select
                  required
                  className="w-full px-3 py-2 text-xs bg-slate-50 border border-slate-100 rounded-xl text-slate-800 focus:outline-none focus:border-emerald-500 focus:ring-1 focus:ring-emerald-500"
                  value={formGuruId}
                  onChange={(e) => setFormGuruId(e.target.value)}
                >
                  {guruList.map(g => (
                    <option key={g.id} value={g.id}>{g.nama}</option>
                  ))}
                </select>
              </div>

              <div className="flex gap-2 justify-end pt-2">
                <button
                  type="button"
                  onClick={() => setIsEditOpen(false)}
                  className="px-3.5 py-2 text-xs font-semibold text-slate-500 hover:bg-slate-100 rounded-xl"
                >
                  Batal
                </button>
                <button
                  type="submit"
                  className="px-3.5 py-2 text-xs font-bold text-white bg-emerald-600 hover:bg-emerald-500 rounded-xl shadow-sm"
                >
                  Simpan Perubahan
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* 3. Import Modal */}
      {isImportOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
          <div className="absolute inset-0 bg-slate-900/40 backdrop-blur-sm" onClick={() => setIsImportOpen(false)} />
          <div className="bg-white border border-slate-100 rounded-2xl w-full max-w-md p-6 shadow-2xl relative z-10 animate-in fade-in zoom-in-95 duration-200 max-h-[85vh] flex flex-col">
            <div className="flex justify-between items-center border-b border-slate-50 pb-3 mb-4 flex-shrink-0">
              <h3 className="text-sm font-bold text-slate-800">Import Jadwal Pelajaran</h3>
              <button onClick={() => { setIsImportOpen(false); setImportFile(null); setImportErrors([]) }} className="text-slate-400 hover:text-slate-600">
                <X className="w-4 h-4" />
              </button>
            </div>

            <form onSubmit={handleImportSubmit} className="space-y-4 flex-shrink-0">
              <div>
                <label className="block text-[10px] font-semibold text-slate-500 uppercase tracking-wider mb-2">Upload File Excel (.xlsx)</label>
                <input
                  type="file"
                  required
                  accept=".xlsx"
                  className="w-full text-xs text-slate-500 file:mr-4 file:py-2 file:px-4 file:rounded-xl file:border-0 file:text-xs file:font-semibold file:bg-emerald-50 file:text-emerald-700 hover:file:bg-emerald-100 border border-slate-100 p-2 rounded-xl"
                  onChange={(e) => setImportFile(e.target.files?.[0] || null)}
                />
                <p className="text-[10px] text-slate-400 mt-2">
                  Format kolom Excel: Kelas, Hari, Jam Pelajaran Ke, Nama Guru, Mata Pelajaran.
                </p>
              </div>

              <div className="flex gap-2 justify-end pt-2 border-b border-slate-50 pb-4">
                <button
                  type="button"
                  onClick={() => { setIsImportOpen(false); setImportFile(null); setImportErrors([]) }}
                  className="px-3.5 py-2 text-xs font-semibold text-slate-500 hover:bg-slate-100 rounded-xl"
                >
                  Batal
                </button>
                <button
                  type="submit"
                  disabled={!importFile || importLoading}
                  className="px-3.5 py-2 text-xs font-bold text-white bg-emerald-600 hover:bg-emerald-500 disabled:bg-slate-300 disabled:cursor-not-allowed rounded-xl"
                >
                  {importLoading ? "Memproses..." : "Mulai Import"}
                </button>
              </div>
            </form>

            {/* Error logs */}
            {importErrors.length > 0 && (
              <div className="flex-1 overflow-y-auto mt-4 space-y-2 max-h-48 pr-1">
                <div className="flex items-center gap-1.5 text-rose-600 text-xs font-bold bg-rose-50 p-2 rounded-lg">
                  <AlertTriangle className="w-4 h-4" />
                  <span>Kesalahan Validasi Data ({importErrors.length})</span>
                </div>
                <ul className="divide-y divide-slate-100 bg-slate-50 p-3 rounded-xl border border-slate-100 font-mono text-[10px] text-rose-600 space-y-1.5 list-disc list-inside">
                  {importErrors.map((err, idx) => (
                    <li key={idx} className="leading-normal">{err}</li>
                  ))}
                </ul>
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  )
}
