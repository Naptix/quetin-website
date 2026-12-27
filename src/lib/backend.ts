const url = import.meta.env.PUBLIC_SUPABASE_URL;
const key = import.meta.env.PUBLIC_SUPABASE_KEY;

/**
 * The shared order database (Supabase). Null when it is not configured: the site then runs as a
 * demo with sample orders in the browser. Both values are public; the database rules protect the data.
 */
export const BACKEND = url && key ? { url, key } : null;
