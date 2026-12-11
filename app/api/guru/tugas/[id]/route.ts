
import { NextResponse } from "next/server";
import { cookies } from "next/headers";
import mongoose from "mongoose";

import { connectDB } from "@/lib/mongodb";
import { verifyGuruToken } from "@/lib/guru-session";
import Tugas from "@/models/Tugas";

export const runtime = "nodejs";

async function getGuru() {
  const cookieStore = await cookies();
  const token = cookieStore.get("guru_session")?.value;

  if (!token) return null;

  const session = verifyGuruToken(token);

  if (
    !session?.id ||
    !mongoose.Types.ObjectId.isValid(session.id)
  ) {
    return null;
  }

  return session;
}

type Context = {
  params: Promise<{ id: string }>;
};

// GET DETAIL TUGAS
export async function GET(
  request: Request,
  { params }: Context
) {
  try {
    const guru = await getGuru();

    if (!guru) {
      return NextResponse.json(
        { message: "Sesi Guru tidak valid." },
        { status: 401 }
      );
    }

    const { id } = await params;

    if (!mongoose.Types.ObjectId.isValid(id)) {
      return NextResponse.json(
        { message: "ID tugas tidak valid." },
        { status: 400 }
      );
    }

    await connectDB();

    const tugas = await Tugas.findOne({
      _id: id,
      guru: guru.id,
    })
      .populate("kelas", "namaKelas tingkat")
      .populate("pengumpulan.siswa", "name email")
      .lean();

    if (!tugas) {
      return NextResponse.json(
        { message: "Tugas tidak ditemukan." },
        { status: 404 }
      );
    }

    return NextResponse.json({
      message: "Detail tugas berhasil diambil.",
      tugas,
    });
  } catch (error) {
    console.error("GET DETAIL TUGAS:", error);

    return NextResponse.json(
      { message: "Gagal mengambil detail tugas." },
      { status: 500 }
    );
  }
}

// PATCH: UBAH STATUS TUGAS
export async function PATCH(
  request: Request,
  { params }: Context
) {
  try {
    const guru = await getGuru();

    if (!guru) {
      return NextResponse.json(
        { message: "Sesi Guru tidak valid." },
        { status: 401 }
      );
    }

    const { id } = await params;

    if (!mongoose.Types.ObjectId.isValid(id)) {
      return NextResponse.json(
        { message: "ID tugas tidak valid." },
        { status: 400 }
      );
    }

    await connectDB();

    const body = await request.json();

    if (!["AKTIF", "SELESAI"].includes(body.status)) {
      return NextResponse.json(
        { message: "Status tugas tidak valid." },
        { status: 400 }
      );
    }

    const tugas = await Tugas.findOneAndUpdate(
      { _id: id, guru: guru.id },
      { $set: { status: body.status } },
      { new: true, runValidators: true }
    );

    if (!tugas) {
      return NextResponse.json(
        { message: "Tugas tidak ditemukan." },
        { status: 404 }
      );
    }

    return NextResponse.json({
      message: "Status tugas berhasil diperbarui.",
      tugas,
    });
  } catch (error) {
    console.error("PATCH TUGAS:", error);

    return NextResponse.json(
      { message: "Gagal memperbarui tugas." },
      { status: 500 }
    );
  }
}

// DELETE: HAPUS TUGAS
export async function DELETE(
  request: Request,
  { params }: Context
) {
  try {
    const guru = await getGuru();

    if (!guru) {
      return NextResponse.json(
        { message: "Sesi Guru tidak valid." },
        { status: 401 }
      );
    }

    const { id } = await params;

    if (!mongoose.Types.ObjectId.isValid(id)) {
      return NextResponse.json(
        { message: "ID tugas tidak valid." },
        { status: 400 }
      );
    }

    await connectDB();

    const tugas = await Tugas.findOneAndDelete({
      _id: id,
      guru: guru.id,
    });

    if (!tugas) {
      return NextResponse.json(
        { message: "Tugas tidak ditemukan atau bukan milik Guru ini." },
        { status: 404 }
      );
    }

    return NextResponse.json({
      message: "Tugas berhasil dihapus.",
    });
  } catch (error) {
    console.error("DELETE TUGAS:", error);

    return NextResponse.json(
      { message: "Gagal menghapus tugas." },
      { status: 500 }
    );
  }
}
