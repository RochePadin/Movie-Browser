import { useEffect, useRef } from 'react'

export default function Search({ searchTerm, setSearchTerm, setFocused }) {
  const field = useRef(null)
  useEffect(() => {
    function shortcut(event) {
      if (event.key !== '/' || event.ctrlKey || event.metaKey || event.altKey ||
          event.target === field.current || document.querySelector('dialog[open]')) return
      event.preventDefault()
      window.scrollTo(0, 0)
      field.current.focus({ preventScroll: true })
    }
    window.addEventListener('keydown', shortcut)
    return () => window.removeEventListener('keydown', shortcut)
  }, [])

  return (
    <div className="search" role="search">
      <svg viewBox="0 0 24 24" aria-hidden="true">
        <circle cx="10.5" cy="10.5" r="7.5" /><path d="m16 16 5 5" />
      </svg>
      <input id="movie-search" type="search" ref={field} maxLength={500} value={searchTerm}
        placeholder="Search all titles" aria-label="Search movies, series and anime" aria-keyshortcuts="/"
        onFocus={() => setFocused(true)} onBlur={() => setFocused(false)}
        onChange={event => setSearchTerm(event.target.value)} />
      {searchTerm ? (
        <button aria-label="Clear search" onClick={() => {
          setSearchTerm('')
          field.current.focus()
        }}>
          <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M6 6l12 12M18 6 6 18" /></svg>
        </button>
      ) : <kbd aria-hidden="true">/</kbd>}
    </div>
  )
}
