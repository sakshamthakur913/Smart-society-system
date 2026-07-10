import { NextRequest } from 'next/server'
import { getAuthUser, successResponse, unauthorizedResponse, errorResponse } from '@/lib/auth-middleware'
import { writeFile, mkdir } from 'fs/promises'
import path from 'path'
import { randomUUID } from 'crypto'

export async function POST(req: NextRequest) {
  const authUser = await getAuthUser(req)
  if (!authUser) return unauthorizedResponse()

  try {
    const formData = await req.formData()
    const file = formData.get('file') as File | null

    if (!file) return errorResponse('No file uploaded', 400)

    // Validate file type
    const allowedTypes = ['image/jpeg', 'image/png', 'image/webp', 'image/gif']
    if (!allowedTypes.includes(file.type)) {
      return errorResponse('Invalid file type. Allowed: JPEG, PNG, WebP, GIF', 400)
    }

    // 5MB limit
    if (file.size > 5 * 1024 * 1024) {
      return errorResponse('File too large. Max size: 5MB', 400)
    }

    const bytes = await file.arrayBuffer()
    const buffer = Buffer.from(bytes)

    // Generate unique filename
    const ext = file.name.split('.').pop() || 'jpg'
    const filename = `${randomUUID()}.${ext}`
    const uploadDir = path.join(process.cwd(), 'public', 'uploads')
    await mkdir(uploadDir, { recursive: true })
    const filepath = path.join(uploadDir, filename)
    await writeFile(filepath, buffer)

    const publicUrl = `/uploads/${filename}`

    return successResponse({ url: publicUrl, filename, originalName: file.name }, 201)
  } catch (err) {
    console.error('Upload error:', err)
    return errorResponse('Upload failed', 500)
  }
}
