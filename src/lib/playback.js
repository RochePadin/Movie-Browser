// BingeAPI orders servers by preference. The player lists the actual renditions.
const servers = {
  hd: '85,81,86,93,82,91,92',
  '4k': '80,87,95,84,94,88',
}

export function playerUrl(movie, season, episode, mode = 'auto') {
  const id = movie.movie_id ?? movie.id
  if (!Number.isSafeInteger(id) || id <= 0) return null
  let path = 'movie/' + id
  if (movie.media_type === 'tv') {
    if (!season || !Number.isInteger(season.season_number) || season.season_number < 1 ||
        !Number.isInteger(episode) || episode < 1 || episode > season.episode_count) return null
    path = 'tv/' + id + '/' + season.season_number + '/' + episode
  }
  if (mode === 'vidlink') {
    return 'https://vidlink.pro/' + path + '?primaryColor=b9ff39&autoplay=true&poster=true'
  }
  let options = '?theme=dark&color=b9ff39'
  if (Object.hasOwn(servers, mode)) options += '&servers=' + servers[mode]
  // Keep the episode shown in the app in sync with the embedded player.
  if (movie.media_type === 'tv') options += '&episodes=0&next=0&autonext=0'
  return 'https://bingeapi.st/embed/' + path + options
}
