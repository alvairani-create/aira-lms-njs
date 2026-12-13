"use client";

import { useEffect, useState } from "react";
import { Menu, X } from "lucide-react";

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

  // AMBIL DATA DARI MONGODB
  async function fetchData() {
    try {
      setLoading(true);
      setError("");

      const response = await fetch("/api/admin/siswa");
      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.message);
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

    setModal(true);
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
        throw new Error(data.message);
      }

      setModal(false);
      setForm(initialForm);
      setEditing(null);

      await fetchData();

      setMessage(
        editing
          ? "Data siswa dan akun berhasil diperbarui"
          : "Siswa dan akun login berhasil ditambahkan"
      );
    } catch (err) {
      setMessage(err.message || "Terjadi kesalahan");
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
      const response = await fetch(`/api/admin/siswa/${id}`, {
        method: "DELETE",
      });

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.message);
      }

      await fetchData();
      setMessage("Siswa dan akun login berhasil dihapus");
    } catch (err) {
      setMessage(err.message || "Gagal menghapus siswa");
    }
  }

  return (
    <div className="admin-layout">
      {/* OVERLAY SIDEBAR MOBILE */}
      {sidebarOpen && (
        <div
          className="sidebar-overlay"
          onClick={() => setSidebarOpen(false)}
        />
      )}

      {/* SIDEBAR */}
      <aside className={`sidebar ${sidebarOpen ? "sidebar-open" : ""}`}>
        <div className="brand">
          EduLearn
          <br />
          Platform

          <button
            type="button"
            className="sidebar-close"
            onClick={() => setSidebarOpen(false)}
          >
            <X size={18} />
          </button>
        </div>

        <nav>
          <a href="/admin/dashboard" onClick={() => setSidebarOpen(false)}>
            Dashboard
          </a>

          <a href="/admin/kelas" onClick={() => setSidebarOpen(false)}>
            Manajemen Kelas
          </a>

          <a
            href="/admin/siswa"
            className="active"
            onClick={() => setSidebarOpen(false)}
          >
            Manajemen Siswa
          </a>

          <a href="/admin/guru" onClick={() => setSidebarOpen(false)}>
            Manajemen Guru
          </a>

          <a href="/admin/mapel" onClick={() => setSidebarOpen(false)}>
            Manajemen Mapel
          </a>

          <a href="/admin/kepsek" onClick={() => setSidebarOpen(false)}>
            Manajemen Kepsek
          </a>

          <a href="/admin/kurikulum" onClick={() => setSidebarOpen(false)}>
            Manajemen Kurikulum
          </a>
        </nav>

        <a href="/api/admin/logout" className="logout">
          Logout
        </a>
      </aside>

      {/* KONTEN */}
      <div className="main-content">
        {/* HEADER */}
        <header className="topbar">
          <div className="header-left">
            <button
              type="button"
              className="menu-button"
              onClick={() => setSidebarOpen(true)}
            >
              <Menu size={21} />
            </button>

            <div>
              <h1>Manajemen Siswa</h1>
              <p>Kelola semua data siswa yang terdaftar.</p>
            </div>
          </div>

          {/* PROFIL ADMIN */}
          <div className="profile">
            <div className="avatar">A</div>

            <div className="profile-info">
              <p className="profile-name">Administrator</p>
              <p className="profile-role">Admin</p>
            </div>
          </div>
        </header>

        <main className="page-content">
          {/* PESAN */}
          {message && (
            <div className="notice">
              {message}
              <button onClick={() => setMessage("")}>×</button>
            </div>
          )}

          {error && <div className="error-message">{error}</div>}

          {/* TOMBOL TAMBAH */}
          <div className="toolbar">
            <button className="add-button" onClick={openAdd}>
              + Tambah Siswa
            </button>
          </div>

          {/* TABEL SISWA */}
          <div className="table-wrapper">
            <table>
              <thead>
                <tr>
                  <th>No</th>
                  <th>NIS</th>
                  <th>Nama</th>
                  <th>Username</th>
                  <th>Kelas</th>
                  <th>Jenis Kelamin</th>
                  <th>Status</th>
                  <th>Aksi</th>
                </tr>
              </thead>

              <tbody>
                {loading ? (
                  <tr>
                    <td colSpan="8" className="empty">
                      Memuat data siswa...
                    </td>
                  </tr>
                ) : error ? (
                  <tr>
                    <td colSpan="8" className="empty">
                      Data gagal dimuat.
                    </td>
                  </tr>
                ) : siswa.length === 0 ? (
                  <tr>
                    <td colSpan="8" className="empty">
                      Belum ada data siswa.
                    </td>
                  </tr>
                ) : (
                  siswa.map((item, index) => (
                    <tr key={item._id}>
                      <td>{index + 1}</td>
                      <td>{item.nis}</td>
                      <td>{item.nama}</td>
                      <td>{item.username || "-"}</td>
                      <td>{item.kelas || "-"}</td>
                      <td>{item.jenisKelamin}</td>

                      <td>
                        <span
                          className={
                            item.status === "Aktif"
                              ? "status-active"
                              : "status-inactive"
                          }
                        >
                          {item.status}
                        </span>
                      </td>

                      <td>
                        <div className="actions">
                          <button
                            className="edit-button"
                            title="Edit"
                            onClick={() => openEdit(item)}
                          >
                            ✎
                          </button>

                          <button
                            className="delete-button"
                            title="Hapus"
                            onClick={() => handleDelete(item._id)}
                          >
                            ▤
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
          {modal && (
            <div
              className="modal-overlay"
              onClick={() => !saving && setModal(false)}
            >
              <div
                className="modal-box"
                onClick={(e) => e.stopPropagation()}
              >
                <div className="modal-header">
                  <h2>{editing ? "Edit Data Siswa" : "Tambah Siswa"}</h2>

                  <button
                    onClick={() => setModal(false)}
                    disabled={saving}
                  >
                    ×
                  </button>
                </div>

                <form onSubmit={handleSubmit}>
                  <label>NIS</label>
                  <input
                    name="nis"
                    value={form.nis}
                    onChange={handleChange}
                    placeholder="Masukkan NIS"
                    required
                  />

                  <label>Nama Siswa</label>
                  <input
                    name="nama"
                    value={form.nama}
                    onChange={handleChange}
                    placeholder="Masukkan nama siswa"
                    required
                  />

                  <label>Kelas</label>
                  <select
                    name="kelas"
                    value={form.kelas}
                    onChange={handleChange}
                    required
                  >
                    <option value="">Pilih Kelas</option>

                    {kelas.map((item) => (
                      <option key={item._id} value={item.namaKelas}>
                        {item.namaKelas}
                      </option>
                    ))}
                  </select>

                  <label>Jenis Kelamin</label>
                  <select
                    name="jenisKelamin"
                    value={form.jenisKelamin}
                    onChange={handleChange}
                    required
                  >
                    <option value="">Pilih Jenis Kelamin</option>
                    <option value="Laki-laki">Laki-laki</option>
                    <option value="Perempuan">Perempuan</option>
                  </select>

                  <label>Status</label>
                  <select
                    name="status"
                    value={form.status}
                    onChange={handleChange}
                    required
                  >
                    <option value="Aktif">Aktif</option>
                    <option value="Nonaktif">Nonaktif</option>
                  </select>

                  {/* AKUN LOGIN SISWA */}
                  <div className="account-divider">
                    <span>Akun Login Siswa</span>
                  </div>

                  <label>Username</label>
                  <input
                    type="text"
                    name="username"
                    value={form.username}
                    onChange={handleChange}
                    placeholder="Buat username siswa"
                    autoComplete="off"
                    required
                  />

                  <label>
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
                  />

                  <div className="password-info">
                    {editing
                      ? "Isi password hanya jika ingin mengganti password siswa."
                      : "Username dan password ini akan digunakan siswa untuk login."}
                  </div>

                  <div className="modal-actions">
                    <button
                      type="button"
                      className="cancel-button"
                      onClick={() => setModal(false)}
                      disabled={saving}
                    >
                      Batal
                    </button>

                    <button
                      type="submit"
                      className="save-button"
                      disabled={saving}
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

      <style jsx>{`
        * {
          box-sizing: border-box;
        }

        .admin-layout {
          display: flex;
          min-height: 100vh;
          background: #f5f5f5;
          color: #111;
          font-family: Arial, sans-serif;
        }

        .sidebar {
          width: 140px;
          min-width: 140px;
          background: #08003d;
          color: white;
          padding: 0 12px;
          display: flex;
          flex-direction: column;
          min-height: 100vh;
          flex-shrink: 0;
        }

        .brand {
          height: 80px;
          display: flex;
          align-items: center;
          justify-content: center;
          font-size: 14px;
          font-weight: bold;
          font-style: italic;
          text-align: center;
          line-height: 20px;
          position: relative;
        }

        .sidebar-close {
          display: none;
        }

        nav {
          display: flex;
          flex-direction: column;
          gap: 5px;
        }

        nav a {
          color: white;
          text-decoration: none;
          font-size: 10px;
          padding: 9px 5px;
          text-align: center;
          white-space: nowrap;
        }

        nav a:hover,
        nav a.active {
          background: #3925ed;
        }

        .logout {
          color: white;
          text-decoration: none;
          font-size: 10px;
          border-top: 1px solid #aaa;
          margin-top: auto;
          padding: 15px 8px 48px;
        }

        .sidebar-overlay {
          display: none;
        }

        .main-content {
          flex: 1;
          min-width: 0;
          background: white;
        }

        .topbar {
          min-height: 90px;
          background: white;
          border-bottom: 1px solid #f3f4f6;
          padding: 0 20px;
          display: flex;
          align-items: center;
          justify-content: space-between;
          gap: 16px;
        }

        .header-left {
          display: flex;
          align-items: center;
          gap: 12px;
          min-width: 0;
        }

        .menu-button {
          display: none;
          padding: 8px;
          border: none;
          border-radius: 8px;
          background: transparent;
          color: #171044;
          cursor: pointer;
        }

        .topbar h1 {
          font-size: 24px;
          font-weight: bold;
          color: #171044;
          margin: 0;
        }

        .header-left > div > p {
          font-size: 13px;
          margin-top: 4px;
          color: #9ca3af;
        }

        .profile {
          display: flex;
          align-items: center;
          gap: 12px;
          flex-shrink: 0;
        }

        .avatar {
          width: 40px;
          height: 40px;
          border-radius: 50%;
          background: #e9b9e9;
          display: flex;
          align-items: center;
          justify-content: center;
          color: #3925ed;
          font-weight: bold;
          font-size: 16px;
          flex-shrink: 0;
        }

        .profile-info {
          font-size: 12px;
          color: #171044;
        }

        .profile-name {
          font-size: 14px;
          font-weight: bold;
          margin: 0;
        }

        .profile-role {
          font-size: 12px;
          color: #6b7280;
          margin-top: 3px;
        }

        .page-content {
          padding: 20px 28px;
        }

        .notice,
        .error-message {
          padding: 11px;
          font-size: 12px;
          margin-bottom: 15px;
          border-radius: 3px;
        }

        .notice {
          background: #e5f8e9;
          color: #176a32;
          display: flex;
          justify-content: space-between;
        }

        .notice button {
          border: none;
          background: transparent;
          cursor: pointer;
        }

        .error-message {
          background: #ffe4e4;
          color: #a00000;
        }

        .toolbar {
          display: flex;
          justify-content: flex-end;
          margin-bottom: 15px;
        }

        .add-button {
          background: #3820ed;
          color: white;
          border: none;
          padding: 10px 17px;
          font-size: 10px;
          cursor: pointer;
        }

        .table-wrapper {
          width: 100%;
          overflow-x: auto;
        }

        table {
          width: 100%;
          min-width: 650px;
          border-collapse: collapse;
          text-align: center;
        }

        thead {
          background: #dfafe9;
        }

        th {
          padding: 13px 8px;
          font-size: 11px;
          font-weight: bold;
        }

        tbody {
          background: #e5bce9;
        }

        td {
          padding: 13px 8px;
          font-size: 9px;
          border-bottom: 1px solid #b99bbd;
        }

        .status-active,
        .status-inactive {
          display: inline-block;
          padding: 4px 7px;
          font-size: 9px;
        }

        .status-active {
          background: #a6f0c1;
          color: #168341;
        }

        .status-inactive {
          background: #ffb4b4;
          color: #b32121;
        }

        .actions {
          display: flex;
          justify-content: center;
          gap: 8px;
        }

        .actions button {
          width: 21px;
          height: 21px;
          border: none;
          background: white;
          cursor: pointer;
          font-size: 13px;
        }

        .edit-button {
          color: #111;
        }

        .delete-button {
          color: #777;
        }

        .empty {
          padding: 30px;
          color: #555;
        }

        .modal-overlay {
          position: fixed;
          inset: 0;
          background: rgba(0, 0, 0, 0.5);
          display: flex;
          justify-content: center;
          align-items: center;
          padding: 15px;
          z-index: 100;
        }

        .modal-box {
          background: white;
          width: 100%;
          max-width: 430px;
          max-height: 90vh;
          overflow-y: auto;
          border-radius: 6px;
          padding: 22px;
        }

        .modal-header {
          display: flex;
          justify-content: space-between;
          align-items: center;
          margin-bottom: 20px;
        }

        .modal-header h2 {
          font-size: 17px;
          margin: 0;
        }

        .modal-header button {
          background: none;
          border: none;
          font-size: 23px;
          cursor: pointer;
        }

        form {
          display: flex;
          flex-direction: column;
          gap: 9px;
        }

        form label {
          font-size: 11px;
          font-weight: bold;
          margin-top: 5px;
        }

        form input,
        form select {
          padding: 11px;
          border: 1px solid #ddd;
          border-radius: 3px;
          font-size: 12px;
          background: white;
          color: #222;
          width: 100%;
        }

        .account-divider {
          display: flex;
          align-items: center;
          gap: 10px;
          margin-top: 13px;
          margin-bottom: 3px;
          color: #3925ed;
          font-size: 12px;
          font-weight: bold;
        }

        .account-divider::after {
          content: "";
          flex: 1;
          height: 1px;
          background: #ddd;
        }

        .password-info {
          font-size: 10px;
          color: #777;
          line-height: 1.5;
          margin-top: -3px;
        }

        .modal-actions {
          display: flex;
          justify-content: flex-end;
          gap: 9px;
          margin-top: 15px;
        }

        .modal-actions button {
          padding: 10px 14px;
          border: none;
          cursor: pointer;
          font-size: 11px;
        }

        .cancel-button {
          background: #eee;
          color: #333;
        }

        .save-button {
          background: #3820ed;
          color: white;
        }

        button:disabled {
          opacity: 0.6;
          cursor: not-allowed;
        }

        @media (max-width: 1023px) {
          .sidebar {
            position: fixed;
            inset: 0 auto 0 0;
            z-index: 50;
            transform: translateX(-100%);
            transition: transform 0.3s ease;
          }

          .sidebar.sidebar-open {
            transform: translateX(0);
          }

          .sidebar-close {
            display: block;
            position: absolute;
            right: 5px;
            top: 8px;
            padding: 4px;
            color: white;
            background: transparent;
            border: none;
            cursor: pointer;
          }

          .sidebar-overlay {
            display: block;
            position: fixed;
            inset: 0;
            background: rgba(0, 0, 0, 0.4);
            z-index: 40;
          }

          .menu-button {
            display: flex;
            align-items: center;
            justify-content: center;
          }
        }

        @media (max-width: 650px) {
          .topbar {
            padding: 0 14px;
            gap: 8px;
          }

          .topbar h1 {
            font-size: 20px;
          }

          .header-left > div > p {
            font-size: 11px;
          }

          .profile {
            gap: 7px;
          }

          .avatar {
            width: 36px;
            height: 36px;
          }

          .profile-name {
            font-size: 12px;
          }

          .profile-role {
            font-size: 10px;
          }

          .page-content {
            padding: 18px 12px;
          }
        }

        @media (max-width: 420px) {
          .profile-info {
            display: none;
          }

          .topbar h1 {
            font-size: 18px;
          }
        }
      `}</style>
    </div>
  );
}