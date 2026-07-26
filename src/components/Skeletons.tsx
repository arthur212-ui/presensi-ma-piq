import React from "react"

export function DashboardSkeleton() {
  return (
    <div className="space-y-6 animate-pulse-fast">
      {/* Stat Card Skeletons */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 md:gap-4">
        {[...Array(4)].map((_, i) => (
          <div key={i} className="bg-white border border-slate-100 p-4 rounded-2xl space-y-2">
            <div className="w-1/3 h-3.5 bg-slate-100 rounded" />
            <div className="w-2/3 h-6 bg-slate-100 rounded" />
          </div>
        ))}
      </div>

      {/* Grid Skeletons */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <div className="lg:col-span-2 bg-white border border-slate-100 p-5 rounded-2xl space-y-4">
          <div className="w-1/4 h-4 bg-slate-100 rounded" />
          <div className="space-y-2">
            <div className="w-full h-10 bg-slate-50 rounded" />
            <div className="w-full h-10 bg-slate-50 rounded" />
            <div className="w-full h-10 bg-slate-50 rounded" />
          </div>
        </div>
        <div className="bg-white border border-slate-100 p-5 rounded-2xl space-y-4">
          <div className="w-1/2 h-4 bg-slate-100 rounded" />
          <div className="space-y-3">
            <div className="flex gap-2">
              <div className="w-10 h-10 bg-slate-100 rounded-full" />
              <div className="flex-1 space-y-2">
                <div className="w-1/2 h-3 bg-slate-100 rounded" />
                <div className="w-1/3 h-2 bg-slate-100 rounded" />
              </div>
            </div>
            <div className="flex gap-2">
              <div className="w-10 h-10 bg-slate-100 rounded-full" />
              <div className="flex-1 space-y-2">
                <div className="w-1/2 h-3 bg-slate-100 rounded" />
                <div className="w-1/3 h-2 bg-slate-100 rounded" />
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  )
}

export function TableSkeleton({ rows = 5, cols = 4 }: { rows?: number; cols?: number }) {
  return (
    <div className="bg-white border border-slate-100 rounded-2xl overflow-hidden animate-pulse-fast">
      <div className="p-4 border-b border-slate-50 flex items-center justify-between">
        <div className="w-1/4 h-8 bg-slate-100 rounded-xl" />
        <div className="w-1/3 h-8 bg-slate-100 rounded-xl" />
      </div>
      <table className="w-full">
        <thead>
          <tr className="border-b border-slate-50">
            {[...Array(cols)].map((_, i) => (
              <th key={i} className="p-4"><div className="w-16 h-3.5 bg-slate-100 rounded mx-auto" /></th>
            ))}
          </tr>
        </thead>
        <tbody>
          {[...Array(rows)].map((_, r) => (
            <tr key={r} className="border-b border-slate-50">
              {[...Array(cols)].map((_, c) => (
                <td key={c} className="p-4"><div className="w-24 h-3 bg-slate-50 rounded mx-auto" /></td>
              ))}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  )
}

export function CardListSkeleton() {
  return (
    <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4 animate-pulse-fast">
      {[...Array(6)].map((_, i) => (
        <div key={i} className="bg-white border border-slate-100 p-4 rounded-2xl space-y-3">
          <div className="flex items-center justify-between">
            <div className="w-1/2 h-4 bg-slate-100 rounded" />
            <div className="w-10 h-10 bg-slate-50 rounded-full" />
          </div>
          <div className="w-3/4 h-3 bg-slate-100 rounded" />
          <div className="w-1/3 h-5 bg-slate-50 rounded-lg" />
        </div>
      ))}
    </div>
  )
}
