
import { NextRequest, NextResponse } from "next/server";
import { cookies } from "next/headers";
import mongoose from "mongoose";

import { connectDB } from "@/lib/mongodb";
import { verifyGuruToken } from "@/lib/guru-session";

import Asesmen from "@/models/Asesmen";
import User from "@/models/user";

export const runtime = "nodejs";

type Context = {
  params: Promise<{ id: string }>;
};

async function getGuru() {
  const cookieStore = await cookies();
  const token = cookieStore.get("guru_session")?.value;

  if (!token) return null;

  try {
    const session = verifyGuruToken(token);

    if (
      !session ||
      !session.id ||
      !mongoose.Types.ObjectId.isValid(session.id)
    ) {
      return null;
    }

    return session;
  } catch {
    return null;
  }
}

const populatePengumpulan: any = {
  path: "pengumpulan.siswa",
  select: "name email siswa",
  populate: {
    path: "siswa",
    select: "nama nis kelas",
    populate: {
      path: "kelas",
      select: "namaKelas tingkat",
    },
  },
};

// GET DETAIL ASESMEN
export async function GET(
  _request: NextRequest,
  context: Context
) {
  try {
    const guru = await getGuru();

    if (!guru) {
      return NextResponse.json(
        { message: "Sesi Guru tidak valid. Silakan login kembali." },
        { status: 401 }
      );
    }

    const { id } = await context.params;

    if (!mongoose.Types.ObjectId.isValid(id)) {
      return NextResponse.json(
        { message: "ID asesmen tidak valid." },
        { status: 400 }
      );
    }

    await connectDB();

    // Pastikan model User sudah terdaftar untuk populate.
    void User;

    const asesmen = await Asesmen.findOne({
      _id: id,
      guru: guru.id,
    })
      .populate("kelas", "namaKelas tingkat")
      .populate(populatePengumpulan)
      .lean();

    if (!asesmen) {
      return NextResponse.json(
        { message: "Asesmen tidak ditemukan." },
        { status: 404 }
      );
    }

    return NextResponse.json({ asesmen });
  } catch (error) {
    console.error("GET DETAIL ASESMEN ERROR:", error);

    return NextResponse.json(
      { message: "Gagal mengambil detail asesmen." },
      { status: 500 }
    );
  }
}

// PATCH: SIMPAN PENILAIAN ESAI
export async function PATCH(
  request: NextRequest,
  context: Context
) {
  try {
    const guru = await getGuru();

    if (!guru) {
      return NextResponse.json(
        { message: "Sesi Guru tidak valid. Silakan login kembali." },
        { status: 401 }
      );
    }

    const { id } = await context.params;

    if (!mongoose.Types.ObjectId.isValid(id)) {
      return NextResponse.json(
        { message: "ID asesmen tidak valid." },
        { status: 400 }
      );
    }

    await connectDB();

    const body = await request.json();
    const { siswaId, jawaban } = body;

    if (
      !siswaId ||
      !mongoose.Types.ObjectId.isValid(siswaId) ||
      !Array.isArray(jawaban)
    ) {
      return NextResponse.json(
        { message: "Data penilaian tidak valid." },
        { status: 400 }
      );
    }

    const asesmen = await Asesmen.findOne({
      _id: id,
      guru: guru.id,
    });

    if (!asesmen) {
      return NextResponse.json(
        { message: "Asesmen tidak ditemukan." },
        { status: 404 }
      );
    }

    // siswaId yang dikirim adalah ID akun User siswa.
    const pengumpulan = asesmen.pengumpulan.find(
      (item: any) =>
        String(item.siswa) === String(siswaId)
    );

    if (!pengumpulan) {
      return NextResponse.json(
        { message: "Jawaban siswa tidak ditemukan." },
        { status: 404 }
      );
    }

    if (pengumpulan.status === "MENGERJAKAN") {
      return NextResponse.json(
        { message: "Siswa belum mengumpulkan asesmen." },
        { status: 400 }
      );
    }

    // Validasi seluruh nilai esai sebelum menyimpan.
    for (const item of jawaban) {
      const soal = asesmen.soal.find(
        (s: any) => String(s._id) === String(item.soalId)
      );

      if (!soal || soal.tipe !== "ESAI") {
        return NextResponse.json(
          { message: "Data soal esai tidak valid." },
          { status: 400 }
        );
      }

      const nilai = Number(item.nilai);

      if (
        !Number.isFinite(nilai) ||
        nilai < 0 ||
        nilai > soal.poin
      ) {
        return NextResponse.json(
          {
            message: `Nilai soal harus antara 0 sampai ${soal.poin}.`,
          },
          { status: 400 }
        );
      }

      const jawabanSiswa = pengumpulan.jawaban.find(
        (j: any) => String(j.soalId) === String(item.soalId)
      );

      if (!jawabanSiswa) {
        return NextResponse.json(
          { message: "Jawaban siswa untuk soal tersebut tidak ditemukan." },
          { status: 404 }
        );
      }
    }

    // Simpan nilai dan komentar esai.
    for (const item of jawaban) {
      const jawabanSiswa = pengumpulan.jawaban.find(
        (j: any) => String(j.soalId) === String(item.soalId)
      );

      if (!jawabanSiswa) continue;

      jawabanSiswa.nilai = Number(item.nilai);
      jawabanSiswa.komentar = String(
        item.komentar || ""
      ).trim();
    }

    // Periksa apakah seluruh soal sudah memiliki nilai.
    const semuaSudahDinilai = pengumpulan.jawaban.every(
      (item: any) => {
        const soal = asesmen.soal.find(
          (s: any) => String(s._id) === String(item.soalId)
        );

        return (
          soal?.tipe === "PILIHAN_GANDA" ||
          item.nilai !== null
        );
      }
    );

    if (semuaSudahDinilai) {
      const totalPoin = asesmen.soal.reduce(
        (total: number, soal: any) =>
          total + Number(soal.poin || 0),
        0
      );

      const totalNilai = pengumpulan.jawaban.reduce(
        (total: number, item: any) =>
          total + (Number(item.nilai) || 0),
        0
      );

      pengumpulan.nilaiAkhir =
        totalPoin > 0
          ? Math.round((totalNilai / totalPoin) * 100)
          : 0;

      pengumpulan.status = "DINILAI";
      pengumpulan.dinilaiPada = new Date();
    }

    await asesmen.save();

    return NextResponse.json({
      message: semuaSudahDinilai
        ? "Penilaian berhasil disimpan. Semua soal sudah dinilai."
        : "Penilaian berhasil disimpan. Masih ada soal yang belum dinilai.",
      status: pengumpulan.status,
      nilaiAkhir: pengumpulan.nilaiAkhir,
    });
  } catch (error) {
    console.error("PATCH PENILAIAN ASESMEN ERROR:", error);

    return NextResponse.json(
      { message: "Gagal menyimpan penilaian." },
      { status: 500 }
    );
  }
}

// DELETE: HAPUS ASESMEN
export async function DELETE(
  _request: NextRequest,
  context: Context
) {
  try {
    const guru = await getGuru();

    if (!guru) {
      return NextResponse.json(
        { message: "Sesi Guru tidak valid. Silakan login kembali." },
        { status: 401 }
      );
    }

    const { id } = await context.params;

    if (!mongoose.Types.ObjectId.isValid(id)) {
      return NextResponse.json(
        { message: "ID asesmen tidak valid." },
        { status: 400 }
      );
    }

    await connectDB();

    const asesmen = await Asesmen.findOneAndDelete({
      _id: id,
      guru: guru.id,
    });

    if (!asesmen) {
      return NextResponse.json(
        { message: "Asesmen tidak ditemukan atau bukan milik Anda." },
        { status: 404 }
      );
    }

    return NextResponse.json({
      message: "Asesmen berhasil dihapus.",
    });
  } catch (error) {
    console.error("DELETE ASESMEN ERROR:", error);

    return NextResponse.json(
      { message: "Gagal menghapus asesmen." },
      { status: 500 }
    );
  }
}
