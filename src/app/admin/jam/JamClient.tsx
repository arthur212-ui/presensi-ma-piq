"use client"
import React, { useState, useEffect, useCallback } from "react"
import { Edit3, Clock, X } from "lucide-react"
import { useToast } from "@/components/Toast"
import { TableSkeleton } from "@/components/Skeletons"
import { getJamList, updateJam } from "../actions"

interface Jam {
  id: string
  jamKe: number
  waktuMulai: string
  waktuSelesai: string
}

export default function JamClient() {
  const { toast } = useToast()

  // States
  const [data, setData] = useState<Jam[]>([])
  const [loading, setLoading] = useState(true)

  // Modal
  const [isEditOpen, setIsEditOpen] = useState(false)
  const [editId, setEditId] = useState("")
  const [editJamKe, setEditJamKe] = useState<number>(1)
  const [formMulai, setFormMulai] = useState("")
  const [formSelesai, setFormSelesai] = useState("")

  const fetchData = useCallback(async () => {
    setLoading(true)
    try {
      const res = await getJamList()
      setData(res)
    } catch (err) {
      toast("Gagal memuat jam pelajaran.", "error")
    } finally {
      setLoading(false)
    }
  }, [toast])

  useEffect(() => {
    fetchData()
  }, [fetchData])

  const openEdit = (jam: Jam) => {
    setEditId(jam.id)
    setEditJamKe(jam.jamKe)
    setFormMulai(jam.waktuMulai)
    setFormSelesai(jam.waktuSelesai)
    setIsEditOpen(true)
  }

  const handleEditSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    try {
      await updateJam(editId, formMulai, formSelesai)
      toast(`Waktu Jam Pelajaran Ke-${editJamKe} berhasil diperbarui.`)
      setIsEditOpen(false)
      fetchData()
    } catch (err: any) {
      toast(err.message || "Gagal memperbarui jam pelajaran.", "error")
    }
  }

  return (
    <div className="space-y-6">
      {/* Header */}
      <div>
        <h1 className="text-base font-extrabold text-slate-800 tracking-tight">Jam Pelajaran</h1>
        <p className="text-xs text-slate-400 mt-0.5">Konfigurasi batasan waktu awal dan akhir untuk tiap jam pelajaran</p>
      </div>

      {/* Datatable */}
      {loading ? (
        <TableSkeleton rows={5} cols={3} />
      ) : (
        <div className="bg-white border border-slate-100 rounded-2xl overflow-hidden shadow-sm max-w-xl">
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="bg-slate-50/50 border-b border-slate-100 text-[10px] font-bold text-slate-400 uppercase tracking-wider">
                  <th className="p-4 w-28 text-center">Jam Ke-</th>
                  <th className="p-4 text-center">Waktu Pelajaran</th>
                  <th className="p-4 w-24 text-center">Aksi</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-50">
                {data.length > 0 ? (
                  data.map((jam) => (
                    <tr key={jam.id} className="hover:bg-slate-50/40 text-xs text-slate-700 transition-colors">
                      <td className="p-4 text-center">
                        <span className="inline-flex items-center justify-center w-8 h-8 rounded-full bg-emerald-50 text-emerald-700 font-bold">
                          {jam.jamKe}
                        </span>
                      </td>
                      <td className="p-4 text-center font-semibold text-slate-700">
                        {jam.waktuMulai} - {jam.waktuSelesai}
                      </td>
                      <td className="p-4 flex justify-center">
                        <button
                          onClick={() => openEdit(jam)}
                          className="flex items-center gap-1 px-3 py-1.5 border border-slate-200 hover:bg-slate-50 text-slate-600 rounded-lg transition-colors font-medium text-[11px]"
                        >
                          <Edit3 className="w-3.5 h-3.5 text-slate-400" />
                          <span>Ubah</span>
                        </button>
                      </td>
                    </tr>
                  ))
                ) : (
                  <tr>
                    <td colSpan={3} className="p-8 text-center text-slate-400">
                      Belum ada konfigurasi jam pelajaran.
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* Edit Modal */}
      {isEditOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
          <div className="absolute inset-0 bg-slate-900/40 backdrop-blur-sm" onClick={() => setIsEditOpen(false)} />
          <div className="bg-white border border-slate-100 rounded-2xl w-full max-w-sm p-6 shadow-2xl relative z-10 animate-in fade-in zoom-in-95 duration-200">
            <div className="flex justify-between items-center border-b border-slate-50 pb-3 mb-4">
              <h3 className="text-sm font-bold text-slate-800 flex items-center gap-1.5">
                <Clock className="w-4 h-4 text-emerald-500" />
                <span>Ubah Waktu Jam Ke-{editJamKe}</span>
              </h3>
              <button onClick={() => setIsEditOpen(false)} className="text-slate-400 hover:text-slate-600">
                <X className="w-4 h-4" />
              </button>
            </div>
            <form onSubmit={handleEditSubmit} className="space-y-4">
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-[10px] font-semibold text-slate-500 uppercase tracking-wider mb-1">Mulai</label>
                  <input
                    type="text"
                    required
                    placeholder="Contoh: 07.30"
                    className="w-full px-3 py-2 text-xs bg-slate-50 border border-slate-100 rounded-xl text-slate-800 focus:outline-none focus:border-emerald-500 focus:ring-1 focus:ring-emerald-500"
                    value={formMulai}
                    onChange={(e) => setFormMulai(e.target.value)}
                  />
                </div>
                <div>
                  <label className="block text-[10px] font-semibold text-slate-500 uppercase tracking-wider mb-1">Selesai</label>
                  <input
                    type="text"
                    required
                    placeholder="Contoh: 08.30"
                    className="w-full px-3 py-2 text-xs bg-slate-50 border border-slate-100 rounded-xl text-slate-800 focus:outline-none focus:border-emerald-500 focus:ring-1 focus:ring-emerald-500"
                    value={formSelesai}
                    onChange={(e) => setFormSelesai(e.target.value)}
                  />
                </div>
              </div>
              <p className="text-[10px] text-slate-400">
                Format waktu dianjurkan menggunakan tanda titik (e.g. HH.MM) sesuai struktur penjadwalan.
              </p>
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
                  Simpan Waktu
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  )
}
