
import { NextResponse } from "next/server";
import { cookies } from "next/headers";
import mongoose from "mongoose";
import bcrypt from "bcryptjs";

import { connectDB } from "@/lib/mongodb";
import { verifyAdminToken } from "@/lib/admin-session";

import User from "@/models/user";
import Mapel from "@/models/mapel";
import Aktivitas from "@/models/aktivitas";

export const runtime = "nodejs";

async function checkAdmin() {
  const cookieStore = await cookies();
  const token = cookieStore.get("admin_session")?.value;

  return !!(token && verifyAdminToken(token));
}

// ========================================
// GET DATA GURU DAN MAPEL
// ========================================
export async function GET() {
  try {
    if (!(await checkAdmin())) {
      return NextResponse.json(
        { message: "Akses ditolak" },
        { status: 401 }
      );
    }

    await connectDB();

    const [guru, mapel] = await Promise.all([
      User.find({ role: "GURU" })
        .select("-password")
        .populate("mapel", "kodeMapel namaMapel")
        .sort({ createdAt: -1 })
        .lean(),

      Mapel.find({ status: "Aktif" })
        .select("kodeMapel namaMapel")
        .sort({ namaMapel: 1 })
        .lean(),
    ]);

    return NextResponse.json({
      message: "Data berhasil diambil",
      guru,
      mapel,
    });

  } catch (error) {
    console.error("GET Guru Error:", error);

    return NextResponse.json(
      { message: "Gagal mengambil data guru" },
      { status: 500 }
    );
  }
}

// ========================================
// TAMBAH AKUN GURU
// ========================================
export async function POST(request: Request) {
  try {
    if (!(await checkAdmin())) {
      return NextResponse.json(
        { message: "Akses ditolak" },
        { status: 401 }
      );
    }

    await connectDB();

    const body = await request.json();

    const nip = String(body.nip || "").trim();
    const nama = String(body.nama || "").trim();
    const username = String(body.username || "")
      .trim()
      .toLowerCase();

    const email = String(body.email || "")
      .trim()
      .toLowerCase();

    const password = String(body.password || "");
    const mapelId = String(body.mapel || "").trim();
    const status = body.status || "Aktif";

    // VALIDASI DATA
    if (
      !nip ||
      !nama ||
      !username ||
      !email ||
      !password ||
      !mapelId
    ) {
      return NextResponse.json(
        { message: "Semua data wajib diisi" },
        { status: 400 }
      );
    }

    // VALIDASI USERNAME
    if (!/^[a-z0-9._-]{3,30}$/.test(username)) {
      return NextResponse.json(
        {
          message:
            "Username harus 3-30 karakter dan hanya boleh menggunakan huruf kecil, angka, titik, garis bawah, atau tanda minus",
        },
        { status: 400 }
      );
    }

    // VALIDASI EMAIL
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
      return NextResponse.json(
        { message: "Format email tidak valid" },
        { status: 400 }
      );
    }

    // VALIDASI PASSWORD
    if (password.length < 6) {
      return NextResponse.json(
        { message: "Password minimal 6 karakter" },
        { status: 400 }
      );
    }

    // VALIDASI STATUS
    if (!["Aktif", "Nonaktif"].includes(status)) {
      return NextResponse.json(
        { message: "Status tidak valid" },
        { status: 400 }
      );
    }

    // VALIDASI ID MAPEL
    if (!mongoose.Types.ObjectId.isValid(mapelId)) {
      return NextResponse.json(
        { message: "ID mata pelajaran tidak valid" },
        { status: 400 }
      );
    }

    // CEK DATA DUPLIKAT DAN MAPEL
    const [
      nipExists,
      usernameExists,
      emailExists,
      selectedMapel,
    ] = await Promise.all([
      User.findOne({ nip }),
      User.findOne({ username }),
      User.findOne({ email }),
      Mapel.findById(mapelId),
    ]);

    if (nipExists) {
      return NextResponse.json(
        { message: "NIP sudah digunakan" },
        { status: 409 }
      );
    }

    if (usernameExists) {
      return NextResponse.json(
        { message: "Username sudah digunakan" },
        { status: 409 }
      );
    }

    if (emailExists) {
      return NextResponse.json(
        { message: "Email sudah digunakan" },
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

    // HASH PASSWORD
    const hashedPassword = await bcrypt.hash(password, 10);

    // SIMPAN AKUN GURU KE MONGODB
    const newGuru = await User.create({
      nip,
      name: nama,
      username,
      email,
      password: hashedPassword,
      role: "GURU",
      mapel: selectedMapel._id,
      status,
    });

    // CATAT AKTIVITAS ADMIN
    await Aktivitas.create({
      nama: "Manajemen Guru",
      tindakan: "Tambah",
      deskripsi: `Admin menambahkan guru ${nama} dengan username ${username} dan mata pelajaran ${selectedMapel.namaMapel}.`,
    });

    // AMBIL DATA GURU TANPA PASSWORD
    const guru = await User.findById(newGuru._id)
      .select("-password")
      .populate("mapel", "kodeMapel namaMapel")
      .lean();

    return NextResponse.json(
      {
        message: "Akun Guru berhasil dibuat",
        guru,
      },
      { status: 201 }
    );

  } catch (error) {
    console.error("POST Guru Error:", error);

    if (error instanceof mongoose.Error.ValidationError) {
      return NextResponse.json(
        { message: "Data guru tidak valid" },
        { status: 400 }
      );
    }

    if (
      typeof error === "object" &&
      error !== null &&
      "code" in error &&
      error.code === 11000
    ) {
      return NextResponse.json(
        {
          message:
            "NIP, username, atau email sudah digunakan",
        },
        { status: 409 }
      );
    }

    return NextResponse.json(
      { message: "Gagal menambahkan akun Guru" },
      { status: 500 }
    );
  }
}
