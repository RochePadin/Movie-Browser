import assert from 'node:assert/strict'
import test from 'node:test'
import { posterPose } from '../src/lib/orbit.js'

test('the orbit closes smoothly with the headline and search clear', () => {
  for (const [width, height] of [[360, 680], [390, 844], [768, 1024], [1366, 768], [1920, 1080]]) {
    const mobile = width < 700
    const count = mobile ? 8 : 14
    for (let i = 0; i < count; i++) {
      const start = posterPose(i, count, 0, width, height)
      const nextLap = posterPose(i, count, Math.PI * 2, width, height)
      const end = posterPose(i, count, Math.PI * 4, width, height)
      assert.ok(Math.abs(start.z - nextLap.z) > 0.01, 'second lap follows a different depth')
      assert.ok(Math.hypot(start.x - end.x, start.y - end.y, start.z - end.z) < 0.001)
      for (let degree = 0; degree < 720; degree += 5) {
        const pose = posterPose(i, count, degree * Math.PI / 180, width, height)
        const projection = 1000 / (1000 - pose.z)
        const x = Math.abs(pose.x * projection)
        const y = Math.abs(pose.y * projection)
        assert.ok(x < width / 2 && y < height / 2, 'poster center outside view')
        assert.ok(x > width * (mobile ? 0.33 : 0.26) || y > height * 0.19, 'poster over text')
        const headline = mobile ? 0.35 : 0.235
        const halfWidth = pose.scale * 50 * projection
        assert.ok(x - halfWidth > width * headline || y - halfWidth * 1.33 > height * 0.2,
          'poster edge over text')
      }
    }
  }
})
