Authentication API Documentationนี่คือเอกสารอธิบายการทำงานของ API สำหรับการยืนยันตัวตน (Authentication) ระบบนี้ใช้ JWT (Access Token) และ Refresh Token (UUID) เพื่อจัดการ session ของผู้ใช้งานFeatures (คุณสมบัติหลัก)Access Token (JWT): Token อายุสั้น (ในโค้ดตัวอย่างคือ 20 วินาที) สำหรับการเข้าถึงทรัพยากรRefresh Token (UUID): Token อายุยาว (ในโค้ดตัวอย่างคือ 1 นาที) ใช้สำหรับขอ Access Token ใหม่Database-Backed Tokens: Refresh Token จะถูกเก็บไว้ในฐานข้อมูล (Prisma) เพื่อความปลอดภัยHttpOnly Cookie: Refresh Token ถูกจัดเก็บใน httpOnly cookie เพื่อป้องกันการโจมตีแบบ XSSDevice Detection: ตรวจจับประเภทอุปกรณ์ (เช่น 'pc', 'mobile') โดยใช้ ua-parser-jsSingle Device Type Login: ป้องกันการ Login ซ้ำซ้อนบนอุปกรณ์ประเภทเดียวกัน (เช่น login จาก Chrome 2 browser บน PC เครื่องเดียวกัน จะถูกนับเป็น 'pc' ทั้งคู่)Environment Variables (ตัวแปรที่ต้องตั้งค่า)คุณต้องสร้างไฟล์ .env และกำหนดค่าตัวแปรเหล่านี้:# ใช้สำหรับเชื่อมต่อฐานข้อมูล
DATABASE_URL="postgresql://USER:PASSWORD@HOST:PORT/DATABASE?schema=public"

# Secret key สำหรับสร้าง JWT Access Token

ACCESS_SECRET="your_very_strong_access_token_secret"

# (แนะนำ) Port สำหรับรันเซิร์ฟเวอร์

PORT=8101
API Endpoints1. POST /auth/registerลงทะเบียนผู้ใช้งานใหม่Request Body:{
"email": "user@example.com",
"password": "password123"
}
Responses:201 Created{
"message": "user created"
}
400 Bad Request (Email นี้ถูกใช้งานแล้ว){
"error": {
"message": "Email already in use"
}
} 2. POST /auth/loginเข้าสู่ระบบเพื่อรับ Access Token และตั้งค่า Refresh TokenLogic การทำงาน:ตรวจสอบ Email และ Passwordตรวจสอบประเภทอุปกรณ์ (Device Type)สำคัญ: ตรวจสอบว่ามี Refresh Token ที่ยังไม่หมดอายุสำหรับ userId และ deviceType นี้ในระบบหรือไม่ถ้ามีอยู่แล้ว จะไม่อนุญาตให้ Login ซ้ำ (ป้องกันการมีหลาย session บนอุปกรณ์ประเภทเดียวกัน)ถ้าไม่มี จะสร้าง Access Token และ Refresh Token ใหม่Refresh Token จะถูกบันทึกลง DB และส่งกลับไปใน httpOnly cookieAccess Token จะถูกส่งกลับไปใน JSON bodyRequest Body:{
"email": "user@example.com",
"password": "password123"
}
Responses:200 OKBody:{
"accessToken": "eyJhbGciOiJIU..."
}
Cookie: refreshToken (httpOnly, secure, sameSite: 'strict')400 Bad Request (ข้อมูลไม่ครบ){
"error": {
"message": "Email and password are required"
}
}
400 Bad Request (รหัสผ่านผิด){
"error": {
"message": "Invalid credentials"
}
}
400 Bad Request (Login ซ้ำบนอุปกรณ์นี้){
"message": "You are already logged in on this device"
} 3. POST /auth/refreshขอ Access Token ใหม่โดยใช้ Refresh Token (Token Rotation)Logic การทำงาน:อ่าน refreshToken จาก cookieตรวจสอบ Token ใน DB ว่ามีอยู่จริงและยังไม่หมดอายุถ้า Token ถูกต้อง:ลบ Refresh Token เก่าออกจาก DBสร้าง Access Token ใหม่ (อายุ 20 วินาที)สร้าง Refresh Token ใหม่ (อายุ 1 นาที)บันทึก Refresh Token ใหม่ลง DBตั้งค่า Cookie refreshToken ใหม่ และส่ง Access Token ใหม่กลับไปRequest:(ไม่ต้องส่ง body) Request นี้จะอ่านจาก req.cookies.refreshTokenResponses:200 OKBody:{
"accessToken": "eyJhbGciOiJIU..."
}
Cookie: refreshToken (จะถูกตั้งค่าใหม่)401 Unauthorized (ไม่มี Token){
"message": "No refresh token provided"
}
401 Unauthorized (Token หมดอายุ){
"message": "Refresh token expired"
} 4. POST /auth/logoutออกจากระบบ (เฉพาะอุปกรณ์ปัจจุบัน)Logic การทำงาน:อ่าน refreshToken จาก cookieลบ Token นี้ออกจากฐานข้อมูลล้างค่า refreshToken ออกจาก cookie ของผู้ใช้งานRequest:(ไม่ต้องส่ง body) Request นี้จะอ่านจาก req.cookies.refreshTokenResponses:200 OK{
"message": "Logged out from this device"
}
400 Bad Request (ไม่มี Token หรือ Token ผิด){
"message": "Invalid refresh token"
}
หมายเหตุ: Token Expirationในโค้ดตัวอย่างนี้ Token ถูกตั้งค่าให้หมดอายุเร็วมากเพื่อการทดสอบ:Access Token: 20s (20 วินาที)Refresh Token: 60 \* 1000 (1 นาที)ในการใช้งานจริง คุณควรปรับค่านี้ให้นานขึ้น เช่น:Access Token: 15m (15 นาที)Refresh Token: 30d (30 วัน)
