<template>
  <div class="min-h-screen flex flex-col">
    <header
      class="flex items-center px-4 lg:px-8 py-2.5 lg:py-6 border-b border-gray-200"
    >
      <!-- Text, not Umami's logo: the logo is a file of Drupal core, which
           a Drupal serves and the mock does not. -->
      <span
        class="text-base lg:text-xl font-semibold tracking-tight text-gray-900"
        >Umami</span
      >
    </header>

    <!-- One tool on one page: no site menu and no breadcrumb, and the
         planner's two panes fill the width. -->
    <main class="flex-1 w-full px-4 lg:px-8 py-4 lg:py-10">
      <router-view />
    </main>

    <footer
      class="px-4 lg:px-8 py-8 border-t border-gray-200 text-sm text-gray-500"
    >
      Meal Planner: a Druxt example in Vue and Tailwind CSS, without Nuxt.
    </footer>
  </div>
</template>
