type DbError = { code?: string; message: string };

/** Menerjemahkan error database menjadi pesan yang jelas untuk pengguna. */
export function friendlyDbError(error: DbError): string {
  switch (error.code) {
    case "42501":
      return "Anda tidak memiliki izin untuk tindakan ini.";
    case "23505":
      return "Data dengan nilai tersebut sudah ada.";
    case "23503":
      return "Data terkait tidak ditemukan atau masih digunakan.";
    case "23514":
      return "Data tidak memenuhi batas yang diizinkan.";
    case "P0001":
      // Pesan dari exception yang kita tulis sendiri di trigger (sudah berbahasa Indonesia).
      return error.message;
    default:
      console.error("[db]", error.code, error.message);
      return "Terjadi kesalahan pada server. Coba lagi sebentar lagi.";
  }
}
