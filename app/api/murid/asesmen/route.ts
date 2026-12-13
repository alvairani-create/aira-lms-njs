
import { NextResponse } from "next/server";
import { cookies } from "next/headers";
import mongoose from "mongoose";

import { connectDB } from "@/lib/mongodb";
import { verifyMuridToken } from "@/lib/murid-session";

import User from "@/models/user";
import Siswa from "@/models/siswa";
import Kelas from "@/models/kelas";
import Asesmen from "@/models/Asesmen";

export const runtime = "nodejs";

async function getMurid() {
  const cookieStore = await cookies();
  const token = cookieStore.get("murid_session")?.value;
  const session = token ? verifyMuridToken(token) : null;

  if (!session?.id || !mongoose.Types.ObjectId.isValid(session.id)) {
    return null;
  }

  await connectDB();

  void Kelas;

  const user = await User.findOne({
    _id: session.id,
    role: "MURID",
    status: "Aktif",
  }).select("_id siswa");

  if (!user?.siswa) return null;

  const siswa = await Siswa.findOne({
    _id: user.siswa,
    status: "Aktif",
  }).select("_id kelas nama");

  if (!siswa?.kelas) return null;

  return { user, siswa };
}

// GET: DAFTAR ASESMEN SESUAI KELAS MURID
export async function GET() {
  try {
    const murid = await getMurid();

    if (!murid) {
      return NextResponse.json(
        {
          message:
            "Sesi murid tidak valid atau data murid tidak ditemukan.",
        },
        { status: 401 }
      );
    }

    const asesmen = await Asesmen.find({
      kelas: murid.siswa.kelas,
      status: { $ne: "DRAF" },
    })
      .select(
        "judul deskripsi guru kelas durasi batasWaktu status soal pengumpulan createdAt"
      )
      .populate("guru", "name")
      .sort({ createdAt: -1 })
      .lean();

    const sekarang = new Date();

    const hasil = asesmen.map((item: any) => {
      const pengumpulan = item.pengumpulan?.find(
        (data: any) =>
          String(data.siswa) === String(murid.user._id)
      );

      const deadline = new Date(item.batasWaktu);
      const sudahLewat = deadline < sekarang;

      let statusMurid = "BELUM_DIKERJAKAN";

      if (pengumpulan) {
        statusMurid = pengumpulan.status;
      } else if (sudahLewat || item.status === "SELESAI") {
        statusMurid = "KADALUWARSA";
      }

      return {
        _id: item._id,
        judul: item.judul,
        deskripsi: item.deskripsi,
        guru: item.guru?.name || "-",
        durasi: item.durasi,
        batasWaktu: item.batasWaktu,
        status: item.status,
        jumlahSoal: item.soal?.length || 0,
        statusMurid,

        // Nilai akhir tidak dikirim ke akun murid.

        mulaiPada: pengumpulan?.mulaiPada ?? null,
        dikumpulkanPada: pengumpulan?.dikumpulkanPada ?? null,

        tersedia:
          item.status === "AKTIF" &&
          !sudahLewat &&
          !pengumpulan,
      };
    });

    return NextResponse.json({
      message: "Daftar asesmen berhasil diambil.",
      asesmen: hasil,
    });
  } catch (error) {
    console.error("GET ASESMEN MURID ERROR:", error);

    return NextResponse.json(
      { message: "Gagal mengambil daftar asesmen." },
      { status: 500 }
    );
  }
}
