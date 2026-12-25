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
    menu.textContent = open ? "Close" : "Menu";
    nav.classList.toggle("open", open);
  }
  menu.onclick = () => expand(!nav.classList.contains("open"));
  nav.onclick = () => expand(false);
  document.addEventListener("click", (event) => {
    if (nav.classList.contains("open") && !event.target.closest("header")) expand(false);
  });
  document.addEventListener("keydown", (event) => {
    if (event.key === "Escape" && nav.classList.contains("open")) {
      expand(false);
      menu.focus();
    }
  });
}

const choice = new URLSearchParams(location.search).get("plan");

// The request form on the homepage.
const form = [...document.forms].find((item) => item.elements.plan);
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

// The order page. Without this script its three plain Stripe links still work.
const plans = document.querySelector(".plans");
if (plans) {
  const orders = [...plans.querySelectorAll("[data-order]")];
  const selected = orders.find((order) => order.dataset.order === choice);
  if (!selected) {
    orders.forEach((order) => {
      order.querySelector("[data-choose]").href = "?plan=" + order.dataset.order;
    });
  } else {
    orders.forEach((order) => {
      order.hidden = order !== selected;
    });
    document.title = "Order summary | WhoCitesYou";
    document.querySelector("main h1").textContent = "Order summary";
    selected.classList.add("chosen");
    selected.querySelector("[data-choose]").hidden = true;
    plans.classList.add("picked");
    document.querySelectorAll("[data-overview]").forEach((item) => {
      item.hidden = true;
    });
    document.querySelectorAll("[data-selected]").forEach((item) => {
      item.hidden = false;
    });
    document.querySelectorAll("[data-refund]").forEach((rule) => {
      rule.hidden = !rule.dataset.refund.split(" ").includes(choice);
    });
    const button = document.querySelector("[data-checkout]");
    document.querySelector(".plan-name").textContent = selected.querySelector("h2").textContent;
    button.before(selected.querySelector(".price"));
    const url = paymentLinks[choice];
    button.href = "./?plan=" + choice + "#check";
    if (/^https:\/\/buy\.stripe\.com\/[^/?#\s]+/.test(url)) {
      button.href = url;
      button.textContent = "Pay " + selected.dataset.price + " with Stripe";
      document.querySelector(".invoice").textContent =
        "Stripe may show your local currency first. Choose USD to pay the listed price.";
    }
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
