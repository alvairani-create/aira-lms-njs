import mongoose, { Schema, Document } from "mongoose";

export interface ISiswa extends Document {
  nis: string;
  nama: string;
  kelas: mongoose.Types.ObjectId;
  jenisKelamin: "Laki-laki" | "Perempuan";
  status: "Aktif" | "Nonaktif";
  akun?: mongoose.Types.ObjectId;
}

const SiswaSchema = new Schema<ISiswa>(
  {
    nis: {
      type: String,
      required: true,
      unique: true,
      trim: true,
    },

    nama: {
      type: String,
      required: true,
      trim: true,
    },

    kelas: {
      type: Schema.Types.ObjectId,
      ref: "Kelas",
      required: true,
    },

    jenisKelamin: {
      type: String,
      enum: ["Laki-laki", "Perempuan"],
      required: true,
    },

    status: {
      type: String,
      enum: ["Aktif", "Nonaktif"],
      default: "Aktif",
    },

    akun: {
      type: Schema.Types.ObjectId,
      ref: "User",
      default: null,
    },
  },
  {
    timestamps: true,
  }
);

const Siswa =
  mongoose.models.Siswa ||
  mongoose.model<ISiswa>("Siswa", SiswaSchema);

export default Siswa;