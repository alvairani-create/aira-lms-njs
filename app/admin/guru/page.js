
"use client";

import { useEffect, useState } from "react";
import {
  Menu,
  LayoutDashboard,
  School,
  Users,
  GraduationCap,
  BookOpen,
  UserRound,
  BookMarked,
  Pencil,
  Trash2,
  X,
} from "lucide-react";

export default function ManajemenGuru() {
  const [guru, setGuru] = useState([]);
  const [mapel, setMapel] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");

  const [modal, setModal] = useState(false);
  const [editId, setEditId] = useState(null);
  const [saving, setSaving] = useState(false);
  const [sidebarOpen, setSidebarOpen] = useState(false);

  const initialForm = {
    nip: "",
    nama: "",
    username: "",
    mapel: "",
    password: "",
    status: "Aktif",
  };

  const [form, setForm] = useState(initialForm);

  const menu = [
    { name: "Dashboard", link: "/admin", icon: LayoutDashboard },
    { name: "Manajemen Kelas", link: "/admin/kelas", icon: School },
    { name: "Manajemen Siswa", link: "/admin/siswa", icon: GraduationCap },
    { name: "Manajemen Guru", link: "/admin/guru", icon: Users },
    { name: "Manajemen Mapel", link: "/admin/mapel", icon: BookOpen },
    { name: "Manajemen Kepsek", link: "/admin/kepsek", icon: UserRound },
    { name: "Manajemen Kurikulum", link: "/admin/kurikulum", icon: BookMarked },
  ];

  async function loadData() {
    try {
      setLoading(true);
      setError("");

      const response = await fetch("/api/admin/guru", {
        credentials: "include",
        cache: "no-store",
      });

      const result = await response.json();

      if (!response.ok) {
        throw new Error(result.message || "Gagal mengambil data guru");
      }

      setGuru(result.guru || []);
      setMapel(result.mapel || []);
    } catch (err) {
      setError(err.message || "Gagal mengambil data guru");
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    loadData();
  }, []);

  function openTambah() {
    setEditId(null);
    setForm(initialForm);
    setError("");
    setSuccess("");
    setModal(true);
  }

  function openEdit(item) {
    setEditId(item._id);

    setForm({
      nip: item.nip || "",
      nama: item.name || "",
      username: item.username ?? "",
      mapel: item.mapel?._id || "",
      password: "",
      status: item.status || "Aktif",
    });

    setError("");
    setSuccess("");
    setModal(true);
  }

  function closeModal() {
    setModal(false);
    setEditId(null);
    setForm(initialForm);
  }

  function handleChange(e) {
    const { name, value } = e.target;

    setForm((prev) => ({
      ...prev,
      [name]: value,
    }));
  }

  async function handleSubmit(e) {
    e.preventDefault();

    setSaving(true);
    setError("");
    setSuccess("");

    try {
      const url = editId
        ? `/api/admin/guru/${editId}`
        : "/api/admin/guru";

      const response = await fetch(url, {
        method: editId ? "PUT" : "POST",
        credentials: "include",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify(form),
      });

      const result = await response.json();

      if (!response.ok) {
        throw new Error(result.message || "Gagal menyimpan data");
      }

      closeModal();
      await loadData();
      setSuccess(result.message || "Data guru berhasil disimpan");
    } catch (err) {
      setError(err.message || "Gagal menyimpan data");
    } finally {
      setSaving(false);
    }
  }

  async function handleDelete(id) {
    const yakin = window.confirm(
      "Apakah kamu yakin ingin menghapus guru ini?"
    );

    if (!yakin) return;

    setError("");
    setSuccess("");

    try {
      const response = await fetch(`/api/admin/guru/${id}`, {
        method: "DELETE",
        credentials: "include",
      });

      const result = await response.json();

      if (!response.ok) {
        throw new Error(result.message || "Gagal menghapus guru");
      }

      await loadData();
      setSuccess(result.message);
    } catch (err) {
      setError(err.message || "Gagal menghapus guru");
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
                link === "/admin/guru"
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
                    link === "/admin/guru"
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
                  className="block px-3 py-3 rounded-md text-xs text-white/80 hover:bg-white/10 transition"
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
                Manajemen Guru
              </h2>

              <p className="text-xs md:text-sm text-gray-500 mt-1">
                Kelola semua data guru dari tenaga pendidik.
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
          {error && !modal && (
            <div className="bg-red-50 border border-red-100 text-red-700 p-3 text-sm mb-5 rounded-lg">
              {error}
            </div>
          )}

          {success && (
            <div className="bg-green-50 border border-green-100 text-green-700 p-3 text-sm mb-5 rounded-lg">
              {success}
            </div>
          )}

          {/* ACTION */}
          <div className="flex justify-end mb-5">
            <button
              type="button"
              onClick={openTambah}
              className="bg-[#3925ED] hover:bg-[#2717C9] text-white text-sm px-5 py-2.5 rounded-lg transition"
            >
              + Tambah Guru
            </button>
          </div>

          {/* TABEL GURU */}
          <div className="bg-white rounded-xl border border-gray-100 shadow-sm overflow-hidden">
            <div className="px-5 py-5 border-b border-gray-100">
              <h3 className="text-base font-bold text-[#171044]">
                Data Guru
              </h3>
              <p className="text-xs text-gray-500 mt-1">
                Daftar seluruh tenaga pendidik yang terdaftar.
              </p>
            </div>

            <div className="w-full overflow-x-auto">
              <table className="w-full min-w-[800px] border-collapse text-left">
                <thead>
                  <tr className="bg-[#F5F1FA] text-[#171044] text-xs">
                    <th className="py-4 px-5 font-semibold text-center">No</th>
                    <th className="py-4 px-4 font-semibold">NIP</th>
                    <th className="py-4 px-4 font-semibold">Nama</th>
                    <th className="py-4 px-4 font-semibold">Username</th>
                    <th className="py-4 px-4 font-semibold">Mapel</th>
                    <th className="py-4 px-4 font-semibold text-center">Status</th>
                    <th className="py-4 px-4 font-semibold text-center">Aksi</th>
                  </tr>
                </thead>

                <tbody className="text-sm text-gray-700">
                  {loading ? (
                    <tr>
                      <td
                        colSpan="7"
                        className="py-10 text-center text-gray-500 text-sm"
                      >
                        Memuat data guru...
                      </td>
                    </tr>
                  ) : guru.length === 0 ? (
                    <tr>
                      <td
                        colSpan="7"
                        className="py-10 text-center text-gray-500 text-sm"
                      >
                        Belum ada data guru.
                      </td>
                    </tr>
                  ) : (
                    guru.map((item, index) => (
                      <tr
                        key={item._id}
                        className="border-b border-gray-100 hover:bg-[#FAF9FD] transition"
                      >
                        <td className="py-4 px-5 text-center">
                          {index + 1}
                        </td>

                        <td className="py-4 px-4">
                          {item.nip || "-"}
                        </td>

                        <td className="py-4 px-4 font-medium text-[#171044]">
                          {item.name}
                        </td>

                        <td className="py-4 px-4">
                          {item.username || "-"}
                        </td>

                        <td className="py-4 px-4">
                          {item.mapel?.namaMapel || "-"}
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
                              title="Edit guru"
                              className="p-2 rounded-lg bg-amber-50 text-amber-600 hover:bg-amber-100 transition"
                            >
                              <Pencil size={15} />
                            </button>

                            <button
                              type="button"
                              onClick={() => handleDelete(item._id)}
                              title="Hapus guru"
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
        </main>
      </div>

      {/* MODAL TAMBAH / EDIT */}
      {modal && (
        <div className="fixed inset-0 z-[60] bg-black/40 flex items-center justify-center p-4">
          <div className="bg-white w-full max-w-[480px] max-h-[90vh] overflow-y-auto rounded-xl shadow-xl">
            <div className="flex justify-between items-center px-6 py-5 border-b border-gray-100">
              <div>
                <h2 className="font-bold text-lg text-[#171044]">
                  {editId ? "Edit Guru" : "Tambah Guru"}
                </h2>
                <p className="text-xs text-gray-500 mt-1">
                  Lengkapi informasi data guru.
                </p>
              </div>

              <button
                type="button"
                onClick={closeModal}
                disabled={saving}
                className="p-2 rounded-lg text-gray-500 hover:bg-gray-100 transition"
              >
                <X size={20} />
              </button>
            </div>

            <form onSubmit={handleSubmit} className="p-6 space-y-4">
              {error && (
                <div className="bg-red-50 border border-red-100 text-red-700 p-3 text-xs rounded-lg">
                  {error}
                </div>
              )}

              {/* NIP */}
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">
                  NIP
                </label>

                <input
                  type="text"
                  name="nip"
                  value={form.nip}
                  onChange={handleChange}
                  required
                  className="w-full border border-gray-200 rounded-lg px-3 py-2.5 text-sm outline-none focus:border-[#3925ED] focus:ring-2 focus:ring-[#3925ED]/10"
                  placeholder="Masukkan NIP"
                />
              </div>

              {/* NAMA */}
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">
                  Nama Guru
                </label>

                <input
                  type="text"
                  name="nama"
                  value={form.nama}
                  onChange={handleChange}
                  required
                  className="w-full border border-gray-200 rounded-lg px-3 py-2.5 text-sm outline-none focus:border-[#3925ED] focus:ring-2 focus:ring-[#3925ED]/10"
                  placeholder="Masukkan nama guru"
                />
              </div>

              {/* MAPEL */}
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">
                  Mata Pelajaran
                </label>

                <select
                  name="mapel"
                  value={form.mapel}
                  onChange={handleChange}
                  required
                  className="w-full border border-gray-200 rounded-lg px-3 py-2.5 text-sm outline-none focus:border-[#3925ED] focus:ring-2 focus:ring-[#3925ED]/10 bg-white"
                >
                  <option value="">Pilih Mata Pelajaran</option>

                  {mapel.map((item) => (
                    <option key={item._id} value={item._id}>
                      {item.namaMapel} ({item.kodeMapel})
                    </option>
                  ))}
                </select>

                {mapel.length === 0 && (
                  <p className="text-red-600 text-xs mt-2">
                    Belum ada mata pelajaran aktif. Tambahkan data melalui
                    Manajemen Mapel terlebih dahulu.
                  </p>
                )}
              </div>

              {/* STATUS */}
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">
                  Status
                </label>

                <select
                  name="status"
                  value={form.status}
                  onChange={handleChange}
                  className="w-full border border-gray-200 rounded-lg px-3 py-2.5 text-sm outline-none focus:border-[#3925ED] focus:ring-2 focus:ring-[#3925ED]/10 bg-white"
                >
                  <option value="Aktif">Aktif</option>
                  <option value="Nonaktif">Nonaktif</option>
                </select>
              </div>

              {/* AKUN LOGIN */}
              <div className="flex items-center gap-3 pt-3">
                <span className="text-sm font-semibold text-[#3925ED] whitespace-nowrap">
                  Akun Login Guru
                </span>
                <div className="h-px bg-gray-200 flex-1" />
              </div>

              {/* USERNAME */}
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">
                  Username
                </label>

                <input
                  type="text"
                  name="username"
                  value={form.username}
                  onChange={handleChange}
                  required
                  autoComplete="off"
                  className="w-full border border-gray-200 rounded-lg px-3 py-2.5 text-sm outline-none focus:border-[#3925ED] focus:ring-2 focus:ring-[#3925ED]/10"
                  placeholder="Buat username guru"
                />
              </div>

              {/* PASSWORD */}
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">
                  Password {editId && "(Opsional)"}
                </label>

                <input
                  type="password"
                  name="password"
                  value={form.password}
                  onChange={handleChange}
                  required={!editId}
                  autoComplete="new-password"
                  className="w-full border border-gray-200 rounded-lg px-3 py-2.5 text-sm outline-none focus:border-[#3925ED] focus:ring-2 focus:ring-[#3925ED]/10"
                  placeholder={
                    editId
                      ? "Kosongkan jika tidak ingin mengganti password"
                      : "Buat password untuk akun guru"
                  }
                />

                <p className="text-xs text-gray-500 mt-2">
                  {editId
                    ? "Isi password hanya jika ingin mengganti password guru."
                    : "Username dan password ini akan digunakan guru untuk login."}
                </p>
              </div>

              {/* BUTTON */}
              <div className="flex justify-end gap-3 pt-4 border-t border-gray-100">
                <button
                  type="button"
                  onClick={closeModal}
                  disabled={saving}
                  className="bg-gray-100 hover:bg-gray-200 text-gray-700 px-5 py-2.5 rounded-lg text-sm transition"
                >
                  Batal
                </button>

                <button
                  type="submit"
                  disabled={saving || mapel.length === 0}
                  className="bg-[#3925ED] hover:bg-[#2717C9] text-white px-5 py-2.5 rounded-lg text-sm transition disabled:opacity-50"
                >
                  {saving
                    ? "Menyimpan..."
                    : editId
                      ? "Simpan Perubahan"
                      : "Tambah Guru"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
