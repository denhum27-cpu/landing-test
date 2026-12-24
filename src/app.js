import { normalizePhone } from "./phone.js";

const UTM = ["utm_source", "utm_medium", "utm_campaign", "utm_content", "utm_term"];
const form = document.getElementById("lead-form");
const order = document.getElementById("order");
const status = document.getElementById("form-status");
const button = form.querySelector("button");
const buttonText = button.textContent;

// Мітки реклами переживають перехід на політику й назад.
function getUtm() {
  const q = new URLSearchParams(location.search);
  const now = Object.fromEntries(UTM.filter((k) => q.get(k)).map((k) => [k, q.get(k).slice(0, 150)]));
  try {
    if (Object.keys(now).length) sessionStorage.setItem("utm", JSON.stringify(now));
    else return JSON.parse(sessionStorage.getItem("utm")) || {};
  } catch { /* сховище вимкнено */ }
  return now;
}
const utm = getUtm();

function setError(field, message) {
  document.getElementById(`${field}-error`).textContent = message;
  form.elements[field].setAttribute("aria-invalid", String(Boolean(message)));
}
const checks = {
  name: (v) => (v.trim().length >= 2 ? "" : "Напиши своє ім'я"),
  phone: (v) => (normalizePhone(v) ? "" : "Перевір номер: +380 і ще 9 цифр"),
};
for (const field of Object.keys(checks)) {
  form.elements[field].addEventListener("input", () => setError(field, ""));
}
form.elements.phone.addEventListener("blur", (e) => {
  const phone = normalizePhone(e.target.value);
  if (phone) e.target.value = phone.replace(/(\+380)(\d\d)(\d{3})(\d\d)(\d\d)/, "$1 $2 $3 $4 $5");
});

let sending = false;
form.addEventListener("submit", async (e) => {
  e.preventDefault();
  if (sending) return;
  status.textContent = "";
  const errors = Object.keys(checks).filter((f) => {
    const message = checks[f](form.elements[f].value);
    setError(f, message);
    return message;
  });
  if (errors.length) return form.elements[errors[0]].focus();

  sending = true;
  button.disabled = true;
  button.textContent = "Надсилаємо…";
  let ok = false;
  try {
    const res = await fetch("/api/lead", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        name: form.elements.name.value,
        phone: form.elements.phone.value,
        extra_field: form.elements.extra_field.value,
        utm,
      }),
    });
    ok = res.ok && (await res.json()).ok === true;
  } catch { /* нема мережі */ }

  if (!ok) {
    sending = false;
    button.disabled = false;
    button.textContent = buttonText;
    status.textContent = form.dataset.error;
    return;
  }

  // Lead лише після підтвердженої доставки заявки.
  try {
    window.fbq?.("track", "Lead", {
      content_name: form.dataset.product,
      value: Number(form.dataset.price),
      currency: "UAH",
    });
  } catch { /* піксель не має ламати форму */ }
  document.getElementById("order-form").hidden = true;
  const thanks = document.getElementById("thanks");
  thanks.hidden = false;
  thanks.focus({ preventScroll: true });
  order.scrollIntoView({ block: "start" });
});

// Нижня кнопка видима лише між головним екраном і формою, щоб кнопки не дублювались.
if ("IntersectionObserver" in window) {
  const bar = document.getElementById("buy-bar");
  const seen = new Map();
  const observer = new IntersectionObserver((entries) => {
    for (const e of entries) seen.set(e.target, e.isIntersecting || (e.target === order && e.boundingClientRect.top < 0));
    bar.classList.toggle("off", [...seen.values()].some(Boolean));
  });
  observer.observe(order);
  observer.observe(document.querySelector(".hero .btn"));
}
