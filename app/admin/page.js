
"use client";

import { useEffect, useState } from "react";
import {
  Menu,
  LayoutDashboard,
  School,
  Users,
  GraduationCap,
  BookOpen,
  UserRound,
  BookMarked,
  UserCog,
  ClipboardList,
  TrendingUp,
} from "lucide-react";

export default function AdminDashboard() {
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [sidebarOpen, setSidebarOpen] = useState(false);

  useEffect(() => {
    async function getDashboard() {
      try {
        const response = await fetch("/api/admin/dashboard", {
          credentials: "include",
          cache: "no-store",
        });

        const result = await response.json();

        if (!response.ok) {
          throw new Error(
            result.message || "Gagal mengambil data dashboard"
          );
        }

        setData(result);
      } catch (err) {
        setError(
          err instanceof Error ? err.message : "Terjadi kesalahan"
        );
      } finally {
        setLoading(false);
      }
    }

    getDashboard();
  }, []);

  const menu = [
    {
      name: "Dashboard",
      link: "/admin",
      icon: LayoutDashboard,
    },
    {
      name: "Manajemen Kelas",
      link: "/admin/kelas",
      icon: School,
    },
    {
      name: "Manajemen Siswa",
      link: "/admin/siswa",
      icon: GraduationCap,
    },
    {
      name: "Manajemen Guru",
      link: "/admin/guru",
      icon: Users,
    },
    {
      name: "Manajemen Mapel",
      link: "/admin/mapel",
      icon: BookOpen,
    },
    {
      name: "Manajemen Kepsek",
      link: "/admin/kepsek",
      icon: UserRound,
    },
    {
      name: "Manajemen Kurikulum",
      link: "/admin/kurikulum",
      icon: BookMarked,
    },
  ];

  const stats = [
    {
      title: "Total Guru",
      value: data?.statistik?.totalGuru,
      icon: Users,
      color: "bg-blue-100 text-blue-600",
    },
    {
      title: "Total Siswa",
      value: data?.statistik?.totalSiswa,
      icon: GraduationCap,
      color: "bg-pink-100 text-pink-600",
    },
    {
      title: "Total Kelas",
      value: data?.statistik?.totalKelas,
      icon: School,
      color: "bg-purple-100 text-purple-600",
    },
    {
      title: "Total Pelajaran",
      value: data?.statistik?.totalPelajaran,
      icon: BookOpen,
      color: "bg-green-100 text-green-600",
    },
  ];

  const chart = data?.grafikSiswa || [];
  const max = Math.max(...chart.map((x) => x.total), 1);

  const points = chart
    .map((item, i) => {
      const x = 50 + i * 76;
      const y = 125 - (item.total / max) * 105;
      return `${x},${y}`;
    })
    .join(" ");

  function formatTanggal(tanggal) {
    if (!tanggal) return "-";

    return new Date(tanggal).toLocaleString("id-ID", {
      day: "2-digit",
      month: "short",
      year: "numeric",
      hour: "2-digit",
      minute: "2-digit",
    });
  }

  function warnaTindakan(tindakan) {
    if (tindakan === "Tambah") {
      return "bg-green-100 text-green-700";
    }

    if (tindakan === "Edit") {
      return "bg-blue-100 text-blue-700";
    }

    if (tindakan === "Hapus") {
      return "bg-red-100 text-red-700";
    }

    return "bg-gray-100 text-gray-700";
  }

  return (
    <div className="min-h-screen bg-[#F7F7FC] flex">
      {/* SIDEBAR */}
      <aside
        className={`fixed lg:sticky top-0 left-0 z-[101] w-[210px] h-screen bg-[#08003D] text-white flex flex-col shrink-0 transition-transform duration-300 ${
          sidebarOpen
            ? "translate-x-0"
            : "-translate-x-full lg:translate-x-0"
        }`}
      >
        <div className="px-7 pt-9 pb-8">
          <h2 className="font-bold italic text-xl leading-6">
            EduLearn
            <br />
            Platform
          </h2>
        </div>

        <nav className="px-3 space-y-2 flex-1">
          {menu.map((item, index) => {
            const Icon = item.icon;
            const active = index === 0;

            return (
              <a
                key={item.link}
                href={item.link}
                onClick={() => setSidebarOpen(false)}
                className={`flex items-center gap-3 px-3 py-3 rounded-md text-xs transition ${
                  active
                    ? "bg-[#3925ED] text-white"
                    : "text-white/80 hover:bg-white/10 hover:text-white"
                }`}
              >
                <Icon size={17} strokeWidth={1.8} />
                <span>{item.name}</span>
              </a>
            );
          })}
        </nav>

        {/* LOGOUT */}
        <div className="mt-auto px-5 pb-8">
          <div className="border-t border-white/20 pt-4">
            <a
              href="/login"
              className="block px-3 py-3 rounded-md text-xs text-white/80 hover:bg-white/10 hover:text-white transition"
            >
              Logout
            </a>
          </div>
        </div>
      </aside>

      {/* OVERLAY MOBILE */}
      {sidebarOpen && (
        <button
          type="button"
          aria-label="Tutup menu"
          onClick={() => setSidebarOpen(false)}
          className="fixed inset-0 z-[100] bg-black/40 lg:hidden"
        />
      )}

      {/* MAIN CONTENT */}
      <div className="flex-1 min-w-0">
        {/* HEADER */}
        <header className="min-h-[90px] bg-white border-b border-gray-100 px-5 md:px-8 lg:px-10 flex items-center justify-between gap-4">
          <div className="flex items-center gap-3 min-w-0">
            <button
              type="button"
              onClick={() => setSidebarOpen(true)}
              className="lg:hidden p-2 rounded-lg text-[#171044] hover:bg-gray-100"
              aria-label="Buka menu"
            >
              <Menu size={22} />
            </button>

            <div>
              <h2 className="text-2xl font-bold text-[#171044]">
                Selamat datang, Administrator!
              </h2>

              <p className="text-sm text-gray-500 mt-1">
                Berikut ringkasan aktivitas sistem.
              </p>
            </div>
          </div>

          <div className="flex items-center gap-3 shrink-0">
            <div className="w-10 h-10 rounded-full bg-[#E9B9E9] flex items-center justify-center text-[#3925ED] font-bold">
              A
            </div>

            <div className="hidden sm:block">
              <p className="text-sm font-bold text-[#171044]">
                Administrator
              </p>

              <p className="text-xs text-gray-500">
                Administrator
              </p>
            </div>
          </div>
        </header>

        {/* CONTENT */}
        <main className="bg-[#F7F7FC] p-5 md:p-8 lg:p-10">
          {error && (
            <div className="bg-red-50 border border-red-200 text-red-700 p-4 text-sm mb-6 rounded-lg">
              {error}
            </div>
          )}

          {/* STATISTIK */}
          <section className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4 mb-7">
            {stats.map((item, i) => {
              const Icon = item.icon;

              return (
                <div
                  key={i}
                  className="bg-white rounded-xl border border-gray-100 shadow-sm p-5 flex items-center gap-4"
                >
                  <div
                    className={`w-12 h-12 rounded-xl flex items-center justify-center shrink-0 ${item.color}`}
                  >
                    <Icon size={23} strokeWidth={1.8} />
                  </div>

                  <div className="min-w-0">
                    <p className="text-sm text-gray-500">
                      {item.title}
                    </p>

                    <h2 className="text-2xl font-bold text-[#171044] mt-1">
                      {loading
                        ? "..."
                        : (item.value ?? 0).toLocaleString("id-ID")}
                    </h2>
                  </div>
                </div>
              );
            })}
          </section>

          {/* AKTIVITAS DAN GRAFIK */}
          <section className="grid grid-cols-1 xl:grid-cols-2 gap-6">
            {/* AKTIVITAS TERBARU */}
            <div className="bg-white rounded-xl border border-gray-100 shadow-sm p-5">
              <div className="flex items-center gap-3 mb-4">
                <div className="w-10 h-10 rounded-lg bg-purple-100 text-purple-600 flex items-center justify-center">
                  <ClipboardList size={20} />
                </div>

                <div>
                  <h2 className="font-bold text-base text-[#171044]">
                    Aktivitas Terbaru
                  </h2>

                  <p className="text-xs text-gray-500 mt-1">
                    3 aktivitas terakhir sistem
                  </p>
                </div>
              </div>

              {loading ? (
                <p className="text-sm text-gray-500 py-5 text-center">
                  Memuat data...
                </p>
              ) : data?.aktivitas && data.aktivitas.length > 0 ? (
                <div className="space-y-3">
                  {data.aktivitas.slice(0, 3).map((item) => (
                    <div
                      key={item._id}
                      className="border-b border-gray-100 last:border-0 pb-3 last:pb-0"
                    >
                      <div className="flex justify-between items-center gap-3">
                        <p className="font-semibold text-sm text-[#171044] truncate">
                          {item.nama}
                        </p>

                        <span
                          className={`text-[11px] px-3 py-1 rounded-full font-medium shrink-0 ${warnaTindakan(
                            item.tindakan
                          )}`}
                        >
                          {item.tindakan}
                        </span>
                      </div>

                      <p className="text-xs text-gray-600 mt-1 line-clamp-2">
                        {item.deskripsi}
                      </p>

                      <p className="text-[11px] text-gray-400 mt-1">
                        {formatTanggal(item.createdAt)}
                      </p>
                    </div>
                  ))}
                </div>
              ) : (
                <div className="py-10 text-center">
                  <ClipboardList
                    size={30}
                    className="mx-auto text-gray-300 mb-2"
                  />

                  <p className="text-sm text-gray-500">
                    Belum ada catatan aktivitas.
                  </p>
                </div>
              )}
            </div>

            {/* GRAFIK */}
            <div className="bg-white rounded-xl border border-gray-100 shadow-sm p-5">
              <div className="flex items-center gap-3 mb-4">
                <div className="w-10 h-10 rounded-lg bg-blue-100 text-blue-600 flex items-center justify-center">
                  <TrendingUp size={20} />
                </div>

                <div>
                  <h2 className="font-bold text-base text-[#171044]">
                    Statistik Siswa
                  </h2>

                  <p className="text-xs text-gray-500 mt-1">
                    Pendaftaran 6 bulan terakhir
                  </p>
                </div>
              </div>

              <div className="w-full mt-5">
                <svg
                  viewBox="0 0 460 165"
                  className="w-full"
                  role="img"
                  aria-label="Grafik pendaftaran siswa enam bulan terakhir"
                >
                  {[0, 1, 2, 3, 4].map((i) => (
                    <g key={i}>
                      <line
                        x1="48"
                        y1={15 + i * 30}
                        x2="440"
                        y2={15 + i * 30}
                        stroke="#E5E7EB"
                        strokeWidth="1"
                      />

                      <text
                        x="38"
                        y={19 + i * 30}
                        fontSize="10"
                        textAnchor="end"
                        fill="#9CA3AF"
                      >
                        {Math.round((max * (4 - i)) / 4)}
                      </text>
                    </g>
                  ))}

                  {chart.length > 0 && (
                    <>
                      <polyline
                        points={points}
                        fill="none"
                        stroke="#3925ED"
                        strokeWidth="2.5"
                        strokeLinecap="round"
                        strokeLinejoin="round"
                      />

                      {chart.map((item, i) => {
                        const x = 50 + i * 76;
                        const y = 125 - (item.total / max) * 105;

                        return (
                          <g key={i}>
                            <circle
                              cx={x}
                              cy={y}
                              r="4"
                              fill="#E9B9E9"
                              stroke="#3925ED"
                              strokeWidth="1.5"
                            />

                            <text
                              x={x}
                              y="151"
                              fontSize="10"
                              textAnchor="middle"
                              fill="#6B7280"
                            >
                              {item.bulan}
                            </text>
                          </g>
                        );
                      })}
                    </>
                  )}
                </svg>

                {chart.length === 0 && (
                  <p className="text-sm text-gray-400 text-center py-5">
                    Belum ada data grafik siswa.
                  </p>
                )}
              </div>
            </div>
          </section>

          {/* PENGGUNA SISTEM */}
          <section className="mt-6">
            <div className="bg-white rounded-xl border border-gray-100 shadow-sm p-5">
              <div className="flex items-center gap-3 mb-5">
                <div className="w-10 h-10 rounded-lg bg-pink-100 text-pink-600 flex items-center justify-center">
                  <UserCog size={20} />
                </div>

                <div>
                  <h2 className="font-bold text-base text-[#171044]">
                    Pengguna Sistem
                  </h2>

                  <p className="text-xs text-gray-500 mt-1">
                    Ringkasan akun berdasarkan peran pengguna
                  </p>
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                {[
                  {
                    name: "Admin",
                    total: data?.pengguna?.admin,
                    icon: UserCog,
                    color: "bg-purple-100 text-purple-600",
                  },
                  {
                    name: "Kepala Sekolah",
                    total: data?.pengguna?.kepsek,
                    icon: UserRound,
                    color: "bg-pink-100 text-pink-600",
                  },
                  {
                    name: "Guru",
                    total: data?.pengguna?.guru,
                    icon: Users,
                    color: "bg-blue-100 text-blue-600",
                  },
                ].map((item) => {
                  const Icon = item.icon;

                  return (
                    <div
                      key={item.name}
                      className="flex items-center gap-3 p-4 bg-[#F7F7FC] rounded-lg"
                    >
                      <div
                        className={`w-11 h-11 rounded-lg flex items-center justify-center shrink-0 ${item.color}`}
                      >
                        <Icon size={21} />
                      </div>

                      <div>
                        <p className="text-sm text-gray-500">
                          {item.name}
                        </p>

                        <p className="text-lg font-bold text-[#171044] mt-1">
                          {loading ? "..." : item.total ?? 0}
                        </p>
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          </section>
        </main>
      </div>
    </div>
  );
}
