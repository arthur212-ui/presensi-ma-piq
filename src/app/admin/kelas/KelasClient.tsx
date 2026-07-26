"use client"
import React, { useState, useEffect, useCallback } from "react"
import { 
  Plus, 
  Trash2, 
  Edit3, 
  Download, 
  Upload, 
  AlertTriangle,
  X
} from "lucide-react"
import { useToast } from "@/components/Toast"
import ConfirmDialog from "@/components/ConfirmDialog"
import { TableSkeleton } from "@/components/Skeletons"
import { downloadTemplate } from "@/lib/excelClient"
import * as XLSX from "xlsx"
import { 
  getKelasList, 
  createKelas, 
  updateKelas, 
  deleteKelas, 
  bulkDeleteKelas, 
  importKelas 
} from "../actions"

interface Kelas {
  id: string
  nama: string
}

export default function KelasClient() {
  const { toast } = useToast()

  // States
  const [data, setData] = useState<Kelas[]>([])
  const [loading, setLoading] = useState(true)
  const [selectedIds, setSelectedIds] = useState<string[]>([])

  // Modal control
  const [isAddOpen, setIsAddOpen] = useState(false)
  const [isEditOpen, setIsEditOpen] = useState(false)
  const [isImportOpen, setIsImportOpen] = useState(false)
  const [deleteTarget, setDeleteTarget] = useState<string | null>(null)
  const [isBulkDeleteOpen, setIsBulkDeleteOpen] = useState(false)

  // Forms
  const [formId, setFormId] = useState("")
  const [formNama, setFormNama] = useState("")
  const [editId, setEditId] = useState("")

  // Excel
  const [importFile, setImportFile] = useState<File | null>(null)
  const [importErrors, setImportErrors] = useState<string[]>([])
  const [importLoading, setImportLoading] = useState(false)

  const fetchData = useCallback(async () => {
    setLoading(true)
    try {
      const res = await getKelasList()
      setData(res)
    } catch (err) {
      toast("Gagal memuat data kelas.", "error")
    } finally {
      setLoading(false)
    }
  }, [toast])

  useEffect(() => {
    fetchData()
  }, [fetchData])

  const handleSelectAll = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.checked) {
      setSelectedIds(data.map(item => item.id))
    } else {
      setSelectedIds([])
    }
  }

  const handleSelectOne = (id: string, checked: boolean) => {
    if (checked) {
      setSelectedIds(prev => [...prev, id])
    } else {
      setSelectedIds(prev => prev.filter(item => item !== id))
    }
  }

  const handleAddSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    try {
      await createKelas(formId, formNama)
      toast("Kelas berhasil ditambahkan.")
      setIsAddOpen(false)
      setFormId("")
      setFormNama("")
      fetchData()
    } catch (err: any) {
      toast(err.message || "Gagal menambahkan kelas.", "error")
    }
  }

  const openEdit = (kelas: Kelas) => {
    setEditId(kelas.id)
    setFormNama(kelas.nama)
    setIsEditOpen(true)
  }

  const handleEditSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    try {
      await updateKelas(editId, formNama)
      toast("Nama kelas berhasil diubah.")
      setIsEditOpen(false)
      fetchData()
    } catch (err: any) {
      toast(err.message || "Gagal mengubah kelas.", "error")
    }
  }

  const handleDeleteConfirm = async () => {
    if (!deleteTarget) return
    try {
      await deleteKelas(deleteTarget)
      toast("Kelas berhasil dihapus.")
      setDeleteTarget(null)
      setSelectedIds(prev => prev.filter(id => id !== deleteTarget))
      fetchData()
    } catch (err) {
      toast("Gagal menghapus kelas.", "error")
    }
  }

  const handleBulkDeleteConfirm = async () => {
    try {
      await bulkDeleteKelas(selectedIds)
      toast(`${selectedIds.length} kelas berhasil dihapus.`)
      setSelectedIds([])
      setIsBulkDeleteOpen(false)
      fetchData()
    } catch (err) {
      toast("Gagal menghapus kelas.", "error")
    }
  }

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
          id: row["IDK"] || row["idk"] || row["Id Kelas"],
          nama: row["Nama Kelas"] || row["nama"] || row["Nama"]
        }))

        const res = await importKelas(formattedRows)
        if (res.success) {
          toast("Data kelas berhasil diimport.")
          setIsImportOpen(false)
          setImportFile(null)
          fetchData()
        } else if (res.errors) {
          setImportErrors(res.errors)
          toast("Gagal mengimport kelas. Periksa detail log error.", "error")
        }
      } catch (err) {
        toast("File Excel tidak valid.", "error")
      } finally {
        setImportLoading(false)
      }
    }
    reader.readAsArrayBuffer(importFile)
  }

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-4">
        <div>
          <h1 className="text-base font-extrabold text-slate-800 tracking-tight">Data Kelas</h1>
          <p className="text-xs text-slate-400 mt-0.5">Kelola kelas, download template excel, import kelas baru</p>
        </div>
        <div className="flex flex-wrap gap-2">
          <button
            onClick={() => downloadTemplate("kelas")}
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
          <button
            onClick={() => {
              setFormId("")
              setFormNama("")
              setIsAddOpen(true)
            }}
            className="flex items-center gap-1.5 px-3.5 py-2 bg-emerald-600 hover:bg-emerald-500 text-white rounded-xl text-xs font-bold transition-colors shadow-sm shadow-emerald-600/10"
          >
            <Plus className="w-4 h-4" />
            <span>Tambah Kelas</span>
          </button>
        </div>
      </div>

      {/* Bulk action header */}
      {selectedIds.length > 0 && (
        <div className="bg-white border border-slate-100 p-4 rounded-2xl shadow-sm flex items-center justify-between gap-3 bg-rose-50/50 border-rose-100 px-4 animate-in fade-in duration-200">
          <span className="text-xs font-semibold text-rose-700">
            {selectedIds.length} Kelas Terpilih
          </span>
          <button
            onClick={() => setIsBulkDeleteOpen(true)}
            className="flex items-center gap-1.5 px-3.5 py-1.5 bg-rose-600 hover:bg-rose-500 text-white rounded-xl text-xs font-bold transition-all shadow-sm shadow-rose-600/10"
          >
            <Trash2 className="w-3.5 h-3.5" />
            <span>Hapus Masal</span>
          </button>
        </div>
      )}

      {/* Datatable */}
      {loading ? (
        <TableSkeleton rows={5} cols={3} />
      ) : (
        <div className="bg-white border border-slate-100 rounded-2xl overflow-hidden shadow-sm max-w-2xl">
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="bg-slate-50/50 border-b border-slate-100 text-[10px] font-bold text-slate-400 uppercase tracking-wider">
                  <th className="p-3 w-10 text-center">
                    <input
                      type="checkbox"
                      className="rounded border-slate-300 text-emerald-600 focus:ring-emerald-500 w-3.5 h-3.5"
                      checked={data.length > 0 && selectedIds.length === data.length}
                      onChange={handleSelectAll}
                    />
                  </th>
                  <th className="p-3">IDK</th>
                  <th className="p-3">Nama Kelas</th>
                  <th className="p-3 w-24 text-center">Aksi</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-50">
                {data.length > 0 ? (
                  data.map((kelas) => (
                    <tr key={kelas.id} className="hover:bg-slate-50/40 text-xs text-slate-700 transition-colors">
                      <td className="p-3 text-center">
                        <input
                          type="checkbox"
                          className="rounded border-slate-300 text-emerald-600 focus:ring-emerald-500 w-3.5 h-3.5"
                          checked={selectedIds.includes(kelas.id)}
                          onChange={(e) => handleSelectOne(kelas.id, e.target.checked)}
                        />
                      </td>
                      <td className="p-3 font-semibold text-slate-800">{kelas.id}</td>
                      <td className="p-3 font-medium text-slate-800">{kelas.nama}</td>
                      <td className="p-3 flex justify-center gap-1.5">
                        <button
                          onClick={() => openEdit(kelas)}
                          className="p-1.5 text-slate-500 hover:text-blue-600 hover:bg-blue-50 rounded-lg transition-colors"
                          title="Ubah"
                        >
                          <Edit3 className="w-4 h-4" />
                        </button>
                        <button
                          onClick={() => setDeleteTarget(kelas.id)}
                          className="p-1.5 text-slate-500 hover:text-rose-600 hover:bg-rose-50 rounded-lg transition-colors"
                          title="Hapus"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      </td>
                    </tr>
                  ))
                ) : (
                  <tr>
                    <td colSpan={4} className="p-8 text-center text-slate-400">
                      Belum ada data kelas.
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* CONFIRMATIONS */}
      <ConfirmDialog
        isOpen={deleteTarget !== null}
        message="Apakah Anda yakin ingin menghapus kelas ini? Semua data siswa dan jadwal pelajaran di kelas ini juga akan terhapus."
        onConfirm={handleDeleteConfirm}
        onCancel={() => setDeleteTarget(null)}
      />

      <ConfirmDialog
        isOpen={isBulkDeleteOpen}
        title="Hapus Banyak Kelas"
        message={`Apakah Anda yakin ingin menghapus ${selectedIds.length} kelas secara permanen?`}
        onConfirm={handleBulkDeleteConfirm}
        onCancel={() => setIsBulkDeleteOpen(false)}
      />

      {/* MODALS */}
      {/* Add Modal */}
      {isAddOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
          <div className="absolute inset-0 bg-slate-900/40 backdrop-blur-sm" onClick={() => setIsAddOpen(false)} />
          <div className="bg-white border border-slate-100 rounded-2xl w-full max-w-sm p-6 shadow-2xl relative z-10 animate-in fade-in zoom-in-95 duration-200">
            <div className="flex justify-between items-center border-b border-slate-50 pb-3 mb-4">
              <h3 className="text-sm font-bold text-slate-800">Tambah Kelas Baru</h3>
              <button onClick={() => setIsAddOpen(false)} className="text-slate-400 hover:text-slate-600">
                <X className="w-4 h-4" />
              </button>
            </div>
            <form onSubmit={handleAddSubmit} className="space-y-4">
              <div>
                <label className="block text-[10px] font-semibold text-slate-500 uppercase tracking-wider mb-1">IDK (Kode Kelas)</label>
                <input
                  type="text"
                  required
                  placeholder="Contoh: K-001"
                  className="w-full px-3 py-2 text-xs bg-slate-50 border border-slate-100 rounded-xl text-slate-800 focus:outline-none focus:border-emerald-500 focus:ring-1 focus:ring-emerald-500"
                  value={formId}
                  onChange={(e) => setFormId(e.target.value)}
                />
              </div>
              <div>
                <label className="block text-[10px] font-semibold text-slate-500 uppercase tracking-wider mb-1">Nama Kelas</label>
                <input
                  type="text"
                  required
                  placeholder="Contoh: X-A"
                  className="w-full px-3 py-2 text-xs bg-slate-50 border border-slate-100 rounded-xl text-slate-800 focus:outline-none focus:border-emerald-500 focus:ring-1 focus:ring-emerald-500"
                  value={formNama}
                  onChange={(e) => setFormNama(e.target.value)}
                />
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
                  Simpan
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Edit Modal */}
      {isEditOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
          <div className="absolute inset-0 bg-slate-900/40 backdrop-blur-sm" onClick={() => setIsEditOpen(false)} />
          <div className="bg-white border border-slate-100 rounded-2xl w-full max-w-sm p-6 shadow-2xl relative z-10 animate-in fade-in zoom-in-95 duration-200">
            <div className="flex justify-between items-center border-b border-slate-50 pb-3 mb-4">
              <h3 className="text-sm font-bold text-slate-800">Ubah Nama Kelas</h3>
              <button onClick={() => setIsEditOpen(false)} className="text-slate-400 hover:text-slate-600">
                <X className="w-4 h-4" />
              </button>
            </div>
            <form onSubmit={handleEditSubmit} className="space-y-4">
              <div>
                <label className="block text-[10px] font-semibold text-slate-500 uppercase tracking-wider mb-1">IDK (Tidak Dapat Diubah)</label>
                <input
                  type="text"
                  disabled
                  className="w-full px-3 py-2 text-xs bg-slate-100 border border-slate-100 rounded-xl text-slate-500 cursor-not-allowed"
                  value={editId}
                />
              </div>
              <div>
                <label className="block text-[10px] font-semibold text-slate-500 uppercase tracking-wider mb-1">Nama Kelas</label>
                <input
                  type="text"
                  required
                  placeholder="Nama Kelas"
                  className="w-full px-3 py-2 text-xs bg-slate-50 border border-slate-100 rounded-xl text-slate-800 focus:outline-none focus:border-emerald-500 focus:ring-1 focus:ring-emerald-500"
                  value={formNama}
                  onChange={(e) => setFormNama(e.target.value)}
                />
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

      {/* Import Modal */}
      {isImportOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
          <div className="absolute inset-0 bg-slate-900/40 backdrop-blur-sm" onClick={() => setIsImportOpen(false)} />
          <div className="bg-white border border-slate-100 rounded-2xl w-full max-w-md p-6 shadow-2xl relative z-10 animate-in fade-in zoom-in-95 duration-200 max-h-[85vh] flex flex-col">
            <div className="flex justify-between items-center border-b border-slate-50 pb-3 mb-4 flex-shrink-0">
              <h3 className="text-sm font-bold text-slate-800">Import Data Kelas</h3>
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
                  Format kolom Excel: IDK, Nama Kelas.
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
