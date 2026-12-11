
import { NextResponse } from "next/server";
import { cookies } from "next/headers";
import mongoose from "mongoose";

import { connectDB } from "@/lib/mongodb";
import { verifyGuruToken } from "@/lib/guru-session";
import User from "@/models/user";
import Kelas from "@/models/kelas";

export const runtime = "nodejs";

export async function GET() {
  try {
    await connectDB();

    // Periksa session Guru
    const cookieStore = await cookies();
    const token = cookieStore.get("guru_session")?.value;

    if (!token) {
      return NextResponse.json(
        { message: "Silakan login sebagai Guru" },
        { status: 401 }
      );
    }

    const session = verifyGuruToken(token);

    if (
      !session ||
      !mongoose.Types.ObjectId.isValid(session.id)
    ) {
      return NextResponse.json(
        { message: "Session Guru tidak valid" },
        { status: 401 }
      );
    }

    // Pastikan akun Guru masih tersedia dan aktif
    const guru = await User.findOne({
      _id: session.id,
      role: "GURU",
      status: "Aktif",
    }).select("_id");

    if (!guru) {
      return NextResponse.json(
        { message: "Akun Guru tidak ditemukan atau nonaktif" },
        { status: 403 }
      );
    }

    // Ambil kelas yang wali kelasnya adalah Guru yang login
    const kelas = await Kelas.find({
      waliKelas: guru._id,
      status: "Aktif",
    })
      .select("namaKelas tingkat status")
      .sort({ namaKelas: 1 })
      .lean();

    return NextResponse.json({
      message: "Data kelas berhasil diambil",
      total: kelas.length,
      kelas,
    });
  } catch (error) {
    console.error("GET Guru Kelas Error:", error);

    return NextResponse.json(
      { message: "Gagal mengambil data kelas Guru" },
      { status: 500 }
    );
  }
}
