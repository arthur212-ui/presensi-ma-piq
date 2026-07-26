"use client"
import React from "react"
import { AlertTriangle } from "lucide-react"

interface ConfirmDialogProps {
  isOpen: boolean
  title?: string
  message: string
  confirmText?: string
  cancelText?: string
  onConfirm: () => void
  onCancel: () => void
  isDanger?: boolean
}

export default function ConfirmDialog({
  isOpen,
  title = "Konfirmasi Tindakan",
  message,
  confirmText = "Ya, Hapus",
  cancelText = "Batal",
  onConfirm,
  onCancel,
  isDanger = true
}: ConfirmDialogProps) {
  if (!isOpen) return null

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
      {/* Backdrop */}
      <div 
        className="absolute inset-0 bg-slate-900/40 backdrop-blur-sm transition-opacity" 
        onClick={onCancel} 
      />

      {/* Dialog Box */}
      <div className="bg-white border border-slate-100 rounded-2xl w-full max-w-sm p-5 shadow-2xl relative z-10 animate-in fade-in zoom-in-95 duration-200">
        <div className="flex gap-4 items-start">
          <div className={`p-2.5 rounded-xl flex-shrink-0 ${isDanger ? "bg-rose-50 text-rose-500" : "bg-emerald-50 text-emerald-500"}`}>
            <AlertTriangle className="w-5 h-5" />
          </div>
          <div className="space-y-1.5 flex-grow">
            <h3 className="text-sm font-bold text-slate-800">{title}</h3>
            <p className="text-xs text-slate-500 leading-relaxed">{message}</p>
          </div>
        </div>

        <div className="flex gap-2 justify-end mt-6">
          <button
            onClick={onCancel}
            className="px-3.5 py-2 text-xs font-semibold text-slate-500 hover:text-slate-700 bg-slate-50 hover:bg-slate-100 rounded-xl transition-colors"
          >
            {cancelText}
          </button>
          <button
            onClick={onConfirm}
            className={`px-3.5 py-2 text-xs font-semibold text-white rounded-xl transition-colors shadow-sm ${
              isDanger 
                ? "bg-rose-600 hover:bg-rose-500 shadow-rose-600/10" 
                : "bg-emerald-600 hover:bg-emerald-500 shadow-emerald-600/10"
            }`}
          >
            {confirmText}
          </button>
        </div>
      </div>
    </div>
  )
}
