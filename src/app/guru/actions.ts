"use server"
import { prisma } from "@/lib/prisma"
import { revalidatePath } from "next/cache"

function getHariIndonesian(date: Date) {
  const days = ["Minggu", "Senin", "Selasa", "Rabu", "Kamis", "Jumat", "Sabtu"]
  return days[date.getDay()]
}

// 1. Get today's schedules for teacher
export async function getGuruSchedulesToday(guruId: string) {
  if (!guruId) return []
  const todayHari = getHariIndonesian(new Date())

  const schedules = await prisma.jadwal.findMany({
    where: { 
      guruId,
      hari: todayHari
    },
    include: {
      kelas: true,
      jam: true,
      mapel: true
    },
    orderBy: {
      jam: { jamKe: "asc" }
    }
  })

  // Format today's date YYYY-MM-DD
  const today = new Date()
  const year = today.getFullYear()
  const month = String(today.getMonth() + 1).padStart(2, "0")
  const day = String(today.getDate()).padStart(2, "0")
  const todayStr = `${year}-${month}-${day}`

  // Check which schedules already have filled attendance sheets
  const filledAttendance = await prisma.presensi.findMany({
    where: {
      guruId,
      tanggal: todayStr,
      jadwalId: { in: schedules.map(s => s.id) }
    },
    select: {
      jadwalId: true
    }
  })

  const filledIds = new Set(filledAttendance.map(a => a.jadwalId))

  return schedules.map(s => ({
    id: s.id,
    kelas: s.kelas.nama,
    mapel: s.mapel.nama,
    jamKe: s.jam.jamKe,
    waktu: `${s.jam.waktuMulai} - ${s.jam.waktuSelesai}`,
    sudahIsi: filledIds.has(s.id)
  }))
}

// 2. Fetch students list and attendance details for a specific schedule and date
export async function getPresensiData(jadwalId: string, tanggalStr: string) {
  // Get the schedule details
  const jadwal = await prisma.jadwal.findUnique({
    where: { id: jadwalId },
    include: {
      kelas: true,
      mapel: true,
      jam: true
    }
  })

  if (!jadwal) throw new Error("Jadwal pelajaran tidak ditemukan.")

  // Get all students in the class
  const students = await prisma.siswa.findMany({
    where: { kelasId: jadwal.kelasId },
    orderBy: { nama: "asc" }
  })

  // Get existing attendance header if already filled
  const existingHeader = await prisma.presensi.findUnique({
    where: {
      jadwalId_tanggal: {
        jadwalId,
        tanggal: tanggalStr
      }
    },
    include: {
      details: true
    }
  })

  // Map students with existing attendance status or default to "HADIR"
  const detailsMap = new Map(existingHeader?.details.map(d => [d.siswaId, d]))

  const studentList = students.map(s => {
    const existingDetail = detailsMap.get(s.id)
    return {
      id: s.id,
      nama: s.nama,
      status: existingDetail?.status || "HADIR",
      catatan: existingDetail?.catatan || ""
    }
  })

  return {
    kelasNama: jadwal.kelas.nama,
    mapelNama: jadwal.mapel.nama,
    jamKe: jadwal.jam.jamKe,
    jurnal: existingHeader?.jurnal || "",
    students: studentList
  }
}

// 3. Submit or edit attendance sheet
export async function submitPresensi(params: {
  jadwalId: string
  tanggal: string
  guruId: string
  jurnal: string
  details: Array<{
    siswaId: string
    status: string
    catatan?: string
  }>
}) {
  const { jadwalId, tanggal, guruId, jurnal, details } = params

  await prisma.$transaction(async (tx) => {
    // 1. Create or update Presensi header
    const header = await tx.presensi.upsert({
      where: {
        jadwalId_tanggal: {
          jadwalId,
          tanggal
        }
      },
      update: {
        jurnal,
        guruId
      },
      create: {
        jadwalId,
        tanggal,
        jurnal,
        guruId
      }
    })

    // 2. Delete existing details and recreate them to sync state
    await tx.presensiDetail.deleteMany({
      where: { presensiId: header.id }
    })

    // 3. Insert new details
    await tx.presensiDetail.createMany({
      data: details.map(d => ({
        presensiId: header.id,
        siswaId: d.siswaId,
        status: d.status,
        catatan: d.status === "ALFA" ? (d.catatan || "") : null // Only store notes if student is Alfa
      }))
    })
  })

  revalidatePath("/guru")
  revalidatePath("/admin")
}
