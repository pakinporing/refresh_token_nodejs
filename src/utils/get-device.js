import { UAParser } from 'ua-parser-js';

export function getDevice(req) {
  const ua = req.headers['user-agent'] || '';
  //   const ua =
  //     'Mozilla/5.0 (iPad; CPU OS 17_5_1 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/17.5 Mobile/15E148 Safari/604.1' ||
  //     '';

  const parser = new UAParser(ua);

  const result = parser.getResult();

  let deviceType;

  // 1. ตรวจจับ 'mobile' หรือ 'tablet' ตามปกติ
  //    (Note: iPad จริงๆ ที่ไม่ปลอมตัว จะเข้าเงื่อนไขนี้อยู่แล้ว เพราะ type คือ 'tablet')
  if (result.device.type) {
    deviceType = result.device.type; // จะได้ 'mobile' หรือ 'tablet'
  }

  // 2. ⭐️ ตรวจจับ iPad ที่ปลอมเป็น Mac ⭐️
  //    ถ้า type ไม่ใช่ (undefined) แต่ model เป็น 'Macintosh'
  //    และใน ua string มีคำว่า 'iPad'
  else if (result.device.model === 'Macintosh' && ua.includes('iPad')) {
    // ⭐️ บังคับให้เป็น 'tablet' ตามที่คุณต้องการ
    deviceType = 'tablet';
  }

  // 3. ถ้าไม่ใช่ทั้งหมด, ค่อย default เป็น 'pc'
  else {
    deviceType = 'pc';
  }

  // ตอนนี้ deviceType ของคุณจะเป็น: 'mobile', 'tablet', หรือ 'pc'
  // โดย 'tablet' จะรวมทั้ง Tablet ทั่วไป และ iPad ทุกรูปแบบครับ

  return deviceType;
}
