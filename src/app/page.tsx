"use client"
import { useState, useEffect } from "react"
import { useRouter } from "next/navigation"
import { signIn, useSession } from "next-auth/react"
import { School, Mail, Lock, Eye, EyeOff, ArrowRight } from "lucide-react"

export default function LoginPage() {
  const router = useRouter()
  const { data: session, status } = useSession()
  const [username, setUsername] = useState("")
  const [password, setPassword] = useState("")
  const [showPassword, setShowPassword] = useState(false)
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState("")

  useEffect(() => {
    if (status === "authenticated" && session) {
      if (session.user.role === "ADMIN") {
        router.replace("/admin")
      } else if (session.user.role === "GURU") {
        router.replace("/guru")
      }
    }
  }, [session, status, router])

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault()
    setLoading(true)
    setError("")

    try {
      const res = await signIn("credentials", {
        username,
        password,
        redirect: false,
      })

      if (res?.error) {
        setError("Gagal masuk. Periksa username dan password Anda.")
      } else {
        // Success. Redirect is handled by the useEffect above
      }
    } catch (err) {
      setError("Terjadi kesalahan jaringan.")
    } finally {
      setLoading(false)
    }
  }

  const handleFastLogin = async (usr: string, pass: string) => {
    setLoading(true)
    setError("")
    try {
      const res = await signIn("credentials", {
        username: usr,
        password: pass,
        redirect: false,
      })
      if (res?.error) {
        setError("Gagal masuk demo.")
      }
    } catch (err) {
      setError("Kesalahan koneksi.")
    } finally {
      setLoading(false)
    }
  }

  if (status === "loading") {
    return (
      <div className="min-h-screen bg-slate-50 flex items-center justify-center">
        <div className="flex flex-col items-center gap-3">
          <div className="w-8 h-8 rounded-full border-4 border-emerald-200 border-t-emerald-600 animate-spin" />
          <span className="text-xs text-slate-500 font-medium">Memuat sistem...</span>
        </div>
      </div>
    )
  }

  return (
    <div className="min-h-screen bg-[#fafbfc] flex items-center justify-center p-4 relative overflow-hidden">
      {/* Visual background accents */}
      <div className="absolute top-0 -left-10 w-96 h-96 bg-emerald-100 rounded-full mix-blend-multiply filter blur-3xl opacity-30 pointer-events-none" />
      <div className="absolute bottom-0 -right-10 w-96 h-96 bg-teal-100 rounded-full mix-blend-multiply filter blur-3xl opacity-30 pointer-events-none" />

      <div className="w-full max-w-md z-10 space-y-6">
        {/* Madrasah Logo & Info */}
        <div className="text-center">
          <div className="inline-flex p-3 bg-white border border-slate-100 rounded-2xl text-emerald-600 mb-3 shadow-sm">
            <School className="w-8 h-8" />
          </div>
          <h1 className="text-base font-bold text-slate-800 tracking-tight">MA Pendidikan Ilmu Alquran</h1>
          <p className="text-xs text-slate-500 mt-1">Sistem Presensi Siswa & Jurnal Pembelajaran</p>
        </div>

        {/* Login Card */}
        <div className="bg-white border border-slate-100 p-6 rounded-2xl shadow-xl shadow-slate-100/50">
          <h2 className="text-xs font-semibold text-slate-400 uppercase tracking-wider mb-4 border-b border-slate-50 pb-2">
            Masuk ke Akun
          </h2>

          {error && (
            <div className="mb-4 p-3 rounded-xl bg-rose-50 border border-rose-100 text-rose-600 text-xs font-medium">
              {error}
            </div>
          )}

          <form onSubmit={handleLogin} className="space-y-4">
            <div>
              <label className="block text-[10px] font-semibold text-slate-500 uppercase tracking-wider mb-1">
                Username
              </label>
              <div className="relative">
                <span className="absolute inset-y-0 left-0 pl-3 flex items-center text-slate-400">
                  <Mail className="w-4 h-4" />
                </span>
                <input
                  type="text"
                  required
                  placeholder="admin atau username guru"
                  className="w-full pl-9 pr-3 py-2.5 text-xs bg-slate-50 border border-slate-100 rounded-xl text-slate-800 placeholder-slate-400 focus:outline-none focus:border-emerald-500 focus:ring-1 focus:ring-emerald-500 transition-all"
                  value={username}
                  onChange={(e) => setUsername(e.target.value)}
                />
              </div>
            </div>

            <div>
              <label className="block text-[10px] font-semibold text-slate-500 uppercase tracking-wider mb-1">
                Kata Sandi
              </label>
              <div className="relative">
                <span className="absolute inset-y-0 left-0 pl-3 flex items-center text-slate-400">
                  <Lock className="w-4 h-4" />
                </span>
                <input
                  type={showPassword ? "text" : "password"}
                  required
                  placeholder="••••••••"
                  className="w-full pl-9 pr-9 py-2.5 text-xs bg-slate-50 border border-slate-100 rounded-xl text-slate-800 placeholder-slate-400 focus:outline-none focus:border-emerald-500 focus:ring-1 focus:ring-emerald-500 transition-all"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                />
                <button
                  type="button"
                  className="absolute inset-y-0 right-0 pr-3 flex items-center text-slate-400 hover:text-slate-600"
                  onClick={() => setShowPassword(!showPassword)}
                >
                  {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                </button>
              </div>
            </div>

            <button
              type="submit"
              disabled={loading}
              className="w-full py-2.5 bg-emerald-600 hover:bg-emerald-500 disabled:bg-emerald-800 text-xs font-semibold text-white rounded-xl flex items-center justify-center gap-1.5 transition-colors shadow-lg shadow-emerald-600/10"
            >
              {loading ? "Memproses..." : "Masuk Sistem"}
              <ArrowRight className="w-4 h-4" />
            </button>
          </form>

          {/* Quick Mock Login Options for Testing Convenience */}
          <div className="mt-6 border-t border-slate-100 pt-4">
            <p className="text-[10px] text-slate-400 uppercase tracking-wider font-semibold text-center mb-3">
              Uji Coba Cepat (Akun Demo)
            </p>
            <div className="grid grid-cols-2 gap-2">
              <button
                type="button"
                onClick={() => handleFastLogin("admin", "admin123")}
                className="flex flex-col items-center justify-center p-2 rounded-xl bg-slate-50 hover:bg-slate-100 border border-slate-100 transition-colors text-slate-700"
              >
                <span className="text-xs font-bold text-emerald-600">Admin</span>
                <span className="text-[9px] text-slate-400 mt-0.5">admin / admin123</span>
              </button>
              <button
                type="button"
                onClick={() => handleFastLogin("ahmad", "guru123")}
                className="flex flex-col items-center justify-center p-2 rounded-xl bg-slate-50 hover:bg-slate-100 border border-slate-100 transition-colors text-slate-700"
              >
                <span className="text-xs font-bold text-teal-600">Guru</span>
                <span className="text-[9px] text-slate-400 mt-0.5">ahmad / guru123</span>
              </button>
            </div>
          </div>
        </div>

        {/* Database Status Tag */}
        <div className="text-center">
          <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-[10px] font-semibold bg-emerald-50 text-emerald-600 border border-emerald-100">
            <span className="w-1.5 h-1.5 rounded-full bg-emerald-500 animate-pulse" />
            Database: SQLite & Prisma ORM Active
          </span>
        </div>
      </div>
    </div>
  )
}
