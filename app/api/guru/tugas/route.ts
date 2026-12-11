
import { NextResponse } from "next/server";
import { cookies } from "next/headers";
import mongoose from "mongoose";

import { connectDB } from "@/lib/mongodb";
import { verifyGuruToken } from "@/lib/guru-session";

import Tugas from "@/models/Tugas";
import Kelas from "@/models/kelas";

export const runtime = "nodejs";

async function getGuru() {
  const cookieStore = await cookies();
  const token = cookieStore.get("guru_session")?.value;

  if (!token) return null;

  const session = verifyGuruToken(token);

  if (!session?.id || !mongoose.Types.ObjectId.isValid(session.id)) {
    return null;
  }

  return session;
}

// GET: mengambil daftar tugas milik Guru
export async function GET() {
  try {
    const guru = await getGuru();

    if (!guru) {
      return NextResponse.json(
        { message: "Sesi Guru tidak valid." },
        { status: 401 }
      );
    }

    await connectDB();

    const [kelas, tugas] = await Promise.all([
      Kelas.find({ status: "Aktif" })
        .select("_id namaKelas tingkat status")
        .sort({ tingkat: 1, namaKelas: 1 })
        .lean(),

      Tugas.find({ guru: guru.id })
        .populate("kelas", "namaKelas tingkat")
        .populate("pengumpulan.siswa", "name email")
        .sort({ createdAt: -1 })
        .lean(),
    ]);

    return NextResponse.json({
      message: "Data tugas berhasil diambil.",
      kelas,
      tugas,
    });
  } catch (error) {
    console.error("GET TUGAS ERROR:", error);

    return NextResponse.json(
      { message: "Gagal mengambil data tugas." },
      { status: 500 }
    );
  }
}

// POST: membuat tugas baru
export async function POST(request: Request) {
  try {
    const guru = await getGuru();

    if (!guru) {
      return NextResponse.json(
        { message: "Sesi Guru tidak valid." },
        { status: 401 }
      );
    }

    await connectDB();

    const body = await request.json();

    const {
      judul,
      deskripsi,
      kelas,
      batasPengumpulan,
      lampiran,
    } = body;

    if (!judul?.trim() || !kelas || !batasPengumpulan) {
      return NextResponse.json(
        { message: "Judul, kelas, dan batas pengumpulan wajib diisi." },
        { status: 400 }
      );
    }

    if (!mongoose.Types.ObjectId.isValid(kelas)) {
      return NextResponse.json(
        { message: "ID kelas tidak valid." },
        { status: 400 }
      );
    }

    const batas = new Date(batasPengumpulan);

    if (Number.isNaN(batas.getTime())) {
      return NextResponse.json(
        { message: "Batas pengumpulan tidak valid." },
        { status: 400 }
      );
    }

    if (
      !lampiran ||
      typeof lampiran.nama !== "string" ||
      typeof lampiran.url !== "string" ||
      !lampiran.url.startsWith("https://") ||
      !lampiran.publicId
    ) {
      return NextResponse.json(
        { message: "File tugas wajib diunggah terlebih dahulu." },
        { status: 400 }
      );
    }

    const kelasAda = await Kelas.findOne({
      _id: kelas,
      status: "Aktif",
    });

    if (!kelasAda) {
      return NextResponse.json(
        { message: "Kelas tidak ditemukan atau tidak aktif." },
        { status: 404 }
      );
    }

    const tugasBaru = await Tugas.create({
      judul: judul.trim(),
      deskripsi: deskripsi?.trim() || "",
      kelas,
      guru: guru.id,
      batasPengumpulan: batas,
      lampiran: {
        nama: lampiran.nama,
        url: lampiran.url,
        publicId: lampiran.publicId,
        format: lampiran.format || "",
        ukuran: Number(lampiran.ukuran) || 0,
      },
      status: "AKTIF",
      pengumpulan: [],
    });

    return NextResponse.json(
      {
        message: "Tugas berhasil dibuat.",
        tugas: tugasBaru,
      },
      { status: 201 }
    );
  } catch (error) {
    console.error("POST TUGAS ERROR:", error);

    return NextResponse.json(
      { message: "Gagal membuat tugas." },
      { status: 500 }
    );
  }
}
