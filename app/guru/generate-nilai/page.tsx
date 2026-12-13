
"use client";

import { useEffect, useMemo, useState } from "react";
import {
  LayoutDashboard,
  Users,
  ClipboardCheck,
  BookOpen,
  FileText,
  GraduationCap,
  Menu,
  Scale,
  Calculator,
  Download,
  AlertCircle,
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
};

type Siswa = {
  _id: string;
  nis: string;
  nama: string;
  kelas: string;
};

type Pengumpulan = {
  siswa: any;
  nilai?: number | null;
  nilaiAkhir?: number | null;
  status: string;
};

type ItemNilai = {
  _id: string;
  judul: string;
  kelas: any;
  pengumpulan: Pengumpulan[];
};

type NilaiSiswa = {
  siswa: Siswa;
  tugas: number | null;
  kuis: number | null;
  uts: string;
  uas: string;
};

const BOBOT = {
  tugas: 30,
  kuis: 40,
  uts: 15,
  uas: 15,
};

export default function GenerateNilaiPage() {
  const [guru, setGuru] = useState<Guru | null>(null);
  const [kelas, setKelas] = useState<Kelas[]>([]);
  const [siswa, setSiswa] = useState<Siswa[]>([]);
  const [tugas, setTugas] = useState<ItemNilai[]>([]);
  const [asesmen, setAsesmen] = useState<ItemNilai[]>([]);

  const [kelasId, setKelasId] = useState("");
  const [asesmenId, setAsesmenId] = useState("");

  const [nilaiManual, setNilaiManual] = useState<
    Record<string, { uts: string; uas: string }>
  >({});

  const [loading, setLoading] = useState(true);
  const [loadingData, setLoadingData] = useState(false);
  const [error, setError] = useState("");
  const [sidebarOpen, setSidebarOpen] = useState(false);

  const asesmenTerpilih = asesmen.find(
    (item) => item._id === asesmenId
  );

  // AMBIL DATA GURU DAN KELAS
  useEffect(() => {
    async function loadAwal() {
      try {
        setError("");

        const [guruResponse, kelasResponse] = await Promise.all([
          fetch("/api/guru/me"),
          fetch("/api/guru/generate-nilai"),
        ]);

        const guruData = await guruResponse.json();
        const kelasData = await kelasResponse.json();

        if (!guruResponse.ok) {
          throw new Error(
            guruData.message || "Gagal mengambil data Guru."
          );
        }

        if (!kelasResponse.ok) {
          throw new Error(
            kelasData.message || "Gagal mengambil data kelas."
          );
        }

        setGuru(guruData.guru);
        setKelas(kelasData.kelas || []);
      } catch (err) {
        setError(
          err instanceof Error ? err.message : "Terjadi kesalahan."
        );
      } finally {
        setLoading(false);
      }
    }

    loadAwal();
  }, []);

  // AMBIL DATA SESUAI KELAS
  useEffect(() => {
    if (!kelasId) {
      setSiswa([]);
      setTugas([]);
      setAsesmen([]);
      setAsesmenId("");
      setNilaiManual({});
      return;
    }

    async function loadDataKelas() {
      try {
        setLoadingData(true);
        setError("");
        setAsesmenId("");
        setNilaiManual({});

        const response = await fetch(
          `/api/guru/generate-nilai?kelasId=${encodeURIComponent(kelasId)}`
        );

        const data = await response.json();

        if (!response.ok) {
          throw new Error(
            data.message || "Gagal mengambil data kelas."
          );
        }

        setSiswa(data.siswa || []);
        setTugas(data.tugas || []);
        setAsesmen(data.asesmen || []);
      } catch (err) {
        setSiswa([]);
        setTugas([]);
        setAsesmen([]);

        setError(
          err instanceof Error ? err.message : "Gagal mengambil data."
        );
      } finally {
        setLoadingData(false);
      }
    }

    loadDataKelas();
  }, [kelasId]);

  // NAVIGASI SIDEBAR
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

  // LOGOUT
  async function handleLogout() {
    try {
      await fetch("/api/guru/logout", {
        method: "POST",
      });
    } finally {
      window.location.href = "/login";
    }
  }

  // RATA-RATA NILAI TUGAS
  function hitungRataTugas(siswaId: string): number | null {
    const hasil: number[] = [];

    tugas.forEach((item) => {
      const pengumpulan = item.pengumpulan?.find((p) => {
        const id =
          typeof p.siswa === "object"
            ? p.siswa?._id
            : p.siswa;

        return String(id) === siswaId;
      });

      if (
        pengumpulan?.status === "DINILAI" &&
        typeof pengumpulan.nilai === "number" &&
        Number.isFinite(pengumpulan.nilai)
      ) {
        hasil.push(pengumpulan.nilai);
      }
    });

    if (hasil.length === 0) return null;

    return hasil.reduce((a, b) => a + b, 0) / hasil.length;
  }

  // NILAI ASESMEN TERPILIH
  function hitungNilaiKuis(siswaId: string): number | null {
    if (!asesmenTerpilih) return null;

    const pengumpulan = asesmenTerpilih.pengumpulan?.find((p) => {
      const id =
        typeof p.siswa === "object"
          ? p.siswa?._id
          : p.siswa;

      return String(id) === siswaId;
    });

    if (
      pengumpulan?.status !== "DINILAI" ||
      typeof pengumpulan.nilaiAkhir !== "number" ||
      !Number.isFinite(pengumpulan.nilaiAkhir)
    ) {
      return null;
    }

    return pengumpulan.nilaiAkhir;
  }

  // DATA NILAI SISWA
  const dataNilai: NilaiSiswa[] = useMemo(() => {
    return siswa.map((item) => ({
      siswa: item,
      tugas: hitungRataTugas(item._id),
      kuis: hitungNilaiKuis(item._id),
      uts: nilaiManual[item._id]?.uts ?? "",
      uas: nilaiManual[item._id]?.uas ?? "",
    }));
  }, [siswa, tugas, asesmenTerpilih, nilaiManual]);

  // HITUNG NILAI AKHIR
  function hitungAkhir(item: NilaiSiswa): number | null {
    if (
      item.tugas === null ||
      item.kuis === null ||
      item.uts === "" ||
      item.uas === ""
    ) {
      return null;
    }

    return (
      (item.tugas * BOBOT.tugas) / 100 +
      (item.kuis * BOBOT.kuis) / 100 +
      (Number(item.uts) * BOBOT.uts) / 100 +
      (Number(item.uas) * BOBOT.uas) / 100
    );
  }

  // INPUT UTS DAN UAS
  function updateNilaiManual(
    siswaId: string,
    field: "uts" | "uas",
    value: string
  ) {
    if (
      value !== "" &&
      (!Number.isFinite(Number(value)) ||
        Number(value) < 0 ||
        Number(value) > 100)
    ) {
      return;
    }

    setNilaiManual((prev) => ({
      ...prev,
      [siswaId]: {
        uts: prev[siswaId]?.uts ?? "",
        uas: prev[siswaId]?.uas ?? "",
        [field]: value,
      },
    }));
  }

  // RINGKASAN NILAI
  const nilaiLengkap = dataNilai.filter(
    (item) => hitungAkhir(item) !== null
  ).length;

  const daftarNilaiAkhir = dataNilai
    .map((item) => hitungAkhir(item))
    .filter((nilai): nilai is number => nilai !== null);

  const rataKelas =
    daftarNilaiAkhir.length > 0
      ? daftarNilaiAkhir.reduce((a, b) => a + b, 0) /
        daftarNilaiAkhir.length
      : null;

  // DOWNLOAD REKAP NILAI
  function downloadNilai() {
    if (!kelasId || !asesmenId || dataNilai.length === 0) {
      return;
    }

    const namaKelas =
      kelas.find((item) => item._id === kelasId)?.namaKelas || "Kelas";

    const rows = [
      [
        "No",
        "NIS",
        "Nama Siswa",
        "Nilai Tugas",
        "Nilai Kuis",
        "Nilai UTS",
        "Nilai UAS",
        "Nilai Akhir",
      ],
      ...dataNilai.map((item, index) => {
        const akhir = hitungAkhir(item);

        return [
          index + 1,
          item.siswa.nis,
          item.siswa.nama,
          item.tugas === null ? "-" : item.tugas.toFixed(2),
          item.kuis === null ? "-" : item.kuis.toFixed(2),
          item.uts === "" ? "-" : item.uts,
          item.uas === "" ? "-" : item.uas,
          akhir === null ? "Belum lengkap" : akhir.toFixed(2),
        ];
      }),
    ];

    const csv = rows
      .map((row) =>
        row
          .map((value) => {
            const text = String(value).replace(/"/g, '""');
            return `"${text}"`;
          })
          .join(";")
      )
      .join("\r\n");

    const blob = new Blob(["\uFEFF" + csv], {
      type: "text/csv;charset=utf-8;",
    });

    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");

    link.href = url;
    link.download = `Rekap-Nilai-${namaKelas.replace(/\s+/g, "-")}.csv`;

    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);

    URL.revokeObjectURL(url);
  }

  const komponenBobot = [
    { nama: "Tugas", nilai: BOBOT.tugas },
    { nama: "Kuis", nilai: BOBOT.kuis },
    { nama: "UTS", nilai: BOBOT.uts },
    { nama: "UAS", nilai: BOBOT.uas },
  ];

  const menuItems = [
    { name: "Dashboard", icon: LayoutDashboard },
    { name: "Lihat Siswa & Kelas", icon: Users },
    { name: "Asesmen", icon: ClipboardCheck },
    { name: "Upload Materi", icon: BookOpen },
    { name: "Tampilan Tugas", icon: FileText },
    { name: "Generate Nilai", icon: GraduationCap },
  ];

  // LOADING
  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-[#F7F7FC]">
        <p className="font-semibold text-[#171044]">
          Memuat halaman Generate Nilai...
        </p>
      </div>
    );
  }

  // JIKA DATA GURU TIDAK DITEMUKAN
  if (error && !guru) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-[#F7F7FC] p-6">
        <div className="bg-white p-8 rounded-xl shadow text-center max-w-md">
          <p className="text-red-600 font-semibold mb-4">
            {error || "Data Guru tidak ditemukan."}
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
        {/* LOGO */}
        <div className="px-7 pt-9 pb-8">
          <h1 className="text-xl font-bold italic leading-tight">
            EduLearn
            <br />
            <span className="text-sm">Platform</span>
          </h1>
        </div>

        {/* MENU NAVIGASI */}
        <nav className="px-3 space-y-2">
          {menuItems.map((item) => {
            const Icon = item.icon;
            const active = item.name === "Generate Nilai";

            return (
              <button
                key={item.name}
                onClick={() => handleMenuClick(item.name)}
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
        <div
          className="fixed inset-0 bg-black/40 z-30 lg:hidden"
          onClick={() => setSidebarOpen(false)}
        />
      )}

      {/* MAIN CONTENT */}
      <div className="flex-1 min-w-0">
        {/* HEADER - DISESUAIKAN DENGAN TAMPILAN TUGAS */}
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
                Generate Nilai
              </h2>

              <p className="text-xs md:text-[13px] text-gray-400 mt-1">
                Lihat dan kelola nilai siswa berdasarkan hasil penilaian.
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

              <p className="text-xs text-gray-500">Guru</p>
            </div>
          </div>
        </header>

        <main className="p-5 md:p-8">
          {/* ERROR DATA */}
          {error && (
            <div className="mb-5 flex items-center gap-2 rounded-lg border border-red-200 bg-red-50 p-3 text-sm text-red-600">
              <AlertCircle size={17} />
              {error}
            </div>
          )}

          {/* HEADER KONTEN + DOWNLOAD */}
          <div className="mb-5 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
            <div>
              <h3 className="text-lg font-bold text-[#171044]">
                Rekapitulasi Nilai
              </h3>

              <p className="mt-1 text-xs text-gray-500">
                Pilih kelas dan asesmen untuk melihat perhitungan nilai siswa.
              </p>
            </div>

            <button
              type="button"
              onClick={downloadNilai}
              disabled={!kelasId || !asesmenId || dataNilai.length === 0}
              className="inline-flex items-center justify-center gap-2 rounded-lg bg-[#3925ED] px-5 py-3 text-sm font-semibold text-white shadow-sm transition hover:bg-[#2818C5] disabled:cursor-not-allowed disabled:opacity-40"
            >
              <Download size={17} />
              Download Nilai
            </button>
          </div>

          {/* PILIH KELAS DAN ASESMEN */}
          <div className="mb-6 grid grid-cols-1 gap-5 md:grid-cols-2">
            <div className="rounded-lg bg-[#AAB7F8] p-5">
              <label className="mb-3 block text-sm font-bold text-[#171044]">
                Pilih Kelas
              </label>

              <select
                value={kelasId}
                onChange={(e) => setKelasId(e.target.value)}
                className="w-full rounded-md border border-transparent bg-white px-4 py-3 text-sm text-gray-800 outline-none focus:border-[#3925ED]"
              >
                <option value="">Pilih kelas...</option>

                {kelas.map((item) => (
                  <option key={item._id} value={item._id}>
                    {item.namaKelas}
                  </option>
                ))}
              </select>
            </div>

            <div className="rounded-lg bg-[#AAB7F8] p-5">
              <label className="mb-3 block text-sm font-bold text-[#171044]">
                Pilih Asesmen
              </label>

              <select
                value={asesmenId}
                onChange={(e) => setAsesmenId(e.target.value)}
                disabled={!kelasId || loadingData}
                className="w-full rounded-md border border-transparent bg-white px-4 py-3 text-sm text-gray-800 outline-none focus:border-[#3925ED] disabled:cursor-not-allowed disabled:bg-gray-100"
              >
                <option value="">Pilih asesmen...</option>

                {asesmen.map((item) => (
                  <option key={item._id} value={item._id}>
                    {item.judul}
                  </option>
                ))}
              </select>
            </div>
          </div>

          {/* BOBOT DAN PREVIEW */}
          <div className="grid grid-cols-1 gap-5 xl:grid-cols-[0.85fr_1.5fr]">
            {/* BOBOT PENILAIAN */}
            <section className="overflow-hidden rounded-lg bg-white shadow-sm">
              <div className="flex items-center gap-3 bg-[#AAB7F8] px-5 py-4">
                <Scale size={19} className="text-[#171044]" />

                <h3 className="font-bold text-[#171044]">
                  Bobot Penilaian
                </h3>
              </div>

              <div className="space-y-4 p-5">
                {komponenBobot.map((item) => (
                  <div
                    key={item.nama}
                    className="flex items-center justify-between bg-[#E7B1E9] px-4 py-3"
                  >
                    <span className="text-xs font-medium text-[#352044]">
                      {item.nama}
                    </span>

                    <div className="flex items-center gap-2">
                      <span className="min-w-[35px] bg-[#D58ADB] px-2 py-1 text-center text-sm font-bold text-[#281039]">
                        {item.nilai}
                      </span>

                      <span className="text-sm font-semibold text-[#281039]">
                        %
                      </span>
                    </div>
                  </div>
                ))}

                <div className="flex items-center justify-between bg-[#E7B1E9] px-4 py-3">
                  <span className="text-sm font-bold text-[#281039]">
                    Total
                  </span>

                  <span className="text-sm font-bold text-[#281039]">
                    {BOBOT.tugas + BOBOT.kuis + BOBOT.uts + BOBOT.uas}%
                  </span>
                </div>
              </div>

              <div className="px-5 pb-5 text-xs leading-relaxed text-gray-500">
                Bobot digunakan untuk menghitung nilai akhir siswa.
              </div>
            </section>

            {/* PREVIEW PERHITUNGAN */}
            <section className="overflow-hidden rounded-lg bg-white shadow-sm">
              <div className="flex items-center gap-3 bg-[#AAB7F8] px-5 py-4">
                <Calculator size={19} className="text-[#171044]" />

                <h3 className="font-bold text-[#171044]">
                  Preview Perhitungan
                </h3>
              </div>

              {loadingData ? (
                <div className="flex min-h-[260px] items-center justify-center text-sm text-gray-500">
                  Memuat data siswa...
                </div>
              ) : !kelasId ? (
                <div className="flex min-h-[260px] flex-col items-center justify-center px-5 text-center">
                  <BookOpen
                    size={35}
                    className="mb-3 text-[#AAB7F8]"
                  />

                  <p className="text-sm font-semibold text-gray-700">
                    Pilih kelas terlebih dahulu
                  </p>

                  <p className="mt-1 text-xs text-gray-500">
                    Preview nilai siswa akan ditampilkan di sini.
                  </p>
                </div>
              ) : siswa.length === 0 ? (
                <div className="flex min-h-[260px] items-center justify-center text-sm text-gray-500">
                  Belum ada siswa aktif di kelas ini.
                </div>
              ) : !asesmenId ? (
                <div className="flex min-h-[260px] flex-col items-center justify-center px-5 text-center">
                  <BookOpen
                    size={35}
                    className="mb-3 text-[#AAB7F8]"
                  />

                  <p className="text-sm font-semibold text-gray-700">
                    Pilih asesmen terlebih dahulu
                  </p>

                  <p className="mt-1 text-xs text-gray-500">
                    Pilih asesmen untuk melihat perhitungan nilai siswa.
                  </p>
                </div>
              ) : (
                <>
                  <div className="overflow-x-auto p-4">
                    <table className="w-full min-w-[720px] border-collapse text-sm">
                      <thead>
                        <tr className="bg-[#F0F1FF] text-[#171044]">
                          <th className="px-3 py-3 text-center font-bold">
                            No
                          </th>

                          <th className="px-3 py-3 text-left font-bold">
                            Nama Siswa
                          </th>

                          <th className="px-3 py-3 text-center font-bold">
                            Tugas
                          </th>

                          <th className="px-3 py-3 text-center font-bold">
                            Kuis
                          </th>

                          <th className="px-3 py-3 text-center font-bold">
                            UTS
                          </th>

                          <th className="px-3 py-3 text-center font-bold">
                            UAS
                          </th>

                          <th className="px-3 py-3 text-center font-bold">
                            Nilai Akhir
                          </th>
                        </tr>
                      </thead>

                      <tbody>
                        {dataNilai.map((item, index) => {
                          const akhir = hitungAkhir(item);

                          return (
                            <tr
                              key={item.siswa._id}
                              className="border-b border-gray-200 hover:bg-[#FAFAFF]"
                            >
                              <td className="px-3 py-3 text-center text-gray-700">
                                {index + 1}
                              </td>

                              <td className="px-3 py-3">
                                <p className="font-semibold text-[#171044]">
                                  {item.siswa.nama}
                                </p>

                                <p className="mt-0.5 text-[11px] text-gray-400">
                                  {item.siswa.nis}
                                </p>
                              </td>

                              <td className="px-3 py-3 text-center text-gray-700">
                                {item.tugas === null
                                  ? "-"
                                  : item.tugas.toFixed(1)}
                              </td>

                              <td className="px-3 py-3 text-center text-gray-700">
                                {item.kuis === null
                                  ? "-"
                                  : item.kuis.toFixed(1)}
                              </td>

                              <td className="px-2 py-2 text-center">
                                <input
                                  type="number"
                                  min="0"
                                  max="100"
                                  value={item.uts}
                                  onChange={(e) =>
                                    updateNilaiManual(
                                      item.siswa._id,
                                      "uts",
                                      e.target.value
                                    )
                                  }
                                  placeholder="-"
                                  aria-label={`Nilai UTS ${item.siswa.nama}`}
                                  className="w-[65px] rounded-md border border-gray-200 px-2 py-2 text-center text-sm outline-none focus:border-[#3925ED]"
                                />
                              </td>

                              <td className="px-2 py-2 text-center">
                                <input
                                  type="number"
                                  min="0"
                                  max="100"
                                  value={item.uas}
                                  onChange={(e) =>
                                    updateNilaiManual(
                                      item.siswa._id,
                                      "uas",
                                      e.target.value
                                    )
                                  }
                                  placeholder="-"
                                  aria-label={`Nilai UAS ${item.siswa.nama}`}
                                  className="w-[65px] rounded-md border border-gray-200 px-2 py-2 text-center text-sm outline-none focus:border-[#3925ED]"
                                />
                              </td>

                              <td className="px-3 py-3 text-center">
                                {akhir === null ? (
                                  <span className="text-xs font-medium text-orange-500">
                                    Belum lengkap
                                  </span>
                                ) : (
                                  <span className="font-bold text-[#3925ED]">
                                    {akhir.toFixed(2)}
                                  </span>
                                )}
                              </td>
                            </tr>
                          );
                        })}
                      </tbody>
                    </table>
                  </div>

                  {/* RATA-RATA KELAS */}
                  <div className="mx-4 mb-3 flex items-center justify-between bg-[#E7B1E9] px-4 py-4">
                    <span className="text-sm font-bold text-[#53105B]">
                      Rata-rata Kelas
                    </span>

                    <span className="text-lg font-bold text-[#53105B]">
                      {rataKelas === null ? "-" : rataKelas.toFixed(2)}
                    </span>
                  </div>

                  <div className="px-4 pb-4 text-xs text-gray-500">
                    {nilaiLengkap} dari {siswa.length} siswa memiliki nilai
                    lengkap.
                  </div>
                </>
              )}
            </section>
          </div>

          {/* KETERANGAN */}
          <div className="mt-5 flex items-start gap-2 rounded-lg bg-white p-4 text-xs leading-relaxed text-gray-500 shadow-sm">
            <AlertCircle
              size={15}
              className="mt-0.5 shrink-0 text-[#7865C9]"
            />

            <p>
              Nilai Tugas dan Kuis diambil dari hasil penilaian. Nilai UTS
              dan UAS diisi langsung oleh guru. Nilai akhir hanya dihitung
              jika seluruh komponen nilai sudah tersedia.
            </p>
          </div>
        </main>
      </div>
    </div>
  );
}
