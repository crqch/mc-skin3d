import React from "react"
import './global.css'
import { Toaster } from "sonner"

export default function RootLayout({
  children,
}: {
  children: React.ReactNode
}) {
  return (
    <html lang="pl">
      <body className="bg-zinc-800 text-zinc-200 font-sans">
        {children}
        <Toaster theme="dark" toastOptions={{
          className: "bg-zinc-800"
        }} />
      </body>
    </html>
  )
}
