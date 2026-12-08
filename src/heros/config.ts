import type { Field } from 'payload'

import {
  FixedToolbarFeature,
  HeadingFeature,
  InlineToolbarFeature,
  lexicalEditor,
  TextStateFeature,
  defaultColors,
} from '@payloadcms/richtext-lexical'

import { linkGroup } from '@/fields/linkGroup'


export const hero: Field = {
  name: 'hero',
  type: 'group',
  fields: [
    {
      name: 'type',
      type: 'select',
      defaultValue: 'highImpact',
      label: 'Type',
      options: [
        { label: 'None', value: 'none' },
        { label: 'High Impact', value: 'highImpact' },
        { label: 'Medium Impact', value: 'mediumImpact' },
        { label: 'Low Impact', value: 'lowImpact' },
        { label: 'Slide', value: 'slide' },
      ],
      required: true,
    },
    {
      name: 'richText',
      type: 'richText',
      editor: lexicalEditor({
        features: ({ rootFeatures }) => {
          return [
            ...rootFeatures,
            HeadingFeature({ enabledHeadingSizes: ['h1', 'h2', 'h3', 'h4'] }),
            FixedToolbarFeature(),
            InlineToolbarFeature(),
            TextStateFeature({
              state: {
                color: {
                  primary: {
                    label: 'Primary',
                    css: {
                      color: 'purple',
                    },
                  },
                  arrowHighlighted: {
                    label: 'Arrow Highlighted',
                    css: {
                      color: 'blue',
                    },
                  },
                },
              },
            }),
          ]
        },
      }),
      label: false,
    },
    linkGroup({
      overrides: {
        maxRows: 2,
      },
    }),
    {
      name: 'media',
      type: 'upload',
      admin: {
        condition: (_, { type } = {}) => ['highImpact', 'mediumImpact', 'slide'].includes(type),
      },
      relationTo: 'media',
      required: false,
    },
    {
      name: 'imageVariant',
      type: 'select',
      label: 'Image Shape',
      defaultValue: 'rectangle',
      options: [
        { label: 'Rectangle', value: 'rectangle' },
        { label: 'Circle', value: 'circle' },
      ],
      admin: {
        condition: (_, { media, type } = {}) =>
          Boolean(media) && ['highImpact', 'slide'].includes(type),
      },
    },
    {
      name: 'mediaFit',
      type: 'select',
      label: 'Image Fit',
      defaultValue: 'cover',
      options: [
        { label: 'Object cover', value: 'cover' },
        { label: 'Object contain', value: 'contain' },
      ],
      admin: {
        condition: (_, { media, type } = {}) => Boolean(media) && type === 'mediumImpact',
      },
    },
    {
      // The high impact and slide heroes' fit. Not `mediaFit`: that field
      // defaults to cover and so holds "cover" on every hero ever saved,
      // circles included, which render as contain. Reading it here would
      // crop every existing circle image. Empty means the shape's own fit.
      name: 'imageFit',
      type: 'select',
      label: 'Image Fit',
      options: [
        { label: 'Object cover', value: 'cover' },
        { label: 'Object contain', value: 'contain' },
      ],
      admin: {
        condition: (_, { media, type } = {}) =>
          Boolean(media) && ['highImpact', 'slide'].includes(type),
        description:
          'Cover fills the frame and may crop the image; contain shows all of it. Leave empty for the shape’s default: contain for a circle, cover for a rectangle.',
        isClearable: true,
      },
    },
  ],
  label: false,
}
