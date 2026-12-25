// The iPad app (ios/) adds PitchIQApp to its user agent. In it there is no sign-up, price, checkout or billing: signing in
// stays, and accounts and payments are the website's. This hides them; it isn't a permission check. Tests: in_app.test.ts.
export const isAppAgent = (ua: string | null | undefined) => !!ua && ua.includes("PitchIQApp");

/** pages the app never shows: the public home page (it has the price), starting an organization, and billing */
export const hiddenInApp = (path: string) => path === "/" || /^\/app\/(new|billing)(\/|$)/.test(path);
