export function mediaKey(item) {
  return (item.media_type ?? 'movie') + ':' + (item.movie_id ?? item.id)
}

export function groupTrending(rows) {
  const movies = new Map()
  for (const row of rows) {
    const key = mediaKey(row)
    const match = movies.get(key)
    if (match) match.count += row.count
    else movies.set(key, { ...row })
  }
  return [...movies.values()].sort((a, b) => b.count - a.count)
}
