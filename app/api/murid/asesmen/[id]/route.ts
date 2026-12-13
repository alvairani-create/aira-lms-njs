
import { NextRequest, NextResponse } from "next/server";
import { cookies } from "next/headers";
import mongoose from "mongoose";

import { connectDB } from "@/lib/mongodb";
import { verifyMuridToken } from "@/lib/murid-session";

import User from "@/models/user";
import Siswa from "@/models/siswa";
import Kelas from "@/models/kelas";
import Asesmen from "@/models/Asesmen";

export const runtime = "nodejs";

type Context = {
  params: Promise<{ id: string }>;
};

async function getMurid() {
  const cookieStore = await cookies();
  const token = cookieStore.get("murid_session")?.value;
  const session = token ? verifyMuridToken(token) : null;

  if (!session?.id || !mongoose.Types.ObjectId.isValid(session.id)) {
    return null;
  }

  await connectDB();
  void Kelas;

  const user = await User.findOne({
    _id: session.id,
    role: "MURID",
    status: "Aktif",
  }).select("_id siswa");

  if (!user?.siswa) return null;

  const siswa = await Siswa.findOne({
    _id: user.siswa,
    status: "Aktif",
  }).select("_id kelas");

  if (!siswa?.kelas) return null;

  return { user, siswa };
}

function errorResponse(message: string, status = 400) {
  return NextResponse.json({ message }, { status });
}

// GET: DETAIL ASESMEN
export async function GET(
  _request: NextRequest,
  context: Context
) {
  try {
    const murid = await getMurid();

    if (!murid) {
      return errorResponse("Sesi murid tidak valid. Silakan login kembali.", 401);
    }

    const { id } = await context.params;

    if (!mongoose.Types.ObjectId.isValid(id)) {
      return errorResponse("ID asesmen tidak valid.");
    }

    const asesmen = await Asesmen.findOne({
      _id: id,
      kelas: murid.siswa.kelas,
      status: { $ne: "DRAF" },
    })
      .populate("guru", "name")
      .lean() as any;

    if (!asesmen) {
      return errorResponse("Asesmen tidak ditemukan.", 404);
    }

    const pengumpulan = asesmen.pengumpulan?.find(
      (item: any) =>
        String(item.siswa) === String(murid.user._id)
    );

    const sekarang = new Date();
    const deadline = new Date(asesmen.batasWaktu);

    const sedangMengerjakan =
      pengumpulan?.status === "MENGERJAKAN";

    const bolehMengerjakan =
      asesmen.status === "AKTIF" &&
      deadline >= sekarang &&
      (!pengumpulan || sedangMengerjakan);

    const soal = bolehMengerjakan
      ? asesmen.soal.map((item: any) => ({
          _id: item._id,
          pertanyaan: item.pertanyaan,
          tipe: item.tipe,
          poin: item.poin,
          pilihan: item.pilihan.map((pilihan: any) => ({
            teks: pilihan.teks,
          })),
        }))
      : [];

    return NextResponse.json({
      asesmen: {
        _id: asesmen._id,
        judul: asesmen.judul,
        deskripsi: asesmen.deskripsi,
        guru: asesmen.guru?.name || "-",
        durasi: asesmen.durasi,
        batasWaktu: asesmen.batasWaktu,
        status: asesmen.status,
        lampiran: asesmen.lampiran || null,
        jumlahSoal: asesmen.soal.length,
      },
      pengumpulan: pengumpulan
        ? {
            status: pengumpulan.status,
            nilaiAkhir: pengumpulan.nilaiAkhir,
            mulaiPada: pengumpulan.mulaiPada,
            dikumpulkanPada: pengumpulan.dikumpulkanPada,
            jawaban: sedangMengerjakan
              ? pengumpulan.jawaban.map((item: any) => ({
                  soalId: item.soalId,
                  jawabanPilihan: item.jawabanPilihan,
                  jawabanEsai: item.jawabanEsai,
                }))
              : [],
          }
        : null,
      bolehMengerjakan,
      soal,
    });
  } catch (error) {
    console.error("GET DETAIL ASESMEN MURID ERROR:", error);

    return errorResponse("Gagal mengambil detail asesmen.", 500);
  }
}

// POST: MULAI MENGERJAKAN ASESMEN
export async function POST(
  _request: NextRequest,
  context: Context
) {
  try {
    const murid = await getMurid();

    if (!murid) {
      return errorResponse("Sesi murid tidak valid. Silakan login kembali.", 401);
    }

    const { id } = await context.params;

    if (!mongoose.Types.ObjectId.isValid(id)) {
      return errorResponse("ID asesmen tidak valid.");
    }

    const asesmen = await Asesmen.findOne({
      _id: id,
      kelas: murid.siswa.kelas,
    });

    if (!asesmen) {
      return errorResponse("Asesmen tidak ditemukan.", 404);
    }

    if (asesmen.status !== "AKTIF") {
      return errorResponse("Asesmen ini sudah tidak aktif.", 400);
    }

    if (new Date(asesmen.batasWaktu) <= new Date()) {
      return errorResponse("Batas waktu asesmen sudah berakhir.", 400);
    }

    const sudahAda = asesmen.pengumpulan.find(
      (item: any) =>
        String(item.siswa) === String(murid.user._id)
    );

    if (sudahAda) {
      return errorResponse(
        sudahAda.status === "MENGERJAKAN"
          ? "Kamu sudah memulai asesmen ini. Silakan lanjutkan pengerjaan."
          : "Asesmen ini sudah pernah dikumpulkan.",
        409
      );
    }

    if (!asesmen.soal.length) {
      return errorResponse("Asesmen belum memiliki soal.");
    }

    asesmen.pengumpulan.push({
      siswa: murid.user._id,
      status: "MENGERJAKAN",
      mulaiPada: new Date(),
      dikumpulkanPada: null,
      dinilaiPada: null,
      nilaiAkhir: null,
      jawaban: asesmen.soal.map((soal: any) => ({
        soalId: soal._id,
        jawabanPilihan: null,
        jawabanEsai: "",
        nilai: null,
        komentar: "",
      })),
    } as any);

    await asesmen.save();

    return NextResponse.json({
      message: "Asesmen berhasil dimulai.",
    });
  } catch (error) {
    console.error("POST MULAI ASESMEN MURID ERROR:", error);

    return errorResponse("Gagal memulai asesmen.", 500);
  }
}

// PATCH: KUMPULKAN JAWABAN
export async function PATCH(
  request: NextRequest,
  context: Context
) {
  try {
    const murid = await getMurid();

    if (!murid) {
      return errorResponse("Sesi murid tidak valid. Silakan login kembali.", 401);
    }

    const { id } = await context.params;

    if (!mongoose.Types.ObjectId.isValid(id)) {
      return errorResponse("ID asesmen tidak valid.");
    }

    const body = await request.json();

    if (!Array.isArray(body.jawaban)) {
      return errorResponse("Format jawaban tidak valid.");
    }

    const asesmen = await Asesmen.findOne({
      _id: id,
      kelas: murid.siswa.kelas,
    });

    if (!asesmen) {
      return errorResponse("Asesmen tidak ditemukan.", 404);
    }

    const pengumpulan = asesmen.pengumpulan.find(
      (item: any) =>
        String(item.siswa) === String(murid.user._id)
    );

    if (!pengumpulan || pengumpulan.status !== "MENGERJAKAN") {
      return errorResponse("Asesmen belum dimulai atau sudah dikumpulkan.", 400);
    }

    const sekarang = new Date();
    const mulaiPada = new Date(pengumpulan.mulaiPada);
    const batasDurasi = new Date(
      mulaiPada.getTime() + asesmen.durasi * 60 * 1000
    );
    const batasWaktu = new Date(asesmen.batasWaktu);

    if (sekarang > batasWaktu || sekarang > batasDurasi) {
      return errorResponse("Waktu pengerjaan asesmen sudah habis.", 400);
    }

    const soalIds = asesmen.soal.map(
      (item: any) => String(item._id)
    );

    const jawabanIds = body.jawaban.map(
      (item: any) => String(item.soalId)
    );

    if (
      jawabanIds.length !== soalIds.length ||
      new Set(jawabanIds).size !== soalIds.length ||
      jawabanIds.some((id: string) => !soalIds.includes(id))
    ) {
      return errorResponse("Data jawaban tidak sesuai dengan soal.");
    }

    let adaEsai = false;
    let totalNilai = 0;
    let totalPoin = 0;

    for (const soal of asesmen.soal as any[]) {
      const jawabanMasuk = body.jawaban.find(
        (item: any) =>
          String(item.soalId) === String(soal._id)
      );

      const jawabanTersimpan = pengumpulan.jawaban.find(
        (item: any) =>
          String(item.soalId) === String(soal._id)
      );

      if (!jawabanTersimpan || !jawabanMasuk) {
        return errorResponse("Ada jawaban yang tidak valid.");
      }

      totalPoin += soal.poin;

      if (soal.tipe === "PILIHAN_GANDA") {
        const pilihan = jawabanMasuk.jawabanPilihan;

        if (
          pilihan !== null &&
          (!Number.isInteger(pilihan) ||
            pilihan < 0 ||
            pilihan >= soal.pilihan.length)
        ) {
          return errorResponse("Pilihan jawaban tidak valid.");
        }

        jawabanTersimpan.jawabanPilihan = pilihan;
        jawabanTersimpan.jawabanEsai = "";

        const benar =
          pilihan !== null &&
          soal.pilihan[pilihan]?.benar === true;

        jawabanTersimpan.nilai = benar ? soal.poin : 0;
        jawabanTersimpan.komentar = "";

        totalNilai += jawabanTersimpan.nilai;
      } else if (soal.tipe === "ESAI") {
        const teks = jawabanMasuk.jawabanEsai;

        if (typeof teks !== "string") {
          return errorResponse("Jawaban esai tidak valid.");
        }

        jawabanTersimpan.jawabanEsai = teks.trim();
        jawabanTersimpan.jawabanPilihan = null;
        jawabanTersimpan.nilai = null;
        adaEsai = true;
      }
    }

    pengumpulan.status = adaEsai ? "DIKUMPULKAN" : "DINILAI";
    pengumpulan.dikumpulkanPada = sekarang;

    if (adaEsai) {
      pengumpulan.nilaiAkhir = null;
      pengumpulan.dinilaiPada = null;
    } else {
      pengumpulan.nilaiAkhir =
        totalPoin > 0
          ? Math.round((totalNilai / totalPoin) * 100)
          : 0;

      pengumpulan.dinilaiPada = sekarang;
    }

    await asesmen.save();

    return NextResponse.json({
      message: "Jawaban berhasil dikumpulkan.",
      status: pengumpulan.status,
      nilaiAkhir: pengumpulan.nilaiAkhir,
    });
  } catch (error) {
    console.error("PATCH KUMPULKAN ASESMEN MURID ERROR:", error);

    return errorResponse("Gagal mengumpulkan jawaban.", 500);
  }
}
