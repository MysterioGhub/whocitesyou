// The answers in a published audit: open or close them all, and print them all.
const answers = [...document.querySelectorAll(".query-list details")];
const showAll = document.querySelector(".query-list button");
const allOpen = () => answers.every((item) => item.open);
function label() {
  showAll.textContent = allOpen() ? "Close every answer" : "Open every answer";
}
showAll.hidden = false;
showAll.onclick = () => {
  const open = !allOpen();
  answers.forEach((item) => (item.open = open));
};
answers.forEach((item) => item.addEventListener("toggle", label));
let closed;
window.addEventListener("beforeprint", () => {
  closed = answers.filter((item) => !item.open);
  closed.forEach((item) => (item.open = true));
});
window.addEventListener("afterprint", () => {
  closed?.forEach((item) => (item.open = false));
});
