
"use client";

import { useEffect, useState } from "react";
import {
  Menu,
  X,
  LayoutDashboard,
  School,
  Users,
  GraduationCap,
  BookOpen,
  UserRound,
  BookMarked,
  Pencil,
  Trash2,
} from "lucide-react";

type Kurikulum = {
  _id: string;
  namaKurikulum: string;
  berlaku: string | number;
  deskripsi: string;
  status: string;
};

const initialForm = {
  namaKurikulum: "",
  berlaku: "",
  deskripsi: "",
  status: "Aktif",
};

const menu = [
  { name: "Dashboard", link: "/admin", icon: LayoutDashboard },
  { name: "Manajemen Kelas", link: "/admin/kelas", icon: School },
  { name: "Manajemen Siswa", link: "/admin/siswa", icon: GraduationCap },
  { name: "Manajemen Guru", link: "/admin/guru", icon: Users },
  { name: "Manajemen Mapel", link: "/admin/mapel", icon: BookOpen },
  { name: "Manajemen Kepsek", link: "/admin/kepsek", icon: UserRound },
  { name: "Manajemen Kurikulum", link: "/admin/kurikulum", icon: BookMarked },
];

export default function ManajemenKurikulum() {
  const [kurikulum, setKurikulum] = useState<Kurikulum[]>([]);
  const [form, setForm] = useState({ ...initialForm });
  const [editing, setEditing] = useState<string | null>(null);
  const [showForm, setShowForm] = useState(false);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const [sidebarOpen, setSidebarOpen] = useState(false);

  // STATUS OTOMATIS BERDASARKAN TAHUN
  function getStatusKurikulum(berlaku: string | number) {
    const tahunBerlaku = Number(berlaku);
    const tahunSekarang = new Date().getFullYear();

    if (!tahunBerlaku || !Number.isFinite(tahunBerlaku)) {
      return "Tidak Aktif";
    }

    return tahunBerlaku >= tahunSekarang
      ? "Aktif"
      : "Tidak Aktif";
  }

  async function loadData() {
    try {
      setLoading(true);
      setError("");

      const response = await fetch("/api/admin/kurikulum", {
        credentials: "include",
        cache: "no-store",
      });

      const result = await response.json();

      if (!response.ok) {
        throw new Error(result.message || "Gagal mengambil data");
      }

      setKurikulum(
        Array.isArray(result.kurikulum) ? result.kurikulum : []
      );
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Terjadi kesalahan"
      );
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    loadData();
  }, []);

  function openAdd() {
    setEditing(null);
    setForm({ ...initialForm });
    setError("");
    setShowForm(true);
  }

  function openEdit(item: Kurikulum) {
    setEditing(item._id);

    setForm({
      namaKurikulum: item.namaKurikulum || "",
      berlaku: String(item.berlaku || ""),
      deskripsi: item.deskripsi || "",
      status: getStatusKurikulum(item.berlaku),
    });

    setError("");
    setShowForm(true);
  }

  async function saveKurikulum(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();

    try {
      setSaving(true);
      setError("");

      const dataForm = {
        ...form,
        status: getStatusKurikulum(form.berlaku),
      };

      const response = await fetch(
        editing
          ? `/api/admin/kurikulum/${editing}`
          : "/api/admin/kurikulum",
        {
          method: editing ? "PATCH" : "POST",
          credentials: "include",
          headers: {
            "Content-Type": "application/json",
          },
          body: JSON.stringify(dataForm),
        }
      );

      const result = await response.json();

      if (!response.ok) {
        throw new Error(result.message || "Gagal menyimpan kurikulum");
      }

      setShowForm(false);
      setEditing(null);
      setForm({ ...initialForm });

      await loadData();

      alert(result.message);
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Gagal menyimpan data"
      );
    } finally {
      setSaving(false);
    }
  }

  async function deleteKurikulum(id: string) {
    const yakin = confirm("Yakin ingin menghapus kurikulum ini?");

    if (!yakin) return;

    try {
      const response = await fetch(`/api/admin/kurikulum/${id}`, {
        method: "DELETE",
        credentials: "include",
      });

      const result = await response.json();

      if (!response.ok) {
        throw new Error(result.message || "Gagal menghapus kurikulum");
      }

      await loadData();
      alert(result.message);
    } catch (err) {
      alert(
        err instanceof Error ? err.message : "Gagal menghapus data"
      );
    }
  }

  function closeForm() {
    setShowForm(false);
    setEditing(null);
    setForm({ ...initialForm });
    setError("");
  }

  return (
    <div className="min-h-screen bg-[#F7F7FC] flex">
      {/* OVERLAY MOBILE */}
      {sidebarOpen && (
        <div
          className="fixed inset-0 z-40 bg-black/40 lg:hidden"
          onClick={() => setSidebarOpen(false)}
        />
      )}

      {/* SIDEBAR */}
      <aside
        className={`fixed lg:sticky top-0 inset-y-0 left-0 z-50 w-[210px] h-screen bg-[#08003D] text-white flex flex-col shrink-0 transition-transform duration-300 ${
          sidebarOpen
            ? "translate-x-0"
            : "-translate-x-full lg:translate-x-0"
        }`}
      >
        <div className="px-7 pt-9 pb-8 flex items-center justify-between">
          <h2 className="font-bold italic text-xl leading-6">
            EduLearn
            <br />
            Platform
          </h2>

          <button
            type="button"
            onClick={() => setSidebarOpen(false)}
            className="lg:hidden p-1 hover:bg-white/10 rounded-lg"
          >
            <X size={19} />
          </button>
        </div>

        <nav className="px-3 flex-1 space-y-1">
          {menu.map((item) => {
            const Icon = item.icon;
            const active = item.link === "/admin/kurikulum";

            return (
              <a
                key={item.link}
                href={item.link}
                onClick={() => setSidebarOpen(false)}
                className={`flex items-center gap-3 px-3 py-3 rounded-md text-xs transition ${
                  active
                    ? "bg-[#3925ED] text-white"
                    : "text-white/80 hover:bg-white/10 hover:text-white"
                }`}
              >
                <Icon size={17} />
                <span>{item.name}</span>
              </a>
            );
          })}
        </nav>

        <div className="px-3 pb-8">
          <div className="border-t border-white/20 pt-4">
            <a
              href="/login"
              className="block px-3 py-3 rounded-md text-xs text-white/80 hover:bg-white/10 hover:text-white transition"
            >
              Logout
            </a>
          </div>
        </div>
      </aside>

      {/* MAIN CONTENT */}
      <div className="flex-1 min-w-0">
        {/* HEADER */}
        <header className="min-h-[90px] bg-white border-b border-gray-100 px-5 md:px-8 lg:px-10 flex items-center justify-between gap-4">
          <div className="flex items-center gap-3 min-w-0">
            <button
              type="button"
              onClick={() => setSidebarOpen(true)}
              className="lg:hidden p-2 rounded-lg text-[#171044] hover:bg-gray-100"
            >
              <Menu size={21} />
            </button>

            <div className="min-w-0">
              <h2 className="text-xl md:text-2xl font-bold text-[#171044]">
                Manajemen Kurikulum
              </h2>

              <p className="text-xs md:text-sm text-gray-500 mt-1">
                Kelola kurikulum yang digunakan di sekolah.
              </p>
            </div>
          </div>

          {/* PROFIL ADMIN */}
          <div className="flex items-center gap-3 shrink-0">
            <div className="w-10 h-10 rounded-full bg-[#E9B9E9] flex items-center justify-center text-[#3925ED] font-bold">
              A
            </div>

            <div className="hidden sm:block">
              <p className="text-sm font-bold text-[#171044]">
                Administrator
              </p>
              <p className="text-xs text-gray-500">Admin</p>
            </div>
          </div>
        </header>

        {/* CONTENT */}
        <main className="bg-[#F7F7FC] p-5 md:p-8 lg:p-10 min-h-[calc(100vh-90px)]">
          {error && (
            <div className="mb-5 p-3 rounded-lg bg-red-50 border border-red-100 text-red-600 text-sm">
              {error}
            </div>
          )}

          {/* TOMBOL TAMBAH */}
          <div className="flex justify-end mb-5">
            <button
              type="button"
              onClick={openAdd}
              className="bg-[#3925ED] text-white px-5 py-2.5 rounded-lg text-sm font-medium hover:bg-[#2818C9] transition"
            >
              + Tambah Kurikulum
            </button>
          </div>

          {/* TABEL */}
          <div className="bg-white rounded-xl border border-gray-100 shadow-sm overflow-hidden">
            <div className="px-5 py-5 border-b border-gray-100">
              <h3 className="text-base font-bold text-[#171044]">
                Data Kurikulum
              </h3>

              <p className="text-xs text-gray-500 mt-1">
                Daftar seluruh kurikulum yang terdaftar di Edulearn.
              </p>
            </div>

            <div className="overflow-x-auto">
              <table className="w-full min-w-[800px] border-collapse text-center">
                <thead>
                  <tr className="bg-[#F5F1FA] text-[#171044] text-sm">
                    <th className="p-4 font-semibold">No</th>
                    <th className="p-4 font-semibold">Nama Kurikulum</th>
                    <th className="p-4 font-semibold">Berlaku</th>
                    <th className="p-4 font-semibold">Deskripsi</th>
                    <th className="p-4 font-semibold">Status</th>
                    <th className="p-4 font-semibold">Aksi</th>
                  </tr>
                </thead>

                <tbody>
                  {loading ? (
                    <tr>
                      <td colSpan={6} className="p-10 text-sm text-gray-500">
                        Memuat data MongoDB...
                      </td>
                    </tr>
                  ) : kurikulum.length === 0 ? (
                    <tr>
                      <td colSpan={6} className="p-10 text-sm text-gray-500">
                        Belum ada data kurikulum.
                      </td>
                    </tr>
                  ) : (
                    kurikulum.map((item, index) => {
                      const status = getStatusKurikulum(item.berlaku);

                      return (
                        <tr
                          key={item._id}
                          className="border-b border-gray-100 text-sm text-gray-700 hover:bg-[#FAF9FD] transition"
                        >
                          <td className="p-4">{index + 1}</td>

                          <td className="p-4 font-medium text-[#171044]">
                            {item.namaKurikulum}
                          </td>

                          <td className="p-4">{item.berlaku}</td>

                          <td className="p-4 max-w-[250px]">
                            <p className="line-clamp-2">
                              {item.deskripsi}
                            </p>
                          </td>

                          <td className="p-4">
                            <span
                              className={`inline-flex px-3 py-1 rounded-full text-xs font-medium ${
                                status === "Aktif"
                                  ? "bg-green-50 text-green-700"
                                  : "bg-red-50 text-red-600"
                              }`}
                            >
                              {status}
                            </span>
                          </td>

                          <td className="p-4">
                            <div className="flex justify-center gap-2">
                              <button
                                type="button"
                                onClick={() => openEdit(item)}
                                title="Edit"
                                className="p-2 rounded-lg bg-amber-50 text-amber-600 hover:bg-amber-100 transition"
                              >
                                <Pencil size={15} />
                              </button>

                              <button
                                type="button"
                                onClick={() => deleteKurikulum(item._id)}
                                title="Hapus"
                                className="p-2 rounded-lg bg-red-50 text-red-600 hover:bg-red-100 transition"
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
          </div>
        </main>
      </div>

      {/* MODAL TAMBAH / EDIT */}
      {showForm && (
        <div className="fixed inset-0 z-[60] bg-black/40 flex items-center justify-center p-4">
          <form
            onSubmit={saveKurikulum}
            className="bg-white w-full max-w-md rounded-xl p-6 shadow-xl max-h-[90vh] overflow-y-auto"
          >
            <div className="flex items-center justify-between mb-6">
              <h2 className="font-bold text-lg text-[#171044]">
                {editing ? "Edit Kurikulum" : "Tambah Kurikulum"}
              </h2>

              <button
                type="button"
                onClick={closeForm}
                className="p-1.5 rounded-lg text-gray-400 hover:bg-gray-100 hover:text-gray-700"
              >
                <X size={19} />
              </button>
            </div>

            <div className="space-y-4">
              {/* NAMA */}
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">
                  Nama Kurikulum
                </label>

                <input
                  type="text"
                  required
                  value={form.namaKurikulum}
                  onChange={(e) =>
                    setForm({
                      ...form,
                      namaKurikulum: e.target.value,
                    })
                  }
                  placeholder="Masukkan nama kurikulum"
                  className="w-full border border-gray-200 rounded-lg px-3 py-2.5 text-sm outline-none focus:border-[#3925ED] focus:ring-2 focus:ring-[#3925ED]/10"
                />
              </div>

              {/* TAHUN BERLAKU */}
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">
                  Tahun Berlaku
                </label>

                <input
                  type="number"
                  required
                  min="1900"
                  max="2100"
                  value={form.berlaku}
                  onChange={(e) =>
                    setForm({
                      ...form,
                      berlaku: e.target.value,
                      status: getStatusKurikulum(e.target.value),
                    })
                  }
                  placeholder="Contoh: 2026"
                  className="w-full border border-gray-200 rounded-lg px-3 py-2.5 text-sm outline-none focus:border-[#3925ED] focus:ring-2 focus:ring-[#3925ED]/10"
                />

                <p className="text-xs text-gray-500 mt-2">
                  Status otomatis mengikuti tahun berlaku.
                </p>
              </div>

              {/* DESKRIPSI */}
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">
                  Deskripsi
                </label>

                <textarea
                  required
                  rows={3}
                  value={form.deskripsi}
                  onChange={(e) =>
                    setForm({
                      ...form,
                      deskripsi: e.target.value,
                    })
                  }
                  placeholder="Masukkan deskripsi kurikulum"
                  className="w-full border border-gray-200 rounded-lg px-3 py-2.5 text-sm outline-none focus:border-[#3925ED] focus:ring-2 focus:ring-[#3925ED]/10 resize-none"
                />
              </div>

              {/* PREVIEW STATUS */}
              <div className="bg-[#F7F7FC] rounded-lg p-3">
                <p className="text-xs text-gray-500 mb-2">
                  Status kurikulum saat ini
                </p>

                <span
                  className={`inline-flex px-3 py-1 rounded-full text-xs font-medium ${
                    getStatusKurikulum(form.berlaku) === "Aktif"
                      ? "bg-green-50 text-green-700"
                      : "bg-red-50 text-red-600"
                  }`}
                >
                  {form.berlaku
                    ? getStatusKurikulum(form.berlaku)
                    : "Belum ditentukan"}
                </span>
              </div>
            </div>

            {/* BUTTON */}
            <div className="flex justify-end gap-2 mt-7">
              <button
                type="button"
                onClick={closeForm}
                className="px-4 py-2.5 border border-gray-200 rounded-lg text-sm text-gray-600 hover:bg-gray-50 transition"
              >
                Batal
              </button>

              <button
                type="submit"
                disabled={saving}
                className="px-5 py-2.5 bg-[#3925ED] text-white rounded-lg text-sm font-medium hover:bg-[#2818C9] transition disabled:opacity-50"
              >
                {saving ? "Menyimpan..." : "Simpan"}
              </button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
}
