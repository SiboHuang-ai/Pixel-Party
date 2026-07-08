(function () {
  const stateKey = "pixelPartyRewards";
  const defaultState = {
    points: 0,
    unlockedAchievements: [],
    ownedItems: ["tetris-classic", "mine-pop"],
    equipped: {
      snake: "snake-classic",
      tetris: "tetris-classic",
      mineExplosion: "mine-pop"
    },
    stats: {
      attempts: 0,
      finishedGames: 0,
      totalEarned: 0
    }
  };

  const achievements = [
    {
      id: "first-attempt",
      title: "First Round",
      description: "Start your first game.",
      points: 25
    },
    {
      id: "first-loss",
      title: "First Wipeout",
      description: "Lose any game for the first time.",
      points: 50
    },
    {
      id: "ten-attempts",
      title: "Ten Tries",
      description: "Play 10 rounds across Pixel Party.",
      points: 100
    },
    {
      id: "snake-highscore",
      title: "Snake Personal Best",
      description: "Set a new Snake high score.",
      points: 75
    },
    {
      id: "tetris-highscore",
      title: "Tetris Personal Best",
      description: "Set a new Tetris high score.",
      points: 75
    },
    {
      id: "mine-clear",
      title: "Minefield Clear",
      description: "Win a round of Minesweeper.",
      points: 125
    }
  ];

  const items = [
    {
      id: "snake-classic",
      game: "snake",
      title: "Classic Snake",
      description: "The default green snake.",
      cost: 0
    },
    {
      id: "snake-blueberry",
      game: "snake",
      title: "Blueberry Snake",
      description: "Cool blue body with a bright cyan head.",
      cost: 90
    },
    {
      id: "snake-lava",
      game: "snake",
      title: "Lava Snake",
      description: "Red-hot body colors for risky runs.",
      cost: 140
    },
    {
      id: "tetris-classic",
      game: "tetris",
      title: "Classic Blocks",
      description: "The default bright block set.",
      cost: 0
    },
    {
      id: "tetris-neon",
      game: "tetris",
      title: "Neon Blocks",
      description: "Glowing electric Tetris pieces.",
      cost: 125
    },
    {
      id: "tetris-candy",
      game: "tetris",
      title: "Candy Blocks",
      description: "Soft pink, mint, and lemon pieces.",
      cost: 175
    },
    {
      id: "tetris-mono",
      game: "tetris",
      title: "Mono Blocks",
      description: "Clean black, white, and gray pieces.",
      cost: 110
    },
    {
      id: "tetris-sunset",
      game: "tetris",
      title: "Sunset Blocks",
      description: "Warm orange and gold pieces.",
      cost: 160
    },
    {
      id: "mine-pop",
      game: "mineExplosion",
      title: "Classic Mine Pop",
      description: "Simple red mine reveal.",
      cost: 0
    },
    {
      id: "mine-sparks",
      game: "mineExplosion",
      title: "Spark Burst",
      description: "Losing mines burst with sparks.",
      cost: 100
    },
    {
      id: "mine-confetti",
      game: "mineExplosion",
      title: "Confetti Boom",
      description: "A colorful burst when the board blows.",
      cost: 150
    },
    {
      id: "mine-frost",
      game: "mineExplosion",
      title: "Frost Crack",
      description: "Icy cracks spread across losing mines.",
      cost: 120
    },
    {
      id: "mine-slime",
      game: "mineExplosion",
      title: "Slime Splash",
      description: "A bright green splat on mine hits.",
      cost: 135
    }
  ];

  function loadState() {
    try {
      const saved = JSON.parse(localStorage.getItem(stateKey));
      const ownedItems = Array.from(new Set([...defaultState.ownedItems, ...(saved?.ownedItems || [])]));
      return {
        ...defaultState,
        ...saved,
        ownedItems,
        equipped: { ...defaultState.equipped, ...(saved?.equipped || {}) },
        stats: { ...defaultState.stats, ...(saved?.stats || {}) }
      };
    } catch {
      return JSON.parse(JSON.stringify(defaultState));
    }
  }

  function saveState(state) {
    localStorage.setItem(stateKey, JSON.stringify(state));
    window.dispatchEvent(new CustomEvent("pixelPartyRewardsChanged", { detail: state }));
  }

  function addPoints(amount, reason) {
    const state = loadState();
    state.points += amount;
    state.stats.totalEarned = (state.stats.totalEarned || 0) + amount;
    saveState(state);
    if (reason) {
      showRewardToast(`${reason} (+${amount} pts)`);
    }
    return state.points;
  }

  function awardAchievement(id) {
    const achievement = achievements.find((item) => item.id === id);
    if (!achievement) {
      return false;
    }
    const state = loadState();
    if (state.unlockedAchievements.includes(id)) {
      return false;
    }
    state.unlockedAchievements.push(id);
    state.points += achievement.points;
    saveState(state);
    showRewardToast(`Achievement unlocked: ${achievement.title} (+${achievement.points})`);
    return true;
  }

  function recordAttempt() {
    const state = loadState();
    state.stats.attempts += 1;
    saveState(state);
    awardAchievement("first-attempt");
    if (state.stats.attempts >= 10) {
      awardAchievement("ten-attempts");
    }
  }

  function recordGameFinished(game, details = {}) {
    const state = loadState();
    state.stats.finishedGames = (state.stats.finishedGames || 0) + 1;
    saveState(state);

    let points = 10;
    let label = "Game finished";
    if (details.won) {
      points += 25;
      label = "Game cleared";
    }
    if (details.score) {
      points += Math.min(30, Math.floor(details.score / 50) * 5);
    }
    if (game === "minesweeper" && !details.won) {
      points += 5;
    }
    addPoints(points, label);
  }

  function buyItem(id) {
    const item = items.find((entry) => entry.id === id);
    const state = loadState();
    if (!item || state.ownedItems.includes(id) || state.points < item.cost) {
      return false;
    }
    state.points -= item.cost;
    state.ownedItems.push(id);
    saveState(state);
    showRewardToast(`Purchased ${item.title}`);
    return true;
  }

  function equipItem(id) {
    const item = items.find((entry) => entry.id === id);
    const state = loadState();
    if (!item || !state.ownedItems.includes(id)) {
      return false;
    }
    state.equipped[item.game] = id;
    saveState(state);
    showRewardToast(`Equipped ${item.title}`);
    return true;
  }

  function getEquipped(game) {
    return loadState().equipped[game];
  }

  function showRewardToast(message) {
    let toast = document.querySelector(".reward-toast");
    if (!toast) {
      toast = document.createElement("div");
      toast.className = "reward-toast";
      document.body.append(toast);
    }
    toast.textContent = message;
    toast.classList.add("show");
    window.clearTimeout(showRewardToast.timer);
    showRewardToast.timer = window.setTimeout(() => toast.classList.remove("show"), 2800);
  }

  window.PixelParty = {
    achievements,
    items,
    loadState,
    saveState,
    awardAchievement,
    addPoints,
    recordAttempt,
    recordGameFinished,
    buyItem,
    equipItem,
    getEquipped,
    showRewardToast
  };
})();
