import { NextResponse } from "next/server";
import { cookies } from "next/headers";
import mongoose from "mongoose";
import bcrypt from "bcryptjs";

import { connectDB } from "@/lib/mongodb";
import { verifyAdminToken } from "@/lib/admin-session";

import Siswa from "@/models/siswa";
import User from "@/models/user";
import Kelas from "@/models/kelas";
import Aktivitas from "@/models/aktivitas";

export const runtime = "nodejs";

async function checkAdmin() {
  const cookieStore = await cookies();
  const token = cookieStore.get("admin_session")?.value;
  return !!(token && verifyAdminToken(token));
}

// EDIT SISWA DAN AKUN LOGIN
export async function PUT(
  request: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    if (!(await checkAdmin())) {
      return NextResponse.json(
        { message: "Akses ditolak" },
        { status: 401 }
      );
    }

    await connectDB();

    const { id } = await params;

    if (!mongoose.Types.ObjectId.isValid(id)) {
      return NextResponse.json(
        { message: "ID siswa tidak valid" },
        { status: 400 }
      );
    }

    const body = await request.json();

    const nis = String(body.nis || "").trim();
    const nama = String(body.nama || "").trim();
    const kelas = String(body.kelas || "").trim();

    // Username disimpan persis seperti yang diketik.
    const username = String(body.username ?? "");

    const password = String(body.password || "");
    const { jenisKelamin, status } = body;

    if (!nis || !nama || !kelas || username.length === 0 || !jenisKelamin) {
      return NextResponse.json(
        { message: "Semua data wajib diisi" },
        { status: 400 }
      );
    }

    if (!["Laki-laki", "Perempuan"].includes(jenisKelamin)) {
      return NextResponse.json(
        { message: "Jenis kelamin tidak valid" },
        { status: 400 }
      );
    }

    if (!["Aktif", "Nonaktif"].includes(status)) {
      return NextResponse.json(
        { message: "Status tidak valid" },
        { status: 400 }
      );
    }

    const siswa = await Siswa.findById(id);

    if (!siswa) {
      return NextResponse.json(
        { message: "Siswa tidak ditemukan" },
        { status: 404 }
      );
    }

    const kelasData = await Kelas.findOne({ namaKelas: kelas });

    if (!kelasData) {
      return NextResponse.json(
        { message: "Kelas tidak ditemukan" },
        { status: 404 }
      );
    }

    const nisDuplikat = await Siswa.findOne({
      nis,
      _id: { $ne: id },
    });

    if (nisDuplikat) {
      return NextResponse.json(
        { message: "NIS sudah digunakan" },
        { status: 409 }
      );
    }

    const user =
      (await User.findOne({
        siswa: siswa._id,
        role: "MURID",
      })) ||
      (siswa.akun
        ? await User.findOne({
            _id: siswa.akun,
            role: "MURID",
          })
        : null);

    const email = `${new mongoose.Types.ObjectId()}@murid.edulearn.local`;

    const duplicateUser = await User.findOne({
      username,
      ...(user ? { _id: { $ne: user._id } } : {}),
    });

    if (duplicateUser) {
      return NextResponse.json(
        { message: "Username sudah digunakan akun lain" },
        { status: 409 }
      );
    }

    // UPDATE DATA SISWA
    siswa.nis = nis;
    siswa.nama = nama;
    siswa.kelas = kelasData._id;
    siswa.jenisKelamin = jenisKelamin;
    siswa.status = status;

    if (user) {
      // UPDATE AKUN YANG SUDAH ADA
      user.name = nama;
      user.username = username;
      user.status = status;

      if (password) {
        user.password = await bcrypt.hash(password, 10);
      }

      await user.save();

      siswa.akun = user._id;
    } else {
      // SISWA LAMA YANG BELUM PUNYA AKUN
      if (!password) {
        return NextResponse.json(
          {
            message:
              "Siswa ini belum memiliki akun. Masukkan password untuk membuat akun login.",
          },
          { status: 400 }
        );
      }

      const newUser = await User.create({
        name: nama,
        username,
        email,
        password: await bcrypt.hash(password, 10),
        role: "MURID",
        siswa: siswa._id,
        status,
      });

      siswa.akun = newUser._id;
    }

    await siswa.save();

    await Aktivitas.create({
      nama: "Manajemen Siswa",
      tindakan: "Edit",
      deskripsi: `Admin memperbarui data siswa ${nama}.`,
    });

    return NextResponse.json({
      message: "Data siswa dan akun login berhasil diperbarui",
      siswa: {
        ...siswa.toObject(),
        kelas: kelasData.namaKelas,
        username,
        punyaAkun: true,
      },
    });
  } catch (error: unknown) {
    console.error("PUT Siswa Error:", error);

    if (
      typeof error === "object" &&
      error !== null &&
      "code" in error &&
      error.code === 11000
    ) {
      return NextResponse.json(
        { message: "NIS atau username sudah digunakan" },
        { status: 409 }
      );
    }

    return NextResponse.json(
      { message: "Gagal memperbarui data siswa" },
      { status: 500 }
    );
  }
}

// HAPUS SISWA DAN AKUN LOGIN
export async function DELETE(
  request: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    if (!(await checkAdmin())) {
      return NextResponse.json(
        { message: "Akses ditolak" },
        { status: 401 }
      );
    }

    await connectDB();

    const { id } = await params;

    if (!mongoose.Types.ObjectId.isValid(id)) {
      return NextResponse.json(
        { message: "ID siswa tidak valid" },
        { status: 400 }
      );
    }

    const siswa = await Siswa.findById(id);

    if (!siswa) {
      return NextResponse.json(
        { message: "Siswa tidak ditemukan" },
        { status: 404 }
      );
    }

    await User.deleteMany({
      role: "MURID",
      $or: [
        { siswa: siswa._id },
        ...(siswa.akun ? [{ _id: siswa.akun }] : []),
      ],
    });

    await Siswa.findByIdAndDelete(id);

    await Aktivitas.create({
      nama: "Manajemen Siswa",
      tindakan: "Hapus",
      deskripsi: `Admin menghapus siswa ${siswa.nama}.`,
    });

    return NextResponse.json({
      message: "Data siswa dan akun login berhasil dihapus",
    });
  } catch (error) {
    console.error("DELETE Siswa Error:", error);

    return NextResponse.json(
      { message: "Gagal menghapus data siswa" },
      { status: 500 }
    );
  }
}