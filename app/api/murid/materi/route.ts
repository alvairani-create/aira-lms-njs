
import { NextResponse } from "next/server";
import { cookies } from "next/headers";
import mongoose from "mongoose";

import { connectDB } from "@/lib/mongodb";
import { verifyMuridToken } from "@/lib/murid-session";

import User from "@/models/user";
import Siswa from "@/models/siswa";
import Materi from "@/models/materi";

export const runtime = "nodejs";

export async function GET() {
  try {
    await connectDB();

    // 1. Periksa sesi login siswa
    const cookieStore = await cookies();
    const token = cookieStore.get("murid_session")?.value;

    if (!token) {
      return NextResponse.json(
        { message: "Silakan login terlebih dahulu." },
        { status: 401 }
      );
    }

    const session = await verifyMuridToken(token);

    if (!session?.id || !mongoose.Types.ObjectId.isValid(session.id)) {
      return NextResponse.json(
        { message: "Sesi login tidak valid." },
        { status: 401 }
      );
    }

    // 2. Ambil akun siswa yang sedang login
    const user = await User.findOne({
      _id: session.id,
      role: "MURID",
      status: "Aktif",
    }).select("_id");

    if (!user) {
      return NextResponse.json(
        { message: "Akun siswa tidak ditemukan atau tidak aktif." },
        { status: 404 }
      );
    }

    // 3. Cari data siswa berdasarkan relasi akun
    const siswa = await Siswa.findOne({
      akun: user._id,
      status: "Aktif",
    }).populate("kelas", "namaKelas tingkat");

    if (!siswa) {
      return NextResponse.json(
        { message: "Data siswa untuk akun ini tidak ditemukan." },
        { status: 404 }
      );
    }

    // 4. Ambil ID kelas siswa
    const kelas = siswa.kelas as any;

    if (!kelas?._id) {
      return NextResponse.json(
        { message: "Kelas siswa tidak ditemukan." },
        { status: 404 }
      );
    }

    const kelasId = kelas._id;

    // 5. Ambil hanya materi yang ditujukan ke kelas siswa ini
    const daftarMateri = await Materi.find({
      kelas: kelasId,
    })
      .populate("guru", "name")
      .sort({ createdAt: -1 })
      .lean();

    // 6. Kirim data materi dan kelas siswa
    return NextResponse.json({
      message: "Data materi berhasil diambil.",
      kelas: {
        _id: kelasId,
        namaKelas: kelas.namaKelas,
        tingkat: kelas.tingkat,
      },
      materi: daftarMateri,
    });
  } catch (error) {
    console.error("GET MATERI MURID ERROR:", error);

    return NextResponse.json(
      { message: "Terjadi kesalahan saat mengambil materi." },
      { status: 500 }
    );
  }
}
