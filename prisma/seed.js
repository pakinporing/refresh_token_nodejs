// --- นี่คือไฟล์สำหรับป้อนข้อมูลตั้งต้น (Seed) ---

// 1. Import PrismaClient และ bcrypt
import { PrismaClient } from '@prisma/client';
import bcrypt from 'bcryptjs';

// 2. สร้าง instance ของ client
const prisma = new PrismaClient();

// 3. สร้างฟังก์ชัน main (async)
async function main() {
  console.log('🌱 Starting seeding process...');

  // --- 1. สร้าง Users (พร้อม Hash Password) ---
  const salt = await bcrypt.genSalt(12);

  const alicePassword = await bcrypt.hash('alice123', salt);
  const bobPassword = await bcrypt.hash('bob123', salt);
  const charliePassword = await bcrypt.hash('charlie123', salt);

  // (ใช้ deleteMany เพื่อลบข้อมูลเก่าก่อน)
  await prisma.follow.deleteMany();
  await prisma.post.deleteMany();
  await prisma.user.deleteMany();

  const alice = await prisma.user.create({
    data: {
      email: 'alice@example.com',
      password: alicePassword
    }
  });

  const bob = await prisma.user.create({
    data: {
      email: 'bob@example.com',
      password: bobPassword
    }
  });

  const charlie = await prisma.user.create({
    data: {
      email: 'charlie@example.com',
      password: charliePassword
    }
  });

  console.log('👩‍💻 Created users:', { alice, bob, charlie });

  // --- 2. สร้าง Posts (อัปเดตเป็น 100 โพสต์) ---
  const postsData = []; // สร้าง array ว่าง
  const userIds = [alice.id, bob.id, charlie.id]; // list ID ของ user

  // วน Loop 100 ครั้งเพื่อสร้าง posts
  for (let i = 1; i <= 100; i++) {
    // สุ่ม user ID จาก 3 คน
    const randomUserId = userIds[Math.floor(Math.random() * userIds.length)];

    postsData.push({
      content: `นี่คือโพสต์ที่ ${i} (จาก 100) - ${
        i % 10 === 0 ? 'โพสต์นี้เป็นโพสต์พิเศษ!' : 'เนื้อหาทดสอบ...'
      }`,
      authorId: randomUserId
    });
  }

  await prisma.post.createMany({
    data: postsData
  });

  console.log(`📝 Created ${postsData.length} posts.`);

  // --- 3. สร้าง Follows ---
  await prisma.follow.createMany({
    data: [
      { followerId: alice.id, followingId: bob.id }, // Alice ติดตาม Bob
      { followerId: bob.id, followingId: alice.id } // Bob ติดตาม Alice
      // (Charlie ไม่ได้ตามใคร และไม่มีใครตาม)
    ]
  });

  console.log('🤝 Created follow relationships.');

  console.log('✅ Seeding finished successfully!');
}

// 4. รันฟังก์ชัน main
main()
  .catch((e) => {
    // 5. ดักจับ Error
    console.error('❌ An error occurred while seeding:');
    console.error(e);
    process.exit(1);
  })
  .finally(async () => {
    // 6. (สำคัญ!) ปิดการเชื่อมต่อ DB เสมอ
    await prisma.$disconnect();
    console.log('🔌 Disconnected from database.');
  });
