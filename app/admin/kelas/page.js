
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
} from "lucide-react";

const initialForm = {
  namaKelas: "",
  tingkat: "",
  waliKelas: "",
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

  function openAdd() {
    setEditing(null);
    setForm({ ...initialForm });
    setError("");
    setShowForm(true);
  }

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

  return (
    <div className="min-h-screen bg-[#F7F7FC] flex">
      {/* SIDEBAR */}
      <aside
        className={`fixed lg:sticky top-0 left-0 z-[101] w-[210px] h-screen bg-[#08003D] text-white flex flex-col shrink-0 transition-transform duration-300 ${
          sidebarOpen
            ? "translate-x-0"
            : "-translate-x-full lg:translate-x-0"
        }`}
      >
        <div className="px-7 pt-9 pb-8">
          <h2 className="font-bold italic text-xl leading-6">
            EduLearn
            <br />
            Platform
          </h2>
        </div>

        <nav className="px-3 space-y-2 flex-1">
          {menu.map((item) => {
            const Icon = item.icon;
            const active = item.link === "/admin/kelas";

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

        {/* LOGOUT TANPA IKON */}
        <div className="mt-auto px-5 pb-8">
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

      {/* OVERLAY MOBILE */}
      {sidebarOpen && (
        <button
          type="button"
          aria-label="Tutup menu"
          onClick={() => setSidebarOpen(false)}
          className="fixed inset-0 z-[100] bg-black/40 lg:hidden"
        />
      )}

      {/* MAIN CONTENT */}
      <div className="flex-1 min-w-0">
        {/* HEADER */}
        <header className="min-h-[90px] bg-white border-b border-gray-100 px-5 md:px-8 lg:px-10 flex items-center justify-between gap-4">
          <div className="flex items-center gap-3 min-w-0">
            <button
              type="button"
              onClick={() => setSidebarOpen(true)}
              className="lg:hidden p-2 rounded-lg text-[#171044] hover:bg-gray-100"
              aria-label="Buka menu"
            >
              <Menu size={22} />
            </button>

            <div>
              <h2 className="text-xl md:text-2xl font-bold text-[#171044]">
                Manajemen Kelas
              </h2>

              <p className="text-xs md:text-sm text-gray-500 mt-1">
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
              <p className="text-xs text-gray-500">Administrator</p>
            </div>
          </div>
        </header>

        {/* CONTENT */}
        <main className="bg-[#F7F7FC] p-5 md:p-8 lg:p-10">
          {error && (
            <div className="bg-red-50 border border-red-200 text-red-700 p-4 text-sm mb-6 rounded-lg">
              {error}
            </div>
          )}

          {/* TOMBOL TAMBAH */}
          <div className="mb-5 flex justify-end">
            <button
              type="button"
              onClick={openAdd}
              className="bg-[#3925ED] text-white px-5 py-2.5 text-sm rounded-lg hover:bg-[#2818c9] transition"
            >
              + Tambah Kelas
            </button>
          </div>

          {/* CARD DATA KELAS */}
          <div className="bg-white rounded-xl border border-gray-100 shadow-sm overflow-hidden">
            <div className="px-5 py-5 border-b border-gray-100">
              <h3 className="text-base font-bold text-[#171044]">
                Data Kelas
              </h3>

              <p className="text-xs text-gray-500 mt-1">
                Daftar seluruh kelas yang terdaftar di Edulearn.
              </p>
            </div>

            <div className="overflow-x-auto">
              <table className="w-full min-w-[650px] border-collapse text-left">
                <thead>
                  <tr className="bg-[#F5F1FA] text-[#171044] text-xs">
                    <th className="py-4 px-5 font-semibold text-center">No</th>
                    <th className="py-4 px-4 font-semibold">Nama Kelas</th>
                    <th className="py-4 px-4 font-semibold">Tingkat</th>
                    <th className="py-4 px-4 font-semibold">Wali Kelas</th>
                    <th className="py-4 px-4 font-semibold text-center">Status</th>
                    <th className="py-4 px-4 font-semibold text-center">Aksi</th>
                  </tr>
                </thead>

                <tbody className="text-sm text-gray-700">
                  {loading ? (
                    <tr>
                      <td colSpan={6} className="py-10 text-center text-gray-500">
                        Memuat data MongoDB...
                      </td>
                    </tr>
                  ) : kelas.length === 0 ? (
                    <tr>
                      <td colSpan={6} className="py-10 text-center text-gray-500">
                        Belum ada data kelas.
                      </td>
                    </tr>
                  ) : (
                    kelas.map((item, index) => (
                      <tr
                        key={item._id}
                        className="border-b border-gray-100 hover:bg-[#FAF9FD] transition"
                      >
                        <td className="py-4 px-5 text-center">{index + 1}</td>

                        <td className="py-4 px-4 font-medium text-[#171044]">
                          {item.namaKelas}
                        </td>

                        <td className="py-4 px-4">{item.tingkat}</td>

                        <td className="py-4 px-4">
                          {item.waliKelas?.name || "Tidak tersedia"}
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
                              title="Edit kelas"
                              className="p-2 rounded-lg bg-amber-50 text-amber-600 hover:bg-amber-100 transition"
                            >
                              <Pencil size={15} />
                            </button>

                            <button
                              type="button"
                              onClick={() => deleteKelas(item._id)}
                              title="Hapus kelas"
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

          {/* MODAL FORM */}
          {showForm && (
            <div className="fixed inset-0 z-[110] bg-black/40 flex items-center justify-center p-4">
              <form
                onSubmit={saveKelas}
                className="bg-white w-full max-w-md max-h-[90vh] overflow-y-auto p-6 rounded-xl shadow-xl"
              >
                <h2 className="font-bold text-lg text-[#171044] mb-5">
                  {editing ? "Edit Kelas" : "Tambah Kelas"}
                </h2>

                <div className="space-y-4">
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-2">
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
                      className="w-full border border-gray-200 rounded-lg p-3 text-sm outline-none focus:border-[#3925ED] focus:ring-2 focus:ring-[#3925ED]/10"
                    />
                  </div>

                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-2">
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
                      className="w-full border border-gray-200 rounded-lg p-3 text-sm outline-none focus:border-[#3925ED]"
                    >
                      <option value="">Pilih tingkat</option>
                      <option value="X">X</option>
                      <option value="XI">XI</option>
                      <option value="XII">XII</option>
                    </select>
                  </div>

                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-2">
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
                      className="w-full border border-gray-200 rounded-lg p-3 text-sm outline-none focus:border-[#3925ED]"
                    >
                      <option value="">Pilih wali kelas</option>

                      {guru.map((item) => (
                        <option key={item._id} value={item._id}>
                          {item.name}
                        </option>
                      ))}
                    </select>

                    {guru.length === 0 && (
                      <p className="text-red-600 text-xs mt-2">
                        Belum ada akun Guru di database.
                      </p>
                    )}
                  </div>

                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-2">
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
                      className="w-full border border-gray-200 rounded-lg p-3 text-sm outline-none focus:border-[#3925ED]"
                    >
                      <option value="Aktif">Aktif</option>
                      <option value="Nonaktif">Nonaktif</option>
                    </select>
                  </div>
                </div>

                <div className="flex justify-end gap-3 mt-7">
                  <button
                    type="button"
                    onClick={() => {
                      setShowForm(false);
                      setForm({ ...initialForm });
                      setEditing(null);
                      setError("");
                    }}
                    className="px-5 py-2.5 border border-gray-200 rounded-lg text-sm text-gray-600 hover:bg-gray-50"
                  >
                    Batal
                  </button>

                  <button
                    type="submit"
                    disabled={saving || guru.length === 0}
                    className="px-5 py-2.5 bg-[#3925ED] text-white rounded-lg text-sm hover:bg-[#2818c9] disabled:opacity-50"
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
