const iconPaths = {
  facebook: <path fill="#1877F2" d="M13.5 21v-7h2.4l.4-3h-2.8V9.1c0-.9.3-1.5 1.5-1.5h1.4V5c-.7-.1-1.5-.2-2.3-.2-2.4 0-4 1.5-4 4.2V11H7.5v3h2.6v7z" />,
  instagram: (
    <>
      <rect x="3" y="3" width="18" height="18" rx="5" fill="none" stroke="#E4405F" strokeWidth="2.2" />
      <circle cx="12" cy="12" r="4.1" fill="none" stroke="#E4405F" strokeWidth="2.2" />
      <circle cx="17.6" cy="6.5" r="1.2" fill="#E4405F" />
    </>
  ),
  youtube: (
    <>
      <rect x="2" y="5" width="20" height="14" rx="4" fill="#FF0000" />
      <path d="M10 9v6l5-3z" fill="#fff" />
    </>
  ),
  whatsapp: (
    <>
      <path d="M12 2.5a9.5 9.5 0 0 0-8.2 14.3L2.5 21l4.4-1.2A9.5 9.5 0 1 0 12 2.5Z" fill="#25D366" />
      <path d="M8.1 6.7c-.3 0-.6.1-.8.4-.3.3-.9.9-.9 2.2s.9 2.6 1 2.8c.1.2 1.7 2.8 4.2 3.8 2.1.9 2.5.7 3 .7.5-.1 1.5-.6 1.7-1.2.2-.6.2-1.1.1-1.2-.1-.1-.3-.2-.6-.3l-1.8-.9c-.2-.1-.4-.1-.6.2l-.8 1c-.2.2-.3.2-.6.1a7.3 7.3 0 0 1-2.1-1.3 7.8 7.8 0 0 1-1.4-1.8c-.2-.3 0-.4.1-.6l.4-.5.3-.5c.1-.2 0-.4 0-.5l-.8-1.9c-.2-.5-.4-.5-.6-.5z" fill="#fff" />
    </>
  ),
  tiktok: (
    <>
      <path d="M14.4 3h3.1c.2 2 1.4 3.5 3.3 4.1v3.2c-1.3 0-2.6-.4-3.7-1.1v6.1a5 5 0 1 1-5-5c.3 0 .7 0 1 .1v3.3a2 2 0 1 0 1.3 1.9z" fill="#25F4EE" transform="translate(-1 0)" />
      <path d="M14.4 3h3.1c.2 2 1.4 3.5 3.3 4.1v3.2c-1.3 0-2.6-.4-3.7-1.1v6.1a5 5 0 1 1-5-5c.3 0 .7 0 1 .1v3.3a2 2 0 1 0 1.3 1.9z" fill="#FE2C55" transform="translate(1 0)" />
      <path d="M14.4 3h3.1c.2 2 1.4 3.5 3.3 4.1v3.2c-1.3 0-2.6-.4-3.7-1.1v6.1a5 5 0 1 1-5-5c.3 0 .7 0 1 .1v3.3a2 2 0 1 0 1.3 1.9z" fill="#111" />
    </>
  ),
  x: <path fill="#000" d="M18.9 2H22l-6.8 7.8L23.2 22H17l-4.9-7.5L5.6 22H2.5l7.2-8.3L1.8 2h6.4l4.4 6.9L18.9 2Zm-1.1 18h1.7L7.3 3.9H5.5L17.8 20Z" />,
}

export default function SocialIcon({ platform }) {
  return (
    <svg aria-hidden="true" focusable="false" viewBox="0 0 24 24">
      {iconPaths[platform]}
    </svg>
  )
}
