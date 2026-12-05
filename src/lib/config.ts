export const websiteUrl = process.env.WEBSITE_URL ?? "http://localhost:3000";

export const supportEmail = "support@bluesparkstalents.com";

/** Used until the signed-in admin's own time zone is known (it always is once signed in). */
export const defaultTimeZone = "Asia/Kolkata";

/** Session cookie shared with apps/api and the other zones. */
export const sessionCookieName = process.env.AUTH_COOKIE_NAME ?? "bs_session";

/** "Keep me signed in" lifetime when the API doesn't send an expiry. */
export const rememberDays = 30;

export const userPageSize = 20;
export const companyPageSize = 15;
export const auditPageSize = 25;
