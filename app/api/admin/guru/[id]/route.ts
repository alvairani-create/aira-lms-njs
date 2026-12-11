
import { NextResponse } from "next/server";
import { cookies } from "next/headers";
import mongoose from "mongoose";
import bcrypt from "bcryptjs";

import { connectDB } from "@/lib/mongodb";
import { verifyAdminToken } from "@/lib/admin-session";

import User from "@/models/user";
import Mapel from "@/models/mapel";
import Kelas from "@/models/kelas";
import Aktivitas from "@/models/aktivitas";

export const runtime = "nodejs";

async function checkAdmin() {
  const cookieStore = await cookies();
  const token = cookieStore.get("admin_session")?.value;

  return !!(token && verifyAdminToken(token));
}

// EDIT GURU
export async function PUT(
  request: Request,
  context: { params: Promise<{ id: string }> }
) {
  try {
    if (!(await checkAdmin())) {
      return NextResponse.json(
        { message: "Akses ditolak" },
        { status: 401 }
      );
    }

    await connectDB();

    const { id } = await context.params;

    if (!mongoose.Types.ObjectId.isValid(id)) {
      return NextResponse.json(
        { message: "ID guru tidak valid" },
        { status: 400 }
      );
    }

    const body = await request.json();

    const nip = String(body.nip || "").trim();
    const nama = String(body.nama || "").trim();
    const username = String(body.username || "").trim().toLowerCase();
    const email = String(body.email || "").trim().toLowerCase();
    const mapelId = String(body.mapel || "").trim();
    const status = body.status;
    const password = String(body.password || "");

    if (!nip || !nama || !username || !email || !mapelId) {
      return NextResponse.json(
        { message: "Data guru wajib diisi" },
        { status: 400 }
      );
    }

    if (!/^[a-z0-9._-]{3,30}$/.test(username)) {
      return NextResponse.json(
        {
          message:
            "Username harus 3-30 karakter dan hanya boleh menggunakan huruf kecil, angka, titik, garis bawah, atau strip.",
        },
        { status: 400 }
      );
    }

    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
      return NextResponse.json(
        { message: "Format email tidak valid" },
        { status: 400 }
      );
    }

    if (password && password.length < 6) {
      return NextResponse.json(
        { message: "Password minimal 6 karakter" },
        { status: 400 }
      );
    }

    if (!["Aktif", "Nonaktif"].includes(status)) {
      return NextResponse.json(
        { message: "Status tidak valid" },
        { status: 400 }
      );
    }

    if (!mongoose.Types.ObjectId.isValid(mapelId)) {
      return NextResponse.json(
        { message: "ID mata pelajaran tidak valid" },
        { status: 400 }
      );
    }

    const guru = await User.findOne({
      _id: id,
      role: "GURU",
    });

    if (!guru) {
      return NextResponse.json(
        { message: "Guru tidak ditemukan" },
        { status: 404 }
      );
    }

    const [
      nipExists,
      usernameExists,
      emailExists,
      selectedMapel,
    ] = await Promise.all([
      User.findOne({ nip, _id: { $ne: id } }),
      User.findOne({ username, _id: { $ne: id } }),
      User.findOne({ email, _id: { $ne: id } }),
      Mapel.findById(mapelId),
    ]);

    if (nipExists) {
      return NextResponse.json(
        { message: "NIP sudah digunakan guru lain" },
        { status: 409 }
      );
    }

    if (usernameExists) {
      return NextResponse.json(
        { message: "Username sudah digunakan akun lain" },
        { status: 409 }
      );
    }

    if (emailExists) {
      return NextResponse.json(
        { message: "Email sudah digunakan akun lain" },
        { status: 409 }
      );
    }

    if (!selectedMapel || selectedMapel.status !== "Aktif") {
      return NextResponse.json(
        {
          message:
            "Mata pelajaran tidak ditemukan atau nonaktif",
        },
        { status: 400 }
      );
    }

    // PERBARUI DATA GURU
    guru.nip = nip;
    guru.name = nama;
    guru.username = username;
    guru.email = email;
    guru.mapel = selectedMapel._id;
    guru.status = status as "Aktif" | "Nonaktif";

    // Password hanya diperbarui jika diisi
    if (password) {
      guru.password = await bcrypt.hash(password, 10);
    }

    await guru.save();

    // CATAT AKTIVITAS EDIT GURU
    await Aktivitas.create({
      nama: "Manajemen Guru",
      tindakan: "Edit",
      deskripsi: `Admin memperbarui data guru ${nama}.`,
    });

    const updatedGuru = await User.findById(id)
      .select("-password")
      .populate("mapel", "kodeMapel namaMapel")
      .lean();

    return NextResponse.json({
      message: "Data guru berhasil diperbarui",
      guru: updatedGuru,
    });
  } catch (error) {
    console.error("PUT Guru Error:", error);

    return NextResponse.json(
      { message: "Gagal memperbarui data guru" },
      { status: 500 }
    );
  }
}

// HAPUS GURU
export async function DELETE(
  request: Request,
  context: { params: Promise<{ id: string }> }
) {
  try {
    if (!(await checkAdmin())) {
      return NextResponse.json(
        { message: "Akses ditolak" },
        { status: 401 }
      );
    }

    await connectDB();

    const { id } = await context.params;

    if (!mongoose.Types.ObjectId.isValid(id)) {
      return NextResponse.json(
        { message: "ID guru tidak valid" },
        { status: 400 }
      );
    }

    const guru = await User.findOne({
      _id: id,
      role: "GURU",
    });

    if (!guru) {
      return NextResponse.json(
        { message: "Guru tidak ditemukan" },
        { status: 404 }
      );
    }

    const kelasTerhubung = await Kelas.findOne({
      waliKelas: guru._id,
    });

    if (kelasTerhubung) {
      return NextResponse.json(
        {
          message: `Guru masih menjadi wali kelas ${kelasTerhubung.namaKelas}. Pindahkan wali kelas terlebih dahulu.`,
        },
        { status: 409 }
      );
    }

    const namaGuru = guru.name;

    await User.findByIdAndDelete(id);

    // CATAT AKTIVITAS HAPUS GURU
    await Aktivitas.create({
      nama: "Manajemen Guru",
      tindakan: "Hapus",
      deskripsi: `Admin menghapus guru ${namaGuru}.`,
    });

    return NextResponse.json({
      message: "Guru berhasil dihapus",
    });
  } catch (error) {
    console.error("DELETE Guru Error:", error);

    return NextResponse.json(
      { message: "Gagal menghapus guru" },
      { status: 500 }
    );
  }
}
