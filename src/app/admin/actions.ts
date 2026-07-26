"use server"
import { prisma } from "@/lib/prisma"
import { revalidatePath } from "next/cache"
import crypto from "crypto"

function hashPassword(password: string) {
  return crypto.pbkdf2Sync(password, 'salt_ma_piq', 1000, 64, 'sha512').toString('hex')
}

// ==========================================
// SISWA ACTIONS
// ==========================================

export async function getSiswaList(params: {
  search?: string
  kelasId?: string
  page?: number
  limit?: number
}) {
  const { search = "", kelasId = "", page = 1, limit = 10 } = params
  const skip = (page - 1) * limit

  const where: any = {}
  if (search) {
    where.nama = { contains: search }
  }
  if (kelasId) {
    where.kelasId = kelasId
  }

  const [data, total] = await Promise.all([
    prisma.siswa.findMany({
      where,
      include: { kelas: true },
      orderBy: { id: "asc" },
      skip,
      take: limit,
    }),
    prisma.siswa.count({ where }),
  ])

  return {
    data: data.map(s => ({
      id: s.id,
      nama: s.nama,
      kelasId: s.kelasId,
      kelasNama: s.kelas.nama
    })),
    total,
    pages: Math.ceil(total / limit)
  }
}

export async function createSiswa(id: string, nama: string, kelasId: string) {
  if (!id || !nama || !kelasId) throw new Error("Semua field harus diisi.")
  
  const existing = await prisma.siswa.findUnique({ where: { id } })
  if (existing) throw new Error(`IDS '${id}' sudah digunakan.`)

  await prisma.siswa.create({
    data: { id, nama, kelasId }
  })
  revalidatePath("/admin/siswa")
  revalidatePath("/admin")
}

export async function updateSiswa(id: string, nama: string, kelasId: string) {
  if (!id || !nama || !kelasId) throw new Error("Semua field harus diisi.")
  
  await prisma.siswa.update({
    where: { id },
    data: { nama, kelasId }
  })
  revalidatePath("/admin/siswa")
}

export async function deleteSiswa(id: string) {
  await prisma.siswa.delete({ where: { id } })
  revalidatePath("/admin/siswa")
  revalidatePath("/admin")
}

export async function bulkDeleteSiswa(ids: string[]) {
  if (!ids.length) return
  await prisma.siswa.deleteMany({
    where: { id: { in: ids } }
  })
  revalidatePath("/admin/siswa")
  revalidatePath("/admin")
}

export async function importSiswa(rows: Array<{ id: string; nama: string; kelasNama: string }>) {
  const errors: string[] = []
  
  // Cache kelas ids by names to speed up validation
  const kelasList = await prisma.kelas.findMany()
  const kelasMap = new Map(kelasList.map(k => [k.nama.toLowerCase(), k.id]))

  // Validation loop
  const idsInImport = new Set<string>()
  const parsedRows: Array<{ id: string; nama: string; kelasId: string }> = []

  for (let i = 0; i < rows.length; i++) {
    const rowNum = i + 2 // 1-indexed, skipping header row (Row 1)
    const { id, nama, kelasNama } = rows[i]

    const cleanId = id ? id.toString().trim() : ""
    const cleanNama = nama ? nama.toString().trim() : ""
    const cleanKelasNama = kelasNama ? kelasNama.toString().trim() : ""

    if (!cleanId) {
      errors.push(`Baris ${rowNum}: IDS kosong.`)
      continue
    }

    if (!cleanNama) {
      errors.push(`Baris ${rowNum}: Nama kosong.`)
      continue
    }

    if (!cleanKelasNama) {
      errors.push(`Baris ${rowNum}: Kelas kosong.`)
      continue
    }

    if (idsInImport.has(cleanId)) {
      errors.push(`Baris ${rowNum}: IDS '${cleanId}' ganda dalam file.`)
      continue
    }
    idsInImport.add(cleanId)

    const dbKelasId = kelasMap.get(cleanKelasNama.toLowerCase())
    if (!dbKelasId) {
      errors.push(`Baris ${rowNum}: Kelas '${cleanKelasNama}' tidak terdaftar di database.`)
      continue
    }

    parsedRows.push({
      id: cleanId,
      nama: cleanNama,
      kelasId: dbKelasId
    })
  }

  // Check unique ID constraints in database
  if (parsedRows.length > 0) {
    const importIds = parsedRows.map(r => r.id)
    const existing = await prisma.siswa.findMany({
      where: { id: { in: importIds } }
    })
    const existingIds = new Set(existing.map(s => s.id))
    for (const row of parsedRows) {
      if (existingIds.has(row.id)) {
        errors.push(`IDS '${row.id}' sudah terpakai di database.`)
      }
    }
  }

  if (errors.length > 0) {
    return { success: false, errors }
  }

  // Batch insert
  await prisma.$transaction(
    parsedRows.map(row => prisma.siswa.create({ data: row }))
  )

  revalidatePath("/admin/siswa")
  revalidatePath("/admin")
  return { success: true }
}

// ==========================================
// GURU ACTIONS
// ==========================================

export async function getGuruList(params: {
  search?: string
  page?: number
  limit?: number
}) {
  const { search = "", page = 1, limit = 10 } = params
  const skip = (page - 1) * limit

  const where: any = {}
  if (search) {
    where.nama = { contains: search }
  }

  const [data, total] = await Promise.all([
    prisma.guru.findMany({
      where,
      orderBy: { id: "asc" },
      skip,
      take: limit,
    }),
    prisma.guru.count({ where }),
  ])

  return {
    data,
    total,
    pages: Math.ceil(total / limit)
  }
}

export async function createGuru(id: string, nama: string, nip?: string, email?: string) {
  if (!id || !nama) throw new Error("IDG dan Nama Guru harus diisi.")
  
  const existing = await prisma.guru.findUnique({ where: { id } })
  if (existing) throw new Error(`IDG '${id}' sudah digunakan.`)

  if (nip) {
    const existingNIP = await prisma.guru.findUnique({ where: { nip } })
    if (existingNIP) throw new Error(`NIP '${nip}' sudah digunakan.`)
  }

  await prisma.$transaction(async (tx) => {
    // 1. Create Guru
    const newGuru = await tx.guru.create({
      data: { id, nama, nip: nip || null, email: email || null }
    })

    // 2. Automatically create matching User account for the Guru (default password: username)
    // Username generated: lowercase of name (word boundaries joined) or simple sanitized code
    const username = id.toLowerCase().replace(/[^a-z0-9]/g, "")
    await tx.user.create({
      data: {
        username,
        nama,
        passwordHash: hashPassword("guru123"), // Default password
        role: "GURU",
        guruId: newGuru.id
      }
    })
  })

  revalidatePath("/admin/guru")
  revalidatePath("/admin")
}

export async function updateGuru(id: string, nama: string, nip?: string, email?: string) {
  if (!id || !nama) throw new Error("IDG dan Nama Guru harus diisi.")
  
  await prisma.$transaction(async (tx) => {
    await tx.guru.update({
      where: { id },
      data: { nama, nip: nip || null, email: email || null }
    })
    // Sync User name as well
    await tx.user.updateMany({
      where: { guruId: id },
      data: { nama }
    })
  })

  revalidatePath("/admin/guru")
}

export async function deleteGuru(id: string) {
  await prisma.guru.delete({ where: { id } })
  revalidatePath("/admin/guru")
  revalidatePath("/admin")
}

export async function bulkDeleteGuru(ids: string[]) {
  if (!ids.length) return
  await prisma.guru.deleteMany({
    where: { id: { in: ids } }
  })
  revalidatePath("/admin/guru")
  revalidatePath("/admin")
}

export async function importGuru(rows: Array<{ id: string; nama: string; nip?: string; email?: string }>) {
  const errors: string[] = []
  const idsInImport = new Set<string>()
  const parsedRows: typeof rows = []

  for (let i = 0; i < rows.length; i++) {
    const rowNum = i + 2
    const { id, nama, nip, email } = rows[i]

    const cleanId = id ? id.toString().trim() : ""
    const cleanNama = nama ? nama.toString().trim() : ""
    const cleanNip = nip ? nip.toString().trim() : ""
    const cleanEmail = email ? email.toString().trim() : ""

    if (!cleanId) {
      errors.push(`Baris ${rowNum}: IDG kosong.`)
      continue
    }

    if (!cleanNama) {
      errors.push(`Baris ${rowNum}: Nama Guru kosong.`)
      continue
    }

    if (idsInImport.has(cleanId)) {
      errors.push(`Baris ${rowNum}: IDG '${cleanId}' ganda dalam file.`)
      continue
    }
    idsInImport.add(cleanId)

    parsedRows.push({
      id: cleanId,
      nama: cleanNama,
      nip: cleanNip || undefined,
      email: cleanEmail || undefined
    })
  }

  if (parsedRows.length > 0) {
    const importIds = parsedRows.map(r => r.id)
    const existing = await prisma.guru.findMany({
      where: { id: { in: importIds } }
    })
    const existingIds = new Set(existing.map(g => g.id))
    for (const row of parsedRows) {
      if (existingIds.has(row.id)) {
        errors.push(`IDG '${row.id}' sudah terpakai di database.`)
      }
    }
  }

  if (errors.length > 0) {
    return { success: false, errors }
  }

  // Batch insert and user generation
  await prisma.$transaction(
    async (tx) => {
      for (const row of parsedRows) {
        const newGuru = await tx.guru.create({
          data: { id: row.id, nama: row.nama, nip: row.nip || null, email: row.email || null }
        })
        const username = row.id.toLowerCase().replace(/[^a-z0-9]/g, "")
        await tx.user.create({
          data: {
            username,
            nama: row.nama,
            passwordHash: hashPassword("guru123"),
            role: "GURU",
            guruId: newGuru.id
          }
        })
      }
    }
  )

  revalidatePath("/admin/guru")
  revalidatePath("/admin")
  return { success: true }
}

// ==========================================
// KELAS ACTIONS
// ==========================================

export async function getKelasList() {
  return prisma.kelas.findMany({
    orderBy: { id: "asc" }
  })
}

export async function createKelas(id: string, nama: string) {
  if (!id || !nama) throw new Error("IDK dan Nama Kelas harus diisi.")
  const existingId = await prisma.kelas.findUnique({ where: { id } })
  if (existingId) throw new Error(`IDK '${id}' sudah digunakan.`)

  const existingNama = await prisma.kelas.findUnique({ where: { nama } })
  if (existingNama) throw new Error(`Nama Kelas '${nama}' sudah ada.`)

  await prisma.kelas.create({ data: { id, nama } })
  revalidatePath("/admin/kelas")
  revalidatePath("/admin")
}

export async function updateKelas(id: string, nama: string) {
  if (!id || !nama) throw new Error("IDK dan Nama Kelas harus diisi.")
  
  const existingNama = await prisma.kelas.findFirst({
    where: { nama, NOT: { id } }
  })
  if (existingNama) throw new Error(`Nama Kelas '${nama}' sudah digunakan kelas lain.`)

  await prisma.kelas.update({
    where: { id },
    data: { nama }
  })
  revalidatePath("/admin/kelas")
}

export async function deleteKelas(id: string) {
  await prisma.kelas.delete({ where: { id } })
  revalidatePath("/admin/kelas")
  revalidatePath("/admin")
}

export async function bulkDeleteKelas(ids: string[]) {
  if (!ids.length) return
  await prisma.kelas.deleteMany({
    where: { id: { in: ids } }
  })
  revalidatePath("/admin/kelas")
  revalidatePath("/admin")
}

export async function importKelas(rows: Array<{ id: string; nama: string }>) {
  const errors: string[] = []
  const idsInImport = new Set<string>()
  const namesInImport = new Set<string>()
  const parsedRows: typeof rows = []

  for (let i = 0; i < rows.length; i++) {
    const rowNum = i + 2
    const { id, nama } = rows[i]

    const cleanId = id ? id.toString().trim() : ""
    const cleanNama = nama ? nama.toString().trim() : ""

    if (!cleanId) {
      errors.push(`Baris ${rowNum}: IDK kosong.`)
      continue
    }

    if (!cleanNama) {
      errors.push(`Baris ${rowNum}: Nama Kelas kosong.`)
      continue
    }

    if (idsInImport.has(cleanId)) {
      errors.push(`Baris ${rowNum}: IDK '${cleanId}' ganda dalam file.`)
      continue
    }
    idsInImport.add(cleanId)

    if (namesInImport.has(cleanNama.toLowerCase())) {
      errors.push(`Baris ${rowNum}: Nama Kelas '${cleanNama}' ganda dalam file.`)
      continue
    }
    namesInImport.add(cleanNama.toLowerCase())

    parsedRows.push({ id: cleanId, nama: cleanNama })
  }

  if (parsedRows.length > 0) {
    const importIds = parsedRows.map(r => r.id)
    const importNames = parsedRows.map(r => r.nama)

    const existingById = await prisma.kelas.findMany({ where: { id: { in: importIds } } })
    const existingByName = await prisma.kelas.findMany({ where: { nama: { in: importNames } } })

    const existingIds = new Set(existingById.map(k => k.id))
    const existingNames = new Set(existingByName.map(k => k.nama.toLowerCase()))

    for (const row of parsedRows) {
      if (existingIds.has(row.id)) {
        errors.push(`IDK '${row.id}' sudah terpakai di database.`)
      }
      if (existingNames.has(row.nama.toLowerCase())) {
        errors.push(`Nama Kelas '${row.nama}' sudah terdaftar di database.`)
      }
    }
  }

  if (errors.length > 0) {
    return { success: false, errors }
  }

  await prisma.$transaction(
    parsedRows.map(row => prisma.kelas.create({ data: row }))
  )

  revalidatePath("/admin/kelas")
  revalidatePath("/admin")
  return { success: true }
}

// ==========================================
// MAPEL (MATA PELAJARAN) ACTIONS
// ==========================================

export async function getMapelList() {
  return prisma.mapel.findMany({
    orderBy: { id: "asc" }
  })
}

export async function createMapel(id: string, nama: string) {
  if (!id || !nama) throw new Error("IDM dan Nama Mapel harus diisi.")
  const existingId = await prisma.mapel.findUnique({ where: { id } })
  if (existingId) throw new Error(`IDM '${id}' sudah digunakan.`)

  const existingNama = await prisma.mapel.findUnique({ where: { nama } })
  if (existingNama) throw new Error(`Nama Mapel '${nama}' sudah ada.`)

  await prisma.mapel.create({ data: { id, nama } })
  revalidatePath("/admin/mapel")
  revalidatePath("/admin")
}

export async function updateMapel(id: string, nama: string) {
  if (!id || !nama) throw new Error("IDM dan Nama Mapel harus diisi.")
  const existingNama = await prisma.mapel.findFirst({
    where: { nama, NOT: { id } }
  })
  if (existingNama) throw new Error(`Nama Mapel '${nama}' sudah digunakan mapel lain.`)

  await prisma.mapel.update({
    where: { id },
    data: { nama }
  })
  revalidatePath("/admin/mapel")
}

export async function deleteMapel(id: string) {
  await prisma.mapel.delete({ where: { id } })
  revalidatePath("/admin/mapel")
  revalidatePath("/admin")
}

// ==========================================
// JAM PELAJARAN ACTIONS
// ==========================================

export async function getJamList() {
  return prisma.jam.findMany({
    orderBy: { jamKe: "asc" }
  })
}

export async function updateJam(id: string, waktuMulai: string, waktuSelesai: string) {
  if (!waktuMulai || !waktuSelesai) throw new Error("Jam mulai dan jam selesai harus terisi.")
  
  await prisma.jam.update({
    where: { id },
    data: { waktuMulai, waktuSelesai }
  })
  revalidatePath("/admin/jam")
}

// ==========================================
// JADWAL PELAJARAN ACTIONS
// ==========================================

export async function getJadwalList(hari: string) {
  const data = await prisma.jadwal.findMany({
    where: { hari },
    include: {
      kelas: true,
      jam: true,
      guru: true,
      mapel: true
    },
    orderBy: [
      { kelasId: "asc" },
      { jam: { jamKe: "asc" } }
    ]
  })

  return data.map(j => ({
    id: j.id,
    kelasId: j.kelasId,
    kelasNama: j.kelas.nama,
    hari: j.hari,
    jamId: j.jamId,
    jamKe: j.jam.jamKe,
    waktu: `${j.jam.waktuMulai}-${j.jam.waktuSelesai}`,
    guruId: j.guruId,
    guruNama: j.guru.nama,
    mapelId: j.mapelId,
    mapelNama: j.mapel.nama
  }))
}

export async function createJadwal(params: {
  kelasId: string
  hari: string
  jamId: string
  guruId: string
  mapelId: string
}) {
  const { kelasId, hari, jamId, guruId, mapelId } = params

  // Conflict check: A class can only have one subject at a specific day and hour
  const existing = await prisma.jadwal.findFirst({
    where: { kelasId, hari, jamId }
  })
  if (existing) {
    throw new Error("Kelas ini sudah memiliki jadwal pelajaran pada hari dan jam yang sama.")
  }

  await prisma.jadwal.create({
    data: { kelasId, hari, jamId, guruId, mapelId }
  })

  revalidatePath("/admin/jadwal")
  revalidatePath("/admin")
}

export async function updateJadwal(id: string, params: {
  kelasId: string
  hari: string
  jamId: string
  guruId: string
  mapelId: string
}) {
  const { kelasId, hari, jamId, guruId, mapelId } = params

  const existing = await prisma.jadwal.findFirst({
    where: { kelasId, hari, jamId, NOT: { id } }
  })
  if (existing) {
    throw new Error("Kelas ini sudah memiliki jadwal pelajaran pada hari dan jam yang sama.")
  }

  await prisma.jadwal.update({
    where: { id },
    data: { kelasId, hari, jamId, guruId, mapelId }
  })

  revalidatePath("/admin/jadwal")
}

export async function deleteJadwal(id: string) {
  await prisma.jadwal.delete({ where: { id } })
  revalidatePath("/admin/jadwal")
  revalidatePath("/admin")
}

export async function bulkDeleteJadwal(ids: string[]) {
  if (!ids.length) return
  await prisma.jadwal.deleteMany({
    where: { id: { in: ids } }
  })
  revalidatePath("/admin/jadwal")
  revalidatePath("/admin")
}

export async function importJadwal(rows: Array<{
  kelasNama: string
  hari: string
  jamKe: number
  guruNama: string
  mapelNama: string
}>) {
  const errors: string[] = []

  // Load all referencing tables to resolve links
  const [kelasList, jamList, guruList, mapelList] = await Promise.all([
    prisma.kelas.findMany(),
    prisma.jam.findMany(),
    prisma.guru.findMany(),
    prisma.mapel.findMany()
  ])

  const kelasMap = new Map(kelasList.map(k => [k.nama.toLowerCase().trim(), k.id]))
  const jamMap = new Map(jamList.map(j => [j.jamKe, j.id]))
  const guruMap = new Map(guruList.map(g => [g.nama.toLowerCase().trim(), g.id]))
  const mapelMap = new Map(mapelList.map(m => [m.nama.toLowerCase().trim(), m.id]))

  const parsedRows: Array<{
    kelasId: string
    hari: string
    jamId: string
    guruId: string
    mapelId: string
  }> = []

  const duplicateCheckSet = new Set<string>()

  for (let i = 0; i < rows.length; i++) {
    const rowNum = i + 2
    const { kelasNama, hari, jamKe, guruNama, mapelNama } = rows[i]

    const cleanKelasNama = kelasNama ? kelasNama.toString().trim() : ""
    const cleanHari = hari ? hari.toString().trim() : ""
    const cleanGuruNama = guruNama ? guruNama.toString().trim() : ""
    const cleanMapelNama = mapelNama ? mapelNama.toString().trim() : ""
    const cleanJamKe = jamKe ? Number(jamKe) : 0

    if (!cleanKelasNama) {
      errors.push(`Baris ${rowNum}: Kelas kosong.`)
      continue
    }
    if (!cleanHari) {
      errors.push(`Baris ${rowNum}: Hari kosong.`)
      continue
    }
    if (!cleanJamKe) {
      errors.push(`Baris ${rowNum}: Jam pelajaran ke- kosong.`)
      continue
    }
    if (!cleanGuruNama) {
      errors.push(`Baris ${rowNum}: Nama Guru kosong.`)
      continue
    }
    if (!cleanMapelNama) {
      errors.push(`Baris ${rowNum}: Mapel kosong.`)
      continue
    }

    const validHari = ["Senin", "Selasa", "Rabu", "Kamis", "Sabtu"]
    if (!validHari.includes(cleanHari)) {
      errors.push(`Baris ${rowNum}: Hari '${cleanHari}' tidak valid (hanya boleh: Senin, Selasa, Rabu, Kamis, Sabtu).`)
      continue
    }

    const kelasId = kelasMap.get(cleanKelasNama.toLowerCase())
    if (!kelasId) {
      errors.push(`Baris ${rowNum}: Kelas '${cleanKelasNama}' tidak ditemukan.`)
      continue
    }

    const jamId = jamMap.get(cleanJamKe)
    if (!jamId) {
      errors.push(`Baris ${rowNum}: Jam Pelajaran ke-${cleanJamKe} tidak ditemukan.`)
      continue
    }

    const guruId = guruMap.get(cleanGuruNama.toLowerCase())
    if (!guruId) {
      errors.push(`Baris ${rowNum}: Guru '${cleanGuruNama}' tidak ditemukan.`)
      continue
    }

    const mapelId = mapelMap.get(cleanMapelNama.toLowerCase())
    if (!mapelId) {
      errors.push(`Baris ${rowNum}: Mata Pelajaran '${cleanMapelNama}' tidak ditemukan.`)
      continue
    }

    // Check duplicate in file itself
    const fileKey = `${kelasId}-${cleanHari}-${jamId}`
    if (duplicateCheckSet.has(fileKey)) {
      errors.push(`Baris ${rowNum}: Konflik jadwal ganda untuk Kelas, Hari, dan Jam yang sama terdeteksi di dalam file.`)
      continue
    }
    duplicateCheckSet.add(fileKey)

    parsedRows.push({ kelasId, hari: cleanHari, jamId, guruId, mapelId })
  }

  // Check database unique index conflicts
  if (parsedRows.length > 0) {
    for (let i = 0; i < parsedRows.length; i++) {
      const row = parsedRows[i]
      const rowNum = i + 2
      const conflict = await prisma.jadwal.findFirst({
        where: {
          kelasId: row.kelasId,
          hari: row.hari,
          jamId: row.jamId
        }
      })
      if (conflict) {
        errors.push(`Baris ${rowNum}: Jadwal sudah ada di database untuk Kelas, Hari, dan Jam ini.`)
      }
    }
  }

  if (errors.length > 0) {
    return { success: false, errors }
  }

  // Insert all
  await prisma.$transaction(
    parsedRows.map(row => prisma.jadwal.create({ data: row }))
  )

  revalidatePath("/admin/jadwal")
  revalidatePath("/admin")
  return { success: true }
}
