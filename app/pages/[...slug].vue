<script setup lang="ts">
const route = useRoute()

const { data: post } = await useAsyncData(`post:${route.path}`, () =>
  queryCollection('content').path(route.path).first()
)

if (!post.value) {
  throw createError({ statusCode: 404, statusMessage: 'Post not found', fatal: true })
}

useSeoMeta({
  title: post.value.title,
  description: post.value.description,
  // Drafts (`*.draft.md`) are reachable by direct link only: keep them out
  // of search engines too.
  robots: post.value.stem.endsWith('.draft') ? 'noindex, nofollow' : undefined
})
</script>

<template>
  <article v-if="post" class="post">
    <NuxtLink to="/" class="back">« back to all posts</NuxtLink>

    <header class="article-head">
      <h1>{{ post.title }}</h1>
      <time v-if="post.date" class="meta">{{ formatDate(post.date) }}</time>
    </header>

    <div class="prose">
      <ContentRenderer :value="post" />
    </div>

    <NuxtLink to="/" class="back back--end">« back to all posts</NuxtLink>
  </article>
</template>
