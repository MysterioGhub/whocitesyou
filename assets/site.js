const { paymentLinks, formEndpoint, contactEmail, analytics } = window.WCY;
if (analytics.cloudflareToken) {
  const beacon = document.createElement("script");
  beacon.src = "https://static.cloudflareinsights.com/beacon.min.js";
  beacon.dataset.cfBeacon = JSON.stringify({
    token: analytics.cloudflareToken,
  });
  document.head.append(beacon);
}
document.querySelectorAll("[data-email]").forEach((link) => {
  link.href = "mailto:" + contactEmail;
  link.textContent = contactEmail;
});

const menu = document.querySelector("#menu");
if (menu) {
  const nav = document.querySelector("#links");
  menu.hidden = false;
  function expand(open) {
    menu.setAttribute("aria-expanded", open);
    nav.classList.toggle("open", open);
  }
  menu.onclick = () => expand(!nav.classList.contains("open"));
  nav.onclick = () => expand(false);
  document.addEventListener("keydown", (event) => {
    if (event.key === "Escape" && nav.classList.contains("open")) {
      expand(false);
      menu.focus();
    }
  });
}

const engines = [...document.querySelectorAll("[data-engine]")];
function selectEngine(active) {
  engines.forEach((button) => {
    button.setAttribute("aria-pressed", button === active);
    document.getElementById(button.dataset.engine).hidden = button !== active;
  });
}
if (engines.length) {
  engines[0].parentElement.hidden = false;
  selectEngine(engines[0]);
  engines.forEach((button, i) => {
    button.onclick = () => selectEngine(button);
    button.onkeydown = (event) => {
      const offset = { ArrowRight: 1, ArrowLeft: -1 }[event.key];
      if (!offset) return;
      event.preventDefault();
      const next = engines[(i + offset + engines.length) % engines.length];
      next.focus();
      selectEngine(next);
    };
  });
}

const choice = new URLSearchParams(location.search).get("plan");
const form = document.querySelector("form");
if (form) {
  form.action = formEndpoint;
  if ([...form.elements.plan.options].some((option) => option.value === choice))
    form.elements.plan.value = choice;
  document.querySelectorAll("[data-free]").forEach((link) => {
    link.onclick = () => {
      form.elements.plan.value = "free";
    };
  });
}
const orders = [...document.querySelectorAll("[data-order]")];
const selected = orders.find((order) => order.dataset.order === choice);
if (!selected) {
  orders.forEach((order) => {
    order.querySelector("[data-choose]").href = "?plan=" + order.dataset.order;
    order.querySelector("[data-detail]").hidden = true;
  });
} else {
  orders.forEach((order) => {
    order.hidden = order !== selected;
  });
  document.title = "Order summary | WhoCitesYou";
  document.querySelector("main h1").textContent = "Order summary";
  selected.classList.add("chosen");
  selected.querySelector("[data-choose]").hidden = true;
  document.querySelectorAll("[data-selected]").forEach((item) => {
    item.hidden = false;
  });
  document.querySelectorAll("[data-refund]").forEach((rule) => {
    rule.hidden = rule.dataset.refund !== choice;
  });
  const button = document.querySelector("[data-checkout]");
  const url = paymentLinks[choice];
  button.href = "./?plan=" + choice + "#check";
  if (/^https:\/\/buy\.stripe\.com\/[^/?#\s]+/.test(url)) {
    button.href = url;
    button.textContent = "Pay " + selected.dataset.price + " with Stripe";
    document.querySelector(".invoice").textContent =
      "Stripe may show your local currency first. Choose USD to pay the listed price.";
  }
}

const tableRegions = document.querySelectorAll(".tbl-scroll");
if (tableRegions.length && window.ResizeObserver) {
  const observer = new ResizeObserver((entries) => {
    for (const { target } of entries) {
      if (target.scrollWidth > target.clientWidth) target.tabIndex = 0;
      else target.removeAttribute("tabindex");
    }
  });
  tableRegions.forEach((region) => observer.observe(region));
}

// Track direction independently of the animation loop, including on static pages.
const masthead = document.querySelector("header");
if (masthead) {
  masthead.classList.add("tracking");
  let lastY = 0;
  const updateHeader = () => {
    const y = Math.max(0, window.scrollY);
    if (y && Math.abs(y - lastY) < 5) return;
    masthead.classList.toggle("away", y > 0);
    masthead.classList.toggle("retreat", y > 0 && y > lastY);
    lastY = y;
  };
  window.addEventListener("scroll", updateHeader, { passive: true });
  updateHeader();
}

const prizeLabel = document.querySelector(".checkout .prize");
if (prizeLabel) {
  const grip = prizeLabel.parentElement;
  function pick(order) {
    prizeLabel.textContent = order.querySelector("h2").firstChild.textContent.trim();
    grip.dataset.pick = order.dataset.order;
  }
  if (selected) pick(selected);
  else orders.forEach(order => {
    order.addEventListener("pointerenter", () => pick(order));
    order.addEventListener("focusin", () => pick(order));
  });
}
