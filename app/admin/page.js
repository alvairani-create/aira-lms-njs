
"use client";

import { useEffect, useState } from "react";
import { Menu } from "lucide-react";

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
          throw new Error(result.message);
        }

        setData(result);
      } catch (err) {
        setError(err.message);
      } finally {
        setLoading(false);
      }
    }

    getDashboard();
  }, []);

  const menu = [
    ["Dashboard", "/admin"],
    ["Manajemen Kelas", "/admin/kelas"],
    ["Manajemen Siswa", "/admin/siswa"],
    ["Manajemen Guru", "/admin/guru"],
    ["Manajemen Mapel", "/admin/mapel"],
    ["Manajemen Kepsek", "/admin/kepsek"],
    ["Manajemen Kurikulum", "/admin/kurikulum"],
  ];

  const stats = [
    {
      title: "Total Guru",
      value: data?.statistik?.totalGuru,
    },
    {
      title: "Total Siswa",
      value: data?.statistik?.totalSiswa,
    },
    {
      title: "Total Kelas",
      value: data?.statistik?.totalKelas,
    },
    {
      title: "Pelajaran",
      value: data?.statistik?.totalPelajaran,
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
    <div className="min-h-screen bg-[#f5f5f5] flex">
      {/* SIDEBAR */}
      <aside
        className={`fixed lg:static inset-y-0 left-0 z-[101] w-[140px] bg-[#08003d] text-white min-h-screen flex flex-col shrink-0 transition-transform duration-300 ${
          sidebarOpen
            ? "translate-x-0"
            : "-translate-x-full lg:translate-x-0"
        }`}
      >
        <div className="h-[80px] flex items-center justify-center text-center">
          <h2 className="font-bold italic text-sm leading-5">
            EduLearn
            <br />
            Platform
          </h2>
        </div>

        <nav className="px-3 flex-1 space-y-1">
          {menu.map(([name, link], i) => (
            <a
              key={link}
              href={link}
              onClick={() => setSidebarOpen(false)}
              className={`block text-center text-[10px] py-2 px-1 ${
                i === 0
                  ? "bg-[#3925ed]"
                  : "hover:bg-[#21136e]"
              }`}
            >
              {name}
            </a>
          ))}
        </nav>

        <div className="px-5 pb-12">
          <div className="border-t border-gray-500 pt-3">
            <a href="/login" className="text-[10px]">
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

        {/* HEADER - SAMA PERSIS DENGAN GURU GENERATE NILAI */}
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
                Dashboard
              </h2>

              <p className="text-xs md:text-[13px] text-gray-400 mt-1">
                Selamat datang, Administrator! Berikut ringkasan aktivitas sistem.
              </p>
            </div>
          </div>

          {/* PROFIL ADMIN */}
          <div className="flex items-center gap-3">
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

        <main className="p-5 md:p-8">

          {/* ERROR */}
          {error && (
            <div className="bg-red-100 text-red-700 p-3 text-xs mb-5 rounded">
              {error}
            </div>
          )}

          {/* STATISTIK */}
          <section className="grid grid-cols-2 lg:grid-cols-4 gap-3 mb-5">
            {stats.map((item, i) => (
              <div
                key={i}
                className="bg-[#dfa9e9] min-h-[65px] flex flex-col justify-center items-center p-3"
              >
                <p className="text-[10px] font-medium">
                  {item.title}
                </p>

                <h2 className="text-lg font-bold">
                  {loading
                    ? "..."
                    : item.value === null || item.value === undefined
                      ? "Belum tersedia"
                      : item.value.toLocaleString("id-ID")}
                </h2>
              </div>
            ))}
          </section>

          {/* AKTIVITAS DAN GRAFIK */}
          <section className="grid grid-cols-1 xl:grid-cols-2 gap-6">

            {/* AKTIVITAS */}
            <div className="bg-[#aebcfb] p-4 min-h-[185px]">
              <h2 className="font-bold text-sm mb-3">
                Aktivitas Terbaru
              </h2>

              {loading ? (
                <p className="text-xs">Memuat data...</p>
              ) : data?.aktivitas?.length > 0 ? (
                <div className="space-y-2">
                  {data.aktivitas.map((item) => (
                    <div
                      key={item._id}
                      className="border-b border-gray-500/50 py-2"
                    >
                      <div className="flex justify-between items-center gap-2">
                        <p className="font-semibold text-xs">
                          {item.nama}
                        </p>

                        <span
                          className={`text-[9px] px-2 py-1 rounded ${warnaTindakan(
                            item.tindakan
                          )}`}
                        >
                          {item.tindakan}
                        </span>
                      </div>

                      <p className="text-[10px] mt-1">
                        {item.deskripsi}
                      </p>

                      <p className="text-[9px] text-gray-700 mt-1">
                        {formatTanggal(item.createdAt)}
                      </p>
                    </div>
                  ))}
                </div>
              ) : (
                <p className="text-xs text-gray-700">
                  Belum ada catatan aktivitas.
                </p>
              )}
            </div>

            {/* GRAFIK */}
            <div className="bg-[#aebcfb] p-4 min-h-[185px]">
              <h2 className="font-bold text-sm">
                Statistik Siswa
              </h2>

              <p className="text-[10px] mt-1">
                Pendaftaran 6 bulan terakhir
              </p>

              <div className="w-full mt-2">
                <svg
                  viewBox="0 0 460 165"
                  className="w-full"
                >
                  {[0, 1, 2, 3, 4].map((i) => (
                    <g key={i}>
                      <line
                        x1="48"
                        y1={15 + i * 30}
                        x2="440"
                        y2={15 + i * 30}
                        stroke="#555"
                        strokeWidth="0.7"
                      />

                      <text
                        x="38"
                        y={19 + i * 30}
                        fontSize="10"
                        textAnchor="end"
                        fill="black"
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
                        stroke="#111"
                        strokeWidth="1.5"
                      />

                      {chart.map((item, i) => {
                        const x = 50 + i * 76;
                        const y =
                          125 - (item.total / max) * 105;

                        return (
                          <g key={i}>
                            <circle
                              cx={x}
                              cy={y}
                              r="3"
                              fill="#e9f56b"
                            />

                            <text
                              x={x}
                              y="151"
                              fontSize="10"
                              textAnchor="middle"
                              fill="black"
                            >
                              {item.bulan}
                            </text>
                          </g>
                        );
                      })}
                    </>
                  )}
                </svg>
              </div>
            </div>
          </section>

          {/* PENGGUNA SISTEM */}
          <section className="mt-6 flex justify-center">
            <div className="bg-[#aebcfb] w-full max-w-[380px] p-4">
              <h2 className="font-bold text-sm mb-3">
                Pengguna Sistem
              </h2>

              <div className="grid grid-cols-3 gap-3 text-xs">
                {[
                  ["Admin", data?.pengguna?.admin],
                  ["Kepala Sekolah", data?.pengguna?.kepsek],
                  ["Guru", data?.pengguna?.guru],
                ].map(([name, total]) => (
                  <div
                    key={name}
                    className="flex items-center gap-2"
                  >
                    <div className="w-8 h-8 bg-white flex items-center justify-center text-[#b41c0b] font-bold">
                      {name === "Admin"
                        ? "A"
                        : name === "Guru"
                          ? "G"
                          : "K"}
                    </div>

                    <div>
                      <p className="font-medium">{name}</p>
                      <p>{loading ? "..." : total ?? 0}</p>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </section>

        </main>
      </div>
    </div>
  );
}
