
import mongoose, { Schema, models, model } from "mongoose";

const LampiranSchema = new Schema(
  {
    nama: { type: String, required: true },
    url: { type: String, required: true },
    publicId: { type: String, required: true },
    format: { type: String, default: "" },
    ukuran: { type: Number, default: 0 },
    resourceType: { type: String, default: "raw" },
  },
  { _id: false }
);

const MateriSchema = new Schema(
  {
    judul: {
      type: String,
      required: true,
      trim: true,
    },

    kategori: {
      type: String,
      enum: ["Modul", "Presentasi", "Video", "Lainnya"],
      required: true,
    },

    deskripsi: {
      type: String,
      default: "",
    },

    // Satu materi bisa dibagikan ke banyak kelas
    kelas: [
      {
        type: Schema.Types.ObjectId,
        ref: "Kelas",
        required: true,
      },
    ],

    guru: {
      type: Schema.Types.ObjectId,
      ref: "User",
      required: true,
    },

    lampiran: {
      type: LampiranSchema,
      required: true,
    },
  },
  { timestamps: true }
);

const Materi =
  models.Materi || model("Materi", MateriSchema);

export default Materi;
