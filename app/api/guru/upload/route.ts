
import { NextResponse } from "next/server";
import { cookies } from "next/headers";
import { v2 as cloudinary } from "cloudinary";

import { verifyGuruToken } from "@/lib/guru-session";

export const runtime = "nodejs";

const ALLOWED_EXTENSIONS = [
  "pdf",
  "doc",
  "docx",
  "jpg",
  "jpeg",
  "png",
  "ppt",
  "pptx",
  "xls",
  "xlsx",
];

const ALLOWED_TYPES = [
  "application/pdf",
  "application/msword",
  "application/vnd.openxmlformats-officedocument.wordprocessingml.document",
  "image/jpeg",
  "image/png",
  "application/vnd.ms-powerpoint",
  "application/vnd.openxmlformats-officedocument.presentationml.presentation",
  "application/vnd.ms-excel",
  "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
];

const MAX_SIZE = 10 * 1024 * 1024;

export async function POST(req: Request) {
  try {
    // 1. Konfigurasi Cloudinary
    const cloudName = process.env.CLOUDINARY_CLOUD_NAME;
    const apiKey = process.env.CLOUDINARY_API_KEY;
    const apiSecret = process.env.CLOUDINARY_API_SECRET;

    if (!cloudName || !apiKey || !apiSecret) {
      return NextResponse.json(
        { message: "Konfigurasi Cloudinary belum lengkap." },
        { status: 500 }
      );
    }

    cloudinary.config({
      cloud_name: cloudName,
      api_key: apiKey,
      api_secret: apiSecret,
    });

    // 2. Validasi sesi Guru
    const cookieStore = await cookies();
    const token = cookieStore.get("guru_session")?.value;

    if (!token) {
      return NextResponse.json(
        { message: "Sesi Guru tidak ditemukan. Silakan login kembali." },
        { status: 401 }
      );
    }

    const guru = verifyGuruToken(token);

    if (!guru?.id || typeof guru.id !== "string") {
      return NextResponse.json(
        { message: "Sesi Guru tidak valid." },
        { status: 401 }
      );
    }

    // 3. Ambil file
    const formData = await req.formData();
    const file = formData.get("file");

    if (!(file instanceof File) || file.size === 0) {
      return NextResponse.json(
        { message: "Silakan pilih file terlebih dahulu." },
        { status: 400 }
      );
    }

    // 4. Validasi ekstensi dan MIME
    const extension = file.name.split(".").pop()?.toLowerCase() || "";

    if (!ALLOWED_EXTENSIONS.includes(extension)) {
      return NextResponse.json(
        {
          message:
            "Format file tidak didukung. Gunakan PDF, Word, JPG, PNG, PowerPoint, atau Excel.",
        },
        { status: 400 }
      );
    }

    if (
      file.type &&
      file.type !== "application/octet-stream" &&
      !ALLOWED_TYPES.includes(file.type)
    ) {
      return NextResponse.json(
        { message: "Tipe file tidak sesuai dengan format yang diizinkan." },
        { status: 400 }
      );
    }

    // 5. Validasi ukuran
    if (file.size > MAX_SIZE) {
      return NextResponse.json(
        { message: "Ukuran file maksimal 10 MB." },
        { status: 400 }
      );
    }

    // 6. Konversi file menjadi Buffer
    const bytes = await file.arrayBuffer();
    const buffer = Buffer.from(bytes);

    // 7. Upload ke Cloudinary
    const result = await new Promise<any>((resolve, reject) => {
      const uploadStream = cloudinary.uploader.upload_stream(
        {
          folder: "edulearn/tugas",
          resource_type: "auto",
        },
        (error, uploadedResult) => {
          if (error) {
            reject(error);
            return;
          }

          if (!uploadedResult) {
            reject(new Error("Cloudinary tidak memberikan hasil upload."));
            return;
          }

          resolve(uploadedResult);
        }
      );

      uploadStream.end(buffer);
    });

    // 8. Simpan informasi file
    return NextResponse.json(
      {
        message: "File berhasil diunggah.",
        file: {
          nama: file.name,
          url: result.secure_url,
          publicId: result.public_id,
          format: result.format || extension,
          ukuran: result.bytes || file.size,
        },
      },
      { status: 200 }
    );
  } catch (error: any) {
    console.error("UPLOAD GURU ERROR:", {
      message: error?.message,
      http_code: error?.http_code,
      name: error?.name,
    });

    return NextResponse.json(
      {
        message:
          error?.message || "Terjadi kesalahan saat mengunggah file.",
      },
      { status: 500 }
    );
  }
}
