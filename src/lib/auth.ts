import { AuthOptions } from "next-auth"
import CredentialsProvider from "next-auth/providers/credentials"
import { prisma } from "@/lib/prisma"
import crypto from "crypto"

export function hashPassword(password: string) {
  return crypto.pbkdf2Sync(password, 'salt_ma_piq', 1000, 64, 'sha512').toString('hex')
}

export const authOptions: AuthOptions = {
  providers: [
    CredentialsProvider({
      name: "Credentials",
      credentials: {
        username: { label: "Username", type: "text" },
        password: { label: "Password", type: "password" }
      },
      async authorize(credentials) {
        if (!credentials?.username || !credentials?.password) {
          return null
        }
        
        const user = await prisma.user.findUnique({
          where: { username: credentials.username },
          include: { guru: true }
        })

        if (!user) {
          return null
        }

        const isValid = user.passwordHash === hashPassword(credentials.password)
        if (!isValid) {
          return null
        }

        return {
          id: user.id,
          name: user.nama,
          email: user.username, // NextAuth expects email, we'll map username here
          username: user.username,
          role: user.role,
          guruId: user.guruId || null,
          guruNama: user.guru?.nama || null
        } as any
      }
    })
  ],
  callbacks: {
    async jwt({ token, user }: any) {
      if (user) {
        token.id = user.id
        token.username = user.username
        token.role = user.role
        token.guruId = user.guruId
        token.guruNama = user.guruNama
      }
      return token
    },
    async session({ session, token }: any) {
      if (token && session.user) {
        session.user.id = token.id
        session.user.username = token.username
        session.user.role = token.role
        session.user.guruId = token.guruId
        session.user.guruNama = token.guruNama
      }
      return session
    }
  },
  pages: {
    signIn: "/"
  },
  session: {
    strategy: "jwt"
  },
  secret: process.env.NEXTAUTH_SECRET
}
