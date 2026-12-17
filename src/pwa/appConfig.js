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
  const appleTouchIcon = document.querySelector('link[rel="apple-touch-icon"]')
  if (appleTouchIcon) {
    appleTouchIcon.href = profile?.name === appProfiles.carol.name
      ? '/logo/carol-icon-192.png'
      : '/logo/app-icon-192.png'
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
    manifestLink.href = profile.manifest
  }

  document.title = profile?.title ?? 'RCCG Daystar Parish | Faith. Family. Fellowship.'
  updateMeta('apple-mobile-web-app-capable', 'yes', Boolean(profile))
  updateMeta('apple-mobile-web-app-status-bar-style', profile?.name === appProfiles.carol.name ? 'black-translucent' : 'default', Boolean(profile))
  updateMeta('apple-mobile-web-app-title', profile?.name ?? '', Boolean(profile))
  updateMeta('mobile-web-app-capable', 'yes', Boolean(profile))
  window.dispatchEvent(new CustomEvent('daystar:pwa-routechange', { detail: profile }))
  return profile
}
