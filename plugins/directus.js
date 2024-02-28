// import { createDirectus } from '@directus/sdk';
// import { rest, readItem, readItems, createItem, createItems } from '@directus/sdk/rest';

import {
  createDirectus,
  rest,
  readItem,
  readItems,
  createItem,
  createItems,
} from '@directus/sdk'

const directus = createDirectus('https://manage.so-tier.com').with(rest())

export default defineNuxtPlugin(() => {
  return {
    provide: { directus, readItem, readItems, createItem, createItems },
  }
})
