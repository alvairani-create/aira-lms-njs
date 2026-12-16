
"use client";

import { useEffect, useMemo, useState } from "react";
import {
  LayoutDashboard,
  Users,
  ClipboardCheck,
  BookOpen,
  FileText,
  GraduationCap,
  Scale,
  Calculator,
  Download,
  AlertCircle,
  Menu,
  CheckCircle,
  Loader2,
} from "lucide-react";

type Guru = {
  _id: string;
  name: string;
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
  akun?: string | { _id: string };
};

type NilaiDatabase = {
  _id: string;
  siswa: string | { _id: string };
  tugas: number | null;
  kuis: number | null;
  uts: number | null;
  uas: number | null;
};

type NilaiInput = {
  tugas: string;
  kuis: string;
  uts: string;
  uas: string;
};

type NilaiSiswa = {
  siswa: Siswa;
  tugas: string;
  kuis: string;
  uts: string;
  uas: string;
};

const BOBOT = {
  tugas: 30,
  kuis: 40,
  uts: 15,
  uas: 15,
};

const NILAI_KOSONG: NilaiInput = {
  tugas: "",
  kuis: "",
  uts: "",
  uas: "",
};

function getId(value: any): string {
  if (!value) return "";
  return String(typeof value === "object" ? value._id : value);
}

export default function GenerateNilaiPage() {
  const [guru, setGuru] = useState<Guru | null>(null);
  const [kelas, setKelas] = useState<Kelas[]>([]);
  const [siswa, setSiswa] = useState<Siswa[]>([]);

  const [nilaiManual, setNilaiManual] = useState<
    Record<string, NilaiInput>
  >({});

  const [kelasId, setKelasId] = useState("");
  const [loading, setLoading] = useState(true);
  const [loadingData, setLoadingData] = useState(false);
  const [error, setError] = useState("");
  const [sidebarOpen, setSidebarOpen] = useState(false);

  const [saving, setSaving] = useState<Record<string, boolean>>({});
  const [saved, setSaved] = useState<Record<string, boolean>>({});

  // ========================================
  // AMBIL DATA GURU DAN KELAS
  // ========================================
  useEffect(() => {
    async function loadAwal() {
      try {
        const [guruRes, kelasRes] = await Promise.all([
          fetch("/api/guru/me", { cache: "no-store" }),
          fetch("/api/guru/generate-nilai", { cache: "no-store" }),
        ]);

        const guruData = await guruRes.json();
        const kelasData = await kelasRes.json();

        if (!guruRes.ok) {
          throw new Error(guruData.message || "Gagal mengambil data Guru.");
        }

        if (!kelasRes.ok) {
          throw new Error(kelasData.message || "Gagal mengambil data kelas.");
        }

        setGuru(guruData.guru);
        setKelas(kelasData.kelas || []);
      } catch (err) {
        setError(
          err instanceof Error ? err.message : "Gagal mengambil data."
        );
      } finally {
        setLoading(false);
      }
    }

    loadAwal();
  }, []);

  // ========================================
  // AMBIL DATA SISWA DAN NILAI
  // ========================================
  useEffect(() => {
    if (!kelasId) {
      setSiswa([]);
      setNilaiManual({});
      setSaved({});
      return;
    }

    let aktif = true;

    async function loadData() {
      try {
        setLoadingData(true);
        setError("");

        const response = await fetch(
          `/api/guru/generate-nilai?kelasId=${encodeURIComponent(kelasId)}`,
          { cache: "no-store" }
        );

        const data = await response.json();

        if (!response.ok) {
          throw new Error(data.message || "Gagal mengambil data kelas.");
        }

        if (!aktif) return;

        setSiswa(data.siswa || []);

        const manual: Record<string, NilaiInput> = {};

        (data.siswa || []).forEach((item: Siswa) => {
          manual[item._id] = { ...NILAI_KOSONG };
        });

        (data.nilai || []).forEach((item: NilaiDatabase) => {
          const siswaId = getId(item.siswa);

          if (!siswaId) return;

          manual[siswaId] = {
            tugas: item.tugas == null ? "" : String(item.tugas),
            kuis: item.kuis == null ? "" : String(item.kuis),
            uts: item.uts == null ? "" : String(item.uts),
            uas: item.uas == null ? "" : String(item.uas),
          };
        });

        setNilaiManual(manual);
        setSaved({});
      } catch (err) {
        if (!aktif) return;

        setError(
          err instanceof Error ? err.message : "Gagal mengambil data."
        );
      } finally {
        if (aktif) setLoadingData(false);
      }
    }

    loadData();

    return () => {
      aktif = false;
    };
  }, [kelasId]);

  // ========================================
  // DATA NILAI SISWA
  // ========================================
  const dataNilai: NilaiSiswa[] = useMemo(() => {
    return siswa.map((item) => ({
      siswa: item,
      tugas: nilaiManual[item._id]?.tugas ?? "",
      kuis: nilaiManual[item._id]?.kuis ?? "",
      uts: nilaiManual[item._id]?.uts ?? "",
      uas: nilaiManual[item._id]?.uas ?? "",
    }));
  }, [siswa, nilaiManual]);

  // ========================================
  // HITUNG NILAI AKHIR
  // ========================================
  function hitungAkhir(item: NilaiSiswa): number | null {
    if (
      item.tugas === "" ||
      item.kuis === "" ||
      item.uts === "" ||
      item.uas === ""
    ) {
      return null;
    }

    return (
      (Number(item.tugas) * BOBOT.tugas) / 100 +
      (Number(item.kuis) * BOBOT.kuis) / 100 +
      (Number(item.uts) * BOBOT.uts) / 100 +
      (Number(item.uas) * BOBOT.uas) / 100
    );
  }

  // ========================================
  // INPUT NILAI MANUAL
  // ========================================
  function updateNilaiManual(
    siswaId: string,
    field: keyof NilaiInput,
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
        ...NILAI_KOSONG,
        ...prev[siswaId],
        [field]: value,
      },
    }));

    setSaved((prev) => ({
      ...prev,
      [siswaId]: false,
    }));
  }

  // ========================================
  // SIMPAN NILAI KE DATABASE
  // ========================================
  async function simpanNilai(siswaId: string) {
    const nilai = nilaiManual[siswaId] || NILAI_KOSONG;

    try {
      setSaving((prev) => ({
        ...prev,
        [siswaId]: true,
      }));

      setSaved((prev) => ({
        ...prev,
        [siswaId]: false,
      }));

      setError("");

      const ubahAngka = (value: string) =>
        value === "" ? null : Number(value);

      const response = await fetch("/api/guru/generate-nilai", {
        method: "PATCH",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          siswaId,
          kelasId,
          tugas: ubahAngka(nilai.tugas),
          kuis: ubahAngka(nilai.kuis),
          uts: ubahAngka(nilai.uts),
          uas: ubahAngka(nilai.uas),
        }),
      });

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.message || "Gagal menyimpan nilai.");
      }

      setSaved((prev) => ({
        ...prev,
        [siswaId]: true,
      }));
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Gagal menyimpan nilai."
      );
    } finally {
      setSaving((prev) => ({
        ...prev,
        [siswaId]: false,
      }));
    }
  }

  // ========================================
  // DOWNLOAD REKAP NILAI
  // ========================================
  function downloadNilai() {
    if (!kelasId || dataNilai.length === 0) return;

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
          item.tugas === "" ? "-" : item.tugas,
          item.kuis === "" ? "-" : item.kuis,
          item.uts === "" ? "-" : item.uts,
          item.uas === "" ? "-" : item.uas,
          akhir === null ? "Belum lengkap" : akhir.toFixed(2),
        ];
      }),
    ];

    const csv = rows
      .map((row) =>
        row
          .map((value) => `"${String(value).replace(/"/g, '""')}"`)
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

  // ========================================
  // RINGKASAN NILAI
  // ========================================
  const nilaiLengkap = dataNilai.filter(
    (item) => hitungAkhir(item) !== null
  ).length;

  const daftarAkhir = dataNilai
    .map(hitungAkhir)
    .filter((nilai): nilai is number => nilai !== null);

  const rataKelas =
    daftarAkhir.length > 0
      ? daftarAkhir.reduce((a, b) => a + b, 0) / daftarAkhir.length
      : null;

  const komponenBobot = [
    { nama: "Tugas", nilai: BOBOT.tugas },
    { nama: "Kuis", nilai: BOBOT.kuis },
    { nama: "UTS", nilai: BOBOT.uts },
    { nama: "UAS", nilai: BOBOT.uas },
  ];

  const menuItems = [
    { name: "Dashboard", icon: LayoutDashboard, route: "/guru" },
    { name: "Lihat Siswa & Kelas", icon: Users, route: "/guru/kelas" },
    { name: "Asesmen", icon: ClipboardCheck, route: "/guru/asesmen" },
    { name: "Upload Materi", icon: BookOpen, route: "/guru/upload-materi" },
    { name: "Tampilan Tugas", icon: FileText, route: "/guru/tampilan-tugas" },
    {
      name: "Generate Nilai",
      icon: GraduationCap,
      route: "/guru/generate-nilai",
    },
  ];

  // ========================================
  // LOGOUT
  // ========================================
  async function handleLogout() {
    await fetch("/api/guru/logout", { method: "POST" });
    window.location.href = "/login";
  }

  // ========================================
  // LOADING
  // ========================================
  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-[#F7F7FC]">
        <p className="font-semibold text-[#171044]">
          Memuat halaman Generate Nilai...
        </p>
      </div>
    );
  }

  if (error && !guru) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-[#F7F7FC] p-6">
        <div className="bg-white p-8 rounded-xl shadow text-center">
          <p className="text-red-600 font-semibold mb-4">{error}</p>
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
            const active = item.name === "Generate Nilai";

            return (
              <button
                key={item.name}
                onClick={() => {
                  setSidebarOpen(false);
                  window.location.href = item.route;
                }}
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
              className="text-xs font-medium text-white hover:text-pink-300"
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

      {/* MAIN */}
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
                Generate Nilai
              </h2>
              <p className="text-xs md:text-[13px] text-gray-400 mt-1">
                Kelola dan hitung nilai akhir siswa.
              </p>
            </div>
          </div>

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
          {error && (
            <div className="mb-5 flex items-center gap-2 rounded-lg border border-red-200 bg-red-50 p-3 text-sm text-red-600">
              <AlertCircle size={17} />
              {error}
            </div>
          )}

          <div className="mb-5 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
            <div>
              <h3 className="text-lg font-bold text-[#171044]">
                Rekapitulasi Nilai
              </h3>
              <p className="mt-1 text-xs text-gray-500">
                Isi nilai setiap siswa secara manual.
              </p>
            </div>

            <button
              type="button"
              onClick={downloadNilai}
              disabled={!kelasId || dataNilai.length === 0}
              className="inline-flex items-center justify-center gap-2 rounded-lg bg-[#3925ED] px-5 py-3 text-sm font-semibold text-white shadow-sm hover:bg-[#2818C5] disabled:opacity-40"
            >
              <Download size={17} />
              Download Nilai
            </button>
          </div>

          {/* PILIH KELAS */}
          <div className="mb-6 grid grid-cols-1 gap-5 md:grid-cols-2">
            <div className="rounded-lg bg-[#AAB7F8] p-5">
              <label className="mb-3 block text-sm font-bold text-[#171044]">
                Pilih Kelas
              </label>

              <select
                value={kelasId}
                onChange={(e) => setKelasId(e.target.value)}
                className="w-full rounded-md bg-white px-4 py-3 text-sm text-gray-800 outline-none"
              >
                <option value="">Pilih kelas...</option>
                {kelas.map((item) => (
                  <option key={item._id} value={item._id}>
                    {item.namaKelas}
                  </option>
                ))}
              </select>
            </div>

            <div className="rounded-lg bg-[#AAB7F8] p-5 flex flex-col justify-center">
              <p className="text-sm font-bold text-[#171044]">
                Sistem Perhitungan Nilai
              </p>
              <p className="text-xs text-[#352044] mt-2">
                Guru mengisi seluruh komponen nilai. Nilai akhir akan
                dihitung otomatis berdasarkan bobot penilaian.
              </p>
            </div>
          </div>

          {/* BOBOT DAN PREVIEW */}
          <div className="grid grid-cols-1 gap-5 xl:grid-cols-[0.85fr_1.5fr]">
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
                    <span className="bg-[#D58ADB] px-3 py-1 text-sm font-bold text-[#281039]">
                      {item.nilai}%
                    </span>
                  </div>
                ))}

                <div className="flex items-center justify-between bg-[#E7B1E9] px-4 py-3">
                  <span className="text-sm font-bold text-[#281039]">
                    Total
                  </span>
                  <span className="text-sm font-bold text-[#281039]">
                    100%
                  </span>
                </div>
              </div>

              <div className="px-5 pb-5 text-xs leading-relaxed text-gray-500">
                Bobot digunakan untuk menghitung nilai akhir siswa.
              </div>
            </section>

            {/* TABEL NILAI */}
            <section className="overflow-hidden rounded-lg bg-white shadow-sm">
              <div className="flex items-center gap-3 bg-[#AAB7F8] px-5 py-4">
                <Calculator size={19} className="text-[#171044]" />
                <h3 className="font-bold text-[#171044]">
                  Preview Perhitungan
                </h3>
              </div>

              {loadingData ? (
                <div className="flex min-h-[260px] items-center justify-center gap-2 text-sm text-gray-500">
                  <Loader2 size={18} className="animate-spin" />
                  Memuat data siswa...
                </div>
              ) : !kelasId ? (
                <div className="flex min-h-[260px] items-center justify-center text-sm text-gray-500">
                  Pilih kelas terlebih dahulu.
                </div>
              ) : siswa.length === 0 ? (
                <div className="flex min-h-[260px] items-center justify-center text-sm text-gray-500">
                  Belum ada siswa di kelas ini.
                </div>
              ) : (
                <>
                  <div className="overflow-x-auto p-4">
                    <table className="w-full min-w-[850px] border-collapse text-sm">
                      <thead>
                        <tr className="bg-[#F0F1FF] text-[#171044]">
                          <th className="px-3 py-3 text-center">No</th>
                          <th className="px-3 py-3 text-left">
                            Nama Siswa
                          </th>
                          <th className="px-3 py-3 text-center">Tugas</th>
                          <th className="px-3 py-3 text-center">Kuis</th>
                          <th className="px-3 py-3 text-center">UTS</th>
                          <th className="px-3 py-3 text-center">UAS</th>
                          <th className="px-3 py-3 text-center">
                            Nilai Akhir
                          </th>
                        </tr>
                      </thead>

                      <tbody>
                        {dataNilai.map((item, index) => {
                          const akhir = hitungAkhir(item);
                          const siswaId = item.siswa._id;

                          const komponen: (keyof NilaiInput)[] = [
                            "tugas",
                            "kuis",
                            "uts",
                            "uas",
                          ];

                          return (
                            <tr
                              key={siswaId}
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

                              {komponen.map((field) => (
                                <td
                                  key={field}
                                  className="px-2 py-2 text-center"
                                >
                                  <input
                                    type="number"
                                    min="0"
                                    max="100"
                                    step="any"
                                    value={item[field]}
                                    onChange={(e) =>
                                      updateNilaiManual(
                                        siswaId,
                                        field,
                                        e.target.value
                                      )
                                    }
                                    onBlur={() => simpanNilai(siswaId)}
                                    placeholder="-"
                                    aria-label={`Nilai ${field.toUpperCase()} ${item.siswa.nama}`}
                                    className="w-[65px] rounded-md border border-gray-200 px-2 py-2 text-center text-sm outline-none focus:border-[#3925ED]"
                                  />
                                </td>
                              ))}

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

                  <div className="px-4 pb-4 flex flex-wrap gap-4 text-xs">
                    <span className="flex items-center gap-1 text-green-600">
                      <CheckCircle size={13} />
                      Tersimpan
                    </span>
                    <span className="flex items-center gap-1 text-[#3925ED]">
                      <Loader2 size={13} className="animate-spin" />
                      Menyimpan
                    </span>
                  </div>

                  <div className="px-4 pb-4 space-y-2">
                    {siswa.map((item) => (
                      <div
                        key={item._id}
                        className="flex items-center justify-between text-xs"
                      >
                        <span className="text-gray-500">{item.nama}</span>
                        <span>
                          {saving[item._id] ? (
                            <span className="flex items-center gap-1 text-[#3925ED]">
                              <Loader2 size={13} className="animate-spin" />
                              Menyimpan...
                            </span>
                          ) : saved[item._id] ? (
                            <span className="flex items-center gap-1 text-green-600">
                              <CheckCircle size={13} />
                              Tersimpan
                            </span>
                          ) : null}
                        </span>
                      </div>
                    ))}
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
              Nilai Tugas, Kuis, UTS, dan UAS diisi secara manual oleh Guru.
              Nilai akan disimpan ke database ketika kolom selesai diisi.
              Nilai akhir dihitung otomatis jika seluruh komponen nilai
              sudah tersedia.
            </p>
          </div>
        </main>
      </div>
    </div>
  );
}
