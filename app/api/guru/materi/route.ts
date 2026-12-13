
import { NextResponse } from "next/server";
import { cookies } from "next/headers";
import mongoose from "mongoose";

import { connectDB } from "@/lib/mongodb";
import { verifyGuruToken } from "@/lib/guru-session";
import cloudinary from "@/lib/cloudinary";

import User from "@/models/user";
import Kelas from "@/models/kelas";
import Materi from "@/models/materi";

export const runtime = "nodejs";

const MAX_SIZE = 20 * 1024 * 1024;

const ALLOWED_EXTENSIONS = [
  "pdf",
  "ppt",
  "pptx",
  "doc",
  "docx",
  "zip",
  "mp4",
];

const ALLOWED_CATEGORIES = [
  "Modul",
  "Presentasi",
  "Video",
  "Lainnya",
];

// ========================================
// AUTENTIKASI GURU
// ========================================

async function getGuru() {
  const cookieStore = await cookies();
  const token = cookieStore.get("guru_session")?.value;

  if (!token) return null;

  const session = verifyGuruToken(token);

  if (
    !session ||
    !mongoose.Types.ObjectId.isValid(session.id)
  ) {
    return null;
  }

  return User.findOne({
    _id: session.id,
    role: "GURU",
    status: "Aktif",
  }).select("_id name email");
}

// ========================================
// VALIDASI KELAS TUJUAN
// ========================================

async function getKelasTujuan(kelasIds: string[]) {
  if (!Array.isArray(kelasIds) || kelasIds.length === 0) {
    return null;
  }

  const ids = [...new Set(kelasIds)];

  if (
    ids.some(
      (id) => !mongoose.Types.ObjectId.isValid(id)
    )
  ) {
    return null;
  }

  // Guru boleh memilih kelas aktif mana pun
  const kelas = await Kelas.find({
    _id: { $in: ids },
    status: "Aktif",
  });

  if (kelas.length !== ids.length) {
    return null;
  }

  return kelas;
}

// ========================================
// CLOUDINARY
// ========================================

async function uploadToCloudinary(file: File) {
  const buffer = Buffer.from(await file.arrayBuffer());

  return new Promise<any>((resolve, reject) => {
    cloudinary.uploader
      .upload_stream(
        {
          folder: "edulearn/materi",
          resource_type: "auto",
          use_filename: true,
          unique_filename: true,
        },
        (error, result) => {
          if (error || !result) {
            reject(error || new Error("Upload gagal"));
            return;
          }

          resolve(result);
        }
      )
      .end(buffer);
  });
}

async function deleteCloudinaryFile(
  publicId: string,
  resourceType: string
) {
  if (!publicId) return;

  try {
    await cloudinary.uploader.destroy(publicId, {
      resource_type: resourceType as any,
    });
  } catch (error) {
    console.error("Cloudinary delete error:", error);
  }
}

// ========================================
// VALIDASI FILE
// ========================================

function validateFile(file: File) {
  const extension =
    file.name.split(".").pop()?.toLowerCase() || "";

  if (!ALLOWED_EXTENSIONS.includes(extension)) {
    return "Format file tidak didukung";
  }

  if (file.size > MAX_SIZE) {
    return "Ukuran file maksimal 20 MB";
  }

  if (file.size === 0) {
    return "File kosong tidak dapat diunggah";
  }

  return null;
}

// ========================================
// GET: MATERI DAN SELURUH KELAS AKTIF
// ========================================

export async function GET() {
  try {
    await connectDB();

    const guru = await getGuru();

    if (!guru) {
      return NextResponse.json(
        { message: "Session Guru tidak valid" },
        { status: 401 }
      );
    }

    const kelasTersedia = await Kelas.find({
      status: "Aktif",
    })
      .select("namaKelas tingkat status")
      .sort({ namaKelas: 1 })
      .lean();

    const materi = await Materi.find({
      guru: guru._id,
    })
      .populate("kelas", "namaKelas tingkat")
      .populate("guru", "name")
      .sort({ createdAt: -1 })
      .lean();

    return NextResponse.json({
      message: "Data materi berhasil diambil",
      kelas: kelasTersedia,
      kelasTersedia,
      materi,
    });
  } catch (error) {
    console.error("GET Materi Error:", error);

    return NextResponse.json(
      { message: "Gagal mengambil data materi" },
      { status: 500 }
    );
  }
}

// ========================================
// POST: UPLOAD MATERI
// ========================================

export async function POST(request: Request) {
  try {
    await connectDB();

    const guru = await getGuru();

    if (!guru) {
      return NextResponse.json(
        { message: "Session Guru tidak valid" },
        { status: 401 }
      );
    }

    const formData = await request.formData();

    const judul = String(
      formData.get("judul") || ""
    ).trim();

    const kategori = String(
      formData.get("kategori") || ""
    );

    const deskripsi = String(
      formData.get("deskripsi") || ""
    );

    let kelasIds: string[] = [];

    try {
      const rawKelas = formData.get("kelasIds");

      if (rawKelas) {
        kelasIds = JSON.parse(String(rawKelas));
      } else {
        const kelasId = String(
          formData.get("kelasId") || ""
        );

        if (kelasId) {
          kelasIds = [kelasId];
        }
      }
    } catch {
      return NextResponse.json(
        { message: "Data kelas tidak valid" },
        { status: 400 }
      );
    }

    const file = formData.get("file");

    if (
      !judul ||
      !Array.isArray(kelasIds) ||
      kelasIds.length === 0 ||
      !(file instanceof File)
    ) {
      return NextResponse.json(
        {
          message:
            "Judul, kelas tujuan, dan file wajib diisi",
        },
        { status: 400 }
      );
    }

    if (!ALLOWED_CATEGORIES.includes(kategori)) {
      return NextResponse.json(
        { message: "Kategori tidak valid" },
        { status: 400 }
      );
    }

    const kelas = await getKelasTujuan(kelasIds);

    if (!kelas) {
      return NextResponse.json(
        {
          message:
            "Salah satu kelas tujuan tidak ditemukan atau nonaktif",
        },
        { status: 400 }
      );
    }

    const fileError = validateFile(file);

    if (fileError) {
      return NextResponse.json(
        { message: fileError },
        { status: 400 }
      );
    }

    const uploaded = await uploadToCloudinary(file);

    try {
      const materi = await Materi.create({
        judul,
        kategori,
        deskripsi,
        kelas: kelas.map((item) => item._id),
        guru: guru._id,
        lampiran: {
          nama: file.name,
          url: uploaded.secure_url,
          publicId: uploaded.public_id,
          format:
            uploaded.format ||
            file.name.split(".").pop(),
          ukuran: file.size,
          resourceType: uploaded.resource_type,
        },
      });

      return NextResponse.json(
        {
          message: "Materi berhasil diunggah",
          materi,
        },
        { status: 201 }
      );
    } catch (error) {
      await deleteCloudinaryFile(
        uploaded.public_id,
        uploaded.resource_type
      );

      throw error;
    }
  } catch (error) {
    console.error("POST Materi Error:", error);

    return NextResponse.json(
      { message: "Gagal mengunggah materi" },
      { status: 500 }
    );
  }
}

// ========================================
// PATCH: EDIT MATERI
// ========================================

export async function PATCH(request: Request) {
  try {
    await connectDB();

    const guru = await getGuru();

    if (!guru) {
      return NextResponse.json(
        { message: "Session Guru tidak valid" },
        { status: 401 }
      );
    }

    const formData = await request.formData();

    const id = String(formData.get("id") || "");

    const judul = String(
      formData.get("judul") || ""
    ).trim();

    const kategori = String(
      formData.get("kategori") || ""
    );

    const deskripsi = String(
      formData.get("deskripsi") || ""
    );

    let kelasIds: string[] = [];

    try {
      const rawKelas = formData.get("kelasIds");

      if (rawKelas) {
        kelasIds = JSON.parse(String(rawKelas));
      } else {
        const kelasId = String(
          formData.get("kelasId") || ""
        );

        if (kelasId) {
          kelasIds = [kelasId];
        }
      }
    } catch {
      return NextResponse.json(
        { message: "Data kelas tidak valid" },
        { status: 400 }
      );
    }

    const file = formData.get("file");

    if (
      !mongoose.Types.ObjectId.isValid(id) ||
      !judul ||
      !ALLOWED_CATEGORIES.includes(kategori) ||
      !Array.isArray(kelasIds) ||
      kelasIds.length === 0
    ) {
      return NextResponse.json(
        { message: "Data materi tidak valid" },
        { status: 400 }
      );
    }

    const materi = await Materi.findOne({
      _id: id,
      guru: guru._id,
    });

    if (!materi) {
      return NextResponse.json(
        { message: "Materi tidak ditemukan" },
        { status: 404 }
      );
    }

    const kelas = await getKelasTujuan(kelasIds);

    if (!kelas) {
      return NextResponse.json(
        { message: "Kelas tujuan tidak valid" },
        { status: 400 }
      );
    }

    materi.judul = judul;
    materi.kategori = kategori;
    materi.deskripsi = deskripsi;
    materi.kelas = kelas.map((item) => item._id);

    if (file instanceof File && file.size > 0) {
      const fileError = validateFile(file);

      if (fileError) {
        return NextResponse.json(
          { message: fileError },
          { status: 400 }
        );
      }

      const uploaded = await uploadToCloudinary(file);

      const oldPublicId = materi.lampiran.publicId;
      const oldResourceType = materi.lampiran.resourceType;

      materi.lampiran = {
        nama: file.name,
        url: uploaded.secure_url,
        publicId: uploaded.public_id,
        format:
          uploaded.format ||
          file.name.split(".").pop(),
        ukuran: file.size,
        resourceType: uploaded.resource_type,
      };

      await materi.save();

      await deleteCloudinaryFile(
        oldPublicId,
        oldResourceType
      );

      return NextResponse.json({
        message: "Materi berhasil diperbarui",
        materi,
      });
    }

    await materi.save();

    return NextResponse.json({
      message: "Materi berhasil diperbarui",
      materi,
    });
  } catch (error) {
    console.error("PATCH Materi Error:", error);

    return NextResponse.json(
      { message: "Gagal memperbarui materi" },
      { status: 500 }
    );
  }
}

// ========================================
// DELETE: HAPUS MATERI
// ========================================

export async function DELETE(request: Request) {
  try {
    await connectDB();

    const guru = await getGuru();

    if (!guru) {
      return NextResponse.json(
        { message: "Session Guru tidak valid" },
        { status: 401 }
      );
    }

    const body = await request.json();
    const id = body.id;

    if (!mongoose.Types.ObjectId.isValid(id)) {
      return NextResponse.json(
        { message: "ID materi tidak valid" },
        { status: 400 }
      );
    }

    const materi = await Materi.findOne({
      _id: id,
      guru: guru._id,
    });

    if (!materi) {
      return NextResponse.json(
        { message: "Materi tidak ditemukan" },
        { status: 404 }
      );
    }

    await deleteCloudinaryFile(
      materi.lampiran.publicId,
      materi.lampiran.resourceType
    );

    await materi.deleteOne();

    return NextResponse.json({
      message: "Materi berhasil dihapus",
    });
  } catch (error) {
    console.error("DELETE Materi Error:", error);

    return NextResponse.json(
      { message: "Gagal menghapus materi" },
      { status: 500 }
    );
  }
}
