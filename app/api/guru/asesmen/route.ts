
import { NextResponse } from "next/server";
import { cookies } from "next/headers";
import mongoose from "mongoose";

import { connectDB } from "@/lib/mongodb";
import { verifyGuruToken } from "@/lib/guru-session";

import Asesmen from "@/models/Asesmen";
import Kelas from "@/models/kelas";

export const runtime = "nodejs";

async function getGuru() {
  const cookieStore = await cookies();
  const token = cookieStore.get("guru_session")?.value;

  if (!token) return null;

  const session = verifyGuruToken(token);

  if (
    !session ||
    !session.id ||
    !mongoose.Types.ObjectId.isValid(session.id)
  ) {
    return null;
  }

  return session;
}

export async function GET() {
  try {
    const guru = await getGuru();

    if (!guru) {
      return NextResponse.json(
        { message: "Sesi Guru tidak valid. Silakan login kembali." },
        { status: 401 }
      );
    }

    await connectDB();

    const kelas = await Kelas.find({
      status: "Aktif",
    })
      .select("_id namaKelas tingkat status")
      .sort({ tingkat: 1, namaKelas: 1 })
      .lean();

    const asesmen = await Asesmen.find({
      guru: guru.id,
    })
      .populate("kelas", "namaKelas tingkat")
      .sort({ createdAt: -1 })
      .lean();

    return NextResponse.json({
      message: "Data asesmen berhasil diambil.",
      kelas,
      asesmen,
    });
  } catch (error) {
    console.error("GET GURU ASESMEN ERROR:", error);

    return NextResponse.json(
      { message: "Gagal mengambil data asesmen." },
      { status: 500 }
    );
  }
}

export async function POST(request: Request) {
  try {
    const guru = await getGuru();

    if (!guru) {
      return NextResponse.json(
        { message: "Sesi Guru tidak valid. Silakan login kembali." },
        { status: 401 }
      );
    }

    await connectDB();

    const body = await request.json();

    const {
      judul,
      deskripsi,
      kelas,
      durasi,
      batasWaktu,
      soal,
      lampiran,
    } = body;

    if (
      !judul?.trim() ||
      !kelas ||
      !mongoose.Types.ObjectId.isValid(kelas) ||
      !Number.isFinite(Number(durasi)) ||
      Number(durasi) < 1 ||
      !batasWaktu ||
      !Array.isArray(soal) ||
      soal.length === 0
    ) {
      return NextResponse.json(
        { message: "Lengkapi informasi dan soal asesmen." },
        { status: 400 }
      );
    }

    // Validasi lampiran jika Guru mengunggah file
    if (
      lampiran &&
      (
        typeof lampiran.nama !== "string" ||
        typeof lampiran.url !== "string" ||
        typeof lampiran.publicId !== "string" ||
        !lampiran.url.startsWith("https://") ||
        !lampiran.publicId.trim()
      )
    ) {
      return NextResponse.json(
        { message: "Informasi lampiran tidak valid." },
        { status: 400 }
      );
    }

    const kelasDipilih = await Kelas.findOne({
      _id: kelas,
      status: "Aktif",
    });

    if (!kelasDipilih) {
      return NextResponse.json(
        { message: "Kelas tidak ditemukan atau sedang nonaktif." },
        { status: 400 }
      );
    }

    const deadline = new Date(batasWaktu);

    if (Number.isNaN(deadline.getTime())) {
      return NextResponse.json(
        { message: "Batas waktu tidak valid." },
        { status: 400 }
      );
    }

    const soalValid = soal.map((item: any) => {
      const tipe = item.tipe;
      const pertanyaan = String(item.pertanyaan || "").trim();
      const poin = Number(item.poin || 10);

      if (
        !pertanyaan ||
        !["PILIHAN_GANDA", "ESAI"].includes(tipe)
      ) {
        throw new Error("Format soal tidak valid.");
      }

      if (!Number.isFinite(poin) || poin < 1) {
        throw new Error("Poin soal minimal 1.");
      }

      if (tipe === "PILIHAN_GANDA") {
        if (
          !Array.isArray(item.pilihan) ||
          item.pilihan.length < 2 ||
          item.pilihan.some((p: string) => !String(p).trim()) ||
          !Number.isInteger(Number(item.kunciJawaban)) ||
          Number(item.kunciJawaban) < 0 ||
          Number(item.kunciJawaban) >= item.pilihan.length
        ) {
          throw new Error(
            "Pilihan ganda harus memiliki pilihan dan kunci jawaban."
          );
        }

        return {
          pertanyaan,
          tipe,
          poin,
          pilihan: item.pilihan.map((teks: string, index: number) => ({
            teks: String(teks).trim(),
            benar: index === Number(item.kunciJawaban),
          })),
          kunciJawaban: Number(item.kunciJawaban),
        };
      }

      return {
        pertanyaan,
        tipe,
        poin,
        pilihan: [],
        kunciJawaban: null,
      };
    });

    const asesmenBaru = await Asesmen.create({
      judul: judul.trim(),
      deskripsi: String(deskripsi || "").trim(),
      kelas,
      guru: guru.id,
      durasi: Number(durasi),
      batasWaktu: deadline,
      status: "AKTIF",
      soal: soalValid,

      // Simpan informasi file Cloudinary
      lampiran: lampiran
        ? {
            nama: lampiran.nama,
            url: lampiran.url,
            publicId: lampiran.publicId,
            format: lampiran.format || "",
            ukuran: Number(lampiran.ukuran) || 0,
          }
        : null,

      pengumpulan: [],
    });

    return NextResponse.json(
      {
        message: "Asesmen berhasil dibuat.",
        asesmen: asesmenBaru,
      },
      { status: 201 }
    );
  } catch (error: any) {
    console.error("POST GURU ASESMEN ERROR:", error);

    return NextResponse.json(
      { message: error.message || "Gagal membuat asesmen." },
      { status: 500 }
    );
  }
}
