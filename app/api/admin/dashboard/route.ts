
import { NextResponse } from "next/server";
import { cookies } from "next/headers";

import { connectDB } from "@/lib/mongodb";
import { verifyAdminToken } from "@/lib/admin-session";

import User from "@/models/user";
import Kelas from "@/models/kelas";
import Siswa from "@/models/siswa";
import Mapel from "@/models/mapel";
import Aktivitas from "@/models/aktivitas";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function GET() {
  try {
    const cookieStore = await cookies();
    const token = cookieStore.get("admin_session")?.value;

    if (!token || !verifyAdminToken(token)) {
      return NextResponse.json(
        { message: "Akses ditolak. Silakan login ulang." },
        { status: 401 }
      );
    }

    await connectDB();

    // CEK DATA SEMUA AKUN ADMIN
    const cekAdmin = await User.find({ role: "ADMIN" })
      .select("_id name email username role status")
      .lean();

    console.log("=================================");
    console.log("DATA ADMIN:", cekAdmin);
    console.log("JUMLAH ADMIN:", cekAdmin.length);
    console.log("=================================");

    // HITUNG DATA DASHBOARD
    const [
      totalGuru,
      totalSiswa,
      totalKelas,
      totalAdmin,
      totalKepsek,
      totalWakakuri,
      totalMapel,
      grafik,
      aktivitas,
    ] = await Promise.all([
      User.countDocuments({ role: "GURU" }),
      Siswa.countDocuments({}),
      Kelas.countDocuments({}),
      User.countDocuments({ role: "ADMIN" }),
      User.countDocuments({ role: "KEPSEK" }),
      User.countDocuments({ role: "WAKAKURI" }),
      Mapel.countDocuments({}),

      // GRAFIK SISWA
      Siswa.aggregate([
        {
          $match: {
            createdAt: { $exists: true, $ne: null },
          },
        },
        {
          $group: {
            _id: {
              year: { $year: "$createdAt" },
              month: { $month: "$createdAt" },
            },
            total: { $sum: 1 },
          },
        },
      ]),

      // 3 AKTIVITAS TERBARU
      Aktivitas.find({})
        .sort({ createdAt: -1 })
        .limit(3)
        .select("nama tindakan deskripsi createdAt")
        .lean(),
    ]);

    // FORMAT GRAFIK 6 BULAN TERAKHIR
    const grafikSiswa = Array.from({ length: 6 }, (_, i) => {
      const date = new Date();

      date.setDate(1);
      date.setMonth(date.getMonth() - (5 - i));

      const month = date.getMonth() + 1;
      const year = date.getFullYear();

      const item = grafik.find(
        (g) => g._id.month === month && g._id.year === year
      );

      return {
        bulan: date.toLocaleDateString("id-ID", {
          month: "short",
        }),
        total: item?.total || 0,
      };
    });

    // KIRIM DATA KE DASHBOARD
    return NextResponse.json({
      statistik: {
        totalGuru,
        totalSiswa,
        totalKelas,
        totalPelajaran: totalMapel,
      },

      pengguna: {
        admin: totalAdmin,
        kepsek: totalKepsek,
        guru: totalGuru,
        wakakuri: totalWakakuri,
        murid: totalSiswa,
      },

      grafikSiswa,
      aktivitas,
    });
  } catch (error) {
    console.error("Dashboard API Error:", error);

    return NextResponse.json(
      { message: "Gagal mengambil data Dashboard" },
      { status: 500 }
    );
  }
}
