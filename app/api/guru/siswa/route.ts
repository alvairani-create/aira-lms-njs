
import { NextResponse } from "next/server";
import { cookies } from "next/headers";
import mongoose from "mongoose";

import { connectDB } from "@/lib/mongodb";
import { verifyGuruToken } from "@/lib/guru-session";

import User from "@/models/user";
import Kelas from "@/models/kelas";
import Siswa from "@/models/siswa";

export const runtime = "nodejs";

export async function GET(request: Request) {
  try {
    await connectDB();

    // CEK SESSION GURU
    const cookieStore = await cookies();
    const token = cookieStore.get("guru_session")?.value;

    if (!token) {
      return NextResponse.json(
        { message: "Sesi Guru tidak ditemukan. Silakan login kembali." },
        { status: 401 }
      );
    }

    const session = verifyGuruToken(token);

    if (
      !session ||
      !session.id ||
      !mongoose.Types.ObjectId.isValid(session.id)
    ) {
      return NextResponse.json(
        { message: "Sesi Guru tidak valid. Silakan login kembali." },
        { status: 401 }
      );
    }

    // AMBIL DATA GURU
    const guru = await User.findOne({
      _id: session.id,
      role: "GURU",
      status: "Aktif",
    }).select("_id name email");

    if (!guru) {
      return NextResponse.json(
        { message: "Data Guru tidak ditemukan atau akun tidak aktif." },
        { status: 404 }
      );
    }

    // AMBIL KELAS YANG DIWALI GURU
    const dataKelas = await Kelas.find({
      waliKelas: guru._id,
      status: "Aktif",
    })
      .select("_id namaKelas tingkat status")
      .sort({ namaKelas: 1 })
      .lean();

    // AMBIL SISWA DARI SETIAP KELAS
    const kelasDenganSiswa = await Promise.all(
      dataKelas.map(async (item) => {
        const kelasId = new mongoose.Types.ObjectId(
          String(item._id)
        );

        const semuaSiswa = await Siswa.collection
          .find({
            $or: [
              { kelas: kelasId },
              { kelas: String(item._id) },
            ],
          })
          .sort({ nama: 1 })
          .toArray();

        // HANYA SISWA AKTIF
        const siswaAktif = semuaSiswa.filter(
          (siswa) => siswa.status === "Aktif"
        );

        // AMBIL ID SISWA
        const siswaIds = siswaAktif.map(
          (siswa) => siswa._id
        );

        // AMBIL AKUN USER BERDASARKAN RELASI USER.SISWA
        const daftarAkun = await User.find({
          role: "MURID",
          siswa: { $in: siswaIds },
        })
          .select("_id username siswa")
          .lean();

        // PEMETAAN USERNAME BERDASARKAN ID SISWA
        const usernameMap = new Map(
          daftarAkun.map((akun) => [
            String(akun.siswa),
            akun.username || "",
          ])
        );

        return {
          _id: String(item._id),
          namaKelas: item.namaKelas,
          tingkat: item.tingkat,
          status: item.status,
          jumlahSiswa: siswaAktif.length,

          daftarSiswa: siswaAktif.map((siswa) => ({
            _id: String(siswa._id),
            nis: siswa.nis || "",
            nama: siswa.nama || "",

            // USERNAME AKUN LOGIN SISWA
            username:
              usernameMap.get(String(siswa._id)) || "",

            kelas: String(siswa.kelas),
            jenisKelamin: siswa.jenisKelamin || "",
            status: siswa.status || "",
          })),
        };
      })
    );

    // PILIH KELAS
    const { searchParams } = new URL(request.url);
    const kelasId = searchParams.get("kelasId");

    let kelasTerpilih = kelasDenganSiswa[0] || null;

    if (kelasId) {
      const kelasDitemukan = kelasDenganSiswa.find(
        (item) => item._id === kelasId
      );

      if (kelasDitemukan) {
        kelasTerpilih = kelasDitemukan;
      }
    }

    // DATA SISWA KELAS TERPILIH
    const siswa = kelasTerpilih?.daftarSiswa || [];

    const totalSiswa = kelasDenganSiswa.reduce(
      (total, item) => total + item.jumlahSiswa,
      0
    );

    return NextResponse.json({
      message: "Data siswa dan kelas berhasil diambil.",
      guru: guru.name,
      kelas: kelasDenganSiswa,
      kelasTerpilih,
      totalSiswa,
      siswa,
    });
  } catch (error) {
    console.error("GET GURU SISWA ERROR:", error);

    return NextResponse.json(
      {
        message: "Terjadi kesalahan saat mengambil data siswa dan kelas.",
        error:
          error instanceof Error
            ? error.message
            : "Kesalahan tidak diketahui.",
      },
      { status: 500 }
    );
  }
}
