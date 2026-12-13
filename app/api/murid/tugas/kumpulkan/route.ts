
import { NextResponse } from "next/server";
import { cookies } from "next/headers";
import mongoose from "mongoose";

import { connectDB } from "@/lib/mongodb";
import { verifyMuridToken } from "@/lib/murid-session";

import User from "@/models/user";
import Siswa from "@/models/siswa";
import Tugas from "@/models/Tugas";

export const runtime = "nodejs";

export async function POST(req: Request) {
  try {
    await connectDB();

    // 1. Periksa session Murid
    const cookieStore = await cookies();
    const token = cookieStore.get("murid_session")?.value;

    if (!token) {
      return NextResponse.json(
        { message: "Silakan login terlebih dahulu." },
        { status: 401 }
      );
    }

    const session = verifyMuridToken(token);

    if (
      !session ||
      !mongoose.Types.ObjectId.isValid(session.id)
    ) {
      return NextResponse.json(
        { message: "Session Murid tidak valid." },
        { status: 401 }
      );
    }

    // 2. Ambil akun Murid
    const user = await User.findOne({
      _id: session.id,
      role: "MURID",
      status: "Aktif",
    }).select("_id siswa");

    if (!user || !user.siswa) {
      return NextResponse.json(
        { message: "Akun Murid tidak ditemukan atau nonaktif." },
        { status: 403 }
      );
    }

    // 3. Ambil data siswa
    const siswa = await Siswa.findOne({
      _id: user.siswa,
      status: "Aktif",
    }).select("_id kelas");

    if (!siswa) {
      return NextResponse.json(
        { message: "Data siswa tidak ditemukan atau nonaktif." },
        { status: 403 }
      );
    }

    // 4. Ambil data pengumpulan dari request
    const body = await req.json();

    const { tugasId, lampiran, catatan } = body;

    if (
      !tugasId ||
      !mongoose.Types.ObjectId.isValid(tugasId)
    ) {
      return NextResponse.json(
        { message: "ID tugas tidak valid." },
        { status: 400 }
      );
    }

    if (
      !lampiran ||
      typeof lampiran.nama !== "string" ||
      typeof lampiran.url !== "string" ||
      typeof lampiran.publicId !== "string" ||
      !lampiran.nama.trim() ||
      !lampiran.url.startsWith("https://res.cloudinary.com/")
    ) {
      return NextResponse.json(
        { message: "File jawaban tidak valid. Silakan unggah ulang." },
        { status: 400 }
      );
    }

    const catatanAman =
      typeof catatan === "string" ? catatan.trim() : "";

    // 5. Cari tugas
    const tugas = await Tugas.findOne({
      _id: tugasId,
      kelas: siswa.kelas,
      status: "AKTIF",
    });

    if (!tugas) {
      return NextResponse.json(
        { message: "Tugas tidak ditemukan atau bukan untuk kelas kamu." },
        { status: 404 }
      );
    }

    // 6. Periksa deadline
    const sekarang = new Date();

    if (sekarang > new Date(tugas.batasPengumpulan)) {
      return NextResponse.json(
        { message: "Batas pengumpulan tugas sudah berakhir." },
        { status: 400 }
      );
    }

    // 7. Cari pengumpulan milik Murid yang login
    const pengumpulanSaya = tugas.pengumpulan.find(
      (item: any) =>
        String(item.siswa) === String(user._id)
    );

    if (pengumpulanSaya) {
      // Jangan mengubah hasil yang sudah dinilai Guru
      if (pengumpulanSaya.status === "DINILAI") {
        return NextResponse.json(
          { message: "Tugas ini sudah dinilai dan tidak dapat diubah." },
          { status: 400 }
        );
      }

      pengumpulanSaya.lampiran = lampiran;
      pengumpulanSaya.catatan = catatanAman;
      pengumpulanSaya.status = "DIKUMPULKAN";
      pengumpulanSaya.dikumpulkanPada = sekarang;
    } else {
      // 8. Buat pengumpulan baru
      tugas.pengumpulan.push({
        siswa: user._id,
        lampiran,
        catatan: catatanAman,
        status: "DIKUMPULKAN",
        nilai: null,
        komentarGuru: "",
        dikumpulkanPada: sekarang,
      } as any);
    }

    // 9. Simpan ke MongoDB
    await tugas.save();

    return NextResponse.json({
      message: "Tugas berhasil dikumpulkan.",
      pengumpulan: {
        status: "DIKUMPULKAN",
        lampiran,
        catatan: catatanAman,
        dikumpulkanPada: sekarang,
      },
    });

  } catch (error) {
    console.error("POST Kumpulkan Tugas Error:", error);

    return NextResponse.json(
      { message: "Gagal menyimpan pengumpulan tugas." },
      { status: 500 }
    );
  }
}
