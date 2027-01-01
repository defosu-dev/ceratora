// app/share/route.ts

/**
 * The service worker answers "Share" from a phone, so files never get here.
 * Without it, this only opens the page; the files are not read.
 */
export const POST = () => new Response(null, { status: 303, headers: { Location: "/image-tools" } });
