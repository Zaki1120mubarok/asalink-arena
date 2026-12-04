import { PrismaClient } from "@prisma/client";
import bcrypt from "bcryptjs";

const prisma = new PrismaClient();

async function main() {
  const hashedPassword = await bcrypt.hash("password123", 12);

  // 1. Buat akun guru default
  const guru = await prisma.user.upsert({
    where: { email: "guru@asalink.id" },
    update: {},
    create: {
      nama: "Admin Guru ASALink",
      email: "guru@asalink.id",
      password: hashedPassword,
    },
  });

  // 2. Masukkan 3 soal awal ke tabel Question
  const count = await prisma.question.count();
  if (count === 0) {
    await prisma.question.createMany({
      data: [
        {
          mapel: "Matematika",
          bab: "Bab 3 - Barisan dan deret",
          tipe: "Pilihan ganda",
          bloom: "C3 - Menerapkan",
          kesulitan: "Sedang",
          durasi: 30,
          teks: "Jumlah 10 suku pertama deret 2 + 4 + 6 + ... adalah?",
          opsiA: "100",
          opsiB: "110",
          opsiC: "120",
          opsiD: "90",
          kunci: "B",
          pembahasan: "S10 = 10/2 × (2 × 2 + 9 × 2) = 5 × 22 = 110",
          reviewed: true,
          authorId: guru.id,
        },
        {
          mapel: "Informatika",
          bab: "Bab 2 - Algoritma & Pemrograman",
          tipe: "Pilihan ganda",
          bloom: "C4 - Menganalisis",
          kesulitan: "Sulit",
          durasi: 45,
          teks: "Manakah kompleksitas waktu terbaik untuk algoritma Binary Search pada array terurut?",
          opsiA: "O(n)",
          opsiB: "O(n log n)",
          opsiC: "O(log n)",
          opsiD: "O(1)",
          kunci: "C",
          pembahasan: "Binary Search membagi ruang pencarian menjadi dua setiap iterasi sehingga kompleksitasnya O(log n).",
          reviewed: true,
          authorId: guru.id,
        },
        {
          mapel: "Fisika",
          bab: "Bab 1 - Kinematika Gerak",
          tipe: "Pilihan ganda",
          bloom: "C5 - Mengevaluasi",
          kesulitan: "Sedang",
          durasi: 40,
          teks: "Sebuah benda bergerak lurus beraturan dengan kecepatan 15 m/s selama 8 detik. Jarak tempuhnya adalah...",
          opsiA: "90 m",
          opsiB: "105 m",
          opsiC: "120 m",
          opsiD: "135 m",
          kunci: "C",
          pembahasan: "s = v × t = 15 m/s × 8 s = 120 meter.",
          reviewed: false,
          authorId: guru.id,
        },
      ],
    });
  }

  console.log("Berhasil mengisi data awal ke database MySQL (phpMyAdmin)!");
}

main()
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });