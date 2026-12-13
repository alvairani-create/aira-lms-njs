
import { NextResponse } from "next/server";
import { cookies } from "next/headers";
import mongoose from "mongoose";

import { connectDB } from "@/lib/mongodb";
import { verifyMuridToken } from "@/lib/murid-session";

import User from "@/models/user";
import Siswa from "@/models/siswa";
import Kelas from "@/models/kelas";
import Asesmen from "@/models/Asesmen";
import Tugas from "@/models/Tugas";
import Materi from "@/models/materi";

export const runtime = "nodejs";

export async function GET() {
  try {
    // Ambil session murid
    const cookieStore = await cookies();
    const token = cookieStore.get("murid_session")?.value;
    const session = token ? verifyMuridToken(token) : null;

    if (!session?.id || !mongoose.Types.ObjectId.isValid(session.id)) {
      return NextResponse.json(
        { message: "Silakan login terlebih dahulu" },
        { status: 401 }
      );
    }

    // Hubungkan database
    await connectDB();

    // Pastikan model Kelas sudah terdaftar
    void Kelas;

    // Ambil akun murid yang sedang login
    const user = await User.findOne({
      _id: session.id,
      role: "MURID",
      status: "Aktif",
    }).select("_id siswa");

    if (!user?.siswa) {
      return NextResponse.json(
        { message: "Akun murid tidak ditemukan" },
        { status: 404 }
      );
    }

    // Ambil data siswa dan kelasnya
    const siswa = await Siswa.findOne({
      _id: user.siswa,
      status: "Aktif",
    }).populate("kelas", "namaKelas tingkat");

    if (!siswa || !siswa.kelas) {
      return NextResponse.json(
        { message: "Data murid atau kelas tidak ditemukan" },
        { status: 404 }
      );
    }

    const kelas = siswa.kelas as any;
    const kelasId = kelas._id;
    const sekarang = new Date();

    // Ambil asesmen, tugas, dan materi sesuai kelas murid
    const [asesmen, tugas, jumlahMateri] = await Promise.all([
      Asesmen.find({
        kelas: kelasId,
        status: "AKTIF",
        batasWaktu: { $gte: sekarang },
      })
        .select("judul batasWaktu pengumpulan")
        .sort({ batasWaktu: 1 }),

      Tugas.find({
        kelas: kelasId,
        status: "AKTIF",
        batasPengumpulan: { $gte: sekarang },
      })
        .select("judul batasPengumpulan pengumpulan")
        .sort({ batasPengumpulan: 1 }),

      Materi.countDocuments({
        kelas: kelasId,
      }),
    ]);

    // Hitung asesmen yang sudah dikerjakan murid ini
    const asesmenDikerjakan = asesmen.filter((item: any) =>
      item.pengumpulan?.some(
        (data: any) => String(data.siswa) === String(user._id)
      )
    ).length;

    // Hitung tugas yang sudah dikumpulkan murid ini
    const tugasDikumpulkan = tugas.filter((item: any) =>
      item.pengumpulan?.some(
        (data: any) => String(data.siswa) === String(user._id)
      )
    ).length;

    // Ambil asesmen terdekat
    const asesmenMendatang = asesmen[0] || null;

    return NextResponse.json({
      siswa: {
        nama: siswa.nama,
        nis: siswa.nis,
        kelas: kelas.namaKelas,
        tingkat: kelas.tingkat,
      },

      statistik: {
        jumlahAsesmen: asesmen.length,
        asesmenDikerjakan,
        jumlahTugas: tugas.length,
        tugasDikumpulkan,
        jumlahMateri,
      },

      asesmenMendatang: asesmenMendatang
        ? {
            judul: asesmenMendatang.judul,
            batasWaktu: asesmenMendatang.batasWaktu,
          }
        : null,
    });
  } catch (error) {
    console.error("Dashboard Murid Error:", error);

    return NextResponse.json(
      {
        message: "Gagal mengambil data dashboard",
        error: error instanceof Error ? error.message : String(error),
      },
      { status: 500 }
    );
  }
}
