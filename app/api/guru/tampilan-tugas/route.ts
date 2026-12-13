
import { NextResponse } from "next/server";
import { cookies } from "next/headers";
import mongoose from "mongoose";

import { connectDB } from "@/lib/mongodb";
import { verifyGuruToken } from "@/lib/guru-session";

import Asesmen from "@/models/Asesmen";
import Tugas from "@/models/Tugas";
import Kelas from "@/models/kelas";
import Siswa from "@/models/siswa";

async function getGuru() {
  const cookieStore = await cookies();
  const token = cookieStore.get("guru_session")?.value;

  if (!token) return null;

  try {
    const guru = verifyGuruToken(token);
    return guru || null;
  } catch {
    return null;
  }
}

export async function GET(request: Request) {
  try {
    const guru = await getGuru();

    if (!guru || !guru.id) {
      return NextResponse.json(
        { message: "Sesi Guru tidak valid. Silakan login kembali." },
        { status: 401 }
      );
    }

    if (!mongoose.Types.ObjectId.isValid(guru.id)) {
      return NextResponse.json(
        { message: "Identitas Guru tidak valid." },
        { status: 401 }
      );
    }

    await connectDB();

    const { searchParams } = new URL(request.url);
    const kelasId = searchParams.get("kelasId");

    // Ambil asesmen dan tugas milik Guru yang sedang login.
    const [asesmen, tugas] = await Promise.all([
      Asesmen.find({ guru: guru.id })
        .populate("kelas", "namaKelas tingkat")
        .populate("pengumpulan.siswa", "name email")
        .sort({ createdAt: -1 })
        .lean(),

      Tugas.find({ guru: guru.id })
        .populate("kelas", "namaKelas tingkat")
        .populate("pengumpulan.siswa", "name email")
        .sort({ createdAt: -1 })
        .lean(),
    ]);

    let siswa: any[] = [];
    let kelasTerpilih = null;

    if (kelasId) {
      if (!mongoose.Types.ObjectId.isValid(kelasId)) {
        return NextResponse.json(
          { message: "ID kelas tidak valid." },
          { status: 400 }
        );
      }

      // Pastikan kelas digunakan oleh asesmen atau tugas milik Guru ini.
      const kelasMilikGuru = [...asesmen, ...tugas].some(
        (item: any) => String(item.kelas?._id) === kelasId
      );

      if (!kelasMilikGuru) {
        return NextResponse.json(
          { message: "Kamu tidak memiliki akses ke kelas ini." },
          { status: 403 }
        );
      }

      kelasTerpilih = await Kelas.findById(kelasId)
        .select("namaKelas tingkat")
        .lean();

      if (!kelasTerpilih) {
        return NextResponse.json(
          { message: "Kelas tidak ditemukan." },
          { status: 404 }
        );
      }

      // Siswa.kelas menggunakan String berupa nama kelas.
      siswa = await Siswa.find({
        kelas: kelasTerpilih.namaKelas,
        status: "Aktif",
      })
        .select("nis nama kelas jenisKelamin status")
        .sort({ nama: 1 })
        .lean();
    }

    // Kumpulkan kelas yang terkait dengan asesmen dan tugas Guru.
    const daftarKelas = new Map<string, any>();

    [...asesmen, ...tugas].forEach((item: any) => {
      if (item.kelas?._id) {
        daftarKelas.set(String(item.kelas._id), item.kelas);
      }
    });

    return NextResponse.json({
      message: "Data tampilan tugas berhasil diambil.",
      asesmen,
      tugas,
      kelas: Array.from(daftarKelas.values()),
      kelasTerpilih,
      siswa,
    });
  } catch (error) {
    console.error("GET TAMPILAN TUGAS ERROR:", error);

    return NextResponse.json(
      {
        message: "Terjadi kesalahan saat mengambil data tampilan tugas.",
      },
      { status: 500 }
    );
  }
}
