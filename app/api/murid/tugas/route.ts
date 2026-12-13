
import { NextResponse } from "next/server";
import { cookies } from "next/headers";
import mongoose from "mongoose";

import { connectDB } from "@/lib/mongodb";
import { verifyMuridToken } from "@/lib/murid-session";

import User from "@/models/user";
import Siswa from "@/models/siswa";
import Kelas from "@/models/kelas";
import Tugas from "@/models/Tugas";

export const runtime = "nodejs";

export async function GET() {
  try {
    await connectDB();

    const cookieStore = await cookies();
    const token = cookieStore.get("murid_session")?.value;

    if (!token) {
      return NextResponse.json(
        { message: "Silakan login terlebih dahulu" },
        { status: 401 }
      );
    }

    const session = verifyMuridToken(token);

    if (!session || !mongoose.Types.ObjectId.isValid(session.id)) {
      return NextResponse.json(
        { message: "Session Murid tidak valid" },
        { status: 401 }
      );
    }

    const user = await User.findOne({
      _id: session.id,
      role: "MURID",
      status: "Aktif",
    }).select("_id name siswa");

    if (!user || !user.siswa) {
      return NextResponse.json(
        { message: "Akun Murid tidak ditemukan" },
        { status: 403 }
      );
    }

    const siswa = await Siswa.findOne({
      _id: user.siswa,
      status: "Aktif",
    }).select("_id nama nis kelas");

    if (!siswa) {
      return NextResponse.json(
        { message: "Data siswa tidak ditemukan" },
        { status: 403 }
      );
    }

    const kelas = await Kelas.findById(siswa.kelas).select(
      "namaKelas tingkat"
    );

    const daftarTugas = await Tugas.find({
      kelas: siswa.kelas,
      status: "AKTIF",
    })
      .populate("guru", "name")
      .sort({ createdAt: -1 })
      .lean();

    const tugas = daftarTugas.map((item: any) => {
      const pengumpulanSaya = item.pengumpulan?.find(
        (data: any) =>
          String(data.siswa) === String(user._id)
      );

      return {
        _id: item._id,
        judul: item.judul,
        deskripsi: item.deskripsi,
        batasPengumpulan: item.batasPengumpulan,
        lampiran: item.lampiran,
        status: item.status,
        createdAt: item.createdAt,

        guru: item.guru
          ? {
              _id: item.guru._id,
              name: item.guru.name,
            }
          : null,

        pengumpulanSaya: pengumpulanSaya
          ? {
              _id: pengumpulanSaya._id,
              lampiran: pengumpulanSaya.lampiran,
              catatan: pengumpulanSaya.catatan,
              status: pengumpulanSaya.status,
              nilai: pengumpulanSaya.nilai,
              komentarGuru: pengumpulanSaya.komentarGuru,
              dikumpulkanPada: pengumpulanSaya.dikumpulkanPada,
            }
          : {
              lampiran: null,
              catatan: "",
              status: "BELUM_DIKUMPULKAN",
              nilai: null,
              komentarGuru: "",
              dikumpulkanPada: null,
            },
      };
    });

    return NextResponse.json({
      message: "Daftar tugas berhasil diambil",
      siswa: {
        id: siswa._id,
        nama: siswa.nama,
        nis: siswa.nis,
        kelas: kelas?.namaKelas || "-",
        tingkat: kelas?.tingkat || "-",
      },
      total: tugas.length,
      tugas,
    });
  } catch (error) {
    console.error("GET Tugas Murid Error:", error);

    return NextResponse.json(
      { message: "Gagal mengambil daftar tugas" },
      { status: 500 }
    );
  }
}
