import mongoose from 'mongoose'
import bcrypt from 'bcryptjs'
import { connectDb } from './db.js'
import {
  User,
  Student,
  Program,
  Attendance,
  Payment,
  Staff,
  Settings,
} from './models.js'
import {
  studentsSeed,
  programsSeed,
  staffSeed,
  settingsSeed,
} from './seedData.js'

const iso = (d) => d.toISOString().slice(0, 10)

async function run() {
  await connectDb()
  console.log('[seed] clearing collections...')
  // Drop users collection to reset old indexes (googleId was previously non-sparse unique)
  await User.collection.drop().catch(() => {})
  await Promise.all([
    Student.deleteMany({}),
    Program.deleteMany({}),
    Attendance.deleteMany({}),
    Payment.deleteMany({}),
    Staff.deleteMany({}),
    Settings.deleteMany({}),
  ])

  const adminHash = await bcrypt.hash('admin123', 10)
  const staffHash = await bcrypt.hash('staff123', 10)
  const [adminUser, staffUser] = await User.insertMany([
    {
      name: 'Studio Admin',
      username: 'admin',
      email: 'admin@sanvibeon.com',
      passwordHash: adminHash,
      role: 'admin',
      status: 'active',
    },
    {
      name: 'Front Desk Staff',
      username: 'staff',
      email: 'staff@sanvibeon.com',
      passwordHash: staffHash,
      role: 'staff',
      status: 'active',
    },
  ])
  console.log('[seed] created users: admin/admin123, staff/staff123')

  const students = await Student.insertMany(studentsSeed)
  const idByName = new Map(students.map((s) => [s.fullName, s._id.toString()]))
  console.log(`[seed] inserted ${students.length} students`)

  const today = new Date()
  const yesterday = new Date(today.getTime() - 86400000)
  const attendanceSeed = [
    { studentName: 'Aarav Sharma', program: 'Hip Hop', date: iso(today), status: 'present' },
    { studentName: 'Priya Nair', program: 'Bharatanatyam', date: iso(today), status: 'present' },
    { studentName: 'Rohan Verma', program: 'Contemporary', date: iso(today), status: 'late' },
    { studentName: 'Isha Patel', program: 'Ballet', date: iso(today), status: 'absent' },
    { studentName: 'Aarav Sharma', program: 'Hip Hop', date: iso(yesterday), status: 'present' },
  ].map((a) => ({ ...a, studentId: idByName.get(a.studentName) || '' }))
  await Attendance.insertMany(attendanceSeed)

  // The first two were recorded by the admin, the third by staff (so staff
  // logins still have a payment of their own to see), the last is an admin due.
  const paymentSeed = [
    { studentName: 'Aarav Sharma', amount: 2500, method: 'UPI', date: '2026-05-01', status: 'paid', transactionId: 'TXN-90210', notes: 'May month fee', createdBy: adminUser._id.toString(), createdByName: adminUser.name },
    { studentName: 'Rohan Verma', amount: 4500, method: 'Card', date: '2026-04-28', status: 'partial', transactionId: 'TXN-77421', notes: 'Paid half, balance pending', createdBy: adminUser._id.toString(), createdByName: adminUser.name },
    { studentName: 'Priya Nair', amount: 3000, method: 'Cash', date: '2026-05-02', status: 'paid', transactionId: '', notes: 'May month fee', createdBy: staffUser._id.toString(), createdByName: staffUser.name },
    { studentName: 'Isha Patel', amount: 2200, method: 'Cash', date: '2026-05-03', status: 'pending', transactionId: '', notes: 'Due this week', createdBy: adminUser._id.toString(), createdByName: adminUser.name },
  ].map((p) => ({ ...p, studentId: idByName.get(p.studentName) || '' }))
  await Payment.insertMany(paymentSeed)

  const programs = await Program.insertMany(programsSeed)
  const staff = await Staff.insertMany(staffSeed)
  await Settings.create(settingsSeed)

  console.log(
    `[seed] done: ${programs.length} programs, ${staff.length} staff, ` +
      `${attendanceSeed.length} attendance, ${paymentSeed.length} payments`,
  )

  await mongoose.disconnect()
}

run().catch(async (err) => {
  console.error('[seed] failed:', err.message)
  await mongoose.disconnect()
  process.exit(1)
})
