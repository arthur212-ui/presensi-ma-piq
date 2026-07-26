import React from "react"
import { prisma } from "@/lib/prisma"
import JadwalClient from "./JadwalClient"

export const revalidate = 0

export default async function AdminJadwalPage() {
  const [kelas, jam, guru, mapel] = await Promise.all([
    prisma.kelas.findMany({ orderBy: { nama: "asc" } }),
    prisma.jam.findMany({ orderBy: { jamKe: "asc" } }),
    prisma.guru.findMany({ orderBy: { nama: "asc" } }),
    prisma.mapel.findMany({ orderBy: { nama: "asc" } })
  ])

  return (
    <JadwalClient
      kelasList={kelas}
      jamList={jam}
      guruList={guru}
      mapelList={mapel}
    />
  )
}
