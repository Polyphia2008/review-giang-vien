import { Hono } from 'hono'
import { cors } from 'hono/cors'

type Bindings = {
  DB: D1Database
  ASSETS: Fetcher
}

type UserRow = {
  id: number
  username: string
  email: string
  password_hash: string
  full_name: string
  role: string
  student_code: string | null
  department_id: number | null
  avatar_color: string
  bio: string
  status: string
  reputation: number
  created_at: string
}

const app = new Hono<{ Bindings: Bindings }>()

app.use('/api/*', cors())

function hashPassword(raw: string): string {
  return `hash:${raw}`
}

function makeToken(): string {
  const bytes = new Uint8Array(24)
  crypto.getRandomValues(bytes)
  return Array.from(bytes, (b) => b.toString(16).padStart(2, '0')).join('')
}

function safeJsonParse<T>(val: unknown, fallback: T): T {
  if (typeof val !== 'string' || !val) return fallback
  try {
    return JSON.parse(val) as T
  } catch {
    return fallback
  }
}

async function getCurrentUser(c: any): Promise<UserRow | null> {
  const authHeader = c.req.header('Authorization') || ''
  const token = authHeader.startsWith('Bearer ') ? authHeader.slice(7).trim() : ''
  if (!token) return null
  const now = Math.floor(Date.now() / 1000)
  const session = await c.env.DB.prepare(
    `SELECT u.* FROM sessions s JOIN users u ON u.id = s.user_id WHERE s.token = ? AND s.expires_at > ?`
  )
    .bind(token, now)
    .first()
  if (!session || session.status === 'banned') return null
  return session as UserRow
}

async function recalcLecturerMetrics(db: D1Database, lecturerId: number) {
  const stats: any = await db
    .prepare(
      `SELECT 
        COUNT(*) as cnt,
        COALESCE(ROUND(AVG(overall_rating), 1), 0) as avg_rating,
        COALESCE(ROUND(AVG(teaching_quality), 1), 0) as avg_teaching,
        COALESCE(ROUND(AVG(grading_fairness), 1), 0) as avg_grading,
        COALESCE(ROUND(AVG(difficulty_level), 1), 0) as avg_difficulty,
        COALESCE(ROUND(AVG(would_take_again) * 100, 0), 100) as again_pct
      FROM reviews
      WHERE lecturer_id = ? AND status = 'approved'`
    )
    .bind(lecturerId)
    .first()

  await db
    .prepare(
      `UPDATE lecturers
       SET review_count = ?, avg_rating = ?, avg_teaching = ?, avg_grading = ?, avg_difficulty = ?, would_take_again_pct = ?
       WHERE id = ?`
    )
    .bind(
      Number(stats?.cnt || 0),
      Number(stats?.avg_rating || 0),
      Number(stats?.avg_teaching || 0),
      Number(stats?.avg_grading || 0),
      Number(stats?.avg_difficulty || 0),
      Number(stats?.again_pct ?? 100),
      lecturerId
    )
    .run()
}

function sanitizeUser(u: UserRow) {
  return {
    id: u.id,
    username: u.username,
    email: u.email,
    full_name: u.full_name,
    role: u.role,
    student_code: u.student_code,
    department_id: u.department_id,
    avatar_color: u.avatar_color,
    bio: u.bio,
    status: u.status,
    reputation: u.reputation,
    created_at: u.created_at
  }
}

app.get('/api/health', (c) => {
  return c.json({ ok: true, service: 'WusReview Hub API', vueVersion: '3.5.42' })
})

app.post('/api/auth/login', async (c) => {
  const body = await c.req.json().catch(() => ({}))
  const identifier = String(body.identifier || body.email || body.username || '').trim()
  const password = String(body.password || '')

  if (!identifier || !password) {
    return c.json({ error: 'Vui lòng nhập tài khoản/email và mật khẩu.' }, 400)
  }

  const user = (await c.env.DB.prepare(
    `SELECT * FROM users WHERE (LOWER(email) = LOWER(?) OR LOWER(username) = LOWER(?)) LIMIT 1`
  )
    .bind(identifier, identifier)
    .first()) as UserRow | null

  if (!user || user.password_hash !== hashPassword(password)) {
    return c.json({ error: 'Thông tin đăng nhập không chính xác.' }, 401)
  }

  if (user.status === 'banned') {
    return c.json({ error: 'Tài khoản này đã bị tạm khóa bởi Quản trị viên.' }, 403)
  }

  const token = makeToken()
  const expiresAt = Math.floor(Date.now() / 1000) + 60 * 60 * 24 * 14
  await c.env.DB.prepare(`INSERT INTO sessions (token, user_id, expires_at) VALUES (?, ?, ?)`)
    .bind(token, user.id, expiresAt)
    .run()

  return c.json({ token, user: sanitizeUser(user) })
})

app.post('/api/auth/register', async (c) => {
  const body = await c.req.json().catch(() => ({}))
  const fullName = String(body.full_name || '').trim()
  const username = String(body.username || '').trim().toLowerCase()
  const email = String(body.email || '').trim().toLowerCase()
  const password = String(body.password || '')
  const studentCode = String(body.student_code || '').trim().toUpperCase()
  const departmentId = body.department_id ? Number(body.department_id) : 1

  if (!fullName || !username || !email || password.length < 6) {
    return c.json({ error: 'Vui lòng điền đầy đủ thông tin (mật khẩu tối thiểu 6 ký tự).' }, 400)
  }

  const existing = await c.env.DB.prepare(
    `SELECT id FROM users WHERE LOWER(email) = ? OR LOWER(username) = ? LIMIT 1`
  )
    .bind(email, username)
    .first()

  if (existing) {
    return c.json({ error: 'Tên đăng nhập hoặc email đã được sử dụng.' }, 409)
  }

  const colors = ['#615ced', '#10b981', '#0ea5e9', '#8b5cf6', '#f59e0b', '#ec4899']
  const avatarColor = colors[Math.floor(Math.random() * colors.length)]

  const res = await c.env.DB.prepare(
    `INSERT INTO users (username, email, password_hash, full_name, role, student_code, department_id, avatar_color, bio, reputation)
     VALUES (?, ?, ?, ?, 'student', ?, ?, ?, ?, 20)`
  )
    .bind(
      username,
      email,
      hashPassword(password),
      fullName,
      studentCode || `SV${Math.floor(20230000 + Math.random() * 9999)}`,
      departmentId,
      avatarColor,
      'Thành viên cộng đồng đánh giá học thuật sinh viên.'
    )
    .run()

  const userId = Number(res.meta.last_row_id)
  const user = (await c.env.DB.prepare(`SELECT * FROM users WHERE id = ?`).bind(userId).first()) as UserRow
  const token = makeToken()
  const expiresAt = Math.floor(Date.now() / 1000) + 60 * 60 * 24 * 14
  await c.env.DB.prepare(`INSERT INTO sessions (token, user_id, expires_at) VALUES (?, ?, ?)`)
    .bind(token, userId, expiresAt)
    .run()

  return c.json({ token, user: sanitizeUser(user) })
})

app.post('/api/auth/logout', async (c) => {
  const authHeader = c.req.header('Authorization') || ''
  const token = authHeader.startsWith('Bearer ') ? authHeader.slice(7).trim() : ''
  if (token) {
    await c.env.DB.prepare(`DELETE FROM sessions WHERE token = ?`).bind(token).run()
  }
  return c.json({ ok: true })
})

app.get('/api/auth/me', async (c) => {
  const user = await getCurrentUser(c)
  if (!user) return c.json({ user: null })
  return c.json({ user: sanitizeUser(user) })
})

app.put('/api/auth/profile', async (c) => {
  const user = await getCurrentUser(c)
  if (!user) return c.json({ error: 'Vui lòng đăng nhập.' }, 401)
  const body = await c.req.json().catch(() => ({}))
  const fullName = String(body.full_name || user.full_name).trim()
  const studentCode = String(body.student_code ?? user.student_code ?? '').trim()
  const bio = String(body.bio ?? user.bio ?? '').trim()
  const departmentId = body.department_id ? Number(body.department_id) : user.department_id
  const avatarColor = String(body.avatar_color || user.avatar_color).trim()

  await c.env.DB.prepare(
    `UPDATE users SET full_name = ?, student_code = ?, bio = ?, department_id = ?, avatar_color = ? WHERE id = ?`
  )
    .bind(fullName, studentCode, bio, departmentId, avatarColor, user.id)
    .run()

  const updated = (await c.env.DB.prepare(`SELECT * FROM users WHERE id = ?`).bind(user.id).first()) as UserRow
  return c.json({ user: sanitizeUser(updated) })
})

app.get('/api/public/overview', async (c) => {
  const db = c.env.DB
  const [counts, depts, topLecturers, latestReviews, pinnedPosts, announcement] = await Promise.all([
    db
      .prepare(
        `SELECT
          (SELECT COUNT(*) FROM lecturers WHERE status = 'active') as total_lecturers,
          (SELECT COUNT(*) FROM reviews WHERE status = 'approved') as total_reviews,
          (SELECT COUNT(*) FROM courses) as total_courses,
          (SELECT COUNT(*) FROM departments) as total_departments,
          (SELECT COUNT(*) FROM forum_posts WHERE status = 'published') as total_posts,
          (SELECT COUNT(*) FROM users WHERE status = 'active') as total_users`
      )
      .first(),
    db
      .prepare(
        `SELECT d.*,
          (SELECT COUNT(*) FROM lecturers l WHERE l.department_id = d.id AND l.status = 'active') as lecturer_count,
          (SELECT COUNT(*) FROM courses co WHERE co.department_id = d.id) as course_count
        FROM departments d ORDER BY d.id ASC`
      )
      .all(),
    db
      .prepare(
        `SELECT l.*, d.name as department_name, d.short_name as department_short, d.code as department_code
         FROM lecturers l
         JOIN departments d ON d.id = l.department_id
         WHERE l.status = 'active'
         ORDER BY l.avg_rating DESC, l.review_count DESC
         LIMIT 6`
      )
      .all(),
    db
      .prepare(
        `SELECT r.*, l.full_name as lecturer_name, l.academic_title, l.avatar_color as lecturer_color,
                co.code as course_code, co.name as course_name,
                d.short_name as department_short,
                u.full_name as author_name, u.avatar_color as author_color, u.student_code
         FROM reviews r
         JOIN lecturers l ON l.id = r.lecturer_id
         JOIN courses co ON co.id = r.course_id
         JOIN departments d ON d.id = l.department_id
         JOIN users u ON u.id = r.user_id
         WHERE r.status = 'approved'
         ORDER BY r.created_at DESC
         LIMIT 6`
      )
      .all(),
    db
      .prepare(
        `SELECT p.*, u.full_name as author_name, u.avatar_color as author_color, u.role as author_role,
                d.short_name as department_short, co.code as course_code, l.full_name as lecturer_name
         FROM forum_posts p
         JOIN users u ON u.id = p.user_id
         LEFT JOIN departments d ON d.id = p.department_id
         LEFT JOIN courses co ON co.id = p.course_id
         LEFT JOIN lecturers l ON l.id = p.lecturer_id
         WHERE p.status = 'published'
         ORDER BY p.is_pinned DESC, p.created_at DESC
         LIMIT 5`
      )
      .all(),
    db.prepare(`SELECT * FROM announcements WHERE is_active = 1 ORDER BY id DESC LIMIT 1`).first()
  ])

  return c.json({
    stats: counts,
    announcement,
    departments: depts.results,
    topLecturers: topLecturers.results.map((item: any) => ({
      ...item,
      research_tags: safeJsonParse<string[]>(item.research_tags, [])
    })),
    latestReviews: latestReviews.results.map((r: any) => ({
      ...r,
      author_name: r.is_anonymous ? 'Sinh viên ẩn danh' : r.author_name,
      student_code: r.is_anonymous ? 'Ẩn danh' : r.student_code,
      tags: safeJsonParse<string[]>(r.tags, [])
    })),
    featuredPosts: pinnedPosts.results.map((p: any) => ({
      ...p,
      tags: safeJsonParse<string[]>(p.tags, [])
    }))
  })
})

app.get('/api/departments', async (c) => {
  const rows = await c.env.DB.prepare(
    `SELECT d.*,
      (SELECT COUNT(*) FROM lecturers l WHERE l.department_id = d.id AND l.status = 'active') as lecturer_count,
      (SELECT COUNT(*) FROM courses co WHERE co.department_id = d.id) as course_count,
      (SELECT COUNT(*) FROM reviews r JOIN lecturers l2 ON l2.id = r.lecturer_id WHERE l2.department_id = d.id AND r.status = 'approved') as review_count
     FROM departments d
     ORDER BY d.id ASC`
  ).all()
  return c.json({ departments: rows.results })
})

app.get('/api/courses', async (c) => {
  const departmentId = c.req.query('department_id')
  const q = (c.req.query('q') || '').trim()
  const params: any[] = []
  let where = 'WHERE 1=1'
  if (departmentId) {
    where += ' AND co.department_id = ?'
    params.push(Number(departmentId))
  }
  if (q) {
    where += ' AND (LOWER(co.name) LIKE LOWER(?) OR LOWER(co.code) LIKE LOWER(?))'
    params.push(`%${q}%`, `%${q}%`)
  }

  const rows = await c.env.DB.prepare(
    `SELECT co.*, d.name as department_name, d.short_name as department_short, d.code as department_code, d.accent_color,
      (SELECT COUNT(*) FROM lecturer_courses lc WHERE lc.course_id = co.id) as lecturer_count,
      (SELECT COUNT(*) FROM reviews r WHERE r.course_id = co.id AND r.status = 'approved') as review_count,
      COALESCE((SELECT ROUND(AVG(r2.overall_rating), 1) FROM reviews r2 WHERE r2.course_id = co.id AND r2.status = 'approved'), 0) as avg_rating
     FROM courses co
     JOIN departments d ON d.id = co.department_id
     ${where}
     ORDER BY co.department_id ASC, co.code ASC`
  )
    .bind(...params)
    .all()

  return c.json({ courses: rows.results })
})

app.get('/api/lecturers', async (c) => {
  const departmentId = c.req.query('department_id')
  const courseId = c.req.query('course_id')
  const q = (c.req.query('q') || '').trim()
  const sort = c.req.query('sort') || 'rating'
  const minRating = Number(c.req.query('min_rating') || 0)

  const params: any[] = []
  let where = `WHERE l.status = 'active'`

  if (departmentId) {
    where += ` AND l.department_id = ?`
    params.push(Number(departmentId))
  }
  if (courseId) {
    where += ` AND EXISTS (SELECT 1 FROM lecturer_courses lc WHERE lc.lecturer_id = l.id AND lc.course_id = ?)`
    params.push(Number(courseId))
  }
  if (minRating > 0) {
    where += ` AND l.avg_rating >= ?`
    params.push(minRating)
  }
  if (q) {
    where += ` AND (LOWER(l.full_name) LIKE LOWER(?) OR LOWER(l.code) LIKE LOWER(?) OR LOWER(l.research_tags) LIKE LOWER(?))`
    params.push(`%${q}%`, `%${q}%`, `%${q}%`)
  }

  let orderBy = `l.avg_rating DESC, l.review_count DESC`
  if (sort === 'reviews') orderBy = `l.review_count DESC, l.avg_rating DESC`
  else if (sort === 'easy') orderBy = `l.avg_difficulty ASC, l.avg_rating DESC`
  else if (sort === 'name') orderBy = `l.full_name ASC`

  const rows = await c.env.DB.prepare(
    `SELECT l.*, d.name as department_name, d.short_name as department_short, d.code as department_code, d.accent_color
     FROM lecturers l
     JOIN departments d ON d.id = l.department_id
     ${where}
     ORDER BY ${orderBy}`
  )
    .bind(...params)
    .all()

  const courseLinks = await c.env.DB.prepare(
    `SELECT lc.lecturer_id, co.id, co.code, co.name
     FROM lecturer_courses lc
     JOIN courses co ON co.id = lc.course_id`
  ).all()

  const courseMap = new Map<number, any[]>()
  for (const row of courseLinks.results as any[]) {
    const arr = courseMap.get(row.lecturer_id) || []
    arr.push({ id: row.id, code: row.code, name: row.name })
    courseMap.set(row.lecturer_id, arr)
  }

  return c.json({
    lecturers: rows.results.map((l: any) => ({
      ...l,
      research_tags: safeJsonParse<string[]>(l.research_tags, []),
      courses: courseMap.get(l.id) || []
    }))
  })
})

app.get('/api/lecturers/:id', async (c) => {
  const id = Number(c.req.param('id'))
  const user = await getCurrentUser(c)
  const lecturer: any = await c.env.DB.prepare(
    `SELECT l.*, d.name as department_name, d.short_name as department_short, d.code as department_code, d.accent_color
     FROM lecturers l
     JOIN departments d ON d.id = l.department_id
     WHERE l.id = ?`
  )
    .bind(id)
    .first()

  if (!lecturer) return c.json({ error: 'Không tìm thấy giảng viên.' }, 404)

  const [coursesRes, reviewsRes, distRes, relatedPostsRes] = await Promise.all([
    c.env.DB.prepare(
      `SELECT co.* FROM lecturer_courses lc JOIN courses co ON co.id = lc.course_id WHERE lc.lecturer_id = ? ORDER BY co.code ASC`
    )
      .bind(id)
      .all(),
    c.env.DB.prepare(
      `SELECT r.*, co.code as course_code, co.name as course_name,
              u.full_name as author_name, u.avatar_color as author_color, u.student_code, u.reputation
       FROM reviews r
       JOIN courses co ON co.id = r.course_id
       JOIN users u ON u.id = r.user_id
       WHERE r.lecturer_id = ? AND r.status = 'approved'
       ORDER BY r.helpful_count DESC, r.created_at DESC`
    )
      .bind(id)
      .all(),
    c.env.DB.prepare(
      `SELECT overall_rating as star, COUNT(*) as count
       FROM reviews
       WHERE lecturer_id = ? AND status = 'approved'
       GROUP BY overall_rating`
    )
      .bind(id)
      .all(),
    c.env.DB.prepare(
      `SELECT p.id, p.title, p.category, p.likes_count, p.comments_count, p.views, p.created_at
       FROM forum_posts p
       WHERE p.lecturer_id = ? AND p.status = 'published'
       ORDER BY p.created_at DESC LIMIT 5`
    )
      .bind(id)
      .all()
  ])

  let votedIds = new Set<number>()
  if (user) {
    const votes = await c.env.DB.prepare(`SELECT review_id FROM review_votes WHERE user_id = ?`).bind(user.id).all()
    votedIds = new Set((votes.results as any[]).map((v) => Number(v.review_id)))
  }

  const starCounts: Record<number, number> = { 5: 0, 4: 0, 3: 0, 2: 0, 1: 0 }
  for (const row of distRes.results as any[]) {
    starCounts[Number(row.star)] = Number(row.count)
  }

  return c.json({
    lecturer: {
      ...lecturer,
      research_tags: safeJsonParse<string[]>(lecturer.research_tags, []),
      courses: coursesRes.results
    },
    distribution: starCounts,
    relatedPosts: relatedPostsRes.results,
    reviews: reviewsRes.results.map((r: any) => ({
      ...r,
      author_name: r.is_anonymous ? 'Sinh viên ẩn danh' : r.author_name,
      student_code: r.is_anonymous ? 'Ẩn danh' : r.student_code,
      tags: safeJsonParse<string[]>(r.tags, []),
      voted: votedIds.has(r.id)
    }))
  })
})

app.post('/api/reviews', async (c) => {
  const user = await getCurrentUser(c)
  if (!user) return c.json({ error: 'Vui lòng đăng nhập để gửi đánh giá giảng viên.' }, 401)

  const body = await c.req.json().catch(() => ({}))
  const lecturerId = Number(body.lecturer_id)
  const courseId = Number(body.course_id)
  const semester = String(body.semester || 'HK1 2026-2027').trim()
  const overallRating = Math.min(5, Math.max(1, Number(body.overall_rating || 5)))
  const teachingQuality = Math.min(5, Math.max(1, Number(body.teaching_quality || 5)))
  const gradingFairness = Math.min(5, Math.max(1, Number(body.grading_fairness || 5)))
  const difficultyLevel = Math.min(5, Math.max(1, Number(body.difficulty_level || 3)))
  const wouldTakeAgain = body.would_take_again ? 1 : 0
  const attendanceMandatory = body.attendance_mandatory ? 1 : 0
  const gradeReceived = String(body.grade_received || 'A').trim()
  const title = String(body.title || '').trim()
  const pros = String(body.pros || '').trim()
  const cons = String(body.cons || '').trim()
  const advice = String(body.advice || '').trim()
  const tags = Array.isArray(body.tags) ? JSON.stringify(body.tags.slice(0, 5)) : '[]'
  const isAnonymous = body.is_anonymous ? 1 : 0

  if (!lecturerId || !courseId || !title || !pros || !cons) {
    return c.json({ error: 'Vui lòng chọn môn học và nhập đầy đủ tiêu đề, ưu điểm, lưu ý.' }, 400)
  }

  await c.env.DB.prepare(`INSERT OR IGNORE INTO lecturer_courses (lecturer_id, course_id) VALUES (?, ?)`)
    .bind(lecturerId, courseId)
    .run()

  const res = await c.env.DB.prepare(
    `INSERT INTO reviews (
      lecturer_id, course_id, user_id, semester, overall_rating, teaching_quality,
      grading_fairness, difficulty_level, would_take_again, attendance_mandatory,
      grade_received, title, pros, cons, advice, tags, is_anonymous, status
    ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 'approved')`
  )
    .bind(
      lecturerId,
      courseId,
      user.id,
      semester,
      overallRating,
      teachingQuality,
      gradingFairness,
      difficultyLevel,
      wouldTakeAgain,
      attendanceMandatory,
      gradeReceived,
      title,
      pros,
      cons,
      advice,
      tags,
      isAnonymous
    )
    .run()

  await c.env.DB.prepare(`UPDATE users SET reputation = reputation + 10 WHERE id = ?`).bind(user.id).run()
  await recalcLecturerMetrics(c.env.DB, lecturerId)

  return c.json({ ok: true, id: res.meta.last_row_id })
})

app.post('/api/reviews/:id/helpful', async (c) => {
  const user = await getCurrentUser(c)
  if (!user) return c.json({ error: 'Vui lòng đăng nhập để bình chọn hữu ích.' }, 401)
  const reviewId = Number(c.req.param('id'))

  const existing = await c.env.DB.prepare(
    `SELECT 1 FROM review_votes WHERE review_id = ? AND user_id = ?`
  )
    .bind(reviewId, user.id)
    .first()

  if (existing) {
    await c.env.DB.prepare(`DELETE FROM review_votes WHERE review_id = ? AND user_id = ?`)
      .bind(reviewId, user.id)
      .run()
    await c.env.DB.prepare(
      `UPDATE reviews SET helpful_count = MAX(0, helpful_count - 1) WHERE id = ?`
    )
      .bind(reviewId)
      .run()
    const updated: any = await c.env.DB.prepare(`SELECT helpful_count FROM reviews WHERE id = ?`).bind(reviewId).first()
    return c.json({ voted: false, helpful_count: updated?.helpful_count || 0 })
  } else {
    await c.env.DB.prepare(`INSERT INTO review_votes (review_id, user_id) VALUES (?, ?)`)
      .bind(reviewId, user.id)
      .run()
    await c.env.DB.prepare(`UPDATE reviews SET helpful_count = helpful_count + 1 WHERE id = ?`)
      .bind(reviewId)
      .run()
    const updated: any = await c.env.DB.prepare(`SELECT helpful_count FROM reviews WHERE id = ?`).bind(reviewId).first()
    return c.json({ voted: true, helpful_count: updated?.helpful_count || 0 })
  }
})

app.get('/api/forum/posts', async (c) => {
  const category = c.req.query('category')
  const departmentId = c.req.query('department_id')
  const courseId = c.req.query('course_id')
  const q = (c.req.query('q') || '').trim()
  const sort = c.req.query('sort') || 'latest'

  const params: any[] = []
  let where = `WHERE p.status = 'published'`

  if (category && category !== 'all') {
    where += ` AND p.category = ?`
    params.push(category)
  }
  if (departmentId) {
    where += ` AND p.department_id = ?`
    params.push(Number(departmentId))
  }
  if (courseId) {
    where += ` AND p.course_id = ?`
    params.push(Number(courseId))
  }
  if (q) {
    where += ` AND (LOWER(p.title) LIKE LOWER(?) OR LOWER(p.summary) LIKE LOWER(?) OR LOWER(p.tags) LIKE LOWER(?))`
    params.push(`%${q}%`, `%${q}%`, `%${q}%`)
  }

  let orderBy = `p.is_pinned DESC, p.created_at DESC`
  if (sort === 'popular') orderBy = `p.is_pinned DESC, p.likes_count DESC, p.views DESC`
  else if (sort === 'discussed') orderBy = `p.is_pinned DESC, p.comments_count DESC, p.views DESC`

  const rows = await c.env.DB.prepare(
    `SELECT p.*, u.full_name as author_name, u.username as author_username, u.avatar_color as author_color, u.role as author_role, u.reputation as author_reputation,
            d.short_name as department_short, d.code as department_code,
            co.code as course_code, co.name as course_name,
            l.full_name as lecturer_name, l.academic_title as lecturer_title
     FROM forum_posts p
     JOIN users u ON u.id = p.user_id
     LEFT JOIN departments d ON d.id = p.department_id
     LEFT JOIN courses co ON co.id = p.course_id
     LEFT JOIN lecturers l ON l.id = p.lecturer_id
     ${where}
     ORDER BY ${orderBy}`
  )
    .bind(...params)
    .all()

  return c.json({
    posts: rows.results.map((p: any) => ({
      ...p,
      tags: safeJsonParse<string[]>(p.tags, [])
    }))
  })
})

app.get('/api/forum/posts/:id', async (c) => {
  const id = Number(c.req.param('id'))
  const user = await getCurrentUser(c)

  await c.env.DB.prepare(`UPDATE forum_posts SET views = views + 1 WHERE id = ?`).bind(id).run()

  const post: any = await c.env.DB.prepare(
    `SELECT p.*, u.full_name as author_name, u.username as author_username, u.avatar_color as author_color, u.role as author_role, u.reputation as author_reputation, u.student_code,
            d.name as department_name, d.short_name as department_short,
            co.code as course_code, co.name as course_name,
            l.full_name as lecturer_name, l.academic_title as lecturer_title
     FROM forum_posts p
     JOIN users u ON u.id = p.user_id
     LEFT JOIN departments d ON d.id = p.department_id
     LEFT JOIN courses co ON co.id = p.course_id
     LEFT JOIN lecturers l ON l.id = p.lecturer_id
     WHERE p.id = ? AND p.status != 'deleted'`
  )
    .bind(id)
    .first()

  if (!post) return c.json({ error: 'Không tìm thấy bài viết.' }, 404)

  const commentsRes = await c.env.DB.prepare(
    `SELECT fc.*, u.full_name as author_name, u.avatar_color as author_color, u.role as author_role, u.student_code
     FROM forum_comments fc
     JOIN users u ON u.id = fc.user_id
     WHERE fc.post_id = ?
     ORDER BY fc.created_at ASC`
  )
    .bind(id)
    .all()

  let liked = false
  if (user) {
    const likeRow = await c.env.DB.prepare(`SELECT 1 FROM post_likes WHERE post_id = ? AND user_id = ?`)
      .bind(id, user.id)
      .first()
    liked = Boolean(likeRow)
  }

  return c.json({
    post: {
      ...post,
      tags: safeJsonParse<string[]>(post.tags, []),
      liked
    },
    comments: commentsRes.results.map((cm: any) => ({
      ...cm,
      author_name: cm.is_anonymous ? 'Sinh viên ẩn danh' : cm.author_name,
      student_code: cm.is_anonymous ? 'Ẩn danh' : cm.student_code
    }))
  })
})

app.post('/api/forum/posts', async (c) => {
  const user = await getCurrentUser(c)
  if (!user) return c.json({ error: 'Vui lòng đăng nhập để đăng bài thảo luận.' }, 401)

  const body = await c.req.json().catch(() => ({}))
  const title = String(body.title || '').trim()
  const summary = String(body.summary || '').trim()
  const content = String(body.content || '').trim()
  const category = String(body.category || 'kinh-nghiem-hoc').trim()
  const departmentId = body.department_id ? Number(body.department_id) : null
  const courseId = body.course_id ? Number(body.course_id) : null
  const lecturerId = body.lecturer_id ? Number(body.lecturer_id) : null
  const tags = Array.isArray(body.tags) ? JSON.stringify(body.tags.slice(0, 6)) : '[]'

  if (!title || !content) {
    return c.json({ error: 'Tiêu đề và nội dung bài viết không được để trống.' }, 400)
  }

  const autoSummary = summary || content.slice(0, 160) + (content.length > 160 ? '...' : '')

  const res = await c.env.DB.prepare(
    `INSERT INTO forum_posts (user_id, department_id, course_id, lecturer_id, category, title, summary, content, tags, status)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, 'published')`
  )
    .bind(user.id, departmentId, courseId, lecturerId, category, title, autoSummary, content, tags)
    .run()

  await c.env.DB.prepare(`UPDATE users SET reputation = reputation + 15 WHERE id = ?`).bind(user.id).run()

  return c.json({ ok: true, id: res.meta.last_row_id })
})

app.post('/api/forum/posts/:id/like', async (c) => {
  const user = await getCurrentUser(c)
  if (!user) return c.json({ error: 'Vui lòng đăng nhập để thả tim bài viết.' }, 401)
  const postId = Number(c.req.param('id'))

  const existing = await c.env.DB.prepare(`SELECT 1 FROM post_likes WHERE post_id = ? AND user_id = ?`)
    .bind(postId, user.id)
    .first()

  if (existing) {
    await c.env.DB.prepare(`DELETE FROM post_likes WHERE post_id = ? AND user_id = ?`).bind(postId, user.id).run()
    await c.env.DB.prepare(`UPDATE forum_posts SET likes_count = MAX(0, likes_count - 1) WHERE id = ?`).bind(postId).run()
    const row: any = await c.env.DB.prepare(`SELECT likes_count FROM forum_posts WHERE id = ?`).bind(postId).first()
    return c.json({ liked: false, likes_count: row?.likes_count || 0 })
  } else {
    await c.env.DB.prepare(`INSERT INTO post_likes (post_id, user_id) VALUES (?, ?)`).bind(postId, user.id).run()
    await c.env.DB.prepare(`UPDATE forum_posts SET likes_count = likes_count + 1 WHERE id = ?`).bind(postId).run()
    const row: any = await c.env.DB.prepare(`SELECT likes_count FROM forum_posts WHERE id = ?`).bind(postId).first()
    return c.json({ liked: true, likes_count: row?.likes_count || 0 })
  }
})

app.post('/api/forum/posts/:id/comments', async (c) => {
  const user = await getCurrentUser(c)
  if (!user) return c.json({ error: 'Vui lòng đăng nhập để bình luận.' }, 401)
  const postId = Number(c.req.param('id'))
  const body = await c.req.json().catch(() => ({}))
  const content = String(body.content || '').trim()
  const isAnonymous = body.is_anonymous ? 1 : 0

  if (!content) return c.json({ error: 'Nội dung bình luận không được để trống.' }, 400)

  await c.env.DB.prepare(
    `INSERT INTO forum_comments (post_id, user_id, content, is_anonymous) VALUES (?, ?, ?, ?)`
  )
    .bind(postId, user.id, content, isAnonymous)
    .run()

  await c.env.DB.prepare(`UPDATE forum_posts SET comments_count = comments_count + 1 WHERE id = ?`).bind(postId).run()
  await c.env.DB.prepare(`UPDATE users SET reputation = reputation + 3 WHERE id = ?`).bind(user.id).run()

  return c.json({ ok: true })
})

app.post('/api/reports', async (c) => {
  const user = await getCurrentUser(c)
  if (!user) return c.json({ error: 'Vui lòng đăng nhập để gửi báo cáo.' }, 401)
  const body = await c.req.json().catch(() => ({}))
  const targetType = String(body.target_type || 'review')
  const targetId = Number(body.target_id || 0)
  const reason = String(body.reason || '').trim()
  const detail = String(body.detail || '').trim()

  if (!targetId || !reason) {
    return c.json({ error: 'Vui lòng chọn lý do báo cáo.' }, 400)
  }

  await c.env.DB.prepare(
    `INSERT INTO reports (reporter_id, target_type, target_id, reason, detail) VALUES (?, ?, ?, ?, ?)`
  )
    .bind(user.id, targetType, targetId, reason, detail)
    .run()

  return c.json({ ok: true })
})

app.get('/api/my/activity', async (c) => {
  const user = await getCurrentUser(c)
  if (!user) return c.json({ error: 'Vui lòng đăng nhập.' }, 401)

  const [myReviews, myPosts] = await Promise.all([
    c.env.DB.prepare(
      `SELECT r.*, l.full_name as lecturer_name, co.code as course_code, co.name as course_name
       FROM reviews r
       JOIN lecturers l ON l.id = r.lecturer_id
       JOIN courses co ON co.id = r.course_id
       WHERE r.user_id = ?
       ORDER BY r.created_at DESC`
    )
      .bind(user.id)
      .all(),
    c.env.DB.prepare(
      `SELECT p.*, d.short_name as department_short
       FROM forum_posts p
       LEFT JOIN departments d ON d.id = p.department_id
       WHERE p.user_id = ?
       ORDER BY p.created_at DESC`
    )
      .bind(user.id)
      .all()
  ])

  return c.json({
    reviews: myReviews.results.map((r: any) => ({ ...r, tags: safeJsonParse<string[]>(r.tags, []) })),
    posts: myPosts.results.map((p: any) => ({ ...p, tags: safeJsonParse<string[]>(p.tags, []) }))
  })
})

app.use('/api/admin/*', async (c, next) => {
  const user = await getCurrentUser(c)
  if (!user || user.role !== 'admin') {
    return c.json({ error: 'Quyền truy cập chỉ dành cho Quản trị viên (Admin).' }, 403)
  }
  c.set('adminUser' as any, user)
  await next()
})

app.get('/api/admin/dashboard', async (c) => {
  const db = c.env.DB
  const [metrics, deptBreakdown, pendingReviews, pendingReports, recentUsers, announcement] = await Promise.all([
    db
      .prepare(
        `SELECT
          (SELECT COUNT(*) FROM lecturers) as total_lecturers,
          (SELECT COUNT(*) FROM departments) as total_departments,
          (SELECT COUNT(*) FROM courses) as total_courses,
          (SELECT COUNT(*) FROM reviews) as total_reviews,
          (SELECT COUNT(*) FROM reviews WHERE status = 'pending') as pending_reviews,
          (SELECT COUNT(*) FROM reviews WHERE status = 'approved') as approved_reviews,
          (SELECT COUNT(*) FROM forum_posts) as total_posts,
          (SELECT COUNT(*) FROM forum_comments) as total_comments,
          (SELECT COUNT(*) FROM users) as total_users,
          (SELECT COUNT(*) FROM reports WHERE status = 'pending') as pending_reports,
          COALESCE((SELECT ROUND(AVG(overall_rating), 2) FROM reviews WHERE status = 'approved'), 0) as avg_platform_rating`
      )
      .first(),
    db
      .prepare(
        `SELECT d.id, d.code, d.short_name, d.accent_color,
          (SELECT COUNT(*) FROM lecturers l WHERE l.department_id = d.id) as lecturer_count,
          (SELECT COUNT(*) FROM courses co WHERE co.department_id = d.id) as course_count,
          (SELECT COUNT(*) FROM reviews r JOIN lecturers l2 ON l2.id = r.lecturer_id WHERE l2.department_id = d.id) as review_count
         FROM departments d ORDER BY review_count DESC`
      )
      .all(),
    db
      .prepare(
        `SELECT r.*, l.full_name as lecturer_name, co.code as course_code, u.full_name as author_name
         FROM reviews r
         JOIN lecturers l ON l.id = r.lecturer_id
         JOIN courses co ON co.id = r.course_id
         JOIN users u ON u.id = r.user_id
         ORDER BY CASE WHEN r.status = 'pending' THEN 0 ELSE 1 END, r.created_at DESC
         LIMIT 6`
      )
      .all(),
    db
      .prepare(
        `SELECT rp.*, u.full_name as reporter_name
         FROM reports rp
         JOIN users u ON u.id = rp.reporter_id
         ORDER BY CASE WHEN rp.status = 'pending' THEN 0 ELSE 1 END, rp.created_at DESC
         LIMIT 6`
      )
      .all(),
    db.prepare(`SELECT id, username, email, full_name, role, student_code, status, reputation, created_at FROM users ORDER BY id DESC LIMIT 6`).all(),
    db.prepare(`SELECT * FROM announcements ORDER BY id DESC LIMIT 1`).first()
  ])

  return c.json({
    metrics,
    deptBreakdown: deptBreakdown.results,
    recentReviews: pendingReviews.results,
    recentReports: pendingReports.results,
    recentUsers: recentUsers.results,
    announcement
  })
})

app.post('/api/admin/departments', async (c) => {
  const body = await c.req.json().catch(() => ({}))
  const code = String(body.code || '').trim().toUpperCase()
  const name = String(body.name || '').trim()
  const shortName = String(body.short_name || name).trim()
  const description = String(body.description || '').trim()
  const accentColor = String(body.accent_color || '#6366f1').trim()
  const iconName = String(body.icon_name || 'cpu').trim()

  if (!code || !name) return c.json({ error: 'Mã ngành/khoa và tên khoa là bắt buộc.' }, 400)

  const res = await c.env.DB.prepare(
    `INSERT INTO departments (code, name, short_name, description, icon_name, accent_color) VALUES (?, ?, ?, ?, ?, ?)`
  )
    .bind(code, name, shortName, description, iconName, accentColor)
    .run()

  return c.json({ ok: true, id: res.meta.last_row_id })
})

app.put('/api/admin/departments/:id', async (c) => {
  const id = Number(c.req.param('id'))
  const body = await c.req.json().catch(() => ({}))
  await c.env.DB.prepare(
    `UPDATE departments SET code = ?, name = ?, short_name = ?, description = ?, icon_name = ?, accent_color = ? WHERE id = ?`
  )
    .bind(
      String(body.code || '').trim().toUpperCase(),
      String(body.name || '').trim(),
      String(body.short_name || '').trim(),
      String(body.description || '').trim(),
      String(body.icon_name || 'cpu').trim(),
      String(body.accent_color || '#6366f1').trim(),
      id
    )
    .run()
  return c.json({ ok: true })
})

app.delete('/api/admin/departments/:id', async (c) => {
  const id = Number(c.req.param('id'))
  const used: any = await c.env.DB.prepare(`SELECT COUNT(*) as cnt FROM lecturers WHERE department_id = ?`).bind(id).first()
  if (Number(used?.cnt || 0) > 0) {
    return c.json({ error: 'Không thể xóa khoa đang có giảng viên trực thuộc.' }, 400)
  }
  await c.env.DB.prepare(`DELETE FROM departments WHERE id = ?`).bind(id).run()
  return c.json({ ok: true })
})

app.post('/api/admin/courses', async (c) => {
  const body = await c.req.json().catch(() => ({}))
  const code = String(body.code || '').trim().toUpperCase()
  const name = String(body.name || '').trim()
  const credits = Number(body.credits || 3)
  const departmentId = Number(body.department_id || 1)
  const semesterHint = String(body.semester_hint || 'HK1 - HK2').trim()
  const description = String(body.description || '').trim()
  const difficultyAvg = Number(body.difficulty_avg || 3.0)

  if (!code || !name) return c.json({ error: 'Mã học phần và tên môn học là bắt buộc.' }, 400)

  const res = await c.env.DB.prepare(
    `INSERT INTO courses (code, name, credits, department_id, semester_hint, description, difficulty_avg)
     VALUES (?, ?, ?, ?, ?, ?, ?)`
  )
    .bind(code, name, credits, departmentId, semesterHint, description, difficultyAvg)
    .run()

  return c.json({ ok: true, id: res.meta.last_row_id })
})

app.put('/api/admin/courses/:id', async (c) => {
  const id = Number(c.req.param('id'))
  const body = await c.req.json().catch(() => ({}))
  await c.env.DB.prepare(
    `UPDATE courses SET code = ?, name = ?, credits = ?, department_id = ?, semester_hint = ?, description = ?, difficulty_avg = ? WHERE id = ?`
  )
    .bind(
      String(body.code || '').trim().toUpperCase(),
      String(body.name || '').trim(),
      Number(body.credits || 3),
      Number(body.department_id || 1),
      String(body.semester_hint || '').trim(),
      String(body.description || '').trim(),
      Number(body.difficulty_avg || 3.0),
      id
    )
    .run()
  return c.json({ ok: true })
})

app.delete('/api/admin/courses/:id', async (c) => {
  const id = Number(c.req.param('id'))
  await c.env.DB.prepare(`DELETE FROM lecturer_courses WHERE course_id = ?`).bind(id).run()
  await c.env.DB.prepare(`DELETE FROM courses WHERE id = ?`).bind(id).run()
  return c.json({ ok: true })
})

app.get('/api/admin/lecturers', async (c) => {
  const rows = await c.env.DB.prepare(
    `SELECT l.*, d.short_name as department_short, d.name as department_name
     FROM lecturers l
     JOIN departments d ON d.id = l.department_id
     ORDER BY l.id DESC`
  ).all()
  const links = await c.env.DB.prepare(`SELECT lecturer_id, course_id FROM lecturer_courses`).all()
  const map = new Map<number, number[]>()
  for (const r of links.results as any[]) {
    const arr = map.get(r.lecturer_id) || []
    arr.push(r.course_id)
    map.set(r.lecturer_id, arr)
  }
  return c.json({
    lecturers: rows.results.map((l: any) => ({
      ...l,
      research_tags: safeJsonParse<string[]>(l.research_tags, []),
      course_ids: map.get(l.id) || []
    }))
  })
})

app.post('/api/admin/lecturers', async (c) => {
  const body = await c.req.json().catch(() => ({}))
  const code = String(body.code || '').trim().toUpperCase()
  const fullName = String(body.full_name || '').trim()
  const academicTitle = String(body.academic_title || 'TS.').trim()
  const departmentId = Number(body.department_id || 1)
  const email = String(body.email || '').trim()
  const office = String(body.office || '').trim()
  const avatarColor = String(body.avatar_color || '#615ced').trim()
  const bio = String(body.bio || '').trim()
  const status = String(body.status || 'active').trim()
  const researchTags = JSON.stringify(Array.isArray(body.research_tags) ? body.research_tags : [])
  const courseIds: number[] = Array.isArray(body.course_ids) ? body.course_ids.map(Number) : []

  if (!code || !fullName) return c.json({ error: 'Mã giảng viên và họ tên là bắt buộc.' }, 400)

  const res = await c.env.DB.prepare(
    `INSERT INTO lecturers (code, full_name, academic_title, department_id, email, office, avatar_color, bio, research_tags, status)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`
  )
    .bind(code, fullName, academicTitle, departmentId, email, office, avatarColor, bio, researchTags, status)
    .run()

  const lecturerId = Number(res.meta.last_row_id)
  for (const cid of courseIds) {
    await c.env.DB.prepare(`INSERT OR IGNORE INTO lecturer_courses (lecturer_id, course_id) VALUES (?, ?)`)
      .bind(lecturerId, cid)
      .run()
  }

  return c.json({ ok: true, id: lecturerId })
})

app.put('/api/admin/lecturers/:id', async (c) => {
  const id = Number(c.req.param('id'))
  const body = await c.req.json().catch(() => ({}))
  const researchTags = JSON.stringify(Array.isArray(body.research_tags) ? body.research_tags : [])
  const courseIds: number[] = Array.isArray(body.course_ids) ? body.course_ids.map(Number) : []

  await c.env.DB.prepare(
    `UPDATE lecturers
     SET code = ?, full_name = ?, academic_title = ?, department_id = ?, email = ?, office = ?, avatar_color = ?, bio = ?, research_tags = ?, status = ?
     WHERE id = ?`
  )
    .bind(
      String(body.code || '').trim().toUpperCase(),
      String(body.full_name || '').trim(),
      String(body.academic_title || 'TS.').trim(),
      Number(body.department_id || 1),
      String(body.email || '').trim(),
      String(body.office || '').trim(),
      String(body.avatar_color || '#615ced').trim(),
      String(body.bio || '').trim(),
      researchTags,
      String(body.status || 'active').trim(),
      id
    )
    .run()

  await c.env.DB.prepare(`DELETE FROM lecturer_courses WHERE lecturer_id = ?`).bind(id).run()
  for (const cid of courseIds) {
    await c.env.DB.prepare(`INSERT OR IGNORE INTO lecturer_courses (lecturer_id, course_id) VALUES (?, ?)`)
      .bind(id, cid)
      .run()
  }

  return c.json({ ok: true })
})

app.delete('/api/admin/lecturers/:id', async (c) => {
  const id = Number(c.req.param('id'))
  await c.env.DB.prepare(`DELETE FROM lecturer_courses WHERE lecturer_id = ?`).bind(id).run()
  await c.env.DB.prepare(`DELETE FROM reviews WHERE lecturer_id = ?`).bind(id).run()
  await c.env.DB.prepare(`DELETE FROM lecturers WHERE id = ?`).bind(id).run()
  return c.json({ ok: true })
})

app.get('/api/admin/reviews', async (c) => {
  const status = c.req.query('status') || 'all'
  let where = 'WHERE 1=1'
  const params: any[] = []
  if (status !== 'all') {
    where += ' AND r.status = ?'
    params.push(status)
  }
  const rows = await c.env.DB.prepare(
    `SELECT r.*, l.full_name as lecturer_name, co.code as course_code, co.name as course_name,
            u.full_name as author_name, u.email as author_email
     FROM reviews r
     JOIN lecturers l ON l.id = r.lecturer_id
     JOIN courses co ON co.id = r.course_id
     JOIN users u ON u.id = r.user_id
     ${where}
     ORDER BY CASE WHEN r.status = 'pending' THEN 0 ELSE 1 END, r.created_at DESC`
  )
    .bind(...params)
    .all()

  return c.json({
    reviews: rows.results.map((r: any) => ({
      ...r,
      tags: safeJsonParse<string[]>(r.tags, [])
    }))
  })
})

app.patch('/api/admin/reviews/:id/status', async (c) => {
  const id = Number(c.req.param('id'))
  const body = await c.req.json().catch(() => ({}))
  const status = String(body.status || 'approved')
  const rev: any = await c.env.DB.prepare(`SELECT lecturer_id FROM reviews WHERE id = ?`).bind(id).first()
  if (!rev) return c.json({ error: 'Không tìm thấy đánh giá.' }, 404)

  await c.env.DB.prepare(`UPDATE reviews SET status = ? WHERE id = ?`).bind(status, id).run()
  await recalcLecturerMetrics(c.env.DB, Number(rev.lecturer_id))
  return c.json({ ok: true })
})

app.delete('/api/admin/reviews/:id', async (c) => {
  const id = Number(c.req.param('id'))
  const rev: any = await c.env.DB.prepare(`SELECT lecturer_id FROM reviews WHERE id = ?`).bind(id).first()
  await c.env.DB.prepare(`DELETE FROM review_votes WHERE review_id = ?`).bind(id).run()
  await c.env.DB.prepare(`DELETE FROM reviews WHERE id = ?`).bind(id).run()
  if (rev?.lecturer_id) {
    await recalcLecturerMetrics(c.env.DB, Number(rev.lecturer_id))
  }
  return c.json({ ok: true })
})

app.get('/api/admin/posts', async (c) => {
  const rows = await c.env.DB.prepare(
    `SELECT p.*, u.full_name as author_name, u.username as author_username, d.short_name as department_short, co.code as course_code
     FROM forum_posts p
     JOIN users u ON u.id = p.user_id
     LEFT JOIN departments d ON d.id = p.department_id
     LEFT JOIN courses co ON co.id = p.course_id
     ORDER BY p.is_pinned DESC, p.created_at DESC`
  ).all()
  return c.json({
    posts: rows.results.map((p: any) => ({ ...p, tags: safeJsonParse<string[]>(p.tags, []) }))
  })
})

app.patch('/api/admin/posts/:id', async (c) => {
  const id = Number(c.req.param('id'))
  const body = await c.req.json().catch(() => ({}))
  if (typeof body.is_pinned !== 'undefined') {
    await c.env.DB.prepare(`UPDATE forum_posts SET is_pinned = ? WHERE id = ?`).bind(body.is_pinned ? 1 : 0, id).run()
  }
  if (typeof body.status === 'string') {
    await c.env.DB.prepare(`UPDATE forum_posts SET status = ? WHERE id = ?`).bind(body.status, id).run()
  }
  return c.json({ ok: true })
})

app.delete('/api/admin/posts/:id', async (c) => {
  const id = Number(c.req.param('id'))
  await c.env.DB.prepare(`DELETE FROM forum_comments WHERE post_id = ?`).bind(id).run()
  await c.env.DB.prepare(`DELETE FROM post_likes WHERE post_id = ?`).bind(id).run()
  await c.env.DB.prepare(`DELETE FROM forum_posts WHERE id = ?`).bind(id).run()
  return c.json({ ok: true })
})

app.get('/api/admin/users', async (c) => {
  const rows = await c.env.DB.prepare(
    `SELECT u.id, u.username, u.email, u.full_name, u.role, u.student_code, u.department_id, u.avatar_color, u.status, u.reputation, u.created_at,
            d.short_name as department_short,
            (SELECT COUNT(*) FROM reviews r WHERE r.user_id = u.id) as review_count,
            (SELECT COUNT(*) FROM forum_posts p WHERE p.user_id = u.id) as post_count
     FROM users u
     LEFT JOIN departments d ON d.id = u.department_id
     ORDER BY u.id ASC`
  ).all()
  return c.json({ users: rows.results })
})

app.patch('/api/admin/users/:id', async (c) => {
  const id = Number(c.req.param('id'))
  const body = await c.req.json().catch(() => ({}))
  if (body.role) {
    await c.env.DB.prepare(`UPDATE users SET role = ? WHERE id = ?`).bind(String(body.role), id).run()
  }
  if (body.status) {
    await c.env.DB.prepare(`UPDATE users SET status = ? WHERE id = ?`).bind(String(body.status), id).run()
    if (body.status === 'banned') {
      await c.env.DB.prepare(`DELETE FROM sessions WHERE user_id = ?`).bind(id).run()
    }
  }
  return c.json({ ok: true })
})

app.get('/api/admin/reports', async (c) => {
  const rows = await c.env.DB.prepare(
    `SELECT rp.*, u.full_name as reporter_name, u.username as reporter_username
     FROM reports rp
     JOIN users u ON u.id = rp.reporter_id
     ORDER BY CASE WHEN rp.status = 'pending' THEN 0 ELSE 1 END, rp.created_at DESC`
  ).all()
  return c.json({ reports: rows.results })
})

app.patch('/api/admin/reports/:id', async (c) => {
  const id = Number(c.req.param('id'))
  const body = await c.req.json().catch(() => ({}))
  await c.env.DB.prepare(`UPDATE reports SET status = ?, resolved_note = ? WHERE id = ?`)
    .bind(String(body.status || 'resolved'), String(body.resolved_note || ''), id)
    .run()
  return c.json({ ok: true })
})

app.put('/api/admin/announcement', async (c) => {
  const body = await c.req.json().catch(() => ({}))
  const content = String(body.content || '').trim()
  const badgeText = String(body.badge_text || 'THÔNG BÁO').trim()
  const linkPath = String(body.link_path || '/lecturers').trim()
  const isActive = body.is_active ? 1 : 0

  const existing: any = await c.env.DB.prepare(`SELECT id FROM announcements ORDER BY id DESC LIMIT 1`).first()
  if (existing) {
    await c.env.DB.prepare(
      `UPDATE announcements SET content = ?, badge_text = ?, link_path = ?, is_active = ? WHERE id = ?`
    )
      .bind(content, badgeText, linkPath, isActive, existing.id)
      .run()
  } else {
    await c.env.DB.prepare(
      `INSERT INTO announcements (content, badge_text, link_path, is_active) VALUES (?, ?, ?, ?)`
    )
      .bind(content, badgeText, linkPath, isActive)
      .run()
  }
  return c.json({ ok: true })
})

app.get('*', async (c) => {
  if (c.env.ASSETS) {
    const url = new URL(c.req.url)
    return await c.env.ASSETS.fetch(new Request(new URL('/', url.origin)))
  }
  return c.text('WusReview SPA', 200)
})

export default app
