import React from "react"
import { prisma } from "@/lib/prisma"
import DashboardClient from "./DashboardClient"

export const revalidate = 0 // Disable cache to get real-time stats

function getHariIndonesian(date: Date) {
  const days = ["Minggu", "Senin", "Selasa", "Rabu", "Kamis", "Jumat", "Sabtu"]
  return days[date.getDay()]
}

export default async function AdminDashboardPage() {
  const today = new Date()
  
  // Format YYYY-MM-DD in GMT+7
  const year = today.getFullYear()
  const month = String(today.getMonth() + 1).padStart(2, "0")
  const day = String(today.getDate()).padStart(2, "0")
  const todayStr = `${year}-${month}-${day}`
  const todayHari = getHariIndonesian(today)

  // 1. Core Statistics Counts
  const [siswaCount, guruCount, kelasCount, mapelCount, jadwalCount] = await Promise.all([
    prisma.siswa.count(),
    prisma.guru.count(),
    prisma.kelas.count(),
    prisma.mapel.count(),
    prisma.jadwal.count()
  ])

  // 2. Schedules today
  const schedulesToday = await prisma.jadwal.findMany({
    where: { hari: todayHari },
    include: {
      kelas: true,
      guru: true,
      mapel: true,
      jam: true
    }
  })

  // 3. Attendance records completed today
  const presensiToday = await prisma.presensi.findMany({
    where: { tanggal: todayStr },
    include: {
      details: true
    }
  })

  const completedJadwalIds = new Set(presensiToday.map(p => p.jadwalId))

  // 4. Calculate unfilled schedules/teachers
  const unfilledSchedules = schedulesToday
    .filter(s => !completedJadwalIds.has(s.id))
    .map(s => ({
      id: s.id,
      hari: s.hari,
      jamKe: s.jam.jamKe,
      waktuMulai: s.jam.waktuMulai,
      waktuSelesai: s.jam.waktuSelesai,
      kelas: s.kelas.nama,
      guru: s.guru.nama,
      mapel: s.mapel.nama
    }))
    .sort((a, b) => a.jamKe - b.jamKe)

  // 5. Compute percentage of attendance filled
  const totalSchedulesToday = schedulesToday.length
  const completedSchedules = presensiToday.length
  const percentCompleted = totalSchedulesToday > 0 
    ? Math.round((completedSchedules / totalSchedulesToday) * 100) 
    : 0

  // 6. Compute student presence metrics
  const allDetails = presensiToday.flatMap(p => p.details)
  const totalChecked = allDetails.length
  const hadirCount = allDetails.filter(d => d.status === "HADIR").length
  const izinCount = allDetails.filter(d => d.status === "IZIN").length
  const sakitCount = allDetails.filter(d => d.status === "SAKIT").length
  const alfaCount = allDetails.filter(d => d.status === "ALFA").length
  
  const percentHadir = totalChecked > 0 
    ? Math.round((hadirCount / totalChecked) * 100) 
    : 0

  const stats = {
    siswa: siswaCount,
    guru: guruCount,
    kelas: kelasCount,
    mapel: mapelCount,
    jadwal: jadwalCount,
    completedSchedules,
    totalSchedulesToday,
    percentCompleted,
    totalChecked,
    totalHadir: hadirCount,
    percentHadir,
    hadirCount,
    izinCount,
    sakitCount,
    alfaCount
  }

  return (
    <div className="space-y-4">
      <div>
        <h1 className="text-base font-extrabold text-slate-800 tracking-tight">Ringkasan Hari Ini</h1>
        <p className="text-xs text-slate-400 mt-0.5">
          Hari {todayHari}, {day}-{month}-{year} — Pemantauan kehadiran madrasah
        </p>
      </div>

      <DashboardClient stats={stats} unfilledSchedules={unfilledSchedules} />
    </div>
  )
}
