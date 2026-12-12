const viewer = document.querySelector(".photo-viewer");
const photo = viewer.querySelector(".viewer-image");
const title = viewer.querySelector("#photo-title");
const credit = viewer.querySelector("small");

document.addEventListener("click", (event) => {
  const jump = event.target.closest(".jump-mobile a");
  if (jump) {
    jump.closest("details").open = false;
    const section = document.getElementById(jump.hash.slice(1));
    section?.querySelector("h2")?.focus({ preventScroll: true });
  }
  const link = event.target.closest("[data-photo]");
  if (!link || !viewer.showModal || event.ctrlKey || event.metaKey || event.shiftKey || event.altKey) return;
  event.preventDefault();
  const tileImage = link.querySelector("img");
  photo.src = link.href;
  photo.alt = tileImage.alt;
  title.textContent = tileImage.alt;
  credit.textContent = link.dataset.credit;
  viewer.showModal();
});

viewer.querySelector(".viewer-close").addEventListener("click", () => viewer.close());
viewer.addEventListener("click", (event) => {
  if (event.target === viewer) viewer.close();
});
