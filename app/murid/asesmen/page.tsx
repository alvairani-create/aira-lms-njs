
"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import {
  Menu,
  ClipboardList,
  Clock,
  CalendarDays,
  FileText,
  ArrowLeft,
  CheckCircle2,
  BookOpen,
  LayoutDashboard,
} from "lucide-react";

type Asesmen = {
  _id: string;
  judul: string;
  deskripsi: string;
  guru: string;
  durasi: number;
  batasWaktu: string;
  jumlahSoal: number;
  status: string;
  statusMurid: string;
  nilaiAkhir: number | null;
  tersedia: boolean;
  dikumpulkanPada?: string | null;
};

type Soal = {
  _id: string;
  pertanyaan: string;
  tipe: "PILIHAN_GANDA" | "ESAI";
  poin: number;
  pilihan: { teks: string }[];
};

type Jawaban = {
  soalId: string;
  jawabanPilihan: number | null;
  jawabanEsai: string;
};

export default function AsesmenMuridPage() {
  const router = useRouter();

  const [asesmen, setAsesmen] = useState<Asesmen[]>([]);
  const [profil, setProfil] = useState<any>({});
  const [detail, setDetail] = useState<any>(null);
  const [soal, setSoal] = useState<Soal[]>([]);
  const [jawaban, setJawaban] = useState<Jawaban[]>([]);

  const [loading, setLoading] = useState(true);
  const [loadingDetail, setLoadingDetail] = useState(false);
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [error, setError] = useState("");
  const [pesan, setPesan] = useState("");
  const [sedangMengerjakan, setSedangMengerjakan] = useState(false);
  const [mengumpulkan, setMengumpulkan] = useState(false);

  // MENU SIDEBAR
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

  async function loadData() {
    try {
      setLoading(true);
      setError("");

      const [resAsesmen, resDashboard] = await Promise.all([
        fetch("/api/murid/asesmen", {
          credentials: "include",
          cache: "no-store",
        }),
        fetch("/api/murid/dashboard", {
          credentials: "include",
          cache: "no-store",
        }),
      ]);

      const dataAsesmen = await resAsesmen.json();
      const dataDashboard = await resDashboard.json();

      if (resAsesmen.status === 401 || resDashboard.status === 401) {
        router.push("/login");
        return;
      }

      if (!resAsesmen.ok) {
        throw new Error(
          dataAsesmen.message || "Gagal mengambil daftar asesmen."
        );
      }

      if (!resDashboard.ok) {
        throw new Error(
          dataDashboard.message || "Gagal mengambil profil murid."
        );
      }

      setAsesmen(dataAsesmen.asesmen || []);
      setProfil(dataDashboard.siswa || {});
    } catch (err: any) {
      setError(err.message || "Terjadi kesalahan.");
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    loadData();
  }, []);

  function formatTanggal(tanggal: string) {
    if (!tanggal) return "-";

    return new Date(tanggal).toLocaleString("id-ID", {
      day: "2-digit",
      month: "long",
      year: "numeric",
      hour: "2-digit",
      minute: "2-digit",
    });
  }

  // Mengecek apakah deadline asesmen sudah lewat.
  function deadlineLewat(item: Asesmen) {
    if (!item.batasWaktu) return false;

    const deadline = new Date(item.batasWaktu).getTime();

    return Number.isFinite(deadline) && Date.now() > deadline;
  }

  // Asesmen yang sudah dikumpulkan atau deadline-nya lewat
  // otomatis masuk ke riwayat.
  function masukRiwayat(item: Asesmen) {
    return (
      item.statusMurid === "DIKUMPULKAN" ||
      item.statusMurid === "DINILAI" ||
      item.statusMurid === "KADALUWARSA" ||
      deadlineLewat(item)
    );
  }

  function labelStatus(status: string) {
    switch (status) {
      case "MENGERJAKAN":
        return "Sedang Dikerjakan";
      case "DIKUMPULKAN":
        return "Menunggu Penilaian";
      case "DINILAI":
        return "Sudah Dikumpulkan";
      case "KADALUWARSA":
        return "Waktu Habis";
      case "TIDAK_AKTIF":
        return "Tidak Aktif";
      default:
        return "Belum Dikerjakan";
    }
  }

  function warnaStatus(status: string) {
    switch (status) {
      case "MENGERJAKAN":
        return "bg-blue-100 text-blue-700";
      case "DIKUMPULKAN":
        return "bg-yellow-100 text-yellow-700";
      case "DINILAI":
        return "bg-green-100 text-green-700";
      case "KADALUWARSA":
        return "bg-red-100 text-red-700";
      case "TIDAK_AKTIF":
        return "bg-gray-100 text-gray-600";
      default:
        return "bg-gray-100 text-gray-600";
    }
  }

  function statusTampilan(item: Asesmen) {
    if (
      deadlineLewat(item) &&
      item.statusMurid !== "DIKUMPULKAN" &&
      item.statusMurid !== "DINILAI"
    ) {
      return "TIDAK_AKTIF";
    }

    return item.statusMurid;
  }

  async function bukaDetail(item: Asesmen) {
    try {
      setLoadingDetail(true);
      setError("");
      setPesan("");

      const response = await fetch(
        `/api/murid/asesmen/${item._id}`,
        {
          credentials: "include",
          cache: "no-store",
        }
      );

      const result = await response.json();

      if (response.status === 401) {
        router.push("/login");
        return;
      }

      if (!response.ok) {
        throw new Error(result.message || "Gagal membuka asesmen.");
      }

      setDetail(result);
      setSoal(result.soal || []);

      if (result.pengumpulan?.status === "MENGERJAKAN") {
        const jawabanTersimpan = result.pengumpulan.jawaban || [];

        setJawaban(
          result.soal.map((item: Soal) => {
            const tersimpan = jawabanTersimpan.find(
              (j: any) => String(j.soalId) === String(item._id)
            );

            return {
              soalId: item._id,
              jawabanPilihan: tersimpan?.jawabanPilihan ?? null,
              jawabanEsai: tersimpan?.jawabanEsai ?? "",
            };
          })
        );
      } else {
        setJawaban(
          (result.soal || []).map((item: Soal) => ({
            soalId: item._id,
            jawabanPilihan: null,
            jawabanEsai: "",
          }))
        );
      }

      setSedangMengerjakan(
        result.pengumpulan?.status === "MENGERJAKAN"
      );
    } catch (err: any) {
      setError(err.message || "Gagal membuka asesmen.");
    } finally {
      setLoadingDetail(false);
    }
  }

  async function mulaiAsesmen() {
    if (!detail?.asesmen?._id) return;

    const batasWaktu = new Date(
      detail.asesmen.batasWaktu
    ).getTime();

    if (
      detail.asesmen.status !== "AKTIF" ||
      (Number.isFinite(batasWaktu) && Date.now() > batasWaktu)
    ) {
      setError("Asesmen sudah tidak aktif dan tidak bisa dikerjakan.");
      return;
    }

    try {
      setError("");
      setPesan("");

      const response = await fetch(
        `/api/murid/asesmen/${detail.asesmen._id}`,
        {
          method: "POST",
          credentials: "include",
        }
      );

      const result = await response.json();

      if (!response.ok && response.status !== 409) {
        throw new Error(result.message || "Gagal memulai asesmen.");
      }

      await bukaDetail({
        _id: detail.asesmen._id,
      } as Asesmen);

      setSedangMengerjakan(true);
      await loadData();
    } catch (err: any) {
      setError(err.message || "Gagal memulai asesmen.");
    }
  }

  function ubahJawabanPilihan(soalId: string, index: number) {
    setJawaban((sebelumnya) =>
      sebelumnya.map((item) =>
        item.soalId === soalId
          ? { ...item, jawabanPilihan: index }
          : item
      )
    );
  }

  function ubahJawabanEsai(soalId: string, teks: string) {
    setJawaban((sebelumnya) =>
      sebelumnya.map((item) =>
        item.soalId === soalId
          ? { ...item, jawabanEsai: teks }
          : item
      )
    );
  }

  async function kumpulkanJawaban() {
    if (!detail?.asesmen?._id) return;

    const yakin = window.confirm(
      "Apakah kamu yakin ingin mengumpulkan jawaban? Jawaban tidak dapat diubah setelah dikumpulkan."
    );

    if (!yakin) return;

    try {
      setMengumpulkan(true);
      setError("");

      const response = await fetch(
        `/api/murid/asesmen/${detail.asesmen._id}`,
        {
          method: "PATCH",
          credentials: "include",
          headers: {
            "Content-Type": "application/json",
          },
          body: JSON.stringify({ jawaban }),
        }
      );

      const result = await response.json();

      if (!response.ok) {
        throw new Error(
          result.message || "Gagal mengumpulkan jawaban."
        );
      }

      setPesan(result.message);
      setSedangMengerjakan(false);

      await loadData();

      await bukaDetail({
        _id: detail.asesmen._id,
      } as Asesmen);
    } catch (err: any) {
      setError(err.message || "Gagal mengumpulkan jawaban.");
    } finally {
      setMengumpulkan(false);
    }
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

  const daftarAktif = asesmen.filter(
    (item) =>
      !masukRiwayat(item) &&
      (item.statusMurid === "BELUM_DIKERJAKAN" ||
        item.statusMurid === "MENGERJAKAN")
  );

  const daftarRiwayat = asesmen.filter((item) =>
    masukRiwayat(item)
  );

  const pengumpulan = detail?.pengumpulan;

  const sudahDikumpulkan =
    pengumpulan && pengumpulan.status !== "MENGERJAKAN";

  const detailDeadlineLewat =
    detail?.asesmen?.batasWaktu &&
    Date.now() >
      new Date(detail.asesmen.batasWaktu).getTime();

  const detailTidakAktif =
    detail?.asesmen?.status !== "AKTIF" ||
    detailDeadlineLewat;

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
            const active = item.link === "/murid/asesmen";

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
          onClick={() => setSidebarOpen(false)}
          className="fixed inset-0 z-[100] bg-black/40 lg:hidden"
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
                Asesmen
              </h2>

              <p className="text-xs md:text-[13px] text-gray-400 mt-1">
                Lihat dan kerjakan asesmen pembelajaranmu.
              </p>
            </div>
          </div>

          {/* PROFIL MURID */}
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-full bg-[#E9B9E9] flex items-center justify-center text-[#3925ED] font-bold">
              {profil.nama
                ? profil.nama.charAt(0).toUpperCase()
                : "M"}
            </div>

            <div className="hidden sm:block">
              <p className="text-sm font-bold text-[#171044]">
                {loading ? "Memuat..." : profil.nama || "Murid"}
              </p>

              <p className="text-xs text-gray-500">
                {profil.kelas || "Murid"}
              </p>
            </div>
          </div>
        </header>

        <main className="p-5 md:p-8">
          {/* ERROR DAN PESAN */}
          {error && (
            <div className="bg-red-100 text-red-700 p-3 text-xs mb-5 rounded">
              {error}
            </div>
          )}

          {pesan && (
            <div className="bg-green-100 text-green-700 p-3 text-xs mb-5 rounded">
              {pesan}
            </div>
          )}

          {/* DETAIL ASESMEN */}
          {detail ? (
            <section>
              <button
                onClick={() => {
                  setDetail(null);
                  setSoal([]);
                  setJawaban([]);
                  setError("");
                  setPesan("");
                  setSedangMengerjakan(false);
                }}
                className="flex items-center gap-2 text-xs text-[#3925ed] font-semibold mb-5"
              >
                <ArrowLeft size={16} />
                Kembali ke daftar asesmen
              </button>

              <div className="bg-[#aebcfb] p-4 md:p-5 mb-5">
                <div className="flex flex-wrap justify-between items-start gap-2">
                  <h2 className="font-bold text-base text-[#171044]">
                    {detail.asesmen.judul}
                  </h2>

                  {detailTidakAktif && (
                    <span className="text-[9px] px-2 py-1 bg-gray-100 text-gray-600">
                      Tidak Aktif
                    </span>
                  )}
                </div>

                <p className="text-xs mt-2 text-gray-800">
                  {detail.asesmen.deskripsi ||
                    "Tidak ada deskripsi asesmen."}
                </p>

                <div className="grid grid-cols-2 md:grid-cols-4 gap-3 mt-4">
                  <div className="bg-white/70 p-3">
                    <p className="text-[10px] text-gray-600">Guru</p>
                    <p className="text-xs font-bold mt-1">
                      {detail.asesmen.guru}
                    </p>
                  </div>

                  <div className="bg-white/70 p-3">
                    <p className="text-[10px] text-gray-600">
                      Jumlah Soal
                    </p>
                    <p className="text-xs font-bold mt-1">
                      {detail.asesmen.jumlahSoal} soal
                    </p>
                  </div>

                  <div className="bg-white/70 p-3">
                    <p className="text-[10px] text-gray-600">Durasi</p>
                    <p className="text-xs font-bold mt-1">
                      {detail.asesmen.durasi} menit
                    </p>
                  </div>

                  <div className="bg-white/70 p-3">
                    <p className="text-[10px] text-gray-600">
                      Batas Waktu
                    </p>
                    <p className="text-xs font-bold mt-1">
                      {formatTanggal(detail.asesmen.batasWaktu)}
                    </p>
                  </div>
                </div>

                {detail.asesmen.lampiran && (
                  <a
                    href={detail.asesmen.lampiran.url}
                    target="_blank"
                    rel="noreferrer"
                    className="inline-flex items-center gap-2 bg-white/70 p-3 mt-3 text-xs text-[#3925ed] font-semibold"
                  >
                    <FileText size={16} />
                    {detail.asesmen.lampiran.nama}
                  </a>
                )}
              </div>

              {/* STATUS PENGUMPULAN */}
              {sudahDikumpulkan ? (
                <div className="bg-[#aebcfb] p-5">
                  <div className="bg-white/70 p-5 text-center">
                    <CheckCircle2
                      size={35}
                      className="mx-auto text-[#3925ed] mb-3"
                    />

                    <h3 className="font-bold text-sm">
                      Jawaban sudah dikumpulkan
                    </h3>

                    <p className="text-xs text-gray-600 mt-2">
                      Status: {labelStatus(pengumpulan.status)}
                    </p>

                    <p className="text-xs text-gray-600 mt-2">
                      Terima kasih, jawaban asesmenmu sudah tersimpan.
                    </p>
                  </div>
                </div>
              ) : detailTidakAktif || !detail.bolehMengerjakan ? (
                <div className="bg-[#aebcfb] p-5">
                  <div className="bg-white/70 p-5 text-center">
                    <Clock
                      size={32}
                      className="mx-auto text-gray-500 mb-3"
                    />

                    <h3 className="font-bold text-sm">
                      Asesmen tidak tersedia
                    </h3>

                    <p className="text-xs text-gray-600 mt-2">
                      Batas waktu sudah berakhir atau asesmen sudah tidak aktif.
                    </p>
                  </div>
                </div>
              ) : !sedangMengerjakan ? (
                <div className="bg-[#aebcfb] p-5">
                  <div className="bg-white/70 p-5">
                    <h3 className="font-bold text-sm">
                      Petunjuk Pengerjaan
                    </h3>

                    <ul className="text-xs text-gray-700 list-disc pl-5 mt-3 space-y-2">
                      <li>Pastikan membaca setiap soal dengan teliti.</li>
                      <li>Perhatikan durasi dan batas waktu asesmen.</li>
                      <li>Periksa kembali jawaban sebelum dikumpulkan.</li>
                      <li>Setelah dikumpulkan, jawaban tidak dapat diubah.</li>
                    </ul>

                    <button
                      onClick={mulaiAsesmen}
                      className="mt-5 bg-[#3925ed] text-white text-xs px-5 py-3"
                    >
                      Mulai Asesmen
                    </button>
                  </div>
                </div>
              ) : (
                <div className="space-y-4">
                  <div className="bg-[#aebcfb] p-4 flex flex-wrap items-center justify-between gap-3">
                    <div>
                      <h3 className="font-bold text-sm">
                        Lembar Pengerjaan
                      </h3>
                      <p className="text-[10px] text-gray-700 mt-1">
                        Jawab semua soal sebelum mengumpulkan.
                      </p>
                    </div>

                    <div className="bg-white/70 px-4 py-2">
                      <p className="text-[10px] text-gray-600">Durasi</p>
                      <p className="text-sm font-bold">
                        {detail.asesmen.durasi} menit
                      </p>
                    </div>
                  </div>

                  {soal.map((item, index) => {
                    const jawabanItem = jawaban.find(
                      (j) => j.soalId === item._id
                    );

                    return (
                      <div
                        key={item._id}
                        className="bg-[#aebcfb] p-4 md:p-5"
                      >
                        <div className="bg-white/70 p-4">
                          <div className="flex justify-between gap-3 mb-4">
                            <h3 className="font-bold text-xs">
                              Soal {index + 1}
                            </h3>

                            <span className="text-[10px] text-gray-600">
                              {item.poin} poin
                            </span>
                          </div>

                          <p className="text-sm font-medium leading-6 whitespace-pre-wrap">
                            {item.pertanyaan}
                          </p>

                          {item.tipe === "PILIHAN_GANDA" ? (
                            <div className="mt-4 space-y-2">
                              {item.pilihan.map((pilihan, pilihanIndex) => (
                                <label
                                  key={pilihanIndex}
                                  className={`flex items-start gap-3 p-3 cursor-pointer border ${
                                    jawabanItem?.jawabanPilihan === pilihanIndex
                                      ? "border-[#3925ed] bg-[#3925ed]/10"
                                      : "border-gray-200 bg-white/60"
                                  }`}
                                >
                                  <input
                                    type="radio"
                                    name={`soal-${item._id}`}
                                    checked={
                                      jawabanItem?.jawabanPilihan === pilihanIndex
                                    }
                                    onChange={() =>
                                      ubahJawabanPilihan(
                                        item._id,
                                        pilihanIndex
                                      )
                                    }
                                    className="mt-0.5 accent-[#3925ed]"
                                  />

                                  <span className="text-xs">
                                    <strong className="mr-2">
                                      {String.fromCharCode(65 + pilihanIndex)}.
                                    </strong>
                                    {pilihan.teks}
                                  </span>
                                </label>
                              ))}
                            </div>
                          ) : (
                            <textarea
                              value={jawabanItem?.jawabanEsai || ""}
                              onChange={(e) =>
                                ubahJawabanEsai(item._id, e.target.value)
                              }
                              rows={5}
                              placeholder="Tulis jawabanmu di sini..."
                              className="w-full mt-4 p-3 text-xs border border-gray-300 bg-white/80 outline-none focus:border-[#3925ed] resize-y"
                            />
                          )}
                        </div>
                      </div>
                    );
                  })}

                  <div className="bg-[#aebcfb] p-4 flex flex-col sm:flex-row justify-between items-center gap-3">
                    <p className="text-xs text-gray-800">
                      {jawaban.filter(
                        (item) =>
                          item.jawabanPilihan !== null ||
                          item.jawabanEsai.trim() !== ""
                      ).length}{" "}
                      dari {soal.length} soal sudah dijawab.
                    </p>

                    <button
                      onClick={kumpulkanJawaban}
                      disabled={mengumpulkan || soal.length === 0}
                      className="bg-[#3925ed] text-white text-xs px-6 py-3 disabled:opacity-50"
                    >
                      {mengumpulkan
                        ? "Mengumpulkan..."
                        : "Kumpulkan Jawaban"}
                    </button>
                  </div>
                </div>
              )}
            </section>
          ) : (
            <>
              {/* INFORMASI ASESMEN */}
              <section className="bg-[#aebcfb] p-4 min-h-[100px] mb-5">
                <h2 className="font-bold text-sm mb-3">
                  Informasi Asesmen
                </h2>

                <div className="grid grid-cols-2 md:grid-cols-3 gap-3">
                  <div className="bg-white/70 p-3">
                    <p className="text-[10px] text-gray-600">
                      Total Asesmen
                    </p>
                    <p className="text-lg font-bold mt-1">
                      {loading ? "..." : asesmen.length}
                    </p>
                  </div>

                  <div className="bg-white/70 p-3">
                    <p className="text-[10px] text-gray-600">
                      Belum Dikerjakan
                    </p>
                    <p className="text-lg font-bold mt-1">
                      {loading
                        ? "..."
                        : daftarAktif.filter(
                            (item) =>
                              item.statusMurid === "BELUM_DIKERJAKAN"
                          ).length}
                    </p>
                  </div>
                </div>
              </section>

              {/* DAFTAR ASESMEN AKTIF */}
              <section className="mb-6">
                <div className="flex items-center gap-2 mb-4">
                  <ClipboardList
                    size={18}
                    className="text-[#3925ed]"
                  />
                  <h2 className="font-bold text-sm text-[#171044]">
                    Asesmen Aktif
                  </h2>
                </div>

                {loading ? (
                  <div className="bg-[#aebcfb] p-5 text-xs">
                    Memuat data asesmen...
                  </div>
                ) : daftarAktif.length === 0 ? (
                  <div className="bg-[#aebcfb] p-6 text-center">
                    <BookOpen
                      size={30}
                      className="mx-auto text-[#3925ed] mb-3"
                    />
                    <p className="text-xs font-semibold">
                      Tidak ada asesmen aktif saat ini.
                    </p>
                  </div>
                ) : (
                  <div className="grid grid-cols-1 xl:grid-cols-2 gap-5">
                    {daftarAktif.map((item) => (
                      <div
                        key={item._id}
                        className="bg-[#aebcfb] p-4"
                      >
                        <div className="bg-white/70 p-4">
                          <div className="flex justify-between items-start gap-3">
                            <div>
                              <h3 className="font-bold text-sm text-[#171044]">
                                {item.judul}
                              </h3>
                              <p className="text-[10px] text-gray-600 mt-1">
                                Guru: {item.guru}
                              </p>
                            </div>

                            <span
                              className={`text-[9px] px-2 py-1 whitespace-nowrap ${warnaStatus(
                                statusTampilan(item)
                              )}`}
                            >
                              {labelStatus(statusTampilan(item))}
                            </span>
                          </div>

                          <p className="text-xs text-gray-700 mt-3 line-clamp-2">
                            {item.deskripsi || "Tidak ada deskripsi."}
                          </p>

                          <div className="grid grid-cols-2 gap-3 mt-4">
                            <div className="flex items-center gap-2">
                              <FileText
                                size={14}
                                className="text-[#3925ed]"
                              />
                              <span className="text-[10px]">
                                {item.jumlahSoal} soal
                              </span>
                            </div>

                            <div className="flex items-center gap-2">
                              <Clock
                                size={14}
                                className="text-[#3925ed]"
                              />
                              <span className="text-[10px]">
                                {item.durasi} menit
                              </span>
                            </div>

                            <div className="flex items-center gap-2 col-span-2">
                              <CalendarDays
                                size={14}
                                className="text-[#3925ed]"
                              />
                              <span className="text-[10px]">
                                {formatTanggal(item.batasWaktu)}
                              </span>
                            </div>
                          </div>

                          <button
                            onClick={() => bukaDetail(item)}
                            disabled={loadingDetail}
                            className="mt-4 w-full bg-[#3925ed] text-white text-[10px] px-4 py-3 disabled:opacity-50"
                          >
                            {item.statusMurid === "MENGERJAKAN"
                              ? "Lanjutkan Asesmen"
                              : "Lihat Detail"}
                          </button>
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </section>

              {/* RIWAYAT ASESMEN */}
              <section>
                <div className="flex items-center gap-2 mb-4">
                  <Clock
                    size={18}
                    className="text-[#3925ed]"
                  />
                  <h2 className="font-bold text-sm text-[#171044]">
                    Riwayat Asesmen
                  </h2>
                </div>

                {loading ? (
                  <div className="bg-[#aebcfb] p-5 text-xs">
                    Memuat riwayat asesmen...
                  </div>
                ) : daftarRiwayat.length === 0 ? (
                  <div className="bg-[#aebcfb] p-5 text-center">
                    <p className="text-xs text-gray-600">
                      Belum ada riwayat asesmen.
                    </p>
                  </div>
                ) : (
                  <div className="grid grid-cols-1 xl:grid-cols-2 gap-5">
                    {daftarRiwayat.map((item) => (
                      <div
                        key={item._id}
                        className="bg-[#aebcfb] p-4"
                      >
                        <div className="bg-white/70 p-4">
                          <div className="flex justify-between items-start gap-3">
                            <div>
                              <h3 className="font-bold text-sm text-[#171044]">
                                {item.judul}
                              </h3>
                              <p className="text-[10px] text-gray-600 mt-1">
                                Guru: {item.guru}
                              </p>
                            </div>

                            <span
                              className={`text-[9px] px-2 py-1 whitespace-nowrap ${warnaStatus(
                                statusTampilan(item)
                              )}`}
                            >
                              {labelStatus(statusTampilan(item))}
                            </span>
                          </div>

                          <p className="text-xs text-gray-700 mt-3 line-clamp-2">
                            {item.deskripsi || "Tidak ada deskripsi."}
                          </p>

                          <div className="grid grid-cols-2 gap-3 mt-4">
                            <div className="flex items-center gap-2">
                              <FileText
                                size={14}
                                className="text-[#3925ed]"
                              />
                              <span className="text-[10px]">
                                {item.jumlahSoal} soal
                              </span>
                            </div>

                            <div className="flex items-center gap-2">
                              <Clock
                                size={14}
                                className="text-[#3925ed]"
                              />
                              <span className="text-[10px]">
                                {item.durasi} menit
                              </span>
                            </div>

                            <div className="flex items-center gap-2 col-span-2">
                              <CalendarDays
                                size={14}
                                className="text-[#3925ed]"
                              />
                              <span className="text-[10px]">
                                {formatTanggal(item.batasWaktu)}
                              </span>
                            </div>
                          </div>

                          <button
                            onClick={() => bukaDetail(item)}
                            disabled={loadingDetail}
                            className="mt-4 w-full bg-[#3925ed] text-white text-[10px] px-4 py-3 disabled:opacity-50"
                          >
                            Lihat Detail
                          </button>
                        </div>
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
