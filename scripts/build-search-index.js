const fs = require('fs')
const path = require('path')
const matter = require('gray-matter')

const postsDirectory = path.join(process.cwd(), '_posts')
const publicDirectory = path.join(process.cwd(), 'public')
const searchIndexPath = path.join(publicDirectory, 'search-index.json')
const cachePath = path.join(process.cwd(), '.search-cache.json')

function stripMarkdown(md) {
  return md
    .replace(/!\[[^\]]*\]\([^)]+\)/g, '')
    .replace(/\[[^\]]*\]\([^)]+\)/g, '')
    .replace(/`[^`]+`/g, '')
    .replace(/```[\s\S]*?```/g, '')
    .replace(/[*_~`]/g, '')
    .replace(/#+ /g, '')
    .replace(/[-*] /g, '')
    .replace(/\d+\. /g, '')
    .replace(/[\n\r]+/g, ' ')
    .replace(/\s+/g, ' ')
    .trim()
}

function getFileModifiedTime(filePath) {
  try {
    return fs.statSync(filePath).mtimeMs
  } catch {
    return 0
  }
}

function loadCache() {
  try {
    if (fs.existsSync(cachePath)) {
      return JSON.parse(fs.readFileSync(cachePath, 'utf8'))
    }
  } catch {}
  return {}
}

function saveCache(cache) {
  fs.writeFileSync(cachePath, JSON.stringify(cache, null, 2))
}

function loadExistingIndex() {
  try {
    if (fs.existsSync(searchIndexPath)) {
      return JSON.parse(fs.readFileSync(searchIndexPath, 'utf8'))
    }
  } catch {}
  return []
}

function processPost(slug) {
  const realSlug = slug.replace(/\.md$/, '')
  const fullPath = path.join(postsDirectory, `${realSlug}.md`)
  
  try {
    const fileContents = fs.readFileSync(fullPath, 'utf8')
    const { data, content } = matter(fileContents)
    
    return {
      slug: realSlug,
      title: data.title || '',
      excerpt: data.excerpt || '',
      date: data.date || '',
      tags: Array.isArray(data.tags) ? data.tags : [],
      coverImage: data.coverImage || '',
      plainText: stripMarkdown(content),
    }
  } catch (error) {
    console.error(`Error processing post ${realSlug}:`, error)
    return null
  }
}

function buildSearchIndex() {
  console.log('Building search index...')
  
  const cache = loadCache()
  const existingIndex = loadExistingIndex()
  
  const currentSlugs = new Set()
  const posts = fs.readdirSync(postsDirectory)
  
  posts.forEach((file) => {
    if (!file.endsWith('.md')) return
    
    const realSlug = file.replace(/\.md$/, '')
    const fullPath = path.join(postsDirectory, file)
    const modifiedTime = getFileModifiedTime(fullPath)
    
    currentSlugs.add(realSlug)
    
    const cachedTime = cache[realSlug]
    if (cachedTime === modifiedTime) {
      console.log(`  Skipping unchanged: ${realSlug}`)
      return
    }
    
    console.log(`  Processing: ${realSlug}`)
    const postData = processPost(file)
    
    if (postData) {
      const existingIndexPos = existingIndex.findIndex(p => p.slug === realSlug)
      if (existingIndexPos !== -1) {
        existingIndex[existingIndexPos] = postData
      } else {
        existingIndex.push(postData)
      }
      cache[realSlug] = modifiedTime
    }
  })
  
  const slugsToRemove = Object.keys(cache).filter(slug => !currentSlugs.has(slug))
  if (slugsToRemove.length > 0) {
    console.log(`  Removing deleted posts: ${slugsToRemove.join(', ')}`)
    slugsToRemove.forEach(slug => {
      delete cache[slug]
      const idx = existingIndex.findIndex(p => p.slug === slug)
      if (idx !== -1) {
        existingIndex.splice(idx, 1)
      }
    })
  }
  
  existingIndex.sort((a, b) => new Date(b.date) - new Date(a.date))
  
  if (!fs.existsSync(publicDirectory)) {
    fs.mkdirSync(publicDirectory, { recursive: true })
  }
  
  fs.writeFileSync(searchIndexPath, JSON.stringify(existingIndex, null, 2))
  saveCache(cache)
  
  console.log(`Search index built: ${existingIndex.length} posts`)
}

module.exports = buildSearchIndex
