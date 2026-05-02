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
  
  try {
    if (!fs.existsSync(postsDirectory)) {
      console.log('  Warning: Posts directory not found: ' + postsDirectory)
      console.log('  Creating empty search index.')
      
      if (!fs.existsSync(publicDirectory)) {
        fs.mkdirSync(publicDirectory, { recursive: true })
      }
      
      fs.writeFileSync(searchIndexPath, JSON.stringify([], null, 2))
      console.log('Search index built: 0 posts (directory not found)')
      return
    }
    
    const cache = loadCache()
    const existingIndex = loadExistingIndex()
    
    const currentSlugs = new Set()
    let posts
    
    try {
      posts = fs.readdirSync(postsDirectory)
    } catch (error) {
      console.error('  Error reading posts directory:', error.message)
      console.log('  Creating empty search index.')
      
      if (!fs.existsSync(publicDirectory)) {
        fs.mkdirSync(publicDirectory, { recursive: true })
      }
      
      fs.writeFileSync(searchIndexPath, JSON.stringify([], null, 2))
      console.log('Search index built: 0 posts (read error)')
      return
    }
    
    let processedCount = 0
    let failedCount = 0
    
    posts.forEach((file) => {
      if (!file.endsWith('.md')) return
      
      const realSlug = file.replace(/\.md$/, '')
      const fullPath = path.join(postsDirectory, file)
      const modifiedTime = getFileModifiedTime(fullPath)
      
      currentSlugs.add(realSlug)
      
      const cachedTime = cache[realSlug]
      const existsInIndex = existingIndex.some(function(p) { return p.slug === realSlug })
      
      if (cachedTime === modifiedTime && existsInIndex) {
        console.log('  Skipping unchanged: ' + realSlug)
        processedCount++
        return
      }
      
      if (cachedTime === modifiedTime && !existsInIndex) {
        console.log('  Re-processing (cache exists but missing from index): ' + realSlug)
      } else {
        console.log('  Processing: ' + realSlug)
      }
      
      const postData = processPost(file)
      
      if (postData) {
        const existingIndexPos = existingIndex.findIndex(function(p) { return p.slug === realSlug })
        if (existingIndexPos !== -1) {
          existingIndex[existingIndexPos] = postData
        } else {
          existingIndex.push(postData)
        }
        cache[realSlug] = modifiedTime
        processedCount++
      } else {
        failedCount++
        console.log('  Skipping failed post: ' + realSlug)
      }
    })
    
    const filteredIndex = existingIndex.filter(function(post) { return currentSlugs.has(post.slug) })
    
    const removedCount = existingIndex.length - filteredIndex.length
    if (removedCount > 0) {
      console.log('  Removed ' + removedCount + ' deleted posts from index')
    }
    
    const cacheSlugsToRemove = Object.keys(cache).filter(function(slug) { return !currentSlugs.has(slug) })
    cacheSlugsToRemove.forEach(function(slug) {
      delete cache[slug]
    })
    
    filteredIndex.sort(function(a, b) { return new Date(b.date) - new Date(a.date) })
    
    try {
      if (!fs.existsSync(publicDirectory)) {
        fs.mkdirSync(publicDirectory, { recursive: true })
      }
      
      fs.writeFileSync(searchIndexPath, JSON.stringify(filteredIndex, null, 2))
      saveCache(cache)
    } catch (error) {
      console.error('  Error writing search index:', error.message)
      throw error
    }
    
    if (failedCount > 0) {
      console.log('Search index built: ' + filteredIndex.length + ' posts (' + failedCount + ' failed)')
    } else {
      console.log('Search index built: ' + filteredIndex.length + ' posts')
    }
  } catch (error) {
    console.error('Error building search index:', error.message)
    process.exit(1)
  }
}

module.exports = buildSearchIndex

if (require.main === module) {
  buildSearchIndex()
}
