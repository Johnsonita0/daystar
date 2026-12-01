import Icon from './Icon.jsx'

export default function IllustratedEmptyState({ icon = 'workspace', title, description, children }) {
  return (
    <div className="illustrated-empty-state">
      <div className="illustrated-empty-art" aria-hidden="true">
        <span className="illustrated-empty-orbit illustrated-empty-orbit-one" />
        <span className="illustrated-empty-orbit illustrated-empty-orbit-two" />
        <span className="illustrated-empty-spark illustrated-empty-spark-one">✦</span>
        <span className="illustrated-empty-spark illustrated-empty-spark-two">✦</span>
        <span className="illustrated-empty-icon"><Icon name={icon} size={29} /></span>
      </div>
      <div className="illustrated-empty-copy">
        <h2>{title}</h2>
        <p>{description}</p>
        {children}
      </div>
    </div>
  )
}
