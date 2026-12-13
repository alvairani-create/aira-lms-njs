
"use client";

import { useEffect, useState } from "react";
import { usePathname, useRouter } from "next/navigation";
import {
  Menu,
  GraduationCap,
  Download,
  Eye,
  File,
  FileText as FileTextIcon,
  Presentation,
  Video,
  BookMarked,
  CalendarDays,
  UserRound,
  Search,
  FolderOpen,
  X,
  ExternalLink,
  LayoutDashboard,
  ClipboardList,
  BookOpen,
} from "lucide-react";

type Lampiran = {
  nama: string;
  url: string;
  format?: string;
  ukuran?: number;
  resourceType?: string;
};

type Guru = {
  _id?: string;
  name?: string;
};

type MateriItem = {
  _id: string;
  judul: string;
  kategori: "Modul" | "Presentasi" | "Video" | "Lainnya";
  deskripsi?: string;
  guru?: Guru | string;
  kelas?: string[];
  lampiran?: Lampiran;
  createdAt?: string;
};

export default function MateriMuridPage() {
  const router = useRouter();
  const pathname = usePathname();

  const [materi, setMateri] = useState<MateriItem[]>([]);
  const [namaKelas, setNamaKelas] = useState("");
  const [tingkat, setTingkat] = useState("");
  const [namaSiswa, setNamaSiswa] = useState("Murid");
  const [kelasSiswa, setKelasSiswa] = useState("Murid");

  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [sidebarOpen, setSidebarOpen] = useState(false);

  const [selectedMateri, setSelectedMateri] =
    useState<MateriItem | null>(null);

  const [keyword, setKeyword] = useState("");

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
      icon: FileTextIcon,
    },
    {
      name: "Materi",
      link: "/murid/materi",
      icon: BookOpen,
    },
  ];

  async function ambilMateri() {
    try {
      setLoading(true);
      setError("");

      const response = await fetch("/api/murid/materi", {
        method: "GET",
        credentials: "include",
        cache: "no-store",
      });

      const data = await response.json();

      if (response.status === 401) {
        router.push("/login");
        return;
      }

      if (!response.ok) {
        throw new Error(data.message || "Gagal mengambil data materi.");
      }

      setMateri(data.materi || []);
      setNamaKelas(data.kelas?.namaKelas || "");
      setTingkat(data.kelas?.tingkat || "");

      const profilResponse = await fetch("/api/murid/dashboard", {
        credentials: "include",
        cache: "no-store",
      });

      if (profilResponse.status === 401) {
        router.push("/login");
        return;
      }

      if (profilResponse.ok) {
        const profil = await profilResponse.json();

        setNamaSiswa(profil.siswa?.nama || "Murid");
        setKelasSiswa(profil.siswa?.kelas || "Murid");
      }
    } catch (err) {
      console.error("AMBIL MATERI ERROR:", err);

      setError(
        err instanceof Error
          ? err.message
          : "Terjadi kesalahan saat mengambil materi."
      );
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    ambilMateri();
  }, []);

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

  const materiTampil = materi.filter((item) => {
    const cari = keyword.toLowerCase();

    return (
      item.judul?.toLowerCase().includes(cari) ||
      item.kategori?.toLowerCase().includes(cari) ||
      item.deskripsi?.toLowerCase().includes(cari)
    );
  });

  function namaGuru(guru?: Guru | string) {
    if (!guru) return "Guru";
    if (typeof guru === "string") return guru;
    return guru.name || "Guru";
  }

  function formatTanggal(tanggal?: string) {
    if (!tanggal) return "-";

    return new Date(tanggal).toLocaleDateString("id-ID", {
      day: "numeric",
      month: "long",
      year: "numeric",
    });
  }

  function formatUkuran(ukuran?: number) {
    if (!ukuran || ukuran <= 0) return "";

    if (ukuran < 1024) return `${ukuran} B`;

    if (ukuran < 1024 * 1024) {
      return `${(ukuran / 1024).toFixed(1)} KB`;
    }

    return `${(ukuran / (1024 * 1024)).toFixed(1)} MB`;
  }

  function iconKategori(kategori: string) {
    switch (kategori) {
      case "Modul":
        return <BookMarked size={22} />;
      case "Presentasi":
        return <Presentation size={22} />;
      case "Video":
        return <Video size={22} />;
      default:
        return <File size={22} />;
    }
  }

  function warnaKategori(kategori: string) {
    switch (kategori) {
      case "Modul":
        return { background: "#eeeaff", color: "#6546d8" };
      case "Presentasi":
        return { background: "#e8edff", color: "#4565d8" };
      case "Video":
        return { background: "#ffeaf2", color: "#d34d83" };
      default:
        return { background: "#e9f4ff", color: "#3979b9" };
    }
  }

  function bukaFile(item: MateriItem) {
    if (!item.lampiran?.url) return;

    window.open(item.lampiran.url, "_blank", "noopener,noreferrer");
  }

  function downloadFile(item: MateriItem) {
    if (!item.lampiran?.url) return;

    const link = document.createElement("a");
    link.href = `/api/murid/materi/${item._id}/download`;
    link.download = item.lampiran.nama || "materi";

    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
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
        <div className="px-7 pt-9 pb-8">
          <h1 className="text-xl font-bold italic leading-tight">
            EduLearn
          </h1>
          <p className="text-sm mt-1">Platform</p>
        </div>

        <nav className="px-3 space-y-2 flex-1">
          {menu.map((item) => {
            const Icon = item.icon;
            const active = pathname === item.link;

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
                <Icon size={17} />
                <span>{item.name}</span>
              </a>
            );
          })}
        </nav>

        <div className="mt-auto px-5 pb-8">
          <div className="border-t border-white/30 pt-5">
            <button
              type="button"
              onClick={handleLogout}
              className="text-xs font-medium hover:text-[#E9B9E9] transition-colors"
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
          onClick={() => setSidebarOpen(false)}
          className="fixed inset-0 z-[100] bg-black/40 lg:hidden"
        />
      )}

      <div className="flex-1 min-w-0">
        {/* HEADER */}
        <header className="min-h-[90px] bg-white border-b border-gray-100 px-5 md:px-8 flex items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            <button
              type="button"
              onClick={() => setSidebarOpen(true)}
              className="lg:hidden p-2 rounded-lg text-[#171044] hover:bg-gray-100"
            >
              <Menu size={21} />
            </button>

            <div>
              <h2 className="text-2xl font-bold text-[#171044]">
                Materi
              </h2>
              <p className="text-xs md:text-[13px] text-gray-400 mt-1">
                Pelajari materi pembelajaran dari guru.
              </p>
            </div>
          </div>

          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-full bg-[#E9B9E9] flex items-center justify-center text-[#3925ED] font-bold">
              {namaSiswa.charAt(0).toUpperCase()}
            </div>

            <div className="hidden sm:block">
              <p className="text-sm font-bold text-[#171044]">
                {namaSiswa}
              </p>
              <p className="text-xs text-gray-500">
                {kelasSiswa}
              </p>
            </div>
          </div>
        </header>

        {/* CONTENT */}
        <main className="p-5 md:p-8">
          <div className="mb-6">
            <h1 className="font-bold text-base text-[#171044]">
              Materi Pembelajaran
            </h1>
            <p className="text-xs text-gray-500 mt-1">
              Semua materi yang dibagikan guru untuk kelasmu.
            </p>
          </div>

          {/* INFO KELAS */}
          <section className="bg-[#aebcfb] rounded-2xl p-5 md:p-6 mb-6 flex items-center gap-4 shadow-sm">
            <div className="w-12 h-12 bg-white/70 flex items-center justify-center rounded-xl shrink-0">
              <GraduationCap
                size={25}
                className="text-[#3925ed]"
              />
            </div>

            <div>
              <p className="text-[11px] text-[#49416f]">
                Materi untuk kelas
              </p>
              <h2 className="text-base font-bold mt-1 text-[#171044]">
                {loading
                  ? "Memuat kelas..."
                  : namaKelas || tingkat || "Kelas belum tersedia"}
              </h2>
            </div>

            <div className="ml-auto text-right">
              <p className="text-2xl font-bold text-[#171044]">
                {materi.length}
              </p>
              <p className="text-[10px] text-[#49416f]">
                Total Materi
              </p>
            </div>
          </section>

          {/* PENCARIAN */}
          <div className="flex items-center gap-3 bg-white border border-gray-100 px-4 h-12 mb-6 max-w-[480px] rounded-xl shadow-sm">
            <Search size={18} className="text-gray-400 shrink-0" />
            <input
              type="text"
              placeholder="Cari judul atau kategori materi..."
              value={keyword}
              onChange={(e) => setKeyword(e.target.value)}
              className="border-none outline-none w-full text-xs text-[#292541] bg-transparent"
            />
          </div>

          {error && (
            <div className="bg-red-50 border border-red-100 text-red-700 p-4 text-xs mb-5 rounded-xl">
              {error}
            </div>
          )}

          {loading ? (
            <div className="bg-white rounded-2xl p-12 text-center text-xs text-gray-500 shadow-sm">
              Memuat materi pembelajaran...
            </div>
          ) : materiTampil.length === 0 ? (
            <div className="bg-white rounded-2xl p-12 text-center border border-gray-100 shadow-sm">
              <div className="w-16 h-16 bg-[#f0edff] text-[#7665f4] flex items-center justify-center mx-auto mb-4 rounded-2xl">
                <FolderOpen size={29} />
              </div>

              <h3 className="text-sm font-bold text-[#171044] mb-2">
                {keyword ? "Materi tidak ditemukan" : "Belum Ada Materi"}
              </h3>

              <p className="text-xs text-gray-500 max-w-sm mx-auto leading-relaxed">
                {keyword
                  ? "Coba gunakan kata kunci yang berbeda."
                  : "Materi dari guru akan muncul di sini setelah dibagikan ke kelasmu."}
              </p>
            </div>
          ) : (
            <>
              <div className="flex justify-between items-center mb-4">
                <h2 className="font-bold text-sm text-[#171044]">
                  Daftar Materi
                </h2>

                <span className="text-[10px] text-gray-500">
                  {materiTampil.length} materi ditemukan
                </span>
              </div>

              {/* DAFTAR MATERI */}
              <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-3 gap-5">
                {materiTampil.map((item) => {
                  const warna = warnaKategori(item.kategori);

                  return (
                    <div
                      key={item._id}
                      className="bg-white border border-gray-100 p-5 flex flex-col min-h-[245px] rounded-2xl shadow-sm hover:shadow-md transition-shadow"
                    >
                      <div className="flex items-center justify-between mb-5">
                        <div
                          className="w-12 h-12 rounded-xl flex items-center justify-center"
                          style={{
                            background: warna.background,
                            color: warna.color,
                          }}
                        >
                          {iconKategori(item.kategori)}
                        </div>

                        <span
                          className="rounded-full px-3 py-1.5 text-[10px] font-bold"
                          style={{
                            background: warna.background,
                            color: warna.color,
                          }}
                        >
                          {item.kategori}
                        </span>
                      </div>

                      <h3 className="text-sm font-bold text-[#171044] mb-2 leading-relaxed">
                        {item.judul}
                      </h3>

                      <p className="text-[11px] text-gray-500 leading-relaxed mb-4 line-clamp-2 min-h-[37px]">
                        {item.deskripsi || "Tidak ada deskripsi materi."}
                      </p>

                      <div className="border-t border-gray-100 pt-3 mt-auto">
                        <div className="flex items-center gap-2 text-[10px] text-gray-500 mb-2">
                          <UserRound size={13} />
                          {namaGuru(item.guru)}
                        </div>

                        <div className="flex items-center gap-2 text-[10px] text-gray-500 mb-3">
                          <CalendarDays size={13} />
                          {formatTanggal(item.createdAt)}
                        </div>

                        <button
                          type="button"
                          onClick={() => setSelectedMateri(item)}
                          className="w-full bg-[#3925ed] text-white py-3 text-[10px] font-bold flex items-center justify-center gap-2 rounded-xl hover:bg-[#2818c9] transition-colors"
                        >
                          <Eye size={14} />
                          Lihat Detail Materi
                        </button>
                      </div>
                    </div>
                  );
                })}
              </div>
            </>
          )}
        </main>
      </div>

      {/* MODAL DETAIL MATERI */}
      {selectedMateri && (
        <div
          onClick={() => setSelectedMateri(null)}
          className="fixed inset-0 bg-[#08003d]/50 z-[110] flex items-center justify-center p-4 overflow-y-auto"
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="w-full max-w-[550px] bg-white p-5 md:p-6 my-auto rounded-2xl shadow-xl"
          >
            <div className="flex justify-between items-center mb-5">
              <div>
                <p className="text-[10px] text-[#7665f4] font-bold mb-1">
                  DETAIL MATERI
                </p>
                <h2 className="text-lg font-bold text-[#171044]">
                  Informasi Materi
                </h2>
              </div>

              <button
                type="button"
                onClick={() => setSelectedMateri(null)}
                className="w-9 h-9 bg-gray-100 text-gray-600 flex items-center justify-center rounded-xl hover:bg-gray-200"
              >
                <X size={18} />
              </button>
            </div>

            <div className="bg-[#f7f6ff] p-4 mb-4 rounded-xl">
              <span
                className="rounded-full px-3 py-1.5 text-[10px] font-bold"
                style={{
                  background: warnaKategori(selectedMateri.kategori).background,
                  color: warnaKategori(selectedMateri.kategori).color,
                }}
              >
                {selectedMateri.kategori}
              </span>

              <h3 className="text-lg font-bold text-[#171044] mt-4 mb-2 leading-relaxed">
                {selectedMateri.judul}
              </h3>

              <p className="text-xs text-gray-600 leading-relaxed whitespace-pre-wrap">
                {selectedMateri.deskripsi || "Tidak ada deskripsi materi."}
              </p>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 mb-5">
              <div className="bg-[#f5f3ff] border border-[#eeeaff] p-4 rounded-xl">
                <p className="text-[10px] text-gray-400 mb-2">
                  Guru Pengunggah
                </p>
                <p className="text-xs font-bold text-[#292541]">
                  {namaGuru(selectedMateri.guru)}
                </p>
              </div>

              <div className="bg-[#fff0f7] border border-[#ffe5f0] p-4 rounded-xl">
                <p className="text-[10px] text-gray-400 mb-2">
                  Tanggal Upload
                </p>
                <p className="text-xs font-bold text-[#292541]">
                  {formatTanggal(selectedMateri.createdAt)}
                </p>
              </div>
            </div>

            <div className="border border-gray-100 p-4 mb-5 rounded-xl">
              <div className="text-xs font-bold text-[#171044] mb-3 flex items-center gap-2">
                <FileTextIcon
                  size={16}
                  className="text-[#7665f4]"
                />
                File Materi
              </div>

              {selectedMateri.lampiran?.url ? (
                <div className="flex items-center gap-3 bg-[#f7f6ff] p-3 rounded-xl">
                  <div className="w-10 h-10 bg-[#eeeaff] text-[#6546d8] flex items-center justify-center rounded-lg shrink-0">
                    <File size={20} />
                  </div>

                  <div className="flex-1 min-w-0">
                    <p className="text-[11px] font-bold text-[#292541] break-all">
                      {selectedMateri.lampiran.nama}
                    </p>

                    <p className="text-[10px] text-gray-400 mt-1">
                      {selectedMateri.lampiran.format?.toUpperCase() || "FILE"}
                      {selectedMateri.lampiran.ukuran
                        ? ` • ${formatUkuran(selectedMateri.lampiran.ukuran)}`
                        : ""}
                    </p>
                  </div>
                </div>
              ) : (
                <p className="text-[11px] text-gray-400">
                  Belum ada file yang dilampirkan.
                </p>
              )}
            </div>

            {selectedMateri.lampiran?.url && (
              <div className="flex flex-col sm:flex-row gap-2">
                <button
                  type="button"
                  onClick={() => bukaFile(selectedMateri)}
                  className="flex-1 border border-[#3925ed] text-[#3925ed] p-3 text-xs font-bold flex items-center justify-center gap-2 rounded-xl hover:bg-[#f5f3ff] transition-colors"
                >
                  <ExternalLink size={15} />
                  Lihat File
                </button>

                <button
                  type="button"
                  onClick={() => downloadFile(selectedMateri)}
                  className="flex-1 bg-[#3925ed] text-white p-3 text-xs font-bold flex items-center justify-center gap-2 rounded-xl hover:bg-[#2818c9] transition-colors"
                >
                  <Download size={15} />
                  Download File
                </button>
              </div>
            )}

            <button
              type="button"
              onClick={() => setSelectedMateri(null)}
              className="w-full mt-3 bg-gray-100 text-gray-600 p-3 text-xs font-bold rounded-xl hover:bg-gray-200 transition-colors"
            >
              Tutup
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
