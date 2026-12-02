import createMiddleware from "next-intl/middleware";
import { routing } from "./i18n/routing";

export default createMiddleware(routing);

// admin, API and files are not localized
export const config = { matcher: ["/((?!api|admin|_next|_vercel|.*\\..*).*)"] };
