import bcrypt from 'bcryptjs'
import { User } from '../models/User.js'

export async function ensureDefaultAccounts() {
  const adminEmail = (process.env.ADMIN_EMAIL || 'admin@maliklifecare.com').toLowerCase()
  const adminPhone = process.env.ADMIN_PHONE || '9944825586'
  const adminPassword = process.env.ADMIN_PASSWORD || 'Admin@1234'

  const existingAdmin = await User.findOne({ role: 'admin' })
  if (!existingAdmin) {
    const conflict = await User.findOne({
      $or: [{ phone: adminPhone }, { email: adminEmail }],
    })
    if (!conflict) {
      const passwordHash = await bcrypt.hash(adminPassword, 10)
      await User.create({
        name: 'Hospital Admin',
        email: adminEmail,
        phone: adminPhone,
        passwordHash,
        role: 'admin',
        speciality: 'Administration',
      })
      console.log(`Seeded default admin account (${adminEmail} / ${adminPhone})`)
    }
  }

  const defaultDoctors = [
    {
      name: 'Dr. Ismail Malik',
      email: 'dr.ismail@maliklifecare.com',
      phone: '9000000001',
      password: process.env.DOCTOR_DEFAULT_PASSWORD || 'Doctor@1234',
      speciality: 'Orthopaedics',
    },
    {
      name: 'Dr. Z. Thasleem',
      email: 'dr.thasleem@maliklifecare.com',
      phone: '9000000002',
      password: process.env.DOCTOR_DEFAULT_PASSWORD || 'Doctor@1234',
      speciality: 'Obstetrics & Gynaecology',
    },
  ]

  for (const doc of defaultDoctors) {
    const exists = await User.findOne({
      $or: [{ phone: doc.phone }, { email: doc.email }],
    })
    if (!exists) {
      const passwordHash = await bcrypt.hash(doc.password, 10)
      await User.create({
        name: doc.name,
        email: doc.email,
        phone: doc.phone,
        passwordHash,
        role: 'doctor',
        speciality: doc.speciality,
      })
      console.log(`Seeded doctor account: ${doc.name} (${doc.email})`)
    }
  }
}
