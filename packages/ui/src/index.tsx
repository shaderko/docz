import React from 'react'

export type ButtonProps = React.ButtonHTMLAttributes<HTMLButtonElement> & {
  variant?: 'primary' | 'secondary' | 'ghost'
}

export type CalloutProps = {
  title?: string
  tone?: 'info' | 'success' | 'warning' | 'danger'
  children?: React.ReactNode
}

export type TabsProps = {
  defaultValue?: string
  children?: React.ReactNode
}

export type TabProps = {
  value: string
  label: string
  children?: React.ReactNode
}

export type CodeBlockProps = React.HTMLAttributes<HTMLPreElement> & {
  children?: React.ReactNode
}

export type UIComponents = {
  Button: React.ComponentType<ButtonProps>
  Callout: React.ComponentType<CalloutProps>
  Tabs: React.ComponentType<TabsProps>
  Tab: React.ComponentType<TabProps>
  CodeBlock: React.ComponentType<CodeBlockProps>
}

const UIContext = React.createContext<UIComponents | null>(null)

export function useDoczUI(): UIComponents {
  const ctx = React.useContext(UIContext)
  return ctx ?? defaultUI
}

export function DoczUIProvider({
  ui,
  children
}: {
  ui?: Partial<UIComponents>
  children: React.ReactNode
}) {
  const value = React.useMemo(() => mergeUI(ui), [ui])
  return <UIContext.Provider value={value}>{children}</UIContext.Provider>
}

export function mergeUI(override?: Partial<UIComponents>): UIComponents {
  return {
    ...defaultUI,
    ...(override ?? {})
  }
}

export function createMDXComponents(ui: UIComponents) {
  return {
    Button: ui.Button,
    Callout: ui.Callout,
    Tabs: ui.Tabs,
    Tab: ui.Tab,
    pre: ui.CodeBlock
  }
}

export const defaultUI: UIComponents = {
  Button: DefaultButton,
  Callout: DefaultCallout,
  Tabs: DefaultTabs,
  Tab: DefaultTab,
  CodeBlock: DefaultCodeBlock
}

function DefaultButton({
  className,
  variant = 'primary',
  ...props
}: ButtonProps) {
  return (
    <button
      {...props}
      className={`docz-ui-button docz-ui-button--${variant}${className ? ` ${className}` : ''}`}
    />
  )
}

function DefaultCallout({ title, tone = 'info', children }: CalloutProps) {
  return (
    <div className={`docz-ui-callout docz-ui-callout--${tone}`}>
      {title ? <div className="docz-ui-callout__title">{title}</div> : null}
      <div className="docz-ui-callout__body">{children}</div>
    </div>
  )
}

function DefaultTabs({ defaultValue, children }: TabsProps) {
  const tabs = React.Children.toArray(children).filter(
    (child): child is React.ReactElement<TabProps> =>
      React.isValidElement(child) && typeof child.props.value === 'string'
  )

  const initial = defaultValue ?? tabs[0]?.props.value
  const [active, setActive] = React.useState(initial)

  const activeTab = tabs.find((tab) => tab.props.value === active) ?? tabs[0]

  return (
    <div className="docz-ui-tabs">
      <div className="docz-ui-tabs__list">
        {tabs.map((tab) => (
          <button
            key={tab.props.value}
            className={`docz-ui-tabs__trigger${
              tab.props.value === active ? ' is-active' : ''
            }`}
            onClick={() => setActive(tab.props.value)}
            type="button"
          >
            {tab.props.label}
          </button>
        ))}
      </div>
      <div className="docz-ui-tabs__panel">{activeTab?.props.children}</div>
    </div>
  )
}

function DefaultTab(_props: TabProps) {
  return null
}

function DefaultCodeBlock({ className, children, ...props }: CodeBlockProps) {
  const isShiki = className?.includes('shiki')
  return (
    <pre
      {...props}
      className={`docz-ui-code${isShiki ? ' docz-ui-code--shiki' : ''}${
        className ? ` ${className}` : ''
      }`}
    >
      {children}
    </pre>
  )
}
