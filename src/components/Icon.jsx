const paths = {
  home: <><path d="m3 10 9-7 9 7" /><path d="M5 9v11h14V9M9 20v-6h6v6" /></>,
  bible: <><path d="M5 3.5h11a3 3 0 0 1 3 3V20H7a3 3 0 0 1-3-3V5a1.5 1.5 0 0 1 1.5-1.5Z" /><path d="M8 8h7M8 12h7M8 16h4" /><path d="M4 17a3 3 0 0 1 3-3" /></>,
  note: <><path d="M6 3.5h9l4 4V20a1.5 1.5 0 0 1-1.5 1.5h-11A1.5 1.5 0 0 1 5 20V5a1.5 1.5 0 0 1 1-1.5Z" /><path d="M14 3.5V8h5M8 12h8M8 16h5" /></>,
  community: <><path d="M16 21v-2a4 4 0 0 0-4-4H8a4 4 0 0 0-4 4v2" /><circle cx="10" cy="7" r="4" /><path d="M20 21v-2a4 4 0 0 0-3-3.87M16 3.13a4 4 0 0 1 0 7.75" /></>,
  workspace: <><rect x="3" y="4" width="18" height="16" rx="2" /><path d="M8 4V2m8 2V2M3 9h18M8 13h3m-3 3h7" /></>,
  events: <><rect x="3" y="5" width="18" height="16" rx="2" /><path d="M16 3v4M8 3v4M3 10h18m-13 4h3m-3 3h6" /></>,
  announcements: <><path d="M4 11v2a2 2 0 0 0 2 2h2l8 5V4l-8 5H6a2 2 0 0 0-2 2Z" /><path d="m8 15 1.5 5M19 9a4 4 0 0 1 0 6" /></>,
  business: <><rect x="3" y="7" width="18" height="14" rx="2" /><path d="M8 7V5a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2m-13 5h18m-11 0v2h4v-2" /></>,
  offering: <><path d="M4 9h16v11H4z" /><path d="M2 6h20l-2 3H4L2 6Zm7 7h6m-3-3v6" /></>,
  check: <path d="m5 12 4 4L19 6" />,
  profile: <><circle cx="12" cy="8" r="4" /><path d="M5 21a7 7 0 0 1 14 0" /></>,
  search: <><circle cx="10.8" cy="10.8" r="6.8" /><path d="m16 16 4.5 4.5" /></>,
  bell: <><path d="M18 8a6 6 0 0 0-12 0c0 7-3 7-3 9h18c0-2-3-2-3-9" /><path d="M10 21h4" /></>,
  arrow: <><path d="M5 12h14m-6-6 6 6-6 6" /></>,
  pin: <><path d="M20 10c0 5-8 11-8 11S4 15 4 10a8 8 0 1 1 16 0Z" /><circle cx="12" cy="10" r="2.5" /></>,
  clock: <><circle cx="12" cy="12" r="9" /><path d="M12 7v5l3 2" /></>,
  chevron: <path d="m9 18 6-6-6-6" />,
  refresh: <><path d="M20 7v5h-5" /><path d="M4.9 9A7.5 7.5 0 0 1 18 6.2L20 12M4 17v-5h5" /><path d="M19.1 15A7.5 7.5 0 0 1 6 17.8L4 12" /></>,
  minimize: <><path d="M5 12h14" /></>,
  maximize: <><path d="M8 3H3v5m13-5h5v5M3 16v5h5m8 0h5v-5" /></>,
  close: <><path d="m18 6-12 12M6 6l12 12" /></>,
  eye: <><path d="M2 12s3.5-6 10-6 10 6 10 6-3.5 6-10 6-10-6-10-6Z" /><circle cx="12" cy="12" r="2.5" /></>,
  'eye-off': <><path d="m3 3 18 18M10.6 6.2A10.7 10.7 0 0 1 12 6c6.5 0 10 6 10 6a16.4 16.4 0 0 1-3.2 3.6M6.2 6.3C3.5 8 2 12 2 12s3.5 6 10 6c1.2 0 2.3-.2 3.3-.6" /><path d="M9.9 9.9a3 3 0 0 0 4.2 4.2" /></>,
  settings: <><path d="M4 6h10m4 0h2M4 12h2m4 0h10M4 18h6m4 0h6" /><circle cx="16" cy="6" r="2" /><circle cx="8" cy="12" r="2" /><circle cx="12" cy="18" r="2" /></>,
  info: <><circle cx="12" cy="12" r="9" /><path d="M12 11v5m0-8h.01" /></>,
}

export default function Icon({ name, size = 20, className = '' }) {
  return (
    <svg
      aria-hidden="true"
      className={className}
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.7"
      strokeLinecap="round"
      strokeLinejoin="round"
    >
      {paths[name]}
    </svg>
  )
}
