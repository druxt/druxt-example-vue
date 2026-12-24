# Druxt example: Vue

A meal planner built with [Druxt](https://druxtjs.org) in a Vue 2 app, with no Nuxt. Drag one of Umami's recipes onto a day of the week, and the total time, the busiest day, the category mix and the shopping list follow.

[Open in StackBlitz](https://stackblitz.com/github/druxt/druxt-example-vue/tree/1.0.x)

## What it shows

- `DruxtClient` and Druxt's Vuex store module outside Nuxt. `src/main.js` does by hand what Druxt's Nuxt module does for a Nuxt site.
- One Druxt dependency, the `druxt` package. The app reads recipes with the `druxt/getCollection` store action and renders them as plain HTML, so it needs none of the router, menu, entity or views packages.
- Nuxt's `fetch()` hook, replaced by the mixin in `src/fetchMixin.js`. It is the only part of Nuxt the app has to stand in for.
- Dragging, and a click or keyboard equivalent, through the same store action. Every total is derived from the plan in the store, with no further request.
- Tailwind CSS utility classes for all of the styling.

## Run it

```bash
npm install
npm run dev
```

The app is at `http://localhost:3002`. It needs Node.js 18 or later.

With no Drupal named, `npm run dev` starts [decoupled-drupal-mock](https://www.npmjs.com/package/decoupled-drupal-mock) with its Umami preset, a recording of Drupal's demo site, and reads that.

## Read a real Drupal

Set `DRUXT_BASE_URL` to the address of a Drupal site with the Umami demo content and the [Druxt module](https://www.drupal.org/project/druxt):

```bash
DRUXT_BASE_URL=https://cms.example.com npm run dev
```

The browser never calls Drupal itself. Vite's development server passes the JSON:API and file requests on, as `@nuxtjs/proxy` does for a Nuxt site, so the app works the same through a tunnel or an online editor. The recipe thumbnails use the `druxt_thumb_4_3` image style, which the backend has to provide. The mock answers a style's address with the original image.

A build made with `npm run build` asks its own origin too, so the server in front of it has to pass `/jsonapi`, `/en/jsonapi` and `/sites/default/files` to Drupal.

## Why Vite needs two workarounds

The `druxt` package's entry exports its Nuxt module beside `DruxtClient` and `DruxtStore`. The Nuxt module imports Node's `path`, which a browser does not have, so `vite.config.js` aliases `path` to `path-browserify`. The module also ends with `require('../package.json')`. The development server reads that file in by itself, and for a production build `vite.config.js` replaces the call with an empty object. The app never calls the Nuxt module, so nothing reads the result.

## Tests

```bash
npx playwright install chromium
npm test
```

`test/smoke.spec.mjs` starts the app on the mock and checks the library, placing and removing a recipe, the category filter and the not-found page.

## Licence

[MIT](LICENSE)
