import "./globals.css";
import { AuthProvider } from "@/providers/authProvider";
import ErrorBoundary from "@/components/ErrorBoundary";
import { Suspense } from "react";
import { LuActivity } from "react-icons/lu";

export const metadata = {
  title: 'CampusFlow | Institutional Intelligence',
  description: 'Enterprise-grade Attendance and Timetable Management System',
}

export default function RootLayout({ children }) {
  return (
    <html lang="en">
      <body className="antialiased selection:bg-blue-100 selection:text-blue-900">
        <main>
          <ErrorBoundary>
            <AuthProvider>
              <Suspense fallback={
                <div className="h-screen w-full flex flex-col items-center justify-center bg-slate-50 gap-6">
                  <LuActivity className="h-10 w-10 text-indigo-600 animate-spin" />
                  <p className="font-black text-slate-500 uppercase tracking-[0.3em] text-[10px] animate-pulse">Just a moment, we're getting things ready...</p>
                </div>
              }>
                {children}
              </Suspense>
            </AuthProvider>
          </ErrorBoundary>
        </main>
      </body>
    </html>
  )
}

