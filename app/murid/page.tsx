
"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import {
  Menu,
  ClipboardList,
  BookOpen,
  LayoutDashboard,
  FileText,
} from "lucide-react";

export default function MuridDashboard() {
  const router = useRouter();

  const [data, setData] = useState<any>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [sidebarOpen, setSidebarOpen] = useState(false);

  useEffect(() => {
    async function getDashboard() {
      try {
        const response = await fetch("/api/murid/dashboard", {
          credentials: "include",
          cache: "no-store",
        });

        const result = await response.json();

        if (response.status === 401) {
          router.push("/login");
          return;
        }

        if (!response.ok) {
          throw new Error(
            result.message || "Gagal mengambil data dashboard"
          );
        }

        setData(result);
      } catch (err: any) {
        setError(err.message || "Terjadi kesalahan");
      } finally {
        setLoading(false);
      }
    }

    getDashboard();
  }, [router]);

  const menu = [
    {
      name: "Dashboard",
      link: "/murid",
      icon: LayoutDashboard,
    },
    {
      name: "Asesmen",
      link: "/murid/asesmen",
      icon: ClipboardList,
    },
    {
      name: "Tugas",
      link: "/murid/tugas",
      icon: FileText,
    },
    {
      name: "Materi",
      link: "/murid/materi",
      icon: BookOpen,
    },
  ];

  const siswa = data?.siswa || {};
  const statistik = data?.statistik || {};

  const stats = [
    {
      title: "Total Asesmen",
      value: statistik.jumlahAsesmen,
    },
    {
      title: "Asesmen Dikerjakan",
      value: statistik.asesmenDikerjakan,
    },
    {
      title: "Total Tugas",
      value: statistik.jumlahTugas,
    },
    {
      title: "Total Materi",
      value: statistik.jumlahMateri,
    },
  ];

  function formatTanggal(tanggal: string) {
    if (!tanggal) return "-";

    return new Date(tanggal).toLocaleString("id-ID", {
      day: "2-digit",
      month: "short",
      year: "numeric",
      hour: "2-digit",
      minute: "2-digit",
    });
  }

  async function handleLogout() {
    try {
      await fetch("/api/murid/logout", {
        method: "POST",
        credentials: "include",
      });

      router.push("/login");
      router.refresh();
    } catch (err) {
      console.error("Logout gagal:", err);
    }
  }

  return (
    <div className="min-h-screen bg-[#f5f5f5] flex">

      {/* SIDEBAR */}
      <aside
        className={`fixed lg:static inset-y-0 left-0 z-[101] w-[210px] bg-[#08003d] text-white flex flex-col shrink-0 transition-transform duration-300 ${
          sidebarOpen
            ? "translate-x-0"
            : "-translate-x-full lg:translate-x-0"
        }`}
      >
        {/* LOGO */}
        <div className="px-7 pt-9 pb-8">
          <h1 className="text-xl font-bold italic leading-tight">
            EduLearn
            <br />
            <span className="text-sm">Platform</span>
          </h1>
        </div>

        {/* MENU NAVIGASI */}
        <nav className="px-3 space-y-2 flex-1">
          {menu.map((item) => {
            const Icon = item.icon;
            const active = item.link === "/murid";

            return (
              <a
                key={item.link}
                href={item.link}
                onClick={() => setSidebarOpen(false)}
                className={`w-full flex items-center gap-3 px-3 py-3 rounded-md text-left text-xs font-medium transition ${
                  active
                    ? "bg-[#3925ED] text-white"
                    : "text-white/80 hover:bg-white/10"
                }`}
              >
                <Icon size={16} />
                {item.name}
              </a>
            );
          })}
        </nav>

        {/* LOGOUT */}
        <div className="mt-auto px-5 pb-8">
          <div className="border-t border-white/30 pt-5">
            <button
              onClick={handleLogout}
              className="text-xs font-medium text-white hover:text-pink-300 transition-colors"
            >
              Logout
            </button>
          </div>
        </div>
      </aside>

      {/* OVERLAY MOBILE */}
      {sidebarOpen && (
        <button
          type="button"
          aria-label="Tutup menu"
          className="fixed inset-0 bg-black/40 z-[100] lg:hidden"
          onClick={() => setSidebarOpen(false)}
        />
      )}

      {/* MAIN CONTENT */}
      <div className="flex-1 min-w-0">

        {/* HEADER */}
        <header className="min-h-[90px] bg-white border-b border-gray-100 px-5 md:px-8 flex items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            <button
              onClick={() => setSidebarOpen(true)}
              className="lg:hidden p-2 rounded-lg text-[#171044]"
            >
              <Menu size={21} />
            </button>

            <div>
              <h2 className="text-2xl font-bold text-[#171044]">
                {loading
                  ? "Selamat datang!"
                  : `Selamat datang, ${siswa.nama || "Murid"}!`}
              </h2>

              <p className="text-xs md:text-[13px] text-gray-400 mt-1">
                Berikut ringkasan aktivitas pembelajaranmu.
              </p>
            </div>
          </div>

          {/* PROFIL MURID */}
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-full bg-[#E9B9E9] flex items-center justify-center text-[#3925ED] font-bold">
              {siswa.nama
                ? siswa.nama.charAt(0).toUpperCase()
                : "M"}
            </div>

            <div className="hidden sm:block">
              <p className="text-sm font-bold text-[#171044]">
                {loading ? "Memuat..." : siswa.nama || "Murid"}
              </p>

              <p className="text-xs text-gray-500">
                {siswa.kelas || "Murid"}
              </p>
            </div>
          </div>
        </header>

        <main className="p-5 md:p-8">

          {/* ERROR */}
          {error && (
            <div className="bg-red-100 text-red-700 p-3 text-xs mb-5 rounded">
              {error}
            </div>
          )}

          {/* IDENTITAS MURID */}
          <section className="bg-[#aebcfb] p-4 min-h-[120px] mb-5">
            <h2 className="font-bold text-sm mb-3">
              Informasi Siswa
            </h2>

            <div className="grid grid-cols-2 md:grid-cols-3 gap-3">
              <div className="bg-white/70 p-3">
                <p className="text-[10px] text-gray-600">
                  Nama Siswa
                </p>
                <p className="text-xs font-bold mt-1">
                  {loading ? "..." : siswa.nama || "-"}
                </p>
              </div>

              <div className="bg-white/70 p-3">
                <p className="text-[10px] text-gray-600">
                  NIS
                </p>
                <p className="text-xs font-bold mt-1">
                  {loading ? "..." : siswa.nis || "-"}
                </p>
              </div>

              <div className="bg-white/70 p-3 col-span-2 md:col-span-1">
                <p className="text-[10px] text-gray-600">
                  Kelas
                </p>
                <p className="text-xs font-bold mt-1">
                  {loading ? "..." : siswa.kelas || "-"}
                </p>
              </div>
            </div>
          </section>

          {/* STATISTIK */}
          <section className="grid grid-cols-2 lg:grid-cols-4 gap-3 mb-5">
            {stats.map((item, i) => (
              <div
                key={i}
                className="bg-[#dfa9e9] min-h-[65px] flex flex-col justify-center items-center p-3"
              >
                <p className="text-[10px] font-medium text-center">
                  {item.title}
                </p>

                <h2 className="text-lg font-bold">
                  {loading
                    ? "..."
                    : Number(item.value ?? 0).toLocaleString("id-ID")}
                </h2>
              </div>
            ))}
          </section>

          {/* ASESMEN DAN TUGAS */}
          <section className="grid grid-cols-1 xl:grid-cols-2 gap-6">

            {/* ASESMEN MENDATANG */}
            <div className="bg-[#aebcfb] p-4 min-h-[185px]">
              <h2 className="font-bold text-sm mb-3">
                Asesmen Mendatang
              </h2>

              {loading ? (
                <p className="text-xs">Memuat data...</p>
              ) : data?.asesmenMendatang ? (
                <div className="bg-white/60 p-3">
                  <div className="flex items-center gap-2">
                    <ClipboardList size={17} />
                    <p className="font-semibold text-xs">
                      {data.asesmenMendatang.judul}
                    </p>
                  </div>

                  <p className="text-[10px] mt-3">
                    Batas waktu:{" "}
                    {formatTanggal(data.asesmenMendatang.batasWaktu)}
                  </p>

                  <a
                    href="/murid/asesmen"
                    className="inline-block mt-3 bg-[#3925ed] text-white text-[10px] px-4 py-2"
                  >
                    Lihat Asesmen
                  </a>
                </div>
              ) : (
                <p className="text-xs text-gray-700">
                  Belum ada asesmen mendatang.
                </p>
              )}
            </div>

            {/* RINGKASAN TUGAS */}
            <div className="bg-[#aebcfb] p-4 min-h-[185px]">
              <h2 className="font-bold text-sm mb-3">
                Ringkasan Tugas
              </h2>

              {loading ? (
                <p className="text-xs">Memuat data...</p>
              ) : (
                <div className="bg-white/60 p-3 space-y-3">
                  <div className="flex justify-between items-center">
                    <p className="text-xs">Total tugas aktif</p>
                    <p className="font-bold text-sm">
                      {statistik.jumlahTugas ?? 0}
                    </p>
                  </div>

                  <div className="flex justify-between items-center border-t border-gray-400/40 pt-3">
                    <p className="text-xs">Tugas dikumpulkan</p>
                    <p className="font-bold text-sm">
                      {statistik.tugasDikumpulkan ?? 0}
                    </p>
                  </div>

                  <a
                    href="/murid/tugas"
                    className="inline-block bg-[#3925ed] text-white text-[10px] px-4 py-2"
                  >
                    Lihat Tugas
                  </a>
                </div>
              )}
            </div>
          </section>

          {/* MATERI PEMBELAJARAN */}
          <section className="mt-6 flex justify-center">
            <div className="bg-[#aebcfb] w-full max-w-[380px] p-4">
              <h2 className="font-bold text-sm mb-3">
                Materi Pembelajaran
              </h2>

              <div className="bg-white/60 p-4 flex justify-between items-center">
                <div>
                  <p className="text-[10px]">
                    Total materi tersedia
                  </p>

                  <p className="text-lg font-bold mt-1">
                    {loading ? "..." : statistik.jumlahMateri ?? 0}
                  </p>
                </div>

                <BookOpen size={23} className="text-[#3925ed]" />
              </div>

              <a
                href="/murid/materi"
                className="inline-block mt-3 bg-[#3925ed] text-white text-[10px] px-4 py-2"
              >
                Lihat Materi
              </a>
            </div>
          </section>

        </main>
      </div>
    </div>
  );
}
