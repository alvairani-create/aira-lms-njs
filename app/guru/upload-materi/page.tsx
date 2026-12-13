
"use client";

import { useEffect, useRef, useState } from "react";
import {
  LayoutDashboard,
  Users,
  ClipboardCheck,
  BookOpen,
  FileText,
  GraduationCap,
  Menu,
  UploadCloud,
  FileUp,
  FileText as FileIcon,
  Video,
  Presentation,
  Pencil,
  Trash2,
  X,
  Save,
  Plus,
  Download,
  AlertCircle,
  CheckCircle2,
} from "lucide-react";

type Guru = {
  _id: string;
  name: string;
  email: string;
  nip?: string;
  mapel?: {
    namaMapel: string;
    kodeMapel: string;
  };
};

type Kelas = {
  _id: string;
  namaKelas: string;
  tingkat: string;
};

type Lampiran = {
  nama: string;
  url: string;
  format: string;
  ukuran: number;
};

type Materi = {
  _id: string;
  judul: string;
  kategori: string;
  deskripsi?: string;
  kelas: (Kelas | string)[];
  guru?: Guru | string;
  lampiran: Lampiran;
  createdAt: string;
};

const initialForm = {
  judul: "",
  kategori: "Modul",
  deskripsi: "",
  kelasId: "",
};

const categories = [
  "Modul",
  "Presentasi",
  "Video",
  "Lainnya",
];

export default function UploadMateriPage() {
  const [guru, setGuru] = useState<Guru | null>(null);
  const [kelas, setKelas] = useState<Kelas[]>([]);
  const [materi, setMateri] = useState<Materi[]>([]);

  const [form, setForm] = useState(initialForm);
  const [file, setFile] = useState<File | null>(null);
  const [editingId, setEditingId] = useState<string | null>(null);

  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [dragging, setDragging] = useState(false);

  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");

  const fileInputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    loadData();
  }, []);

  async function loadData() {
    try {
      setLoading(true);
      setError("");

      const [
        guruResponse,
        kelasResponse,
        materiResponse,
      ] = await Promise.all([
       fetch("/api/guru/me"),
fetch("/api/guru/kelas"),
fetch("/api/guru/materi"),
      ]);

      const guruData = await guruResponse.json();
      const kelasData = await kelasResponse.json();
      const materiData = await materiResponse.json();

      if (!guruResponse.ok) {
        throw new Error(
          guruData.message || "Gagal mengambil profil Guru"
        );
      }

      if (!kelasResponse.ok) {
        throw new Error(
          kelasData.message || "Gagal mengambil data kelas"
        );
      }

      if (!materiResponse.ok) {
        throw new Error(
          materiData.message || "Gagal mengambil materi"
        );
      }

      setGuru(guruData.guru);
      setKelas(kelasData.kelas || []);
      setMateri(materiData.materi || []);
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

    if (routes[name]) {
      window.location.href = routes[name];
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

  function selectFile(selectedFile?: File) {
    if (!selectedFile) return;

    const allowedExtensions = [
      "pdf",
      "ppt",
      "pptx",
      "doc",
      "docx",
      "zip",
      "mp4",
    ];

    const extension = selectedFile.name
      .split(".")
      .pop()
      ?.toLowerCase();

    if (!extension || !allowedExtensions.includes(extension)) {
      setError("Format file tidak didukung.");
      return;
    }

    if (selectedFile.size > 20 * 1024 * 1024) {
      setError("Ukuran file maksimal 20 MB.");
      return;
    }

    setError("");
    setFile(selectedFile);
  }

  function resetForm() {
    setForm(initialForm);
    setFile(null);
    setEditingId(null);

    if (fileInputRef.current) {
      fileInputRef.current.value = "";
    }
  }

  function handleEdit(item: Materi) {
    const kelasId = Array.isArray(item.kelas)
      ? typeof item.kelas[0] === "string"
        ? item.kelas[0]
        : item.kelas[0]?._id || ""
      : "";

    setForm({
      judul: item.judul,
      kategori: item.kategori,
      deskripsi: item.deskripsi || "",
      kelasId,
    });

    setEditingId(item._id);
    setFile(null);
    setError("");
    setSuccess("");

    window.scrollTo({
      top: 0,
      behavior: "smooth",
    });
  }

  async function handleSubmit(
    e: React.FormEvent<HTMLFormElement>
  ) {
    e.preventDefault();

    setError("");
    setSuccess("");

    if (!form.judul.trim()) {
      setError("Judul materi wajib diisi.");
      return;
    }

    if (!form.kelasId) {
      setError("Pilih kelas tujuan materi.");
      return;
    }

    if (!editingId && !file) {
      setError("Silakan pilih file materi terlebih dahulu.");
      return;
    }

    try {
      setSaving(true);

      const formData = new FormData();

      formData.append("judul", form.judul);
      formData.append("kategori", form.kategori);
      formData.append("deskripsi", form.deskripsi);
      formData.append("kelasId", form.kelasId);

      if (editingId) {
        formData.append("id", editingId);
      }

      if (file) {
        formData.append("file", file);
      }

      const response = await fetch("/api/guru/materi", {
        method: editingId ? "PATCH" : "POST",
        body: formData,
      });

      const data = await response.json();

      if (!response.ok) {
        throw new Error(
          data.message || "Gagal menyimpan materi."
        );
      }

      setSuccess(data.message);
      resetForm();

      await loadData();
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : "Terjadi kesalahan."
      );
    } finally {
      setSaving(false);
    }
  }

  async function handleDelete(id: string) {
    const confirmed = window.confirm(
      "Apakah kamu yakin ingin menghapus materi ini?"
    );

    if (!confirmed) return;

    try {
      setError("");
      setSuccess("");

      const response = await fetch("/api/guru/materi", {
        method: "DELETE",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({ id }),
      });

      const data = await response.json();

      if (!response.ok) {
        throw new Error(
          data.message || "Gagal menghapus materi."
        );
      }

      setSuccess(data.message);

      setMateri((previous) =>
        previous.filter((item) => item._id !== id)
      );

      if (editingId === id) {
        resetForm();
      }
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : "Terjadi kesalahan."
      );
    }
  }

  function formatDate(date: string) {
    return new Date(date).toLocaleDateString("id-ID", {
      day: "numeric",
      month: "long",
      year: "numeric",
    });
  }

  function formatSize(size: number) {
    if (size < 1024 * 1024) {
      return `${(size / 1024).toFixed(0)} KB`;
    }

    return `${(size / (1024 * 1024)).toFixed(2)} MB`;
  }

  function getCategoryIcon(category: string) {
    if (category === "Video") return Video;
    if (category === "Presentasi") return Presentation;
    if (category === "Modul") return FileIcon;
    return FileUp;
  }

  function getNamaKelas(item: Materi) {
    if (!Array.isArray(item.kelas)) return "-";

    return item.kelas
      .map((kelasItem) =>
        typeof kelasItem === "string"
          ? ""
          : kelasItem?.namaKelas || ""
      )
      .filter(Boolean)
      .join(", ") || "-";
  }

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-[#F7F7FC]">
        <p className="font-semibold text-[#171044]">
          Memuat halaman Upload Materi...
        </p>
      </div>
    );
  }

  if (!guru) {
    return (
      <div className="min-h-screen flex flex-col items-center justify-center bg-[#F7F7FC] p-6">
        <p className="text-red-600 font-semibold mb-4">
          {error || "Data Guru tidak ditemukan."}
        </p>

        <button
          onClick={() => (window.location.href = "/login")}
          className="bg-[#3925ED] text-white px-5 py-2 rounded-lg"
        >
          Kembali ke Login
        </button>
      </div>
    );
  }

  const menuItems = [
    { name: "Dashboard", icon: LayoutDashboard },
    { name: "Lihat Siswa & Kelas", icon: Users },
    { name: "Asesmen", icon: ClipboardCheck },
    { name: "Upload Materi", icon: BookOpen },
    { name: "Tampilan Tugas", icon: FileText },
    { name: "Generate Nilai", icon: GraduationCap },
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
            const active = item.name === "Upload Materi";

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

        <div className="mt-auto px-5 pb-8">
          <div className="border-t border-white/30 pt-5">
            <button
              onClick={handleLogout}
              className="text-xs font-medium text-white hover:text-pink-300 transition"
            >
              Logout
            </button>
          </div>
        </div>
      </aside>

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
                Upload Materi
              </h2>

              <p className="text-xs md:text-[13px] text-gray-400 mt-1">
                Upload dan kelola materi pembelajaran untuk siswa.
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
          {/* ALERT */}
          {error && (
            <div className="mb-5 p-4 bg-red-50 border border-red-200 rounded-lg flex items-center gap-2 text-sm text-red-700">
              <AlertCircle size={18} />
              {error}
            </div>
          )}

          {success && (
            <div className="mb-5 p-4 bg-green-50 border border-green-200 rounded-lg flex items-center gap-2 text-sm text-green-700">
              <CheckCircle2 size={18} />
              {success}
            </div>
          )}

          {/* PANEL UNGU */}
          <section className="bg-[#E9C2EF] p-5 md:p-7 rounded-sm">
            <div className="flex items-center justify-between mb-4">
              <h3 className="text-lg font-bold text-[#171044]">
                Daftar Materi
              </h3>

              <span className="text-xs text-[#59415F]">
                {materi.length} Materi
              </span>
            </div>

            {/* TABEL MATERI */}
            <div className="bg-white overflow-x-auto">
              <table className="w-full min-w-[650px] text-left">
                <thead>
                  <tr className="bg-[#E5E5EA] text-[#171044] text-xs">
                    <th className="px-4 py-4 font-semibold">
                      Judul Materi
                    </th>
                    <th className="px-4 py-4 font-semibold">
                      Kategori
                    </th>
                    <th className="px-4 py-4 font-semibold">
                      Kelas
                    </th>
                    <th className="px-4 py-4 font-semibold">
                      Tgl Upload
                    </th>
                    <th className="px-4 py-4 font-semibold text-center">
                      Aksi
                    </th>
                  </tr>
                </thead>

                <tbody>
                  {materi.length === 0 ? (
                    <tr>
                      <td
                        colSpan={5}
                        className="text-center py-12 text-sm text-gray-500"
                      >
                        Belum ada materi yang diunggah.
                      </td>
                    </tr>
                  ) : (
                    materi.map((item) => {
                      const Icon = getCategoryIcon(item.kategori);
                      const namaKelas = getNamaKelas(item);

                      return (
                        <tr
                          key={item._id}
                          className="border-b border-gray-100 text-xs text-[#242424]"
                        >
                          <td className="px-4 py-4">
                            <div className="flex items-center gap-3">
                              <div className="w-8 h-8 rounded-full bg-[#F2E5FA] flex items-center justify-center text-[#3925ED] shrink-0">
                                <Icon size={17} />
                              </div>

                              <div className="min-w-0">
                                <p className="font-semibold">
                                  {item.judul}
                                </p>

                                <p className="text-gray-400 mt-1">
                                  {item.lampiran?.nama}
                                </p>
                              </div>
                            </div>
                          </td>

                          <td className="px-4 py-4">
                            {item.kategori}
                          </td>

                          <td className="px-4 py-4">
                            {namaKelas}
                          </td>

                          <td className="px-4 py-4 whitespace-nowrap">
                            {formatDate(item.createdAt)}
                          </td>

                          <td className="px-4 py-4">
                            <div className="flex justify-center gap-2">
                              <a
                                href={item.lampiran?.url}
                                target="_blank"
                                rel="noreferrer"
                                title="Lihat materi"
                                className="p-2 rounded bg-blue-50 text-blue-600 hover:bg-blue-100"
                              >
                                <Download size={15} />
                              </a>

                              <button
                                onClick={() => handleEdit(item)}
                                title="Edit materi"
                                className="p-2 rounded bg-amber-50 text-amber-600 hover:bg-amber-100"
                              >
                                <Pencil size={15} />
                              </button>

                              <button
                                onClick={() => handleDelete(item._id)}
                                title="Hapus materi"
                                className="p-2 rounded bg-red-50 text-red-600 hover:bg-red-100"
                              >
                                <Trash2 size={15} />
                              </button>
                            </div>
                          </td>
                        </tr>
                      );
                    })
                  )}
                </tbody>
              </table>
            </div>

            {/* FORM UPLOAD */}
            <div className="mt-6 bg-white p-5 md:p-7 max-w-[650px] mx-auto">
              <div className="flex items-center justify-between mb-5">
                <h3 className="font-bold text-[#171044]">
                  {editingId ? "Edit Materi" : "Upload Materi Baru"}
                </h3>

                {editingId && (
                  <button
                    onClick={resetForm}
                    className="text-xs text-red-500 flex items-center gap-1"
                  >
                    <X size={14} />
                    Batal Edit
                  </button>
                )}
              </div>

              <form onSubmit={handleSubmit} className="space-y-4">
                {/* JUDUL */}
                <div>
                  <label className="block text-xs font-semibold text-[#171044] mb-2">
                    Judul Materi
                  </label>

                  <input
                    type="text"
                    value={form.judul}
                    onChange={(e) =>
                      setForm({ ...form, judul: e.target.value })
                    }
                    placeholder="Masukkan judul materi"
                    className="w-full border border-gray-200 rounded-md px-4 py-3 text-sm outline-none focus:border-[#A855C8]"
                    required
                  />
                </div>

                {/* KATEGORI */}
                <div>
                  <label className="block text-xs font-semibold text-[#171044] mb-2">
                    Kategori
                  </label>

                  <select
                    value={form.kategori}
                    onChange={(e) =>
                      setForm({ ...form, kategori: e.target.value })
                    }
                    className="w-full border border-gray-200 rounded-md px-4 py-3 text-sm outline-none focus:border-[#A855C8]"
                  >
                    {categories.map((category) => (
                      <option key={category} value={category}>
                        {category}
                      </option>
                    ))}
                  </select>
                </div>

                {/* KELAS */}
                <div>
                  <label className="block text-xs font-semibold text-[#171044] mb-2">
                    Kelas Tujuan
                  </label>

                  <select
                    value={form.kelasId}
                    onChange={(e) =>
                      setForm({ ...form, kelasId: e.target.value })
                    }
                    className="w-full border border-gray-200 rounded-md px-4 py-3 text-sm outline-none focus:border-[#A855C8]"
                    required
                  >
                    <option value="">
                      Pilih kelas tujuan
                    </option>

                    {kelas.map((item) => (
                      <option key={item._id} value={item._id}>
                        {item.namaKelas} - {item.tingkat}
                      </option>
                    ))}
                  </select>

                  {kelas.length === 0 && (
                    <p className="text-xs text-red-500 mt-2">
                      Belum ada kelas aktif yang tersedia.
                    </p>
                  )}
                </div>

                {/* DESKRIPSI */}
                <div>
                  <label className="block text-xs font-semibold text-[#171044] mb-2">
                    Deskripsi Materi
                  </label>

                  <textarea
                    value={form.deskripsi}
                    onChange={(e) =>
                      setForm({ ...form, deskripsi: e.target.value })
                    }
                    placeholder="Tambahkan deskripsi materi (opsional)"
                    rows={3}
                    className="w-full border border-gray-200 rounded-md px-4 py-3 text-sm outline-none focus:border-[#A855C8] resize-none"
                  />
                </div>

                {/* UPLOAD FILE */}
                <div>
                  <label className="block text-xs font-semibold text-[#171044] mb-2">
                    Lampiran Materi
                  </label>

                  <input
                    ref={fileInputRef}
                    type="file"
                    accept=".pdf,.ppt,.pptx,.doc,.docx,.zip,.mp4"
                    className="hidden"
                    onChange={(e) =>
                      selectFile(e.target.files?.[0])
                    }
                  />

                  <div
                    onDragOver={(e) => {
                      e.preventDefault();
                      setDragging(true);
                    }}
                    onDragLeave={() => setDragging(false)}
                    onDrop={(e) => {
                      e.preventDefault();
                      setDragging(false);
                      selectFile(e.dataTransfer.files?.[0]);
                    }}
                    onClick={() => fileInputRef.current?.click()}
                    className={`border-2 border-dashed rounded-md min-h-[145px] flex flex-col items-center justify-center cursor-pointer transition ${
                      dragging
                        ? "border-[#3925ED] bg-[#F3E9FA]"
                        : "border-gray-300 hover:bg-[#FAF5FC]"
                    }`}
                  >
                    <UploadCloud
                      size={35}
                      className="text-[#171044] mb-3"
                    />

                    {file ? (
                      <>
                        <p className="text-sm font-semibold text-[#171044]">
                          {file.name}
                        </p>

                        <p className="text-xs text-gray-500 mt-1">
                          {formatSize(file.size)}
                        </p>
                      </>
                    ) : (
                      <>
                        <p className="text-xs font-semibold text-[#171044]">
                          Drag & drop file di sini atau klik untuk upload
                        </p>

                        <p className="text-xs text-gray-500 mt-2">
                          PDF, PPT, DOC, ZIP, MP4 (Maksimal 20 MB)
                        </p>
                      </>
                    )}
                  </div>

                  {editingId && !file && (
                    <p className="text-xs text-gray-500 mt-2">
                      File lama tetap digunakan jika kamu tidak memilih file baru.
                    </p>
                  )}

                  {file && (
                    <button
                      type="button"
                      onClick={() => {
                        setFile(null);

                        if (fileInputRef.current) {
                          fileInputRef.current.value = "";
                        }
                      }}
                      className="text-xs text-red-500 mt-2"
                    >
                      Hapus pilihan file
                    </button>
                  )}
                </div>

                {/* BUTTON */}
                <button
                  type="submit"
                  disabled={saving || kelas.length === 0}
                  className="w-full flex items-center justify-center gap-2 bg-[#3925ED] hover:bg-[#2918C7] disabled:opacity-50 text-white py-3 rounded-md text-sm font-semibold transition"
                >
                  {saving ? (
                    "Menyimpan..."
                  ) : editingId ? (
                    <>
                      <Save size={17} />
                      Simpan Perubahan
                    </>
                  ) : (
                    <>
                      <Plus size={17} />
                      Upload Materi
                    </>
                  )}
                </button>
              </form>
            </div>
          </section>
        </main>
      </div>
    </div>
  );
}
