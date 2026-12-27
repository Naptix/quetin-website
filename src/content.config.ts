import { defineCollection } from 'astro:content';
import { glob } from 'astro/loaders';
import { z } from 'astro/zod';

/** One Markdown file per kind of meat. The body is the story; the frontmatter holds the facts. */
const vlees = defineCollection({
  loader: glob({ pattern: '*.md', base: './src/content/vlees' }),
  schema: ({ image }) =>
    z.object({
      title: z.string(),
      order: z.number(),
      summary: z.string(),
      description: z.string(),
      origin: z.string(),
      drawing: image(),
      drawingAlt: z.string(),
      /** Large photo at the top; without one the drawing takes its place. */
      photo: image().optional(),
      photoAlt: z.string().optional(),
      listTitle: z.string(),
      numbered: z.boolean().default(false),
      items: z.array(z.object({ name: z.string(), use: z.string().optional() })),
      note: z.string().optional(),
    }),
});

export const collections = { vlees };
