import { host, useValue } from '@hermes/plugin-sdk'
import { jsx, jsxs } from 'react/jsx-runtime'

function TeamPane() {
  const gateway = useValue(host.state.gateway)

  return jsxs('section', {
    className: 'flex h-full flex-col gap-3 p-3 text-sm',
    children: [
      jsx('header', {
        className: 'text-base font-semibold',
        children: 'Autonomous Team'
      }),
      jsx('p', {
        className: 'text-(--ui-text-tertiary)',
        children: 'Developer → Tester → Reviewer'
      }),
      jsx('div', {
        className: 'rounded-md border border-(--ui-border) p-3',
        children: 'Integration is being prepared. No agent requests are sent by this preview.'
      }),
      jsxs('div', {
        className: 'text-xs text-(--ui-text-tertiary)',
        children: ['Gateway connection: ', String(gateway)]
      })
    ]
  })
}

export default {
  id: 'hermes-autonomous-team',
  name: 'Autonomous Team',
  defaultEnabled: false,
  register(ctx) {
    ctx.register({
      id: 'team-pane',
      area: 'panes',
      title: 'Autonomous Team',
      data: { placement: 'right', width: '320px' },
      render: () => jsx(TeamPane, {})
    })
    ctx.register({
      id: 'team-settings',
      area: 'settings.plugins',
      title: 'Autonomous Team',
      render: () => jsx('div', {
        className: 'p-3 text-sm text-(--ui-text-tertiary)',
        children: 'Role configuration and run controls will be enabled after the Hermes adapter contract is verified.'
      })
    })
  }
}
