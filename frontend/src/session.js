export function sessionUptd() {
  try {
    const saved = sessionStorage.getItem("pkms-user");
    if (!saved) return 1;
    return JSON.parse(saved).role === "rehab" ? 0 : 1;
  } catch {
    return 1;
  }
}
