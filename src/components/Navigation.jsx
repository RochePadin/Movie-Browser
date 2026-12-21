import { useLayoutEffect, useRef, useState } from 'react'
import { gsap } from 'gsap'

export default function Navigation({ paused, reduced, onPause, onHome, searching }) {
  const [active, setActive] = useState('home')
  const nav = useRef(null)
  const bar = useRef(null)

  useLayoutEffect(() => {
    const search = document.getElementById('movie-search')
    function update() {
      const sections = document.querySelectorAll('main > section')
      const atBottom = window.scrollY > 0 && window.scrollY + window.innerHeight >= document.body.scrollHeight - 1
      let current = searching ? 'movies' : 'home'
      for (const section of sections) {
        if (atBottom || section.getBoundingClientRect().top <= 145) current = section.id
      }
      setActive(current)
      bar.current.classList.toggle('show-search', search.getBoundingClientRect().bottom < bar.current.offsetHeight)
      bar.current.classList.toggle('scrolled', window.scrollY > 50)
    }
    const resize = new ResizeObserver(update)
    resize.observe(document.body)
    window.addEventListener('scroll', update)
    update()
    return () => {
      resize.disconnect()
      window.removeEventListener('scroll', update)
    }
  }, [searching])

  useLayoutEffect(() => {
    const indicator = nav.current.firstElementChild
    const link = nav.current.querySelector('[aria-current]')
    const slide = gsap.to(indicator, {
      x: link.offsetLeft, width: link.offsetWidth,
      duration: reduced || !indicator.style.width ? 0 : 0.4, ease: 'power3.out',
    })
    const resize = new ResizeObserver(() => {
      if (slide.isActive()) return
      gsap.set(indicator, { x: link.offsetLeft, width: link.offsetWidth })
    })
    resize.observe(nav.current)
    return () => {
      slide.kill()
      resize.disconnect()
    }
  }, [active, reduced])

  return (
    <header className="top-bar" ref={bar}>
      <a className="brand" href="#home" onClick={onHome} aria-label="Movie Browser home">
        <img src="/mark.svg" alt="" />
        <span>Movie <b>Browser</b></span>
      </a>
      <nav ref={nav} aria-label="Main">
        <span className="tab-indicator" aria-hidden="true" />
        {Object.entries({ home: 'Home', trending: 'Trending', movies: 'Browse' }).map(([id, label]) => (
          <a key={id} href={'#' + id} aria-current={active === id ? 'location' : undefined}
            onClick={id === 'home' ? onHome : undefined}>{label}</a>
        ))}
      </nav>
      <div className="nav-actions">
        {!reduced && !searching && (
          <button className="motion-button" onClick={onPause}
            aria-label={paused ? 'Resume motion' : 'Pause motion'}>
            <svg viewBox="0 0 20 20" fill="currentColor" aria-hidden="true">
              <path d={paused ? 'M5 2.8v14.4L17 10z' : 'M4.5 3h3.6v14H4.5zm7.4 0h3.6v14h-3.6z'} />
            </svg>
            <span>{paused ? 'Resume' : 'Pause'} motion</span>
          </button>
        )}
        <a className="search-link" href="#movie-search" aria-label="Go to search">
          <svg viewBox="0 0 24 24" aria-hidden="true">
            <circle cx="10.5" cy="10.5" r="7.5" /><path d="m16 16 5 5" />
          </svg>
          <span>Search</span>
        </a>
      </div>
    </header>
  )
}
