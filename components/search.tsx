import React, { useState, useEffect, useRef, useCallback } from 'react'
import Link from 'next/link'
import { SearchIndexItem } from '../types/post'
import { highlightText, generateSnippet, searchPosts } from '../lib/search-utils'
import DateFormatter from './date-formatter'

type Props = {
  isOpen: boolean
  onClose: () => void
}

const Search = ({ isOpen, onClose }: Props) => {
  const [query, setQuery] = useState('')
  const [searchIndex, setSearchIndex] = useState<SearchIndexItem[]>([])
  const [results, setResults] = useState<SearchIndexItem[]>([])
  const [isLoading, setIsLoading] = useState(false)
  const inputRef = useRef<HTMLInputElement>(null)
  const modalRef = useRef<HTMLDivElement>(null)

  const loadSearchIndex = useCallback(async () => {
    if (searchIndex.length > 0) {
      return
    }

    setIsLoading(true)
    try {
      const response = await fetch('/search-index.json')
      if (response.ok) {
        const data = await response.json()
        setSearchIndex(data)
      }
    } catch (error) {
      console.error('Failed to load search index:', error)
    } finally {
      setIsLoading(false)
    }
  }, [searchIndex.length])

  useEffect(() => {
    if (isOpen) {
      loadSearchIndex()
      if (inputRef.current) {
        inputRef.current.focus()
      }
    }
  }, [isOpen, loadSearchIndex])

  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        onClose()
      }
    }

    if (isOpen) {
      document.addEventListener('keydown', handleKeyDown)
      document.body.style.overflow = 'hidden'
    }

    return () => {
      document.removeEventListener('keydown', handleKeyDown)
      document.body.style.overflow = ''
    }
  }, [isOpen, onClose])

  const handleBackdropClick = (e: React.MouseEvent) => {
    if (e.target === e.currentTarget) {
      onClose()
    }
  }

  useEffect(() => {
    if (!query.trim()) {
      setResults([])
      return
    }

    const debounceTimer = setTimeout(() => {
      const searchResults = searchPosts(searchIndex, query)
      setResults(searchResults)
    }, 150)

    return () => clearTimeout(debounceTimer)
  }, [query, searchIndex])

  if (!isOpen) {
    return null
  }

  return (
    <div
      className="fixed inset-0 bg-black bg-opacity-50 z-50 flex items-start justify-center pt-20"
      onClick={handleBackdropClick}
      role="dialog"
      aria-modal="true"
      aria-label="Search"
    >
      <div
        ref={modalRef}
        className="bg-white rounded-lg shadow-2xl w-full max-w-2xl mx-4 max-h-[70vh] flex flex-col"
      >
        <div className="p-4 border-b border-gray-200">
          <div className="flex items-center gap-3">
            <svg
              className="w-5 h-5 text-gray-400 flex-shrink-0"
              fill="none"
              stroke="currentColor"
              viewBox="0 0 24 24"
            >
              <path
                strokeLinecap="round"
                strokeLinejoin="round"
                strokeWidth={2}
                d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z"
              />
            </svg>
            <input
              ref={inputRef}
              type="text"
              placeholder="Search posts..."
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              className="flex-1 outline-none text-lg text-gray-800 placeholder-gray-400"
              autoComplete="off"
            />
            {query && (
              <button
                onClick={() => setQuery('')}
                className="text-gray-400 hover:text-gray-600 p-1"
                aria-label="Clear search"
              >
                <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    strokeWidth={2}
                    d="M6 18L18 6M6 6l12 12"
                  />
                </svg>
              </button>
            )}
            <button
              onClick={onClose}
              className="text-gray-400 hover:text-gray-600 p-1 ml-2"
              aria-label="Close search"
            >
              <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  strokeWidth={2}
                  d="M6 18L18 6M6 6l12 12"
                />
              </svg>
            </button>
          </div>
          <div className="mt-2 text-xs text-gray-400">
            Press <kbd className="px-1.5 py-0.5 bg-gray-100 rounded text-gray-500">ESC</kbd> to close
          </div>
        </div>

        <div className="flex-1 overflow-y-auto">
          {isLoading ? (
            <div className="p-8 text-center text-gray-500">
              <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-gray-400 mx-auto mb-2"></div>
              Loading search index...
            </div>
          ) : searchIndex.length === 0 ? (
            <div className="p-8 text-center text-gray-500">
              <svg className="w-12 h-12 mx-auto mb-2 text-gray-300" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  strokeWidth={1.5}
                  d="M12 6.253v13m0-13C10.832 5.477 9.246 5 7.5 5S4.168 5.477 3 6.253v13C4.168 18.477 5.754 18 7.5 18s3.332.477 4.5 1.253m0-13C13.168 5.477 14.754 5 16.5 5c1.747 0 3.332.477 4.5 1.253v13C19.832 18.477 18.247 18 16.5 18c-1.746 0-3.332.477-4.5 1.253"
                />
              </svg>
              Search index not available. Please build the project first.
            </div>
          ) : !query.trim() ? (
            <div className="p-8 text-center text-gray-500">
              <svg className="w-12 h-12 mx-auto mb-2 text-gray-300" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  strokeWidth={1.5}
                  d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z"
                />
              </svg>
              Start typing to search {searchIndex.length} posts
            </div>
          ) : results.length === 0 ? (
            <div className="p-8 text-center text-gray-500">
              <svg className="w-12 h-12 mx-auto mb-2 text-gray-300" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  strokeWidth={1.5}
                  d="M9.172 16.172a4 4 0 015.656 0M9 10h.01M15 10h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z"
                />
              </svg>
              No results found for "{query}"
            </div>
          ) : (
            <div className="divide-y divide-gray-100">
              <div className="px-4 py-2 text-sm text-gray-500 bg-gray-50">
                {results.length} result{results.length !== 1 ? 's' : ''} found
              </div>
              {results.map((post) => (
                <SearchResultItem
                  key={post.slug}
                  post={post}
                  query={query}
                  onClick={onClose}
                />
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  )
}

type SearchResultItemProps = {
  post: SearchIndexItem
  query: string
  onClick: () => void
}

const SearchResultItem = ({ post, query, onClick }: SearchResultItemProps) => {
  const snippet = generateSnippet(
    post.excerpt || post.plainText || '',
    query,
    180
  )

  return (
    <Link as={`/posts/${post.slug}`} href="/posts/[slug]">
      <a
        onClick={onClick}
        className="block p-4 hover:bg-gray-50 transition-colors"
      >
        <div className="flex items-start gap-3">
          {post.coverImage && (
            <div className="flex-shrink-0 w-16 h-16 rounded overflow-hidden">
              <img
                src={post.coverImage}
                alt={post.title}
                className="w-full h-full object-cover"
              />
            </div>
          )}
          <div className="flex-1 min-w-0">
            <h3 className="text-lg font-bold text-gray-900 mb-1 leading-tight">
              {highlightText(post.title, query)}
            </h3>
            <div className="flex items-center gap-2 text-sm text-gray-500 mb-2">
              <DateFormatter dateString={post.date} />
              {post.tags && post.tags.length > 0 && (
                <>
                  <span>•</span>
                  <div className="flex gap-1 flex-wrap">
                    {post.tags.slice(0, 3).map((tag) => (
                      <span
                        key={tag}
                        className="px-1.5 py-0.5 bg-gray-100 rounded text-xs text-gray-600"
                      >
                        {tag}
                      </span>
                    ))}
                    {post.tags.length > 3 && (
                      <span className="text-xs text-gray-400">
                        +{post.tags.length - 3}
                      </span>
                    )}
                  </div>
                </>
              )}
            </div>
            <p className="text-sm text-gray-600 line-clamp-2">
              {highlightText(snippet, query)}
            </p>
          </div>
        </div>
      </a>
    </Link>
  )
}

export default Search
