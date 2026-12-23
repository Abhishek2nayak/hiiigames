/** Admin pages are off in the public Studio. Run a second copy behind your own login wall with this set. */
export const adminEnabled = () => process.env.ADMIN_ENABLED === "1" || process.env.NODE_ENV === "development";
