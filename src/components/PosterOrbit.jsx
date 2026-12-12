import { useLayoutEffect, useRef } from 'react'
import { useMedia } from 'react-use'
import { PerspectiveCamera, Scene } from 'three'
import { CSS3DObject, CSS3DRenderer } from 'three/addons/renderers/CSS3DRenderer.js'
import { gsap } from 'gsap'
import { posterPose } from '../lib/orbit'

export default function PosterOrbit({ movies, paused, focused, reduced, onPreview }) {
  const host = useRef(null)
  const animation = useRef(null)
  const mobile = useMedia('(max-width: 699px)')

  useLayoutEffect(() => {
    const container = host.current
    const renderer = new CSS3DRenderer()
    const scene = new Scene()
    const camera = new PerspectiveCamera()
    camera.position.z = 1000
    container.appendChild(renderer.domElement)

    const posters = movies.filter(movie => movie.poster_path).slice(0, mobile ? 8 : 14)
    const cards = posters.map(movie => {
      const button = document.createElement('button')
      button.className = 'orbit-poster'
      button.setAttribute('aria-label', 'Preview ' + movie.title)
      button.addEventListener('click', () => onPreview(movie))
      const image = new Image()
      image.alt = ''
      image.draggable = false
      image.onload = () => button.classList.add('loaded')
      image.onerror = () => {
        image.onerror = null
        image.src = '/no-movie.png'
      }
      image.src = 'https://image.tmdb.org/t/p/' + (mobile ? 'w185' : 'w342') + movie.poster_path
      button.appendChild(image)
      const card = new CSS3DObject(button)
      scene.add(card)
      return card
    })

    const motion = { phase: 0, x: 0, y: 0 }
    let width, height
    function draw() {
      cards.forEach((card, i) => {
        const { x, y, z, side, rise, depth, scale } = posterPose(i, cards.length, motion.phase, width, height)
        card.position.set(x + motion.x * depth, y + motion.y * depth, z)
        const tilt = side * 0.21 + Math.sin(i * 4) * 0.14
        card.rotation.set(rise * 0.13, -side * 0.37, mobile ? tilt * 0.5 : tilt)
        card.scale.setScalar(scale)
        card.element.style.setProperty('--depth', depth.toFixed(2))
      })
      renderer.render(scene, camera)
    }

    function resize() {
      width = container.clientWidth
      height = container.clientHeight
      if (!width || !height) return
      camera.fov = 2 * Math.atan(height / 2000) * 180 / Math.PI
      camera.aspect = width / height
      camera.updateProjectionMatrix()
      renderer.setSize(width, height)
      draw()
    }

    resize()
    const observer = new ResizeObserver(resize)
    observer.observe(container)
    const spin = gsap.to(motion, {
      phase: Math.PI * 4, duration: 120, ease: 'none', repeat: -1, onUpdate: draw,
    })
    animation.current = spin
    const panX = gsap.quickTo(motion, 'x', { duration: 0.75, ease: 'power3.out' })
    const panY = gsap.quickTo(motion, 'y', { duration: 0.75, ease: 'power3.out' })
    function pan(event) {
      if (mobile || spin.paused() || event.pointerType !== 'mouse') return
      panX(22 * (event.clientX / width - 0.5))
      panY(16 * (0.5 - event.clientY / height))
    }
    window.addEventListener('pointermove', pan)
    return () => {
      observer.disconnect()
      window.removeEventListener('pointermove', pan)
      gsap.killTweensOf(motion)
      renderer.domElement.remove()
    }
  }, [mobile, movies, onPreview])

  useLayoutEffect(() => {
    const spin = animation.current
    const container = host.current
    function sync() {
      const inspecting = container.querySelector(mobile ? ':focus-visible' : '.orbit-poster:is(:hover, :focus-visible)')
      const offscreen = window.scrollY >= container.clientHeight
      spin.paused(paused || reduced || document.hidden || offscreen || !!inspecting)
      spin.timeScale(focused ? 0.16 : 1)
    }
    function scroll() {
      const progress = Math.min(1, Math.max(0, window.scrollY / container.clientHeight))
      container.style.transform = reduced ? '' : 'scale(' + (1 + progress * 0.35) + ')'
      container.style.opacity = (1 - progress) * (focused ? 0.45 : 1)
      sync()
    }
    scroll()
    const events = ['pointerover', 'pointerout', 'focusin', 'focusout']
    events.forEach(type => container.addEventListener(type, sync))
    document.addEventListener('visibilitychange', sync)
    window.addEventListener('scroll', scroll)
    return () => {
      events.forEach(type => container.removeEventListener(type, sync))
      document.removeEventListener('visibilitychange', sync)
      window.removeEventListener('scroll', scroll)
    }
  }, [paused, focused, reduced, mobile, movies, onPreview])

  return <div ref={host} className="orbit" role="group" aria-label="Movie previews" />
}
