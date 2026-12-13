
import { NextResponse } from "next/server";
import { cookies } from "next/headers";
import mongoose from "mongoose";

import { connectDB } from "@/lib/mongodb";
import { verifyGuruToken } from "@/lib/guru-session";

import Asesmen from "@/models/Asesmen";
import Tugas from "@/models/Tugas";
import Kelas from "@/models/kelas";
import Siswa from "@/models/siswa";

export const runtime = "nodejs";

async function getGuru() {
  const cookieStore = await cookies();
  const token = cookieStore.get("guru_session")?.value;

  if (!token) return null;

  try {
    return verifyGuruToken(token) || null;
  } catch {
    return null;
  }
}

const populatePengumpulan = {
  path: "pengumpulan.siswa",
  select: "name email siswa",
  populate: {
    path: "siswa",
    select: "nama nis kelas",
    populate: {
      path: "kelas",
      select: "namaKelas tingkat",
    },
  },
};

export async function GET(request: Request) {
  try {
    const guru = await getGuru();

    if (!guru?.id) {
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

    const [asesmen, tugas] = await Promise.all([
      Asesmen.find({ guru: guru.id })
        .populate("kelas", "namaKelas tingkat")
        .populate(populatePengumpulan)
        .sort({ createdAt: -1 })
        .lean(),

      Tugas.find({ guru: guru.id })
        .populate("kelas", "namaKelas tingkat")
        .populate(populatePengumpulan)
        .sort({ createdAt: -1 })
        .lean(),
    ]);

    let siswa: any[] = [];
    let kelasTerpilih: any = null;

    if (kelasId) {
      if (!mongoose.Types.ObjectId.isValid(kelasId)) {
        return NextResponse.json(
          { message: "ID kelas tidak valid." },
          { status: 400 }
        );
      }

      const kelasMilikGuru = [...asesmen, ...tugas].some(
        (item: any) =>
          String(item.kelas?._id) === String(kelasId)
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

      siswa = await Siswa.find({
        kelas: kelasTerpilih._id,
        status: "Aktif",
      })
        .select("nis nama kelas jenisKelamin status")
        .populate("kelas", "namaKelas tingkat")
        .sort({ nama: 1 })
        .lean();
    }

    const daftarKelas = new Map<string, any>();

    [...asesmen, ...tugas].forEach((item: any) => {
      if (item.kelas?._id) {
        daftarKelas.set(
          String(item.kelas._id),
          item.kelas
        );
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
