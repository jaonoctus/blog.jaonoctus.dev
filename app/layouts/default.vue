<script setup lang="ts">
const brandWords = ['@jaonoctus\'', 'blog']

const theme = ref<Theme>('dark')

onMounted(() => {
  theme.value = document.documentElement.classList.contains('light') ? 'light' : 'dark'
})

function toggleTheme() {
  const root = document.documentElement
  const next: Theme = root.classList.contains('light') ? 'dark' : 'light'
  root.classList.remove('dark', 'light')
  root.classList.add(next)
  theme.value = next
  try {
    localStorage.setItem(THEME_STORAGE_KEY, next)
  } catch {
    return
  }
}

useHead({
  meta: [{ name: 'theme-color', content: () => THEME_COLORS[theme.value] }]
})
</script>

<template>
  <div class="site">
    <header class="hero">
      <span class="gif gif--mug" aria-hidden="true" />
      <span class="gif gif--own" aria-hidden="true" />
      <NuxtLink to="/" class="brand" aria-label="@jaonoctus' blog">
        <span class="wordart" aria-hidden="true">
          <span v-for="word in brandWords" :key="word" class="wordart__word"><span
            v-for="(letter, i) in word"
            :key="i"
            class="wordart__l"
          >{{ letter }}</span></span>
        </span>
      </NuxtLink>
      <nav class="site-nav">
        <a href="https://jaonoctus.dev" class="nav-link">About</a>
        <a href="/feed.xml" class="nav-link rss">RSS</a>
        <button
          type="button"
          class="theme-toggle"
          :aria-label="theme === 'dark' ? 'Switch to light theme' : 'Switch to dark theme'"
          @click="toggleTheme"
        >
          <span class="theme-toggle__opt theme-toggle__opt--dark" aria-hidden="true">dark</span>
          <span class="theme-toggle__opt theme-toggle__opt--light" aria-hidden="true">light</span>
        </button>
      </nav>
    </header>
    <div class="strip strip--fire" aria-hidden="true" />

    <div class="frame">
      <main class="stage">
        <div class="sheet">
          <slot />
        </div>
      </main>

      <div class="strip strip--skulls" aria-hidden="true" />
      <footer class="basement">
        <span class="gif gif--wizard" aria-hidden="true" />
        <span class="gif gif--sk8" aria-hidden="true" />
        <div class="site-footer">
          <span class="footer-line">
            <a
              href="https://commons.wikimedia.org/wiki/File:Copying_is_not_theft.ogv"
              target="_blank"
              rel="noopener noreferrer"
            >Copying is not theft</a>
            <span class="footer-sep">&middot;</span>
            <span class="footer-license">
              This work is licensed under <a
                href="https://creativecommons.org/licenses/by/4.0/"
                target="_blank"
                rel="license noopener noreferrer"
              >CC BY 4.0</a>.
            </span>
          </span>
          <span class="footer-line">
            <span>by <a
              href="https://jaonoctus.dev"
              class="footer-name"
            >jaonoctus</a> with <span class="footer-love">love</span></span>
            <span class="footer-sep">|</span>
            <a
              href="https://github.com/jaonoctus/blog.jaonoctus.dev"
              target="_blank"
              rel="noopener noreferrer"
            >Github</a>
          </span>
          <p class="footer-counter">
            <span class="spin spin--at" aria-hidden="true" />
            You are visitor
            <span class="counter" role="img" aria-label="1337">
              <span>0</span><span>0</span><span>1</span><span>3</span><span>3</span><span>7</span>
            </span>
          </p>
          <p class="footer-note">(the counter is fake. nothing here counts you)</p>
          <div class="badges" aria-hidden="true">
            <span class="gif gif--flag" />
            <span class="gif gif--coffee" />
            <span class="gif gif--padlock" />
          </div>
        </div>
      </footer>
    </div>
  </div>
</template>
