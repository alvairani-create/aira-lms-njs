import { NextResponse } from "next/server";
import { cookies } from "next/headers";

import { connectDB } from "@/lib/mongodb";
import { verifyMuridToken } from "@/lib/murid-session";

import User from "@/models/user";
import Siswa from "@/models/siswa";
import Kelas from "@/models/kelas";

export const runtime = "nodejs";

export async function GET() {
  try {
    const cookieStore = await cookies();
    const token = cookieStore.get("murid_session")?.value;

    if (!token) {
      return NextResponse.json(
        { message: "Silakan login terlebih dahulu" },
        { status: 401 }
      );
    }

    const session = verifyMuridToken(token);

    if (!session) {
      return NextResponse.json(
        { message: "Session tidak valid atau sudah berakhir" },
        { status: 401 }
      );
    }

    await connectDB();

    const user = await User.findOne({
      _id: session.id,
      role: "MURID",
      status: "Aktif",
    }).select("-password");

    if (!user) {
      return NextResponse.json(
        { message: "Akun tidak ditemukan atau nonaktif" },
        { status: 401 }
      );
    }

    const siswa = await Siswa.findById(user.siswa).lean();

    if (!siswa || siswa.status !== "Aktif") {
      return NextResponse.json(
        { message: "Data siswa tidak ditemukan atau nonaktif" },
        { status: 403 }
      );
    }

    const kelas = await Kelas.findById(siswa.kelas)
      .select("namaKelas tingkat")
      .lean();

    return NextResponse.json({
      message: "Profil siswa berhasil diambil",
      siswa: {
        id: siswa._id,
        nis: siswa.nis,
        nama: siswa.nama,
        kelas: kelas?.namaKelas || "-",
        tingkat: kelas?.tingkat || "-",
        jenisKelamin: siswa.jenisKelamin,
        status: siswa.status,
      },
    });
  } catch (error) {
    console.error("GET Murid Profile Error:", error);

    return NextResponse.json(
      { message: "Gagal mengambil profil siswa" },
      { status: 500 }
    );
  }
}