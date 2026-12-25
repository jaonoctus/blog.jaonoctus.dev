<script setup lang="ts">
const { data: posts } = await useAsyncData('posts', () => {
  // Drafts are files named `*.draft.md`. They keep their normal URL (Nuxt
  // Content strips `.draft` from the path). In production they stay off the
  // post list; in dev they are listed so they are easy to preview.
  let query = queryCollection('content')
  if (!import.meta.dev) query = query.where('stem', 'NOT LIKE', '%.draft')
  return query.order('date', 'DESC').all()
})

useSeoMeta({
  title: "@jaonoctus' blog",
  description: 'Tenho medo de falar que faço programa e as pessoas pensarem que entendo de computação.'
})

const special = ref<SpecialEvent | null>(null)
onMounted(() => {
  special.value = specialEventOn(brazilToday())
})
</script>

<template>
  <div>
    <a
      href="https://bitcoincore.org"
      target="_blank"
      rel="noopener noreferrer"
      class="gif gif--banner"
      aria-label="Bitcoin Core (opens in a new tab)"
    />
    <div
      v-if="special"
      class="gif gif--special"
      :class="`gif--${special}`"
      role="img"
      :aria-label="SPECIAL_EVENT_LABELS[special]"
    />

    <h1 class="section-title">Posts</h1>

    <section class="post-list">
      <article v-for="(post, i) in posts" :key="post.path" class="post-item">
        <h2>
          <NuxtLink :to="post.path">{{ post.title }}</NuxtLink>
          <span v-if="i === 0" class="gif gif--new" role="img" aria-label="new" />
        </h2>
        <p v-if="post.description" class="excerpt">{{ post.description }}</p>
        <time v-if="post.date" class="meta">{{ formatDate(post.date) }}</time>
      </article>
    </section>
  </div>
</template>
