/** Identifies this deployment (git commit on Vercel). Inlined at build time for the browser too. */
export const BUILD_ID: string = process.env.NEXT_PUBLIC_BUILD_ID || 'dev';
