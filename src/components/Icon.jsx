const icons = {
  'arrow-right': <path d="M5 12h14m-6-5 5 5-5 5" />,
  'arrow-left': <path d="m19 12-14 0m6-5-5 5 5 5" />,
  menu: <path d="M4 7h16M4 12h16M4 17h16" />,
  close: <path d="M6 6l12 12M18 6 6 18" />,
  search: <><circle cx="11" cy="11" r="7" /><path d="m20 20-3.5-3.5" /></>,
  plus: <path d="M12 5v14M5 12h14" />,
  edit: <><path d="M12 20h9" /><path d="M16.5 3.5a2.1 2.1 0 1 1 3 3L7 19l-4 1 1-4Z" /></>,
  trash: <path d="M3 6h18m-2 0v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6m3 0V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2" />,
  eye: <><path d="M2 12s3.5-6 10-6 10 6 10 6-3.5 6-10 6-10-6-10-6Z" /><circle cx="12" cy="12" r="2.7" /></>,
  eyeOff: <><path d="M3 3l18 18M10.7 5.1A11.5 11.5 0 0 1 12 5c6.5 0 10 7 10 7a15.6 15.6 0 0 1-3.8 4.4M9.5 9.6A2.7 2.7 0 0 0 12 14.7c.8 0 1.6-.4 2.1-1M6.2 6.3C2.8 8.2 2 12 2 12s3.5 7 10 7c1.8 0 3.4-.5 4.8-1.2" /></>,
  logout: <path d="M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4m7 14 5-5-5-5m5 5H9" />,
  login: <path d="M15 3h4a2 2 0 0 1 2 2v14a2 2 0 0 1-2 2h-4m-5-4 5-5-5-5m5 5H3" />,
  lock: <><rect x="5" y="11" width="14" height="10" rx="2" /><path d="M8 11V8a4 4 0 1 1 8 0v3" /></>,
  user: <><path d="M20 21a8 8 0 0 0-16 0" /><circle cx="12" cy="7" r="4" /></>,
  mail: <><path d="M4 6h16v12H4z" /><path d="m22 7-8.97 5.7a1.94 1.94 0 0 1-2.06 0L2 7" /></>,
  image: <><rect x="3" y="5" width="18" height="14" rx="2" /><circle cx="8.5" cy="9.5" r="1.5" /><path d="m21 15-5-5L5 21" /></>,
  sparkles: <path d="m12 3 1.8 4.7L18.5 9.5l-4.7 1.8L12 16l-1.8-4.7L5.5 9.5l4.7-1.8L12 3Zm6 10 .9 2.3 2.3.9-2.3.9-.9 2.3-.9-2.3-2.3-.9 2.3-.9.9-2.3ZM4 4l.8 2.1L7 7l-2.2.9L4 10l-.8-2.1L1 7l2.2-.9L4 4Z" />,
  gamepad: <><path d="M7 8h10a5 5 0 0 1 5 5v1a3 3 0 0 1-5.2 2.1L15 14H9l-1.8 2.1A3 3 0 0 1 2 14v-1a5 5 0 0 1 5-5Z" /><path d="M7 11h2m-1-1v2m7-.5h.01M17 10h.01" /></>,
  play: <path d="m7 4 12 8-12 8V4Z" />,
  download: <path d="M12 3v12m0 0 4-4m-4 4-4-4M5 21h14" />,
  star: <path d="m12 3 2.9 5.9 6.5.9-4.7 4.6 1.1 6.5-5.8-3.1-5.8 3.1 1.1-6.5L2.6 9.8l6.5-.9L12 3Z" />,
  heart: <path d="M20.8 8.6a4.5 4.5 0 0 0-7.8-3L12 6.6l-1-1a4.5 4.5 0 0 0-7.8 3c0 1.4.6 2.7 1.5 3.6L12 19.5l7.3-7.3c.9-.9 1.5-2.2 1.5-3.6Z" />,
  message: <path d="M21 15a2 2 0 0 1-2 2H7l-4 4V5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2Z" />,
  send: <path d="m22 2-7 20-4-9-9-4 20-7Z" />,
  settings: <><circle cx="12" cy="12" r="3" /><path d="M19.4 15a1 1 0 0 0 .2 1.8l.1.1a2 2 0 1 1-2.8 2.8l-.1-.1a1 1 0 0 0-1.8.2 1 1 0 0 0-.2.6V21a2 2 0 0 1-4 0v-.1a1 1 0 0 0-1.8-.2 1 1 0 0 0-1.8-.2l-.1.1a2 2 0 1 1-2.8-2.8l.1-.1a1 1 0 0 0-.2-1.8 1 1 0 0 0-.6-.2H3a2 2 0 0 1 0-4h.1a1 1 0 0 0 .2-1.8l-.1-.1a2 2 0 1 1 2.8-2.8l.1.1a1 1 0 0 0 1.8-.2 1 1 0 0 0 .2-.6V3a2 2 0 0 1 4 0v.1a1 1 0 0 0 1.8.2 1 1 0 0 0 1.8.2l.1-.1a2 2 0 1 1 2.8 2.8l-.1.1a1 1 0 0 0 .2 1.8 1 1 0 0 0 .6.2H21a2 2 0 0 1 0 4h-.1a1 1 0 0 0-.2.6Z" /></>,
  shield: <path d="M12 3 20 6v6c0 5-3.4 7.4-8 9-4.6-1.6-8-4-8-9V6l8-3Z" />,
  check: <path d="m5 12 4 4 10-10" />,
  info: <><circle cx="12" cy="12" r="9" /><path d="M12 16v-4m0-4h.01" /></>,
  alert: <><path d="m21.73 18-8-14a2 2 0 0 0-3.48 0l-8 14A2 2 0 0 0 4 21h16a2 2 0 0 0 1.73-3Z" /><path d="M12 9v4m0 4h.01" /></>,
  globe: <><circle cx="12" cy="12" r="9" /><path d="M3 12h18M12 3a15 15 0 0 1 0 18 15 15 0 0 1 0-18Z" /></>,
  youtube: <><path d="M22.54 6.42a2.78 2.78 0 0 0-1.94-2C18.88 4 12 4 12 4s-6.88 0-8.6.46a2.78 2.78 0 0 0-1.94 2A29 29 0 0 0 1 11.75a29 29 0 0 0 .46 5.33A2.78 2.78 0 0 0 3.4 19c1.72.46 8.6.46 8.6.46s6.88 0 8.6-.46a2.78 2.78 0 0 0 1.94-2 29 29 0 0 0 .46-5.25 29 29 0 0 0-.46-5.33Z" /><path d="m9.75 15.02 5.75-3.27-5.75-3.27v6.54Z" fill="currentColor" stroke="none" /></>,
  facebook: <path d="M18 2h-3a5 5 0 0 0-5 5v3H7v4h3v8h4v-8h3l1-4h-4V7a1 1 0 0 1 1-1h3Z" />,
  instagram: <><rect x="3" y="3" width="18" height="18" rx="5" /><circle cx="12" cy="12" r="4.2" /><circle cx="17.3" cy="6.7" r="1" fill="currentColor" stroke="none" /></>,
  tiktok: <path d="M14 3v10.2a3.7 3.7 0 1 1-3-3.6V6.4a6.9 6.9 0 1 0 6.2 6.8V8a8.3 8.3 0 0 0 3.8 1.4V6.1A5.1 5.1 0 0 1 17.2 3H14Z" />,
  news: <><path d="M4 4h13v16H4z" /><path d="M17 8h3v10a2 2 0 0 1-2 2H5" /><path d="M8 8h5M8 12h5M8 16h3" /></>,
  calendar: <><rect x="3" y="5" width="18" height="16" rx="2" /><path d="M16 3v4M8 3v4M3 10h18" /></>,
  tag: <><path d="M20 13 11 22 2 13V2h11l7 7v4Z" /><circle cx="7.5" cy="7.5" r="1" fill="currentColor" stroke="none" /></>,
  upload: <path d="M12 21V9m0 0 4 4m-4-4-4 4M5 3h14" />,
  copy: <><rect x="9" y="9" width="11" height="11" rx="2" /><path d="M5 15H4a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2h9a2 2 0 0 1 2 2v1" /></>,
}

export default function Icon({ name, size = 20, className = '', ...props }) {
  return (
    <svg
      xmlns="http://www.w3.org/2000/svg"
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.8"
      strokeLinecap="round"
      strokeLinejoin="round"
      className={`icon icon--${name} ${className}`.trim()}
      aria-hidden="true"
      focusable="false"
      {...props}
    >
      {icons[name] || <circle cx="12" cy="12" r="9" />}
    </svg>
  )
}
