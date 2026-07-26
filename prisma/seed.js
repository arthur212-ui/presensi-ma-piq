const { PrismaClient } = require('@prisma/client');
const crypto = require('crypto');

const prisma = new PrismaClient();

function hashPassword(password) {
  return crypto.pbkdf2Sync(password, 'salt_ma_piq', 1000, 64, 'sha512').toString('hex');
}

async function main() {
  console.log('Clearing database...');
  await prisma.user.deleteMany({});
  await prisma.presensiDetail.deleteMany({});
  await prisma.presensi.deleteMany({});
  await prisma.jadwal.deleteMany({});
  await prisma.siswa.deleteMany({});
  await prisma.jam.deleteMany({});
  await prisma.mapel.deleteMany({});
  await prisma.kelas.deleteMany({});
  await prisma.guru.deleteMany({});

  console.log('Seeding Guru...');
  const guru1 = await prisma.guru.create({
    data: { id: 'g-1', nama: 'Ustadz Ahmad, S.Pd.', nip: '19800101', email: 'ahmad@mapiq.sch.id' }
  });
  const guru2 = await prisma.guru.create({
    data: { id: 'g-2', nama: 'Ustadzah Fatimah, S.Pd.', nip: '19850202', email: 'fatimah@mapiq.sch.id' }
  });
  const guru3 = await prisma.guru.create({
    data: { id: 'g-3', nama: 'Ustadz Yusuf, M.Pd.', nip: '19900303', email: 'yusuf@mapiq.sch.id' }
  });

  console.log('Seeding Users...');
  // Admin
  await prisma.user.create({
    data: {
      username: 'admin',
      nama: 'Operator Admin',
      passwordHash: hashPassword('admin123'),
      role: 'ADMIN'
    }
  });

  // Teachers
  await prisma.user.create({
    data: {
      username: 'ahmad',
      nama: 'Ustadz Ahmad, S.Pd.',
      passwordHash: hashPassword('guru123'),
      role: 'GURU',
      guruId: guru1.id
    }
  });

  await prisma.user.create({
    data: {
      username: 'fatimah',
      nama: 'Ustadzah Fatimah, S.Pd.',
      passwordHash: hashPassword('guru123'),
      role: 'GURU',
      guruId: guru2.id
    }
  });

  await prisma.user.create({
    data: {
      username: 'yusuf',
      nama: 'Ustadz Yusuf, M.Pd.',
      passwordHash: hashPassword('guru123'),
      role: 'GURU',
      guruId: guru3.id
    }
  });

  console.log('Seeding Kelas...');
  const kelasXA = await prisma.kelas.create({ data: { id: 'k-1', nama: 'X-A' } });
  const kelasXB = await prisma.kelas.create({ data: { id: 'k-2', nama: 'X-B' } });
  const kelasXIA = await prisma.kelas.create({ data: { id: 'k-3', nama: 'XI-A' } });
  const kelasXII = await prisma.kelas.create({ data: { id: 'k-4', nama: 'XII' } });

  console.log('Seeding Mapel...');
  const mapelAQH = await prisma.mapel.create({ data: { id: 'm-1', nama: 'Alquran Hadis' } });
  const mapelFKH = await prisma.mapel.create({ data: { id: 'm-2', nama: 'Fikih' } });
  const mapelAAK = await prisma.mapel.create({ data: { id: 'm-3', nama: 'Akidah Akhlak' } });
  const mapelSKI = await prisma.mapel.create({ data: { id: 'm-4', nama: 'SKI' } });
  const mapelARB = await prisma.mapel.create({ data: { id: 'm-5', nama: 'Bahasa Arab' } });
  const mapelMTK = await prisma.mapel.create({ data: { id: 'm-6', nama: 'Matematika' } });

  console.log('Seeding Jam Pelajaran...');
  const jam1 = await prisma.jam.create({ data: { jamKe: 1, waktuMulai: '07.30', waktuSelesai: '08.30' } });
  const jam2 = await prisma.jam.create({ data: { jamKe: 2, waktuMulai: '08.30', waktuSelesai: '09.30' } });
  const jam3 = await prisma.jam.create({ data: { jamKe: 3, waktuMulai: '10.00', waktuSelesai: '11.00' } });
  const jam4 = await prisma.jam.create({ data: { jamKe: 4, waktuMulai: '11.00', waktuSelesai: '12.00' } });
  const jam5 = await prisma.jam.create({ data: { jamKe: 5, waktuMulai: '12.30', waktuSelesai: '13.30' } });

  console.log('Seeding Siswa...');
  // Kelas X-A
  await prisma.siswa.create({ data: { id: 's-1', nama: 'Ahmad Fauzi', kelasId: kelasXA.id } });
  await prisma.siswa.create({ data: { id: 's-2', nama: 'Budi Santoso', kelasId: kelasXA.id } });
  await prisma.siswa.create({ data: { id: 's-3', nama: 'Citra Lestari', kelasId: kelasXA.id } });
  await prisma.siswa.create({ data: { id: 's-4', nama: 'Dian Pratama', kelasId: kelasXA.id } });
  await prisma.siswa.create({ data: { id: 's-5', nama: 'Eka Rahmawati', kelasId: kelasXA.id } });

  // Kelas X-B
  await prisma.siswa.create({ data: { id: 's-6', nama: 'Farhan Hakim', kelasId: kelasXB.id } });
  await prisma.siswa.create({ data: { id: 's-7', nama: 'Gita Cahyani', kelasId: kelasXB.id } });
  await prisma.siswa.create({ data: { id: 's-8', nama: 'Hafizh Alamsyah', kelasId: kelasXB.id } });

  // Kelas XI-A
  await prisma.siswa.create({ data: { id: 's-9', nama: 'Indah Permata', kelasId: kelasXIA.id } });
  await prisma.siswa.create({ data: { id: 's-10', nama: 'Joko Widodo', kelasId: kelasXIA.id } });

  console.log('Seeding Jadwal...');
  // Senin
  await prisma.jadwal.create({
    data: { kelasId: kelasXA.id, hari: 'Senin', jamId: jam1.id, guruId: guru1.id, mapelId: mapelAQH.id }
  });
  await prisma.jadwal.create({
    data: { kelasId: kelasXA.id, hari: 'Senin', jamId: jam2.id, guruId: guru1.id, mapelId: mapelAQH.id }
  });
  await prisma.jadwal.create({
    data: { kelasId: kelasXA.id, hari: 'Senin', jamId: jam3.id, guruId: guru3.id, mapelId: mapelFKH.id }
  });
  // X-B
  await prisma.jadwal.create({
    data: { kelasId: kelasXB.id, hari: 'Senin', jamId: jam1.id, guruId: guru2.id, mapelId: mapelARB.id }
  });
  // Selasa
  await prisma.jadwal.create({
    data: { kelasId: kelasXA.id, hari: 'Selasa', jamId: jam1.id, guruId: guru2.id, mapelId: mapelAAK.id }
  });

  console.log('Database seeding completed successfully!');
}

main()
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
