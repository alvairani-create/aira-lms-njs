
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

const initialForm = {
  nip: "",
  nama: "",
  periodeMulai: "",
  periodeSelesai: "",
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

export default function ManajemenKepsek() {
  const [kepsek, setKepsek] = useState([]);
  const [form, setForm] = useState({ ...initialForm });
  const [editing, setEditing] = useState(null);
  const [showForm, setShowForm] = useState(false);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const [sidebarOpen, setSidebarOpen] = useState(false);

  async function loadData() {
    try {
      setLoading(true);
      setError("");

      const response = await fetch("/api/admin/kepsek", {
        credentials: "include",
        cache: "no-store",
      });

      const result = await response.json();

      if (!response.ok) {
        throw new Error(result.message || "Gagal mengambil data");
      }

      setKepsek(Array.isArray(result.kepsek) ? result.kepsek : []);
    } catch (err) {
      setError(err.message || "Terjadi kesalahan");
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

  function openEdit(item) {
    setEditing(item._id);

    setForm({
      nip: item.nip || "",
      nama: item.nama || "",
      periodeMulai: item.periodeMulai || "",
      periodeSelesai: item.periodeSelesai || "",
      status: item.status || "Aktif",
    });

    setError("");
    setShowForm(true);
  }

  async function saveKepsek(e) {
    e.preventDefault();

    try {
      setSaving(true);
      setError("");

      const response = await fetch(
        editing
          ? `/api/admin/kepsek/${editing}`
          : "/api/admin/kepsek",
        {
          method: editing ? "PATCH" : "POST",
          credentials: "include",
          headers: {
            "Content-Type": "application/json",
          },
          body: JSON.stringify(form),
        }
      );

      const result = await response.json();

      if (!response.ok) {
        throw new Error(result.message || "Gagal menyimpan data");
      }

      setShowForm(false);
      setEditing(null);
      setForm({ ...initialForm });

      await loadData();

      alert(result.message);
    } catch (err) {
      setError(err.message || "Gagal menyimpan data");
    } finally {
      setSaving(false);
    }
  }

  async function deleteKepsek(id) {
    const yakin = confirm("Yakin ingin menghapus data Kepsek ini?");

    if (!yakin) return;

    try {
      const response = await fetch(`/api/admin/kepsek/${id}`, {
        method: "DELETE",
        credentials: "include",
      });

      const result = await response.json();

      if (!response.ok) {
        throw new Error(result.message || "Gagal menghapus data");
      }

      await loadData();
      alert(result.message);
    } catch (err) {
      alert(err.message || "Gagal menghapus data");
    }
  }

  function formatTanggal(tanggal) {
    if (!tanggal) return "-";

    const [tahun, bulan, hari] = tanggal.split("-");
    return `${hari}/${bulan}/${tahun}`;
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
        className={`${
          sidebarOpen ? "flex" : "hidden"
        } lg:flex fixed lg:sticky top-0 left-0 z-50 w-[210px] h-screen bg-[#08003D] text-white flex-col shrink-0`}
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
            className="lg:hidden p-1"
          >
            <X size={20} />
          </button>
        </div>

        <nav className="px-3 flex-1 space-y-1">
          {menu.map((item) => {
            const Icon = item.icon;
            const active = item.link === "/admin/kepsek";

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
                <Icon size={17} strokeWidth={1.8} />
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
          <div className="flex items-center gap-3">
            <button
              type="button"
              onClick={() => setSidebarOpen(true)}
              className="lg:hidden p-2 rounded-lg text-[#171044] hover:bg-gray-100"
            >
              <Menu size={21} />
            </button>

            <div>
              <h2 className="text-xl md:text-2xl font-bold text-[#171044]">
                Manajemen Kepala Sekolah
              </h2>

              <p className="text-xs md:text-sm text-gray-500 mt-1">
                Kelola data kepala sekolah dari waktu ke waktu.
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
        <main className="bg-[#F7F7FC] p-5 md:p-8 lg:p-10">
          {/* ERROR */}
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
              + Tambah Kepsek
            </button>
          </div>

          {/* TABEL DATA KEPALA SEKOLAH */}
          <div className="bg-white rounded-xl border border-gray-100 shadow-sm overflow-hidden">
            {/* JUDUL TABEL */}
            <div className="px-5 py-5 border-b border-gray-100">
              <h3 className="text-base font-bold text-[#171044]">
                Data Kepala Sekolah
              </h3>

              <p className="text-xs text-gray-500 mt-1">
                Daftar seluruh data kepala sekolah yang terdaftar di Edulearn.
              </p>
            </div>

            <div className="overflow-x-auto">
              <table className="w-full min-w-[750px] border-collapse text-center">
                <thead>
                  <tr className="bg-[#F5F1FA] text-[#171044] text-sm">
                    <th className="p-4 font-semibold">No</th>
                    <th className="p-4 font-semibold">NIP</th>
                    <th className="p-4 font-semibold">Nama Kepsek</th>
                    <th className="p-4 font-semibold">
                      Periode Mulai-Selesai
                    </th>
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
                  ) : kepsek.length === 0 ? (
                    <tr>
                      <td colSpan={6} className="p-10 text-sm text-gray-500">
                        Belum ada data Kepala Sekolah.
                      </td>
                    </tr>
                  ) : (
                    kepsek.map((item, index) => (
                      <tr
                        key={item._id}
                        className="border-b border-gray-100 text-sm text-gray-700 hover:bg-[#FAF9FD] transition"
                      >
                        <td className="p-4">{index + 1}</td>

                        <td className="p-4">{item.nip}</td>

                        <td className="p-4 font-medium text-[#171044]">
                          {item.nama}
                        </td>

                        <td className="p-4 whitespace-nowrap">
                          {formatTanggal(item.periodeMulai)}
                          {" - "}
                          {formatTanggal(item.periodeSelesai)}
                        </td>

                        <td className="p-4">
                          <span
                            className={`inline-flex px-3 py-1 rounded-full text-xs font-medium ${
                              item.status === "Aktif"
                                ? "bg-green-50 text-green-700"
                                : "bg-red-50 text-red-600"
                            }`}
                          >
                            {item.status}
                          </span>
                        </td>

                        <td className="p-4">
                          <div className="flex justify-center gap-2">
                            <button
                              type="button"
                              onClick={() => openEdit(item)}
                              title="Edit Kepsek"
                              className="p-2 rounded-lg bg-amber-50 text-amber-600 hover:bg-amber-100 transition"
                            >
                              <Pencil size={15} />
                            </button>

                            <button
                              type="button"
                              onClick={() => deleteKepsek(item._id)}
                              title="Hapus Kepsek"
                              className="p-2 rounded-lg bg-red-50 text-red-600 hover:bg-red-100 transition"
                            >
                              <Trash2 size={15} />
                            </button>
                          </div>
                        </td>
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            </div>
          </div>

          {/* MODAL TAMBAH / EDIT */}
          {showForm && (
            <div className="fixed inset-0 z-[60] bg-black/40 flex items-center justify-center p-4">
              <form
                onSubmit={saveKepsek}
                className="bg-white w-full max-w-md max-h-[90vh] overflow-y-auto p-6 rounded-xl shadow-xl"
              >
                <h2 className="font-bold text-lg text-[#171044] mb-1">
                  {editing
                    ? "Edit Kepala Sekolah"
                    : "Tambah Kepala Sekolah"}
                </h2>

                <p className="text-sm text-gray-500 mb-6">
                  Lengkapi informasi kepala sekolah berikut.
                </p>

                <div className="space-y-4">
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-2">
                      NIP
                    </label>

                    <input
                      type="text"
                      required
                      value={form.nip}
                      onChange={(e) =>
                        setForm({ ...form, nip: e.target.value })
                      }
                      placeholder="Masukkan NIP"
                      className="w-full border border-gray-200 rounded-lg px-3 py-2.5 text-sm outline-none focus:border-[#3925ED] focus:ring-2 focus:ring-[#3925ED]/10"
                    />
                  </div>

                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-2">
                      Nama Kepala Sekolah
                    </label>

                    <input
                      type="text"
                      required
                      value={form.nama}
                      onChange={(e) =>
                        setForm({ ...form, nama: e.target.value })
                      }
                      placeholder="Masukkan nama Kepsek"
                      className="w-full border border-gray-200 rounded-lg px-3 py-2.5 text-sm outline-none focus:border-[#3925ED] focus:ring-2 focus:ring-[#3925ED]/10"
                    />
                  </div>

                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-2">
                      Periode Mulai
                    </label>

                    <input
                      type="date"
                      required
                      value={form.periodeMulai}
                      onChange={(e) =>
                        setForm({
                          ...form,
                          periodeMulai: e.target.value,
                        })
                      }
                      className="w-full border border-gray-200 rounded-lg px-3 py-2.5 text-sm outline-none focus:border-[#3925ED] focus:ring-2 focus:ring-[#3925ED]/10"
                    />
                  </div>

                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-2">
                      Periode Selesai
                    </label>

                    <input
                      type="date"
                      required
                      min={form.periodeMulai || undefined}
                      value={form.periodeSelesai}
                      onChange={(e) =>
                        setForm({
                          ...form,
                          periodeSelesai: e.target.value,
                        })
                      }
                      className="w-full border border-gray-200 rounded-lg px-3 py-2.5 text-sm outline-none focus:border-[#3925ED] focus:ring-2 focus:ring-[#3925ED]/10"
                    />
                  </div>

                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-2">
                      Status
                    </label>

                    <select
                      value={form.status}
                      onChange={(e) =>
                        setForm({ ...form, status: e.target.value })
                      }
                      className="w-full border border-gray-200 rounded-lg px-3 py-2.5 text-sm outline-none focus:border-[#3925ED] focus:ring-2 focus:ring-[#3925ED]/10"
                    >
                      <option value="Aktif">Aktif</option>
                      <option value="Nonaktif">Nonaktif</option>
                    </select>
                  </div>
                </div>

                <div className="flex justify-end gap-2 mt-7">
                  <button
                    type="button"
                    onClick={() => {
                      setShowForm(false);
                      setEditing(null);
                      setForm({ ...initialForm });
                      setError("");
                    }}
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
        </main>
      </div>
    </div>
  );
}
