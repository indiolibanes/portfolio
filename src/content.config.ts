import { defineCollection } from 'astro:content';
import { glob } from 'astro/loaders';
import { z } from 'astro/zod';
const publications=defineCollection({
  loader:glob({base:'./src/content/publications',pattern:'*.md'}),
  schema:z.object({
    title:z.string().min(1), description:z.string().min(1), pubDate:z.coerce.date(),
    updatedDate:z.coerce.date().optional(), type:z.enum(['Essay','Note','Reading']),
    status:z.enum(['draft','published','seedling','growing','evergreen','archive']),
    language:z.string().min(2), origin:z.literal('authored').default('authored'),
    author:z.string().optional(), topics:z.array(z.string()).default([]),
    featured:z.boolean().default(false),
  })
});
export const collections={publications};
