
import { NextResponse } from "next/server";
import { cookies } from "next/headers";
import mongoose from "mongoose";

import { connectDB } from "@/lib/mongodb";
import { verifyGuruToken } from "@/lib/guru-session";

import Kelas from "@/models/kelas";
import Siswa from "@/models/siswa";
import User from "@/models/user";
import Nilai from "@/models/nilai";

export const runtime = "nodejs";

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
// GET DATA KELAS, SISWA, DAN NILAI
// ========================================
export async function GET(request: Request) {
  try {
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

    const kelas = await Kelas.find({})
      .select("namaKelas tingkat waliKelas status")
      .sort({ namaKelas: 1 })
      .lean();

    if (!kelasId) {
      return NextResponse.json({
        kelas,
        siswa: [],
        nilai: [],
      });
    }

    if (!mongoose.Types.ObjectId.isValid(kelasId)) {
      return NextResponse.json(
        { message: "ID kelas tidak valid." },
        { status: 400 }
      );
    }

    const kelasTerpilih = kelas.find(
      (item: any) => String(item._id) === kelasId
    );

    if (!kelasTerpilih) {
      return NextResponse.json(
        { message: "Kelas tidak ditemukan." },
        { status: 404 }
      );
    }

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
                $eq: ["$kelas", kelasTerpilih.namaKelas],
              },
            ],
          },
        },
      },
      {
        $sort: { nama: 1 },
      },
      {
        $project: {
          nis: 1,
          nama: 1,
          kelas: 1,
          akun: 1,
          jenisKelamin: 1,
          status: 1,
        },
      },
    ]);

    const nilai = await Nilai.find({
      kelas: kelasTerpilih._id,
      guru: guru.id,
    }).lean();

    return NextResponse.json({
      kelas,
      kelasTerpilih,
      siswa,
      nilai,
    });
  } catch (error) {
    console.error("GENERATE NILAI GET ERROR:", error);

    return NextResponse.json(
      { message: "Gagal mengambil data Generate Nilai." },
      { status: 500 }
    );
  }
}

// ========================================
// SIMPAN NILAI SISWA
// ========================================
export async function PATCH(request: Request) {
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

    const { siswaId, kelasId, tugas, kuis, uts, uas } = body;

    if (
      !siswaId ||
      !kelasId ||
      !mongoose.Types.ObjectId.isValid(siswaId) ||
      !mongoose.Types.ObjectId.isValid(kelasId)
    ) {
      return NextResponse.json(
        { message: "ID siswa atau kelas tidak valid." },
        { status: 400 }
      );
    }

    const nilaiFields = { tugas, kuis, uts, uas };

    for (const [field, value] of Object.entries(nilaiFields)) {
      if (
        value !== null &&
        value !== "" &&
        (typeof value !== "number" ||
          !Number.isFinite(value) ||
          value < 0 ||
          value > 100)
      ) {
        return NextResponse.json(
          { message: `Nilai ${field} harus berupa angka 0 sampai 100.` },
          { status: 400 }
        );
      }
    }

    const kelas = await Kelas.findById(kelasId);

    if (!kelas) {
      return NextResponse.json(
        { message: "Kelas tidak ditemukan." },
        { status: 404 }
      );
    }

    const siswa = await Siswa.findById(siswaId);

    if (!siswa) {
      return NextResponse.json(
        { message: "Siswa tidak ditemukan." },
        { status: 404 }
      );
    }

    const kelasSiswa = String(siswa.kelas);

    if (
      kelasSiswa !== String(kelas._id) &&
      kelasSiswa !== String(kelas.namaKelas)
    ) {
      return NextResponse.json(
        { message: "Siswa bukan anggota kelas tersebut." },
        { status: 400 }
      );
    }

    // Ambil akun User milik siswa
    let akunId = siswa.akun;

    if (!akunId) {
      const akun = await User.findOne({
        siswa: siswa._id,
      }).select("_id");

      akunId = akun?._id;
    }

    if (!akunId) {
      return NextResponse.json(
        { message: "Akun login siswa tidak ditemukan." },
        { status: 400 }
      );
    }

    const nilaiTersimpan = await Nilai.findOneAndUpdate(
      {
        siswa: siswa._id,
        kelas: kelas._id,
        guru: guru.id,
      },
      {
        $set: {
          akun: akunId,
          tugas: tugas === "" ? null : tugas,
          kuis: kuis === "" ? null : kuis,
          uts: uts === "" ? null : uts,
          uas: uas === "" ? null : uas,
        },
      },
      {
        new: true,
        upsert: true,
        runValidators: true,
        setDefaultsOnInsert: true,
      }
    );

    return NextResponse.json({
      message: "Nilai berhasil disimpan.",
      nilai: nilaiTersimpan,
    });
  } catch (error) {
    console.error("GENERATE NILAI PATCH ERROR:", error);

    return NextResponse.json(
      { message: "Gagal menyimpan nilai siswa." },
      { status: 500 }
    );
  }
}
