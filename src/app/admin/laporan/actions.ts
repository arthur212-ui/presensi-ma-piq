"use server"
import { prisma } from "@/lib/prisma"

// 1. Get Daily Report Matrix
export async function getDailyReportData(tanggal: string, kelasId: string) {
  if (!tanggal || !kelasId) return { headers: [], rows: [] }

  // Get classroom details
  const kelas = await prisma.kelas.findUnique({
    where: { id: kelasId }
  })
  if (!kelas) return { headers: [], rows: [] }

  // Get all students in the class
  const students = await prisma.siswa.findMany({
    where: { kelasId },
    orderBy: { nama: "asc" }
  })

  // Get all schedules for this class on this day of the week
  // First get the day name from date
  const dateObj = new Date(tanggal)
  const days = ["Minggu", "Senin", "Selasa", "Rabu", "Kamis", "Jumat", "Sabtu"]
  const hariIni = days[dateObj.getDay()]

  const schedules = await prisma.jadwal.findMany({
    where: {
      kelasId,
      hari: hariIni
    },
    include: {
      jam: true,
      mapel: true
    },
    orderBy: {
      jam: { jamKe: "asc" }
    }
  })

  // Fetch all attendance sheets for these schedules on the selected date
  const presensiList = await prisma.presensi.findMany({
    where: {
      tanggal,
      jadwalId: { in: schedules.map(s => s.id) }
    },
    include: {
      details: true
    }
  })

  const presensiMap = new Map(presensiList.map(p => [p.jadwalId, p]))

  // Construct table headers
  const headers = [
    { key: "nama", label: "Nama Siswa" },
    ...schedules.map(s => ({
      key: s.id,
      label: `Jam ${s.jam.jamKe} (${s.mapel.nama})`
    }))
  ]

  // Construct table rows (per student)
  const rows = students.map(student => {
    const rowData: any = {
      siswaId: student.id,
      nama: student.nama
    }

    schedules.forEach(s => {
      const presensi = presensiMap.get(s.id)
      const detail = presensi?.details.find(d => d.siswaId === student.id)
      
      rowData[s.id] = {
        status: detail?.status || "-",
        catatan: detail?.catatan || ""
      }
    })

    return rowData
  })

  return {
    kelasNama: kelas.nama,
    headers,
    rows
  }
}

// 2. Get Monthly Report Data
export async function getMonthlyReportData(bulan: string, kelasId: string) {
  if (!bulan || !kelasId) return []

  const students = await prisma.siswa.findMany({
    where: { kelasId },
    orderBy: { nama: "asc" }
  })

  // Fetch all attendance details for this class in the selected month
  // Dates in database: YYYY-MM-DD. Selected month: YYYY-MM
  const details = await prisma.presensiDetail.findMany({
    where: {
      siswa: { kelasId },
      presensi: {
        tanggal: { startsWith: `${bulan}-` }
      }
    },
    include: {
      presensi: true
    }
  })

  return compileStats(students, details)
}

// 3. Get Semester Report Data
export async function getSemesterReportData(tahun: string, semester: "Ganjil" | "Genap", kelasId: string) {
  if (!tahun || !semester || !kelasId) return []

  const students = await prisma.siswa.findMany({
    where: { kelasId },
    orderBy: { nama: "asc" }
  })

  // Semester month mappings
  // Ganjil: Jul-Dec (07, 08, 09, 10, 11, 12)
  // Genap: Jan-Jun (01, 02, 03, 04, 05, 06)
  const months = semester === "Ganjil" 
    ? ["07", "08", "09", "10", "11", "12"]
    : ["01", "02", "03", "04", "05", "06"]

  const startsWithConditions = months.map(m => `${tahun}-${m}-`)

  // Fetch all details matching classroom and semester months
  const details = await prisma.presensiDetail.findMany({
    where: {
      siswa: { kelasId },
      OR: startsWithConditions.map(cond => ({
        presensi: {
          tanggal: { startsWith: cond }
        }
      }))
    },
    include: {
      presensi: true
    }
  })

  return compileStats(students, details)
}

// Helper to compile stats
function compileStats(students: any[], details: any[]) {
  const statsMap = new Map<string, { hadir: number; sakit: number; izin: number; alfa: number }>()
  
  students.forEach(s => {
    statsMap.set(s.id, { hadir: 0, sakit: 0, izin: 0, alfa: 0 })
  })

  details.forEach(d => {
    const stat = statsMap.get(d.siswaId)
    if (stat) {
      if (d.status === "HADIR") stat.hadir++
      else if (d.status === "IZIN") stat.izin++
      else if (d.status === "SAKIT") stat.sakit++
      else if (d.status === "ALFA") stat.alfa++
    }
  })

  return students.map(s => {
    const stat = statsMap.get(s.id) || { hadir: 0, sakit: 0, izin: 0, alfa: 0 }
    const totalDays = stat.hadir + stat.izin + stat.sakit + stat.alfa
    const presentase = totalDays > 0 
      ? Math.round((stat.hadir / totalDays) * 100) 
      : 0

    return {
      siswaId: s.id,
      siswaNama: s.nama,
      hadir: stat.hadir,
      sakit: stat.sakit,
      izin: stat.izin,
      alfa: stat.alfa,
      presentase
    }
  })
}

// 4. Get Teacher Journal Report Data
export async function getTeacherReportData(guruId: string, bulan: string) {
  if (!guruId) return []

  const whereCondition: any = { guruId }
  if (bulan) {
    whereCondition.tanggal = { startsWith: `${bulan}-` }
  }

  // Get all attendance sheet headers filled by teacher
  const presensiList = await prisma.presensi.findMany({
    where: whereCondition,
    include: {
      jadwal: {
        include: {
          kelas: true,
          jam: true,
          mapel: true
        }
      }
    },
    orderBy: {
      tanggal: "desc"
    }
  })

  return presensiList.map((p, idx) => {
    const dateObj = new Date(p.tanggal)
    const days = ["Minggu", "Senin", "Selasa", "Rabu", "Kamis", "Jumat", "Sabtu"]
    const hari = days[dateObj.getDay()]

    return {
      no: idx + 1,
      tanggal: p.tanggal,
      hari,
      jamKe: p.jadwal.jam.jamKe,
      kelas: p.jadwal.kelas.nama,
      mapel: p.jadwal.mapel.nama,
      jurnal: p.jurnal,
      statusPresensi: "Terisi (Lengkap)"
    }
  })
}
