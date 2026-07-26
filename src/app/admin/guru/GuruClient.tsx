"use client"
import React, { useState, useEffect, useCallback } from "react"
import { 
  Plus, 
  Search, 
  Trash2, 
  Edit3, 
  Download, 
  Upload, 
  ChevronLeft, 
  ChevronRight, 
  AlertTriangle,
  X
} from "lucide-react"
import { useToast } from "@/components/Toast"
import ConfirmDialog from "@/components/ConfirmDialog"
import { TableSkeleton } from "@/components/Skeletons"
import { downloadTemplate } from "@/lib/excelClient"
import * as XLSX from "xlsx"
import { 
  getGuruList, 
  createGuru, 
  updateGuru, 
  deleteGuru, 
  bulkDeleteGuru, 
  importGuru 
} from "../actions"

interface Guru {
  id: string
  nama: string
  nip: string | null
  email: string | null
}

export default function GuruClient() {
  const { toast } = useToast()
  
  // Data loading state
  const [data, setData] = useState<Guru[]>([])
  const [total, setTotal] = useState(0)
  const [pages, setPages] = useState(1)
  const [loading, setLoading] = useState(true)

  // Filter & pagination states
  const [search, setSearch] = useState("")
  const [page, setPage] = useState(1)
  const limit = 10

  // Selection states (for bulk delete)
  const [selectedIds, setSelectedIds] = useState<string[]>([])

  // Modal / Dialog states
  const [isAddOpen, setIsAddOpen] = useState(false)
  const [isEditOpen, setIsEditOpen] = useState(false)
  const [isImportOpen, setIsImportOpen] = useState(false)
  const [deleteTarget, setDeleteTarget] = useState<string | null>(null)
  const [isBulkDeleteOpen, setIsBulkDeleteOpen] = useState(false)

  // Form states
  const [formId, setFormId] = useState("")
  const [formNama, setFormNama] = useState("")
  const [formNIP, setFormNIP] = useState("")
  const [formEmail, setFormEmail] = useState("")
  const [editId, setEditId] = useState("")

  // Excel import states
  const [importFile, setImportFile] = useState<File | null>(null)
  const [importErrors, setImportErrors] = useState<string[]>([])
  const [importLoading, setImportLoading] = useState(false)

  // Fetch data function
  const fetchData = useCallback(async () => {
    setLoading(true)
    try {
      const res = await getGuruList({
        search,
        page,
        limit
      })
      setData(res.data)
      setTotal(res.total)
      setPages(res.pages)
    } catch (err) {
      toast("Gagal memuat data guru.", "error")
    } finally {
      setLoading(false)
    }
  }, [search, page, toast])

  // Fetch triggers
  useEffect(() => {
    fetchData()
  }, [fetchData])

  // Reset page when search changes
  useEffect(() => {
    setPage(1)
  }, [search])

  // Checkbox selection helpers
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

  // Create Guru
  const handleAddSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    try {
      await createGuru(formId, formNama, formNIP, formEmail)
      toast("Guru berhasil ditambahkan. Akun login guru dibuat otomatis.")
      setIsAddOpen(false)
      // Reset form
      setFormId("")
      setFormNama("")
      setFormNIP("")
      setFormEmail("")
      fetchData()
    } catch (err: any) {
      toast(err.message || "Gagal menambahkan guru.", "error")
    }
  }

  // Edit Guru setup
  const openEdit = (guru: Guru) => {
    setEditId(guru.id)
    setFormNama(guru.nama)
    setFormNIP(guru.nip || "")
    setFormEmail(guru.email || "")
    setIsEditOpen(true)
  }

  // Edit Guru submit
  const handleEditSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    try {
      await updateGuru(editId, formNama, formNIP, formEmail)
      toast("Data guru berhasil diubah.")
      setIsEditOpen(false)
      fetchData()
    } catch (err: any) {
      toast(err.message || "Gagal mengubah data guru.", "error")
    }
  }

  // Delete individual guru
  const handleDeleteConfirm = async () => {
    if (!deleteTarget) return
    try {
      await deleteGuru(deleteTarget)
      toast("Guru berhasil dihapus.")
      setDeleteTarget(null)
      setSelectedIds(prev => prev.filter(id => id !== deleteTarget))
      fetchData()
    } catch (err) {
      toast("Gagal menghapus guru.", "error")
    }
  }

  // Bulk delete execution
  const handleBulkDeleteConfirm = async () => {
    try {
      await bulkDeleteGuru(selectedIds)
      toast(`${selectedIds.length} guru berhasil dihapus.`)
      setSelectedIds([])
      setIsBulkDeleteOpen(false)
      fetchData()
    } catch (err) {
      toast("Gagal menghapus data guru.", "error")
    }
  }

  // Parse and validate Excel import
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
          id: row["IDG"] || row["idg"] || row["Id Guru"],
          nama: row["Nama Guru"] || row["nama"] || row["Nama"],
          nip: row["NIP"] || row["nip"],
          email: row["Email"] || row["email"]
        }))

        const res = await importGuru(formattedRows)
        if (res.success) {
          toast("Data guru berhasil diimport.")
          setIsImportOpen(false)
          setImportFile(null)
          fetchData()
        } else if (res.errors) {
          setImportErrors(res.errors)
          toast("Gagal mengimport data. Harap periksa log error.", "error")
        }
      } catch (err) {
        toast("File excel tidak valid.", "error")
      } finally {
        setImportLoading(false)
      }
    }
    reader.readAsArrayBuffer(importFile)
  }

  return (
    <div className="space-y-6">
      {/* Title section */}
      <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-4">
        <div>
          <h1 className="text-base font-extrabold text-slate-800 tracking-tight">Data Guru</h1>
          <p className="text-xs text-slate-400 mt-0.5">Kelola data guru pengajar, download template, dan import data</p>
        </div>
        <div className="flex flex-wrap gap-2">
          <button
            onClick={() => downloadTemplate("guru")}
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
              setFormNIP("")
              setFormEmail("")
              setIsAddOpen(true)
            }}
            className="flex items-center gap-1.5 px-3.5 py-2 bg-emerald-600 hover:bg-emerald-500 text-white rounded-xl text-xs font-bold transition-colors shadow-sm shadow-emerald-600/10"
          >
            <Plus className="w-4 h-4" />
            <span>Tambah Guru</span>
          </button>
        </div>
      </div>

      {/* Filter and bulk action panel */}
      <div className="bg-white border border-slate-100 p-4 rounded-2xl shadow-sm space-y-4 md:space-y-0 md:flex md:items-center md:justify-between gap-4">
        {/* Search */}
        <div className="relative flex-grow max-w-md">
          <span className="absolute inset-y-0 left-0 pl-3 flex items-center text-slate-400">
            <Search className="w-4 h-4" />
          </span>
          <input
            type="text"
            placeholder="Cari nama guru..."
            className="w-full pl-9 pr-3 py-2 text-xs bg-slate-50 border border-slate-100 rounded-xl text-slate-800 focus:outline-none focus:border-emerald-500 focus:ring-1 focus:ring-emerald-500 transition-all"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
          />
        </div>

        {/* Bulk Action triggers */}
        {selectedIds.length > 0 && (
          <div className="flex items-center justify-between md:justify-end gap-3 bg-rose-50/50 p-2 border border-rose-100 rounded-xl px-3 animate-in fade-in duration-200">
            <span className="text-[11px] font-semibold text-rose-700">
              {selectedIds.length} Guru Terpilih
            </span>
            <button
              onClick={() => setIsBulkDeleteOpen(true)}
              className="flex items-center gap-1.5 px-3 py-1.5 bg-rose-600 hover:bg-rose-500 text-white rounded-lg text-[11px] font-bold transition-all shadow-sm shadow-rose-600/10"
            >
              <Trash2 className="w-3.5 h-3.5" />
              <span>Hapus Masal</span>
            </button>
          </div>
        )}
      </div>

      {/* Main Datatable */}
      {loading ? (
        <TableSkeleton rows={5} cols={4} />
      ) : (
        <div className="bg-white border border-slate-100 rounded-2xl overflow-hidden shadow-sm">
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
                  <th className="p-3">IDG</th>
                  <th className="p-3">Nama Guru</th>
                  <th className="p-3">NIP</th>
                  <th className="p-3">Email</th>
                  <th className="p-3 w-24 text-center">Aksi</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-50">
                {data.length > 0 ? (
                  data.map((guru) => (
                    <tr key={guru.id} className="hover:bg-slate-50/40 text-xs text-slate-700 transition-colors">
                      <td className="p-3 text-center">
                        <input
                          type="checkbox"
                          className="rounded border-slate-300 text-emerald-600 focus:ring-emerald-500 w-3.5 h-3.5"
                          checked={selectedIds.includes(guru.id)}
                          onChange={(e) => handleSelectOne(guru.id, e.target.checked)}
                        />
                      </td>
                      <td className="p-3 font-semibold text-slate-800">{guru.id}</td>
                      <td className="p-3 font-medium text-slate-800">{guru.nama}</td>
                      <td className="p-3 text-slate-500">{guru.nip || "-"}</td>
                      <td className="p-3 text-slate-500">{guru.email || "-"}</td>
                      <td className="p-3 flex justify-center gap-1.5">
                        <button
                          onClick={() => openEdit(guru)}
                          className="p-1.5 text-slate-500 hover:text-blue-600 hover:bg-blue-50 rounded-lg transition-colors"
                          title="Ubah"
                        >
                          <Edit3 className="w-4 h-4" />
                        </button>
                        <button
                          onClick={() => setDeleteTarget(guru.id)}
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
                    <td colSpan={6} className="p-8 text-center text-slate-400">
                      Tidak ditemukan data guru.
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>

          {/* Pagination controls */}
          {pages > 1 && (
            <div className="p-4 border-t border-slate-100 flex items-center justify-between text-xs text-slate-500 bg-slate-50/30">
              <span>Menampilkan {data.length} dari {total} guru</span>
              <div className="flex gap-1.5">
                <button
                  onClick={() => setPage(p => Math.max(p - 1, 1))}
                  disabled={page === 1}
                  className="p-1.5 border border-slate-200 bg-white hover:bg-slate-50 disabled:opacity-50 disabled:hover:bg-white rounded-lg transition-colors"
                >
                  <ChevronLeft className="w-4 h-4" />
                </button>
                {[...Array(pages)].map((_, i) => (
                  <button
                    key={i}
                    onClick={() => setPage(i + 1)}
                    className={`px-3 py-1.5 border rounded-lg transition-colors ${
                      page === i + 1 
                        ? "bg-emerald-600 border-emerald-600 text-white font-bold" 
                        : "border-slate-200 bg-white hover:bg-slate-50"
                    }`}
                  >
                    {i + 1}
                  </button>
                ))}
                <button
                  onClick={() => setPage(p => Math.min(p + 1, pages))}
                  disabled={page === pages}
                  className="p-1.5 border border-slate-200 bg-white hover:bg-slate-50 disabled:opacity-50 disabled:hover:bg-white rounded-lg transition-colors"
                >
                  <ChevronRight className="w-4 h-4" />
                </button>
              </div>
            </div>
          )}
        </div>
      )}

      {/* CONFIRMATION DIALOGS */}
      <ConfirmDialog
        isOpen={deleteTarget !== null}
        message="Apakah Anda yakin ingin menghapus data guru ini secara permanen? Data akun login guru dan jadwal pelajaran terkait juga akan terhapus."
        onConfirm={handleDeleteConfirm}
        onCancel={() => setDeleteTarget(null)}
      />

      <ConfirmDialog
        isOpen={isBulkDeleteOpen}
        title="Hapus Banyak Guru"
        message={`Apakah Anda yakin ingin menghapus ${selectedIds.length} data guru secara permanen?`}
        onConfirm={handleBulkDeleteConfirm}
        onCancel={() => setIsBulkDeleteOpen(false)}
      />

      {/* MODALS */}
      {/* 1. Modal Add */}
      {isAddOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
          <div className="absolute inset-0 bg-slate-900/40 backdrop-blur-sm" onClick={() => setIsAddOpen(false)} />
          <div className="bg-white border border-slate-100 rounded-2xl w-full max-w-sm p-6 shadow-2xl relative z-10 animate-in fade-in zoom-in-95 duration-200">
            <div className="flex justify-between items-center border-b border-slate-50 pb-3 mb-4">
              <h3 className="text-sm font-bold text-slate-800">Tambah Guru Baru</h3>
              <button onClick={() => setIsAddOpen(false)} className="text-slate-400 hover:text-slate-600">
                <X className="w-4 h-4" />
              </button>
            </div>
            <form onSubmit={handleAddSubmit} className="space-y-4">
              <div>
                <label className="block text-[10px] font-semibold text-slate-500 uppercase tracking-wider mb-1">IDG (Kode Unik Guru)</label>
                <input
                  type="text"
                  required
                  placeholder="Contoh: G-001"
                  className="w-full px-3 py-2 text-xs bg-slate-50 border border-slate-100 rounded-xl text-slate-800 focus:outline-none focus:border-emerald-500 focus:ring-1 focus:ring-emerald-500"
                  value={formId}
                  onChange={(e) => setFormId(e.target.value)}
                />
              </div>
              <div>
                <label className="block text-[10px] font-semibold text-slate-500 uppercase tracking-wider mb-1">Nama Guru (dengan Gelar)</label>
                <input
                  type="text"
                  required
                  placeholder="Nama Lengkap"
                  className="w-full px-3 py-2 text-xs bg-slate-50 border border-slate-100 rounded-xl text-slate-800 focus:outline-none focus:border-emerald-500 focus:ring-1 focus:ring-emerald-500"
                  value={formNama}
                  onChange={(e) => setFormNama(e.target.value)}
                />
              </div>
              <div>
                <label className="block text-[10px] font-semibold text-slate-500 uppercase tracking-wider mb-1">NIP (Opsional)</label>
                <input
                  type="text"
                  placeholder="Nomor Induk Pegawai"
                  className="w-full px-3 py-2 text-xs bg-slate-50 border border-slate-100 rounded-xl text-slate-800 focus:outline-none focus:border-emerald-500 focus:ring-1 focus:ring-emerald-500"
                  value={formNIP}
                  onChange={(e) => setFormNIP(e.target.value)}
                />
              </div>
              <div>
                <label className="block text-[10px] font-semibold text-slate-500 uppercase tracking-wider mb-1">Email (Opsional)</label>
                <input
                  type="email"
                  placeholder="alamat@email.com"
                  className="w-full px-3 py-2 text-xs bg-slate-50 border border-slate-100 rounded-xl text-slate-800 focus:outline-none focus:border-emerald-500 focus:ring-1 focus:ring-emerald-500"
                  value={formEmail}
                  onChange={(e) => setFormEmail(e.target.value)}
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
                  className="px-3.5 py-2 text-xs font-bold text-white bg-emerald-600 hover:bg-emerald-500 rounded-xl shadow-sm shadow-emerald-600/10"
                >
                  Simpan
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* 2. Modal Edit */}
      {isEditOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
          <div className="absolute inset-0 bg-slate-900/40 backdrop-blur-sm" onClick={() => setIsEditOpen(false)} />
          <div className="bg-white border border-slate-100 rounded-2xl w-full max-w-sm p-6 shadow-2xl relative z-10 animate-in fade-in zoom-in-95 duration-200">
            <div className="flex justify-between items-center border-b border-slate-50 pb-3 mb-4">
              <h3 className="text-sm font-bold text-slate-800">Ubah Data Guru</h3>
              <button onClick={() => setIsEditOpen(false)} className="text-slate-400 hover:text-slate-600">
                <X className="w-4 h-4" />
              </button>
            </div>
            <form onSubmit={handleEditSubmit} className="space-y-4">
              <div>
                <label className="block text-[10px] font-semibold text-slate-500 uppercase tracking-wider mb-1">IDG (Tidak Dapat Diubah)</label>
                <input
                  type="text"
                  disabled
                  className="w-full px-3 py-2 text-xs bg-slate-100 border border-slate-100 rounded-xl text-slate-500 cursor-not-allowed"
                  value={editId}
                />
              </div>
              <div>
                <label className="block text-[10px] font-semibold text-slate-500 uppercase tracking-wider mb-1">Nama Guru</label>
                <input
                  type="text"
                  required
                  placeholder="Nama Guru"
                  className="w-full px-3 py-2 text-xs bg-slate-50 border border-slate-100 rounded-xl text-slate-800 focus:outline-none focus:border-emerald-500 focus:ring-1 focus:ring-emerald-500"
                  value={formNama}
                  onChange={(e) => setFormNama(e.target.value)}
                />
              </div>
              <div>
                <label className="block text-[10px] font-semibold text-slate-500 uppercase tracking-wider mb-1">NIP (Opsional)</label>
                <input
                  type="text"
                  placeholder="NIP"
                  className="w-full px-3 py-2 text-xs bg-slate-50 border border-slate-100 rounded-xl text-slate-800 focus:outline-none focus:border-emerald-500 focus:ring-1 focus:ring-emerald-500"
                  value={formNIP}
                  onChange={(e) => setFormNIP(e.target.value)}
                />
              </div>
              <div>
                <label className="block text-[10px] font-semibold text-slate-500 uppercase tracking-wider mb-1">Email (Opsional)</label>
                <input
                  type="email"
                  placeholder="Email"
                  className="w-full px-3 py-2 text-xs bg-slate-50 border border-slate-100 rounded-xl text-slate-800 focus:outline-none focus:border-emerald-500 focus:ring-1 focus:ring-emerald-500"
                  value={formEmail}
                  onChange={(e) => setFormEmail(e.target.value)}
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
                  className="px-3.5 py-2 text-xs font-bold text-white bg-emerald-600 hover:bg-emerald-500 rounded-xl shadow-sm shadow-emerald-600/10"
                >
                  Simpan Perubahan
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* 3. Modal Import Excel */}
      {isImportOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
          <div className="absolute inset-0 bg-slate-900/40 backdrop-blur-sm" onClick={() => setIsImportOpen(false)} />
          <div className="bg-white border border-slate-100 rounded-2xl w-full max-w-md p-6 shadow-2xl relative z-10 animate-in fade-in zoom-in-95 duration-200 max-h-[85vh] flex flex-col">
            <div className="flex justify-between items-center border-b border-slate-50 pb-3 mb-4 flex-shrink-0">
              <h3 className="text-sm font-bold text-slate-800">Import Data Guru</h3>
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
                  Format kolom Excel: IDG, Nama Guru, NIP, Email. Akun login guru dibuat otomatis berdasarkan IDG.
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

            {/* Error logs for validation */}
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
