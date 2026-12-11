
"use client";

import { useEffect, useState } from "react";

export default function ManajemenSiswa() {
  const [siswa, setSiswa] = useState([]);
  const [kelas, setKelas] = useState([]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [modal, setModal] = useState(false);
  const [editing, setEditing] = useState(null);
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");

  const initialForm = {
    nis: "",
    nama: "",
    kelas: "",
    jenisKelamin: "",
    status: "Aktif",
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
      nis: item.nis,
      nama: item.nama,
      kelas: item.kelas || "",
      jenisKelamin: item.jenisKelamin,
      status: item.status,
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

      const url = editing
        ? `/api/admin/siswa/${editing._id}`
        : "/api/admin/siswa";

      const response = await fetch(url, {
        method: editing ? "PUT" : "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify(form),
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
          ? "Data siswa berhasil diperbarui"
          : "Siswa berhasil ditambahkan"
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
      "Apakah kamu yakin ingin menghapus data siswa ini?"
    );

    if (!yakin) return;

    try {
      const response = await fetch(
        `/api/admin/siswa/${id}`,
        { method: "DELETE" }
      );

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.message);
      }

      await fetchData();
      setMessage("Siswa berhasil dihapus");
    } catch (err) {
      setMessage(err.message || "Gagal menghapus siswa");
    }
  }

  return (
    <div className="admin-layout">

      {/* SIDEBAR */}
      <aside className="sidebar">
        <div className="brand">
          EduLearn
          <br />
          Platform
        </div>

        <nav>
          <a href="/admin/dashboard">Dashboard</a>
          <a href="/admin/kelas">Manajemen Kelas</a>

          <a href="/admin/siswa" className="active">
            Manajemen Siswa
          </a>

          <a href="/admin/guru">Manajemen Guru</a>
          <a href="/admin/mapel">Manajemen Mapel</a>
          <a href="/admin/kepsek">Manajemen Kepsek</a>
          <a href="/admin/kurikulum">Manajemen Kurikulum</a>
        </nav>

        <a href="/api/admin/logout" className="logout">
          Logout
        </a>
      </aside>

      {/* KONTEN */}
      <main className="main-content">

        {/* HEADER - MENGIKUTI MANAJEMEN KELAS */}
        <header className="topbar">
          <div>
            <h1>Manajemen Siswa</h1>

            <p>
              Kelola semua data siswa yang terdaftar.
            </p>
          </div>

          <div className="profile">
            <div className="avatar">A</div>

            <div className="profile-info">
              <p className="profile-name">Administrator</p>
              <p className="profile-role">Administrator</p>
            </div>
          </div>
        </header>

        {/* PESAN */}
        {message && (
          <div className="notice">
            {message}

            <button onClick={() => setMessage("")}>
              ×
            </button>
          </div>
        )}

        {error && (
          <div className="error-message">
            {error}
          </div>
        )}

        {/* TOMBOL TAMBAH */}
        <div className="toolbar">
          <button
            className="add-button"
            onClick={openAdd}
          >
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
                <th>Kelas</th>
                <th>Jenis Kelamin</th>
                <th>Status</th>
                <th>Aksi</th>
              </tr>
            </thead>

            <tbody>
              {loading ? (
                <tr>
                  <td colSpan="7" className="empty">
                    Memuat data siswa...
                  </td>
                </tr>
              ) : error ? (
                <tr>
                  <td colSpan="7" className="empty">
                    Data gagal dimuat.
                  </td>
                </tr>
              ) : siswa.length === 0 ? (
                <tr>
                  <td colSpan="7" className="empty">
                    Belum ada data siswa.
                  </td>
                </tr>
              ) : (
                siswa.map((item, index) => (
                  <tr key={item._id}>
                    <td>{index + 1}</td>
                    <td>{item.nis}</td>
                    <td>{item.nama}</td>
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
                <h2>
                  {editing ? "Edit Data Siswa" : "Tambah Siswa"}
                </h2>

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
                    <option
                      key={item._id}
                      value={item.namaKelas}
                    >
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

        /* SIDEBAR */
        .sidebar {
          width: 140px;
          min-width: 140px;
          background: #08003d;
          color: white;
          padding: 0 12px;
          display: flex;
          flex-direction: column;
          min-height: 100vh;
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

        /* KONTEN */
        .main-content {
          flex: 1;
          min-width: 0;
          padding: 20px 28px;
          background: white;
        }

        /* HEADER */
        .topbar {
          display: flex;
          align-items: center;
          justify-content: space-between;
          margin-bottom: 32px;
        }

        .topbar h1 {
          font-size: 20px;
          font-weight: bold;
          color: black;
          margin: 0;
        }

        .topbar > div:first-child p {
          font-size: 10px;
          margin-top: 4px;
          color: black;
        }

        /* PROFIL ADMIN - SAMA DENGAN MANAJEMEN KELAS */
        .profile {
          display: flex;
          align-items: center;
          gap: 8px;
        }

        .avatar {
          width: 28px;
          height: 28px;
          border-radius: 50%;
          background: #b41c0b;
          display: flex;
          align-items: center;
          justify-content: center;
          color: white;
          font-weight: bold;
          font-size: 14px;
          flex-shrink: 0;
        }

        .profile-info {
          font-size: 10px;
          color: black;
        }

        .profile-name {
          font-weight: bold;
          margin: 0;
        }

        .profile-role {
          margin: 0;
        }

        /* PESAN */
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

        /* TOMBOL TAMBAH */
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

        /* TABEL */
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

        /* MODAL */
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

        /* RESPONSIVE */
        @media (max-width: 650px) {
          .sidebar {
            width: 105px;
            min-width: 105px;
            padding: 0 6px;
          }

          .main-content {
            padding: 18px 12px;
          }

          .topbar {
            align-items: flex-start;
            gap: 10px;
          }

          .topbar h1 {
            font-size: 20px;
          }

          .profile {
            gap: 5px;
          }

          .avatar {
            width: 28px;
            height: 28px;
          }

          .profile-info {
            font-size: 9px;
          }
        }
      `}</style>
    </div>
  );
}
