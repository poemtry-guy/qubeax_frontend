export function getCurrentUrl(pathname: string) {
  const cleanPath = pathname.split(/[?#]/)[0]
  if (cleanPath === '/') return cleanPath

  const parts = cleanPath.split('/')
  // parts[0] is empty string because path starts with /
  // We want to keep parts[0] (''), parts[1] (level 1), and parts[2] (level 2)
  if (parts.length > 3) {
    return parts.slice(0, 3).join('/')
  }
  return cleanPath
}

export function checkIsActive(pathname: string, url: string) {
  const current = getCurrentUrl(pathname)
  if (!current || !url) {
    return false
  }

  if (current === url) {
    return true
  }

  if (current === getCurrentUrl(url)) {
    return true
  }

  return false
}
