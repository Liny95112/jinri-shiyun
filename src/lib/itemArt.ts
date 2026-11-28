const sprites = import.meta.glob<string>('../assets/pixel/catalog/*.png', {
  eager: true, import: 'default', query: '?no-inline',
})

export function itemArt(id: string): string | undefined {
  return sprites[`../assets/pixel/catalog/${id}.png`]
}
