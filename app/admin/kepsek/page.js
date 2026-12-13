
"use client";

import { useEffect, useState } from "react";
import { Menu, X } from "lucide-react";

const initialForm = {
  nip: "",
  nama: "",
  periodeMulai: "",
  periodeSelesai: "",
  status: "Aktif",
};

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
      {/* SIDEBAR MOBILE OVERLAY */}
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
        } lg:flex fixed lg:static inset-y-0 left-0 z-50 w-[140px] bg-[#08003d] text-white flex-col shrink-0`}
      >
        <div className="h-[80px] flex items-center justify-center text-center relative">
          <h2 className="font-bold italic text-sm leading-5">
            EduLearn
            <br />
            Platform
          </h2>

          <button
            type="button"
            onClick={() => setSidebarOpen(false)}
            className="absolute top-3 right-2 lg:hidden"
          >
            <X size={18} />
          </button>
        </div>

        <nav className="px-3 flex-1 space-y-1">
          {menu.map(([name, link], index) => (
            <a
              key={link}
              href={link}
              onClick={() => setSidebarOpen(false)}
              className={`block text-center text-[10px] py-2 px-1 ${
                index === 5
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
      <div className="flex-1 min-w-0 bg-white">
        {/* HEADER */}
        <header className="min-h-[90px] bg-white border-b border-gray-100 px-5 md:px-8 flex items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            <button
              type="button"
              onClick={() => setSidebarOpen(true)}
              className="lg:hidden p-2 rounded-lg text-[#171044]"
            >
              <Menu size={21} />
            </button>

            <div>
              <h2 className="text-2xl font-bold text-[#171044]">
                Manajemen Kepala Sekolah
              </h2>

              <p className="text-xs md:text-[13px] text-gray-400 mt-1">
                Kelola data kepala sekolah dari waktu ke waktu.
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
          {/* ERROR */}
          {error && (
            <div className="mb-4 p-3 bg-red-100 text-red-700 text-xs">
              {error}
            </div>
          )}

          {/* TOMBOL TAMBAH */}
          <div className="flex justify-end mb-3">
            <button
              type="button"
              onClick={openAdd}
              className="bg-[#3925ed] text-white px-5 py-2 text-xs hover:bg-[#2818c9]"
            >
              + Tambah Kepsek
            </button>
          </div>

          {/* TABEL */}
          <div className="overflow-x-auto">
            <table className="w-full min-w-[750px] border-collapse text-center">
              <thead>
                <tr className="bg-[#dfa9e9] text-black text-sm">
                  <th className="p-3">No</th>
                  <th className="p-3">NIP</th>
                  <th className="p-3">Nama Kepsek</th>
                  <th className="p-3">Periode Mulai-Selesai</th>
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
                ) : kepsek.length === 0 ? (
                  <tr>
                    <td colSpan={6} className="p-8 text-sm">
                      Belum ada data Kepala Sekolah.
                    </td>
                  </tr>
                ) : (
                  kepsek.map((item, index) => (
                    <tr
                      key={item._id}
                      className="bg-[#e4b9eb] border-b border-[#a88cae] text-xs text-black"
                    >
                      <td className="p-4">{index + 1}</td>

                      <td className="p-4">{item.nip}</td>

                      <td className="p-4">{item.nama}</td>

                      <td className="p-4 whitespace-nowrap">
                        {formatTanggal(item.periodeMulai)}
                        {" - "}
                        {formatTanggal(item.periodeSelesai)}
                      </td>

                      <td className="p-4">
                        <span
                          className={`px-2 py-1 ${
                            item.status === "Aktif"
                              ? "bg-[#9cf2b3] text-green-800"
                              : "bg-red-200 text-red-800"
                          }`}
                        >
                          {item.status}
                        </span>
                      </td>

                      <td className="p-4">
                        <div className="flex justify-center gap-3">
                          <button
                            type="button"
                            onClick={() => openEdit(item)}
                            title="Edit"
                            className="bg-white w-7 h-7 hover:bg-gray-200"
                          >
                            <span className="text-black">✎</span>
                          </button>

                          <button
                            type="button"
                            onClick={() => deleteKepsek(item._id)}
                            title="Hapus"
                            className="bg-white w-7 h-7 hover:bg-red-100"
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

          {/* MODAL TAMBAH / EDIT */}
          {showForm && (
            <div className="fixed inset-0 z-50 bg-black/40 flex items-center justify-center p-4">
              <form
                onSubmit={saveKepsek}
                className="bg-white w-full max-w-md p-6 shadow-xl"
              >
                <h2 className="font-bold text-lg mb-5">
                  {editing
                    ? "Edit Kepala Sekolah"
                    : "Tambah Kepala Sekolah"}
                </h2>

                <div className="space-y-4">
                  <div>
                    <label className="block text-xs mb-2">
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
                      className="w-full border p-2 text-sm outline-none focus:border-[#3925ed]"
                    />
                  </div>

                  <div>
                    <label className="block text-xs mb-2">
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
                      className="w-full border p-2 text-sm outline-none focus:border-[#3925ed]"
                    />
                  </div>

                  <div>
                    <label className="block text-xs mb-2">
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
                      className="w-full border p-2 text-sm outline-none focus:border-[#3925ed]"
                    />
                  </div>

                  <div>
                    <label className="block text-xs mb-2">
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
                      className="w-full border p-2 text-sm outline-none focus:border-[#3925ed]"
                    />
                  </div>

                  <div>
                    <label className="block text-xs mb-2">
                      Status
                    </label>

                    <select
                      value={form.status}
                      onChange={(e) =>
                        setForm({ ...form, status: e.target.value })
                      }
                      className="w-full border p-2 text-sm outline-none focus:border-[#3925ed]"
                    >
                      <option value="Aktif">Aktif</option>
                      <option value="Nonaktif">Nonaktif</option>
                    </select>
                  </div>
                </div>

                <div className="flex justify-end gap-2 mt-6">
                  <button
                    type="button"
                    onClick={() => {
                      setShowForm(false);
                      setEditing(null);
                      setForm({ ...initialForm });
                      setError("");
                    }}
                    className="px-4 py-2 border text-xs hover:bg-gray-100"
                  >
                    Batal
                  </button>

                  <button
                    type="submit"
                    disabled={saving}
                    className="px-4 py-2 bg-[#3925ed] text-white text-xs hover:bg-[#2818c9] disabled:opacity-50"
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
