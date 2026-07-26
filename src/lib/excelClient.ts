import * as XLSX from "xlsx"

// Helper to trigger download in browser
function saveAsExcel(wb: XLSX.WorkBook, filename: string) {
  XLSX.writeFile(wb, filename)
}

// 1. Download templates
export function downloadTemplate(type: "siswa" | "guru" | "kelas" | "jadwal") {
  let headers: string[] = []
  let sampleData: any[][] = []
  let filename = ""

  if (type === "siswa") {
    headers = ["IDS", "Nama", "Kelas"]
    sampleData = [
      ["S-001", "Ahmad Fauzi", "X-A"],
      ["S-002", "Budi Santoso", "X-A"],
      ["S-003", "Citra Lestari", "X-A"]
    ]
    filename = "template_siswa.xlsx"
  } else if (type === "guru") {
    headers = ["IDG", "Nama Guru", "NIP", "Email"]
    sampleData = [
      ["G-001", "Ustadz Ahmad, S.Pd.", "19800101", "ahmad@mapiq.sch.id"],
      ["G-002", "Ustadzah Fatimah, S.Pd.", "19850202", "fatimah@mapiq.sch.id"]
    ]
    filename = "template_guru.xlsx"
  } else if (type === "kelas") {
    headers = ["IDK", "Nama Kelas"]
    sampleData = [
      ["K-001", "X-A"],
      ["K-002", "X-B"],
      ["K-003", "XI-A"]
    ]
    filename = "template_kelas.xlsx"
  } else if (type === "jadwal") {
    headers = ["Kelas", "Hari", "Jam Pelajaran Ke", "Nama Guru", "Mata Pelajaran"]
    sampleData = [
      ["X-A", "Senin", 1, "Ustadz Ahmad, S.Pd.", "Alquran Hadis"],
      ["X-A", "Senin", 2, "Ustadz Ahmad, S.Pd.", "Alquran Hadis"],
      ["X-B", "Senin", 1, "Ustadzah Fatimah, S.Pd.", "Bahasa Arab"]
    ]
    filename = "template_jadwal.xlsx"
  }

  const ws = XLSX.utils.aoa_to_sheet([headers, ...sampleData])
  const wb = XLSX.utils.book_new()
  XLSX.utils.book_append_sheet(wb, ws, "Sheet1")
  saveAsExcel(wb, filename)
}

// 2. Export Daily attendance report to Excel
export function exportDailyToExcel(
  data: Array<{
    siswaId: string
    siswaNama: string
    status: string
    catatan: string
  }>,
  title: string
) {
  const headers = ["No", "ID Siswa", "Nama Siswa", "Status Presensi", "Catatan Guru"]
  const rows = data.map((item, idx) => [
    idx + 1,
    item.siswaId,
    item.siswaNama,
    item.status,
    item.catatan || "-"
  ])

  const ws = XLSX.utils.aoa_to_sheet([[title], [], headers, ...rows])
  // Auto-width adjustment
  ws["!cols"] = [{ wch: 5 }, { wch: 15 }, { wch: 30 }, { wch: 15 }, { wch: 35 }]
  const wb = XLSX.utils.book_new()
  XLSX.utils.book_append_sheet(wb, ws, "Rekap Harian")
  saveAsExcel(wb, `${title.replace(/[^a-zA-Z0-9]/g, "_")}.xlsx`)
}

// 3. Export Monthly presence summary
export function exportMonthlyToExcel(
  data: Array<{
    siswaId: string
    siswaNama: string
    hadir: number
    sakit: number
    izin: number
    alfa: number
    presentase: number
  }>,
  title: string
) {
  const headers = ["No", "ID Siswa", "Nama Siswa", "Hadir", "Sakit", "Izin", "Alfa", "Persentase Kehadiran (%)"]
  const rows = data.map((item, idx) => [
    idx + 1,
    item.siswaId,
    item.siswaNama,
    item.hadir,
    item.sakit,
    item.izin,
    item.alfa,
    item.presentase
  ])

  const ws = XLSX.utils.aoa_to_sheet([[title], [], headers, ...rows])
  ws["!cols"] = [{ wch: 5 }, { wch: 15 }, { wch: 30 }, { wch: 8 }, { wch: 8 }, { wch: 8 }, { wch: 8 }, { wch: 25 }]
  const wb = XLSX.utils.book_new()
  XLSX.utils.book_append_sheet(wb, ws, "Rekap Bulanan")
  saveAsExcel(wb, `${title.replace(/[^a-zA-Z0-9]/g, "_")}.xlsx`)
}

// 4. Export Semester presence summary
export function exportSemesterToExcel(
  data: Array<{
    siswaId: string
    siswaNama: string
    hadir: number
    sakit: number
    izin: number
    alfa: number
    presentase: number
  }>,
  title: string
) {
  const headers = ["No", "ID Siswa", "Nama Siswa", "Hadir", "Sakit", "Izin", "Alfa", "Persentase Kehadiran (%)"]
  const rows = data.map((item, idx) => [
    idx + 1,
    item.siswaId,
    item.siswaNama,
    item.hadir,
    item.sakit,
    item.izin,
    item.alfa,
    item.presentase
  ])

  const ws = XLSX.utils.aoa_to_sheet([[title], [], headers, ...rows])
  ws["!cols"] = [{ wch: 5 }, { wch: 15 }, { wch: 30 }, { wch: 8 }, { wch: 8 }, { wch: 8 }, { wch: 8 }, { wch: 25 }]
  const wb = XLSX.utils.book_new()
  XLSX.utils.book_append_sheet(wb, ws, "Rekap Semester")
  saveAsExcel(wb, `${title.replace(/[^a-zA-Z0-9]/g, "_")}.xlsx`)
}

// 5. Export Teacher attendance and journal
export function exportTeacherToExcel(
  data: Array<{
    no: number
    tanggal: string
    hari: string
    jamKe: number
    kelas: string
    mapel: string
    jurnal: string
    statusPresensi: string
  }>,
  title: string
) {
  const headers = ["No", "Tanggal", "Hari", "Jam Ke-", "Kelas", "Mapel", "Jurnal Pembelajaran", "Status Pengisian"]
  const rows = data.map((item, idx) => [
    idx + 1,
    item.tanggal,
    item.hari,
    item.jamKe,
    item.kelas,
    item.mapel,
    item.jurnal || "-",
    item.statusPresensi
  ])

  const ws = XLSX.utils.aoa_to_sheet([[title], [], headers, ...rows])
  ws["!cols"] = [{ wch: 5 }, { wch: 15 }, { wch: 10 }, { wch: 8 }, { wch: 10 }, { wch: 25 }, { wch: 45 }, { wch: 20 }]
  const wb = XLSX.utils.book_new()
  XLSX.utils.book_append_sheet(wb, ws, "Jurnal Guru")
  saveAsExcel(wb, `${title.replace(/[^a-zA-Z0-9]/g, "_")}.xlsx`)
}
