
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
export const dynamic = "force-dynamic";

export async function GET() {
  try {
    // AMBIL SESSION MURID
    const cookieStore = await cookies();
    const token = cookieStore.get("murid_session")?.value;
    const session = token ? verifyMuridToken(token) : null;

    if (!session?.id || !mongoose.Types.ObjectId.isValid(session.id)) {
      return NextResponse.json(
        { message: "Silakan login terlebih dahulu" },
        { status: 401 }
      );
    }

    // HUBUNGKAN DATABASE
    await connectDB();

    void Kelas;

    // AMBIL AKUN MURID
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

    // AMBIL DATA SISWA DAN KELAS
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

    // AMBIL SEMUA ASESMEN AKTIF DAN SELESAI
    // Tidak menggunakan batasWaktu agar asesmen lama tetap dihitung.
    const [asesmen, tugas, jumlahMateri] = await Promise.all([
      Asesmen.find({
        kelas: kelasId,
        status: { $in: ["AKTIF", "SELESAI"] },
      })
        .select("judul status batasWaktu pengumpulan")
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

    // HITUNG ASESMEN YANG SUDAH DIKERJAKAN
    // Termasuk pengumpulan yang sudah DINILAI.
    const asesmenDikerjakan = asesmen.filter((item: any) =>
      item.pengumpulan?.some(
        (data: any) =>
          String(data.siswa) === String(user._id) &&
          ["DIKUMPULKAN", "DINILAI"].includes(data.status)
      )
    ).length;

    // HITUNG TUGAS YANG SUDAH DIKUMPULKAN
    const tugasDikumpulkan = tugas.filter((item: any) =>
      item.pengumpulan?.some(
        (data: any) => String(data.siswa) === String(user._id)
      )
    ).length;

    // ASESMEN MENDATANG:
    // Hanya asesmen aktif yang belum melewati batas waktu.
    const asesmenMendatang = asesmen.find(
      (item: any) =>
        item.status === "AKTIF" &&
        new Date(item.batasWaktu) >= sekarang
    ) || null;

    console.log("DASHBOARD MURID:", {
      nama: siswa.nama,
      kelas: kelas.namaKelas,
      totalAsesmen: asesmen.length,
      asesmenDikerjakan,
      totalTugas: tugas.length,
      tugasDikumpulkan,
    });

    // KIRIM DATA DASHBOARD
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
