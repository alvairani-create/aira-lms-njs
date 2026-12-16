
import mongoose, { Schema, models, model } from "mongoose";

const NilaiSchema = new Schema(
  {
    siswa: {
      type: Schema.Types.ObjectId,
      ref: "Siswa",
      required: true,
    },
    akun: {
      type: Schema.Types.ObjectId,
      ref: "User",
      required: true,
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

    tugas: {
      type: Number,
      default: null,
      min: 0,
      max: 100,
    },
    kuis: {
      type: Number,
      default: null,
      min: 0,
      max: 100,
    },
    uts: {
      type: Number,
      default: null,
      min: 0,
      max: 100,
    },
    uas: {
      type: Number,
      default: null,
      min: 0,
      max: 100,
    },
  },
  { timestamps: true }
);

NilaiSchema.index(
  { siswa: 1, kelas: 1, guru: 1 },
  { unique: true }
);

const Nilai = models.Nilai || model("Nilai", NilaiSchema);

export default Nilai;
