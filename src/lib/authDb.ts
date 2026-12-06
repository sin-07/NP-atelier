import crypto from 'crypto'
import { getDb } from './mongodb'

export interface PendingOtpRecord {
  email: string
  otp: string
  expiresAt: number
  name: string
  phone: string
  address: string
  pincode: string
  city: string
  state: string
}

export interface StoredUserRecord {
  email: string
  name: string
  phone: string
  address: string
  pincode: string
  city: string
  state: string
  passwordHash: string
  emailVerified: boolean
  role: 'customer' | 'admin'
  createdAt: string
}

// In-memory fallback maps if MongoDB is temporarily unavailable
const memoryOtps = new Map<string, PendingOtpRecord>()
const memoryUsers = new Map<string, StoredUserRecord>()

const PASSWORD_SYMBOLS = '!@#$%^&*'

/**
 * Generates a password starting with the user's first name,
 * followed by one random symbol from !@#$%^&* and 5 random digits.
 * Example for "Aniket Singh": "Aniket#48291"
 */
export function generateUserPassword(fullName: string): string {
  const firstWord = (fullName || '').trim().split(/\s+/)[0] || 'Atelier'
  const cleanLetters = firstWord.replace(/[^a-zA-Z]/g, '') || 'Atelier'
  const startName = cleanLetters.charAt(0).toUpperCase() + cleanLetters.slice(1)
  const symbol = PASSWORD_SYMBOLS[crypto.randomInt(0, PASSWORD_SYMBOLS.length)]
  const digits = String(crypto.randomInt(10000, 100000))
  return `${startName}${symbol}${digits}`
}

export function generateSixDigitOtp(): string {
  return String(crypto.randomInt(100000, 1000000))
}

export function hashPassword(password: string): string {
  const salt = crypto.randomBytes(16).toString('hex')
  const derived = crypto.scryptSync(password, salt, 64).toString('hex')
  return `${salt}:${derived}`
}

export function verifyPassword(password: string, storedHash: string): boolean {
  const parts = String(storedHash || '').split(':')
  if (parts.length !== 2) return false
  const [salt, keyHex] = parts
  try {
    const keyBuf = Buffer.from(keyHex, 'hex')
    const derived = crypto.scryptSync(password, salt, 64)
    if (keyBuf.length !== derived.length) return false
    return crypto.timingSafeEqual(keyBuf, derived)
  } catch {
    return false
  }
}

export async function findUserByEmail(email: string): Promise<StoredUserRecord | null> {
  const cleanEmail = email.trim().toLowerCase()
  try {
    const db = await getDb()
    const doc = await db.collection<StoredUserRecord>('users').findOne({ email: cleanEmail })
    if (doc) return doc
  } catch (err) {
    console.warn('MongoDB findUserByEmail fallback:', err)
  }
  return memoryUsers.get(cleanEmail) || null
}

export async function savePendingOtp(record: PendingOtpRecord): Promise<void> {
  const cleanEmail = record.email.trim().toLowerCase()
  const normalized: PendingOtpRecord = { ...record, email: cleanEmail }
  memoryOtps.set(cleanEmail, normalized)

  try {
    const db = await getDb()
    await db.collection('email_otps').updateOne(
      { email: cleanEmail },
      { $set: { ...normalized, updatedAt: new Date() } },
      { upsert: true }
    )
  } catch (err) {
    console.warn('MongoDB savePendingOtp fallback:', err)
  }
}

export async function verifyAndConsumeOtp(
  email: string,
  otp: string
): Promise<{ valid: true; record: PendingOtpRecord } | { valid: false; error: string }> {
  const cleanEmail = email.trim().toLowerCase()
  const cleanOtp = otp.trim()

  let record: PendingOtpRecord | null = null
  try {
    const db = await getDb()
    const doc = await db.collection<PendingOtpRecord>('email_otps').findOne({ email: cleanEmail })
    if (doc) record = doc
  } catch (err) {
    console.warn('MongoDB verifyAndConsumeOtp fallback:', err)
  }

  if (!record) {
    record = memoryOtps.get(cleanEmail) || null
  }

  if (!record) {
    return { valid: false, error: 'No pending OTP found for this email. Please request a new OTP.' }
  }

  if (Date.now() > Number(record.expiresAt)) {
    return { valid: false, error: 'OTP has expired. Please click Resend OTP.' }
  }

  if (String(record.otp) !== cleanOtp) {
    return { valid: false, error: 'Invalid OTP code. Please check your email and try again.' }
  }

  // Consume OTP once verified
  memoryOtps.delete(cleanEmail)
  try {
    const db = await getDb()
    await db.collection('email_otps').deleteOne({ email: cleanEmail })
  } catch {}

  return { valid: true, record }
}

export async function createVerifiedUser(
  record: PendingOtpRecord,
  plainPassword: string
): Promise<Omit<StoredUserRecord, 'passwordHash'>> {
  const cleanEmail = record.email.trim().toLowerCase()
  const passwordHash = hashPassword(plainPassword)
  const isAdminEmail = cleanEmail === 'npatelierindia@gmail.com'

  const userDoc: StoredUserRecord = {
    email: cleanEmail,
    name: record.name.trim(),
    phone: record.phone.trim(),
    address: record.address.trim(),
    pincode: record.pincode.trim(),
    city: record.city.trim(),
    state: record.state.trim(),
    passwordHash,
    emailVerified: true,
    role: isAdminEmail ? 'admin' : 'customer',
    createdAt: new Date().toISOString(),
  }

  memoryUsers.set(cleanEmail, userDoc)

  try {
    const db = await getDb()
    await db.collection('users').updateOne(
      { email: cleanEmail },
      { $set: userDoc },
      { upsert: true }
    )
  } catch (err) {
    console.warn('MongoDB createVerifiedUser fallback:', err)
  }

  const { passwordHash: _omit, ...safeUser } = userDoc
  return safeUser
}
