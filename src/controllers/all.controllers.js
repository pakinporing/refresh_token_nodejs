import { prisma } from '../configs/prisma.config.js';
import createHttpError from 'http-errors';

export const allControllers = {
  async getAllUsersPaged(req, res, next) {
    try {
      // 3. ดึง page และ limit จาก query string (ที่ส่งมาจาก ?...)
      //    เช่น /users/paged?page=2&limit=10
      //    (สำคัญ!) ค่าที่ได้จาก req.query จะเป็น "string"
      const { page, limit } = req.query;

      // 4. แปลงเป็นตัวเลข และตั้งค่า Default (ถ้า client ไม่ได้ส่งมา)
      const pageNum = parseInt(page) || 1; // ถ้าไม่ส่ง 'page', ให้เป็นหน้า 1
      const pageSize = parseInt(limit) || 10; // ถ้าไม่ส่ง 'limit', ให้ default เป็น 10 รายการ

      // 5. คำนวณ 'skip' (Offset)
      //    หน้า 1: (1 - 1) * 10 = 0 (ข้าม 0 ตัว)
      //    หน้า 2: (2 - 1) * 10 = 10 (ข้าม 10 ตัวแรก)
      const skip = (pageNum - 1) * pageSize;

      // 6. ⭐️ (ท่าโปร!) ใช้ $transaction เพื่อรัน 2 query พร้อมกัน
      //    (คำเตือน: ถ้าใช้ PlanetScale (MySQL) อาจไม่รองรับ $transaction แบบนี้ ให้แยกเป็น 2 await แทน)
      const [users, totalItems] = await prisma.$transaction([
        // Query 1: ดึงข้อมูลในหน้านั้นๆ
        prisma.user.findMany({
          skip: skip,
          take: pageSize,
          select: {
            id: true,
            email: true
            // (ใส่ field อื่นๆ ที่ต้องการ)
          },
          orderBy: {
            id: 'asc' // (แนะนำให้ sort เพื่อให้ลำดับคงที่)
          }
        }),

        // Query 2: นับจำนวนข้อมูลทั้งหมด
        prisma.user.count()
      ]);

      // 7. คำนวณจำนวนหน้าทั้งหมด
      const totalPages = Math.ceil(totalItems / pageSize);

      // 8. ส่งข้อมูลทั้งหมดกลับไป (ทั้ง "ข้อมูล" และ "ข้อมูลmeta")
      res.status(200).json({
        data: users, // ข้อมูล user ในหน้านี้
        meta: {
          totalItems: totalItems, // จำนวน user ทั้งหมด
          totalPages: totalPages, // จำนวนหน้าทั้งหมด
          currentPage: pageNum, // หน้าปัจจุบัน
          pageSize: pageSize // ขนาดของหน้า
        }
      });
    } catch (err) {
      // 9. ถ้ามีปัญหา (เช่น parseInt พัง, DB พัง)
      next(err);
    }
  }
};
