
import mongoose, { Schema, models, model } from "mongoose";

const PilihanSchema = new Schema(
  {
    teks: { type: String, required: true, trim: true },
    benar: { type: Boolean, default: false },
  },
  { _id: false }
);

const SoalSchema = new Schema(
  {
    pertanyaan: { type: String, required: true, trim: true },
    tipe: {
      type: String,
      enum: ["PILIHAN_GANDA", "ESAI"],
      required: true,
    },
    pilihan: { type: [PilihanSchema], default: [] },
    kunciJawaban: { type: Number, default: null },
    poin: { type: Number, default: 10, min: 1 },
  },
  { _id: true }
);

const LampiranSchema = new Schema(
  {
    nama: { type: String, required: true },
    url: { type: String, required: true },
    publicId: { type: String, required: true },
    format: { type: String, default: "" },
    ukuran: { type: Number, default: 0 },
  },
  { _id: false }
);

const JawabanSchema = new Schema(
  {
    soalId: { type: Schema.Types.ObjectId, required: true },
    jawabanPilihan: { type: Number, default: null },
    jawabanEsai: { type: String, default: "" },
    nilai: { type: Number, default: null },
    komentar: { type: String, default: "" },
  },
  { _id: false }
);

const PengumpulanSchema = new Schema(
  {
    siswa: {
      type: Schema.Types.ObjectId,
      ref: "User",
      required: true,
    },
    jawaban: { type: [JawabanSchema], default: [] },
    nilaiAkhir: { type: Number, default: null },
    status: {
      type: String,
      enum: ["MENGERJAKAN", "DIKUMPULKAN", "DINILAI"],
      default: "DIKUMPULKAN",
    },
    mulaiPada: { type: Date, default: Date.now },
    dikumpulkanPada: { type: Date, default: Date.now },
    dinilaiPada: { type: Date, default: null },
  },
  { timestamps: true }
);

const AsesmenSchema = new Schema(
  {
    judul: { type: String, required: true, trim: true },
    deskripsi: { type: String, default: "" },

    kelas: {
      type: Schema.Types.ObjectId,
      ref: "Kelas",
      required: true,
    },

    guru: {
      type: Schema.Types.ObjectId,
      ref: "User",
      required: true,
    },

    durasi: { type: Number, required: true, min: 1 },
    batasWaktu: { type: Date, required: true },

    status: {
      type: String,
      enum: ["DRAF", "AKTIF", "SELESAI"],
      default: "AKTIF",
    },

    soal: { type: [SoalSchema], default: [] },

    // Lampiran file dari Cloudinary
    lampiran: {
      type: LampiranSchema,
      default: null,
    },

    pengumpulan: {
      type: [PengumpulanSchema],
      default: [],
    },
  },
  { timestamps: true }
);

export default models.Asesmen || model("Asesmen", AsesmenSchema);
