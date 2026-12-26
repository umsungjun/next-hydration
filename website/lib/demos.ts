export interface Demo {
  name: string;
  title: string;
  description: string;
}

export const demos: Demo[] = [
  {
    name: 'clock',
    title: 'A date or a time',
    description:
      'The server formats it in its own time zone and at its own moment. The browser gets a different string.',
  },
  {
    name: 'login',
    title: 'Something only the browser knows',
    description:
      'The page checks localStorage or window while it renders, so the browser picks a different element.',
  },
  {
    name: 'email',
    title: 'A CDN that rewrites HTML',
    description:
      'Your server sends an email address. The CDN replaces it before the page reaches the visitor.',
  },
  {
    name: 'extension',
    title: 'A browser extension',
    description:
      'The extension adds its own element before React starts. Your code is fine, and the report shows that.',
  },
  {
    name: 'nesting',
    title: 'A div inside a paragraph',
    description:
      'HTML does not allow it, so the browser closes the paragraph early and moves the div out.',
  },
  {
    name: 'two',
    title: 'Two at the same time',
    description:
      'Each Suspense boundary fails on its own. You get one report for each.',
  },
];
