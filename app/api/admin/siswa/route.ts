import { NextResponse } from "next/server";
import { cookies } from "next/headers";
import mongoose from "mongoose";
import bcrypt from "bcryptjs";

import { connectDB } from "@/lib/mongodb";
import { verifyAdminToken } from "@/lib/admin-session";

import Siswa from "@/models/siswa";
import User from "@/models/user";
import Kelas from "@/models/kelas";
import Aktivitas from "@/models/aktivitas";

export const runtime = "nodejs";

async function checkAdmin() {
  const cookieStore = await cookies();
  const token = cookieStore.get("admin_session")?.value;
  return !!(token && verifyAdminToken(token));
}

// GET DATA SISWA
export async function GET() {
  try {
    if (!(await checkAdmin())) {
      return NextResponse.json(
        { message: "Akses ditolak" },
        { status: 401 }
      );
    }

    await connectDB();

    const [dataSiswa, dataKelas] = await Promise.all([
      Siswa.find().sort({ createdAt: -1 }).lean(),
      Kelas.find().select("namaKelas tingkat status").lean(),
    ]);

    const akunSiswa = await User.find({
      role: "MURID",
      siswa: { $in: dataSiswa.map((item) => item._id) },
    })
      .select("username siswa")
      .lean();

    const akunMap = new Map(
      akunSiswa.map((akun) => [String(akun.siswa), akun])
    );

    const siswa = dataSiswa.map((item) => {
      const kelasData = dataKelas.find(
        (k) => String(k._id) === String(item.kelas)
      );

      const akun = akunMap.get(String(item._id));

      return {
        ...item,
        kelas: kelasData?.namaKelas || "",
        username: akun?.username ?? "",
        punyaAkun: !!akun,
      };
    });

    return NextResponse.json({
      message: "Data berhasil diambil",
      siswa,
      kelas: dataKelas,
    });
  } catch (error) {
    console.error("GET Siswa Error:", error);

    return NextResponse.json(
      { message: "Gagal mengambil data siswa" },
      { status: 500 }
    );
  }
}

// POST TAMBAH SISWA DAN AKUN LOGIN
export async function POST(request: Request) {
  let siswaId: mongoose.Types.ObjectId | null = null;
  let userId: mongoose.Types.ObjectId | null = null;

  try {
    if (!(await checkAdmin())) {
      return NextResponse.json(
        { message: "Akses ditolak" },
        { status: 401 }
      );
    }

    await connectDB();

    const body = await request.json();

    const nis = String(body.nis || "").trim();
    const nama = String(body.nama || "").trim();
    const kelas = String(body.kelas || "").trim();

    // Username disimpan persis seperti yang diketik.
    const username = String(body.username ?? "");

    const password = String(body.password || "");
    const jenisKelamin = body.jenisKelamin;
    const status = body.status || "Aktif";

    if (
      !nis ||
      !nama ||
      !kelas ||
      username.length === 0 ||
      !password ||
      !jenisKelamin
    ) {
      return NextResponse.json(
        { message: "Semua data dan akun login wajib diisi" },
        { status: 400 }
      );
    }

    if (!["Laki-laki", "Perempuan"].includes(jenisKelamin)) {
      return NextResponse.json(
        { message: "Jenis kelamin tidak valid" },
        { status: 400 }
      );
    }

    if (!["Aktif", "Nonaktif"].includes(status)) {
      return NextResponse.json(
        { message: "Status tidak valid" },
        { status: 400 }
      );
    }

    const kelasData = await Kelas.findOne({ namaKelas: kelas });

    if (!kelasData) {
      return NextResponse.json(
        { message: "Kelas tidak ditemukan" },
        { status: 404 }
      );
    }

    // Email internal dibuat otomatis dan tidak bergantung pada username.
    const email = `${new mongoose.Types.ObjectId()}@murid.edulearn.local`;

    const [existingSiswa, existingUser] = await Promise.all([
      Siswa.findOne({ nis }),
      User.findOne({ username }),
    ]);

    if (existingSiswa) {
      return NextResponse.json(
        { message: "NIS sudah digunakan" },
        { status: 409 }
      );
    }

    if (existingUser) {
      return NextResponse.json(
        { message: "Username sudah digunakan akun lain" },
        { status: 409 }
      );
    }

    const hashedPassword = await bcrypt.hash(password, 10);

    const newSiswa = await Siswa.create({
      nis,
      nama,
      kelas: kelasData._id,
      jenisKelamin,
      status,
    });

    siswaId = newSiswa._id;

    const newUser = await User.create({
      name: nama,
      username,
      email,
      password: hashedPassword,
      role: "MURID",
      siswa: newSiswa._id,
      status,
    });

    userId = newUser._id;

    newSiswa.akun = newUser._id;
    await newSiswa.save();

    await Aktivitas.create({
      nama: "Manajemen Siswa",
      tindakan: "Tambah",
      deskripsi: `Admin menambahkan siswa ${nama} ke kelas ${kelasData.namaKelas}.`,
    });

    return NextResponse.json(
      {
        message: "Siswa dan akun login berhasil dibuat",
        siswa: {
          ...newSiswa.toObject(),
          kelas: kelasData.namaKelas,
          username,
          punyaAkun: true,
        },
      },
      { status: 201 }
    );
  } catch (error: unknown) {
    console.error("POST Siswa Error:", error);

    if (userId) {
      await User.findByIdAndDelete(userId).catch(() => null);
    }

    if (siswaId) {
      await Siswa.findByIdAndDelete(siswaId).catch(() => null);
    }

    if (
      typeof error === "object" &&
      error !== null &&
      "code" in error &&
      error.code === 11000
    ) {
      return NextResponse.json(
        { message: "NIS atau username sudah digunakan" },
        { status: 409 }
      );
    }

    if (error instanceof mongoose.Error.ValidationError) {
      return NextResponse.json(
        {
          message: "Data siswa tidak valid",
          errors: error.message,
        },
        { status: 400 }
      );
    }

    return NextResponse.json(
      { message: "Gagal menambahkan siswa dan akun login" },
      { status: 500 }
    );
  }
}