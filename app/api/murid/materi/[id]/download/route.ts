import { NextResponse } from "next/server";
import { cookies } from "next/headers";
import mongoose from "mongoose";

import { connectDB } from "@/lib/mongodb";
import { verifyMuridToken } from "@/lib/murid-session";

import User from "@/models/user";
import Siswa from "@/models/siswa";
import Materi from "@/models/materi";

export const runtime = "nodejs";

export async function GET(
  request: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    await connectDB();

    const { id } = await params;

    if (!mongoose.Types.ObjectId.isValid(id)) {
      return NextResponse.json(
        { message: "ID materi tidak valid." },
        { status: 400 }
      );
    }

    const cookieStore = await cookies();
    const token = cookieStore.get("murid_session")?.value;

    if (!token) {
      return NextResponse.json(
        { message: "Silakan login terlebih dahulu." },
        { status: 401 }
      );
    }

    const session = await verifyMuridToken(token);

    if (!session?.id) {
      return NextResponse.json(
        { message: "Sesi login tidak valid." },
        { status: 401 }
      );
    }

    const user = await User.findOne({
      _id: session.id,
      role: "MURID",
      status: "Aktif",
    }).select("_id siswa");

    if (!user?.siswa) {
      return NextResponse.json(
        { message: "Akun siswa tidak ditemukan." },
        { status: 404 }
      );
    }

    const siswa = await Siswa.findOne({
      _id: user.siswa,
      status: "Aktif",
    }).populate("kelas", "namaKelas");

    if (!siswa?.kelas) {
      return NextResponse.json(
        { message: "Kelas siswa tidak ditemukan." },
        { status: 404 }
      );
    }

    const kelasId = (siswa.kelas as any)._id;

    // Pastikan materi memang ditujukan ke kelas siswa
    const materi = await Materi.findOne({
      _id: id,
      kelas: kelasId,
    }).lean();

    if (!materi || !materi.lampiran?.url) {
      return NextResponse.json(
        { message: "File materi tidak ditemukan." },
        { status: 404 }
      );
    }

    const fileUrl = new URL(materi.lampiran.url);

    // Hanya izinkan file dari Cloudinary
    if (
      fileUrl.protocol !== "https:" ||
      !["res.cloudinary.com"].includes(fileUrl.hostname)
    ) {
      return NextResponse.json(
        { message: "Sumber file tidak valid." },
        { status: 400 }
      );
    }

    const fileResponse = await fetch(fileUrl.toString());

    if (!fileResponse.ok) {
      return NextResponse.json(
        { message: "File gagal diambil dari penyimpanan." },
        { status: 502 }
      );
    }

    const fileBuffer = await fileResponse.arrayBuffer();

    const namaFile = materi.lampiran.nama || "materi";
    const contentType =
      fileResponse.headers.get("content-type") ||
      "application/octet-stream";

    return new NextResponse(fileBuffer, {
      status: 200,
      headers: {
        "Content-Type": contentType,
        "Content-Disposition": `attachment; filename*=UTF-8''${encodeURIComponent(
          namaFile
        )}`,
        "Cache-Control": "private, no-store",
      },
    });
  } catch (error) {
    console.error("DOWNLOAD MATERI MURID ERROR:", error);

    return NextResponse.json(
      { message: "Terjadi kesalahan saat mengunduh file." },
      { status: 500 }
    );
  }
}