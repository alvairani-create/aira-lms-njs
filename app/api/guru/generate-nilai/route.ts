
import { NextResponse } from "next/server";
import { cookies } from "next/headers";
import mongoose from "mongoose";

import { connectDB } from "@/lib/mongodb";
import { verifyGuruToken } from "@/lib/guru-session";

import Tugas from "@/models/Tugas";
import Asesmen from "@/models/Asesmen";
import Kelas from "@/models/kelas";
import Siswa from "@/models/siswa";

export const runtime = "nodejs";

// ========================================
// CEK LOGIN GURU
// ========================================
async function getGuru() {
  const cookieStore = await cookies();
  const token = cookieStore.get("guru_session")?.value;

  if (!token) return null;

  try {
    const guru = verifyGuruToken(token);

    if (!guru?.id || !mongoose.Types.ObjectId.isValid(guru.id)) {
      return null;
    }

    return guru;
  } catch {
    return null;
  }
}

// ========================================
// GET DATA GENERATE NILAI
// ========================================
export async function GET(request: Request) {
  try {
    // CEK SESSION GURU
    const guru = await getGuru();

    if (!guru) {
      return NextResponse.json(
        { message: "Sesi Guru tidak valid." },
        { status: 401 }
      );
    }

    await connectDB();

    const { searchParams } = new URL(request.url);
    const kelasId = searchParams.get("kelasId");

    // ========================================
    // AMBIL SEMUA KELAS DARI MANAJEMEN KELAS
    // ========================================
    const kelas = await Kelas.find({})
      .select("namaKelas tingkat waliKelas status")
      .sort({ namaKelas: 1 })
      .lean();

    // ========================================
    // AMBIL TUGAS DAN ASESMEN MILIK GURU
    // ========================================
    const [daftarTugas, daftarAsesmen] = await Promise.all([
      Tugas.find({ guru: guru.id })
        .populate("kelas", "namaKelas tingkat")
        .populate("pengumpulan.siswa", "name email")
        .lean(),

      Asesmen.find({ guru: guru.id })
        .populate("kelas", "namaKelas tingkat")
        .populate("pengumpulan.siswa", "name email")
        .lean(),
    ]);

    // ========================================
    // JIKA BELUM MEMILIH KELAS
    // ========================================
    if (!kelasId) {
      return NextResponse.json({
        kelas,
        siswa: [],
        tugas: [],
        asesmen: [],
      });
    }

    // ========================================
    // VALIDASI ID KELAS
    // ========================================
    if (!mongoose.Types.ObjectId.isValid(kelasId)) {
      return NextResponse.json(
        { message: "ID kelas tidak valid." },
        { status: 400 }
      );
    }

    // ========================================
    // CARI KELAS YANG DIPILIH
    // ========================================
    const kelasTerpilih = kelas.find(
      (item: any) => String(item._id) === kelasId
    );

    if (!kelasTerpilih) {
      return NextResponse.json(
        { message: "Kelas tidak ditemukan." },
        { status: 404 }
      );
    }

    // ========================================
    // AMBIL SEMUA SISWA DARI MANAJEMEN SISWA
    // ========================================
    // Mendukung kelas yang tersimpan sebagai:
    // 1. String ID kelas
    // 2. ObjectId kelas
    // 3. Nama kelas (data lama)

    const siswa = await Siswa.aggregate([
      {
        $match: {
          $expr: {
            $or: [
              {
                $eq: [
                  { $toString: "$kelas" },
                  String(kelasTerpilih._id),
                ],
              },
              {
                $eq: [
                  "$kelas",
                  kelasTerpilih.namaKelas,
                ],
              },
            ],
          },
        },
      },
      {
        $sort: {
          nama: 1,
        },
      },
      {
        $project: {
          nis: 1,
          nama: 1,
          kelas: 1,
          jenisKelamin: 1,
          status: 1,
        },
      },
    ]);

    // ========================================
    // FILTER TUGAS BERDASARKAN KELAS
    // ========================================
    const tugas = daftarTugas.filter(
      (item: any) =>
        String(item.kelas?._id) === kelasId
    );

    // ========================================
    // FILTER ASESMEN BERDASARKAN KELAS
    // ========================================
    const asesmen = daftarAsesmen.filter(
      (item: any) =>
        String(item.kelas?._id) === kelasId
    );

    // ========================================
    // KIRIM DATA KE HALAMAN
    // ========================================
    return NextResponse.json({
      kelas,
      kelasTerpilih,
      siswa,
      tugas,
      asesmen,
    });

  } catch (error) {
    console.error("GENERATE NILAI GET ERROR:", error);

    return NextResponse.json(
      { message: "Gagal mengambil data Generate Nilai." },
      { status: 500 }
    );
  }
}
