import mongoose from 'mongoose'

const { Schema, model } = mongoose

const jsonOptions = {
  timestamps: true,
  toJSON: {
    virtuals: false,
    transform(_doc, ret) {
      ret.id = ret._id.toString()
      delete ret._id
      delete ret.__v
      delete ret.createdAt
      delete ret.updatedAt
      return ret
    },
  },
}

/* --------------------------------- User ---------------------------------- */

const userSchema = new Schema(
  {
    googleId: { type: String, unique: true, sparse: true, index: true },
    username: {
      type: String,
      unique: true,
      sparse: true,
      trim: true,
      lowercase: true,
    },
    passwordHash: { type: String, default: '' },
    email: { type: String, default: '' },
    name: { type: String, required: true },
    picture: { type: String, default: '' },
    role: { type: String, enum: ['admin', 'staff'], default: 'admin' },
    status: { type: String, enum: ['active', 'inactive'], default: 'active' },
  },
  {
    ...jsonOptions,
    toJSON: {
      ...jsonOptions.toJSON,
      transform(_doc, ret) {
        ret.id = ret._id.toString()
        delete ret._id
        delete ret.__v
        delete ret.createdAt
        delete ret.updatedAt
        delete ret.passwordHash
        return ret
      },
    },
  },
)

export const User = model('User', userSchema)

/* -------------------------------- Student -------------------------------- */

const studentSchema = new Schema(
  {
    fullName: { type: String, required: true },
    age: { type: Number, default: 0 },
    gender: { type: String, enum: ['Male', 'Female', 'Other'], default: 'Male' },
    contactNumber: { type: String, default: '' },
    parentContact: { type: String, default: '' },
    address: { type: String, default: '' },
    program: { type: String, default: '' },
    classes: { type: [String], default: [] },
    trainingType: {
      type: String,
      enum: ['Group', 'Private', 'Online'],
      default: 'Group',
    },
    joiningDate: { type: String, default: '' },
    monthlyFee: { type: Number, default: 0 },
    status: { type: String, enum: ['active', 'inactive'], default: 'active' },
    attendanceCount: { type: Number, default: 0 },
    totalClasses: { type: Number, default: 0 },
    notes: { type: String, default: '' },
  },
  jsonOptions,
)

export const Student = model('Student', studentSchema)

/* -------------------------------- Program -------------------------------- */

const programSchema = new Schema(
  {
    name: { type: String, required: true },
    description: { type: String, default: '' },
    instructor: { type: String, default: '' },
    level: {
      type: String,
      enum: ['Beginner', 'Intermediate', 'Advanced', 'All Levels'],
      default: 'Beginner',
    },
    schedule: { type: String, default: '' },
    duration: { type: Number, default: 60 },
    fee: { type: Number, default: 0 },
    capacity: { type: Number, default: 0 },
    enrolled: { type: Number, default: 0 },
    status: { type: String, enum: ['active', 'inactive'], default: 'active' },
  },
  jsonOptions,
)

export const Program = model('Program', programSchema)

/* ------------------------------- Attendance ------------------------------ */

const attendanceSchema = new Schema(
  {
    studentId: { type: String, default: '' },
    studentName: { type: String, default: '' },
    program: { type: String, default: '' },
    date: { type: String, required: true },
    status: {
      type: String,
      enum: ['present', 'absent', 'late'],
      default: 'present',
    },
  },
  jsonOptions,
)

attendanceSchema.index({ studentId: 1, date: 1 })

export const Attendance = model('Attendance', attendanceSchema)

/* -------------------------------- Payment -------------------------------- */

const paymentSchema = new Schema(
  {
    studentId: { type: String, default: '' },
    studentName: { type: String, default: '' },
    amount: { type: Number, default: 0 },
    method: {
      type: String,
      enum: ['Cash', 'UPI', 'Card', 'Bank Transfer'],
      default: 'Cash',
    },
    date: { type: String, required: true },
    status: {
      type: String,
      enum: ['paid', 'partial', 'pending'],
      default: 'paid',
    },
    transactionId: { type: String, default: '' },
    notes: { type: String, default: '' },
    createdBy: { type: String, default: '', index: true },
    createdByName: { type: String, default: '' },
  },
  jsonOptions,
)

export const Payment = model('Payment', paymentSchema)

/* --------------------------------- Staff --------------------------------- */

const staffSchema = new Schema(
  {
    name: { type: String, required: true },
    email: { type: String, default: '' },
    phone: { type: String, default: '' },
    role: {
      type: String,
      enum: ['Admin', 'Staff', 'Instructor'],
      default: 'Staff',
    },
    status: { type: String, enum: ['active', 'inactive'], default: 'active' },
    joinedDate: { type: String, default: '' },
  },
  jsonOptions,
)

export const Staff = model('Staff', staffSchema)

/* -------------------------------- Settings ------------------------------- */

const settingsSchema = new Schema(
  {
    name: { type: String, default: 'San Vibe On Dance Studio' },
    tagline: { type: String, default: 'Feel the rhythm, live the vibe' },
    email: { type: String, default: '' },
    phone: { type: String, default: '' },
    address: { type: String, default: '' },
    currency: { type: String, default: 'INR' },
    lowAttendanceThreshold: { type: Number, default: 60 },
    lateFee: { type: Number, default: 250 },
  },
  jsonOptions,
)

export const Settings = model('Settings', settingsSchema)
