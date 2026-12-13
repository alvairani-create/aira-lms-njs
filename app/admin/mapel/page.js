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
  kodeMapel: "",
  namaMapel: "",
  status: "Aktif",
};

export default function ManajemenMapel() {
  const [mapel, setMapel] = useState([]);
  const [form, setForm] = useState({ ...initialForm });
  const [editing, setEditing] = useState(null);
  const [showForm, setShowForm] = useState(false);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");
  const [sidebarOpen, setSidebarOpen] = useState(false);

  const menu = [
    { name: "Dashboard", link: "/admin", icon: LayoutDashboard },
    { name: "Manajemen Kelas", link: "/admin/kelas", icon: School },
    { name: "Manajemen Siswa", link: "/admin/siswa", icon: GraduationCap },
    { name: "Manajemen Guru", link: "/admin/guru", icon: Users },
    { name: "Manajemen Mapel", link: "/admin/mapel", icon: BookOpen },
    { name: "Manajemen Kepsek", link: "/admin/kepsek", icon: UserRound },
    { name: "Manajemen Kurikulum", link: "/admin/kurikulum", icon: BookMarked },
  ];

  // AMBIL DATA MONGODB
  async function loadData() {
    try {
      setLoading(true);
      setError("");

      const response = await fetch("/api/admin/mapel", {
        credentials: "include",
        cache: "no-store",
      });

      const result = await response.json();

      if (!response.ok) {
        throw new Error(result.message || "Gagal mengambil data mapel");
      }

      setMapel(Array.isArray(result.mapel) ? result.mapel : []);
    } catch (err) {
      setError(err.message || "Terjadi kesalahan");
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    loadData();
  }, []);

  // BUKA FORM TAMBAH
  function openAdd() {
    setEditing(null);
    setForm({ ...initialForm });
    setError("");
    setSuccess("");
    setShowForm(true);
  }

  // BUKA FORM EDIT
  function openEdit(item) {
    setEditing(item._id);

    setForm({
      kodeMapel: item.kodeMapel || "",
      namaMapel: item.namaMapel || "",
      status: item.status || "Aktif",
    });

    setError("");
    setSuccess("");
    setShowForm(true);
  }

  // TUTUP FORM
  function closeForm() {
    if (saving) return;

    setShowForm(false);
    setEditing(null);
    setForm({ ...initialForm });
    setError("");
  }

  // SIMPAN DATA
  async function saveMapel(e) {
    e.preventDefault();

    try {
      setSaving(true);
      setError("");
      setSuccess("");

      const response = await fetch(
        editing
          ? `/api/admin/mapel/${editing}`
          : "/api/admin/mapel",
        {
          method: editing ? "PATCH" : "POST",
          credentials: "include",
          headers: {
            "Content-Type": "application/json",
          },
          body: JSON.stringify({
            kodeMapel: form.kodeMapel.trim(),
            namaMapel: form.namaMapel.trim(),
            status: form.status,
          }),
        }
      );

      const result = await response.json();

      if (!response.ok) {
        throw new Error(result.message || "Gagal menyimpan mapel");
      }

      setShowForm(false);
      setEditing(null);
      setForm({ ...initialForm });

      await loadData();

      setSuccess(result.message || "Data mata pelajaran berhasil disimpan");
    } catch (err) {
      setError(err.message || "Gagal menyimpan mapel");
    } finally {
      setSaving(false);
    }
  }

  // HAPUS DATA
  async function deleteMapel(id) {
    const yakin = window.confirm(
      "Yakin ingin menghapus mata pelajaran ini?"
    );

    if (!yakin) return;

    try {
      setError("");
      setSuccess("");

      const response = await fetch(`/api/admin/mapel/${id}`, {
        method: "DELETE",
        credentials: "include",
      });

      const result = await response.json();

      if (!response.ok) {
        throw new Error(result.message || "Gagal menghapus mapel");
      }

      await loadData();
      setSuccess(result.message || "Mata pelajaran berhasil dihapus");
    } catch (err) {
      setError(err.message || "Gagal menghapus mapel");
    }
  }

  return (
    <div className="min-h-screen bg-[#F7F7FC] flex">
      {/* SIDEBAR DESKTOP */}
      <aside className="hidden lg:flex w-[210px] h-screen sticky top-0 bg-[#08003D] text-white flex-col shrink-0">
        <div className="px-7 pt-9 pb-8">
          <h2 className="font-bold italic text-xl leading-6">
            EduLearn
            <br />
            Platform
          </h2>
        </div>

        <nav className="px-3 flex-1 space-y-1">
          {menu.map(({ name, link, icon: Icon }) => (
            <a
              key={link}
              href={link}
              className={`flex items-center gap-3 px-3 py-3 rounded-md text-xs transition ${
                link === "/admin/mapel"
                  ? "bg-[#3925ED] text-white"
                  : "text-white/80 hover:bg-white/10 hover:text-white"
              }`}
            >
              <Icon size={17} />
              <span>{name}</span>
            </a>
          ))}
        </nav>

        <div className="px-5 pb-8">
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

      {/* SIDEBAR MOBILE */}
      {sidebarOpen && (
        <div className="fixed inset-0 z-50 lg:hidden">
          <div
            className="absolute inset-0 bg-black/40"
            onClick={() => setSidebarOpen(false)}
          />

          <aside className="relative w-[250px] h-full bg-[#08003D] text-white flex flex-col">
            <div className="px-7 pt-9 pb-8 flex items-center justify-between">
              <h2 className="font-bold italic text-xl leading-6">
                EduLearn
                <br />
                Platform
              </h2>

              <button
                type="button"
                onClick={() => setSidebarOpen(false)}
                className="p-2 hover:bg-white/10 rounded-lg"
              >
                <X size={20} />
              </button>
            </div>

            <nav className="px-3 flex-1 space-y-1">
              {menu.map(({ name, link, icon: Icon }) => (
                <a
                  key={link}
                  href={link}
                  onClick={() => setSidebarOpen(false)}
                  className={`flex items-center gap-3 px-3 py-3 rounded-md text-xs transition ${
                    link === "/admin/mapel"
                      ? "bg-[#3925ED] text-white"
                      : "text-white/80 hover:bg-white/10"
                  }`}
                >
                  <Icon size={17} />
                  <span>{name}</span>
                </a>
              ))}
            </nav>

            <div className="px-5 pb-8">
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
        </div>
      )}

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
                Manajemen Mata Pelajaran
              </h2>

              <p className="text-xs md:text-sm text-gray-500 mt-1">
                Kelola semua mata pelajaran yang tersedia.
              </p>
            </div>
          </div>

          {/* PROFIL ADMIN */}
          <div className="flex items-center gap-3">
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

        <main className="bg-[#F7F7FC] p-5 md:p-8 lg:p-10">
          {/* NOTIFIKASI */}
          {error && !showForm && (
            <div className="bg-red-50 border border-red-100 text-red-700 p-3 text-sm mb-5 rounded-lg">
              {error}
            </div>
          )}

          {success && (
            <div className="bg-green-50 border border-green-100 text-green-700 p-3 text-sm mb-5 rounded-lg">
              {success}
            </div>
          )}

          {/* TOMBOL TAMBAH */}
          <div className="flex justify-end mb-5">
            <button
              type="button"
              onClick={openAdd}
              className="bg-[#3925ED] hover:bg-[#2717C9] text-white text-sm px-5 py-2.5 rounded-lg transition"
            >
              + Tambah Mapel
            </button>
          </div>

          {/* TABEL MAPEL */}
          <div className="bg-white rounded-xl border border-gray-100 shadow-sm overflow-hidden">
            <div className="px-5 py-5 border-b border-gray-100">
              <h3 className="text-base font-bold text-[#171044]">
                Data Mata Pelajaran
              </h3>

              <p className="text-xs text-gray-500 mt-1">
                Daftar mata pelajaran beserta jumlah guru pengampu.
              </p>
            </div>

            <div className="w-full overflow-x-auto">
              <table className="w-full min-w-[750px] border-collapse text-left">
                <thead>
                  <tr className="bg-[#F5F1FA] text-[#171044] text-xs">
                    <th className="py-4 px-5 font-semibold text-center">No</th>
                    <th className="py-4 px-4 font-semibold">Kode Mapel</th>
                    <th className="py-4 px-4 font-semibold">Nama Mapel</th>
                    <th className="py-4 px-4 font-semibold text-center">Jumlah Guru</th>
                    <th className="py-4 px-4 font-semibold text-center">Status</th>
                    <th className="py-4 px-4 font-semibold text-center">Aksi</th>
                  </tr>
                </thead>

                <tbody className="text-sm text-gray-700">
                  {loading ? (
                    <tr>
                      <td
                        colSpan={6}
                        className="py-10 text-center text-gray-500"
                      >
                        Memuat data mata pelajaran...
                      </td>
                    </tr>
                  ) : mapel.length === 0 ? (
                    <tr>
                      <td
                        colSpan={6}
                        className="py-10 text-center text-gray-500"
                      >
                        Belum ada data mata pelajaran.
                      </td>
                    </tr>
                  ) : (
                    mapel.map((item, index) => (
                      <tr
                        key={item._id}
                        className="border-b border-gray-100 hover:bg-[#FAF9FD] transition"
                      >
                        <td className="py-4 px-5 text-center">
                          {index + 1}
                        </td>

                        <td className="py-4 px-4">
                          {item.kodeMapel}
                        </td>

                        <td className="py-4 px-4 font-medium text-[#171044]">
                          {item.namaMapel}
                        </td>

                        <td className="py-4 px-4 text-center">
                          {item.jumlahGuru ?? 0}
                        </td>

                        <td className="py-4 px-4 text-center">
                          <span
                            className={`inline-block px-3 py-1 rounded-full text-xs font-medium ${
                              item.status === "Aktif"
                                ? "bg-green-50 text-green-700"
                                : "bg-red-50 text-red-600"
                            }`}
                          >
                            {item.status || "Aktif"}
                          </span>
                        </td>

                        <td className="py-4 px-4">
                          <div className="flex justify-center gap-2">
                            <button
                              type="button"
                              onClick={() => openEdit(item)}
                              title="Edit mata pelajaran"
                              className="p-2 rounded-lg bg-amber-50 text-amber-600 hover:bg-amber-100 transition"
                            >
                              <Pencil size={15} />
                            </button>

                            <button
                              type="button"
                              onClick={() => deleteMapel(item._id)}
                              title="Hapus mata pelajaran"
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

          {/* MODAL TAMBAH DAN EDIT */}
          {showForm && (
            <div
              className="fixed inset-0 z-[60] bg-black/40 flex items-center justify-center p-4"
              onClick={closeForm}
            >
              <form
                onSubmit={saveMapel}
                onClick={(e) => e.stopPropagation()}
                className="bg-white w-full max-w-[480px] max-h-[90vh] overflow-y-auto rounded-xl shadow-xl"
              >
                <div className="flex justify-between items-center px-6 py-5 border-b border-gray-100">
                  <div>
                    <h2 className="font-bold text-lg text-[#171044]">
                      {editing
                        ? "Edit Mata Pelajaran"
                        : "Tambah Mata Pelajaran"}
                    </h2>

                    <p className="text-xs text-gray-500 mt-1">
                      Lengkapi informasi mata pelajaran.
                    </p>
                  </div>

                  <button
                    type="button"
                    onClick={closeForm}
                    disabled={saving}
                    className="p-2 rounded-lg text-gray-500 hover:bg-gray-100 transition"
                  >
                    <X size={20} />
                  </button>
                </div>

                <div className="p-6 space-y-4">
                  {error && (
                    <div className="bg-red-50 border border-red-100 text-red-700 p-3 text-xs rounded-lg">
                      {error}
                    </div>
                  )}

                  {/* KODE MAPEL */}
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-2">
                      Kode Mapel
                    </label>

                    <input
                      type="text"
                      required
                      value={form.kodeMapel}
                      onChange={(e) =>
                        setForm({
                          ...form,
                          kodeMapel: e.target.value,
                        })
                      }
                      placeholder="Contoh: RPL001"
                      className="w-full border border-gray-200 rounded-lg px-3 py-2.5 text-sm outline-none focus:border-[#3925ED] focus:ring-2 focus:ring-[#3925ED]/10"
                    />
                  </div>

                  {/* NAMA MAPEL */}
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-2">
                      Nama Mata Pelajaran
                    </label>

                    <input
                      type="text"
                      required
                      value={form.namaMapel}
                      onChange={(e) =>
                        setForm({
                          ...form,
                          namaMapel: e.target.value,
                        })
                      }
                      placeholder="Masukkan nama mata pelajaran"
                      className="w-full border border-gray-200 rounded-lg px-3 py-2.5 text-sm outline-none focus:border-[#3925ED] focus:ring-2 focus:ring-[#3925ED]/10"
                    />
                  </div>

                  {/* STATUS */}
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-2">
                      Status
                    </label>

                    <select
                      value={form.status}
                      onChange={(e) =>
                        setForm({
                          ...form,
                          status: e.target.value,
                        })
                      }
                      className="w-full border border-gray-200 rounded-lg px-3 py-2.5 text-sm outline-none focus:border-[#3925ED] focus:ring-2 focus:ring-[#3925ED]/10 bg-white"
                    >
                      <option value="Aktif">Aktif</option>
                      <option value="Nonaktif">Nonaktif</option>
                    </select>
                  </div>
                </div>

                {/* TOMBOL MODAL */}
                <div className="flex justify-end gap-3 px-6 py-5 border-t border-gray-100">
                  <button
                    type="button"
                    onClick={closeForm}
                    disabled={saving}
                    className="bg-gray-100 hover:bg-gray-200 text-gray-700 px-5 py-2.5 rounded-lg text-sm transition"
                  >
                    Batal
                  </button>

                  <button
                    type="submit"
                    disabled={saving}
                    className="bg-[#3925ED] hover:bg-[#2717C9] text-white px-5 py-2.5 rounded-lg text-sm transition disabled:opacity-50"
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