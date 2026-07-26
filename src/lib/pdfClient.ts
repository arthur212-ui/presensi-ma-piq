import { jsPDF } from "jspdf"
import "jspdf-autotable"

// Extended type because jspdf-autotable appends .autoTable onto jsPDF instances
interface jsPDFWithAutoTable extends jsPDF {
  autoTable: (options: any) => jsPDF
}

// 1. Export Daily Report to PDF
export function exportDailyToPDF(
  data: Array<{
    siswaId: string
    siswaNama: string
    status: string
    catatan: string
  }>,
  title: string
) {
  const doc = new jsPDF() as jsPDFWithAutoTable

  // Document title
  doc.setFont("Helvetica", "bold")
  doc.setFontSize(14)
  doc.text(title, 14, 15)

  // Document metadata
  doc.setFontSize(8)
  doc.setFont("Helvetica", "normal")
  doc.text(`Dicetak pada: ${new Date().toLocaleString("id-ID")}`, 14, 22)

  // Table structure
  const headers = [["No", "ID Siswa", "Nama Siswa", "Status Presensi", "Catatan Guru"]]
  const body = data.map((item, idx) => [
    idx + 1,
    item.siswaId,
    item.siswaNama,
    item.status,
    item.catatan || "-"
  ])

  doc.autoTable({
    startY: 26,
    head: headers,
    body: body,
    theme: "striped",
    headStyles: { fillColor: [16, 185, 129] }, // Emerald Green brand color
    styles: { fontSize: 8, font: "Helvetica" }
  })

  doc.save(`${title.replace(/[^a-zA-Z0-9]/g, "_")}.pdf`)
}

// 2. Export Monthly Report to PDF
export function exportMonthlyToPDF(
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
  const doc = new jsPDF() as jsPDFWithAutoTable

  doc.setFont("Helvetica", "bold")
  doc.setFontSize(14)
  doc.text(title, 14, 15)

  doc.setFontSize(8)
  doc.setFont("Helvetica", "normal")
  doc.text(`Dicetak pada: ${new Date().toLocaleString("id-ID")}`, 14, 22)

  const headers = [["No", "ID Siswa", "Nama Siswa", "H", "S", "I", "A", "% Kehadiran"]]
  const body = data.map((item, idx) => [
    idx + 1,
    item.siswaId,
    item.siswaNama,
    item.hadir,
    item.sakit,
    item.izin,
    item.alfa,
    `${item.presentase}%`
  ])

  doc.autoTable({
    startY: 26,
    head: headers,
    body: body,
    theme: "striped",
    headStyles: { fillColor: [16, 185, 129] },
    styles: { fontSize: 8 }
  })

  doc.save(`${title.replace(/[^a-zA-Z0-9]/g, "_")}.pdf`)
}

// 3. Export Semester Report to PDF
export function exportSemesterToPDF(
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
  const doc = new jsPDF() as jsPDFWithAutoTable

  doc.setFont("Helvetica", "bold")
  doc.setFontSize(14)
  doc.text(title, 14, 15)

  doc.setFontSize(8)
  doc.setFont("Helvetica", "normal")
  doc.text(`Dicetak pada: ${new Date().toLocaleString("id-ID")}`, 14, 22)

  const headers = [["No", "ID Siswa", "Nama Siswa", "H", "S", "I", "A", "% Kehadiran"]]
  const body = data.map((item, idx) => [
    idx + 1,
    item.siswaId,
    item.siswaNama,
    item.hadir,
    item.sakit,
    item.izin,
    item.alfa,
    `${item.presentase}%`
  ])

  doc.autoTable({
    startY: 26,
    head: headers,
    body: body,
    theme: "striped",
    headStyles: { fillColor: [16, 185, 129] },
    styles: { fontSize: 8 }
  })

  doc.save(`${title.replace(/[^a-zA-Z0-9]/g, "_")}.pdf`)
}

// 4. Export Teacher Report/Journal to PDF
export function exportTeacherToPDF(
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
  const doc = new jsPDF() as jsPDFWithAutoTable

  doc.setFont("Helvetica", "bold")
  doc.setFontSize(14)
  doc.text(title, 14, 15)

  doc.setFontSize(8)
  doc.setFont("Helvetica", "normal")
  doc.text(`Dicetak pada: ${new Date().toLocaleString("id-ID")}`, 14, 22)

  const headers = [["No", "Tanggal", "Hari", "Jam", "Kelas", "Mapel", "Jurnal Pembelajaran", "Status"]]
  const body = data.map((item, idx) => [
    idx + 1,
    item.tanggal,
    item.hari,
    `Ke-${item.jamKe}`,
    item.kelas,
    item.mapel,
    item.jurnal || "-",
    item.statusPresensi
  ])

  doc.autoTable({
    startY: 26,
    head: headers,
    body: body,
    theme: "striped",
    headStyles: { fillColor: [16, 185, 129] },
    columnStyles: {
      6: { cellWidth: 55 } // Restrict Jurnal text area column width to wrap properly
    },
    styles: { fontSize: 7 }
  })

  doc.save(`${title.replace(/[^a-zA-Z0-9]/g, "_")}.pdf`)
}
