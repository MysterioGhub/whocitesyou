const answers = [...document.querySelectorAll(".query-list details")];
const showAll = document.querySelector(".query-list button");
function expanded() {
  return answers.every((item) => item.open);
}
function label() {
  showAll.textContent = expanded() ? "Collapse all answers" : "Expand all answers";
}
showAll.hidden = false;
showAll.onclick = () => {
  const open = !expanded();
  answers.forEach((item) => item.open = open);
};
answers.forEach((item) => item.addEventListener("toggle", label));
let collapsed;
window.addEventListener("beforeprint", () => {
  collapsed = answers.filter((item) => !item.open);
  collapsed.forEach((item) => item.open = true);
});
window.addEventListener("afterprint", () => {
  collapsed?.forEach((item) => item.open = false);
});
