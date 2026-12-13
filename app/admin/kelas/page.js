
"use client";

import { useEffect, useState } from "react";
import { Menu } from "lucide-react";

const initialForm = {
  namaKelas: "",
  tingkat: "",
  waliKelas: "",
  status: "Aktif",
};

export default function ManajemenKelas() {
  const [kelas, setKelas] = useState([]);
  const [guru, setGuru] = useState([]);
  const [form, setForm] = useState({ ...initialForm });
  const [editing, setEditing] = useState(null);
  const [showForm, setShowForm] = useState(false);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const [sidebarOpen, setSidebarOpen] = useState(false);

  // AMBIL DATA MONGODB
  async function loadData() {
    try {
      setLoading(true);
      setError("");

      const response = await fetch("/api/admin/kelas", {
        credentials: "include",
        cache: "no-store",
      });

      const result = await response.json();

      if (!response.ok) {
        throw new Error(result.message || "Gagal mengambil data");
      }

      setKelas(Array.isArray(result.kelas) ? result.kelas : []);
      setGuru(Array.isArray(result.guru) ? result.guru : []);
    } catch (err) {
      setError(err.message || "Terjadi kesalahan");
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    loadData();
  }, []);

  // TAMBAH KELAS
  function openAdd() {
    setEditing(null);
    setForm({ ...initialForm });
    setError("");
    setShowForm(true);
  }

  // EDIT KELAS
  function openEdit(item) {
    setEditing(item._id);

    setForm({
      namaKelas: item.namaKelas ?? "",
      tingkat: item.tingkat ?? "",
      waliKelas: item.waliKelas?._id ?? "",
      status: item.status ?? "Aktif",
    });

    setError("");
    setShowForm(true);
  }

  // SIMPAN DATA
  async function saveKelas(e) {
    e.preventDefault();

    setSaving(true);
    setError("");

    try {
      const payload = {
        namaKelas: form.namaKelas.trim(),
        tingkat: form.tingkat.trim(),
        waliKelas: form.waliKelas,
        status: form.status || "Aktif",
      };

      const response = await fetch(
        editing
          ? `/api/admin/kelas/${editing}`
          : "/api/admin/kelas",
        {
          method: editing ? "PATCH" : "POST",
          credentials: "include",
          headers: {
            "Content-Type": "application/json",
          },
          body: JSON.stringify(payload),
        }
      );

      const result = await response.json();

      if (!response.ok) {
        throw new Error(result.message || "Gagal menyimpan kelas");
      }

      setShowForm(false);
      setForm({ ...initialForm });
      setEditing(null);

      await loadData();

      alert(result.message);
    } catch (err) {
      setError(err.message || "Gagal menyimpan kelas");
    } finally {
      setSaving(false);
    }
  }

  // HAPUS KELAS
  async function deleteKelas(id) {
    const yakin = confirm("Yakin ingin menghapus kelas ini?");

    if (!yakin) return;

    try {
      const response = await fetch(`/api/admin/kelas/${id}`, {
        method: "DELETE",
        credentials: "include",
      });

      const result = await response.json();

      if (!response.ok) {
        throw new Error(result.message || "Gagal menghapus kelas");
      }

      await loadData();

      alert(result.message);
    } catch (err) {
      alert(err.message || "Gagal menghapus kelas");
    }
  }

  const menu = [
    ["Dashboard", "/admin"],
    ["Manajemen Kelas", "/admin/kelas"],
    ["Manajemen Siswa", "/admin/siswa"],
    ["Manajemen Guru", "/admin/guru"],
    ["Manajemen Mapel", "/admin/mapel"],
    ["Manajemen Kepsek", "/admin/kepsek"],
    ["Manajemen Kurikulum", "/admin/kurikulum"],
  ];

  return (
    <div className="min-h-screen bg-[#f5f5f5] flex">

      {/* SIDEBAR */}
      <aside
        className={`fixed lg:static inset-y-0 left-0 z-[101] w-[140px] bg-[#08003d] text-white flex flex-col shrink-0 transition-transform duration-300 ${
          sidebarOpen ? "translate-x-0" : "-translate-x-full lg:translate-x-0"
        }`}
      >
        <div className="h-[80px] flex items-center justify-center text-center">
          <h2 className="font-bold italic text-sm leading-5">
            EduLearn
            <br />
            Platform
          </h2>
        </div>

        <nav className="px-3 flex-1 space-y-1">
          {menu.map(([name, link], i) => (
            <a
              key={link}
              href={link}
              onClick={() => setSidebarOpen(false)}
              className={`block text-center text-[10px] py-2 px-1 ${
                i === 1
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

      {/* OVERLAY MOBILE */}
      {sidebarOpen && (
        <button
          type="button"
          aria-label="Tutup menu"
          onClick={() => setSidebarOpen(false)}
          className="fixed inset-0 z-[100] bg-black/40 lg:hidden"
        />
      )}

      {/* CONTENT */}
      <main className="flex-1 min-w-0 bg-white">

        {/* HEADER - DISESUAIKAN DENGAN ROLE GURU GENERATE NILAI */}
        <header className="min-h-[90px] bg-white border-b border-gray-100 px-5 md:px-8 flex items-center justify-between gap-4">

          <div className="flex items-center gap-3 min-w-0">
            <button
              type="button"
              onClick={() => setSidebarOpen(true)}
              className="lg:hidden p-2 rounded-lg text-[#171044]"
              aria-label="Buka menu"
            >
              <Menu size={21} />
            </button>

            <div>
              <h2 className="text-2xl font-bold text-[#171044]">
                Manajemen Kelas
              </h2>

              <p className="text-xs md:text-[13px] text-gray-400 mt-1">
                Kelola semua data kelas yang ada di sekolah.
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

              <p className="text-xs text-gray-500">
                Administrator
              </p>
            </div>
          </div>
        </header>

        <div className="p-5 md:p-8">

          {/* ERROR */}
          {error && (
            <div className="mb-4 p-3 bg-red-100 text-red-700 text-xs">
              {error}
            </div>
          )}

          {/* BUTTON TAMBAH DI ATAS TABEL */}
          <div className="mb-3 flex justify-end">
            <button
              type="button"
              onClick={openAdd}
              className="bg-[#3925ed] text-white px-5 py-2 text-xs hover:bg-[#2818c9]"
            >
              + Tambah Kelas
            </button>
          </div>

          {/* TABLE */}
          <div className="overflow-x-auto">
            <table className="w-full min-w-[650px] border-collapse text-center">
              <thead>
                <tr className="bg-[#dfa9e9] text-black text-xs">
                  <th className="p-3">No</th>
                  <th className="p-3">Nama Kelas</th>
                  <th className="p-3">Tingkat</th>
                  <th className="p-3">Wali Kelas</th>
                  <th className="p-3">Status</th>
                  <th className="p-3">Aksi</th>
                </tr>
              </thead>

              <tbody>
                {loading ? (
                  <tr>
                    <td colSpan={6} className="p-8 text-sm">
                      Memuat data MongoDB...
                    </td>
                  </tr>
                ) : kelas.length === 0 ? (
                  <tr>
                    <td colSpan={6} className="p-8 text-sm">
                      Belum ada data kelas.
                    </td>
                  </tr>
                ) : (
                  kelas.map((item, index) => (
                    <tr
                      key={item._id}
                      className="bg-[#e4b9eb] border-b border-[#a88cae] text-[10px] text-black"
                    >
                      <td className="p-3">
                        {index + 1}
                      </td>

                      <td className="p-3">
                        {item.namaKelas}
                      </td>

                      <td className="p-3">
                        {item.tingkat}
                      </td>

                      <td className="p-3">
                        {item.waliKelas?.name || "Tidak tersedia"}
                      </td>

                      <td className="p-3">
                        <span
                          className={`px-2 py-1 ${
                            item.status === "Aktif"
                              ? "bg-[#9cf2b3] text-green-800"
                              : "bg-red-200 text-red-800"
                          }`}
                        >
                          {item.status || "Aktif"}
                        </span>
                      </td>

                      <td className="p-3">
                        <div className="flex justify-center gap-3">
                          <button
                            type="button"
                            onClick={() => openEdit(item)}
                            title="Edit"
                            className="bg-white w-6 h-6 hover:bg-gray-200"
                          >
                            <span className="text-black">✎</span>
                          </button>

                          <button
                            type="button"
                            onClick={() => deleteKelas(item._id)}
                            title="Hapus"
                            className="bg-white w-6 h-6 hover:bg-red-100"
                          >
                            <span className="text-gray-600">▤</span>
                          </button>
                        </div>
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>

          {/* MODAL FORM */}
          {showForm && (
            <div className="fixed inset-0 z-50 bg-black/40 flex items-center justify-center p-4">
              <form
                onSubmit={saveKelas}
                className="bg-white w-full max-w-md p-6 shadow-xl"
              >
                <h2 className="font-bold text-lg mb-5">
                  {editing ? "Edit Kelas" : "Tambah Kelas"}
                </h2>

                <div className="space-y-4">

                  {/* NAMA KELAS */}
                  <div>
                    <label className="block text-xs mb-2">
                      Nama Kelas
                    </label>

                    <input
                      type="text"
                      required
                      value={form.namaKelas ?? ""}
                      onChange={(e) =>
                        setForm({
                          ...form,
                          namaKelas: e.target.value,
                        })
                      }
                      placeholder="Masukkan nama kelas"
                      className="w-full border p-2 text-sm"
                    />
                  </div>

                  {/* TINGKAT */}
                  <div>
                    <label className="block text-xs mb-2">
                      Tingkat
                    </label>

                    <select
                      required
                      value={form.tingkat ?? ""}
                      onChange={(e) =>
                        setForm({
                          ...form,
                          tingkat: e.target.value,
                        })
                      }
                      className="w-full border p-2 text-sm"
                    >
                      <option value="">Pilih tingkat</option>
                      <option value="X">X</option>
                      <option value="XI">XI</option>
                      <option value="XII">XII</option>
                    </select>
                  </div>

                  {/* WALI KELAS */}
                  <div>
                    <label className="block text-xs mb-2">
                      Wali Kelas
                    </label>

                    <select
                      required
                      value={form.waliKelas ?? ""}
                      onChange={(e) =>
                        setForm({
                          ...form,
                          waliKelas: e.target.value,
                        })
                      }
                      className="w-full border p-2 text-sm"
                    >
                      <option value="">Pilih wali kelas</option>

                      {guru.map((item) => (
                        <option key={item._id} value={item._id}>
                          {item.name}
                        </option>
                      ))}
                    </select>

                    {guru.length === 0 && (
                      <p className="text-red-600 text-xs mt-1">
                        Belum ada akun Guru di database.
                      </p>
                    )}
                  </div>

                  {/* STATUS */}
                  <div>
                    <label className="block text-xs mb-2">
                      Status
                    </label>

                    <select
                      value={form.status ?? "Aktif"}
                      onChange={(e) =>
                        setForm({
                          ...form,
                          status: e.target.value,
                        })
                      }
                      className="w-full border p-2 text-sm"
                    >
                      <option value="Aktif">Aktif</option>
                      <option value="Nonaktif">Nonaktif</option>
                    </select>
                  </div>
                </div>

                {/* BUTTON MODAL */}
                <div className="flex justify-end gap-2 mt-6">
                  <button
                    type="button"
                    onClick={() => {
                      setShowForm(false);
                      setForm({ ...initialForm });
                      setEditing(null);
                      setError("");
                    }}
                    className="px-4 py-2 border text-xs"
                  >
                    Batal
                  </button>

                  <button
                    type="submit"
                    disabled={saving || guru.length === 0}
                    className="px-4 py-2 bg-[#3925ed] text-white text-xs disabled:opacity-50"
                  >
                    {saving ? "Menyimpan..." : "Simpan"}
                  </button>
                </div>
              </form>
            </div>
          )}

        </div>
      </main>
    </div>
  );
}
