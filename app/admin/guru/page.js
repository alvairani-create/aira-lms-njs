
"use client";

import { useEffect, useState } from "react";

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
    email: "",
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
      username: item.username || "",
      mapel: item.mapel?._id || "",
      email: item.email || "",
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

      setSuccess(result.message);
      closeModal();

      await loadData();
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

      setSuccess(result.message);
      await loadData();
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
      <main className="flex-1 min-w-0 p-5 md:p-7">

        {/* HEADER */}
        <header className="flex justify-between items-center mb-10">

          <div>
            <h1 className="text-xl font-bold">
              Manajemen Guru
            </h1>

            <p className="text-[10px] text-gray-600 mt-1">
              Kelola semua data guru dari tenaga pendidik.
            </p>
          </div>

          <div className="flex items-center gap-2">
            <div className="w-7 h-7 rounded-full bg-[#b41c0b] text-white flex items-center justify-center font-bold text-xs">
              A
            </div>

            <div className="text-[10px]">
              <p className="font-bold">Administrator</p>
              <p className="text-gray-500">Administrator</p>
            </div>
          </div>

        </header>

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

          <table className="w-full min-w-[850px] border-collapse text-center">

            <thead>
              <tr className="bg-[#dfaee8] text-black text-xs">
                <th className="py-4 px-2">No</th>
                <th className="py-4 px-2">NIP</th>
                <th className="py-4 px-2">Nama</th>
                <th className="py-4 px-2">Username</th>
                <th className="py-4 px-2">Mapel</th>
                <th className="py-4 px-2">Email</th>
                <th className="py-4 px-2">Status</th>
                <th className="py-4 px-2">Aksi</th>
              </tr>
            </thead>

            <tbody>

              {loading ? (
                <tr>
                  <td colSpan="8" className="bg-[#e7c2ed] py-8 text-xs">
                    Memuat data guru...
                  </td>
                </tr>
              ) : guru.length === 0 ? (
                <tr>
                  <td colSpan="8" className="bg-[#e7c2ed] py-8 text-xs">
                    Belum ada data guru.
                  </td>
                </tr>
              ) : (
                guru.map((item, index) => (
                  <tr
                    key={item._id}
                    className="bg-[#e7c2ed] border-b border-gray-400 text-[10px]"
                  >
                    <td className="py-4 px-2">
                      {index + 1}
                    </td>

                    <td className="py-4 px-2">
                      {item.nip || "-"}
                    </td>

                    <td className="py-4 px-2">
                      {item.name}
                    </td>

                    <td className="py-4 px-2">
                      {item.username || "-"}
                    </td>

                    <td className="py-4 px-2">
                      {item.mapel?.namaMapel || "-"}
                    </td>

                    <td className="py-4 px-2">
                      {item.email}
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

      {/* MODAL TAMBAH / EDIT */}
      {modal && (
        <div className="fixed inset-0 z-50 bg-black/50 flex items-center justify-center p-4">

          <div className="bg-white w-full max-w-[430px] max-h-[90vh] overflow-y-auto rounded-md p-6">

            <div className="flex justify-between items-center mb-6">
              <h2 className="font-bold text-lg">
                {editId ? "Edit Guru" : "Tambah Guru"}
              </h2>

              <button
                onClick={closeModal}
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
                  value={form.nip}
                  onChange={(e) =>
                    setForm({ ...form, nip: e.target.value })
                  }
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
                  value={form.nama}
                  onChange={(e) =>
                    setForm({ ...form, nama: e.target.value })
                  }
                  required
                  className="w-full border border-gray-300 rounded px-3 py-2 text-sm"
                  placeholder="Masukkan nama guru"
                />
              </div>

              {/* USERNAME */}
              <div>
                <label className="block text-xs font-semibold mb-2">
                  Username Login
                </label>

                <input
                  type="text"
                  value={form.username}
                  onChange={(e) =>
                    setForm({
                      ...form,
                      username: e.target.value.toLowerCase(),
                    })
                  }
                  required
                  minLength={3}
                  maxLength={30}
                  pattern="[a-z0-9._-]+"
                  className="w-full border border-gray-300 rounded px-3 py-2 text-sm"
                  placeholder="Contoh: jasmine"
                />

                <p className="text-[10px] text-gray-500 mt-1">
                  Gunakan 3-30 karakter: huruf kecil, angka, titik, garis bawah, atau tanda minus.
                </p>
              </div>

              {/* MAPEL */}
              <div>
                <label className="block text-xs font-semibold mb-2">
                  Mata Pelajaran
                </label>

                <select
                  value={form.mapel}
                  onChange={(e) =>
                    setForm({ ...form, mapel: e.target.value })
                  }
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
                    Belum ada mata pelajaran aktif. Tambahkan data melalui Manajemen Mapel terlebih dahulu.
                  </p>
                )}
              </div>

              {/* EMAIL */}
              <div>
                <label className="block text-xs font-semibold mb-2">
                  Email
                </label>

                <input
                  type="email"
                  value={form.email}
                  onChange={(e) =>
                    setForm({ ...form, email: e.target.value })
                  }
                  required
                  className="w-full border border-gray-300 rounded px-3 py-2 text-sm"
                  placeholder="Masukkan email"
                />
              </div>

              {/* PASSWORD */}
              <div>
                <label className="block text-xs font-semibold mb-2">
                  Password {editId && "(Kosongkan jika tidak diubah)"}
                </label>

                <input
                  type="password"
                  value={form.password}
                  onChange={(e) =>
                    setForm({ ...form, password: e.target.value })
                  }
                  required={!editId}
                  minLength={editId ? undefined : 6}
                  className="w-full border border-gray-300 rounded px-3 py-2 text-sm"
                  placeholder="Masukkan password"
                />
              </div>

              {/* STATUS */}
              <div>
                <label className="block text-xs font-semibold mb-2">
                  Status
                </label>

                <select
                  value={form.status}
                  onChange={(e) =>
                    setForm({ ...form, status: e.target.value })
                  }
                  className="w-full border border-gray-300 rounded px-3 py-2 text-sm"
                >
                  <option value="Aktif">Aktif</option>
                  <option value="Nonaktif">Nonaktif</option>
                </select>
              </div>

              {/* BUTTON */}
              <div className="flex justify-end gap-3 pt-3">

                <button
                  type="button"
                  onClick={closeModal}
                  className="bg-gray-200 px-5 py-2 text-xs"
                >
                  Batal
                </button>

                <button
                  type="submit"
                  disabled={saving || (!editId && mapel.length === 0)}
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
