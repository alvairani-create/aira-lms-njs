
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

    const nip = String(body.nip ?? "").trim();
    const nama = String(body.nama ?? "").trim();
    const username = String(body.username ?? "");
    const mapelId = String(body.mapel ?? "").trim();
    const status = body.status;
    const password = String(body.password ?? "");

    if (!nip || !nama || username.length === 0 || !mapelId) {
      return NextResponse.json(
        { message: "Data guru wajib diisi" },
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

    const [nipExists, usernameExists, selectedMapel] =
      await Promise.all([
        User.findOne({
          nip,
          _id: { $ne: id },
        }),
        User.findOne({
          username,
          _id: { $ne: id },
        }),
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

    if (!selectedMapel || selectedMapel.status !== "Aktif") {
      return NextResponse.json(
        { message: "Mata pelajaran tidak ditemukan atau nonaktif" },
        { status: 400 }
      );
    }

    guru.nip = nip;
    guru.name = nama;
    guru.username = username;
    guru.mapel = selectedMapel._id;
    guru.status = status as "Aktif" | "Nonaktif";

    // Password hanya diganti jika kolom diisi
    // Tidak ada batasan jumlah karakter
    if (password !== "") {
      guru.password = await bcrypt.hash(password, 10);
    }

    // Email internal tidak diubah
    await guru.save();

    await Aktivitas.create({
      nama: "Manajemen Guru",
      tindakan: "Edit",
      deskripsi: `Admin memperbarui data guru ${nama}.`,
    });

    const updatedGuru = await User.findById(id)
      .select("-password -email")
      .populate("mapel", "kodeMapel namaMapel")
      .lean();

    return NextResponse.json({
      message: "Data guru berhasil diperbarui",
      guru: updatedGuru,
    });
  } catch (error) {
    console.error("PUT Guru Error:", error);

    if (
      typeof error === "object" &&
      error !== null &&
      "code" in error &&
      error.code === 11000
    ) {
      return NextResponse.json(
        { message: "NIP atau username sudah digunakan" },
        { status: 409 }
      );
    }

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
