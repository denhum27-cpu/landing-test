// Зводить номер до +380XXXXXXXXX або повертає null. Працює і в браузері, і на сервері.
export function normalizePhone(input) {
  const raw = String(input ?? "").trim();
  if (!/^\+?[\d\s().-]+$/.test(raw)) return null;
  let d = raw.replace(/\D/g, "");
  if (d.length === 13 && d.startsWith("3800")) d = "380" + d.slice(4); // +380 067...
  else if (!raw.startsWith("+")) {
    if (d.length === 9) d = "380" + d;
    else if (d.length === 10 && d[0] === "0") d = "38" + d;
    else if (d.length === 11 && d.startsWith("80")) d = "3" + d;
  }
  return /^380[3-9]\d{8}$/.test(d) ? "+" + d : null;
}
