import React from 'react'
import type {
  UIComponents,
  ButtonProps,
  CalloutProps,
  TabsProps,
  TabProps,
  CodeBlockProps
} from '@docz/ui'

export const ui: Partial<UIComponents> = {
  Button: ShadcnButton,
  Callout: ShadcnCallout,
  Tabs: ShadcnTabs,
  Tab: ShadcnTab,
  CodeBlock: ShadcnCodeBlock
}

/* ============================================================
   Button
   ============================================================ */

function ShadcnButton({
  className,
  variant = 'primary',
  ...props
}: ButtonProps) {
  const variantClass = `docz-shadcn-button--${variant}`
  return (
    <button
      {...props}
      className={`docz-shadcn-button ${variantClass}${className ? ` ${className}` : ''}`}
    />
  )
}

/* ============================================================
   Callout — with SVG icons per tone
   ============================================================ */

const calloutIcons: Record<string, React.ReactNode> = {
  info: (
    <svg className="docz-shadcn-callout__icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
      <circle cx="12" cy="12" r="10" />
      <path d="M12 16v-4" />
      <path d="M12 8h.01" />
    </svg>
  ),
  success: (
    <svg className="docz-shadcn-callout__icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
      <path d="M22 11.08V12a10 10 0 1 1-5.93-9.14" />
      <path d="m9 11 3 3L22 4" />
    </svg>
  ),
  warning: (
    <svg className="docz-shadcn-callout__icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
      <path d="m21.73 18-8-14a2 2 0 0 0-3.48 0l-8 14A2 2 0 0 0 4 21h16a2 2 0 0 0 1.73-3Z" />
      <path d="M12 9v4" />
      <path d="M12 17h.01" />
    </svg>
  ),
  danger: (
    <svg className="docz-shadcn-callout__icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
      <circle cx="12" cy="12" r="10" />
      <path d="m15 9-6 6" />
      <path d="m9 9 6 6" />
    </svg>
  )
}

function ShadcnCallout({ title, tone = 'info', children }: CalloutProps) {
  return (
    <div className={`docz-shadcn-callout docz-shadcn-callout--${tone}`}>
      {calloutIcons[tone] ?? calloutIcons.info}
      <div className="docz-shadcn-callout__content">
        {title ? <div className="docz-shadcn-callout__title">{title}</div> : null}
        <div className="docz-shadcn-callout__body">{children}</div>
      </div>
    </div>
  )
}

/* ============================================================
   Tabs
   ============================================================ */

function ShadcnTabs({ defaultValue, children }: TabsProps) {
  const tabs = React.Children.toArray(children).filter(
    (child): child is React.ReactElement<TabProps> =>
      React.isValidElement(child) && typeof child.props.value === 'string'
  )

  const initial = defaultValue ?? tabs[0]?.props.value
  const [active, setActive] = React.useState(initial)
  const activeTab = tabs.find((tab) => tab.props.value === active) ?? tabs[0]

  return (
    <div className="docz-shadcn-tabs">
      <div className="docz-shadcn-tabs__list">
        {tabs.map((tab) => (
          <button
            key={tab.props.value}
            className={`docz-shadcn-tabs__trigger${
              tab.props.value === active ? ' is-active' : ''
            }`}
            onClick={() => setActive(tab.props.value)}
            type="button"
          >
            {tab.props.label}
          </button>
        ))}
      </div>
      <div className="docz-shadcn-tabs__panel">{activeTab?.props.children}</div>
    </div>
  )
}

function ShadcnTab(_props: TabProps) {
  return null
}

/* ============================================================
   CodeBlock — macOS window chrome
   ============================================================ */

function ShadcnCodeBlock({ className, children, ...props }: CodeBlockProps) {
  return (
    <div className={`docz-shadcn-code${className ? ` ${className}` : ''}`}>
      <div className="docz-shadcn-code-header">
        <div className="docz-ui-code-dots">
          <span className="docz-ui-code-dot docz-ui-code-dot--red" />
          <span className="docz-ui-code-dot docz-ui-code-dot--yellow" />
          <span className="docz-ui-code-dot docz-ui-code-dot--green" />
        </div>
      </div>
      <div className="docz-shadcn-code-body">
        <pre {...props}>
          {children}
        </pre>
      </div>
    </div>
  )
}
