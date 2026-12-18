const appProfiles = {
  admin: {
    name: 'Daystar Connect Admin',
    manifest: '/manifest-admin.webmanifest',
    title: 'Daystar Connect Admin | RCCG Daystar Parish',
  },
  worker: {
    name: 'Daystar Connect Worker',
    manifest: '/manifest-worker.webmanifest',
    title: 'Daystar Connect Worker | RCCG Daystar Parish',
  },
  member: {
    name: 'Daystar Connect',
    manifest: '/manifest-member.webmanifest',
    title: 'Daystar Connect | RCCG Daystar Parish',
  },
  carol: {
    name: 'Daystar Carol Service',
    manifest: '/manifest-carol.webmanifest',
    title: 'Daystar Carol Service | RCCG Daystar Parish',
  },
}

function isChristmasSeason(date = new Date()) {
  return (date.getMonth() === 11)
    || (date.getMonth() === 0 && date.getDate() === 1)
}

function seasonalManifest(profile) {
  if (!isChristmasSeason()) return profile.manifest
  if (profile === appProfiles.carol) return '/manifest-christmas-carol.webmanifest'
  if (profile === appProfiles.admin) return '/manifest-christmas-admin.webmanifest'
  if (profile === appProfiles.worker) return '/manifest-christmas-worker.webmanifest'
  if (profile === appProfiles.member) return '/manifest-christmas-member.webmanifest'
  return profile.manifest
}

export function getPwaProfile(pathname) {
  if (pathname === '/carol' || pathname.startsWith('/carol/')) return appProfiles.carol
  if (pathname === '/admin' || pathname.startsWith('/admin/')) return appProfiles.admin
  if (pathname === '/app/workers' || pathname.startsWith('/app/workers/')) return appProfiles.worker
  if (pathname === '/app' || pathname.startsWith('/app/')) return appProfiles.member
  return null
}

function updateMeta(name, content, enabled) {
  let meta = document.querySelector(`meta[name="${name}"]`)
  if (!enabled) {
    meta?.remove()
    return
  }
  if (!meta) {
    meta = document.createElement('meta')
    meta.name = name
    document.head.appendChild(meta)
  }
  meta.content = content
}

export function applyPwaProfile(pathname) {
  const profile = getPwaProfile(pathname)
  const manifest = profile ? seasonalManifest(profile) : null
  const appleIcon = isChristmasSeason()
    ? '/logo/christmas-app-icon-2026-192.png'
    : profile?.name === appProfiles.carol.name
      ? '/logo/carol-icon-192.png'
      : '/logo/app-icon-192.png'
  const appleTouchIcon = document.querySelector('link[rel="apple-touch-icon"]')
  if (appleTouchIcon) {
    appleTouchIcon.href = appleIcon
  }
  let manifestLink = document.querySelector('link[rel="manifest"]')
  if (!profile) {
    manifestLink?.remove()
  } else {
    if (!manifestLink) {
      manifestLink = document.createElement('link')
      manifestLink.rel = 'manifest'
      document.head.appendChild(manifestLink)
    }
    manifestLink.href = manifest
  }

  document.title = profile?.title ?? 'RCCG Daystar Parish | Faith. Family. Fellowship.'
  updateMeta('apple-mobile-web-app-capable', 'yes', Boolean(profile))
  updateMeta('apple-mobile-web-app-status-bar-style', profile?.name === appProfiles.carol.name ? 'black-translucent' : 'default', Boolean(profile))
  updateMeta('apple-mobile-web-app-title', profile?.name ?? '', Boolean(profile))
  updateMeta('mobile-web-app-capable', 'yes', Boolean(profile))
  window.dispatchEvent(new CustomEvent('daystar:pwa-routechange', { detail: profile }))
  return profile
}
