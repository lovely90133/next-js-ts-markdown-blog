import React, { useContext } from 'react'
import Link from 'next/link'
import { BLOG_NAME } from '../lib/constants'
import { SearchContext } from './layout'

const Header = () => {
  const { openSearch } = useContext(SearchContext)

  return (
    <div className="flex items-center justify-between mb-20 mt-8">
      <h2 className="text-2xl md:text-4xl font-bold tracking-tight md:tracking-tighter leading-tight">
        <Link href="/">
          <a className="hover:underline">{BLOG_NAME}</a>
        </Link>
      </h2>
      <button
        onClick={openSearch}
        className="flex items-center gap-2 px-3 py-2 text-gray-500 hover:text-gray-700 hover:bg-gray-100 rounded-lg transition-colors"
        aria-label="Search"
      >
        <svg
          className="w-5 h-5"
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
        <span className="hidden sm:inline text-sm">Search</span>
        <kbd className="hidden md:inline-flex items-center gap-1 px-1.5 py-0.5 text-xs bg-gray-200 text-gray-600 rounded">
          <span className="text-xs">⌘</span>K
        </kbd>
      </button>
    </div>
  )
}

export default Header
