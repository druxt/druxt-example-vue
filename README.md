# Druxt example: Vue

A meal planner that uses [Druxt](https://druxtjs.org) in a plain Vue 2 app, without Nuxt. Drag a recipe onto a day, and the totals and shopping list follow.

[![A week of recipes in the meal planner, with the recipe library, the totals and the shopping list](docs/plan.webp)](https://stackblitz.com/github/druxt/druxt-example-vue/tree/1.0.x?file=src/pages/Planner.vue&view=preview)

## Try it

[![Open in StackBlitz](https://developer.stackblitz.com/img/open_in_stackblitz_small.svg)](https://stackblitz.com/github/druxt/druxt-example-vue/tree/1.0.x?file=src/pages/Planner.vue&view=preview)

Or on your own machine, with Node.js 20 or later:

```bash
npm install
npm run dev
```

Open <http://localhost:3002>. The recipes are [recorded responses](https://www.npmjs.com/package/decoupled-drupal-mock) from Umami, Drupal's demo site, so you don't need a Drupal site.

## What it shows

- Druxt's client and Vuex store outside Nuxt, set up by hand in `src/main.js`
- One Druxt dependency: the `druxt` package
- Recipes read with one store action, `druxt/getCollection`, and drawn as plain HTML
- Dragging, with a click and keyboard equivalent

## Use your own Drupal

```bash
DRUXT_BASE_URL=https://drupal.example.com npm run dev
```

The site needs the Umami demo content, the [Druxt module](https://www.drupal.org/project/druxt) and the `druxt_thumb_4_3` image style.

For a build made with `npm run build`, have your web server pass `/jsonapi`, `/en/jsonapi` and `/sites/default/files` to Drupal.

## Tests

```bash
npx playwright install chromium
npm test
```

## Licence

[MIT](LICENSE)
