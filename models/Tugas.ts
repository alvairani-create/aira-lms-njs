
import mongoose, { Schema, models, model } from "mongoose";

const LampiranSchema = new Schema(
  {
    nama: { type: String, required: true },
    url: { type: String, required: true },
    publicId: { type: String, default: "" },
    format: { type: String, default: "" },
    ukuran: { type: Number, default: 0 },
  },
  { _id: false }
);

const PengumpulanTugasSchema = new Schema(
  {
    siswa: {
      type: Schema.Types.ObjectId,
      ref: "User",
      required: true,
    },
    lampiran: {
      type: LampiranSchema,
      default: null,
    },
    catatan: { type: String, default: "" },
    status: {
      type: String,
      enum: ["BELUM_DIKUMPULKAN", "DIKUMPULKAN", "DINILAI"],
      default: "DIKUMPULKAN",
    },
    nilai: { type: Number, default: null },
    komentarGuru: { type: String, default: "" },
    dikumpulkanPada: { type: Date, default: Date.now },
  },
  { timestamps: true }
);

const TugasSchema = new Schema(
  {
    judul: {
      type: String,
      required: true,
      trim: true,
    },
    deskripsi: {
      type: String,
      default: "",
    },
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
    batasPengumpulan: {
      type: Date,
      required: true,
    },
    lampiran: {
      type: LampiranSchema,
      default: null,
    },
    status: {
      type: String,
      enum: ["AKTIF", "SELESAI"],
      default: "AKTIF",
    },
    pengumpulan: {
      type: [PengumpulanTugasSchema],
      default: [],
    },
  },
  { timestamps: true }
);

export default models.Tugas || model("Tugas", TugasSchema);
