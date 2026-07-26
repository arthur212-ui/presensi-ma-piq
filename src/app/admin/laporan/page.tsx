import React from "react"
import { prisma } from "@/lib/prisma"
import LaporanClient from "./LaporanClient"

export const revalidate = 0

export default async function AdminLaporanPage() {
  // Load classes and teachers to fill report filter dropdowns
  const [kelas, guru] = await Promise.all([
    prisma.kelas.findMany({
      orderBy: { nama: "asc" }
    }),
    prisma.guru.findMany({
      orderBy: { nama: "asc" }
    })
  ])

  return (
    <LaporanClient 
      kelasList={kelas} 
      guruList={guru} 
    />
  )
}
