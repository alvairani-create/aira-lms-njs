
"use client";

import { useEffect, useState } from "react";
import { usePathname } from "next/navigation";

import {
  LayoutDashboard,
  Users,
  ClipboardCheck,
  BookOpen,
  FileText,
  GraduationCap,
  Menu,
  ArrowLeft,
  CalendarDays,
  Clock,
  Paperclip,
  Download,
  Eye,
  AlertCircle,
  FileX,
  BookOpenCheck,
  CheckCircle2,
  Save,
  Loader2,
} from "lucide-react";

type Kelas = {
  _id: string;
  namaKelas: string;
  tingkat: string;
};

type Guru = {
  _id: string;
  name: string;
  email: string;
};

type Lampiran = {
  nama: string;
  url: string;
  publicId?: string;
  format?: string;
  ukuran?: number;
};

type Siswa = {
  _id: string;
  nis: string;
  nama: string;
  kelas: Kelas | string;
  jenisKelamin?: string;
  status: string;
};

type UserPengumpulan = {
  _id: string;
  name: string;
  email: string;
  siswa?: {
    _id: string;
    nama: string;
    nis: string;
    kelas?: Kelas | null;
  } | null;
};

type Jawaban = {
  soalId: string;
  jawabanPilihan: number | null;
  jawabanEsai: string;
  nilai: number | null;
  komentar: string;
};

type PengumpulanAsesmen = {
  _id?: string;
  siswa: UserPengumpulan | null;
  jawaban: Jawaban[];
  nilaiAkhir: number | null;
  status: string;
  mulaiPada: string;
  dikumpulkanPada: string;
  dinilaiPada?: string | null;
};

type PengumpulanTugas = {
  _id?: string;
  siswa: UserPengumpulan | null;
  lampiran: Lampiran | null;
  catatan: string;
  status: string;
  nilai: number | null;
  komentarGuru: string;
  dikumpulkanPada: string;
};

type Soal = {
  _id: string;
  pertanyaan: string;
  tipe: "PILIHAN_GANDA" | "ESAI";
  pilihan: {
    teks: string;
    benar: boolean;
  }[];
  poin: number;
};

type Asesmen = {
  _id: string;
  judul: string;
  deskripsi: string;
  durasi: number;
  batasWaktu: string;
  status: string;
  soal: Soal[];
  kelas: Kelas | null;
  lampiran?: Lampiran | null;
  pengumpulan: PengumpulanAsesmen[];
  createdAt: string;
};

type Tugas = {
  _id: string;
  judul: string;
  deskripsi: string;
  batasPengumpulan: string;
  status: string;
  lampiran: Lampiran | null;
  kelas: Kelas | null;
  pengumpulan: PengumpulanTugas[];
  createdAt: string;
};

type SelectedItem =
  | { jenis: "ASESMEN"; data: Asesmen }
  | { jenis: "TUGAS"; data: Tugas };

type TabType = "SEMUA" | "ASESMEN" | "TUGAS";

type DraftPenilaian = {
  nilai: string;
  komentar: string;
};

export default function TampilanTugasGuruPage() {
  const pathname = usePathname();

  const [guru, setGuru] = useState<Guru | null>(null);
  const [asesmen, setAsesmen] = useState<Asesmen[]>([]);
  const [tugas, setTugas] = useState<Tugas[]>([]);
  const [siswa, setSiswa] = useState<Siswa[]>([]);

  const [tab, setTab] = useState<TabType>("SEMUA");
  const [selected, setSelected] = useState<SelectedItem | null>(null);

  const [loading, setLoading] = useState(true);
  const [loadingDetail, setLoadingDetail] = useState(false);
  const [menuOpen, setMenuOpen] = useState(false);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");

  const [draftPenilaian, setDraftPenilaian] = useState<
    Record<string, DraftPenilaian>
  >({});

  const [savingId, setSavingId] = useState("");

  useEffect(() => {
    loadData();
  }, []);

  async function loadData(kelasId?: string) {
    try {
      setLoading(true);
      setError("");

      const dataRes = await fetch(
        `/api/guru/tampilan-tugas${
          kelasId ? `?kelasId=${kelasId}` : ""
        }`,
        {
          cache: "no-store",
          credentials: "include",
        }
      );

      const data = await dataRes.json();

      if (!dataRes.ok) {
        throw new Error(
          data.message || "Gagal mengambil data tugas."
        );
      }

      setAsesmen(data.asesmen || []);
      setTugas(data.tugas || []);
      setSiswa(data.siswa || []);
    } catch (err: any) {
      setError(
        err.message || "Terjadi kesalahan saat memuat data."
      );
    } finally {
      setLoading(false);
    }
  }

  async function loadGuru() {
    try {
      const response = await fetch("/api/guru/me", {
        cache: "no-store",
        credentials: "include",
      });

      if (!response.ok) return;

      const data = await response.json();
      setGuru(data.guru || null);
    } catch (error) {
      console.error("Gagal mengambil profil Guru:", error);
    }
  }

  useEffect(() => {
    loadGuru();
  }, []);

  async function bukaDetail(item: SelectedItem) {
    setSelected(item);
    setLoadingDetail(true);
    setError("");
    setSuccess("");

    try {
      const kelasId = item.data.kelas?._id;

      if (kelasId) {
        const response = await fetch(
          `/api/guru/tampilan-tugas?kelasId=${kelasId}`,
          {
            cache: "no-store",
            credentials: "include",
          }
        );

        const data = await response.json();

        if (!response.ok) {
          throw new Error(
            data.message || "Gagal mengambil daftar siswa."
          );
        }

        setSiswa(data.siswa || []);

        const itemTerbaru =
          item.jenis === "ASESMEN"
            ? (data.asesmen || []).find(
                (a: Asesmen) => a._id === item.data._id
              )
            : (data.tugas || []).find(
                (t: Tugas) => t._id === item.data._id
              );

        if (itemTerbaru) {
          setSelected({
            jenis: item.jenis,
            data: itemTerbaru,
          } as SelectedItem);
        }
      } else {
        setSiswa([]);
      }
    } catch (err: any) {
      setError(err.message || "Gagal memuat detail.");
    } finally {
      setLoadingDetail(false);
    }
  }

  async function refreshDetailAsesmen(asesmenId: string) {
    const kelasId =
      selected?.jenis === "ASESMEN"
        ? selected.data.kelas?._id
        : undefined;

    const response = await fetch(
      `/api/guru/tampilan-tugas${
        kelasId ? `?kelasId=${kelasId}` : ""
      }`,
      {
        cache: "no-store",
        credentials: "include",
      }
    );

    const data = await response.json();

    if (!response.ok) {
      throw new Error(
        data.message || "Gagal memperbarui hasil penilaian."
      );
    }

    setAsesmen(data.asesmen || []);
    setTugas(data.tugas || []);
    setSiswa(data.siswa || []);

    const asesmenTerbaru = (data.asesmen || []).find(
      (item: Asesmen) => item._id === asesmenId
    );

    if (asesmenTerbaru) {
      setSelected({
        jenis: "ASESMEN",
        data: asesmenTerbaru,
      });
    }
  }

  async function handleLogout() {
    try {
      await fetch("/api/guru/logout", {
        method: "POST",
      });
    } finally {
      window.location.href = "/login";
    }
  }

  function formatTanggal(tanggal?: string | null) {
    if (!tanggal) return "-";

    const date = new Date(tanggal);

    if (Number.isNaN(date.getTime())) return "-";

    return date.toLocaleString("id-ID", {
      day: "2-digit",
      month: "long",
      year: "numeric",
      hour: "2-digit",
      minute: "2-digit",
    });
  }

  // STATUS OTOMATIS BERDASARKAN BATAS WAKTU
  function statusAsesmen(item: Asesmen) {
    const deadline = new Date(item.batasWaktu).getTime();

    if (
      Number.isFinite(deadline) &&
      Date.now() > deadline
    ) {
      return "TIDAK_AKTIF";
    }

    return item.status;
  }

  function statusTugas(item: Tugas) {
    const deadline = new Date(item.batasPengumpulan).getTime();

    if (
      Number.isFinite(deadline) &&
      Date.now() > deadline
    ) {
      return "TIDAK_AKTIF";
    }

    return item.status;
  }

  function statusLabel(status?: string) {
    switch (status) {
      case "AKTIF":
        return "Aktif";
      case "TIDAK_AKTIF":
        return "Tidak Aktif";
      case "SELESAI":
        return "Selesai";
      case "MENGERJAKAN":
        return "Mengerjakan";
      case "BELUM_DIJADWALKAN":
        return "Belum dijadwalkan";
      case "BELUM_DIKUMPULKAN":
        return "Belum mengumpulkan";
      case "DIKUMPULKAN":
        return "Dikumpulkan";
      case "DINILAI":
        return "Sudah dinilai";
      default:
        return status || "Belum ada status";
    }
  }

  function statusStyle(status?: string) {
    if (status === "DINILAI" || status === "SELESAI") {
      return "bg-green-50 text-green-700";
    }

    if (status === "DIKUMPULKAN") {
      return "bg-blue-50 text-blue-700";
    }

    if (status === "MENGERJAKAN" || status === "AKTIF") {
      return "bg-amber-50 text-amber-700";
    }

    return "bg-gray-100 text-gray-600";
  }

  function namaSiswa(user: UserPengumpulan | null) {
    return (
      user?.siswa?.nama ||
      user?.name ||
      "Nama siswa tidak tersedia"
    );
  }

  function nisSiswa(user: UserPengumpulan | null) {
    return user?.siswa?.nis || "-";
  }

  function statusPengumpulanSiswa(siswaId: string) {
    if (!selected) return "BELUM_DIKUMPULKAN";

    if (selected.jenis === "ASESMEN") {
      const hasil = selected.data.pengumpulan?.find(
        (item) =>
          String(item.siswa?.siswa?._id || "") ===
          String(siswaId)
      );

      return hasil?.status || "BELUM_DIKUMPULKAN";
    }

    const hasil = selected.data.pengumpulan?.find(
      (item) =>
        String(item.siswa?.siswa?._id || "") ===
        String(siswaId)
    );

    return hasil?.status || "BELUM_DIKUMPULKAN";
  }

  function getDraftKey(siswaId: string, soalId: string) {
    return `${siswaId}_${soalId}`;
  }

  function getDraft(
    hasil: PengumpulanAsesmen,
    soal: Soal
  ): DraftPenilaian {
    const siswaId = hasil.siswa?._id || "";
    const key = getDraftKey(siswaId, soal._id);

    if (draftPenilaian[key]) {
      return draftPenilaian[key];
    }

    const jawaban = hasil.jawaban?.find(
      (item) => String(item.soalId) === String(soal._id)
    );

    return {
      nilai:
        jawaban?.nilai !== null &&
        jawaban?.nilai !== undefined
          ? String(jawaban.nilai)
          : "",
      komentar: jawaban?.komentar || "",
    };
  }

  function ubahDraft(
    siswaId: string,
    soalId: string,
    field: "nilai" | "komentar",
    value: string
  ) {
    const key = getDraftKey(siswaId, soalId);

    setDraftPenilaian((prev) => ({
      ...prev,
      [key]: {
        ...(prev[key] || {
          nilai: "",
          komentar: "",
        }),
        [field]: value,
      },
    }));
  }

  async function simpanPenilaian(hasil: PengumpulanAsesmen) {
    if (selected?.jenis !== "ASESMEN") return;

    const asesmenData = selected.data;

    // ID ini adalah ID akun User siswa, bukan ID dokumen Siswa.
    const siswaId = hasil.siswa?._id;

    if (!siswaId) {
      setError("ID akun siswa tidak ditemukan.");
      return;
    }

    const soalEsai = asesmenData.soal.filter(
      (soal) => soal.tipe === "ESAI"
    );

    if (soalEsai.length === 0) {
      setError("Asesmen ini tidak memiliki soal esai.");
      return;
    }

    const jawabanPenilaian = [];

    for (const soal of soalEsai) {
      const jawabanSiswa = hasil.jawaban?.find(
        (item) => String(item.soalId) === String(soal._id)
      );

      if (!jawabanSiswa) {
        setError(
          `Jawaban untuk soal esai "${soal.pertanyaan}" tidak ditemukan.`
        );
        return;
      }

      const draft = getDraft(hasil, soal);

      if (draft.nilai.trim() === "") {
        setError(
          `Nilai untuk soal esai nomor ${
            asesmenData.soal.findIndex(
              (item) => item._id === soal._id
            ) + 1
          } belum diisi.`
        );
        return;
      }

      const nilai = Number(draft.nilai);

      if (
        !Number.isFinite(nilai) ||
        nilai < 0 ||
        nilai > soal.poin
      ) {
        setError(
          `Nilai soal harus antara 0 sampai ${soal.poin}.`
        );
        return;
      }

      jawabanPenilaian.push({
        soalId: soal._id,
        nilai,
        komentar: draft.komentar,
      });
    }

    const loadingKey = siswaId;

    try {
      setSavingId(loadingKey);
      setError("");
      setSuccess("");

      const response = await fetch(
        `/api/guru/asesmen/${asesmenData._id}`,
        {
          method: "PATCH",
          headers: {
            "Content-Type": "application/json",
          },
          credentials: "include",
          body: JSON.stringify({
            siswaId,
            jawaban: jawabanPenilaian,
          }),
        }
      );

      const data = await response.json();

      if (!response.ok) {
        throw new Error(
          data.message || "Gagal menyimpan penilaian."
        );
      }

      setSuccess(
        data.message || "Penilaian berhasil disimpan."
      );

      await refreshDetailAsesmen(asesmenData._id);
    } catch (err: any) {
      setError(
        err.message || "Terjadi kesalahan saat menyimpan nilai."
      );
    } finally {
      setSavingId("");
    }
  }

  const menuItems = [
    {
      label: "Dashboard",
      href: "/guru",
      icon: LayoutDashboard,
    },
    {
      label: "Lihat Siswa & Kelas",
      href: "/guru/kelas",
      icon: Users,
    },
    {
      label: "Asesmen",
      href: "/guru/asesmen",
      icon: ClipboardCheck,
    },
    {
      label: "Upload Materi",
      href: "/guru/upload-materi",
      icon: BookOpen,
    },
    {
      label: "Tampilan Tugas",
      href: "/guru/tampilan-tugas",
      icon: FileText,
    },
    {
      label: "Generate Nilai",
      href: "/guru/generate-nilai",
      icon: GraduationCap,
    },
  ];

  const daftarAsesmen = asesmen.filter((item) => item.kelas);
  const daftarTugas = tugas.filter((item) => item.kelas);

  const jumlahSemua =
    daftarAsesmen.length + daftarTugas.length;

  const pengumpulanAsesmen =
    selected?.jenis === "ASESMEN"
      ? selected.data.pengumpulan || []
      : [];

  const pengumpulanTugas =
    selected?.jenis === "TUGAS"
      ? selected.data.pengumpulan || []
      : [];

  return (
    <div className="min-h-screen bg-[#F7F7FC] flex">
      {menuOpen && (
        <div
          className="fixed inset-0 bg-black/40 z-30 lg:hidden"
          onClick={() => setMenuOpen(false)}
        />
      )}

      {/* SIDEBAR */}
      <aside
        className={`fixed lg:static inset-y-0 left-0 z-40 w-[210px] bg-[#08003D] text-white flex flex-col transition-transform duration-300 ${
          menuOpen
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
            const active = pathname === item.href;

            return (
              <a
                key={item.href}
                href={item.href}
                onClick={() => setMenuOpen(false)}
                className={`w-full flex items-center gap-3 px-3 py-3 rounded-md text-left text-xs font-medium transition ${
                  active
                    ? "bg-[#3925ED] text-white"
                    : "text-white/80 hover:bg-white/10"
                }`}
              >
                <Icon size={16} />
                {item.label}
              </a>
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

      {/* KONTEN UTAMA */}
      <div className="flex-1 min-w-0">
        <header className="min-h-[90px] bg-white border-b border-gray-100 px-5 md:px-8 flex items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            <button
              onClick={() => setMenuOpen(true)}
              className="lg:hidden p-2 rounded-lg text-[#171044]"
            >
              <Menu size={21} />
            </button>

            <div>
              <h2 className="text-2xl font-bold text-[#171044]">
                {selected
                  ? "Detail Pengumpulan"
                  : "Tampilan Tugas"}
              </h2>

              <p className="text-xs md:text-[13px] text-gray-400 mt-1">
                Lihat asesmen, tugas, dan hasil pekerjaan siswa.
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
            <div className="mb-5 flex items-center gap-2 rounded-lg border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-600">
              <AlertCircle size={17} />
              {error}
            </div>
          )}

          {success && (
            <div className="mb-5 flex items-center gap-2 rounded-lg border border-green-200 bg-green-50 px-4 py-3 text-sm text-green-700">
              <CheckCircle2 size={17} />
              {success}
            </div>
          )}

          {loading ? (
            <div className="bg-white rounded-xl p-10 text-center text-sm text-gray-500 shadow-sm">
              Memuat data...
            </div>
          ) : selected ? (
            /* HALAMAN DETAIL */
            <div>
              <button
                onClick={() => {
                  setSelected(null);
                  setSiswa([]);
                  setError("");
                  setSuccess("");
                }}
                className="mb-5 flex items-center gap-2 text-sm font-semibold text-[#3925ED] hover:underline"
              >
                <ArrowLeft size={17} />
                Kembali ke daftar
              </button>

              <section className="bg-white rounded-xl border border-gray-100 shadow-sm p-5 md:p-7 mb-6">
                <div className="flex flex-wrap justify-between gap-3 mb-5">
                  <div>
                    <span className="text-xs font-semibold text-[#3925ED] uppercase tracking-wide">
                      {selected.jenis === "ASESMEN"
                        ? "Asesmen"
                        : "Tugas"}
                    </span>

                    <h3 className="text-xl font-bold text-[#171044] mt-1">
                      {selected.data.judul}
                    </h3>
                  </div>

                  <span
                    className={`h-fit px-3 py-1.5 rounded-full text-xs font-semibold ${statusStyle(
                      selected.jenis === "ASESMEN"
                        ? statusAsesmen(selected.data)
                        : statusTugas(selected.data)
                    )}`}
                  >
                    {statusLabel(
                      selected.jenis === "ASESMEN"
                        ? statusAsesmen(selected.data)
                        : statusTugas(selected.data)
                    )}
                  </span>
                </div>

                <p className="text-sm text-gray-600 leading-relaxed whitespace-pre-wrap">
                  {selected.data.deskripsi || "Tidak ada deskripsi."}
                </p>

                <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-4 mt-6">
                  <div className="rounded-lg bg-[#F7F6FF] p-4">
                    <div className="flex items-center gap-2 text-gray-500 text-xs mb-2">
                      <Users size={15} />
                      Kelas
                    </div>

                    <p className="font-semibold text-sm text-[#171044]">
                      {selected.data.kelas?.namaKelas || "-"}
                    </p>

                    <p className="text-xs text-gray-500 mt-1">
                      {selected.data.kelas?.tingkat || ""}
                    </p>
                  </div>

                  <div className="rounded-lg bg-[#F7F6FF] p-4">
                    <div className="flex items-center gap-2 text-gray-500 text-xs mb-2">
                      <CalendarDays size={15} />
                      {selected.jenis === "ASESMEN"
                        ? "Batas waktu"
                        : "Batas pengumpulan"}
                    </div>

                    <p className="font-semibold text-sm text-[#171044]">
                      {formatTanggal(
                        selected.jenis === "ASESMEN"
                          ? (selected.data as Asesmen).batasWaktu
                          : (selected.data as Tugas).batasPengumpulan
                      )}
                    </p>
                  </div>

                  {selected.jenis === "ASESMEN" && (
                    <div className="rounded-lg bg-[#F7F6FF] p-4">
                      <div className="flex items-center gap-2 text-gray-500 text-xs mb-2">
                        <Clock size={15} />
                        Durasi
                      </div>

                      <p className="font-semibold text-sm text-[#171044]">
                        {(selected.data as Asesmen).durasi} menit
                      </p>
                    </div>
                  )}
                </div>

                {/* DAFTAR SOAL ASESMEN */}
                {selected.jenis === "ASESMEN" && (
                  <div className="mt-6 border-t border-gray-100 pt-5">
                    <h4 className="font-bold text-[#171044] mb-3">
                      Daftar Soal (
                      {(selected.data as Asesmen).soal?.length || 0}
                      )
                    </h4>

                    <div className="space-y-3">
                      {(selected.data as Asesmen).soal?.map(
                        (soal, index) => (
                          <div
                            key={soal._id}
                            className="rounded-lg border border-gray-100 p-4"
                          >
                            <div className="flex justify-between gap-3 mb-2">
                              <p className="text-sm font-semibold text-[#171044]">
                                Soal {index + 1}
                              </p>

                              <span className="text-xs text-gray-500">
                                {soal.poin} poin
                              </span>
                            </div>

                            <p className="text-sm text-gray-700">
                              {soal.pertanyaan}
                            </p>

                            {soal.tipe === "PILIHAN_GANDA" && (
                              <div className="mt-3 space-y-2">
                                {soal.pilihan?.map(
                                  (pilihan, pilihanIndex) => (
                                    <div
                                      key={pilihanIndex}
                                      className="text-xs text-gray-600"
                                    >
                                      {String.fromCharCode(
                                        65 + pilihanIndex
                                      )}
                                      . {pilihan.teks}
                                    </div>
                                  )
                                )}
                              </div>
                            )}

                            <span className="inline-block mt-3 text-[11px] rounded-full bg-[#F1EFFF] text-[#3925ED] px-2.5 py-1">
                              {soal.tipe === "PILIHAN_GANDA"
                                ? "Pilihan Ganda"
                                : "Esai"}
                            </span>
                          </div>
                        )
                      )}
                    </div>
                  </div>
                )}

                {/* LAMPIRAN GURU */}
                {selected.jenis === "TUGAS" &&
                  (selected.data as Tugas).lampiran && (
                    <div className="mt-6 border-t border-gray-100 pt-5">
                      <h4 className="font-bold text-[#171044] mb-3">
                        Lampiran dari Guru
                      </h4>

                      <a
                        href={(selected.data as Tugas).lampiran!.url}
                        target="_blank"
                        rel="noreferrer"
                        className="inline-flex items-center gap-2 rounded-lg bg-[#F1EFFF] text-[#3925ED] px-4 py-3 text-sm font-semibold hover:bg-[#E8E4FF]"
                      >
                        <Paperclip size={16} />
                        {(selected.data as Tugas).lampiran!.nama}
                        <Download size={15} />
                      </a>
                    </div>
                  )}
              </section>

              {/* DAFTAR SISWA */}
              <section className="bg-white rounded-xl border border-gray-100 shadow-sm p-5 md:p-7 mb-6">
                <div className="flex flex-wrap justify-between items-center gap-3 mb-5">
                  <div>
                    <h3 className="font-bold text-[#171044]">
                      Daftar Siswa
                    </h3>

                    <p className="text-xs text-gray-500 mt-1">
                      Status pengumpulan siswa kelas{" "}
                      {selected.data.kelas?.namaKelas || "-"}
                    </p>
                  </div>

                  <span className="rounded-full bg-[#F1EFFF] text-[#3925ED] px-3 py-1.5 text-xs font-semibold">
                    {siswa.length} siswa
                  </span>
                </div>

                {loadingDetail ? (
                  <p className="text-sm text-gray-500 py-5 text-center">
                    Memuat daftar siswa...
                  </p>
                ) : siswa.length === 0 ? (
                  <div className="text-center py-8 text-gray-400">
                    <Users
                      size={30}
                      className="mx-auto mb-2 opacity-50"
                    />
                    <p className="text-sm">
                      Belum ada siswa aktif di kelas ini.
                    </p>
                  </div>
                ) : (
                  <div className="overflow-x-auto">
                    <table className="w-full text-left min-w-[550px]">
                      <thead>
                        <tr className="border-b border-gray-100 text-xs text-gray-500">
                          <th className="py-3 px-3">No.</th>
                          <th className="py-3 px-3">NIS</th>
                          <th className="py-3 px-3">Nama Siswa</th>
                          <th className="py-3 px-3">Status</th>
                        </tr>
                      </thead>

                      <tbody>
                        {siswa.map((item, index) => {
                          const status =
                            statusPengumpulanSiswa(item._id);

                          return (
                            <tr
                              key={item._id}
                              className="border-b border-gray-50 text-sm"
                            >
                              <td className="py-3 px-3 text-gray-500">
                                {index + 1}
                              </td>

                              <td className="py-3 px-3 text-gray-600">
                                {item.nis}
                              </td>

                              <td className="py-3 px-3 font-medium text-[#171044]">
                                {item.nama}
                              </td>

                              <td className="py-3 px-3">
                                <span
                                  className={`rounded-full px-2.5 py-1 text-xs ${statusStyle(
                                    status
                                  )}`}
                                >
                                  {statusLabel(status)}
                                </span>
                              </td>
                            </tr>
                          );
                        })}
                      </tbody>
                    </table>
                  </div>
                )}
              </section>

              {/* HASIL ASESMEN */}
              {selected.jenis === "ASESMEN" && (
                <section className="bg-white rounded-xl border border-gray-100 shadow-sm p-5 md:p-7">
                  <div className="flex items-center justify-between gap-3 mb-5">
                    <div>
                      <h3 className="font-bold text-[#171044]">
                        Hasil Jawaban Asesmen
                      </h3>

                      <p className="text-xs text-gray-500 mt-1">
                        Periksa jawaban pilihan ganda dan nilai jawaban esai siswa.
                      </p>
                    </div>

                    <span className="text-xs font-semibold rounded-full bg-[#F1EFFF] text-[#3925ED] px-3 py-1.5">
                      {pengumpulanAsesmen.length} pengumpulan
                    </span>
                  </div>

                  {pengumpulanAsesmen.length === 0 ? (
                    <div className="text-center py-9 text-gray-400">
                      <FileX
                        size={32}
                        className="mx-auto mb-2 opacity-50"
                      />

                      <p className="text-sm font-medium">
                        Belum ada jawaban yang dikumpulkan.
                      </p>

                      <p className="text-xs mt-1">
                        Hasil jawaban akan muncul setelah siswa mengerjakan asesmen.
                      </p>
                    </div>
                  ) : (
                    <div className="space-y-5">
                      {pengumpulanAsesmen.map((hasil, index) => {
                        const asesmenData = selected.data as Asesmen;
                        const siswaId = hasil.siswa?._id || "";
                        const soalEsai = asesmenData.soal.filter(
                          (soal) => soal.tipe === "ESAI"
                        );

                        const semuaEsaiTerisi = soalEsai.every(
                          (soal) => {
                            const draft = getDraft(hasil, soal);
                            return draft.nilai.trim() !== "";
                          }
                        );

                        const sedangMenyimpan =
                          savingId === siswaId;

                        return (
                          <div
                            key={hasil._id || index}
                            className="rounded-xl border border-gray-100 p-4 md:p-5"
                          >
                            {/* IDENTITAS SISWA */}
                            <div className="flex flex-wrap justify-between gap-3 border-b border-gray-100 pb-4">
                              <div>
                                <p className="font-bold text-sm text-[#171044]">
                                  {namaSiswa(hasil.siswa)}
                                </p>

                                <p className="text-xs text-gray-500 mt-1">
                                  NIS: {nisSiswa(hasil.siswa)}
                                </p>

                                <p className="text-xs text-gray-500 mt-1">
                                  {hasil.siswa?.email || "-"}
                                </p>

                                <p className="text-xs text-gray-500 mt-1">
                                  Dikumpulkan:{" "}
                                  {formatTanggal(hasil.dikumpulkanPada)}
                                </p>
                              </div>

                              <div className="text-right">
                                <span
                                  className={`inline-block rounded-full px-3 py-1 text-xs font-semibold ${statusStyle(
                                    hasil.status
                                  )}`}
                                >
                                  {statusLabel(hasil.status)}
                                </span>

                                <p className="text-sm font-bold text-[#3925ED] mt-2">
                                  Nilai akhir:{" "}
                                  {hasil.nilaiAkhir ?? "Belum dinilai"}
                                </p>
                              </div>
                            </div>

                            {/* JAWABAN SISWA */}
                            <div className="mt-5 space-y-5">
                              {asesmenData.soal?.map(
                                (soal, soalIndex) => {
                                  const jawaban =
                                    hasil.jawaban?.find(
                                      (item) =>
                                        String(item.soalId) ===
                                        String(soal._id)
                                    );

                                  const pilihanDipilih =
                                    jawaban?.jawabanPilihan !== null &&
                                    jawaban?.jawabanPilihan !== undefined
                                      ? soal.pilihan?.[
                                          jawaban.jawabanPilihan
                                        ]
                                      : null;

                                  const indexJawabanBenar =
                                    soal.pilihan?.findIndex(
                                      (pilihan) => pilihan.benar
                                    ) ?? -1;

                                  const pilihanBenar =
                                    indexJawabanBenar >= 0
                                      ? soal.pilihan[indexJawabanBenar]
                                      : null;

                                  const sudahMenjawabPilihan =
                                    soal.tipe === "PILIHAN_GANDA" &&
                                    pilihanDipilih !== null;

                                  const jawabanBenar =
                                    sudahMenjawabPilihan &&
                                    pilihanDipilih?.benar === true;

                                  const draft =
                                    soal.tipe === "ESAI"
                                      ? getDraft(hasil, soal)
                                      : null;

                                  const sudahDinilaiEsai =
                                    jawaban?.nilai !== null &&
                                    jawaban?.nilai !== undefined;

                                  return (
                                    <div
                                      key={soal._id}
                                      className="rounded-xl border border-gray-100 overflow-hidden"
                                    >
                                      <div className="bg-[#F8F7FF] px-4 py-3 flex flex-wrap justify-between gap-2">
                                        <p className="text-sm font-bold text-[#171044]">
                                          Soal {soalIndex + 1}
                                        </p>

                                        <span className="text-xs font-semibold text-[#3925ED]">
                                          {soal.poin} poin
                                        </span>
                                      </div>

                                      <div className="p-4">
                                        <p className="text-sm text-gray-700 leading-relaxed">
                                          {soal.pertanyaan}
                                        </p>

                                        {/* PILIHAN GANDA */}
                                        {soal.tipe === "PILIHAN_GANDA" && (
                                          <div className="mt-4">
                                            <p className="text-xs text-gray-500 mb-2">
                                              Jawaban siswa
                                            </p>

                                            <div
                                              className={`rounded-lg border p-3 ${
                                                !sudahMenjawabPilihan
                                                  ? "bg-gray-50 border-gray-200"
                                                  : jawabanBenar
                                                    ? "bg-green-50 border-green-200"
                                                    : "bg-red-50 border-red-200"
                                              }`}
                                            >
                                              <div className="flex flex-wrap items-center justify-between gap-2">
                                                <p className="text-sm text-gray-800">
                                                  {pilihanDipilih
                                                    ? `${String.fromCharCode(
                                                        65 +
                                                          (jawaban?.jawabanPilihan ?? 0)
                                                      )}. ${pilihanDipilih.teks}`
                                                    : "Belum dijawab"}
                                                </p>

                                                {sudahMenjawabPilihan && (
                                                  <span
                                                    className={`inline-flex items-center gap-1 rounded-full px-2.5 py-1 text-xs font-semibold ${
                                                      jawabanBenar
                                                        ? "bg-green-100 text-green-700"
                                                        : "bg-red-100 text-red-700"
                                                    }`}
                                                  >
                                                    {jawabanBenar ? (
                                                      <>
                                                        <CheckCircle2 size={13} />
                                                        Benar
                                                      </>
                                                    ) : (
                                                      <>
                                                        <AlertCircle size={13} />
                                                        Salah
                                                      </>
                                                    )}
                                                  </span>
                                                )}
                                              </div>
                                            </div>

                                            {!jawabanBenar && pilihanBenar && (
                                              <div className="mt-2 rounded-lg bg-green-50 border border-green-100 p-3">
                                                <p className="text-xs font-semibold text-green-700">
                                                  Jawaban yang benar
                                                </p>
                                                <p className="text-sm text-green-800 mt-1">
                                                  {String.fromCharCode(
                                                    65 + indexJawabanBenar
                                                  )}
                                                  . {pilihanBenar.teks}
                                                </p>
                                              </div>
                                            )}

                                            {jawaban?.nilai !== null &&
                                              jawaban?.nilai !== undefined && (
                                                <p className="text-xs font-semibold text-[#3925ED] mt-3">
                                                  Nilai soal: {jawaban.nilai} / {soal.poin}
                                                </p>
                                              )}
                                          </div>
                                        )}

                                        {/* ESAI */}
                                        {soal.tipe === "ESAI" && (
                                          <div className="mt-4 space-y-4">
                                            <div className="rounded-lg bg-gray-50 border border-gray-100 p-3">
                                              <p className="text-xs text-gray-500 mb-2">
                                                Jawaban esai siswa
                                              </p>

                                              <p className="text-sm text-gray-700 whitespace-pre-wrap leading-relaxed">
                                                {jawaban?.jawabanEsai?.trim()
                                                  ? jawaban.jawabanEsai
                                                  : "Siswa tidak mengisi jawaban."}
                                              </p>
                                            </div>

                                            <div className="rounded-xl border border-[#E4E0FF] bg-[#FBFAFF] p-4">
                                              <div className="flex flex-wrap items-center justify-between gap-2 mb-4">
                                                <p className="text-sm font-bold text-[#171044]">
                                                  Penilaian Guru
                                                </p>

                                                {sudahDinilaiEsai && (
                                                  <span className="text-xs font-semibold text-green-700 bg-green-50 rounded-full px-2.5 py-1">
                                                    Sudah dinilai
                                                  </span>
                                                )}
                                              </div>

                                              <div className="mb-4">
                                                <label className="block text-xs font-semibold text-gray-600 mb-2">
                                                  Nilai Esai (maksimal {soal.poin} poin)
                                                </label>

                                                <div className="flex items-center gap-3">
                                                  <input
                                                    type="number"
                                                    min="0"
                                                    max={soal.poin}
                                                    step="0.5"
                                                    value={draft?.nilai || ""}
                                                    onChange={(e) =>
                                                      ubahDraft(
                                                        siswaId,
                                                        soal._id,
                                                        "nilai",
                                                        e.target.value
                                                      )
                                                    }
                                                    placeholder="Masukkan nilai"
                                                    className="w-full max-w-[180px] rounded-lg border border-gray-200 bg-white px-3 py-2.5 text-sm text-[#171044] outline-none focus:border-[#3925ED] focus:ring-2 focus:ring-[#3925ED]/10"
                                                  />

                                                  <span className="text-sm text-gray-500">
                                                    / {soal.poin} poin
                                                  </span>
                                                </div>
                                              </div>

                                              <div>
                                                <label className="block text-xs font-semibold text-gray-600 mb-2">
                                                  Komentar Guru
                                                </label>

                                                <textarea
                                                  rows={3}
                                                  value={draft?.komentar || ""}
                                                  onChange={(e) =>
                                                    ubahDraft(
                                                      siswaId,
                                                      soal._id,
                                                      "komentar",
                                                      e.target.value
                                                    )
                                                  }
                                                  placeholder="Berikan komentar atau masukan untuk jawaban siswa..."
                                                  className="w-full rounded-lg border border-gray-200 bg-white px-3 py-2.5 text-sm text-gray-700 outline-none resize-y focus:border-[#3925ED] focus:ring-2 focus:ring-[#3925ED]/10"
                                                />
                                              </div>

                                              {sudahDinilaiEsai && (
                                                <p className="text-xs text-green-700 mt-3">
                                                  Nilai tersimpan sebelumnya:{" "}
                                                  {jawaban?.nilai} / {soal.poin}
                                                </p>
                                              )}
                                            </div>
                                          </div>
                                        )}

                                        {jawaban?.komentar &&
                                          soal.tipe === "PILIHAN_GANDA" && (
                                            <p className="text-xs text-gray-500 mt-3">
                                              Komentar Guru: {jawaban.komentar}
                                            </p>
                                          )}
                                      </div>
                                    </div>
                                  );
                                }
                              )}
                            </div>

                            {/* TOMBOL SIMPAN NILAI */}
                            {soalEsai.length > 0 && (
                              <div className="mt-5 border-t border-gray-100 pt-4">
                                <div className="flex flex-wrap items-center justify-between gap-3">
                                  <div>
                                    <p className="text-xs font-semibold text-[#171044]">
                                      {semuaEsaiTerisi
                                        ? "Semua nilai esai sudah diisi."
                                        : "Masih ada nilai esai yang belum diisi."}
                                    </p>

                                    <p className="text-xs text-gray-500 mt-1">
                                      {soalEsai.length} soal esai perlu dinilai.
                                    </p>
                                  </div>

                                  <button
                                    onClick={() =>
                                      simpanPenilaian(hasil)
                                    }
                                    disabled={
                                      sedangMenyimpan ||
                                      hasil.status === "MENGERJAKAN"
                                    }
                                    className="inline-flex items-center justify-center gap-2 rounded-lg bg-[#3925ED] hover:bg-[#2818C9] disabled:bg-gray-300 disabled:cursor-not-allowed text-white px-5 py-3 text-sm font-semibold transition"
                                  >
                                    {sedangMenyimpan ? (
                                      <>
                                        <Loader2
                                          size={16}
                                          className="animate-spin"
                                        />
                                        Menyimpan...
                                      </>
                                    ) : (
                                      <>
                                        <Save size={16} />
                                        Simpan Nilai
                                      </>
                                    )}
                                  </button>
                                </div>

                                {hasil.status === "MENGERJAKAN" && (
                                  <p className="text-xs text-amber-700 mt-3">
                                    Penilaian belum tersedia karena siswa belum mengumpulkan asesmen.
                                  </p>
                                )}
                              </div>
                            )}

                            {soalEsai.length === 0 && (
                              <div className="mt-4 rounded-lg bg-green-50 border border-green-100 p-3">
                                <p className="text-xs text-green-700 font-medium">
                                  Asesmen ini hanya memiliki soal pilihan ganda. Penilaian dilakukan otomatis oleh sistem.
                                </p>
                              </div>
                            )}
                          </div>
                        );
                      })}
                    </div>
                  )}
                </section>
              )}

              {/* HASIL PENGUMPULAN TUGAS */}
              {selected.jenis === "TUGAS" && (
                <section className="bg-white rounded-xl border border-gray-100 shadow-sm p-5 md:p-7">
                  <div className="flex items-center justify-between gap-3 mb-5">
                    <div>
                      <h3 className="font-bold text-[#171044]">
                        Hasil Pengumpulan Tugas
                      </h3>

                      <p className="text-xs text-gray-500 mt-1">
                        Lampiran dan catatan yang dikirim siswa.
                      </p>
                    </div>

                    <span className="text-xs font-semibold rounded-full bg-[#F1EFFF] text-[#3925ED] px-3 py-1.5">
                      {pengumpulanTugas.length} pengumpulan
                    </span>
                  </div>

                  {pengumpulanTugas.length === 0 ? (
                    <div className="text-center py-9 text-gray-400">
                      <FileX
                        size={32}
                        className="mx-auto mb-2 opacity-50"
                      />

                      <p className="text-sm font-medium">
                        Belum ada tugas yang dikumpulkan.
                      </p>

                      <p className="text-xs mt-1">
                        Lampiran dan catatan siswa akan muncul di sini.
                      </p>
                    </div>
                  ) : (
                    <div className="space-y-4">
                      {pengumpulanTugas.map((hasil, index) => (
                        <div
                          key={hasil._id || index}
                          className="rounded-xl border border-gray-100 p-4 md:p-5"
                        >
                          <div className="flex flex-wrap justify-between gap-3">
                            <div>
                              <p className="font-bold text-sm text-[#171044]">
                                {namaSiswa(hasil.siswa)}
                              </p>

                              <p className="text-xs text-gray-500 mt-1">
                                NIS: {nisSiswa(hasil.siswa)}
                              </p>

                              <p className="text-xs text-gray-500 mt-1">
                                {hasil.siswa?.email || "-"}
                              </p>

                              <p className="text-xs text-gray-500 mt-1">
                                Dikumpulkan:{" "}
                                {formatTanggal(hasil.dikumpulkanPada)}
                              </p>
                            </div>

                            <span
                              className={`h-fit rounded-full px-3 py-1 text-xs font-semibold ${statusStyle(
                                hasil.status
                              )}`}
                            >
                              {statusLabel(hasil.status)}
                            </span>
                          </div>

                          {hasil.catatan && (
                            <div className="mt-4 rounded-lg bg-gray-50 p-3">
                              <p className="text-xs text-gray-500 mb-1">
                                Catatan siswa
                              </p>

                              <p className="text-sm text-gray-700 whitespace-pre-wrap">
                                {hasil.catatan}
                              </p>
                            </div>
                          )}

                          {hasil.lampiran && (
                            <a
                              href={hasil.lampiran.url}
                              target="_blank"
                              rel="noreferrer"
                              className="mt-4 inline-flex items-center gap-2 rounded-lg bg-[#F1EFFF] text-[#3925ED] px-4 py-3 text-sm font-semibold hover:bg-[#E8E4FF]"
                            >
                              <Paperclip size={16} />
                              {hasil.lampiran.nama}
                              <Download size={15} />
                            </a>
                          )}

                          <div className="mt-4 border-t border-gray-100 pt-3 flex flex-wrap justify-between gap-2 text-xs">
                            <span className="text-gray-500">
                              Nilai:{" "}
                              <strong className="text-[#171044]">
                                {hasil.nilai ?? "Belum dinilai"}
                              </strong>
                            </span>

                            {hasil.komentarGuru && (
                              <span className="text-gray-600">
                                Komentar Guru: {hasil.komentarGuru}
                              </span>
                            )}
                          </div>
                        </div>
                      ))}
                    </div>
                  )}
                </section>
              )}
            </div>
          ) : (
            /* HALAMAN DAFTAR */
            <div>
              <div className="mb-6">
                <h3 className="text-lg font-bold text-[#171044]">
                  Daftar Asesmen dan Tugas
                </h3>

                <p className="text-sm text-gray-500 mt-1">
                  Pilih asesmen atau tugas untuk melihat detail dan hasil pengumpulan siswa.
                </p>
              </div>

              {/* TAB FILTER */}
              <div className="flex gap-2 border-b border-gray-200 mb-6 overflow-x-auto">
                <button
                  onClick={() => setTab("SEMUA")}
                  className={`px-5 py-3 text-sm font-semibold border-b-2 whitespace-nowrap transition ${
                    tab === "SEMUA"
                      ? "border-[#3925ED] text-[#3925ED]"
                      : "border-transparent text-gray-500 hover:text-[#171044]"
                  }`}
                >
                  Semua ({jumlahSemua})
                </button>

                <button
                  onClick={() => setTab("ASESMEN")}
                  className={`px-5 py-3 text-sm font-semibold border-b-2 whitespace-nowrap transition ${
                    tab === "ASESMEN"
                      ? "border-[#3925ED] text-[#3925ED]"
                      : "border-transparent text-gray-500 hover:text-[#171044]"
                  }`}
                >
                  Asesmen ({daftarAsesmen.length})
                </button>

                <button
                  onClick={() => setTab("TUGAS")}
                  className={`px-5 py-3 text-sm font-semibold border-b-2 whitespace-nowrap transition ${
                    tab === "TUGAS"
                      ? "border-[#3925ED] text-[#3925ED]"
                      : "border-transparent text-gray-500 hover:text-[#171044]"
                  }`}
                >
                  Tugas ({daftarTugas.length})
                </button>
              </div>

              {/* DAFTAR ASESMEN */}
              {(tab === "SEMUA" || tab === "ASESMEN") && (
                <section className="mb-8">
                  {tab === "SEMUA" && (
                    <h4 className="font-bold text-[#171044] mb-4">
                      Daftar Asesmen
                    </h4>
                  )}

                  {daftarAsesmen.length === 0 ? (
                    <div className="bg-white rounded-xl border border-gray-100 p-8 text-center">
                      <ClipboardCheck
                        size={32}
                        className="mx-auto mb-3 text-gray-300"
                      />

                      <p className="font-semibold text-[#171044]">
                        Belum ada asesmen
                      </p>

                      <p className="text-sm text-gray-500 mt-1">
                        Asesmen yang dibuat melalui halaman Asesmen akan muncul di sini.
                      </p>
                    </div>
                  ) : (
                    <div className="grid md:grid-cols-2 xl:grid-cols-3 gap-5">
                      {daftarAsesmen.map((item) => {
                        const status = statusAsesmen(item);

                        return (
                          <div
                            key={item._id}
                            className="bg-white rounded-xl border border-gray-100 shadow-sm p-5 flex flex-col"
                          >
                            <div className="flex justify-between items-start gap-3">
                              <div className="w-10 h-10 rounded-lg bg-[#F1EFFF] text-[#3925ED] flex items-center justify-center">
                                <ClipboardCheck size={20} />
                              </div>

                              <span
                                className={`rounded-full px-2.5 py-1 text-[11px] font-semibold ${statusStyle(
                                  status
                                )}`}
                              >
                                {statusLabel(status)}
                              </span>
                            </div>

                            <h4 className="font-bold text-[#171044] mt-4">
                              {item.judul}
                            </h4>

                            <p className="text-xs text-gray-500 mt-1">
                              {item.kelas?.namaKelas} •{" "}
                              {item.kelas?.tingkat}
                            </p>

                            <p className="text-xs text-gray-500 mt-3 line-clamp-2">
                              {item.deskripsi || "Tidak ada deskripsi."}
                            </p>

                            <div className="mt-4 pt-4 border-t border-gray-100 space-y-2 text-xs text-gray-500">
                              <p className="flex items-center gap-2">
                                <BookOpenCheck size={14} />
                                {item.soal?.length || 0} soal
                              </p>

                              <p className="flex items-center gap-2">
                                <Clock size={14} />
                                {item.durasi} menit
                              </p>

                              <p className="flex items-center gap-2">
                                <CalendarDays size={14} />
                                Batas: {formatTanggal(item.batasWaktu)}
                              </p>
                            </div>

                            <button
                              onClick={() =>
                                bukaDetail({
                                  jenis: "ASESMEN",
                                  data: item,
                                })
                              }
                              className="mt-5 w-full flex items-center justify-center gap-2 rounded-lg bg-[#3925ED] hover:bg-[#2818C9] text-white py-2.5 text-sm font-semibold transition"
                            >
                              <Eye size={16} />
                              Lihat Detail & Hasil
                            </button>
                          </div>
                        );
                      })}
                    </div>
                  )}
                </section>
              )}

              {/* DAFTAR TUGAS */}
              {(tab === "SEMUA" || tab === "TUGAS") && (
                <section>
                  {tab === "SEMUA" && (
                    <h4 className="font-bold text-[#171044] mb-4">
                      Daftar Tugas
                    </h4>
                  )}

                  {daftarTugas.length === 0 ? (
                    <div className="bg-white rounded-xl border border-gray-100 p-8 text-center">
                      <FileText
                        size={32}
                        className="mx-auto mb-3 text-gray-300"
                      />

                      <p className="font-semibold text-[#171044]">
                        Belum ada tugas
                      </p>

                      <p className="text-sm text-gray-500 mt-1">
                        Tugas yang dibuat melalui halaman Asesmen akan muncul di sini.
                      </p>
                    </div>
                  ) : (
                    <div className="grid md:grid-cols-2 xl:grid-cols-3 gap-5">
                      {daftarTugas.map((item) => {
                        const status = statusTugas(item);

                        return (
                          <div
                            key={item._id}
                            className="bg-white rounded-xl border border-gray-100 shadow-sm p-5 flex flex-col"
                          >
                            <div className="flex justify-between items-start gap-3">
                              <div className="w-10 h-10 rounded-lg bg-[#FCEFFC] text-[#B34BAA] flex items-center justify-center">
                                <FileText size={20} />
                              </div>

                              <span
                                className={`rounded-full px-2.5 py-1 text-[11px] font-semibold ${statusStyle(
                                  status
                                )}`}
                              >
                                {statusLabel(status)}
                              </span>
                            </div>

                            <h4 className="font-bold text-[#171044] mt-4">
                              {item.judul}
                            </h4>

                            <p className="text-xs text-gray-500 mt-1">
                              {item.kelas?.namaKelas} •{" "}
                              {item.kelas?.tingkat}
                            </p>

                            <p className="text-xs text-gray-500 mt-3 line-clamp-2">
                              {item.deskripsi || "Tidak ada deskripsi."}
                            </p>

                            <div className="mt-4 pt-4 border-t border-gray-100 space-y-2 text-xs text-gray-500">
                              <p className="flex items-center gap-2">
                                <CalendarDays size={14} />
                                Batas:{" "}
                                {formatTanggal(item.batasPengumpulan)}
                              </p>

                              <p className="flex items-center gap-2">
                                <Paperclip size={14} />
                                {item.lampiran?.nama ||
                                  "Tidak ada lampiran"}
                              </p>
                            </div>

                            <button
                              onClick={() =>
                                bukaDetail({
                                  jenis: "TUGAS",
                                  data: item,
                                })
                              }
                              className="mt-5 w-full flex items-center justify-center gap-2 rounded-lg bg-[#3925ED] hover:bg-[#2818C9] text-white py-2.5 text-sm font-semibold transition"
                            >
                              <Eye size={16} />
                              Lihat Detail & Hasil
                            </button>
                          </div>
                        );
                      })}
                    </div>
                  )}
                </section>
              )}
            </div>
          )}
        </main>
      </div>
    </div>
  );
}
