
import { NextResponse } from "next/server";
import { connectDB } from "@/lib/mongodb";
import { createGuruToken } from "@/lib/guru-session";
import User from "@/models/user";
import bcrypt from "bcryptjs";

export const runtime = "nodejs";

export async function POST(request: Request) {
  try {
    await connectDB();

    const body = await request.json();

    // Ambil username tanpa mengubah huruf besar, kecil, atau spasi
    const username = String(body.username ?? "");
    const password = String(body.password ?? "");

    if (!username || !password) {
      return NextResponse.json(
        { message: "Username dan password wajib diisi" },
        { status: 400 }
      );
    }

    // Cari akun Guru berdasarkan username
    const user = await User.findOne({
      username,
      role: "GURU",
    });

    if (!user || !(await bcrypt.compare(password, user.password))) {
      return NextResponse.json(
        { message: "Username atau password salah" },
        { status: 401 }
      );
    }

    if (user.status !== "Aktif") {
      return NextResponse.json(
        { message: "Akun Guru sedang nonaktif" },
        { status: 403 }
      );
    }

    // Buat session Guru
    const token = createGuruToken(user._id.toString());

    const response = NextResponse.json({
      message: "Login Guru berhasil",
      user: {
        id: user._id,
        name: user.name,
        username: user.username,
        role: user.role,
      },
    });

    response.cookies.set("guru_session", token, {
      httpOnly: true,
      secure: process.env.NODE_ENV === "production",
      sameSite: "lax",
      path: "/",
      maxAge: 60 * 60 * 8,
    });

    return response;
  } catch (error) {
    console.error("Guru Login Error:", error);

    return NextResponse.json(
      { message: "Terjadi kesalahan server" },
      { status: 500 }
    );
  }
}
