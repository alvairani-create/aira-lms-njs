
"use client";

import { useEffect, useState } from "react";
import {
  LayoutDashboard,
  Users,
  ClipboardCheck,
  BookOpen,
  FileText,
  GraduationCap,
  CalendarDays,
  Bell,
  Menu,
} from "lucide-react";

type Guru = {
  _id: string;
  name: string;
  username: string;
  email: string;
  nip: string;
  mapel?: {
    kodeMapel: string;
    namaMapel: string;
  };
};

type Kelas = {
  _id: string;
  namaKelas: string;
  tingkat: string;
  jumlahSiswa: number;
};

type Asesmen = {
  _id: string;
  status: string;
};

type Tugas = {
  _id: string;
  status: string;
};

export default function GuruDashboard() {
  const [guru, setGuru] = useState<Guru | null>(null);
  const [kelas, setKelas] = useState<Kelas[]>([]);
  const [jumlahAsesmen, setJumlahAsesmen] = useState(0);
  const [jumlahTugas, setJumlahTugas] = useState(0);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [sidebarOpen, setSidebarOpen] = useState(false);

  const totalSiswa = kelas.reduce(
    (total, item) => total + (item.jumlahSiswa || 0),
    0
  );

  const totalTugasAktif = jumlahAsesmen + jumlahTugas;

  useEffect(() => {
    async function loadDashboard() {
      try {
        const [
          guruResponse,
          kelasResponse,
          asesmenResponse,
          tugasResponse,
        ] = await Promise.all([
          fetch("/api/guru/me", { cache: "no-store" }),
          fetch("/api/guru/siswa", { cache: "no-store" }),
          fetch("/api/guru/asesmen", { cache: "no-store" }),
          fetch("/api/guru/tugas", { cache: "no-store" }),
        ]);

        const guruData = await guruResponse.json();
        const kelasData = await kelasResponse.json();
        const asesmenData = await asesmenResponse.json();
        const tugasData = await tugasResponse.json();

        if (!guruResponse.ok) {
          throw new Error(
            guruData.message || "Gagal mengambil data Guru"
          );
        }

        if (!kelasResponse.ok) {
          throw new Error(
            kelasData.message || "Gagal mengambil data kelas"
          );
        }

        if (!asesmenResponse.ok) {
          throw new Error(
            asesmenData.message || "Gagal mengambil data asesmen"
          );
        }

        if (!tugasResponse.ok) {
          throw new Error(
            tugasData.message || "Gagal mengambil data tugas"
          );
        }

        setGuru(guruData.guru);
        setKelas(kelasData.kelas || []);

        const daftarAsesmen: Asesmen[] =
          asesmenData.asesmen || [];

        const daftarTugas: Tugas[] =
          tugasData.tugas || [];

        setJumlahAsesmen(
          daftarAsesmen.filter(
            (item) => item.status === "AKTIF"
          ).length
        );

        setJumlahTugas(
          daftarTugas.filter(
            (item) => item.status === "AKTIF"
          ).length
        );
      } catch (err) {
        setError(
          err instanceof Error ? err.message : "Terjadi kesalahan"
        );
      } finally {
        setLoading(false);
      }
    }

    loadDashboard();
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

  function handleMenuClick(name: string) {
    setSidebarOpen(false);

    const routes: Record<string, string> = {
      Dashboard: "/guru",
      "Lihat Siswa & Kelas": "/guru/kelas",
      Asesmen: "/guru/asesmen",
      "Upload Materi": "/guru/upload-materi",
      "Tampilan Tugas": "/guru/tampilan-tugas",
      "Generate Nilai": "/guru/generate-nilai",
    };

    const route = routes[name];

    if (route) {
      window.location.href = route;
    }
  }

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-[#F7F7FC]">
        <p className="text-[#171044] font-semibold">
          Memuat dashboard Guru...
        </p>
      </div>
    );
  }

  if (error || !guru) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-[#F7F7FC] p-6">
        <div className="bg-white p-8 rounded-xl shadow text-center max-w-md">
          <p className="text-red-600 font-semibold mb-4">
            {error || "Data Guru tidak ditemukan"}
          </p>

          <button
            onClick={() => (window.location.href = "/login")}
            className="bg-[#3925ED] text-white px-6 py-2 rounded-lg"
          >
            Kembali ke Login
          </button>
        </div>
      </div>
    );
  }

  const menuItems = [
    { name: "Dashboard", icon: LayoutDashboard, active: true },
    { name: "Lihat Siswa & Kelas", icon: Users, active: false },
    { name: "Asesmen", icon: ClipboardCheck, active: false },
    { name: "Upload Materi", icon: BookOpen, active: false },
    { name: "Tampilan Tugas", icon: FileText, active: false },
    { name: "Generate Nilai", icon: GraduationCap, active: false },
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

            return (
              <button
                key={item.name}
                onClick={() => handleMenuClick(item.name)}
                className={`w-full flex items-center gap-3 px-3 py-3 rounded-md text-left text-xs font-medium transition ${
                  item.active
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
                Kelola kegiatan mengajar dan pantau perkembangan siswa Anda.
              </p>
            </div>
          </div>

          {/* PROFIL GURU */}
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-full bg-[#E9B9E9] flex items-center justify-center text-[#3925ED] font-bold">
              {guru.name?.charAt(0)?.toUpperCase() || "G"}
            </div>

            <div className="hidden sm:block">
              <p className="text-sm font-bold text-[#171044]">
                {guru.name || "Guru"}
              </p>
              <p className="text-xs text-gray-500">Guru</p>
            </div>
          </div>
        </header>

        <main className="p-5 md:p-8">
          {/* STATISTICS */}
          <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4 mb-7">
            <div className="bg-[#E7B1E9] p-5 rounded-lg">
              <p className="text-sm text-[#352044]">
                Kelas yang Diampu
              </p>
              <h3 className="text-3xl font-bold text-[#171044] mt-2">
                {kelas.length}
              </h3>
              <p className="text-xs text-[#59415F]">Kelas</p>
            </div>

            <div className="bg-[#E7B1E9] p-5 rounded-lg">
              <p className="text-sm text-[#352044]">
                Jumlah Siswa
              </p>
              <h3 className="text-3xl font-bold text-[#171044] mt-2">
                {totalSiswa}
              </h3>
              <p className="text-xs text-[#59415F]">
                Siswa dari seluruh kelas
              </p>
            </div>

            <div className="bg-[#E7B1E9] p-5 rounded-lg">
              <p className="text-sm text-[#352044]">
                Mata Pelajaran
              </p>
              <h3 className="text-lg font-bold text-[#171044] mt-2">
                {guru.mapel?.namaMapel || "-"}
              </h3>
              <p className="text-xs text-[#59415F]">
                {guru.mapel?.kodeMapel || "Belum ditentukan"}
              </p>
            </div>

            {/* CARD TUGAS AKTIF */}
            <div className="bg-[#E7B1E9] p-5 rounded-lg">
              <p className="text-sm text-[#352044]">
                Tugas Aktif
              </p>

              <h3 className="text-3xl font-bold text-[#171044] mt-2">
                {totalTugasAktif}
              </h3>

              <div className="mt-2 space-y-1">
                <p className="text-xs text-[#59415F]">
                  Asesmen Aktif : {jumlahAsesmen}
                </p>
                <p className="text-xs text-[#59415F]">
                  Tugas Aktif   : {jumlahTugas}
                </p>
              </div>
            </div>
          </div>

          {/* LOWER CONTENT */}
          <div className="grid grid-cols-1 xl:grid-cols-2 gap-6">
            {/* KELAS YANG DIAMPU */}
            <section className="bg-white rounded-lg shadow-sm overflow-hidden">
              <div className="bg-[#AAB7F8] px-5 py-4 flex items-center gap-2">
                <CalendarDays size={18} />
                <h3 className="font-bold text-[#171044]">
                  Kelas yang Diampu
                </h3>
              </div>

              <div className="p-5">
                {kelas.length === 0 ? (
                  <p className="text-sm text-gray-500 text-center py-8">
                    Belum ada kelas yang diampu.
                  </p>
                ) : (
                  <div className="space-y-3">
                    {kelas.map((item) => (
                      <div
                        key={item._id}
                        className="flex items-center justify-between gap-3 bg-[#F0F1FF] p-4 rounded-lg"
                      >
                        <div>
                          <p className="font-semibold text-sm text-[#171044]">
                            {item.namaKelas}
                          </p>
                          <p className="text-xs text-gray-500">
                            Tingkat {item.tingkat}
                          </p>
                        </div>

                        <span className="text-xs bg-[#D9DFFF] text-[#3925ED] px-3 py-2 rounded">
                          {item.jumlahSiswa} Siswa
                        </span>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </section>

            {/* PENGUMUMAN TERBARU */}
            <section className="bg-white rounded-lg shadow-sm overflow-hidden">
              <div className="bg-[#AAB7F8] px-5 py-4 flex items-center gap-2">
                <Bell size={18} />
                <h3 className="font-bold text-[#171044]">
                  Pengumuman Terbaru
                </h3>
              </div>

              <div className="p-5 text-center py-12">
                <Bell
                  size={30}
                  className="mx-auto text-[#AAB7F8] mb-3"
                />
                <p className="text-sm font-semibold text-[#171044]">
                  Belum ada pengumuman
                </p>
                <p className="text-xs text-gray-500 mt-1">
                  Pengumuman akan ditampilkan di sini.
                </p>
              </div>
            </section>
          </div>
        </main>
      </div>
    </div>
  );
}
