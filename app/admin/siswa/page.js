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

export default function ManajemenSiswa() {
  const [siswa, setSiswa] = useState([]);
  const [kelas, setKelas] = useState([]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [modal, setModal] = useState(false);
  const [editing, setEditing] = useState(null);
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");
  const [sidebarOpen, setSidebarOpen] = useState(false);

  const initialForm = {
    nis: "",
    nama: "",
    kelas: "",
    jenisKelamin: "",
    status: "Aktif",
    username: "",
    password: "",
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

  // AMBIL DATA DARI MONGODB
  async function fetchData() {
    try {
      setLoading(true);
      setError("");

      const response = await fetch("/api/admin/siswa", {
        credentials: "include",
        cache: "no-store",
      });

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.message || "Gagal mengambil data siswa");
      }

      setSiswa(data.siswa || []);
      setKelas(data.kelas || []);
    } catch (err) {
      setError(err.message || "Gagal mengambil data siswa");
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    fetchData();
  }, []);

  // MODAL TAMBAH
  function openAdd() {
    setEditing(null);
    setForm(initialForm);
    setMessage("");
    setError("");
    setModal(true);
  }

  // MODAL EDIT
  function openEdit(item) {
    setEditing(item);

    setForm({
      nis: item.nis || "",
      nama: item.nama || "",
      kelas: item.kelas || "",
      jenisKelamin: item.jenisKelamin || "",
      status: item.status || "Aktif",
      username: item.username ?? "",
      password: "",
    });

    setMessage("");
    setError("");
    setModal(true);
  }

  function closeModal() {
    if (saving) return;

    setModal(false);
    setForm(initialForm);
    setEditing(null);
    setError("");
  }

  // INPUT FORM
  function handleChange(e) {
    const { name, value } = e.target;

    setForm((prev) => ({
      ...prev,
      [name]: value,
    }));
  }

  // SIMPAN / EDIT SISWA
  async function handleSubmit(e) {
    e.preventDefault();

    try {
      setSaving(true);
      setMessage("");
      setError("");

      const url = editing
        ? `/api/admin/siswa/${editing._id}`
        : "/api/admin/siswa";

      const response = await fetch(url, {
        method: editing ? "PUT" : "POST",
        credentials: "include",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          ...form,
          username: form.username,
        }),
      });

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.message || "Gagal menyimpan data siswa");
      }

      const isEditing = Boolean(editing);

      setModal(false);
      setForm(initialForm);
      setEditing(null);

      await fetchData();

      setMessage(
        isEditing
          ? "Data siswa dan akun berhasil diperbarui"
          : "Siswa dan akun login berhasil ditambahkan"
      );
    } catch (err) {
      setError(err.message || "Terjadi kesalahan");
    } finally {
      setSaving(false);
    }
  }

  // HAPUS SISWA
  async function handleDelete(id) {
    const yakin = window.confirm(
      "Apakah kamu yakin ingin menghapus data siswa ini beserta akun loginnya?"
    );

    if (!yakin) return;

    try {
      setMessage("");
      setError("");

      const response = await fetch(`/api/admin/siswa/${id}`, {
        method: "DELETE",
        credentials: "include",
      });

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.message || "Gagal menghapus siswa");
      }

      await fetchData();
      setMessage("Siswa dan akun login berhasil dihapus");
    } catch (err) {
      setError(err.message || "Gagal menghapus siswa");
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
                link === "/admin/siswa"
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
                    link === "/admin/siswa"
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
                Manajemen Siswa
              </h2>

              <p className="text-xs md:text-sm text-gray-500 mt-1">
                Kelola semua data siswa yang terdaftar.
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
          {message && (
            <div className="bg-green-50 border border-green-100 text-green-700 p-3 text-sm mb-5 rounded-lg flex items-center justify-between">
              <span>{message}</span>
              <button
                type="button"
                onClick={() => setMessage("")}
                className="text-lg"
              >
                ×
              </button>
            </div>
          )}

          {error && (
            <div className="bg-red-50 border border-red-100 text-red-700 p-3 text-sm mb-5 rounded-lg">
              {error}
            </div>
          )}

          {/* TOMBOL TAMBAH */}
          <div className="flex justify-end mb-5">
            <button
              type="button"
              onClick={openAdd}
              className="bg-[#3925ED] hover:bg-[#2717C9] text-white text-sm px-5 py-2.5 rounded-lg transition"
            >
              + Tambah Siswa
            </button>
          </div>

          {/* TABEL SISWA */}
          <div className="bg-white rounded-xl border border-gray-100 shadow-sm overflow-hidden">
            <div className="px-5 py-5 border-b border-gray-100">
              <h3 className="text-base font-bold text-[#171044]">
                Data Siswa
              </h3>

              <p className="text-xs text-gray-500 mt-1">
                Daftar seluruh siswa yang terdaftar di Edulearn.
              </p>
            </div>

            <div className="w-full overflow-x-auto">
              <table className="w-full min-w-[900px] border-collapse text-left">
                <thead>
                  <tr className="bg-[#F5F1FA] text-[#171044] text-xs">
                    <th className="py-4 px-5 font-semibold text-center">No</th>
                    <th className="py-4 px-4 font-semibold">NIS</th>
                    <th className="py-4 px-4 font-semibold">Nama</th>
                    <th className="py-4 px-4 font-semibold">Username</th>
                    <th className="py-4 px-4 font-semibold">Kelas</th>
                    <th className="py-4 px-4 font-semibold">Jenis Kelamin</th>
                    <th className="py-4 px-4 font-semibold text-center">Status</th>
                    <th className="py-4 px-4 font-semibold text-center">Aksi</th>
                  </tr>
                </thead>

                <tbody className="text-sm text-gray-700">
                  {loading ? (
                    <tr>
                      <td
                        colSpan="8"
                        className="py-10 text-center text-gray-500"
                      >
                        Memuat data siswa...
                      </td>
                    </tr>
                  ) : siswa.length === 0 ? (
                    <tr>
                      <td
                        colSpan="8"
                        className="py-10 text-center text-gray-500"
                      >
                        Belum ada data siswa.
                      </td>
                    </tr>
                  ) : (
                    siswa.map((item, index) => (
                      <tr
                        key={item._id}
                        className="border-b border-gray-100 hover:bg-[#FAF9FD] transition"
                      >
                        <td className="py-4 px-5 text-center">
                          {index + 1}
                        </td>

                        <td className="py-4 px-4">
                          {item.nis || "-"}
                        </td>

                        <td className="py-4 px-4 font-medium text-[#171044]">
                          {item.nama}
                        </td>

                        <td className="py-4 px-4">
                          {item.username || "-"}
                        </td>

                        <td className="py-4 px-4">
                          {item.kelas || "-"}
                        </td>

                        <td className="py-4 px-4">
                          {item.jenisKelamin || "-"}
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
                              title="Edit siswa"
                              className="p-2 rounded-lg bg-amber-50 text-amber-600 hover:bg-amber-100 transition"
                            >
                              <Pencil size={15} />
                            </button>

                            <button
                              type="button"
                              onClick={() => handleDelete(item._id)}
                              title="Hapus siswa"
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
          {modal && (
            <div
              className="fixed inset-0 z-[60] bg-black/40 flex items-center justify-center p-4"
              onClick={closeModal}
            >
              <div
                className="bg-white w-full max-w-[480px] max-h-[90vh] overflow-y-auto rounded-xl shadow-xl"
                onClick={(e) => e.stopPropagation()}
              >
                <div className="flex justify-between items-center px-6 py-5 border-b border-gray-100">
                  <div>
                    <h2 className="font-bold text-lg text-[#171044]">
                      {editing ? "Edit Data Siswa" : "Tambah Siswa"}
                    </h2>

                    <p className="text-xs text-gray-500 mt-1">
                      Lengkapi informasi data siswa.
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

                  {/* NIS */}
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-2">
                      NIS
                    </label>

                    <input
                      type="text"
                      name="nis"
                      value={form.nis}
                      onChange={handleChange}
                      placeholder="Masukkan NIS"
                      required
                      className="w-full border border-gray-200 rounded-lg px-3 py-2.5 text-sm outline-none focus:border-[#3925ED] focus:ring-2 focus:ring-[#3925ED]/10"
                    />
                  </div>

                  {/* NAMA */}
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-2">
                      Nama Siswa
                    </label>

                    <input
                      type="text"
                      name="nama"
                      value={form.nama}
                      onChange={handleChange}
                      placeholder="Masukkan nama siswa"
                      required
                      className="w-full border border-gray-200 rounded-lg px-3 py-2.5 text-sm outline-none focus:border-[#3925ED] focus:ring-2 focus:ring-[#3925ED]/10"
                    />
                  </div>

                  {/* KELAS */}
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-2">
                      Kelas
                    </label>

                    <select
                      name="kelas"
                      value={form.kelas}
                      onChange={handleChange}
                      required
                      className="w-full border border-gray-200 rounded-lg px-3 py-2.5 text-sm outline-none focus:border-[#3925ED] focus:ring-2 focus:ring-[#3925ED]/10 bg-white"
                    >
                      <option value="">Pilih Kelas</option>

                      {kelas.map((item) => (
                        <option key={item._id} value={item.namaKelas}>
                          {item.namaKelas}
                        </option>
                      ))}
                    </select>
                  </div>

                  {/* JENIS KELAMIN */}
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-2">
                      Jenis Kelamin
                    </label>

                    <select
                      name="jenisKelamin"
                      value={form.jenisKelamin}
                      onChange={handleChange}
                      required
                      className="w-full border border-gray-200 rounded-lg px-3 py-2.5 text-sm outline-none focus:border-[#3925ED] focus:ring-2 focus:ring-[#3925ED]/10 bg-white"
                    >
                      <option value="">Pilih Jenis Kelamin</option>
                      <option value="Laki-laki">Laki-laki</option>
                      <option value="Perempuan">Perempuan</option>
                    </select>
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
                      required
                      className="w-full border border-gray-200 rounded-lg px-3 py-2.5 text-sm outline-none focus:border-[#3925ED] focus:ring-2 focus:ring-[#3925ED]/10 bg-white"
                    >
                      <option value="Aktif">Aktif</option>
                      <option value="Nonaktif">Nonaktif</option>
                    </select>
                  </div>

                  {/* AKUN LOGIN SISWA */}
                  <div className="flex items-center gap-3 pt-3">
                    <span className="text-sm font-semibold text-[#3925ED] whitespace-nowrap">
                      Akun Login Siswa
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
                      placeholder="Buat username siswa"
                      autoComplete="off"
                      required
                      className="w-full border border-gray-200 rounded-lg px-3 py-2.5 text-sm outline-none focus:border-[#3925ED] focus:ring-2 focus:ring-[#3925ED]/10"
                    />
                  </div>

                  {/* PASSWORD */}
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-2">
                      Password {editing ? "(Opsional)" : ""}
                    </label>

                    <input
                      type="password"
                      name="password"
                      value={form.password}
                      onChange={handleChange}
                      placeholder={
                        editing
                          ? "Kosongkan jika tidak ingin mengganti password"
                          : "Buat password untuk akun siswa"
                      }
                      autoComplete="new-password"
                      required={!editing}
                      className="w-full border border-gray-200 rounded-lg px-3 py-2.5 text-sm outline-none focus:border-[#3925ED] focus:ring-2 focus:ring-[#3925ED]/10"
                    />

                    <p className="text-xs text-gray-500 mt-2">
                      {editing
                        ? "Isi password hanya jika ingin mengganti password siswa."
                        : "Username dan password ini akan digunakan siswa untuk login."}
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
                      disabled={saving || kelas.length === 0}
                      className="bg-[#3925ED] hover:bg-[#2717C9] text-white px-5 py-2.5 rounded-lg text-sm transition disabled:opacity-50"
                    >
                      {saving
                        ? "Menyimpan..."
                        : editing
                          ? "Simpan Perubahan"
                          : "Tambah Siswa"}
                    </button>
                  </div>
                </form>
              </div>
            </div>
          )}
        </main>
      </div>
    </div>
  );
}