"use client"
import React, { useState, useEffect, useCallback } from "react"
import { Plus, Trash2, Edit3, X } from "lucide-react"
import { useToast } from "@/components/Toast"
import ConfirmDialog from "@/components/ConfirmDialog"
import { TableSkeleton } from "@/components/Skeletons"
import { 
  getMapelList, 
  createMapel, 
  updateMapel, 
  deleteMapel 
} from "../actions"

interface Mapel {
  id: string
  nama: string
}

export default function MapelClient() {
  const { toast } = useToast()

  // States
  const [data, setData] = useState<Mapel[]>([])
  const [loading, setLoading] = useState(true)

  // Modals
  const [isAddOpen, setIsAddOpen] = useState(false)
  const [isEditOpen, setIsEditOpen] = useState(false)
  const [deleteTarget, setDeleteTarget] = useState<string | null>(null)

  // Form
  const [formId, setFormId] = useState("")
  const [formNama, setFormNama] = useState("")
  const [editId, setEditId] = useState("")

  const fetchData = useCallback(async () => {
    setLoading(true)
    try {
      const res = await getMapelList()
      setData(res)
    } catch (err) {
      toast("Gagal memuat data mata pelajaran.", "error")
    } finally {
      setLoading(false)
    }
  }, [toast])

  useEffect(() => {
    fetchData()
  }, [fetchData])

  const handleAddSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    try {
      await createMapel(formId, formNama)
      toast("Mata pelajaran berhasil ditambahkan.")
      setIsAddOpen(false)
      setFormId("")
      setFormNama("")
      fetchData()
    } catch (err: any) {
      toast(err.message || "Gagal menambahkan mata pelajaran.", "error")
    }
  }

  const openEdit = (mapel: Mapel) => {
    setEditId(mapel.id)
    setFormNama(mapel.nama)
    setIsEditOpen(true)
  }

  const handleEditSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    try {
      await updateMapel(editId, formNama)
      toast("Nama mata pelajaran berhasil diubah.")
      setIsEditOpen(false)
      fetchData()
    } catch (err: any) {
      toast(err.message || "Gagal mengubah mata pelajaran.", "error")
    }
  }

  const handleDeleteConfirm = async () => {
    if (!deleteTarget) return
    try {
      await deleteMapel(deleteTarget)
      toast("Mata pelajaran berhasil dihapus.")
      setDeleteTarget(null)
      fetchData()
    } catch (err) {
      toast("Gagal menghapus mata pelajaran. Pastikan tidak terkait jadwal.", "error")
    }
  }

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-4">
        <div>
          <h1 className="text-base font-extrabold text-slate-800 tracking-tight">Data Mata Pelajaran</h1>
          <p className="text-xs text-slate-400 mt-0.5">Kelola nama mata pelajaran (Mapel) yang diajarkan</p>
        </div>
        <div>
          <button
            onClick={() => {
              setFormId("")
              setFormNama("")
              setIsAddOpen(true)
            }}
            className="flex items-center gap-1.5 px-3.5 py-2 bg-emerald-600 hover:bg-emerald-500 text-white rounded-xl text-xs font-bold transition-colors shadow-sm shadow-emerald-600/10"
          >
            <Plus className="w-4 h-4" />
            <span>Tambah Mapel</span>
          </button>
        </div>
      </div>

      {/* Datatable */}
      {loading ? (
        <TableSkeleton rows={5} cols={3} />
      ) : (
        <div className="bg-white border border-slate-100 rounded-2xl overflow-hidden shadow-sm max-w-2xl">
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="bg-slate-50/50 border-b border-slate-100 text-[10px] font-bold text-slate-400 uppercase tracking-wider">
                  <th className="p-3 w-16 text-center">No</th>
                  <th className="p-3">IDM</th>
                  <th className="p-3">Nama Mata Pelajaran</th>
                  <th className="p-3 w-24 text-center">Aksi</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-50">
                {data.length > 0 ? (
                  data.map((mapel, idx) => (
                    <tr key={mapel.id} className="hover:bg-slate-50/40 text-xs text-slate-700 transition-colors">
                      <td className="p-3 text-center text-slate-400 font-semibold">{idx + 1}</td>
                      <td className="p-3 font-semibold text-slate-800">{mapel.id}</td>
                      <td className="p-3 font-medium text-slate-800">{mapel.nama}</td>
                      <td className="p-3 flex justify-center gap-1.5">
                        <button
                          onClick={() => openEdit(mapel)}
                          className="p-1.5 text-slate-500 hover:text-blue-600 hover:bg-blue-50 rounded-lg transition-colors"
                          title="Ubah"
                        >
                          <Edit3 className="w-4 h-4" />
                        </button>
                        <button
                          onClick={() => setDeleteTarget(mapel.id)}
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
                      Belum ada data mata pelajaran.
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* CONFIRMATION */}
      <ConfirmDialog
        isOpen={deleteTarget !== null}
        message="Apakah Anda yakin ingin menghapus mata pelajaran ini? Jadwal pelajaran terkait mata pelajaran ini juga akan terhapus."
        onConfirm={handleDeleteConfirm}
        onCancel={() => setDeleteTarget(null)}
      />

      {/* MODALS */}
      {/* Add Modal */}
      {isAddOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
          <div className="absolute inset-0 bg-slate-900/40 backdrop-blur-sm" onClick={() => setIsAddOpen(false)} />
          <div className="bg-white border border-slate-100 rounded-2xl w-full max-w-sm p-6 shadow-2xl relative z-10 animate-in fade-in zoom-in-95 duration-200">
            <div className="flex justify-between items-center border-b border-slate-50 pb-3 mb-4">
              <h3 className="text-sm font-bold text-slate-800">Tambah Mapel Baru</h3>
              <button onClick={() => setIsAddOpen(false)} className="text-slate-400 hover:text-slate-600">
                <X className="w-4 h-4" />
              </button>
            </div>
            <form onSubmit={handleAddSubmit} className="space-y-4">
              <div>
                <label className="block text-[10px] font-semibold text-slate-500 uppercase tracking-wider mb-1">IDM (Kode Mapel)</label>
                <input
                  type="text"
                  required
                  placeholder="Contoh: M-001"
                  className="w-full px-3 py-2 text-xs bg-slate-50 border border-slate-100 rounded-xl text-slate-800 focus:outline-none focus:border-emerald-500 focus:ring-1 focus:ring-emerald-500"
                  value={formId}
                  onChange={(e) => setFormId(e.target.value)}
                />
              </div>
              <div>
                <label className="block text-[10px] font-semibold text-slate-500 uppercase tracking-wider mb-1">Nama Mata Pelajaran</label>
                <input
                  type="text"
                  required
                  placeholder="Nama Pelajaran"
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
              <h3 className="text-sm font-bold text-slate-800">Ubah Mata Pelajaran</h3>
              <button onClick={() => setIsEditOpen(false)} className="text-slate-400 hover:text-slate-600">
                <X className="w-4 h-4" />
              </button>
            </div>
            <form onSubmit={handleEditSubmit} className="space-y-4">
              <div>
                <label className="block text-[10px] font-semibold text-slate-500 uppercase tracking-wider mb-1">IDM (Tidak Dapat Diubah)</label>
                <input
                  type="text"
                  disabled
                  className="w-full px-3 py-2 text-xs bg-slate-100 border border-slate-100 rounded-xl text-slate-500 cursor-not-allowed"
                  value={editId}
                />
              </div>
              <div>
                <label className="block text-[10px] font-semibold text-slate-500 uppercase tracking-wider mb-1">Nama Mata Pelajaran</label>
                <input
                  type="text"
                  required
                  placeholder="Nama Mata Pelajaran"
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
    </div>
  )
}
