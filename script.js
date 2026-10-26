let basketballScore = 0;
let basketballShots = 10;
let basketballStreak = 0;
let basketballHoopPosition = 50;
let basketballShooting = false;
let basketballShotTimer;
let basketballAutoShotTimer;
let basketballCountdownTimer;
let basketballRoundStarted = false;
let basketballVisible = false;
let basketballHighScores = { easy: 0, hard: 0, pro: 0, master: 0 };

function displayBasketballHighScores() {
  document.getElementById("basketballHighScores").textContent =
    "High scores (out of 10): Easy: " + basketballHighScores.easy +
    " | Hard: " + basketballHighScores.hard +
    " | Pro: " + basketballHighScores.pro +
    " | Master: " + basketballHighScores.master;
}

function loadBasketballHighScores() {
  try {
    let saved = JSON.parse(localStorage.getItem("nickBasketballHighScores"));
    if (saved && typeof saved === "object") {
      Object.keys(basketballHighScores).forEach(function(level) {
        // Ignore damaged or unexpected saved scores.
        if (Number.isInteger(saved[level]) && saved[level] >= 0 && saved[level] <= 10) {
          basketballHighScores[level] = saved[level];
        }
      });
    }
  } catch (error) {
    document.getElementById("basketballSaveNote").textContent =
      "Saved scores could not be loaded. You can still play!";
  }
  displayBasketballHighScores();
}

function saveBasketballHighScore() {
  let level = document.getElementById("basketballLevel").value;
  if (basketballScore <= basketballHighScores[level]) return;

  // Save new records right away, even if the player leaves before shot 10.
  basketballHighScores[level] = basketballScore;
  displayBasketballHighScores();
  try {
    localStorage.setItem("nickBasketballHighScores", JSON.stringify(basketballHighScores));
    document.getElementById("basketballSaveNote").textContent =
      "High scores save in this browser on this device.";
  } catch (error) {
    document.getElementById("basketballSaveNote").textContent =
      "Saving is unavailable. High scores will last until you close or refresh this page.";
  }
}

loadBasketballHighScores();

function basketballTimeLimit() {
  return document.getElementById("basketballLevel").value === "master" ? 1000 : 2000;
}

function stopBasketballCountdown() {
  clearTimeout(basketballAutoShotTimer);
  clearInterval(basketballCountdownTimer);
}

function startBasketballCountdown() {
  stopBasketballCountdown();
  if (document.getElementById("basketballLevel").value === "easy" ||
      !basketballRoundStarted || !basketballVisible || basketballShooting || basketballShots === 0) return;

  // Measure time left from a deadline so delayed updates do not slow the clock.
  let timeLimit = basketballTimeLimit();
  let deadline = Date.now() + timeLimit;
  document.getElementById("basketballCountdown").textContent =
    (timeLimit / 1000).toFixed(1) + " seconds to shoot!";
  basketballCountdownTimer = setInterval(function() {
    let tenthsLeft = Math.max(0, Math.ceil((deadline - Date.now()) / 100));
    document.getElementById("basketballCountdown").textContent =
      (tenthsLeft / 10).toFixed(1) + " seconds to shoot!";
  }, 100);
  basketballAutoShotTimer = setTimeout(function() {
    shootBasketball();
  }, timeLimit);
}

function startBasketballRound() {
  basketballRoundStarted = true;
  document.getElementById("basketballStart").hidden = true;
  document.getElementById("shootButton").disabled = false;
  document.getElementById("basketballAim").focus();
  startBasketballCountdown();
}

function updateBasketballAim() {
  document.getElementById("basketballTarget").style.left =
    document.getElementById("basketballAim").value + "%";
}

function aimOnCourt(event) {
  if (basketballShooting || basketballShots === 0) return;
  let court = document.getElementById("basketballCourt").getBoundingClientRect();
  let aim = (event.clientX - court.left) / court.width * 100;
  document.getElementById("basketballAim").value = Math.max(10, Math.min(90, Math.round(aim)));
  updateBasketballAim();
}

function shootBasketball() {
  // Stop extra shots even if this function is called after the round ends.
  if (basketballShots === 0 || basketballShooting) {
    return;
  }
  if (document.getElementById("basketballLevel").value !== "easy" && !basketballRoundStarted) return;

  stopBasketballCountdown();
  document.getElementById("basketballCountdown").textContent = "Shot in flight...";
  basketballShooting = true;
  document.getElementById("shootButton").disabled = true;
  document.getElementById("basketballAim").disabled = true;
  let aim = Number(document.getElementById("basketballAim").value);
  let level = document.getElementById("basketballLevel").value;
  let aimTolerance = level === "pro" || level === "master" ? 2 : 5;
  let madeBasket = Math.abs(aim - basketballHoopPosition) <= aimTolerance;
  let ball = document.getElementById("basketballBall");
  ball.style.setProperty("--shot-end", aim + "%");
  ball.classList.add("ball-in-flight");
  document.getElementById("basketballMessage").textContent = "The ball is in the air!";

  // Let the ball reach the hoop before showing the result.
  basketballShotTimer = setTimeout(function() {
    ball.classList.remove("ball-in-flight");
    finishBasketballShot(madeBasket);
  }, 900);
}

function finishBasketballShot(madeBasket) {
  basketballShooting = false;
  basketballShots--;
  let message;
  if (madeBasket) {
    basketballScore++;
    basketballStreak++;
    saveBasketballHighScore();
    message = "Swish! You made a basket!";
  } else {
    basketballStreak = 0;
    message = "A miss! Line the blue target up with the orange hoop and try again!";
  }

  if (basketballShots === 0) {
    message += " Round complete! Final score: " + basketballScore + " out of 10. Great effort!";
    document.getElementById("shootButton").disabled = true;
    document.getElementById("basketballAgain").hidden = false;
    document.getElementById("basketballAgain").focus();
    document.getElementById("basketballCountdown").textContent = "Round finished!";
  } else {
    basketballHoopPosition = 25 + Math.floor(Math.random() * 51);
    document.getElementById("basketballHoop").style.left = basketballHoopPosition + "%";
    document.getElementById("shootButton").disabled = false;
    document.getElementById("basketballAim").disabled = false;
    document.getElementById("basketballCountdown").textContent =
      document.getElementById("basketballLevel").value === "easy" ? "Easy: no time limit." : "Countdown paused.";
    startBasketballCountdown();
  }

  document.getElementById("basketballMessage").textContent =
    "Shot " + (10 - basketballShots) + ": " + message;
  updateBasketballScoreboard();
}

function updateBasketballScoreboard() {
  document.getElementById("basketballScore").textContent = "Score: " + basketballScore;
  document.getElementById("basketballShots").textContent = "Shots remaining: " + basketballShots;
  document.getElementById("basketballStreak").textContent = "Consecutive baskets: " + basketballStreak;
}

function resetBasketball() {
  stopBasketballCountdown();
  basketballRoundStarted = false;
  clearTimeout(basketballShotTimer);
  basketballShooting = false;
  basketballHoopPosition = 50;
  document.getElementById("basketballBall").classList.remove("ball-in-flight");
  document.getElementById("basketballHoop").style.left = "50%";
  document.getElementById("basketballAim").value = 30;
  document.getElementById("basketballAim").disabled = false;
  updateBasketballAim();
  basketballScore = 0;
  basketballShots = 10;
  basketballStreak = 0;
  updateBasketballScoreboard();
  document.getElementById("basketballMessage").textContent = "Line up your target with the hoop!";
  let level = document.getElementById("basketballLevel").value;
  let timed = level !== "easy";
  document.getElementById("basketballCourt").classList.toggle("pro-level", level === "pro" || level === "master");
  document.getElementById("shootButton").disabled = timed;
  document.getElementById("basketballStart").hidden = !timed;
  document.getElementById("basketballCountdown").textContent =
    timed ? "Press Start Round for your " + (basketballTimeLimit() / 1000) + "-second challenge!" : "Easy: no time limit.";
  document.getElementById("basketballAgain").hidden = true;
  document.getElementById(timed ? "basketballStart" : "shootButton").focus();
}

// Remember the last idea so another story always has a different adventure.
let lastStoryIdea = -1;

function generateLegoStory() {
  let character = document.getElementById("storyCharacter").value;
  let setting = document.getElementById("storySetting").value;
  let item = document.getElementById("storyItem").value;
  let ideas = [
    "The tiny builders needed a bridge for their duck parade. Together, they snapped LEGO bricks into a wiggly rainbow bridge. The ducks waddled across, cheering, 'Quack-tastic!'",
    "A puppy wanted to reach the biggest slide in town. Together, they built a LEGO staircase with a snack stop halfway up. The puppy zoomed down and gave everyone a happy high-five!",
    "It was time for the Great Giggle Race! Together, they built a LEGO car with enormous wheels and a tiny flag. They crossed the finish line laughing, then rebuilt the car into an ice cream stand."
  ];
  let idea = Math.floor(Math.random() * ideas.length);
  if (idea === lastStoryIdea) {
    idea = (idea + 1) % ideas.length;
  }
  lastStoryIdea = idea;

  document.getElementById("legoStoryText").textContent =
    "One bright morning, " + character + " arrived at " + setting +
    " carrying " + item + ". " + ideas[idea] +
    " With their special item helping inspire the design, every brick became part of the fun. What would you build for their next adventure?";
  document.getElementById("anotherStory").hidden = false;
}

function resetLegoStory() {
  document.getElementById("storyCharacter").selectedIndex = 0;
  document.getElementById("storySetting").selectedIndex = 0;
  document.getElementById("storyItem").selectedIndex = 0;
  document.getElementById("legoStoryText").textContent = "Your adventure is waiting to be built!";
  document.getElementById("anotherStory").hidden = true;
  lastStoryIdea = -1;
}

function showPage(pageId) {
  basketballVisible = pageId === "basketball";
  stopBasketballCountdown();
  if (basketballVisible) {
    startBasketballCountdown();
  } else if (basketballRoundStarted) {
    document.getElementById("basketballCountdown").textContent = "Countdown paused.";
  }
  let pages = document.querySelectorAll(".page");

  pages.forEach(function(page) {
    page.style.display = "none";
  });

  document.getElementById(pageId).style.display = "block";
}

let secretNumber = Math.floor(Math.random() * 100) + 1;
let guesses = 0;

function checkGuess() {
  let guess = Number(document.getElementById("guessInput").value);
  let message = document.getElementById("message");

  if (guess < 1 || guess > 100) {
    message.textContent = "Pick a number between 1 and 100!";
    return;
  }

  guesses++;
  document.getElementById("guessCount").textContent = "Guesses: " + guesses;

  if (guess === secretNumber) {
    message.textContent = "🎉 Correct! You guessed the number!";
  } else if (guess < secretNumber) {
    message.textContent = "Too low! Try again.";
  } else {
    message.textContent = "Too high! Try again.";
  }

  document.getElementById("guessInput").value = "";
}

function newGame() {
  secretNumber = Math.floor(Math.random() * 100) + 1;
  guesses = 0;

  document.getElementById("message").textContent = "New game! Make your first guess!";
  document.getElementById("guessCount").textContent = "Guesses: 0";
  document.getElementById("guessInput").value = "";
}

function chooseCave() {
  document.getElementById("story").textContent =
    "You enter the cave and find two tunnels. One tunnel glows blue. The other tunnel is dark and quiet. Which way do you go?";

  document.getElementById("choices").innerHTML = `
    <button onclick="chooseBlueTunnel()">Glowing blue tunnel</button>
    <button onclick="chooseDarkTunnel()">Dark tunnel</button>
  `;

  document.getElementById("adventureMessage").textContent = "";
}

function chooseWalkAway() {
  document.getElementById("story").textContent =
    "You decide the cave looks too creepy. As you walk away, you find a treasure map on the ground.";

  document.getElementById("choices").innerHTML = `
    <button onclick="followMap()">Follow the map</button>
    <button onclick="goHome()">Go home</button>
  `;

  document.getElementById("adventureMessage").textContent = "";
}

function chooseBlueTunnel() {
  document.getElementById("story").textContent =
    "The blue tunnel leads to an underground lake. A friendly dragon is guarding a golden key.";

  document.getElementById("choices").innerHTML = `
    <button onclick="talkToDragon()">Talk to the dragon</button>
    <button onclick="grabKey()">Grab the key</button>
  `;

  document.getElementById("adventureMessage").textContent = "";
}

function chooseDarkTunnel() {
  document.getElementById("story").textContent =
    "You walk into the dark tunnel and hear tiny footsteps. Suddenly, a group of cave goblins appears!";

  document.getElementById("choices").innerHTML = `
    <button onclick="tellJoke()">Tell them a joke</button>
    <button onclick="runAway()">Run away</button>
  `;

  document.getElementById("adventureMessage").textContent = "";
}

function followMap() {
  document.getElementById("story").textContent =
    "The map leads you to a hidden chest under an old tree.";

  document.getElementById("choices").innerHTML = "";

  document.getElementById("adventureMessage").textContent =
    "🏆 You found treasure! You win!";
}

function goHome() {
  document.getElementById("story").textContent =
    "You go home and make a sandwich. Not very adventurous, but still a good day.";

  document.getElementById("choices").innerHTML = "";

  document.getElementById("adventureMessage").textContent =
    "Game over. Try being braver next time!";
}

function talkToDragon() {
  document.getElementById("story").textContent =
    "The dragon smiles and gives you the golden key. It opens a secret treasure room.";

  document.getElementById("choices").innerHTML = "";

  document.getElementById("adventureMessage").textContent =
    "🐉 You made a dragon friend and found the treasure. You win!";
}

function grabKey() {
  document.getElementById("story").textContent =
    "You try to grab the key, but the dragon sneezes fire and scares you out of the cave.";

  document.getElementById("choices").innerHTML = "";

  document.getElementById("adventureMessage").textContent =
    "Game over. Maybe ask politely next time!";
}

function tellJoke() {
  document.getElementById("story").textContent =
    "The goblins laugh so hard that they show you a secret exit filled with coins.";

  document.getElementById("choices").innerHTML = "";

  document.getElementById("adventureMessage").textContent =
    "😂 The goblins loved your joke. You win!";
}

function runAway() {
  document.getElementById("story").textContent =
    "You run as fast as you can and trip over a shiny silver helmet. Not treasure, but pretty cool.";

  document.getElementById("choices").innerHTML = "";

  document.getElementById("adventureMessage").textContent =
    "You survived, but did not find the treasure.";
}

function restartAdventure() {
  document.getElementById("story").textContent =
    "You are standing at the entrance of a mysterious cave. Do you go inside or walk away?";

  document.getElementById("choices").innerHTML = `
    <button onclick="chooseCave()">Go inside</button>
    <button onclick="chooseWalkAway()">Walk away</button>
  `;

  document.getElementById("adventureMessage").textContent = "";
}
