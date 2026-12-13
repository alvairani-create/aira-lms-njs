
"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import {
  Menu,
  FileText,
  Upload,
  Clock,
  Paperclip,
  CheckCircle,
  AlertCircle,
  ArrowLeft,
  Download,
  X,
  MessageSquareText,
  ClipboardList,
  BookOpen,
  LayoutDashboard,
} from "lucide-react";

type Lampiran = {
  nama: string;
  url: string;
  publicId?: string;
  format?: string;
  ukuran?: number;
};

type Tugas = {
  _id: string;
  judul: string;
  deskripsi: string;
  guru: any;
  batasPengumpulan: string;
  lampiran?: Lampiran | null;
  status: string;
  pengumpulanSaya?: {
    _id?: string;
    lampiran?: Lampiran | null;
    catatan?: string;
    status: string;
    nilai?: number | null;
    komentarGuru?: string;
    dikumpulkanPada?: string;
  };
};

export default function TugasMuridPage() {
  const router = useRouter();

  const [data, setData] = useState<any>(null);
  const [tugasList, setTugasList] = useState<Tugas[]>([]);
  const [selected, setSelected] = useState<Tugas | null>(null);

  const [loading, setLoading] = useState(true);
  const [uploading, setUploading] = useState(false);
  const [submitting, setSubmitting] = useState(false);

  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");

  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [file, setFile] = useState<File | null>(null);
  const [catatan, setCatatan] = useState("");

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

  useEffect(() => {
    if (!success) return;

    const timer = window.setTimeout(() => {
      setSuccess("");
    }, 3500);

    return () => window.clearTimeout(timer);
  }, [success]);

  useEffect(() => {
    getTugas();
  }, []);

  async function getTugas(): Promise<Tugas[] | null> {
    try {
      setLoading(true);
      setError("");

      const response = await fetch("/api/murid/tugas", {
        credentials: "include",
        cache: "no-store",
      });

      const result = await response.json();

      if (response.status === 401) {
        router.push("/login");
        return null;
      }

      if (!response.ok) {
        throw new Error(
          result.message || "Gagal mengambil daftar tugas"
        );
      }

      const daftar = result.tugas || [];

      setData(result);
      setTugasList(daftar);

      return daftar;
    } catch (err: any) {
      setError(err.message || "Terjadi kesalahan");
      return null;
    } finally {
      setLoading(false);
    }
  }

  function formatTanggal(tanggal?: string) {
    if (!tanggal) return "-";

    return new Date(tanggal).toLocaleString("id-ID", {
      day: "2-digit",
      month: "long",
      year: "numeric",
      hour: "2-digit",
      minute: "2-digit",
    });
  }

  function formatUkuran(bytes?: number) {
    if (!bytes) return "";

    return bytes >= 1024 * 1024
      ? `${(bytes / (1024 * 1024)).toFixed(2)} MB`
      : `${(bytes / 1024).toFixed(1)} KB`;
  }

  function statusLabel(status?: string) {
    switch (status) {
      case "DIKUMPULKAN":
        return "Sudah Dikumpulkan";
      case "DINILAI":
        return "Sudah Dinilai";
      default:
        return "Belum Dikumpulkan";
    }
  }

  function statusStyle(status?: string) {
    switch (status) {
      case "DIKUMPULKAN":
        return "bg-blue-50 text-blue-700";
      case "DINILAI":
        return "bg-green-50 text-green-700";
      default:
        return "bg-orange-50 text-orange-700";
    }
  }

  function bukaTugas(item: Tugas) {
    setSelected(item);
    setFile(null);
    setCatatan(item.pengumpulanSaya?.catatan || "");
    setError("");
    setSuccess("");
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

  async function handleSubmit() {
    if (!selected) return;

    if (!file) {
      setError("Silakan pilih file jawaban terlebih dahulu.");
      return;
    }

    try {
      setError("");
      setSuccess("");
      setSubmitting(true);

      const formData = new FormData();
      formData.append("file", file);

      setUploading(true);

      const uploadResponse = await fetch(
        "/api/murid/upload-tugas",
        {
          method: "POST",
          credentials: "include",
          body: formData,
        }
      );

      const uploadResult = await uploadResponse.json();

      if (!uploadResponse.ok) {
        throw new Error(
          uploadResult.message || "Gagal mengunggah file"
        );
      }

      const lampiran = uploadResult.file;

      setUploading(false);

      const response = await fetch(
        "/api/murid/tugas/kumpulkan",
        {
          method: "POST",
          credentials: "include",
          headers: {
            "Content-Type": "application/json",
          },
          body: JSON.stringify({
            tugasId: selected._id,
            lampiran,
            catatan,
          }),
        }
      );

      const result = await response.json();

      if (!response.ok) {
        throw new Error(
          result.message || "Gagal mengumpulkan tugas"
        );
      }

      const daftarTerbaru = await getTugas();

      if (daftarTerbaru) {
        const tugasTerbaru = daftarTerbaru.find(
          (item) => item._id === selected._id
        );

        if (tugasTerbaru) {
          setSelected(tugasTerbaru);
          setCatatan(
            tugasTerbaru.pengumpulanSaya?.catatan || ""
          );
        }
      }

      setFile(null);
      setSuccess("Tugas berhasil dikumpulkan!");
    } catch (err: any) {
      setError(
        err.message ||
          "Terjadi kesalahan saat mengumpulkan tugas"
      );
    } finally {
      setUploading(false);
      setSubmitting(false);
    }
  }

  const pengumpulan = selected?.pengumpulanSaya;
  const sudahDinilai = pengumpulan?.status === "DINILAI";

  const namaMurid = data?.siswa?.nama || "Murid";
  const kelasMurid = data?.siswa?.kelas || "-";

  const totalDikumpulkan = tugasList.filter(
    (t) =>
      t.pengumpulanSaya?.status === "DIKUMPULKAN" ||
      t.pengumpulanSaya?.status === "DINILAI"
  ).length;

  const totalBelumDikumpulkan = tugasList.filter(
    (t) =>
      !t.pengumpulanSaya ||
      t.pengumpulanSaya.status === "BELUM_DIKUMPULKAN"
  ).length;

  return (
    <div className="min-h-screen bg-[#f5f5f5] flex">

      {/* NOTIFIKASI BERHASIL */}
      {success && (
        <div className="fixed top-5 right-5 z-[200] w-[calc(100%-40px)] max-w-[360px] animate-in slide-in-from-top-3 fade-in duration-300">
          <div className="bg-white border border-green-100 shadow-xl rounded-xl p-4">
            <div className="flex items-start gap-3">
              <div className="w-10 h-10 rounded-full bg-green-100 flex items-center justify-center shrink-0">
                <CheckCircle
                  size={22}
                  className="text-green-600"
                />
              </div>

              <div className="flex-1 min-w-0">
                <h3 className="text-sm font-bold text-[#171044]">
                  Berhasil Dikumpulkan!
                </h3>

                <p className="text-xs text-gray-500 mt-1 leading-5">
                  Jawaban tugasmu sudah tersimpan. Kamu bisa
                  melihat kembali file dan catatan pengumpulan.
                </p>
              </div>

              <button
                type="button"
                onClick={() => setSuccess("")}
                className="text-gray-400 hover:text-gray-700"
              >
                <X size={17} />
              </button>
            </div>

            <div className="h-1 bg-green-100 rounded-full mt-3 overflow-hidden">
              <div className="h-full bg-green-500 rounded-full animate-[shrink_3.5s_linear_forwards]" />
            </div>
          </div>
        </div>
      )}

      {/* SIDEBAR - SAMA DENGAN DASHBOARD */}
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
            const active = item.link === "/murid/tugas";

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
              type="button"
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

        {/* HEADER - SAMA DENGAN DASHBOARD */}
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
                Tugas
              </h2>

              <p className="text-xs md:text-[13px] text-gray-400 mt-1">
                Lihat dan kumpulkan tugas pembelajaranmu.
              </p>
            </div>
          </div>

          {/* PROFIL MURID */}
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-full bg-[#E9B9E9] flex items-center justify-center text-[#3925ED] font-bold">
              {namaMurid.charAt(0).toUpperCase()}
            </div>

            <div className="hidden sm:block">
              <p className="text-sm font-bold text-[#171044]">
                {namaMurid}
              </p>

              <p className="text-xs text-gray-500">
                {kelasMurid}
              </p>
            </div>
          </div>
        </header>

        <main className="p-5 md:p-8">

          {/* PESAN ERROR */}
          {error && (
            <div className="bg-red-50 border border-red-100 text-red-700 p-3 text-xs mb-5 rounded-lg flex items-center gap-2">
              <AlertCircle size={16} />
              {error}
            </div>
          )}

          {/* DETAIL TUGAS */}
          {selected ? (
            <div>
              <button
                onClick={() => {
                  setSelected(null);
                  setError("");
                  setSuccess("");
                }}
                className="flex items-center gap-2 text-xs text-[#3925ed] font-semibold mb-5 hover:text-[#2818c9]"
              >
                <ArrowLeft size={16} />
                Kembali ke daftar tugas
              </button>

              <section className="bg-white p-5 md:p-7 rounded-xl shadow-sm border border-gray-100">
                <div className="flex flex-wrap justify-between gap-3 mb-6">
                  <div>
                    <p className="text-xs text-gray-400 mb-2">
                      Detail Tugas
                    </p>

                    <h2 className="text-xl font-bold text-[#171044]">
                      {selected.judul}
                    </h2>
                  </div>

                  <span
                    className={`h-fit px-3 py-2 rounded-full text-[10px] font-semibold ${statusStyle(
                      pengumpulan?.status
                    )}`}
                  >
                    {statusLabel(pengumpulan?.status)}
                  </span>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-4 mb-6">
                  <div className="bg-[#F0F1FF] p-4 rounded-lg">
                    <p className="text-[10px] text-gray-500">
                      Guru
                    </p>

                    <p className="text-sm font-semibold mt-1 text-[#171044]">
                      {selected.guru?.name ||
                        selected.guru ||
                        "-"}
                    </p>
                  </div>

                  <div className="bg-[#F0F1FF] p-4 rounded-lg">
                    <p className="text-[10px] text-gray-500">
                      Batas Pengumpulan
                    </p>

                    <p className="text-sm font-semibold mt-1 text-[#171044]">
                      {formatTanggal(selected.batasPengumpulan)}
                    </p>
                  </div>
                </div>

                {/* DESKRIPSI */}
                <div className="mb-6">
                  <h3 className="text-sm font-bold text-[#171044] mb-2">
                    Deskripsi Tugas
                  </h3>

                  <p className="text-xs text-gray-600 whitespace-pre-wrap leading-6">
                    {selected.deskripsi ||
                      "Tidak ada deskripsi tugas."}
                  </p>
                </div>

                {/* LAMPIRAN GURU */}
                {selected.lampiran && (
                  <div className="mb-6">
                    <h3 className="text-sm font-bold text-[#171044] mb-3">
                      Lampiran dari Guru
                    </h3>

                    <a
                      href={selected.lampiran.url}
                      target="_blank"
                      rel="noreferrer"
                      className="flex items-center justify-between gap-3 bg-[#F0F1FF] border border-[#e5e2ff] p-3 rounded-lg hover:bg-[#e9eaff] transition"
                    >
                      <div className="flex items-center gap-3 min-w-0">
                        <FileText
                          size={21}
                          className="text-[#3925ed] shrink-0"
                        />

                        <div className="min-w-0">
                          <p className="text-xs font-semibold truncate">
                            {selected.lampiran.nama}
                          </p>

                          <p className="text-[10px] text-gray-400">
                            {formatUkuran(selected.lampiran.ukuran)}
                          </p>
                        </div>
                      </div>

                      <Download
                        size={17}
                        className="text-[#3925ed] shrink-0"
                      />
                    </a>
                  </div>
                )}

                {/* PENGUMPULAN JAWABAN */}
                <div className="border-t border-gray-100 pt-6">
                  <h3 className="text-sm font-bold text-[#171044] mb-4">
                    Pengumpulan Jawaban
                  </h3>

                  {pengumpulan?.status === "DIKUMPULKAN" ||
                  pengumpulan?.status === "DINILAI" ? (
                    <div className="space-y-4">
                      <div className="bg-green-50 border border-green-100 p-4 rounded-lg">
                        <div className="flex items-center gap-2 mb-3">
                          <CheckCircle
                            size={17}
                            className="text-green-600"
                          />

                          <p className="text-xs font-semibold text-green-700">
                            Jawaban Berhasil Dikumpulkan
                          </p>
                        </div>

                        {pengumpulan.lampiran && (
                          <a
                            href={pengumpulan.lampiran.url}
                            target="_blank"
                            rel="noreferrer"
                            className="flex items-center justify-between gap-3 bg-white p-3 rounded-lg border border-green-100"
                          >
                            <div className="flex items-center gap-3 min-w-0">
                              <FileText
                                size={21}
                                className="text-[#3925ed] shrink-0"
                              />

                              <div className="min-w-0">
                                <p className="text-xs font-semibold text-[#171044] truncate">
                                  {pengumpulan.lampiran.nama}
                                </p>

                                <p className="text-[10px] text-gray-400">
                                  {formatUkuran(
                                    pengumpulan.lampiran.ukuran
                                  )}
                                </p>
                              </div>
                            </div>

                            <Download
                              size={17}
                              className="text-[#3925ed] shrink-0"
                            />
                          </a>
                        )}

                        {pengumpulan.catatan?.trim() && (
                          <div className="mt-3 bg-white border border-[#e5e2ff] p-3 rounded-lg">
                            <div className="flex items-center gap-2 mb-2">
                              <MessageSquareText
                                size={15}
                                className="text-[#3925ed]"
                              />

                              <p className="text-xs font-semibold text-[#171044]">
                                Catatan Pengumpulan
                              </p>
                            </div>

                            <p className="text-xs text-gray-600 whitespace-pre-wrap leading-5">
                              {pengumpulan.catatan}
                            </p>
                          </div>
                        )}

                        <p className="text-[10px] text-gray-500 mt-3">
                          Dikumpulkan:{" "}
                          {formatTanggal(
                            pengumpulan.dikumpulkanPada
                          )}
                        </p>
                      </div>

                      {/* HASIL PENILAIAN */}
                      {sudahDinilai && (
                        <div className="bg-[#F0F1FF] border border-[#e5e2ff] p-5 rounded-lg">
                          <h4 className="text-sm font-bold text-[#171044] mb-3">
                            Hasil Penilaian
                          </h4>

                          <p className="text-xs text-gray-600">
                            Nilai
                          </p>

                          <p className="text-3xl font-bold text-[#3925ed] my-2">
                            {pengumpulan.nilai ?? "-"}
                          </p>

                          <div className="border-t border-[#dedbff] pt-3 mt-3">
                            <p className="text-xs font-semibold text-[#171044] mb-1">
                              Komentar Guru
                            </p>

                            <p className="text-xs text-gray-600 whitespace-pre-wrap">
                              {pengumpulan.komentarGuru ||
                                "Tidak ada komentar."}
                            </p>
                          </div>
                        </div>
                      )}
                    </div>
                  ) : new Date(selected.batasPengumpulan).getTime() <
                    Date.now() ? (
                    <div className="bg-orange-50 border border-orange-100 text-orange-700 p-4 rounded-lg text-xs">
                      Batas pengumpulan tugas sudah berakhir.
                      Kamu tidak dapat mengumpulkan tugas ini.
                    </div>
                  ) : (
                    <div className="space-y-4">
                      {/* UPLOAD FILE */}
                      <div>
                        <label className="block text-xs font-semibold text-gray-700 mb-2">
                          Upload File Jawaban
                        </label>

                        <label className="flex flex-col items-center justify-center border-2 border-dashed border-[#c7c2f8] bg-[#F8F8FF] rounded-xl p-6 cursor-pointer hover:bg-[#F0F1FF] transition">
                          <Upload
                            size={25}
                            className="text-[#3925ed] mb-2"
                          />

                          <span className="text-xs font-semibold text-[#171044] text-center break-all">
                            {file
                              ? file.name
                              : "Pilih file jawaban"}
                          </span>

                          <span className="text-[10px] text-gray-400 mt-2 text-center">
                            PDF, DOC, DOCX, JPG, PNG, PPT, XLS (maks. 10 MB)
                          </span>

                          <input
                            type="file"
                            accept=".pdf,.doc,.docx,.jpg,.jpeg,.png,.ppt,.pptx,.xls,.xlsx"
                            className="hidden"
                            onChange={(e) => {
                              setFile(
                                e.target.files?.[0] || null
                              );
                              setError("");
                            }}
                          />
                        </label>
                      </div>

                      {/* CATATAN */}
                      <div>
                        <label className="block text-xs font-semibold text-gray-700 mb-2">
                          Catatan (Opsional)
                        </label>

                        <textarea
                          value={catatan}
                          onChange={(e) =>
                            setCatatan(e.target.value)
                          }
                          rows={4}
                          placeholder="Tambahkan catatan untuk Guru..."
                          className="w-full border border-gray-200 rounded-lg p-3 text-xs outline-none focus:border-[#3925ed] resize-none"
                        />
                      </div>

                      <button
                        type="button"
                        onClick={handleSubmit}
                        disabled={
                          submitting || uploading || !file
                        }
                        className="bg-[#3925ed] hover:bg-[#2818c9] disabled:opacity-50 text-white text-xs font-semibold px-6 py-3 rounded-lg flex items-center gap-2 transition"
                      >
                        <Upload size={15} />

                        {uploading
                          ? "Mengunggah file..."
                          : submitting
                          ? "Mengumpulkan..."
                          : "Kumpulkan Tugas"}
                      </button>
                    </div>
                  )}
                </div>
              </section>
            </div>
          ) : (
            <>
              {/* STATISTIK TUGAS */}
              <section className="grid grid-cols-2 lg:grid-cols-3 gap-3 mb-6">
                <div className="bg-[#dfa9e9] p-4 rounded-lg shadow-sm min-h-[85px]">
                  <div className="flex items-center justify-between gap-2">
                    <div>
                      <p className="text-[10px] text-[#171044]">
                        Total Tugas
                      </p>

                      <p className="text-2xl font-bold text-[#171044] mt-1">
                        {loading ? "..." : tugasList.length}
                      </p>
                    </div>

                    <div className="w-9 h-9 bg-white/50 rounded-lg flex items-center justify-center">
                      <FileText
                        size={19}
                        className="text-[#171044]"
                      />
                    </div>
                  </div>
                </div>

                <div className="bg-[#aebcfb] p-4 rounded-lg shadow-sm min-h-[85px]">
                  <div className="flex items-center justify-between gap-2">
                    <div>
                      <p className="text-[10px] text-[#171044]">
                        Sudah Dikumpulkan
                      </p>

                      <p className="text-2xl font-bold text-[#171044] mt-1">
                        {loading ? "..." : totalDikumpulkan}
                      </p>
                    </div>

                    <div className="w-9 h-9 bg-white/50 rounded-lg flex items-center justify-center">
                      <CheckCircle
                        size={19}
                        className="text-[#171044]"
                      />
                    </div>
                  </div>
                </div>

                <div className="bg-[#dfa9e9] p-4 rounded-lg shadow-sm min-h-[85px] col-span-2 lg:col-span-1">
                  <div className="flex items-center justify-between gap-2">
                    <div>
                      <p className="text-[10px] text-[#171044]">
                        Belum Dikumpulkan
                      </p>

                      <p className="text-2xl font-bold text-[#171044] mt-1">
                        {loading ? "..." : totalBelumDikumpulkan}
                      </p>
                    </div>

                    <div className="w-9 h-9 bg-white/50 rounded-lg flex items-center justify-center">
                      <Clock
                        size={19}
                        className="text-[#171044]"
                      />
                    </div>
                  </div>
                </div>
              </section>

              {/* DAFTAR TUGAS */}
              <section>
                <div className="mb-4">
                  <h2 className="text-base font-bold text-[#171044]">
                    Daftar Tugas
                  </h2>

                  <p className="text-[10px] text-gray-400 mt-1">
                    Tugas yang diberikan Guru untuk kelasmu.
                  </p>
                </div>

                {loading ? (
                  <div className="bg-white p-10 text-center rounded-xl shadow-sm">
                    <p className="text-xs text-gray-400">
                      Memuat daftar tugas...
                    </p>
                  </div>
                ) : tugasList.length === 0 ? (
                  <div className="bg-white p-10 text-center rounded-xl shadow-sm border border-gray-100">
                    <div className="w-14 h-14 rounded-full bg-[#F0F1FF] flex items-center justify-center mx-auto mb-3">
                      <FileText
                        size={27}
                        className="text-[#3925ed]"
                      />
                    </div>

                    <p className="text-sm font-semibold text-[#171044]">
                      Belum Ada Tugas
                    </p>

                    <p className="text-xs text-gray-400 mt-2">
                      Belum ada tugas aktif yang diberikan untuk kelasmu.
                    </p>
                  </div>
                ) : (
                  <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-5">
                    {tugasList.map((item) => (
                      <div
                        key={item._id}
                        className="bg-white rounded-xl shadow-sm border border-gray-100 p-5 hover:shadow-md transition flex flex-col"
                      >
                        <div className="flex justify-between items-start gap-2 mb-4">
                          <div className="w-10 h-10 rounded-lg bg-[#F0F1FF] flex items-center justify-center">
                            <FileText
                              size={20}
                              className="text-[#3925ed]"
                            />
                          </div>

                          <span
                            className={`px-2 py-1 rounded-full text-[9px] font-semibold ${statusStyle(
                              item.pengumpulanSaya?.status
                            )}`}
                          >
                            {statusLabel(
                              item.pengumpulanSaya?.status
                            )}
                          </span>
                        </div>

                        <h3 className="text-sm font-bold text-[#171044] mb-2">
                          {item.judul}
                        </h3>

                        <p className="text-[10px] text-gray-500 line-clamp-2 min-h-[30px] leading-5">
                          {item.deskripsi ||
                            "Tidak ada deskripsi."}
                        </p>

                        <div className="border-t border-gray-100 mt-4 pt-3 space-y-3 flex-1">
                          <p className="text-[10px] text-gray-500">
                            Guru:{" "}
                            <span className="font-semibold text-[#171044]">
                              {item.guru?.name ||
                                item.guru ||
                                "-"}
                            </span>
                          </p>

                          <div className="flex items-center gap-2 text-[10px] text-gray-500">
                            <Clock
                              size={13}
                              className="text-[#3925ed]"
                            />

                            {formatTanggal(
                              item.batasPengumpulan
                            )}
                          </div>

                          {item.lampiran && (
                            <div className="flex items-center gap-2 text-[10px] text-[#3925ed]">
                              <Paperclip size={13} />
                              Ada lampiran dari Guru
                            </div>
                          )}
                        </div>

                        <button
                          onClick={() => bukaTugas(item)}
                          className="w-full mt-5 bg-[#3925ed] hover:bg-[#2818c9] text-white text-[10px] font-semibold py-3 rounded-lg transition"
                        >
                          Lihat Detail Tugas
                        </button>
                      </div>
                    ))}
                  </div>
                )}
              </section>
            </>
          )}
        </main>
      </div>
    </div>
  );
}
