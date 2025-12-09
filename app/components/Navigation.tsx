"use client";

import { useRouter, usePathname } from "next/navigation";
import Link from "next/link";

export default function Navigation() {
  const router = useRouter();
  const pathname = usePathname();

  const handleLogout = () => {
    localStorage.removeItem("token");
    router.push("/");
  };

  const isActive = (path: string) => pathname === path;

  if (pathname === "/") return null;

  return (
    <header className="border-b border-white/10 bg-white/5 backdrop-blur-xl sticky top-0 z-40">
      <div className="mx-auto flex max-w-7xl items-center justify-between px-6 py-4">
        <Link href="/dashboard" className="text-2xl font-bold text-white hover:text-purple-400 transition-colors">
          AttendanceFaceApp
        </Link>
        
        <nav className="hidden md:flex items-center gap-6">
          <Link
            href="/dashboard"
            className={`text-sm font-medium transition-colors ${
              isActive("/dashboard")
                ? "text-purple-400"
                : "text-gray-400 hover:text-white"
            }`}
          >
            Dashboard
          </Link>
          <Link
            href="/dashboard/students"
            className={`text-sm font-medium transition-colors ${
              pathname?.startsWith("/dashboard/students")
                ? "text-purple-400"
                : "text-gray-400 hover:text-white"
            }`}
          >
            Students
          </Link>
          <Link
            href="/dashboard/attendance"
            className={`text-sm font-medium transition-colors ${
              isActive("/dashboard/attendance")
                ? "text-purple-400"
                : "text-gray-400 hover:text-white"
            }`}
          >
            Attendance
          </Link>
          <Link
            href="/dashboard/kiosk"
            className={`text-sm font-medium transition-colors ${
              isActive("/dashboard/kiosk")
                ? "text-purple-400"
                : "text-gray-400 hover:text-white"
            }`}
          >
            Kiosk
          </Link>
          <Link
            href="/dashboard/settings"
            className={`text-sm font-medium transition-colors ${
              isActive("/dashboard/settings")
                ? "text-purple-400"
                : "text-gray-400 hover:text-white"
            }`}
          >
            Settings
          </Link>
        </nav>

        <button
          onClick={handleLogout}
          className="rounded-lg border border-white/10 bg-white/5 px-4 py-2 text-sm text-gray-300 transition-all hover:bg-white/10 hover:text-white"
        >
          Logout
        </button>
      </div>
    </header>
  );
}

