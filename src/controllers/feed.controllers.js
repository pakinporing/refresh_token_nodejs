import { prisma } from '../configs/prisma.config.js';
import createError from 'http-errors';

export const feedController = {
  // ----------------------------------------
  // --- แบบที่ 1: "Feed เพื่อน" (Chronological) ---
  // ----------------------------------------
  // GET /feed/following?page=1&limit=10
  async getFollowingFeed(req, res, next) {
    try {
      // (สมมติว่า authMiddleware ทำงานแล้ว และเรามี req.user.id)
      //   const currentUserId = req.user.id; // ⭐️ ID ของ User ที่ login อยู่
      const currentUserId = 1; // ⭐️ ID ของ User ที่ login อยู่

      const { page, limit } = req.query;
      const pageNum = parseInt(page) || 1;
      const pageSize = parseInt(limit) || 10;
      const skip = (pageNum - 1) * pageSize;

      // 1. หา "ID ของทุกคน" ที่เราติดตาม
      const followingRelations = await prisma.follow.findMany({
        where: { followerId: currentUserId },
        select: { followingId: true } // เอาแค่ ID ของคนที่ถูกตาม
      });
      // (ผลลัพธ์: [{ followingId: 5 }, { followingId: 12 }])

      // 2. แปลง array ให้อยู่ในรูปแบบ [5, 12]
      const followingIds = followingRelations.map((rel) => rel.followingId);

      // (ตัวเลือก) เพิ่ม ID ของตัวเองเข้าไปด้วย (เพื่อให้เห็นโพสต์ตัวเอง)
      // followingIds.push(currentUserId);

      // 3. ใช้ $transaction เพื่อดึง "โพสต์" และ "จำนวน"
      const [posts, totalItems] = await prisma.$transaction([
        // Query 1: ดึง "โพสต์"
        prisma.post.findMany({
          skip: skip,
          take: pageSize,
          where: {
            // ⭐️ (หัวใจ) เอาเฉพาะโพสต์ที่ authorId อยู่ใน list ที่เราหามา
            authorId: { in: followingIds }
          },
          orderBy: {
            createdAt: 'desc' // ⭐️ (หัวใจ) เรียงจาก "ใหม่สุด"
          },
          include: {
            author: {
              // (ตัวเลือก) ดึงข้อมูล author มาด้วย
              select: { id: true, email: true }
            }
          }
        }),

        // Query 2: นับจำนวนโพสต์ "ทั้งหมด" ที่ตรงเงื่อนไข
        prisma.post.count({
          where: {
            authorId: { in: followingIds }
          }
        })
      ]);

      const totalPages = Math.ceil(totalItems / pageSize);

      // 4. ส่งข้อมูลกลับ
      res.status(200).json({
        data: posts,
        meta: {
          totalItems,
          totalPages,
          currentPage: pageNum,
          pageSize
        }
      });
    } catch (err) {
      next(err);
    }
  },

  // ----------------------------------------
  // --- แบบที่ 3: "Feed สุ่ม" (Random Hack) ---
  // ----------------------------------------
  // GET /feed/random?limit=10
  async getRandomFeed(req, res, next) {
    try {
      // (แบบสุ่ม เราไม่สน page, เราสนแค่ 'limit')
      const { limit } = req.query;
      const pageSize = parseInt(limit) || 10;

      // 1. นับจำนวน "โพสต์ทั้งหมด" ในระบบ
      const totalItems = await prisma.post.count();

      if (totalItems === 0) {
        return res.status(200).json({ data: [], meta: {} }); // ไม่มีโพสต์
      }

      // 2. ⭐️ (หัวใจ) สุ่ม "จุดเริ่มต้น" (skip)
      //    (กันบัค: ถ้ามี 1000, max skip คือ 1000 - 10 = 990)
      const maxSkip = Math.max(0, totalItems - pageSize);
      const randomSkip = Math.floor(Math.random() * (maxSkip + 1));

      // 3. ดึงข้อมูลแบบสุ่ม (ด้วย skip ที่สุ่มมา)
      const randomPosts = await prisma.post.findMany({
        skip: randomSkip,
        take: pageSize,
        include: {
          author: {
            select: { id: true, email: true }
          }
        }
      });

      // (หมายเหตุ: ท่านี้จะได้โพสต์ที่ "อยู่ติดกัน" 10 อัน, แต่ "จุดเริ่มต้น" จะสุ่ม)
      // (ถ้าอยากได้ "สุ่มจริงๆ 10 อัน" ต้องใช้ท่า $queryRaw ซึ่งซับซ้อนกว่ามาก)

      // 4. ส่งข้อมูลกลับ
      res.status(200).json({
        data: randomPosts,
        meta: {
          note: `Showing ${pageSize} random posts (starting from item ${randomSkip})`
        }
      });
    } catch (err) {
      next(err);
    }
  }
};
