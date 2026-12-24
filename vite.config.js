import { defineConfig } from 'vite'
import vue2 from '@vitejs/plugin-vue2'

// The Drupal to read: DRUXT_BASE_URL, or BASE_URL as the other Druxt
// examples call it.
const named = [process.env.DRUXT_BASE_URL, process.env.BASE_URL]
  .map((value) => String(value || '').trim())
  .find(Boolean)

/**
 * Serves decoupled-drupal-mock's Umami preset, for when no Drupal is named.
 *
 * The mock takes a free port of this machine once Vite has its own. An
 * online editor previews the first port a project opens, and that has to be
 * the app. The mock stops with this process.
 *
 * @param {{ target?: string }[]} proxies - The options of each proxy that
 *   goes to the mock. They are given its address when it has one.
 * @returns {import('vite').Plugin} The plugin.
 */
const mock = (proxies) => {
  const start = async (server) => {
    const { createDrupal } = await import('decoupled-drupal-mock')
    const { listen } = await import('decoupled-drupal-mock/serve')
    const { default: umami, dir } = await import('decoupled-drupal-mock-umami')
    const drupal = createDrupal(umami())
    server.httpServer?.once('listening', async () => {
      try {
        const { url } = await listen(drupal, 0, '127.0.0.1', {
          files: dir,
          rebase: true,
        })
        for (const options of proxies) options.target = url
      } catch (error) {
        server.config.logger.error(`The mock did not start: ${error.message}`)
      }
    })
  }
  return {
    name: 'druxt-mock',
    apply: 'serve',
    configureServer: start,
    configurePreviewServer: start,
  }
}

// Same proxy rationale as the other examples: JSON:API/router/file requests
// must go through this app's own origin, not an absolute backend URL, or
// they break for anyone viewing this app through a different origin than
// the backend (e.g. a tunnel). Nuxt's druxt-router/druxt modules set this
// up automatically via @nuxtjs/proxy; without Nuxt, it's Vite's own
// server.proxy option, configured by hand.
/**
 * Takes one line out of the `druxt` package for a production build.
 *
 * The package's Nuxt module ends with `DruxtNuxtModule.meta =
 * require('../package.json')`, in the same file as the client and the store.
 * A browser has no `require`, and the app never calls the Nuxt module, so
 * the build gives the assignment an empty object. The development server
 * needs no help: Vite bundles dependencies with esbuild there, which reads
 * the JSON file in.
 *
 * @returns {import('vite').Plugin} The plugin.
 */
const withoutNuxtModuleMeta = () => ({
  name: 'druxt-without-nuxt-module-meta',
  apply: 'build',
  transform(code, id) {
    if (!/[\\/]druxt[\\/]dist[\\/]druxt\.esm\.js$/.test(id.split('?')[0]))
      return
    return {
      code: code.replace(/require\((['"])\.\.\/package\.json\1\)/g, '({})'),
      map: null,
    }
  },
})

const PATHS = [
  '/jsonapi',
  '/en/jsonapi',
  '/es/jsonapi',
  '/router/translate-path',
  '/sites/default/files',
]

export default defineConfig(({ command }) => {
  // A build reads no Drupal: the app asks its own origin, and the server in
  // front of it decides where that goes.
  if (command !== 'serve') return config({})
  const proxyTo = (options) =>
    Object.fromEntries(PATHS.map((path) => [path, options]))
  if (named) return config(proxyTo(named))
  // The proxy reads its target on each request, so the mock's address can
  // arrive after the proxy is made. The one here is never asked.
  const proxies = []
  return config(
    proxyTo({
      target: 'http://127.0.0.1',
      configure: (proxy, options) => proxies.push(options),
    }),
    [mock(proxies)]
  )
})

const config = (proxy, plugins = []) => ({
  plugins: [vue2(), withoutNuxtModuleMeta(), ...plugins],
  resolve: {
    alias: {
      // `druxt`'s package entry exports both browser-safe code (DruxtClient,
      // DruxtStore) and its Nuxt-module code (DruxtNuxtModule) from the same
      // bundled file, and the Nuxt-module half imports Node's `path` module
      // at the top level - so importing anything from `druxt` pulls in that
      // import too, even though DruxtClient/DruxtStore themselves never use
      // it. Vite has no Node `path` built into the browser and throws on
      // first access; path-browserify is a drop-in polyfill that satisfies
      // the import without needing druxt.js's package structure to change.
      path: 'path-browserify',
    },
  },
  server: {
    host: true,
    // The port the smoke spec expects. `--port` moves it.
    port: 3002,
    strictPort: true,
    proxy,
    // Vite rejects requests whose Host header isn't localhost or an IP by
    // default, which blocks a tunnel or an online editor's preview address.
    allowedHosts: true,
  },
  preview: {
    host: true,
    proxy,
    allowedHosts: true,
  },
})
