import { NextResponse } from "next/server";
import { connectDB } from "@/lib/mongodb";
import { createMuridToken } from "@/lib/murid-session";

import User from "@/models/user";
import Siswa from "@/models/siswa";

import bcrypt from "bcryptjs";

export const runtime = "nodejs";

export async function POST(request: Request) {
  try {
    await connectDB();

    const body = await request.json();

    const username = String(
      body.username || body.nis || ""
    ).trim().toLowerCase();

    const password = String(body.password || "");

    if (!username || !password) {
      return NextResponse.json(
        { message: "NIS dan password wajib diisi" },
        { status: 400 }
      );
    }

    const user = await User.findOne({
      username,
      role: "MURID",
    });

    if (!user || !(await bcrypt.compare(password, user.password))) {
      return NextResponse.json(
        { message: "NIS atau password salah" },
        { status: 401 }
      );
    }

    if (user.status !== "Aktif") {
      return NextResponse.json(
        { message: "Akun siswa sedang nonaktif" },
        { status: 403 }
      );
    }

    const siswa = await Siswa.findById(user.siswa);

    if (!siswa || siswa.status !== "Aktif") {
      return NextResponse.json(
        { message: "Data siswa tidak aktif atau tidak ditemukan" },
        { status: 403 }
      );
    }

    const token = createMuridToken(user._id.toString());

    const response = NextResponse.json({
      message: "Login siswa berhasil",
      user: {
        id: user._id,
        siswaId: siswa._id,
        name: siswa.nama,
        username: user.username,
        role: user.role,
      },
    });

    response.cookies.set("murid_session", token, {
      httpOnly: true,
      secure: process.env.NODE_ENV === "production",
      sameSite: "lax",
      path: "/",
      maxAge: 60 * 60 * 8,
    });

    return response;
  } catch (error) {
    console.error("Murid Login Error:", error);

    return NextResponse.json(
      { message: "Terjadi kesalahan server" },
      { status: 500 }
    );
  }
}