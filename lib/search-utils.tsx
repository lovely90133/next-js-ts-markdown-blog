import React from 'react'
import { SearchIndexItem } from '../types/post'

export function escapeRegExp(str: string): string {
  return str.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')
}

export function highlightText(text: string, query: string): React.ReactNode {
  if (!query || !text) {
    return text
  }

  const normalizedQuery = query.trim().toLowerCase()
  if (!normalizedQuery) {
    return text
  }

  const queryWords = normalizedQuery.split(/\s+/).filter(Boolean)
  if (queryWords.length === 0) {
    return text
  }

  const pattern = queryWords.map(w => escapeRegExp(w)).join('|')
  const regex = new RegExp(`(${pattern})`, 'gi')
  const parts = text.split(regex)

  return parts.map((part, index) => {
    const isMatch = regex.test(part)
    regex.lastIndex = 0

    if (isMatch) {
      return (
        <mark
          key={index}
          className="bg-yellow-200 px-0.5 rounded font-medium"
        >
          {part}
        </mark>
      )
    }
    return part
  })
}

export function generateSnippet(
  text: string,
  query: string,
  snippetLength: number = 150
): string {
  if (!query || !text) {
    return text.slice(0, snippetLength) + (text.length > snippetLength ? '...' : '')
  }

  const normalizedQuery = query.trim().toLowerCase()
  const queryWords = normalizedQuery.split(/\s+/).filter(Boolean)

  if (queryWords.length === 0) {
    return text.slice(0, snippetLength) + (text.length > snippetLength ? '...' : '')
  }

  const lowerText = text.toLowerCase()
  let bestPos = 0
  let maxMatches = 0

  for (let i = 0; i <= text.length - snippetLength; i++) {
    const window = lowerText.slice(i, i + snippetLength)
    let matches = 0
    for (const word of queryWords) {
      if (window.includes(word)) {
        matches++
      }
    }
    if (matches > maxMatches) {
      maxMatches = matches
      bestPos = i
    }
  }

  const prefix = bestPos > 0 ? '...' : ''
  const suffix = bestPos + snippetLength < text.length ? '...' : ''

  return prefix + text.slice(bestPos, bestPos + snippetLength) + suffix
}

export function searchPosts(
  posts: SearchIndexItem[],
  query: string
): SearchIndexItem[] {
  if (!query || !posts || posts.length === 0) {
    return []
  }

  const normalizedQuery = query.trim().toLowerCase()
  if (!normalizedQuery) {
    return []
  }

  const queryWords = normalizedQuery.split(/\s+/).filter(Boolean)
  if (queryWords.length === 0) {
    return []
  }

  const results = posts
    .map((post) => {
      const searchText = (
        post.title + ' ' +
        post.excerpt + ' ' +
        post.plainText + ' ' +
        (post.tags || []).join(' ')
      ).toLowerCase()

      let matchCount = 0
      for (const word of queryWords) {
        if (searchText.includes(word)) {
          matchCount++
        }
      }

      if (matchCount === 0) {
        return null
      }

      let titleScore = 0
      for (const word of queryWords) {
        if (post.title.toLowerCase().includes(word)) {
          titleScore += 10
        }
      }

      let excerptScore = 0
      for (const word of queryWords) {
        if (post.excerpt.toLowerCase().includes(word)) {
          excerptScore += 5
        }
      }

      let tagScore = 0
      for (const word of queryWords) {
        for (const tag of (post.tags || [])) {
          if (tag.toLowerCase().includes(word)) {
            tagScore += 3
          }
        }
      }

      const score = titleScore + excerptScore + tagScore + matchCount

      return { post, score }
    })
    .filter((item): item is { post: SearchIndexItem; score: number } => item !== null)
    .sort((a, b) => {
      if (b.score !== a.score) {
        return b.score - a.score
      }
      return new Date(b.post.date).getTime() - new Date(a.post.date).getTime()
    })
    .map((item) => item.post)

  return results
}
