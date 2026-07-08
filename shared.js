const currentPage = window.location.pathname.split("/").pop() || "index.html";

document.querySelectorAll(".main-nav a").forEach((link) => {
  const href = link.getAttribute("href");
  if (href === currentPage) {
    link.setAttribute("aria-current", "page");
  }
});

function renderHeaderPoints() {
  if (!window.PixelParty) {
    return;
  }
  let pointsPill = document.querySelector(".points-pill");
  const nav = document.querySelector(".main-nav");
  if (!pointsPill && nav) {
    pointsPill = document.createElement("a");
    pointsPill.className = "points-pill";
    pointsPill.href = "shop.html";
    pointsPill.setAttribute("aria-label", "Open shop");
    nav.after(pointsPill);
  }
  if (pointsPill) {
    pointsPill.textContent = `${window.PixelParty.loadState().points} pts`;
  }
}

renderHeaderPoints();
window.addEventListener("pixelPartyRewardsChanged", renderHeaderPoints);
