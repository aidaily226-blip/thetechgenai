// Run from project root:  node rename-category.js
// Changes category "Make Money" -> "Business with AI" in every post.
const fs = require('fs')
const path = require('path')
const dir = path.join(__dirname, 'posts')
let n = 0
for (const f of fs.readdirSync(dir).filter(f => /\.(mdx|md)$/i.test(f))) {
  const p = path.join(dir, f)
  const t = fs.readFileSync(p, 'utf8')
  const u = t.replace(/^category:\s*["']?Make Money["']?\s*$/m, 'category: "Business with AI"')
  if (u !== t) { fs.writeFileSync(p, u, 'utf8'); n++; console.log('updated', f) }
}
console.log(`Done: ${n} post(s) changed`)
