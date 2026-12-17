
"use client";

import { useEffect, useState } from "react";
import {
  LayoutDashboard,
  Users,
  ClipboardCheck,
  BookOpen,
  FileText,
  GraduationCap,
  Menu,
  Search,
} from "lucide-react";

type Guru = {
  _id: string;
  name: string;
  email: string;
};

type Kelas = {
  _id: string;
  namaKelas: string;
  tingkat: string;
  jumlahSiswa: number;
};

type Siswa = {
  _id: string;
  nis: string;
  nama: string;
  username?: string;
  jenisKelamin: string;
  status: "Aktif" | "Nonaktif";
};

export default function GuruKelasPage() {
  const [guru, setGuru] = useState<Guru | null>(null);
  const [kelas, setKelas] = useState<Kelas[]>([]);
  const [siswa, setSiswa] = useState<Siswa[]>([]);
  const [kelasTerpilih, setKelasTerpilih] =
    useState<Kelas | null>(null);

  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [search, setSearch] = useState("");

  async function loadData(kelasId?: string) {
    try {
      setLoading(true);
      setError("");

      const url = kelasId
        ? `/api/guru/siswa?kelasId=${encodeURIComponent(kelasId)}`
        : "/api/guru/siswa";

      const [response, guruResponse] = await Promise.all([
        fetch(url, { cache: "no-store" }),
        fetch("/api/guru/me", { cache: "no-store" }),
      ]);

      const data = await response.json();
      const guruData = await guruResponse.json();

      if (!response.ok) {
        throw new Error(
          data.message || "Gagal mengambil data siswa"
        );
      }

      if (!guruResponse.ok) {
        throw new Error(
          guruData.message || "Gagal mengambil profil Guru"
        );
      }

      setGuru(guruData.guru);
      setKelas(data.kelas || []);
      setSiswa(data.siswa || []);
      setKelasTerpilih(data.kelasTerpilih || null);
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : "Terjadi kesalahan"
      );
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    loadData();
  }, []);

  async function handleLogout() {
    try {
      await fetch("/api/guru/logout", {
        method: "POST",
      });
    } finally {
      window.location.href = "/login";
    }
  }

  function handleMenuClick(href: string) {
    setSidebarOpen(false);
    window.location.href = href;
  }

  const filteredSiswa = siswa.filter((item) =>
    `${item.nama} ${item.nis} ${item.username || ""}`
      .toLowerCase()
      .includes(search.toLowerCase())
  );

  const menuItems = [
    { name: "Dashboard", icon: LayoutDashboard, href: "/guru" },
    { name: "Lihat Siswa & Kelas", icon: Users, href: "/guru/kelas" },
    { name: "Asesmen", icon: ClipboardCheck, href: "/guru/asesmen" },
    { name: "Upload Materi", icon: BookOpen, href: "/guru/upload-materi" },
    { name: "Tampilan Tugas", icon: FileText, href: "/guru/tampilan-tugas" },
    { name: "Generate Nilai", icon: GraduationCap, href: "/guru/generate-nilai" },
  ];

  return (
    <div className="min-h-screen bg-[#F7F7FC] flex">

      {/* SIDEBAR */}
      <aside
        className={`fixed lg:static inset-y-0 left-0 z-40 w-[210px] bg-[#08003D] text-white flex flex-col transition-transform duration-300 ${
          sidebarOpen
            ? "translate-x-0"
            : "-translate-x-full lg:translate-x-0"
        }`}
      >
        <div className="px-7 pt-9 pb-8">
          <h1 className="text-xl font-bold italic leading-tight">
            EduLearn
            <br />
            <span className="text-sm">Platform</span>
          </h1>
        </div>

        <nav className="px-3 space-y-2">
          {menuItems.map((item) => {
            const Icon = item.icon;
            const active = item.href === "/guru/kelas";

            return (
              <button
                key={item.name}
                onClick={() => handleMenuClick(item.href)}
                className={`w-full flex items-center gap-3 px-3 py-3 rounded-md text-left text-xs font-medium transition ${
                  active
                    ? "bg-[#3925ED] text-white"
                    : "text-white/80 hover:bg-white/10"
                }`}
              >
                <Icon size={16} />
                {item.name}
              </button>
            );
          })}
        </nav>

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
        <div
          className="fixed inset-0 bg-black/40 z-30 lg:hidden"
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
                Lihat Siswa & Kelas
              </h2>

              <p className="text-xs md:text-[13px] text-gray-400 mt-1">
                Informasi kelas dan daftar siswa yang diampu
              </p>
            </div>
          </div>

          {/* PROFIL GURU */}
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-full bg-[#E9B9E9] flex items-center justify-center text-[#3925ED] font-bold">
              {guru?.name?.charAt(0)?.toUpperCase() || "G"}
            </div>

            <div className="hidden sm:block">
              <p className="text-sm font-bold text-[#171044]">
                {guru?.name || "Guru"}
              </p>
              <p className="text-xs text-gray-500">
                Guru
              </p>
            </div>
          </div>
        </header>

        <main className="p-5 md:p-8">

          {/* ERROR */}
          {error && (
            <div className="mb-5 p-3 rounded-lg bg-red-50 text-red-600 text-sm">
              {error}
            </div>
          )}

          {/* DAFTAR KELAS DAN TABEL SISWA */}
          <div className="grid grid-cols-1 xl:grid-cols-[235px_minmax(0,1fr)] gap-5">

            {/* DAFTAR KELAS */}
            <section className="bg-white shadow-sm rounded-lg p-4">
              <h3 className="font-bold text-[#171044] mb-4">
                Daftar Kelas
              </h3>

              {loading && kelas.length === 0 ? (
                <p className="text-sm text-gray-500">
                  Memuat kelas...
                </p>
              ) : kelas.length === 0 ? (
                <p className="text-sm text-gray-500 text-center py-8">
                  Belum ada kelas yang diampu.
                </p>
              ) : (
                <div className="space-y-2">
                  {kelas.map((item) => (
                    <button
                      key={item._id}
                      onClick={() => loadData(item._id)}
                      className={`w-full text-left p-4 rounded-md border-b transition ${
                        kelasTerpilih?._id === item._id
                          ? "bg-[#E9B5E9] border-[#E9B5E9]"
                          : "bg-[#F5F5F5] border-gray-200 hover:bg-[#F0E8F8]"
                      }`}
                    >
                      <div className="flex justify-between items-center gap-2">
                        <p className="font-bold text-sm text-[#171044]">
                          {item.namaKelas}
                        </p>

                        <span className="text-xs text-gray-600 whitespace-nowrap">
                          {item.jumlahSiswa} Siswa
                        </span>
                      </div>

                      <p className="text-xs text-gray-600 mt-1">
                        Tingkat {item.tingkat}
                      </p>
                    </button>
                  ))}
                </div>
              )}
            </section>

            {/* TABEL SISWA */}
            <section className="bg-white shadow-sm rounded-lg p-4 min-w-0">

              <div className="flex flex-wrap items-center justify-between gap-3 mb-4">
                <div>
                  <h3 className="font-bold text-[#171044]">
                    {kelasTerpilih?.namaKelas || "Daftar Siswa"}
                  </h3>

                  <p className="text-xs text-gray-500 mt-1">
                    {siswa.length} siswa terdaftar
                  </p>
                </div>

                <div className="relative">
                  <Search
                    size={16}
                    className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400"
                  />

                  <input
                    value={search}
                    onChange={(e) => setSearch(e.target.value)}
                    placeholder="Cari siswa..."
                    className="border border-gray-200 rounded-md pl-9 pr-3 py-2 text-sm outline-none focus:border-[#3925ED]"
                  />
                </div>
              </div>

              <div className="overflow-x-auto">
                <table className="w-full min-w-[680px] text-sm">
                  <thead>
                    <tr className="bg-[#EEEEF2] text-[#171044] text-left">
                      <th className="p-3">No</th>
                      <th className="p-3">Nama Siswa</th>
                      <th className="p-3">NIS</th>
                      <th className="p-3">Username Login</th>
                      <th className="p-3">Status</th>
                    </tr>
                  </thead>

                  <tbody>
                    {loading ? (
                      <tr>
                        <td
                          colSpan={5}
                          className="text-center p-8 text-gray-500"
                        >
                          Memuat data siswa...
                        </td>
                      </tr>
                    ) : filteredSiswa.length === 0 ? (
                      <tr>
                        <td
                          colSpan={5}
                          className="text-center p-8 text-gray-500"
                        >
                          Belum ada siswa di kelas ini.
                        </td>
                      </tr>
                    ) : (
                      filteredSiswa.map((item, index) => (
                        <tr
                          key={item._id}
                          className="border-b border-gray-100"
                        >
                          <td className="p-3">
                            {index + 1}
                          </td>

                          <td className="p-3 font-medium">
                            {item.nama}
                          </td>

                          <td className="p-3">
                            {item.nis}
                          </td>

                          <td className="p-3 text-gray-600">
                            {item.username || "Belum tersedia"}
                          </td>

                          <td className="p-3">
                            <span
                              className={`px-2 py-1 rounded text-xs ${
                                item.status === "Aktif"
                                  ? "bg-green-100 text-green-700"
                                  : "bg-red-100 text-red-600"
                              }`}
                            >
                              {item.status}
                            </span>
                          </td>
                        </tr>
                      ))
                    )}
                  </tbody>
                </table>
              </div>
            </section>
          </div>
        </main>
      </div>
    </div>
  );
}
