import React from "react"
import { getServerSession } from "next-auth/next"
import { authOptions } from "@/lib/auth"
import { getPresensiData } from "../../actions"
import PresensiForm from "./PresensiForm"

export const revalidate = 0

interface PageProps {
  params: Promise<{ jadwalId: string }>
}

export default async function PresensiPage({ params }: PageProps) {
  const { jadwalId } = await params
  
  const session = await getServerSession(authOptions)
  const guruId = session?.user?.guruId || ""

  // Format today's date YYYY-MM-DD
  const today = new Date()
  const year = today.getFullYear()
  const month = String(today.getMonth() + 1).padStart(2, "0")
  const day = String(today.getDate()).padStart(2, "0")
  const todayStr = `${year}-${month}-${day}`

  const data = await getPresensiData(jadwalId, todayStr)

  return (
    <PresensiForm
      jadwalId={jadwalId}
      tanggal={todayStr}
      guruId={guruId}
      initialData={data}
    />
  )
}
