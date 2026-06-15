// prisma/seed.js
// Buat 2 user awal: satu admin, satu user biasa
// Jalankan: node prisma/seed.js

const { PrismaClient } = require("@prisma/client");
const bcrypt = require("bcrypt");

const prisma = new PrismaClient();

async function main() {
  console.log("🌱 Seeding users...");

  await prisma.user.deleteMany();

  const hashedAdmin = await bcrypt.hash("admin123", 10);
  const hashedUser  = await bcrypt.hash("user123", 10);

  await prisma.user.createMany({
    data: [
      { name: "Admin Utama", email: "admin@mail.com", password: hashedAdmin, role: "admin" },
      { name: "Budi Santoso", email: "budi@mail.com",  password: hashedUser,  role: "user"  },
    ],
  });

  console.log("✅ Done! Credentials:");
  console.log("   admin@mail.com  / admin123  (role: admin)");
  console.log("   budi@mail.com   / user123   (role: user)");
}

main()
  .catch(e => { console.error(e); process.exit(1); })
  .finally(() => prisma.$disconnect());
