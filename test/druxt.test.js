/** @jest-environment node */
import 'regenerator-runtime/runtime'
import { createServer } from 'http'
import NuxtModule from '../src/index'

// The other tests use a mock of druxt. This one reads a config page through the
// installed release, so it fails on one the module doesn't work with.
jest.unmock('druxt')

describe('DruxtConfigPages with the installed Druxt', () => {
  let server
  let baseUrl

  beforeAll(async () => {
    server = createServer((req, res) => {
      const { pathname } = new URL(req.url, 'http://localhost')
      const href = `${baseUrl}/jsonapi/config_pages/test`
      const body = {
        '/jsonapi': { data: [], links: { 'config_pages--test': { href } } },
        '/jsonapi/config_pages/test': {
          data: [
            { type: 'config_pages--test', attributes: { field_foo: 'bar' } },
          ],
        },
      }[pathname]
      res.writeHead(body ? 200 : 404, {
        'Content-Type': 'application/vnd.api+json',
      })
      res.end(JSON.stringify(body || { errors: [] }))
    })
    await new Promise((resolve) => server.listen(0, '127.0.0.1', resolve))
    baseUrl = `http://127.0.0.1:${server.address().port}`
  })

  afterAll(() => new Promise((resolve) => server.close(resolve)))

  test('Reads a config page from Drupal', async () => {
    const addPlugin = jest.fn()
    const nuxt = {
      addPlugin,
      options: { druxt: { baseUrl, configPages: { pages: ['test'] } } },
    }

    await NuxtModule.call(nuxt)

    expect(
      addPlugin.mock.calls[0][0].options.configPages.test.attributes
    ).toEqual({ field_foo: 'bar' })
  })
})
