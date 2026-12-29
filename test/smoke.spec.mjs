// The Meal Planner on the Umami mock: the library arrives from Drupal's
// JSON:API through Druxt's store, and the plan's totals follow each change.
import { expect, test } from '@playwright/test'

const rows = (page) => page.getByTestId('mp-row')
const count = (page) => page.getByTestId('mp-week-count')

test('the recipe library comes from Drupal, through this origin alone', async ({
  page,
  baseURL,
}) => {
  const elsewhere = []
  page.on('request', (request) => {
    const url = new URL(request.url())
    if (
      url.protocol.startsWith('http') &&
      url.origin !== new URL(baseURL).origin
    )
      elsewhere.push(request.url())
  })

  await page.goto('/')
  await expect(page.getByRole('heading', { level: 1 })).toHaveText(
    'Meal Planner',
  )
  await expect(rows(page).first()).toBeVisible()
  expect(await rows(page).count()).toBeGreaterThanOrEqual(10)

  // A thumbnail is one of Drupal's files, so it has to load, not just be
  // in the page.
  const image = rows(page).first().locator('img')
  await expect(image).toBeVisible()
  await expect
    .poll(() => image.evaluate((element) => element.naturalWidth))
    .toBeGreaterThan(0)

  expect(elsewhere).toEqual([])
})

test('placing and removing recipes updates the totals', async ({ page }) => {
  await page.goto('/')

  // Select, then place: the path a touch screen or a keyboard takes.
  await rows(page).first().click()
  await expect(page.getByTestId('mp-selected-hint')).toBeVisible()
  await page.locator('[data-testid="mp-day"][data-day="Mon"]').click()
  await expect(
    page.locator('[data-testid="mp-item"][data-day="Mon"]'),
  ).toHaveCount(1)
  await expect(count(page)).toHaveText('1')

  // Dragging places through the same store action.
  await rows(page)
    .nth(1)
    .dragTo(page.locator('[data-testid="mp-day"][data-day="Tue"]'))
  await expect(
    page.locator('[data-testid="mp-item"][data-day="Tue"]'),
  ).toHaveCount(1)
  await expect(count(page)).toHaveText('2')

  await expect(page.getByTestId('mp-week-time')).not.toHaveText('0h 0m')
  await expect(page.getByTestId('mp-shopping-item').first()).toBeVisible()

  await page.getByTestId('mp-remove').first().click()
  await expect(count(page)).toHaveText('1')
})

test('a category chip narrows the library', async ({ page }) => {
  await page.goto('/')
  await expect(rows(page).first()).toBeVisible()
  const all = await rows(page).count()

  await page.locator('[data-testid="mp-chip"][data-cat="Desserts"]').click()
  await expect.poll(() => rows(page).count()).toBeLessThan(all)
  expect(await rows(page).count()).toBeGreaterThan(0)
})

test('any other path is not found', async ({ page }) => {
  await page.goto('/en/recipes')
  await expect(page.getByRole('heading', { level: 1 })).toHaveText('Not found')
})

test('a recipe can be placed with the keyboard alone', async ({ page }) => {
  await page.goto('/')

  const row = rows(page).first()
  await row.focus()
  await page.keyboard.press('Enter')
  await expect(row).toHaveAttribute('aria-pressed', 'true')

  // Tab goes on to a day, whose button places what is selected.
  const day = page.getByRole('button', { name: /^Wed.*Place the selected/ })
  await day.focus()
  await page.keyboard.press('Space')
  await expect(
    page.locator('[data-testid="mp-item"][data-day="Wed"]'),
  ).toHaveCount(1)
  await expect(count(page)).toHaveText('1')
})

test('dropping anything but a recipe places nothing', async ({ page }) => {
  await page.goto('/')
  await expect(rows(page).first()).toBeVisible()
  // `constructor` is a name every object has, and not a recipe's.
  const day = page.locator('[data-testid="mp-day"][data-day="Thu"]')
  const highlight = /bg-\[#fef2f0\]/
  for (const text of ['hello', 'constructor']) {
    await day.dispatchEvent('dragenter')
    await expect(day).toHaveClass(highlight)
    await day.evaluate((element, dropped) => {
      const dataTransfer = new DataTransfer()
      dataTransfer.setData('text/plain', dropped)
      element.dispatchEvent(
        new DragEvent('drop', { dataTransfer, bubbles: true }),
      )
    }, text)
    await expect(day).not.toHaveClass(highlight)
  }
  await expect(count(page)).toHaveText('0')
})

test('a thumbnail that is missing shows the original', async ({ page }) => {
  await page.route('**/styles/**', (route) => route.fulfill({ status: 404 }))
  await page.goto('/')
  const image = rows(page).first().locator('img')
  await expect(image).toBeVisible()
  await expect
    .poll(() => image.evaluate((element) => element.naturalWidth))
    .toBeGreaterThan(0)
})

test('a thumbnail comes from where Drupal keeps its files', async ({
  page,
}) => {
  await page.route('**/jsonapi/node/recipe**', async (route) => {
    const response = await route.fetch()
    const body = (await response.text()).replaceAll(
      '/sites/default/files/',
      '/sites/cms.example.com/files/',
    )
    await route.fulfill({ response, body })
  })
  const styled = page.waitForRequest(
    '**/sites/cms.example.com/files/styles/druxt_thumb_4_3/public/*.jpg',
  )
  await page.goto('/')
  await styled
})

test('it says when Drupal does not answer', async ({ page }) => {
  await page.route('**/jsonapi**', (route) => route.fulfill({ status: 503 }))
  await page.goto('/')
  await expect(page.getByText("Couldn't reach the backend.")).toBeVisible()
  await expect(rows(page)).toHaveCount(0)
})

// The sizes an online editor gives the app: beside the code, then on its own.
for (const width of [287, 390, 974]) {
  test(`at ${width} pixels, a recipe and the whole week are in view together`, async ({
    page,
  }) => {
    await page.setViewportSize({ width, height: 608 })
    await page.goto('/')
    const row = rows(page).first()
    await expect(row).toBeInViewport({ ratio: 1 })
    const days = page.getByTestId('mp-day')
    await expect(days).toHaveCount(7)
    for (const day of await days.all())
      await expect(day).toBeInViewport({ ratio: 1 })

    await row.dragTo(page.locator('[data-testid="mp-day"][data-day="Fri"]'))
    await expect(
      page.locator('[data-testid="mp-item"][data-day="Fri"]'),
    ).toHaveCount(1)
    expect(await page.evaluate(() => window.scrollY)).toBe(0)

    expect(
      await page.evaluate(() => document.documentElement.scrollWidth),
    ).toBeLessThanOrEqual(width)
  })
}

for (const width of [287, 974, 1280]) {
  test(`at ${width} pixels, the recipes follow the week and stop where it ends`, async ({
    page,
  }) => {
    await page.setViewportSize({ width, height: 608 })
    await page.goto('/')
    const day = (name) =>
      page.locator(`[data-testid="mp-day"][data-day="${name}"]`)
    for (let i = 0; i < 6; i++) {
      await rows(page).nth(i).click()
      await day(i % 2 ? 'Mon' : 'Tue')
        .getByRole('button')
        .first()
        .click()
    }
    const library = page.getByRole('region', { name: 'Recipe library' })
    const box = (of) => of.evaluate((el) => el.getBoundingClientRect().toJSON())

    await day('Mon').evaluate((el) =>
      window.scrollTo(0, el.getBoundingClientRect().top + window.scrollY + 20),
    )
    expect((await box(library)).top).toBeCloseTo(8, 0)

    // What comes after the week is not under the recipes.
    const after = page.getByRole('heading', { name: 'Shopping list' })
    await after.evaluate((el) => el.scrollIntoView({ block: 'start' }))
    const [list, next] = [await box(library), await box(after)]
    expect(list.bottom <= next.top || list.right <= next.left).toBe(true)
  })
}

test('a title of one long word stays in its card', async ({ page }) => {
  await page.route('**/jsonapi/node/recipe**', async (route) => {
    const response = await route.fetch()
    const json = await response.json()
    json.data[0].attributes.title = 'Rindfleischetikettierungsgesetz'.repeat(2)
    await route.fulfill({ response, json })
  })
  await page.setViewportSize({ width: 287, height: 608 })
  await page.goto('/')
  const row = rows(page).filter({ hasText: 'Rindfleisch' })
  await row.click()
  await page
    .locator('[data-testid="mp-day"][data-day="Mon"]')
    .getByRole('button')
    .first()
    .click()
  for (const el of [row, page.getByTestId('mp-item')])
    expect(await el.evaluate((e) => e.scrollWidth - e.clientWidth)).toBe(0)
  expect(
    await page.evaluate(() => document.documentElement.scrollWidth),
  ).toBeLessThanOrEqual(287)
})
