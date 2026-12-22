export function Card({ variant = '', className = '', children, ...rest }) {
  return <div className={`ui-card${variant ? ` ui-card--${variant}` : ''} ${className}`} {...rest}>{children}</div>
}

export function Badge({ variant = 'brand', className = '', children, ...rest }) {
  return <span className={`ui-badge ui-badge--${variant} ${className}`} {...rest}>{children}</span>
}

export function Button({ variant = 'brand', className = '', children, ...rest }) {
  return <button className={`ui-btn ui-btn--${variant} ${className}`} {...rest}>{children}</button>
}

export function Input({ className = '', ...rest }) {
  return <input className={`ui-input ${className}`} {...rest} />
}
