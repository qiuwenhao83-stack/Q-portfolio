export function portfolioBackgroundMode(appearance) {
  // New background is the default without clearing the user's older saved layouts.
  if (appearance?.backgroundMediaVersion !== 2) return 'video';
  if (appearance.backgroundStyle === 'plain') return appearance.backgroundColor === '#000000' ? 'black' : 'white';
  return appearance.backgroundStyle === 'pattern' ? 'pattern' : 'video';
}
