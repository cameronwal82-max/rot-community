export async function register() {
  if (process.env.NEXT_RUNTIME === "nodejs") {
    const { startWeeklyRefresh } = await import("./lib/refresh");
    startWeeklyRefresh();
  }
}
