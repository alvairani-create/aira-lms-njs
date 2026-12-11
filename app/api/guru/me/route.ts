
import { NextResponse } from "next/server";
import { cookies } from "next/headers";
import mongoose from "mongoose";

import { connectDB } from "@/lib/mongodb";
import { verifyGuruToken } from "@/lib/guru-session";

import User from "@/models/user";
import Mapel from "@/models/mapel";

export const runtime = "nodejs";

export async function GET() {
  try {
    await connectDB();

    // 1. Ambil session Guru
    const cookieStore = await cookies();
    const token = cookieStore.get("guru_session")?.value;

    if (!token) {
      return NextResponse.json(
        { message: "Silakan login sebagai Guru" },
        { status: 401 }
      );
    }

    // 2. Verifikasi token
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

    // 3. Ambil identitas Guru dari database
    const guru = await User.findOne({
      _id: session.id,
      role: "GURU",
    })
      .select("-password")
      .populate("mapel", "kodeMapel namaMapel")
      .lean();

    if (!guru) {
      return NextResponse.json(
        { message: "Data Guru tidak ditemukan" },
        { status: 404 }
      );
    }

    // 4. Periksa status akun
    if (guru.status !== "Aktif") {
      return NextResponse.json(
        { message: "Akun Guru sedang nonaktif" },
        { status: 403 }
      );
    }

    // 5. Kirim data Guru
    return NextResponse.json({
      message: "Data Guru berhasil diambil",
      guru,
    });

  } catch (error) {
    console.error("GET Guru Profile Error:", error);

    return NextResponse.json(
      { message: "Gagal mengambil data Guru" },
      { status: 500 }
    );
  }
}
