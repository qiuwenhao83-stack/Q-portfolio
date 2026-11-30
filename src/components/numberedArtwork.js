const colors = ['#3768ad', '#bd6550', '#548574', '#8270a4', '#ba8843'];

// Local SVG covers work both in the development preview and offline builds.
export function numberedArtwork(index) {
  const color = colors[index % colors.length];
  const number = String(index + 1).padStart(2, '0');
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="1200" height="900" viewBox="0 0 1200 900"><rect width="1200" height="900" fill="${color}"/><text x="600" y="450" dy=".35em" text-anchor="middle" fill="white" font-family="Arial,Helvetica,sans-serif" font-size="240" font-weight="700">${number}</text></svg>`;
  return `data:image/svg+xml;charset=utf-8,${encodeURIComponent(svg)}`;
}

export function numberedColor(index) {
  return colors[index % colors.length];
}
