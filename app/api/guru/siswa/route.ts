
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

    // 1. Periksa session Guru
    const cookieStore = await cookies();
    const token = cookieStore.get("guru_session")?.value;

    if (!token) {
      return NextResponse.json(
        { message: "Silakan login sebagai Guru" },
        { status: 401 }
      );
    }

    const session = verifyGuruToken(token);

    if (!session || !mongoose.Types.ObjectId.isValid(session.id)) {
      return NextResponse.json(
        { message: "Session Guru tidak valid" },
        { status: 401 }
      );
    }

    // 2. Ambil akun Guru
    const guru = await User.findOne({
      _id: session.id,
      role: "GURU",
      status: "Aktif",
    }).select("_id name");

    if (!guru) {
      return NextResponse.json(
        { message: "Akun Guru tidak ditemukan atau nonaktif" },
        { status: 403 }
      );
    }

    // 3. Ambil kelas yang diampu Guru
    const dataKelas = await Kelas.find({
      waliKelas: guru._id,
      status: "Aktif",
    })
      .select("namaKelas tingkat status")
      .sort({ namaKelas: 1 })
      .lean();

    // 4. Cari siswa berdasarkan beberapa kemungkinan
    // format penyimpanan field kelas di MongoDB.
    const kelasDenganSiswa = await Promise.all(
      dataKelas.map(async (item) => {
        const idKelas = String(item._id);

        const kemungkinanKelas = [
          idKelas,
          new mongoose.Types.ObjectId(idKelas),
          item.namaKelas,
        ];

        const siswa = await Siswa.collection
          .find({
            kelas: { $in: kemungkinanKelas },
          })
          .sort({ nama: 1 })
          .toArray();

        return {
          ...item,
          jumlahSiswa: siswa.length,
          daftarSiswa: siswa,
        };
      })
    );

    // 5. Hitung jumlah seluruh siswa dari kelas yang diampu
    const totalSiswa = kelasDenganSiswa.reduce(
      (total, item) => total + item.jumlahSiswa,
      0
    );

    // 6. Tentukan kelas yang dipilih
    const { searchParams } = new URL(request.url);
    const kelasId = searchParams.get("kelasId");

    let kelasTerpilih = kelasDenganSiswa[0] || null;

    if (kelasId) {
      if (!mongoose.Types.ObjectId.isValid(kelasId)) {
        return NextResponse.json(
          { message: "ID kelas tidak valid" },
          { status: 400 }
        );
      }

      kelasTerpilih =
        kelasDenganSiswa.find(
          (item) => String(item._id) === kelasId
        ) || null;

      if (!kelasTerpilih) {
        return NextResponse.json(
          { message: "Kamu tidak memiliki akses ke kelas ini" },
          { status: 403 }
        );
      }
    }

    // 7. Data siswa untuk kelas terpilih
    const siswa = kelasTerpilih
      ? kelasTerpilih.daftarSiswa
      : [];

    // Hilangkan daftarSiswa dari data ringkasan kelas
    const kelas = kelasDenganSiswa.map(
      ({ daftarSiswa, ...item }) => item
    );

    // 8. Kirim hasil
    return NextResponse.json({
      message: "Data siswa Guru berhasil diambil",
      guru: guru.name,
      kelas,
      kelasTerpilih: kelasTerpilih
        ? {
            _id: kelasTerpilih._id,
            namaKelas: kelasTerpilih.namaKelas,
            tingkat: kelasTerpilih.tingkat,
            status: kelasTerpilih.status,
            jumlahSiswa: kelasTerpilih.jumlahSiswa,
          }
        : null,
      totalSiswa,
      siswa,
    });
  } catch (error) {
    console.error("GET Guru Siswa Error:", error);

    return NextResponse.json(
      { message: "Gagal mengambil data siswa Guru" },
      { status: 500 }
    );
  }
}
