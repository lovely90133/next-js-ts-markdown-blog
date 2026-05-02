import React, { useState, useEffect, useCallback } from 'react'
import Footer from './footer'
import Meta from './meta'
import Search from './search'

type Props = {
  children: React.ReactNode
}

export const SearchContext = React.createContext<{
  isOpen: boolean
  openSearch: () => void
  closeSearch: () => void
}>({
  isOpen: false,
  openSearch: () => {},
  closeSearch: () => {},
})

const Layout = ({ children }: Props) => {
  const [isSearchOpen, setIsSearchOpen] = useState(false)

  const openSearch = useCallback(() => setIsSearchOpen(true), [])
  const closeSearch = useCallback(() => setIsSearchOpen(false), [])

  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key === 'k') {
        e.preventDefault()
        setIsSearchOpen(true)
      }
    }

    document.addEventListener('keydown', handleKeyDown)
    return () => document.removeEventListener('keydown', handleKeyDown)
  }, [])

  return (
    <SearchContext.Provider value={{ isOpen: isSearchOpen, openSearch, closeSearch }}>
      <Meta />
      <div className="min-h-screen">
        <main>{children}</main>
      </div>
      <Footer />
      <Search isOpen={isSearchOpen} onClose={closeSearch} />
    </SearchContext.Provider>
  )
}

export default Layout
