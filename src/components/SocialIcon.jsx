export default function SocialIcon({ platform }) {
  return (
    <img
      src={`/social-icons/${platform}.png`}
      alt=""
      aria-hidden="true"
      width="22"
      height="22"
    />
  )
}
