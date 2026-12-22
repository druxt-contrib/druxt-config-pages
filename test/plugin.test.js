import { transformSync } from '@babel/core'
import { readFileSync } from 'fs'
import template from 'lodash/template'
import { join } from 'path'

// Render, compile and run the plugin template, as a Nuxt build does.
const install = (configPages) => {
  const source = readFileSync(join(__dirname, '../templates/plugin.js'), 'utf8')
  // Nuxt's own delimiter, which leaves the plugin's template literals alone.
  const rendered = template(source, { interpolate: /<%=([\s\S]+?)%>/g })({
    options: { configPages },
  })
  const { code } = transformSync(rendered, { filename: 'plugin.js' })
  const exports = {}
  new Function('exports', code)(exports)

  const store = { state: {}, getters: {} }
  store.registerModule = (namespace, { state, getters }) => {
    store.state[namespace] = state()
    for (const name of Object.keys(getters)) {
      Object.defineProperty(store.getters, `${namespace}/${name}`, {
        get: () => getters[name](store.state[namespace]),
      })
    }
  }

  let plugin
  exports.default({ store }, (name, value) => (plugin = value))
  return { plugin, store }
}

const page = (value) => ({
  attributes: { label: 'Not a field', field_bar: value },
  relationships: { field_file: { data: { id: '1', type: 'file--file' } } },
})

describe('DruxtConfigPages Nuxt plugin', () => {
  test('Multiple config pages', () => {
    const { plugin, store } = install({ foo: page('one'), baz: page('two') })

    expect(plugin.get('foo')).toEqual({
      bar: 'one',
      file: { id: '1', type: 'file--file' },
    })
    expect(plugin.get('baz.bar')).toBe('two')
    expect(store.getters['druxtConfigPages/baz'].bar).toBe('two')
  })

  // Drupal allows a machine name to start with a digit.
  test('Machine name that is not a JavaScript identifier', () => {
    const { plugin } = install({ '404_page': page('one') })

    expect(plugin.get('404_page.bar')).toBe('one')
  })
})
