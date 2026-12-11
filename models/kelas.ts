import mongoose, { Schema, Document } from "mongoose";

export interface IKelas extends Document {
  namaKelas: string;
  tingkat: string;
  waliKelas: mongoose.Types.ObjectId;
  status: "Aktif" | "Nonaktif";
}

const KelasSchema = new Schema<IKelas>(
  {
    namaKelas: {
      type: String,
      required: true,
      trim: true,
      unique: true,
    },

    tingkat: {
      type: String,
      required: true,
      trim: true,
    },

    waliKelas: {
      type: Schema.Types.ObjectId,
      ref: "User",
      required: true,
    },

    status: {
      type: String,
      enum: ["Aktif", "Nonaktif"],
      default: "Aktif",
    },
  },
  {
    timestamps: true,
  }
);

const Kelas =
  mongoose.models.Kelas ||
  mongoose.model<IKelas>("Kelas", KelasSchema);

export default Kelas;
