const shopPoints = document.getElementById("shop-points");
const shopItems = document.getElementById("shop-items");
const achievementList = document.getElementById("achievement-list");

function renderShop() {
  const state = window.PixelParty.loadState();
  shopPoints.textContent = state.points;
  shopItems.innerHTML = "";
  achievementList.innerHTML = "";

  window.PixelParty.items.forEach((item) => {
    const owned = state.ownedItems.includes(item.id);
    const equipped = state.equipped[item.game] === item.id;
    const card = document.createElement("article");
    card.className = "shop-card";
    card.innerHTML = `
      <div class="shop-preview ${item.id}" aria-hidden="true"></div>
      <h3>${item.title}</h3>
      <p>${item.description}</p>
      <strong>${item.cost === 0 ? "Free" : `${item.cost} pts`}</strong>
    `;

    const button = document.createElement("button");
    button.type = "button";
    button.className = owned ? "secondary-button" : "primary-button";
    button.textContent = equipped ? "Equipped" : owned ? "Equip" : "Buy";
    button.disabled = equipped || (!owned && state.points < item.cost);
    button.addEventListener("click", () => {
      if (owned) {
        window.PixelParty.equipItem(item.id);
      } else if (window.PixelParty.buyItem(item.id)) {
        window.PixelParty.equipItem(item.id);
      }
      renderShop();
    });

    card.append(button);
    shopItems.append(card);
  });

  window.PixelParty.achievements.forEach((achievement) => {
    const unlocked = state.unlockedAchievements.includes(achievement.id);
    const row = document.createElement("article");
    row.className = `achievement-card${unlocked ? " unlocked" : ""}`;
    row.innerHTML = `
      <div>
        <h3>${achievement.title}</h3>
        <p>${achievement.description}</p>
      </div>
      <strong>${unlocked ? "Unlocked" : `+${achievement.points} pts`}</strong>
    `;
    achievementList.append(row);
  });
}

renderShop();
window.addEventListener("pixelPartyRewardsChanged", renderShop);
