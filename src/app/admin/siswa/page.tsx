import React from "react"
import { prisma } from "@/lib/prisma"
import SiswaClient from "./SiswaClient"

export const revalidate = 0

export default async function AdminSiswaPage() {
  // Pre-fetch class options for dropdown selectors
  const kelas = await prisma.kelas.findMany({
    orderBy: { nama: "asc" }
  })

  return <SiswaClient kelasList={kelas} />
}
