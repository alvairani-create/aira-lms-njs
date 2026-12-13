
"use client";

import { useEffect, useState } from "react";
import { Menu } from "lucide-react";

export default function ManajemenGuru() {
  const [guru, setGuru] = useState([]);
  const [mapel, setMapel] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");

  const [modal, setModal] = useState(false);
  const [editId, setEditId] = useState(null);
  const [saving, setSaving] = useState(false);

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
    ["Dashboard", "/admin"],
    ["Manajemen Kelas", "/admin/kelas"],
    ["Manajemen Siswa", "/admin/siswa"],
    ["Manajemen Guru", "/admin/guru"],
    ["Manajemen Mapel", "/admin/mapel"],
    ["Manajemen Kepsek", "/admin/kepsek"],
    ["Manajemen Kurikulum", "/admin/kurikulum"],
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
    <div className="min-h-screen flex bg-white text-black">
      {/* SIDEBAR */}
      <aside className="w-[140px] min-h-screen bg-[#08003d] text-white flex flex-col shrink-0">
        <div className="h-[80px] flex items-center justify-center text-center">
          <h2 className="font-bold italic text-sm leading-5">
            EduLearn
            <br />
            Platform
          </h2>
        </div>

        <nav className="px-3 flex-1 space-y-1">
          {menu.map(([name, link]) => (
            <a
              key={link}
              href={link}
              className={`block text-center text-[10px] py-2 px-1 ${
                link === "/admin/guru"
                  ? "bg-[#3925ed]"
                  : "hover:bg-[#21136e]"
              }`}
            >
              {name}
            </a>
          ))}
        </nav>

        <div className="px-5 pb-12">
          <div className="border-t border-gray-500 pt-3">
            <a href="/login" className="text-[10px]">
              Logout
            </a>
          </div>
        </div>
      </aside>

      {/* MAIN CONTENT */}
      <div className="flex-1 min-w-0">
        {/* HEADER */}
        <header className="min-h-[90px] bg-white border-b border-gray-100 px-5 md:px-8 flex items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            <button
              type="button"
              className="lg:hidden p-2 rounded-lg text-[#171044]"
            >
              <Menu size={21} />
            </button>

            <div>
              <h2 className="text-2xl font-bold text-[#171044]">
                Manajemen Guru
              </h2>

              <p className="text-xs md:text-[13px] text-gray-400 mt-1">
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

        <main className="p-5 md:p-8">
          {/* NOTIFIKASI */}
          {error && (
            <div className="bg-red-100 text-red-700 p-3 text-xs mb-4 rounded">
              {error}
            </div>
          )}

          {success && (
            <div className="bg-green-100 text-green-700 p-3 text-xs mb-4 rounded">
              {success}
            </div>
          )}

          {/* ACTION */}
          <div className="flex justify-end mb-5">
            <button
              onClick={openTambah}
              className="bg-[#3925ed] hover:bg-[#2717c9] text-white text-xs px-5 py-2.5"
            >
              + Tambah Guru
            </button>
          </div>

          {/* TABEL GURU */}
          <div className="w-full overflow-x-auto">
            <table className="w-full min-w-[750px] border-collapse text-center">
              <thead>
                <tr className="bg-[#dfaee8] text-black text-xs">
                  <th className="py-4 px-2">No</th>
                  <th className="py-4 px-2">NIP</th>
                  <th className="py-4 px-2">Nama</th>
                  <th className="py-4 px-2">Username</th>
                  <th className="py-4 px-2">Mapel</th>
                  <th className="py-4 px-2">Status</th>
                  <th className="py-4 px-2">Aksi</th>
                </tr>
              </thead>

              <tbody>
                {loading ? (
                  <tr>
                    <td colSpan="7" className="bg-[#e7c2ed] py-8 text-xs">
                      Memuat data guru...
                    </td>
                  </tr>
                ) : guru.length === 0 ? (
                  <tr>
                    <td colSpan="7" className="bg-[#e7c2ed] py-8 text-xs">
                      Belum ada data guru.
                    </td>
                  </tr>
                ) : (
                  guru.map((item, index) => (
                    <tr
                      key={item._id}
                      className="bg-[#e7c2ed] border-b border-gray-400 text-[10px]"
                    >
                      <td className="py-4 px-2">{index + 1}</td>
                      <td className="py-4 px-2">{item.nip || "-"}</td>
                      <td className="py-4 px-2">{item.name}</td>
                      <td className="py-4 px-2">{item.username || "-"}</td>
                      <td className="py-4 px-2">
                        {item.mapel?.namaMapel || "-"}
                      </td>

                      <td className="py-4 px-2">
                        <span
                          className={`px-3 py-1 ${
                            item.status === "Aktif"
                              ? "bg-[#a5e9b7] text-green-800"
                              : "bg-red-200 text-red-700"
                          }`}
                        >
                          {item.status || "Aktif"}
                        </span>
                      </td>

                      <td className="py-4 px-2">
                        <div className="flex justify-center gap-3">
                          <button
                            onClick={() => openEdit(item)}
                            title="Edit guru"
                            className="bg-white border border-gray-300 px-2 py-1 hover:bg-gray-100"
                          >
                            ✎
                          </button>

                          <button
                            onClick={() => handleDelete(item._id)}
                            title="Hapus guru"
                            className="bg-white border border-gray-300 px-2 py-1 hover:bg-red-100"
                          >
                            🗑
                          </button>
                        </div>
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </main>
      </div>

      {/* MODAL TAMBAH / EDIT */}
      {modal && (
        <div className="fixed inset-0 z-50 bg-black/50 flex items-center justify-center p-4">
          <div className="bg-white w-full max-w-[430px] max-h-[90vh] overflow-y-auto rounded-md p-6">
            <div className="flex justify-between items-center mb-6">
              <h2 className="font-bold text-lg">
                {editId ? "Edit Guru" : "Tambah Guru"}
              </h2>

              <button
                type="button"
                onClick={closeModal}
                disabled={saving}
                className="text-xl"
              >
                ×
              </button>
            </div>

            <form onSubmit={handleSubmit} className="space-y-4">
              {/* NIP */}
              <div>
                <label className="block text-xs font-semibold mb-2">
                  NIP
                </label>

                <input
                  type="text"
                  name="nip"
                  value={form.nip}
                  onChange={handleChange}
                  required
                  className="w-full border border-gray-300 rounded px-3 py-2 text-sm"
                  placeholder="Masukkan NIP"
                />
              </div>

              {/* NAMA */}
              <div>
                <label className="block text-xs font-semibold mb-2">
                  Nama Guru
                </label>

                <input
                  type="text"
                  name="nama"
                  value={form.nama}
                  onChange={handleChange}
                  required
                  className="w-full border border-gray-300 rounded px-3 py-2 text-sm"
                  placeholder="Masukkan nama guru"
                />
              </div>

              {/* MAPEL */}
              <div>
                <label className="block text-xs font-semibold mb-2">
                  Mata Pelajaran
                </label>

                <select
                  name="mapel"
                  value={form.mapel}
                  onChange={handleChange}
                  required
                  className="w-full border border-gray-300 rounded px-3 py-2 text-sm"
                >
                  <option value="">Pilih Mata Pelajaran</option>

                  {mapel.map((item) => (
                    <option key={item._id} value={item._id}>
                      {item.namaMapel} ({item.kodeMapel})
                    </option>
                  ))}
                </select>

                {mapel.length === 0 && (
                  <p className="text-red-600 text-[10px] mt-2">
                    Belum ada mata pelajaran aktif. Tambahkan data melalui
                    Manajemen Mapel terlebih dahulu.
                  </p>
                )}
              </div>

              {/* STATUS */}
              <div>
                <label className="block text-xs font-semibold mb-2">
                  Status
                </label>

                <select
                  name="status"
                  value={form.status}
                  onChange={handleChange}
                  className="w-full border border-gray-300 rounded px-3 py-2 text-sm"
                >
                  <option value="Aktif">Aktif</option>
                  <option value="Nonaktif">Nonaktif</option>
                </select>
              </div>

              {/* AKUN LOGIN */}
              <div className="flex items-center gap-3 pt-3">
                <span className="text-xs font-bold text-[#3925ed] whitespace-nowrap">
                  Akun Login Guru
                </span>
                <div className="h-px bg-gray-300 flex-1" />
              </div>

              {/* USERNAME */}
              <div>
                <label className="block text-xs font-semibold mb-2">
                  Username
                </label>

                <input
                  type="text"
                  name="username"
                  value={form.username}
                  onChange={handleChange}
                  required
                  autoComplete="off"
                  className="w-full border border-gray-300 rounded px-3 py-2 text-sm"
                  placeholder="Buat username guru"
                />
              </div>

              {/* PASSWORD */}
              <div>
                <label className="block text-xs font-semibold mb-2">
                  Password {editId && "(Opsional)"}
                </label>

                <input
                  type="password"
                  name="password"
                  value={form.password}
                  onChange={handleChange}
                  required={!editId}
                  autoComplete="new-password"
                  className="w-full border border-gray-300 rounded px-3 py-2 text-sm"
                  placeholder={
                    editId
                      ? "Kosongkan jika tidak ingin mengganti password"
                      : "Buat password untuk akun guru"
                  }
                />

                <p className="text-[10px] text-gray-500 mt-1">
                  {editId
                    ? "Isi password hanya jika ingin mengganti password guru."
                    : "Username dan password ini akan digunakan guru untuk login."}
                </p>
              </div>

              {/* BUTTON */}
              <div className="flex justify-end gap-3 pt-3">
                <button
                  type="button"
                  onClick={closeModal}
                  disabled={saving}
                  className="bg-gray-200 px-5 py-2 text-xs"
                >
                  Batal
                </button>

                <button
                  type="submit"
                  disabled={saving || mapel.length === 0}
                  className="bg-[#3925ed] text-white px-5 py-2 text-xs disabled:opacity-50"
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
