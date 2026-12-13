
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
  Plus,
  Trash2,
  Eye,
  ArrowLeft,
  Save,
  CalendarDays,
  AlertCircle,
  CheckCircle2,
  FileUp,
  X,
  ClipboardList,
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

type Soal = {
  pertanyaan: string;
  tipe: "PILIHAN_GANDA" | "ESAI";
  pilihan: string[];
  kunciJawaban: number;
  poin: number;
};

type Lampiran = {
  nama: string;
  url: string;
  publicId: string;
  format: string;
  ukuran: number;
};

type Asesmen = {
  _id: string;
  judul: string;
  deskripsi: string;
  durasi: number;
  batasWaktu: string;
  status: string;
  soal: any[];
  kelas?: Kelas;
  pengumpulan?: any[];
  lampiran?: Lampiran | null;
  createdAt: string;
};

type Tugas = {
  _id: string;
  judul: string;
  deskripsi: string;
  batasPengumpulan: string;
  status: string;
  lampiran: Lampiran | null;
  kelas?: Kelas;
  pengumpulan?: any[];
  createdAt: string;
};

const soalKosong = (): Soal => ({
  pertanyaan: "",
  tipe: "PILIHAN_GANDA",
  pilihan: ["", "", "", ""],
  kunciJawaban: 0,
  poin: 10,
});

const MAX_SIZE = 10 * 1024 * 1024;

const ALLOWED_TYPES = [
  "application/pdf",
  "application/msword",
  "application/vnd.openxmlformats-officedocument.wordprocessingml.document",
  "image/jpeg",
  "image/png",
  "application/vnd.ms-powerpoint",
  "application/vnd.openxmlformats-officedocument.presentationml.presentation",
  "application/vnd.ms-excel",
  "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
];

export default function AsesmenGuruPage() {
  const [guru, setGuru] = useState<Guru | null>(null);
  const [kelas, setKelas] = useState<Kelas[]>([]);
  const [asesmen, setAsesmen] = useState<Asesmen[]>([]);
  const [tugas, setTugas] = useState<Tugas[]>([]);

  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [uploading, setUploading] = useState(false);
  const [menuOpen, setMenuOpen] = useState(false);

  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");

  const [mode, setMode] = useState<
    "LIST" | "ASESMEN" | "TUGAS" | "DETAIL" | "DETAIL_TUGAS"
  >("LIST");

  const [jenisDaftar, setJenisDaftar] = useState<"ASESMEN" | "TUGAS">(
    "ASESMEN"
  );

  const [selectedAsesmen, setSelectedAsesmen] =
    useState<Asesmen | null>(null);

  const [selectedTugas, setSelectedTugas] =
    useState<Tugas | null>(null);

  const [detail, setDetail] = useState<any>(null);
  const [detailTugas, setDetailTugas] = useState<any>(null);
  const [loadingDetail, setLoadingDetail] = useState(false);

  const [deletingAsesmen, setDeletingAsesmen] = useState<string | null>(null);
  const [deletingTugas, setDeletingTugas] = useState<string | null>(null);

  // Form asesmen
  const [judul, setJudul] = useState("");
  const [deskripsi, setDeskripsi] = useState("");
  const [kelasId, setKelasId] = useState("");
  const [durasi, setDurasi] = useState("60");
  const [batasWaktu, setBatasWaktu] = useState("");
  const [soal, setSoal] = useState<Soal[]>([soalKosong()]);

  // Form tugas
  const [judulTugas, setJudulTugas] = useState("");
  const [deskripsiTugas, setDeskripsiTugas] = useState("");
  const [kelasTugas, setKelasTugas] = useState("");
  const [batasTugas, setBatasTugas] = useState("");

  const [fileLampiran, setFileLampiran] = useState<File | null>(null);

  useEffect(() => {
    loadData();
  }, []);

  async function loadData() {
    try {
      setLoading(true);
      setError("");

      const [guruRes, asesmenRes, tugasRes] = await Promise.all([
        fetch("/api/guru/me", { cache: "no-store" }),
        fetch("/api/guru/asesmen", { cache: "no-store" }),
        fetch("/api/guru/tugas", { cache: "no-store" }),
      ]);

      const guruData = await guruRes.json();
      const asesmenData = await asesmenRes.json();
      const tugasData = await tugasRes.json();

      if (!guruRes.ok) {
        throw new Error(guruData.message || "Gagal mengambil profil Guru.");
      }

      if (!asesmenRes.ok) {
        throw new Error(asesmenData.message || "Gagal mengambil asesmen.");
      }

      if (!tugasRes.ok) {
        throw new Error(tugasData.message || "Gagal mengambil tugas.");
      }

      setGuru(guruData.guru);
      setKelas(asesmenData.kelas || []);
      setAsesmen(asesmenData.asesmen || []);
      setTugas(tugasData.tugas || []);
    } catch (err: any) {
      setError(err.message || "Terjadi kesalahan saat memuat data.");
    } finally {
      setLoading(false);
    }
  }

  async function handleLogout() {
    try {
      await fetch("/api/guru/logout", { method: "POST" });
    } finally {
      window.location.href = "/login";
    }
  }

  function resetAsesmen() {
    setJudul("");
    setDeskripsi("");
    setKelasId("");
    setDurasi("60");
    setBatasWaktu("");
    setSoal([soalKosong()]);
  }

  function resetTugas() {
    setJudulTugas("");
    setDeskripsiTugas("");
    setKelasTugas("");
    setBatasTugas("");
    setFileLampiran(null);
  }

  function handlePilihFile(file: File | null) {
  setError("");

  if (!file) {
    setFileLampiran(null);
    return;
  }

  const extension = file.name.split(".").pop()?.toLowerCase();

  const allowedExtensions = [
    "pdf",
    "doc",
    "docx",
    "jpg",
    "jpeg",
    "png",
    "ppt",
    "pptx",
    "xls",
    "xlsx",
  ];

  if (!allowedExtensions.includes(extension || "")) {
    setError(
      "Format file tidak didukung. Gunakan PDF, Word, JPG, PNG, PowerPoint, atau Excel."
    );
    return;
  }

  if (file.size > MAX_SIZE) {
    setError("Ukuran file maksimal 10 MB.");
    return;
  }

  setFileLampiran(file);
}

  function formatUkuran(bytes: number) {
    if (bytes < 1024) return `${bytes} B`;
    if (bytes < 1024 * 1024) {
      return `${(bytes / 1024).toFixed(1)} KB`;
    }
    return `${(bytes / (1024 * 1024)).toFixed(2)} MB`;
  }

  async function uploadLampiran(): Promise<Lampiran> {
    if (!fileLampiran) {
      throw new Error("Pilih file terlebih dahulu.");
    }

    const formData = new FormData();
    formData.append("file", fileLampiran);

    const response = await fetch("/api/guru/upload", {
      method: "POST",
      body: formData,
    });

    const data = await response.json();

    if (!response.ok) {
      throw new Error(data.message || "Gagal mengunggah file.");
    }

    if (!data.file?.url || !data.file?.publicId) {
      throw new Error("Data file dari Cloudinary tidak lengkap.");
    }

    return data.file as Lampiran;
  }

  function updateSoal(
    index: number,
    field: keyof Soal,
    value: any
  ) {
    setSoal((prev) =>
      prev.map((item, i) =>
        i === index ? { ...item, [field]: value } : item
      )
    );
  }

  function updatePilihan(
    soalIndex: number,
    pilihanIndex: number,
    value: string
  ) {
    setSoal((prev) =>
      prev.map((item, i) =>
        i === soalIndex
          ? {
              ...item,
              pilihan: item.pilihan.map((p, j) =>
                j === pilihanIndex ? value : p
              ),
            }
          : item
      )
    );
  }

  function ubahTipeSoal(index: number, tipe: Soal["tipe"]) {
    setSoal((prev) =>
      prev.map((item, i) =>
        i === index
          ? {
              ...item,
              tipe,
              pilihan:
                tipe === "PILIHAN_GANDA" ? ["", "", "", ""] : [],
              kunciJawaban: 0,
            }
          : item
      )
    );
  }

  // STATUS ASESMEN BERDASARKAN DEADLINE
  function statusAsesmen(item: Asesmen) {
    const deadline = new Date(item.batasWaktu).getTime();

    if (Number.isFinite(deadline) && Date.now() >= deadline) {
      return "Tidak Aktif";
    }

    return item.status;
  }

  // STATUS TUGAS BERDASARKAN DEADLINE
  function statusTugas(item: Tugas) {
    const deadline = new Date(item.batasPengumpulan).getTime();

    if (Number.isFinite(deadline) && Date.now() >= deadline) {
      return "Tidak Aktif";
    }

    return item.status;
  }

  // SIMPAN ASESMEN
  async function handleBuatAsesmen(e: React.FormEvent) {
    e.preventDefault();
    setError("");
    setSuccess("");

    if (!judul.trim() || !kelasId || !batasWaktu) {
      setError("Judul, kelas, dan batas waktu wajib diisi.");
      return;
    }

    if (Number(durasi) < 1) {
      setError("Durasi minimal 1 menit.");
      return;
    }

    for (let i = 0; i < soal.length; i++) {
      const item = soal[i];

      if (!item.pertanyaan.trim()) {
        setError(`Pertanyaan nomor ${i + 1} belum diisi.`);
        return;
      }

      if (
        item.tipe === "PILIHAN_GANDA" &&
        item.pilihan.some((p) => !p.trim())
      ) {
        setError(`Lengkapi pilihan soal nomor ${i + 1}.`);
        return;
      }
    }

    try {
      setSaving(true);

      const response = await fetch("/api/guru/asesmen", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          judul,
          deskripsi,
          kelas: kelasId,
          durasi: Number(durasi),
          batasWaktu,
          soal,
          lampiran: null,
        }),
      });

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.message || "Gagal membuat asesmen.");
      }

      setSuccess("Asesmen berhasil dibuat.");
      resetAsesmen();
      setMode("LIST");
      setJenisDaftar("ASESMEN");

      await loadData();
    } catch (err: any) {
      setError(err.message || "Gagal membuat asesmen.");
    } finally {
      setSaving(false);
    }
  }

  // SIMPAN TUGAS
  async function handleKirimTugas(e: React.FormEvent) {
    e.preventDefault();
    setError("");
    setSuccess("");

    if (!judulTugas.trim() || !kelasTugas || !batasTugas || !fileLampiran) {
      setError("Judul, kelas, batas pengumpulan, dan file wajib diisi.");
      return;
    }

    try {
      setSaving(true);
      setUploading(true);

      const lampiran = await uploadLampiran();
      setUploading(false);

      const response = await fetch("/api/guru/tugas", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          judul: judulTugas,
          deskripsi: deskripsiTugas,
          kelas: kelasTugas,
          batasPengumpulan: batasTugas,
          lampiran,
        }),
      });

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.message || "Gagal mengirim tugas.");
      }

      setSuccess("Tugas berhasil dikirim dan disimpan.");
      resetTugas();
      setMode("LIST");
      setJenisDaftar("TUGAS");

      await loadData();
    } catch (err: any) {
      setError(err.message || "Gagal mengirim tugas.");
    } finally {
      setSaving(false);
      setUploading(false);
    }
  }

  // DETAIL ASESMEN
  async function bukaDetail(item: Asesmen) {
    try {
      setLoadingDetail(true);
      setError("");
      setSelectedAsesmen(item);
      setDetail(null);

      const response = await fetch(
        `/api/guru/asesmen/${item._id}`,
        { cache: "no-store" }
      );

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.message || "Gagal mengambil detail asesmen.");
      }

      setDetail(data.asesmen);
      setMode("DETAIL");
    } catch (err: any) {
      setError(err.message || "Gagal mengambil detail asesmen.");
      setSelectedAsesmen(null);
      setMode("LIST");
    } finally {
      setLoadingDetail(false);
    }
  }

  // HAPUS ASESMEN
  async function hapusAsesmen(item: Asesmen) {
    const yakin = window.confirm(
      `Yakin ingin menghapus asesmen "${item.judul}"? Data asesmen yang dihapus tidak dapat dikembalikan.`
    );

    if (!yakin) return;

    try {
      setDeletingAsesmen(item._id);
      setError("");
      setSuccess("");

      const response = await fetch(`/api/guru/asesmen/${item._id}`, {
        method: "DELETE",
      });

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.message || "Gagal menghapus asesmen.");
      }

      setAsesmen((prev) =>
        prev.filter((asesmenItem) => asesmenItem._id !== item._id)
      );

      setSuccess("Asesmen berhasil dihapus.");
    } catch (err: any) {
      setError(err.message || "Gagal menghapus asesmen.");
    } finally {
      setDeletingAsesmen(null);
    }
  }

  // DETAIL DAN HASIL TUGAS
  async function bukaDetailTugas(item: Tugas) {
    try {
      setLoadingDetail(true);
      setError("");
      setSelectedTugas(item);
      setDetailTugas(null);

      const response = await fetch(
        `/api/guru/tugas/${item._id}`,
        { cache: "no-store" }
      );

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.message || "Gagal mengambil detail tugas.");
      }

      setDetailTugas(data.tugas);
      setMode("DETAIL_TUGAS");
    } catch (err: any) {
      setError(err.message || "Gagal mengambil detail tugas.");
      setSelectedTugas(null);
      setMode("LIST");
    } finally {
      setLoadingDetail(false);
    }
  }

  // HAPUS TUGAS
  async function hapusTugas(item: Tugas) {
    const yakin = window.confirm(
      `Yakin ingin menghapus tugas "${item.judul}"? Data tugas dan pengumpulannya akan ikut terhapus.`
    );

    if (!yakin) return;

    try {
      setDeletingTugas(item._id);
      setError("");
      setSuccess("");

      const response = await fetch(`/api/guru/tugas/${item._id}`, {
        method: "DELETE",
      });

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.message || "Gagal menghapus tugas.");
      }

      setTugas((prev) =>
        prev.filter((tugasItem) => tugasItem._id !== item._id)
      );

      setSuccess("Tugas berhasil dihapus.");
    } catch (err: any) {
      setError(err.message || "Gagal menghapus tugas.");
    } finally {
      setDeletingTugas(null);
    }
  }

  function formatTanggal(tanggal: string) {
    return new Date(tanggal).toLocaleString("id-ID", {
      day: "2-digit",
      month: "long",
      year: "numeric",
      hour: "2-digit",
      minute: "2-digit",
    });
  }

  const menuItems = [
    { label: "Dashboard", href: "/guru", icon: LayoutDashboard },
    { label: "Lihat Siswa & Kelas", href: "/guru/kelas", icon: Users },
    { label: "Asesmen", href: "/guru/asesmen", icon: ClipboardCheck },
    { label: "Upload Materi", href: "/guru/upload-materi", icon: BookOpen },
    { label: "Tampilan Tugas", href: "/guru/tampilan-tugas", icon: FileText },
    { label: "Generate Nilai", href: "/guru/generate-nilai", icon: GraduationCap },
  ];

  const judulHalaman =
    mode === "DETAIL"
      ? "Detail Asesmen"
      : mode === "DETAIL_TUGAS"
        ? "Detail Tugas"
        : mode === "ASESMEN"
          ? "Buat Asesmen"
          : mode === "TUGAS"
            ? "Kirim Tugas"
            : "Asesmen";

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
            const active = item.href === "/guru/asesmen";

            return (
              <a
                key={item.href}
                href={item.href}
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

      {/* MAIN */}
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
                {judulHalaman}
              </h2>

              <p className="text-xs md:text-[13px] text-gray-400 mt-1">
                Kelola asesmen dan tugas pembelajaran siswa.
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

          {/* FORM ASESMEN */}
          {mode === "ASESMEN" && (
            <div>
              <button
                onClick={() => {
                  setMode("LIST");
                  resetAsesmen();
                }}
                className="mb-5 flex items-center gap-2 text-sm font-medium text-[#3925ED] hover:underline"
              >
                <ArrowLeft size={17} />
                Kembali
              </button>

              <form onSubmit={handleBuatAsesmen} className="space-y-6">
                <section className="rounded-xl bg-white p-5 md:p-7 shadow-sm border border-gray-100">
                  <h3 className="font-bold text-[#171044] mb-5">
                    Informasi Asesmen
                  </h3>

                  <div className="grid md:grid-cols-2 gap-4">
                    <div className="md:col-span-2">
                      <label className="block text-xs font-semibold text-gray-600 mb-2">
                        Judul Asesmen
                      </label>
                      <input
                        value={judul}
                        onChange={(e) => setJudul(e.target.value)}
                        placeholder="Contoh: Asesmen Bab 1"
                        className="w-full rounded-lg border border-gray-200 px-4 py-3 text-sm outline-none focus:border-[#3925ED]"
                        required
                      />
                    </div>

                    <div className="md:col-span-2">
                      <label className="block text-xs font-semibold text-gray-600 mb-2">
                        Deskripsi
                      </label>
                      <textarea
                        value={deskripsi}
                        onChange={(e) => setDeskripsi(e.target.value)}
                        rows={3}
                        placeholder="Tuliskan petunjuk asesmen..."
                        className="w-full rounded-lg border border-gray-200 px-4 py-3 text-sm outline-none focus:border-[#3925ED]"
                      />
                    </div>

                    <div>
                      <label className="block text-xs font-semibold text-gray-600 mb-2">
                        Kelas Tujuan
                      </label>
                      <select
                        value={kelasId}
                        onChange={(e) => setKelasId(e.target.value)}
                        required
                        className="w-full rounded-lg border border-gray-200 px-4 py-3 text-sm outline-none focus:border-[#3925ED]"
                      >
                        <option value="">Pilih kelas</option>
                        {kelas.map((item) => (
                          <option key={item._id} value={item._id}>
                            {item.tingkat} - {item.namaKelas}
                          </option>
                        ))}
                      </select>
                    </div>

                    <div>
                      <label className="block text-xs font-semibold text-gray-600 mb-2">
                        Durasi (menit)
                      </label>
                      <input
                        type="number"
                        min="1"
                        value={durasi}
                        onChange={(e) => setDurasi(e.target.value)}
                        required
                        className="w-full rounded-lg border border-gray-200 px-4 py-3 text-sm outline-none focus:border-[#3925ED]"
                      />
                    </div>

                    <div className="md:col-span-2">
                      <label className="block text-xs font-semibold text-gray-600 mb-2">
                        Batas Pengerjaan
                      </label>
                      <input
                        type="datetime-local"
                        value={batasWaktu}
                        onChange={(e) => setBatasWaktu(e.target.value)}
                        required
                        className="w-full rounded-lg border border-gray-200 px-4 py-3 text-sm outline-none focus:border-[#3925ED]"
                      />
                    </div>
                  </div>
                </section>

                <section className="rounded-xl bg-white p-5 md:p-7 shadow-sm border border-gray-100">
                  <div className="flex flex-wrap items-center justify-between gap-3 mb-5">
                    <div>
                      <h3 className="font-bold text-[#171044]">Daftar Soal</h3>
                      <p className="text-xs text-gray-400 mt-1">
                        Buat soal pilihan ganda atau esai.
                      </p>
                    </div>

                    <button
                      type="button"
                      onClick={() =>
                        setSoal((prev) => [...prev, soalKosong()])
                      }
                      className="flex items-center gap-2 rounded-lg bg-[#F0EEFF] px-3 py-2 text-xs font-semibold text-[#3925ED]"
                    >
                      <Plus size={15} />
                      Tambah Soal
                    </button>
                  </div>

                  <div className="space-y-5">
                    {soal.map((item, index) => (
                      <div
                        key={index}
                        className="rounded-xl border border-gray-200 p-4 md:p-5"
                      >
                        <div className="flex items-center justify-between mb-4">
                          <h4 className="text-sm font-bold text-[#171044]">
                            Soal {index + 1}
                          </h4>

                          {soal.length > 1 && (
                            <button
                              type="button"
                              onClick={() =>
                                setSoal((prev) =>
                                  prev.filter((_, i) => i !== index)
                                )
                              }
                              className="p-2 text-red-500 hover:bg-red-50 rounded-lg"
                            >
                              <Trash2 size={16} />
                            </button>
                          )}
                        </div>

                        <textarea
                          value={item.pertanyaan}
                          onChange={(e) =>
                            updateSoal(index, "pertanyaan", e.target.value)
                          }
                          rows={3}
                          placeholder="Tulis pertanyaan..."
                          className="w-full rounded-lg border border-gray-200 px-3 py-3 text-sm outline-none focus:border-[#3925ED]"
                          required
                        />

                        <div className="grid sm:grid-cols-2 gap-4 mt-4">
                          <div>
                            <label className="block text-xs font-semibold text-gray-600 mb-2">
                              Jenis Soal
                            </label>
                            <select
                              value={item.tipe}
                              onChange={(e) =>
                                ubahTipeSoal(
                                  index,
                                  e.target.value as Soal["tipe"]
                                )
                              }
                              className="w-full rounded-lg border border-gray-200 px-3 py-2.5 text-sm outline-none focus:border-[#3925ED]"
                            >
                              <option value="PILIHAN_GANDA">Pilihan Ganda</option>
                              <option value="ESAI">Esai</option>
                            </select>
                          </div>

                          <div>
                            <label className="block text-xs font-semibold text-gray-600 mb-2">
                              Poin
                            </label>
                            <input
                              type="number"
                              min="1"
                              value={item.poin}
                              onChange={(e) =>
                                updateSoal(index, "poin", Number(e.target.value))
                              }
                              className="w-full rounded-lg border border-gray-200 px-3 py-2.5 text-sm outline-none focus:border-[#3925ED]"
                            />
                          </div>
                        </div>

                        {item.tipe === "PILIHAN_GANDA" && (
                          <div className="mt-4">
                            <label className="block text-xs font-semibold text-gray-600 mb-3">
                              Pilihan Jawaban
                            </label>

                            <div className="space-y-2">
                              {item.pilihan.map((pilihan, pilihanIndex) => (
                                <div
                                  key={pilihanIndex}
                                  className="flex items-center gap-2"
                                >
                                  <input
                                    type="radio"
                                    name={`kunci-${index}`}
                                    checked={item.kunciJawaban === pilihanIndex}
                                    onChange={() =>
                                      updateSoal(
                                        index,
                                        "kunciJawaban",
                                        pilihanIndex
                                      )
                                    }
                                    className="accent-[#3925ED]"
                                  />

                                  <span className="w-5 text-xs font-semibold text-gray-500">
                                    {String.fromCharCode(65 + pilihanIndex)}.
                                  </span>

                                  <input
                                    value={pilihan}
                                    onChange={(e) =>
                                      updatePilihan(
                                        index,
                                        pilihanIndex,
                                        e.target.value
                                      )
                                    }
                                    placeholder={`Pilihan ${String.fromCharCode(
                                      65 + pilihanIndex
                                    )}`}
                                    className="flex-1 rounded-lg border border-gray-200 px-3 py-2.5 text-sm outline-none focus:border-[#3925ED]"
                                    required
                                  />
                                </div>
                              ))}
                            </div>

                            <p className="text-xs text-gray-400 mt-2">
                              Pilih lingkaran di samping jawaban yang benar.
                            </p>
                          </div>
                        )}
                      </div>
                    ))}
                  </div>
                </section>

                <div className="flex justify-end">
                  <button
                    type="submit"
                    disabled={saving}
                    className="flex items-center gap-2 rounded-lg bg-[#3925ED] px-6 py-3 text-sm font-semibold text-white hover:bg-[#2818C9] disabled:opacity-60"
                  >
                    <Save size={16} />
                    {saving ? "Menyimpan..." : "Simpan Asesmen"}
                  </button>
                </div>
              </form>
            </div>
          )}

          {/* FORM KIRIM TUGAS */}
          {mode === "TUGAS" && (
            <div>
              <button
                onClick={() => {
                  setMode("LIST");
                  resetTugas();
                }}
                className="mb-5 flex items-center gap-2 text-sm font-medium text-[#3925ED] hover:underline"
              >
                <ArrowLeft size={17} />
                Kembali
              </button>

              <form onSubmit={handleKirimTugas} className="space-y-6">
                <section className="rounded-xl bg-white p-5 md:p-7 shadow-sm border border-gray-100">
                  <h3 className="font-bold text-[#171044] mb-5">
                    Informasi Tugas
                  </h3>

                  <div className="grid md:grid-cols-2 gap-4">
                    <div className="md:col-span-2">
                      <label className="block text-xs font-semibold text-gray-600 mb-2">
                        Judul Tugas
                      </label>
                      <input
                        value={judulTugas}
                        onChange={(e) => setJudulTugas(e.target.value)}
                        placeholder="Contoh: Tugas Praktik Bab 1"
                        required
                        className="w-full rounded-lg border border-gray-200 px-4 py-3 text-sm outline-none focus:border-[#3925ED]"
                      />
                    </div>

                    <div className="md:col-span-2">
                      <label className="block text-xs font-semibold text-gray-600 mb-2">
                        Deskripsi / Instruksi Tugas
                      </label>
                      <textarea
                        value={deskripsiTugas}
                        onChange={(e) => setDeskripsiTugas(e.target.value)}
                        rows={4}
                        placeholder="Tuliskan petunjuk pengerjaan tugas..."
                        className="w-full rounded-lg border border-gray-200 px-4 py-3 text-sm outline-none focus:border-[#3925ED]"
                      />
                    </div>

                    <div>
                      <label className="block text-xs font-semibold text-gray-600 mb-2">
                        Kelas Tujuan
                      </label>
                      <select
                        value={kelasTugas}
                        onChange={(e) => setKelasTugas(e.target.value)}
                        required
                        className="w-full rounded-lg border border-gray-200 px-4 py-3 text-sm outline-none focus:border-[#3925ED]"
                      >
                        <option value="">Pilih kelas</option>
                        {kelas.map((item) => (
                          <option key={item._id} value={item._id}>
                            {item.tingkat} - {item.namaKelas}
                          </option>
                        ))}
                      </select>
                    </div>

                    <div>
                      <label className="block text-xs font-semibold text-gray-600 mb-2">
                        Batas Pengumpulan
                      </label>
                      <input
                        type="datetime-local"
                        value={batasTugas}
                        onChange={(e) => setBatasTugas(e.target.value)}
                        required
                        className="w-full rounded-lg border border-gray-200 px-4 py-3 text-sm outline-none focus:border-[#3925ED]"
                      />
                    </div>
                  </div>
                </section>

                <section className="rounded-xl bg-white p-5 md:p-7 shadow-sm border border-gray-100">
                  <h3 className="font-bold text-[#171044] mb-2">
                    Lampiran File Tugas
                  </h3>

                  <p className="text-xs text-gray-400 mb-5">
                    Upload dokumen instruksi atau file yang harus dikerjakan siswa.
                  </p>

                  {!fileLampiran ? (
                    <label className="flex flex-col items-center justify-center gap-3 rounded-xl border-2 border-dashed border-[#D9D4FF] bg-[#FAF9FF] px-5 py-8 cursor-pointer hover:bg-[#F4F2FF] transition">
                      <div className="rounded-full bg-[#F0EEFF] p-4 text-[#3925ED]">
                        <FileUp size={26} />
                      </div>

                      <div className="text-center">
                        <p className="text-sm font-semibold text-[#171044]">
                          Pilih file untuk diunggah
                        </p>
                       <p className="text-xs text-gray-400 mt-1">
  PDF, DOC, DOCX, JPG, JPEG, PNG, PPT, PPTX, XLS, XLSX
</p>

<p className="text-xs text-gray-400 mt-1">
  Maksimal 10 MB
</p>
                    
                      </div>

                      <input
  type="file"
  accept=".pdf,.doc,.docx,.jpg,.jpeg,.png,.ppt,.pptx,.xls,.xlsx"
  className="hidden"
  onChange={(e) => {
    handlePilihFile(e.target.files?.[0] || null);
    e.target.value = "";
  }}
/>
                    </label>
                  ) : (
                    <div className="flex items-center gap-3 rounded-xl border border-[#E5E1FF] bg-[#F7F6FF] p-4">
                      <div className="rounded-lg bg-white p-3 text-[#3925ED]">
                        <FileText size={24} />
                      </div>

                      <div className="flex-1 min-w-0">
                        <p className="text-sm font-semibold text-[#171044] truncate">
                          {fileLampiran.name}
                        </p>
                        <p className="text-xs text-gray-400 mt-1">
                          {formatUkuran(fileLampiran.size)}
                        </p>
                      </div>

                      <button
                        type="button"
                        onClick={() => setFileLampiran(null)}
                        className="rounded-lg p-2 text-red-500 hover:bg-red-50"
                      >
                        <X size={18} />
                      </button>
                    </div>
                  )}
                </section>

                <div className="flex justify-end">
                  <button
                    type="submit"
                    disabled={saving}
                    className="flex items-center gap-2 rounded-lg bg-[#3925ED] px-6 py-3 text-sm font-semibold text-white hover:bg-[#2818C9] disabled:opacity-60"
                  >
                    <FileUp size={16} />
                    {uploading
                      ? "Mengunggah file..."
                      : saving
                        ? "Menyimpan..."
                        : "Kirim Tugas"}
                  </button>
                </div>
              </form>
            </div>
          )}

          {/* DETAIL ASESMEN */}
          {mode === "DETAIL" && (
            <div>
              <button
                onClick={() => {
                  setMode("LIST");
                  setSelectedAsesmen(null);
                  setDetail(null);
                }}
                className="mb-5 flex items-center gap-2 text-sm font-medium text-[#3925ED] hover:underline"
              >
                <ArrowLeft size={17} />
                Kembali ke daftar
              </button>

              {loadingDetail || !detail ? (
                <div className="rounded-xl bg-white p-10 text-center text-sm text-gray-400">
                  Memuat detail asesmen...
                </div>
              ) : (
                <>
                  <section className="rounded-xl bg-white p-5 md:p-7 shadow-sm border border-gray-100 mb-6">
                    <h3 className="text-lg font-bold text-[#171044]">
                      {detail.judul}
                    </h3>

                    <p className="text-sm text-gray-500 mt-1">
                      {detail.deskripsi || "Tidak ada deskripsi."}
                    </p>

                    <div className="grid grid-cols-2 md:grid-cols-4 gap-4 mt-6">
                      <div className="rounded-lg bg-[#F7F7FC] p-3">
                        <p className="text-xs text-gray-400">Kelas</p>
                        <p className="text-sm font-semibold text-[#171044] mt-1">
                          {detail.kelas?.namaKelas || "-"}
                        </p>
                      </div>

                      <div className="rounded-lg bg-[#F7F7FC] p-3">
                        <p className="text-xs text-gray-400">Jumlah soal</p>
                        <p className="text-sm font-semibold text-[#171044] mt-1">
                          {detail.soal?.length || 0} soal
                        </p>
                      </div>

                      <div className="rounded-lg bg-[#F7F7FC] p-3">
                        <p className="text-xs text-gray-400">Durasi</p>
                        <p className="text-sm font-semibold text-[#171044] mt-1">
                          {detail.durasi} menit
                        </p>
                      </div>

                      <div className="rounded-lg bg-[#F7F7FC] p-3">
                        <p className="text-xs text-gray-400">Batas waktu</p>
                        <p className="text-sm font-semibold text-[#171044] mt-1">
                          {formatTanggal(detail.batasWaktu)}
                        </p>
                      </div>
                    </div>
                  </section>

                  <section className="rounded-xl bg-white p-5 md:p-7 shadow-sm border border-gray-100">
                    <h3 className="font-bold text-[#171044] mb-4">
                      Daftar Soal
                    </h3>

                    {!detail.soal?.length ? (
                      <p className="text-sm text-gray-400 py-5 text-center">
                        Belum ada soal pada asesmen ini.
                      </p>
                    ) : (
                      <div className="space-y-4">
                        {detail.soal.map((item: any, index: number) => (
                          <div
                            key={item._id || index}
                            className="rounded-lg border border-gray-100 p-4"
                          >
                            <div className="flex justify-between gap-3 mb-2">
                              <p className="text-sm font-semibold text-[#171044]">
                                {index + 1}. {item.pertanyaan}
                              </p>
                              <span className="text-xs text-gray-400 whitespace-nowrap">
                                {item.poin} poin
                              </span>
                            </div>

                            <p className="text-xs text-[#3925ED] mb-2">
                              {item.tipe === "ESAI"
                                ? "Esai"
                                : "Pilihan Ganda"}
                            </p>

                            {item.tipe === "PILIHAN_GANDA" &&
                              item.pilihan?.map((p: any, i: number) => {
                                const teks =
                                  typeof p === "string" ? p : p.teks;
                                const benar =
                                  typeof p === "object" && p.benar;

                                return (
                                  <p
                                    key={i}
                                    className={`rounded-md px-3 py-2 text-xs mb-2 ${
                                      benar
                                        ? "bg-green-50 text-green-700"
                                        : "bg-gray-50 text-gray-600"
                                    }`}
                                  >
                                    {String.fromCharCode(65 + i)}. {teks}
                                    {benar ? " (Kunci jawaban)" : ""}
                                  </p>
                                );
                              })}
                          </div>
                        ))}
                      </div>
                    )}
                  </section>
                </>
              )}
            </div>
          )}

          {/* DETAIL TUGAS */}
          {mode === "DETAIL_TUGAS" && (
            <div>
              <button
                onClick={() => {
                  setMode("LIST");
                  setSelectedTugas(null);
                  setDetailTugas(null);
                }}
                className="mb-5 flex items-center gap-2 text-sm font-medium text-[#B34AA5] hover:underline"
              >
                <ArrowLeft size={17} />
                Kembali ke daftar
              </button>

              {loadingDetail || !detailTugas ? (
                <div className="rounded-xl bg-white p-10 text-center text-sm text-gray-400">
                  Memuat detail tugas...
                </div>
              ) : (
                <section className="rounded-xl bg-white p-5 md:p-7 shadow-sm border border-gray-100">
                  <div className="flex items-start justify-between gap-3">
                    <div>
                      <h3 className="text-lg font-bold text-[#171044]">
                        {detailTugas.judul}
                      </h3>

                      <p className="text-sm text-gray-500 mt-2">
                        {detailTugas.deskripsi || "Tidak ada deskripsi."}
                      </p>
                    </div>

                    <span
                      className={`rounded-full px-3 py-1 text-[11px] font-semibold ${
                        statusTugas(detailTugas) === "AKTIF"
                          ? "bg-green-50 text-green-700"
                          : "bg-gray-100 text-gray-500"
                      }`}
                    >
                      {statusTugas(detailTugas)}
                    </span>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 mt-6">
                    <div className="rounded-lg bg-[#F7F7FC] p-3">
                      <p className="text-xs text-gray-400">Kelas</p>
                      <p className="text-sm font-semibold text-[#171044] mt-1">
                        {detailTugas.kelas?.tingkat}{" "}
                        {detailTugas.kelas?.namaKelas}
                      </p>
                    </div>

                    <div className="rounded-lg bg-[#F7F7FC] p-3">
                      <p className="text-xs text-gray-400">
                        Batas Pengumpulan
                      </p>
                      <p className="text-sm font-semibold text-[#171044] mt-1">
                        {formatTanggal(detailTugas.batasPengumpulan)}
                      </p>
                    </div>
                  </div>

                  {detailTugas.lampiran?.url && (
                    <div className="mt-6">
                      <p className="text-sm font-bold text-[#171044] mb-3">
                        File Instruksi Tugas
                      </p>

                      <a
                        href={detailTugas.lampiran.url}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="flex items-center gap-3 rounded-lg bg-[#F7F6FF] border border-[#E5E1FF] p-4 text-[#3925ED] hover:bg-[#F0EEFF]"
                      >
                        <FileText size={22} />

                        <span className="flex-1 text-sm font-medium truncate">
                          {detailTugas.lampiran.nama}
                        </span>

                        <Eye size={17} />
                      </a>
                    </div>
                  )}
                </section>
              )}
            </div>
          )}

          {/* DAFTAR UTAMA */}
          {mode === "LIST" && (
            <div className="space-y-7">
              <div>
                <h3 className="text-base font-bold text-[#171044]">
                  Kelola Asesmen & Tugas
                </h3>
                <p className="text-xs text-gray-400 mt-1">
                  Pantau asesmen dan tugas yang telah dibuat serta kelola pembelajaran siswa.
                </p>
              </div>

              {/* STATISTIK */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-5">
                <div className="rounded-xl bg-white border border-gray-100 p-5 shadow-sm">
                  <div className="flex items-center justify-between">
                    <div>
                      <p className="text-xs text-gray-400">Total Asesmen</p>
                      <p className="text-2xl font-bold text-[#3925ED] mt-2">
                        {asesmen.length}
                      </p>
                    </div>
                    <div className="w-12 h-12 rounded-xl bg-[#F0EEFF] flex items-center justify-center text-[#3925ED]">
                      <ClipboardCheck size={24} />
                    </div>
                  </div>
                </div>

                <div className="rounded-xl bg-white border border-gray-100 p-5 shadow-sm">
                  <div className="flex items-center justify-between">
                    <div>
                      <p className="text-xs text-gray-400">Total Tugas</p>
                      <p className="text-2xl font-bold text-[#B34AA5] mt-2">
                        {tugas.length}
                      </p>
                    </div>
                    <div className="w-12 h-12 rounded-xl bg-[#FCEBFA] flex items-center justify-center text-[#B34AA5]">
                      <FileText size={24} />
                    </div>
                  </div>
                </div>
              </div>

              {/* AKSI */}
              <div>
                <h3 className="text-sm font-bold text-[#171044] mb-4">
                  Kelola Pembelajaran
                </h3>

                <div className="grid md:grid-cols-2 gap-5">
                  <button
                    onClick={() => {
                      setError("");
                      setSuccess("");
                      resetAsesmen();
                      setMode("ASESMEN");
                    }}
                    className="rounded-xl bg-white border border-gray-100 p-6 shadow-sm text-left hover:border-[#3925ED] transition"
                  >
                    <div className="w-12 h-12 rounded-xl bg-[#F0EEFF] flex items-center justify-center text-[#3925ED] mb-4">
                      <ClipboardCheck size={25} />
                    </div>

                    <h3 className="font-bold text-[#171044]">
                      Buat Asesmen
                    </h3>

                    <p className="text-xs text-gray-400 mt-2">
                      Buat soal pilihan ganda atau esai yang dikerjakan siswa langsung di LMS.
                    </p>

                    <span className="inline-flex items-center gap-2 mt-5 text-xs font-semibold text-[#3925ED]">
                      <Plus size={15} />
                      Buat Asesmen
                    </span>
                  </button>

                  <button
                    onClick={() => {
                      setError("");
                      setSuccess("");
                      resetTugas();
                      setMode("TUGAS");
                    }}
                    className="rounded-xl bg-white border border-gray-100 p-6 shadow-sm text-left hover:border-[#D98BCF] transition"
                  >
                    <div className="w-12 h-12 rounded-xl bg-[#FCEBFA] flex items-center justify-center text-[#B34AA5] mb-4">
                      <FileUp size={25} />
                    </div>

                    <h3 className="font-bold text-[#171044]">
                      Kirim Tugas
                    </h3>

                    <p className="text-xs text-gray-400 mt-2">
                      Kirim instruksi dan file tugas kepada siswa tanpa perlu membuat soal.
                    </p>

                    <span className="inline-flex items-center gap-2 mt-5 text-xs font-semibold text-[#B34AA5]">
                      <Plus size={15} />
                      Kirim Tugas
                    </span>
                  </button>
                </div>
              </div>

              {/* DAFTAR ASESMEN DAN TUGAS */}
              <div>
                <h3 className="text-sm font-bold text-[#171044] mb-4">
                  Daftar Asesmen & Tugas
                </h3>

                {loading ? (
                  <div className="rounded-xl bg-white py-10 text-center text-sm text-gray-400">
                    Memuat data...
                  </div>
                ) : (
                  <div className="grid grid-cols-1 xl:grid-cols-2 gap-5">
                    {/* DAFTAR ASESMEN */}
                    <section className="rounded-xl bg-white border border-gray-100 p-5 md:p-6 shadow-sm">
                      <div className="flex items-center justify-between gap-3 mb-5">
                        <div>
                          <h3 className="font-bold text-[#171044]">
                            Daftar Asesmen
                          </h3>
                          <p className="text-xs text-gray-400 mt-1">
                            Asesmen yang telah dibuat.
                          </p>
                        </div>

                        <span className="rounded-full bg-[#F0EEFF] px-3 py-1 text-xs font-bold text-[#3925ED]">
                          {asesmen.length}
                        </span>
                      </div>

                      {asesmen.length === 0 ? (
                        <div className="py-10 text-center">
                          <ClipboardCheck
                            size={30}
                            className="mx-auto text-gray-300 mb-3"
                          />
                          <p className="text-sm font-semibold text-[#171044]">
                            Belum ada asesmen
                          </p>
                          <p className="text-xs text-gray-400 mt-1">
                            Asesmen yang dibuat akan muncul di sini.
                          </p>
                        </div>
                      ) : (
                        <div className="space-y-4">
                          {asesmen.map((item) => {
                            const status = statusAsesmen(item);
                            const aktif = status === "AKTIF";

                            return (
                              <div
                                key={item._id}
                                className="rounded-xl border border-gray-100 p-4"
                              >
                                <div className="flex items-start justify-between gap-3">
                                  <div className="min-w-0">
                                    <h4 className="font-bold text-sm text-[#171044]">
                                      {item.judul}
                                    </h4>
                                    <p className="text-xs text-gray-400 mt-1">
                                      {item.kelas?.tingkat} {item.kelas?.namaKelas}
                                    </p>
                                  </div>

                                  <span
                                    className={`shrink-0 rounded-full px-3 py-1 text-[11px] font-semibold ${
                                      aktif
                                        ? "bg-green-50 text-green-700"
                                        : "bg-gray-100 text-gray-500"
                                    }`}
                                  >
                                    {status}
                                  </span>
                                </div>

                                <p className="text-xs text-gray-500 mt-3 line-clamp-2">
                                  {item.deskripsi || "Tidak ada deskripsi."}
                                </p>

                                <div className="grid grid-cols-3 gap-2 mt-4">
                                  <div className="rounded-lg bg-[#F7F7FC] p-3">
                                    <p className="text-[11px] text-gray-400">
                                      Soal
                                    </p>
                                    <p className="text-sm font-bold text-[#171044] mt-1">
                                      {item.soal?.length || 0}
                                    </p>
                                  </div>

                                  <div className="rounded-lg bg-[#F7F7FC] p-3">
                                    <p className="text-[11px] text-gray-400">
                                      Durasi
                                    </p>
                                    <p className="text-sm font-bold text-[#171044] mt-1">
                                      {item.durasi} menit
                                    </p>
                                  </div>

                                  <div className="rounded-lg bg-[#F7F7FC] p-3">
                                    <p className="text-[11px] text-gray-400">
                                      Peserta
                                    </p>
                                    <p className="text-sm font-bold text-[#171044] mt-1">
                                      {item.pengumpulan?.length || 0}
                                    </p>
                                  </div>
                                </div>

                                <div className="flex items-center gap-2 mt-4 text-xs text-gray-400">
                                  <CalendarDays size={14} />
                                  <span>
                                    Batas: {formatTanggal(item.batasWaktu)}
                                  </span>
                                </div>

                                <div className="flex gap-2 mt-4">
                                  <button
                                    onClick={() => bukaDetail(item)}
                                    disabled={loadingDetail}
                                    className="flex-1 flex items-center justify-center gap-2 rounded-lg border border-[#3925ED] py-2.5 text-xs font-semibold text-[#3925ED] hover:bg-[#F0EEFF] disabled:opacity-50"
                                  >
                                    <Eye size={15} />
                                    Lihat Detail
                                  </button>

                                  <button
                                    onClick={() => hapusAsesmen(item)}
                                    disabled={deletingAsesmen === item._id}
                                    className="flex items-center justify-center gap-2 rounded-lg border border-red-200 px-4 py-2.5 text-xs font-semibold text-red-500 hover:bg-red-50 disabled:opacity-50"
                                  >
                                    <Trash2 size={15} />
                                    {deletingAsesmen === item._id
                                      ? "Menghapus..."
                                      : "Hapus"}
                                  </button>
                                </div>
                              </div>
                            );
                          })}
                        </div>
                      )}
                    </section>

                    {/* DAFTAR TUGAS */}
                    <section className="rounded-xl bg-white border border-gray-100 p-5 md:p-6 shadow-sm">
                      <div className="flex items-center justify-between gap-3 mb-5">
                        <div>
                          <h3 className="font-bold text-[#171044]">
                            Daftar Tugas
                          </h3>
                          <p className="text-xs text-gray-400 mt-1">
                            Tugas yang telah dikirim.
                          </p>
                        </div>

                        <span className="rounded-full bg-[#FCEBFA] px-3 py-1 text-xs font-bold text-[#B34AA5]">
                          {tugas.length}
                        </span>
                      </div>

                      {tugas.length === 0 ? (
                        <div className="py-10 text-center">
                          <ClipboardList
                            size={30}
                            className="mx-auto text-gray-300 mb-3"
                          />
                          <p className="text-sm font-semibold text-[#171044]">
                            Belum ada tugas
                          </p>
                          <p className="text-xs text-gray-400 mt-1">
                            Tugas yang kamu kirim akan muncul di sini.
                          </p>
                        </div>
                      ) : (
                        <div className="space-y-4">
                          {tugas.map((item) => {
                            const status = statusTugas(item);
                            const aktif = status === "AKTIF";

                            return (
                              <div
                                key={item._id}
                                className="rounded-xl border border-gray-100 p-4"
                              >
                                <div className="flex items-start justify-between gap-3">
                                  <div className="min-w-0">
                                    <h4 className="font-bold text-sm text-[#171044]">
                                      {item.judul}
                                    </h4>
                                    <p className="text-xs text-gray-400 mt-1">
                                      {item.kelas?.tingkat} {item.kelas?.namaKelas}
                                    </p>
                                  </div>

                                  <span
                                    className={`shrink-0 rounded-full px-3 py-1 text-[11px] font-semibold ${
                                      aktif
                                        ? "bg-green-50 text-green-700"
                                        : "bg-gray-100 text-gray-500"
                                    }`}
                                  >
                                    {status}
                                  </span>
                                </div>

                                <p className="text-xs text-gray-500 mt-3 line-clamp-2">
                                  {item.deskripsi || "Tidak ada deskripsi."}
                                </p>

                                <div className="grid grid-cols-3 gap-2 mt-4">
                                  <div className="rounded-lg bg-[#F7F7FC] p-3">
                                    <p className="text-[11px] text-gray-400">
                                      Lampiran
                                    </p>
                                    <p className="text-sm font-bold text-[#171044] mt-1">
                                      {item.lampiran?.url ? "Ada" : "Tidak ada"}
                                    </p>
                                  </div>

                                  <div className="rounded-lg bg-[#F7F7FC] p-3">
                                    <p className="text-[11px] text-gray-400">
                                      Pengumpulan
                                    </p>
                                    <p className="text-sm font-bold text-[#171044] mt-1">
                                      {item.pengumpulan?.length || 0}
                                    </p>
                                  </div>

                                  <div className="rounded-lg bg-[#F7F7FC] p-3">
                                    <p className="text-[11px] text-gray-400">
                                      Kelas
                                    </p>
                                    <p className="text-sm font-bold text-[#171044] mt-1 truncate">
                                      {item.kelas?.namaKelas || "-"}
                                    </p>
                                  </div>
                                </div>

                                {item.lampiran?.url && (
                                  <a
                                    href={item.lampiran.url}
                                    target="_blank"
                                    rel="noopener noreferrer"
                                    className="flex items-center gap-2 mt-4 rounded-lg bg-[#F7F6FF] px-3 py-3 text-xs text-[#3925ED] hover:bg-[#F0EEFF]"
                                  >
                                    <FileText size={16} />
                                    <span className="flex-1 truncate">
                                      {item.lampiran.nama}
                                    </span>
                                    <Eye size={15} />
                                  </a>
                                )}

                                <div className="flex items-center gap-2 mt-4 text-xs text-gray-400">
                                  <CalendarDays size={14} />
                                  <span>
                                    Batas: {formatTanggal(item.batasPengumpulan)}
                                  </span>
                                </div>

                                <div className="flex gap-2 mt-4">
                                  <button
                                    onClick={() => bukaDetailTugas(item)}
                                    disabled={loadingDetail}
                                    className="flex-1 flex items-center justify-center gap-2 rounded-lg border border-[#B34AA5] py-2.5 text-xs font-semibold text-[#B34AA5] hover:bg-[#FCEBFA] disabled:opacity-50"
                                  >
                                    <Eye size={15} />
                                    Lihat Detail
                                  </button>

                                  <button
                                    onClick={() => hapusTugas(item)}
                                    disabled={deletingTugas === item._id}
                                    className="flex items-center justify-center gap-2 rounded-lg border border-red-200 px-4 py-2.5 text-xs font-semibold text-red-500 hover:bg-red-50 disabled:opacity-50"
                                  >
                                    <Trash2 size={15} />
                                    {deletingTugas === item._id
                                      ? "Menghapus..."
                                      : "Hapus"}
                                  </button>
                                </div>
                              </div>
                            );
                          })}
                        </div>
                      )}
                    </section>
                  </div>
                )}
              </div>
            </div>
          )}
        </main>
      </div>
    </div>
  );
}
