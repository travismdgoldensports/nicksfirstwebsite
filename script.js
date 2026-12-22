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
  document.getElementById("recordEasy").textContent = basketballHighScores.easy + " / 10";
  document.getElementById("recordHard").textContent = basketballHighScores.hard + " / 10";
  document.getElementById("recordPro").textContent = basketballHighScores.pro + " / 10";
  document.getElementById("recordMaster").textContent = basketballHighScores.master + " / 10";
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
  document.getElementById("basketballCourt").dataset.result = "shooting";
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
  document.getElementById("basketballCourt").dataset.result = madeBasket ? "basket" : "miss";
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
    if (basketballScore >= 5) celebrateGame("basketball");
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
  document.getElementById("basketballArenaScore").textContent = basketballScore + " / 10";
  document.getElementById("basketballScore").textContent = "Score: " + basketballScore;
  document.getElementById("basketballShots").textContent = "Shots remaining: " + basketballShots;
  document.getElementById("basketballStreak").textContent = "Consecutive baskets: " + basketballStreak;
}

function resetBasketball() {
  document.getElementById("basketballCourt").dataset.result = "ready";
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

function showPage(pageId) {
  if (pageId !== "castle" && castleWaveRunning && !castleWavePaused) pauseCastleWave();
  stopArcadeMovement();
  arcadePage = pageId;
  if (pageId !== "storm" && stormActive && !stormPaused) pauseStorm();
  if (pageId !== "hunting" && huntActive) pauseHunt();
  if (pageId === "hunting" && huntActive) moveHuntTarget();
  if (pageId !== "runner" && runnerRunning) pauseRunner();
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
  if (pageId === "games") drawArcadePosters();
  document.querySelectorAll(".victory-burst").forEach(function(burst) { burst.remove(); });
}

let secretNumber = Math.floor(Math.random() * 100) + 1;
let guesses = 0;
let guessBest = null;
try {
  let saved = Number(localStorage.getItem("nickGuessBest"));
  if (Number.isSafeInteger(saved) && saved > 0) guessBest = saved;
} catch (error) {
  document.getElementById("guessSaveNote").textContent = "Saved record could not be loaded. You can still play!";
}
displayGuessBest();

function displayGuessBest() {
  document.getElementById("guessBest").textContent =
    "Fewest guesses: " + (guessBest === null ? "No wins yet" : guessBest);
}

function saveGuessBest() {
  if (guessBest !== null && guesses >= guessBest) return;
  guessBest = guesses;
  displayGuessBest();
  try {
    localStorage.setItem("nickGuessBest", String(guessBest));
    document.getElementById("guessSaveNote").textContent = "Records save automatically.";
  } catch (error) {
    document.getElementById("guessSaveNote").textContent = "Saving is unavailable. Your record lasts until this page is refreshed.";
  }
}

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
    saveGuessBest();
    message.textContent = "🎉 Correct! You guessed the number!";
    updateGuessArt(guess, "win");
    celebrateGame("game1");
  } else if (guess < secretNumber) {
    message.textContent = "Too low! Try again.";
    updateGuessArt(guess, "low");
  } else {
    message.textContent = "Too high! Try again.";
    updateGuessArt(guess, "high");
  }

  document.getElementById("guessInput").value = "";
}

function newGame() {
  updateGuessArt("?", "ready");
  secretNumber = Math.floor(Math.random() * 100) + 1;
  guesses = 0;

  document.getElementById("message").textContent = "New game! Make your first guess!";
  document.getElementById("guessCount").textContent = "Guesses: 0";
  document.getElementById("guessInput").value = "";
}

function chooseCave() {
  drawAdventureScene("tunnels");
  document.getElementById("story").textContent =
    "You enter the cave and find two tunnels. One tunnel glows blue. The other tunnel is dark and quiet. Which way do you go?";

  document.getElementById("choices").innerHTML = `
    <button onclick="chooseBlueTunnel()">Glowing blue tunnel</button>
    <button onclick="chooseDarkTunnel()">Dark tunnel</button>
  `;

  document.getElementById("adventureMessage").textContent = "";
}

function chooseWalkAway() {
  drawAdventureScene("forest");
  document.getElementById("story").textContent =
    "You decide the cave looks too creepy. As you walk away, you find a treasure map on the ground.";

  document.getElementById("choices").innerHTML = `
    <button onclick="followMap()">Follow the map</button>
    <button onclick="goHome()">Go home</button>
  `;

  document.getElementById("adventureMessage").textContent = "";
}

function chooseBlueTunnel() {
  drawAdventureScene("dragon");
  document.getElementById("story").textContent =
    "The blue tunnel leads to an underground lake. A friendly dragon is guarding a golden key.";

  document.getElementById("choices").innerHTML = `
    <button onclick="talkToDragon()">Talk to the dragon</button>
    <button onclick="grabKey()">Grab the key</button>
  `;

  document.getElementById("adventureMessage").textContent = "";
}

function chooseDarkTunnel() {
  drawAdventureScene("goblins");
  document.getElementById("story").textContent =
    "You walk into the dark tunnel and hear tiny footsteps. Suddenly, a group of cave goblins appears!";

  document.getElementById("choices").innerHTML = `
    <button onclick="tellJoke()">Tell them a joke</button>
    <button onclick="runAway()">Run away</button>
  `;

  document.getElementById("adventureMessage").textContent = "";
}

function followMap() {
  celebrateGame("game2");
  drawAdventureScene("treasure");
  document.getElementById("story").textContent =
    "The map leads you to a hidden chest under an old tree.";

  document.getElementById("choices").innerHTML = "";

  document.getElementById("adventureMessage").textContent =
    "🏆 You found treasure! You win!";
}

function goHome() {
  drawAdventureScene("home");
  document.getElementById("story").textContent =
    "You go home and make a sandwich. Not very adventurous, but still a good day.";

  document.getElementById("choices").innerHTML = "";

  document.getElementById("adventureMessage").textContent =
    "Game over. Try being braver next time!";
}

function talkToDragon() {
  celebrateGame("game2");
  drawAdventureScene("treasure");
  document.getElementById("story").textContent =
    "The dragon smiles and gives you the golden key. It opens a secret treasure room.";

  document.getElementById("choices").innerHTML = "";

  document.getElementById("adventureMessage").textContent =
    "🐉 You made a dragon friend and found the treasure. You win!";
}

function grabKey() {
  drawAdventureScene("dragon");
  document.getElementById("story").textContent =
    "You try to grab the key, but the dragon sneezes fire and scares you out of the cave.";

  document.getElementById("choices").innerHTML = "";

  document.getElementById("adventureMessage").textContent =
    "Game over. Maybe ask politely next time!";
}

function tellJoke() {
  celebrateGame("game2");
  drawAdventureScene("treasure");
  document.getElementById("story").textContent =
    "The goblins laugh so hard that they show you a secret exit filled with coins.";

  document.getElementById("choices").innerHTML = "";

  document.getElementById("adventureMessage").textContent =
    "😂 The goblins loved your joke. You win!";
}

function runAway() {
  drawAdventureScene("forest");
  document.getElementById("story").textContent =
    "You run as fast as you can and trip over a shiny silver helmet. Not treasure, but pretty cool.";

  document.getElementById("choices").innerHTML = "";

  document.getElementById("adventureMessage").textContent =
    "You survived, but did not find the treasure.";
}

function restartAdventure() {
  drawAdventureScene("start");
  document.getElementById("story").textContent =
    "You are standing at the entrance of a mysterious cave. Do you go inside or walk away?";

  document.getElementById("choices").innerHTML = `
    <button onclick="chooseCave()">Go inside</button>
    <button onclick="chooseWalkAway()">Walk away</button>
  `;

  document.getElementById("adventureMessage").textContent = "";
}

// Rooftop coordinates stay the same on every screen; the canvas scales to fit.
let runnerRunning = false;
let runnerPaused = false;
let runnerDistance = 0;
let runnerBest = 0;
let runnerY = 200;
let runnerVelocity = 0;
let runnerGrounded = true;
let runnerCheckpoint = 0;
let rivalDistance = 0;
let rivalY = 200;
let rivalVelocity = 0;
let rivalGrounded = true;
let rivalCheckpoint = 0;
let rivalJumpAt = 12;
let rivalFalls = 0;
let runnerRaceTime = 0;
let runnerFrame;
let runnerLastTime = null;
let runnerCanvas = document.getElementById("runnerTrack");
prepareGameCanvas(runnerCanvas);
let runnerDrawing = runnerCanvas.getContext("2d");
let runnerFinish = 7200;
// Wider gaps and steeper climbs reward jumping close to each roof edge.
let runnerRoofs = [
  { x: 0, width: 400, top: 200 },
  { x: 530, width: 300, top: 150 },
  { x: 965, width: 310, top: 190 },
  { x: 1400, width: 310, top: 135 },
  { x: 1850, width: 290, top: 180 },
  { x: 2275, width: 300, top: 140 },
  { x: 2710, width: 300, top: 185 },
  { x: 3150, width: 400, top: 200 },
  { x: 3680, width: 300, top: 150 },
  { x: 4115, width: 310, top: 190 },
  { x: 4550, width: 310, top: 135 },
  { x: 5000, width: 290, top: 180 },
  { x: 5425, width: 300, top: 140 },
  { x: 5860, width: 300, top: 185 },
  { x: 6300, width: 1100, top: 200 }
];

try {
  let savedBest = Number(localStorage.getItem("nickParkourBest"));
  if (Number.isInteger(savedBest) && savedBest >= 0 && savedBest <= runnerFinish / 10) runnerBest = savedBest;
} catch (error) {
  document.getElementById("runnerSaveNote").textContent = "Saved distance could not be loaded. You can still race!";
}
document.getElementById("runnerBest").textContent = "Best distance: " + runnerBest + " m";
drawRunner();

function drawParkourRacer(x, feet, color) {
  let context = runnerDrawing, phase = runnerRunning ? runnerRaceTime * 14 : 0;
  context.save(); context.translate(x + 10, feet);
  context.fillStyle="#09152555";context.beginPath();context.ellipse(0,3,15,4,0,0,Math.PI*2);context.fill();
  context.strokeStyle="#142438";context.lineWidth=6;context.lineCap="round";
  context.beginPath();context.moveTo(-4,-12);context.lineTo(-8+Math.sin(phase)*5,-3);context.lineTo(-12+Math.sin(phase)*5,0);context.moveTo(5,-12);context.lineTo(9-Math.sin(phase)*5,-3);context.lineTo(13-Math.sin(phase)*5,0);context.stroke();
  context.fillStyle=color;context.fillRect(-10,-29,21,20);context.fillStyle="#d8f8ff";context.fillRect(-4,-26,9,3);
  context.strokeStyle=color;context.lineWidth=5;context.beginPath();context.moveTo(-9,-24);context.lineTo(-15,-16+Math.cos(phase)*3);context.moveTo(10,-24);context.lineTo(17,-26-Math.cos(phase)*3);context.stroke();
  context.fillStyle="#ffd3ac";context.beginPath();context.arc(2,-36,9,0,Math.PI*2);context.fill();context.fillStyle=color;context.fillRect(-9,-45,23,7);
  context.fillStyle="#e4f7ff";context.fillRect(5,-39,8,5);context.fillStyle="#193352";context.fillRect(10,-38,3,3);
  castlePolygon(context,[[-9,-30],[-22,-36],[-28,-26],[-11,-24]],color);context.restore();
}

function planRivalJump() {
  // The rival aims near the edge, but sometimes jumps early or reacts too late.
  let mistake = Math.random();
  if (mistake < 0.10) return 65;
  if (mistake < 0.18) return -15;
  return 8 + Math.random() * 10;
}

function stepRival(seconds) {
  let roof = runnerRoofs[rivalCheckpoint];
  let edgeDistance = roof.x + roof.width - (rivalDistance + 94);
  if (rivalGrounded && rivalCheckpoint < runnerRoofs.length - 1 && edgeDistance <= rivalJumpAt) {
    rivalVelocity = -560;
    rivalGrounded = false;
  }
  rivalDistance += 248 * seconds;
  let previousY = rivalY;
  rivalVelocity += 1500 * seconds;
  rivalY += rivalVelocity * seconds;
  rivalGrounded = false;
  // The rival follows the same gravity and rooftop landing rules as the player.
  runnerRoofs.forEach(function(platform, index) {
    let feetX = rivalDistance + 94;
    if (feetX >= platform.x && feetX <= platform.x + platform.width &&
        rivalVelocity >= 0 && previousY <= platform.top && rivalY >= platform.top) {
      rivalY = platform.top;
      rivalVelocity = 0;
      rivalGrounded = true;
      if (index !== rivalCheckpoint) rivalJumpAt = planRivalJump();
      rivalCheckpoint = index;
    }
  });
  if (rivalY > 285) {
    let checkpoint = runnerRoofs[rivalCheckpoint];
    rivalDistance = Math.max(0, checkpoint.x - 60);
    rivalY = checkpoint.top;
    rivalVelocity = 0;
    rivalGrounded = true;
    rivalJumpAt = planRivalJump();
    rivalFalls++;
    document.getElementById("rivalMessage").textContent =
      "Rival falls: " + rivalFalls + ". The green racer fell and returned to a checkpoint!";
  }
}

function drawRunner() {
  let context = runnerDrawing;
  artSky(context,600,240,["#1b2450","#8a5175","#f5aa81"]);
  castleGlow(context,480,54,24,"#ffe3b4");
  for(let layer=0;layer<2;layer++)for(let i=0;i<12;i++){
    let x=i*65-(runnerDistance*(layer===0?.12:.28)%65),top=80+(i*31%65)+layer*25;
    context.fillStyle=layer===0?"#2e375e":"#29304b";context.fillRect(x,top,53,240-top);
    context.fillRect(x+8,top-8,37,8);
    for(let y=top+12;y<230;y+=16)for(let col=0;col<3;col++){context.fillStyle=(i+col+y)%3?"#d5a17e66":"#98dcdf66";context.fillRect(x+8+col*13,y,5,7);}
  }
  runnerRoofs.forEach(function(roof,index){let x=roof.x-runnerDistance;
    if(x>620||x+roof.width<-20)return;
    context.fillStyle="#142238";context.fillRect(x,roof.top,roof.width,240);
    context.fillStyle="#263c53";context.fillRect(x,roof.top+10,roof.width,230);
    context.fillStyle="#80d6df";context.fillRect(x,roof.top,roof.width,4);context.fillStyle="#617994";context.fillRect(x,roof.top+4,roof.width,7);
    for(let wx=16;wx<roof.width;wx+=38){context.fillStyle=index%2?"#e8be8266":"#91e4e966";context.fillRect(x+wx,roof.top+24,15,12);context.fillStyle="#15283a";context.fillRect(x+wx+7,roof.top+24,2,12);}
    context.fillStyle="#b4dbda";context.fillRect(x+12,roof.top-4,6,4);context.fillRect(x+roof.width-18,roof.top-4,6,4);
    if(index%3===1){context.fillStyle="#111b32";context.fillRect(x+roof.width*.45,roof.top+38,85,25);context.strokeStyle="#db94c4";context.lineWidth=1;context.strokeRect(x+roof.width*.45,roof.top+38,85,25);sceneText(context,"SKY RUN",x+roof.width*.45+42,roof.top+55,"#f3c4df",11);}
    if(index%2===0){context.fillStyle="#506078";context.fillRect(x+roof.width*.5,roof.top-13,22,13);context.fillStyle="#a1b0bd";context.fillRect(x+roof.width*.5-2,roof.top-16,26,4);}
  });
  let finishX=runnerFinish+94-runnerDistance;context.fillStyle="#e4edff";context.fillRect(finishX,100,4,100);
  for(let row=0;row<3;row++)for(let col=0;col<4;col++){context.fillStyle=(row+col)%2===0?"#ffffff":"#18243c";context.fillRect(finishX+col*9,100+row*9,9,9);}
  drawSkylineTraffic(context);
  drawParkourRacer(80+rivalDistance-runnerDistance,rivalY,"#73dda9");drawParkourRacer(80,runnerY,"#6dceff");
}

function updateRunnerRace() {
  let finish = runnerFinish / 10;
  let distance = Math.min(finish, Math.floor(runnerDistance / 10));
  let rival = Math.min(finish, Math.floor(rivalDistance / 10));
  document.getElementById("runnerDistance").textContent = "You: " + distance + " / " + finish + " m | Rival: " + rival + " / " + finish + " m";
  document.getElementById("runnerProgress").value = distance;
  document.getElementById("rivalProgress").value = rival;
}

function restartRunner() {
  saveRunnerBest();
  startRunner();
}

function startRunner() {
  cancelAnimationFrame(runnerFrame);
  runnerDistance = 0;
  rivalDistance = 0;
  rivalY = 200;
  rivalVelocity = 0;
  rivalGrounded = true;
  rivalCheckpoint = 0;
  rivalJumpAt = planRivalJump();
  rivalFalls = 0;
  document.getElementById("rivalMessage").textContent = "Rival falls: 0. Watch for a chance to overtake!";
  runnerRaceTime = 0;
  runnerY = 200;
  runnerVelocity = 0;
  runnerGrounded = true;
  runnerCheckpoint = 0;
  runnerPaused = false;
  runnerRunning = true;
  runnerLastTime = null;
  updateRunnerRace();
  document.getElementById("runnerMessage").textContent = "Go! You are blue. Jump near the roof edges to beat the green racer!";
  document.getElementById("runnerStart").hidden = true;
  document.getElementById("runnerJump").disabled = false;
  document.getElementById("runnerPause").disabled = false;
  document.getElementById("runnerPause").textContent = "Pause";
  runnerCanvas.focus();
  drawRunner();
  runnerFrame = requestAnimationFrame(stepRunner);
}

function jumpRunner() {
  if (runnerRunning && runnerGrounded) {
    runnerVelocity = -560;
    runnerGrounded = false;
  }
}

function runnerKey(event) {
  if (event.target.tagName === "BUTTON") return;
  if (event.code === "Space" || event.code === "ArrowUp") {
    event.preventDefault();
    if (!event.repeat) jumpRunner();
  }
}

function stepRunner(time) {
  if (!runnerRunning) return;
  if (runnerLastTime === null) runnerLastTime = time;
  let seconds = Math.min((time - runnerLastTime) / 1000, 0.032);
  runnerLastTime = time;
  runnerRaceTime += seconds;
  runnerDistance += 250 * seconds;
  stepRival(seconds);
  let previousY = runnerY;
  runnerVelocity += 1500 * seconds;
  runnerY += runnerVelocity * seconds;
  runnerGrounded = false;
  // Land only while falling through the top of a roof, never through its side.
  runnerRoofs.forEach(function(roof, index) {
    let feetX = runnerDistance + 94;
    if (feetX >= roof.x && feetX <= roof.x + roof.width &&
        runnerVelocity >= 0 && previousY <= roof.top && runnerY >= roof.top) {
      runnerY = roof.top;
      runnerVelocity = 0;
      runnerGrounded = true;
      runnerCheckpoint = index;
    }
  });
  if (runnerY > 285) {
    saveRunnerBest();
    let checkpoint = runnerRoofs[runnerCheckpoint];
    runnerDistance = Math.max(0, checkpoint.x - 60);
    runnerY = checkpoint.top;
    runnerVelocity = 0;
    runnerGrounded = true;
    document.getElementById("runnerMessage").textContent = "Back to your rooftop checkpoint! The rival is still racing. Jump closer to the edge!";
  }
  updateRunnerRace();
  drawRunner();
  if (runnerDistance >= runnerFinish || rivalDistance >= runnerFinish) {
    endRunner();
    return;
  }
  runnerFrame = requestAnimationFrame(stepRunner);
}

function saveRunnerBest() {
  let distance = Math.min(runnerFinish / 10, Math.floor(runnerDistance / 10));
  if (distance <= runnerBest) return;
  runnerBest = distance;
  document.getElementById("runnerBest").textContent = "Best distance: " + runnerBest + " m";
  try {
    localStorage.setItem("nickParkourBest", String(runnerBest));
    document.getElementById("runnerSaveNote").textContent = "Your best parkour distance saves in this browser.";
  } catch (error) {
    document.getElementById("runnerSaveNote").textContent = "Saving is unavailable. Your best lasts until this page is refreshed.";
  }
}

function endRunner() {
  runnerRunning = false;
  runnerPaused = false;
  cancelAnimationFrame(runnerFrame);
  saveRunnerBest();
  let won = runnerDistance >= runnerFinish;
  if (won) celebrateGame("runner");
  document.getElementById("runnerMessage").textContent = won ?
    "You win the parkour race! Finish time: " + runnerRaceTime.toFixed(1) + " seconds. Amazing jumping!" :
    "The green racer reached the finish first! Try again and time your rooftop jumps!";
  document.getElementById("runnerStart").textContent = "Race Again";
  document.getElementById("runnerStart").hidden = false;
  document.getElementById("runnerJump").disabled = true;
  document.getElementById("runnerPause").disabled = true;
  document.getElementById("runnerStart").focus();
}

function pauseRunner() {
  runnerRunning = false;
  runnerPaused = true;
  cancelAnimationFrame(runnerFrame);
  saveRunnerBest();
  document.getElementById("runnerMessage").textContent = "Race paused. Press Resume when ready!";
  document.getElementById("runnerPause").textContent = "Resume";
  document.getElementById("runnerJump").disabled = true;
}

function toggleRunnerPause() {
  if (runnerRunning) {
    pauseRunner();
  } else if (runnerPaused) {
    runnerPaused = false;
    runnerRunning = true;
    runnerLastTime = null;
    document.getElementById("runnerPause").textContent = "Pause";
    document.getElementById("runnerJump").disabled = false;
    document.getElementById("runnerMessage").textContent = "Go! Race across the rooftops!";
    runnerCanvas.focus();
    runnerFrame = requestAnimationFrame(stepRunner);
  }
}

document.addEventListener("visibilitychange", function() {
  if (document.hidden && runnerRunning) pauseRunner();
});

let huntActive = false;
let huntHits = 0;
let huntShots = 10;
let huntBest = 0;
let huntPoints = 0;
let huntPointBest = 0;
let huntStreak = 0;
let huntGold = false;
let huntMoveTimer;
let huntEffectTimer;
let huntSoundOn = false;
let huntAudio;
let huntSoundVoices = [];
try {
  let saved = Number(localStorage.getItem("nickHuntBest"));
  if (Number.isInteger(saved) && saved >= 0 && saved <= 10) huntBest = saved;
  let points = Number(localStorage.getItem("nickHuntPointBest"));
  if (Number.isInteger(points) && points >= 0 && points <= 6000) huntPointBest = points;
} catch (error) {
  document.getElementById("huntSaveNote").textContent = "Saved scores could not be loaded. You can still play!";
}
updateHuntScore();

function updateHuntScore() {
  document.getElementById("huntScore").textContent = "Hits: " + huntHits + " | Shots left: " + huntShots;
  document.getElementById("huntBest").textContent = "Best accuracy: " + huntBest + " out of 10";
  document.getElementById("huntPoints").textContent = huntPoints;
  document.getElementById("huntAmmo").textContent = huntShots;
  document.getElementById("huntCombo").textContent = "x" + Math.min(3, 1 + Math.floor(huntStreak / 3));
  document.getElementById("huntRecord").textContent = huntPointBest;
}

function startHunt() {
  hideHuntReticle();
  clearTimeout(huntMoveTimer);
  clearTimeout(huntEffectTimer);
  huntActive = true;
  huntHits = 0;
  huntShots = 10;
  huntPoints = 0;
  huntStreak = 0;
  updateHuntScore();
  document.getElementById("huntEffect").textContent = "";
  document.getElementById("huntMessage").textContent = "The hunt is on! Chain hits and watch for golden targets!";
  document.getElementById("huntRank").textContent = "Earn 1,500 points to become a Forest Legend!";
  document.getElementById("huntStart").textContent = "Restart Hunt";
  document.getElementById("huntTarget").hidden = false;
  moveHuntTarget();
  document.getElementById("huntTarget").focus();
}

function moveHuntTarget() {
  clearTimeout(huntMoveTimer);
  if (!huntActive || document.hidden) return;
  let zone = Math.min(3, 1 + Math.floor((10 - huntShots) / 4));
  let target = document.getElementById("huntTarget");
  let clearing = document.getElementById("huntClearing");
  huntGold = Math.random() < 0.25;
  target.classList.toggle("gold-target", huntGold);
  target.setAttribute("aria-label", (huntGold ? "Golden" : "Wooden") + " deer target, " + (huntGold ? 200 : 100) + " base points. Shoot!");
  document.getElementById("huntTargetValue").textContent = huntGold ? "200 ★" : "100";
  target.style.left = (4 + Math.random() * 58) + "%";
  target.style.top = (30 + Math.random() * 22) + "%";
  target.style.setProperty("--sway", (zone === 1 ? 1000 : zone === 2 ? 750 : 500) + "ms");
  clearing.dataset.zone = zone;
  clearing.classList.add("hunt-playing");
  document.getElementById("huntZone").textContent = ["ZONE 1 · SUNSET CLEARING", "ZONE 2 · MISTY PINES", "ZONE 3 · MOONLIGHT GROVE"][zone - 1];
  huntMoveTimer = setTimeout(function() {
    huntStreak = 0;
    updateHuntScore();
    document.getElementById("huntMessage").textContent = "Target escaped! Combo reset. Watch for the next one!";
    moveHuntTarget();
  }, zone === 1 ? 2200 : zone === 2 ? 1700 : 1300);
}

function huntShotEffect(hit, points) {
  let effect = document.getElementById("huntEffect");
  let target = document.getElementById("huntTarget");
  effect.style.left = hit ? target.style.left : "40%";
  effect.style.top = hit ? target.style.top : "45%";
  effect.textContent = hit ? "+" + points + " ✦" : "MISS";
  effect.classList.remove("hunt-pop");
  void effect.offsetWidth;
  effect.classList.add("hunt-pop");
  clearTimeout(huntEffectTimer);
  huntEffectTimer = setTimeout(function() { effect.textContent = ""; }, 650);
  playHuntTone(hit ? (huntGold ? "gold" : huntStreak >= 3 ? "combo" : "hit") : "miss");
}

function saveHuntRecords() {
  huntBest = Math.max(huntBest, huntHits);
  huntPointBest = Math.max(huntPointBest, huntPoints);
  try {
    localStorage.setItem("nickHuntBest", String(huntBest));
    localStorage.setItem("nickHuntPointBest", String(huntPointBest));
    document.getElementById("huntSaveNote").textContent = "Your points and accuracy records save in this browser.";
  } catch (error) {
    document.getElementById("huntSaveNote").textContent = "Saving is unavailable. Your records last until this page is refreshed.";
  }
}

function takeHuntShot(hit) {
  if (!huntActive || huntShots === 0) return;
  huntShots--;
  let earned = 0;
  if (hit) {
    huntHits++;
    huntStreak++;
    earned = (huntGold ? 200 : 100) * Math.min(3, 1 + Math.floor(huntStreak / 3));
    huntPoints += earned;
  } else {
    huntStreak = 0;
  }
  huntShotEffect(hit, earned);
  saveHuntRecords();
  updateHuntScore();
  let message = hit ? "Bullseye! +" + earned + " points!" : "Miss! Line up your next shot!";
  if (huntShots === 0) {
    huntActive = false;
    clearTimeout(huntMoveTimer);
    document.getElementById("huntClearing").classList.remove("hunt-playing");
    document.getElementById("huntTarget").hidden = true;
    document.getElementById("huntStart").textContent = "Play Again";
    document.getElementById("huntStart").focus();
    if (huntPoints >= 1500) celebrateGame("hunting");
    let rank = huntPoints >= 1500 ? "FOREST LEGEND" : huntPoints >= 900 ? "EXPERT TRACKER" : huntPoints >= 400 ? "WOODLAND SCOUT" : "TRAIL ROOKIE";
    document.getElementById("huntRank").textContent = rank + " · " + huntPoints + " points · " + (huntHits * 10) + "% accuracy";
    playHuntTone("finish");
    message += " Round complete! " + huntPoints + " points, " + huntHits + " hits out of 10.";
  } else {
    moveHuntTarget();
  }
  document.getElementById("huntMessage").textContent = "Shot " + (10 - huntShots) + ": " + message;
}

function toggleHuntSound() {
  huntSoundOn = !huntSoundOn;
  document.getElementById("huntSound").textContent = "Sound: " + (huntSoundOn ? "On" : "Off");
  document.getElementById("huntSound").setAttribute("aria-pressed", String(huntSoundOn));
  if (huntSoundOn) playHuntTone("hit");
  else stopHuntSounds();
}

function stopHuntSounds() {
  huntSoundVoices.forEach(function(tone) {
    try { tone.stop(); } catch (error) { /* The note may already have ended. */ }
  });
  huntSoundVoices = [];
}

function playHuntTone(effect) {
  if (!huntSoundOn) return;
  try {
    if (!huntAudio) huntAudio = new (window.AudioContext || window.webkitAudioContext)();
    if (huntAudio.state === "suspended") huntAudio.resume().catch(function() {});
    // Each note has a quick fade in and out to keep the louder sounds smooth.
    function note(frequency, endFrequency, delay, duration, loudness, type) {
      let start = huntAudio.currentTime + delay;
      let tone = huntAudio.createOscillator();
      let volume = huntAudio.createGain();
      tone.type = type;
      tone.frequency.setValueAtTime(frequency, start);
      tone.frequency.exponentialRampToValueAtTime(endFrequency, start + duration);
      volume.gain.setValueAtTime(0.001, start);
      volume.gain.linearRampToValueAtTime(loudness, start + 0.008);
      volume.gain.exponentialRampToValueAtTime(0.001, start + duration);
      tone.connect(volume);
      volume.connect(huntAudio.destination);
      huntSoundVoices.push(tone);
      tone.onended = function() {
        tone.disconnect();
        volume.disconnect();
        huntSoundVoices = huntSoundVoices.filter(function(voice) { return voice !== tone; });
      };
      tone.start(start);
      tone.stop(start + duration + 0.01);
    }

    if (effect === "finish") {
      // A rising victory fanfare, with a low harmony under the final note.
      [523, 659, 784, 1047].forEach(function(pitch, index) {
        note(pitch, pitch, 0.2 + index * 0.13, 0.22, 0.20, "triangle");
      });
      note(523, 523, 0.59, 0.35, 0.13, "sine");
    } else {
      // A short bass pop gives every shot a punchy arcade feel.
      note(160, 55, 0, 0.12, 0.23, "triangle");
      if (effect === "miss") {
        note(300, 100, 0.02, 0.23, 0.19, "triangle");
      } else {
        let pitches = effect === "gold" ? [784, 1047, 1568] :
          effect === "combo" ? [659, 880, 1319] : [660, 990];
        pitches.forEach(function(pitch, index) {
          note(pitch, pitch * 1.04, 0.04 + index * 0.065, 0.16, 0.21, "triangle");
        });
      }
    }
  } catch (error) {
    stopHuntSounds();
    huntSoundOn = false;
    document.getElementById("huntSound").textContent = "Sound unavailable";
    document.getElementById("huntSound").setAttribute("aria-pressed", "false");
  }
}

function pauseHunt() {
  stopHuntSounds();
  clearTimeout(huntMoveTimer);
  clearTimeout(huntEffectTimer);
  document.getElementById("huntClearing").classList.remove("hunt-playing");
  document.getElementById("huntEffect").textContent = "";
}

document.addEventListener("visibilitychange", function() {
  if (document.hidden) {
    pauseHunt();
  } else if (huntActive && document.getElementById("hunting").style.display === "block") {
    moveHuntTarget();
  }
});

// Shared helpers for the four arcade games. Records stay on the Leaderboard.
let arcadeRecords = { boss: 0, storm: 0, castle: 0, portal: null };
try {
  let saved = JSON.parse(localStorage.getItem("nickArcadeRecords"));
  if (saved && typeof saved === "object") {
    ["boss", "storm", "castle", "portal"].forEach(function(game) {
      if (Number.isSafeInteger(saved[game]) && saved[game] >= 0 &&
          (game !== "portal" || saved[game] > 0)) arcadeRecords[game] = saved[game];
    });
  }
} catch (error) {
  document.getElementById("arcadeSaveNote").textContent = "Saved records could not be loaded. You can still play!";
}
function displayArcadeRecords() {
  document.getElementById("bossRecord").textContent = "Best score: " + arcadeRecords.boss;
  document.getElementById("stormRecord").textContent = "Most waves survived: " + arcadeRecords.storm;
  document.getElementById("castleRecord").textContent = "Best defense score: " + arcadeRecords.castle;
  document.getElementById("portalRecord").textContent = "Fewest moves for all rooms: " +
    (arcadeRecords.portal === null ? "No escapes yet" : arcadeRecords.portal);
}
function saveArcadeRecord(game, score) {
  let better = game === "portal" ? arcadeRecords.portal === null || score < arcadeRecords.portal : score > arcadeRecords[game];
  if (!better) return;
  arcadeRecords[game] = score;
  displayArcadeRecords();
  try {
    localStorage.setItem("nickArcadeRecords", JSON.stringify(arcadeRecords));
    document.getElementById("arcadeSaveNote").textContent = "New game records save automatically in this browser.";
  } catch (error) {
    document.getElementById("arcadeSaveNote").textContent = "Saving is unavailable. New records last until this page is refreshed.";
  }
}
displayArcadeRecords();

// Boss battle is turn-based: the warnings stay visible until you choose Fire.
let bossActive = false;
let arcadePage = "home";
let arcadePlayers = { boss: { x: 360, y: 280 }, storm: { x: 360, y: 280 }, castle: { x: 360, y: 290 } };
let arcadeKeys = new Set();
let arcadeMoveFrame;
let arcadeMoveTime = null;
let bossAttackY = 210;
let stormAttackY = 250;
let bossStage = 1;
let bossHealth = 12;
let bossHearts = 5;
let bossTurn = 0;
let bossScore = 0;
let bossDangers = [];
let bossWeak = 0;
let bossLastShot = null;
function planBossTurn() {
  let danger = (bossTurn + bossStage) % 3;
  bossDangers = bossStage === 3 ? [danger, (danger + 1) % 3] : [danger];
  bossWeak = (bossTurn * 2 + bossStage + 1) % 3;
  bossAttackY = bossTurn % 2 === 0 ? 210 : 265;
}
function renderBoss() {
  let names = ["Bolt Bot", "Laser Golem", "Mega Mech"];
  document.getElementById("bossStats").textContent = names[bossStage - 1] + " | Boss health: " + bossHealth + " | Your hearts: " + bossHearts + " | Score: " + bossScore;
  document.getElementById("bossFire").disabled = !bossActive;
  drawBossScene();
}
function startBoss() {
  bossActive = true; bossStage = 1; bossHealth = 12; bossHearts = 5;
  bossTurn = 0; bossScore = 0;
  bossLastShot = null;
  resetArcadePlayer("boss");
  planBossTurn(); renderBoss();
  document.getElementById("bossMessage").textContent = "Use WASD to move out of red boxes. Stand in the gold box for a stronger shot. Press F to fire!";
  document.getElementById("bossScene").focus();
}
function fireBoss() {
  if (!bossActive) return;
  let player = arcadePlayers.boss;
  let damage = Math.abs(player.x - (bossWeak * 240 + 120)) <= 80 && Math.abs(player.y - 240) <= 28 ? 3 : 1;
  bossScore += Math.min(damage, bossHealth) * 10;
  bossHealth = Math.max(0, bossHealth - damage);
  let hit = inArcadeDanger(player, bossDangers, bossAttackY);
  bossLastShot = { x: player.x, y: player.y, hit: hit, damage: damage };
  if (hit) bossHearts--;
  let message = hit ? "Zap! You lost a heart." : "Great dodge!";
  message += " Your shot dealt " + damage + " damage.";
  if (bossHearts === 0) {
    bossActive = false; message += " Battle over! Try another strategy.";
  } else if (bossHealth === 0) {
    bossScore += 100;
    if (bossStage === 3) {
      bossScore += bossHearts * 50;
      bossActive = false; celebrateGame("boss"); message = "Victory! All three robots defeated! Score: " + bossScore;
    } else {
      bossStage++; bossHealth = 12 + (bossStage - 1) * 3;
      message += " Boss defeated! A stronger robot enters the arena!";
    }
  }
  saveArcadeRecord("boss", bossScore);
  bossTurn++; planBossTurn(); renderBoss();
  document.getElementById("bossMessage").textContent = message;
  animateArcadeScene("bossScene");
}

// Storm warnings use one timer. Leaving the page or tab pauses it.
let stormActive = false, stormPaused = false;
let stormHearts = 3, stormWaves = 0;
let stormDangers = [], stormTimer, stormDeadline = 0;
let stormLastImpact = null;
function renderStorm() {
  let hazard = (stormWaves + 1) % 5 === 0 ? "TORNADO" : stormWaves % 2 === 0 ? "LIGHTNING" : "ROCKS";
  document.getElementById("stormStats").textContent = "Waves survived: " + stormWaves + " | Hearts: " + stormHearts;
  document.getElementById("stormPause").disabled = !stormActive;
  document.getElementById("stormPause").textContent = stormPaused ? "Resume" : "Pause";
  drawStormScene();
}
function startStorm() {
  clearInterval(stormTimer);
  stormActive = true; stormPaused = false; stormHearts = 3; stormWaves = 0;
  stormLastImpact = null;
  resetArcadePlayer("storm");
  document.getElementById("stormMessage").textContent = "Storm incoming! Move with WASD to escape the red warning boxes!";
  document.getElementById("stormScene").focus();
  nextStormWave();
}
function nextStormWave() {
  clearInterval(stormTimer);
  let danger = Math.floor(Math.random() * 3);
  stormDangers = (stormWaves + 1) % 5 === 0 ? [danger, (danger + 1) % 3] : [danger];
  stormAttackY = Math.random() < 0.5 ? 210 : 265;
  stormDeadline = Date.now() + Math.max(800, 2200 - stormWaves * 60);
  renderStorm(); updateStormClock();
  stormTimer = setInterval(updateStormClock, 100);
}
function updateStormClock() {
  if (!stormActive || stormPaused) return;
  let left = Math.max(0, stormDeadline - Date.now());
  document.getElementById("stormClock").textContent = "Impact in " + (left / 1000).toFixed(1) + " seconds";
  if (left === 0) resolveStormWave();
  else drawStormScene();
}
function resolveStormWave() {
  clearInterval(stormTimer);
  let hit = inArcadeDanger(arcadePlayers.storm, stormDangers, stormAttackY);
  stormLastImpact = { lanes: stormDangers.slice(), hit: hit, type: (stormWaves + 1) % 5 === 0 ? "tornado" : stormWaves % 2 === 0 ? "lightning" : "rocks" };
  if (hit) stormHearts--;
  if (stormHearts === 0) {
    stormActive = false;
    document.getElementById("stormMessage").textContent = "The storm caught you! You survived " + stormWaves + " waves. Try again!";
    document.getElementById("stormClock").textContent = "Storm over";
    renderStorm();
  } else {
    stormWaves++;
    if (stormWaves % 10 === 0) celebrateGame("storm");
    saveArcadeRecord("storm", stormWaves);
    document.getElementById("stormMessage").textContent = hit ? "Ouch! One heart lost. A new wave is coming!" : "Dodged it! Watch the next warning!";
    nextStormWave();
  }
  animateArcadeScene("stormScene");
}
function pauseStorm() {
  stopArcadeMovement();
  clearInterval(stormTimer); stormPaused = true;
  document.getElementById("stormClock").textContent = "Paused — press Resume when ready";
  renderStorm();
}
function toggleStormPause() {
  if (!stormActive) return;
  if (stormPaused) {
    stormPaused = false;
    // Keep the current warning and give a fresh reaction window after a pause.
    stormDeadline = Date.now() + Math.max(800, 2200 - stormWaves * 60);
    renderStorm(); updateStormClock();
    stormTimer = setInterval(updateStormClock, 100);
  } else pauseStorm();
}
document.addEventListener("visibilitychange", function() {
  if (document.hidden && stormActive && !stormPaused) pauseStorm();
});

// Castle defense lets the player plan upgrades before advancing each wave.
let castleActive = false, castleHealth = 15, castleCoins = 100, castleWaves = 0;
let castlePads = [{x:180,y:135},{x:380,y:135},{x:540,y:140},{x:220,y:280},{x:420,y:280},{x:585,y:280}];
let castlePath = [{x:-20,y:65},{x:630,y:65},{x:630,y:205},{x:105,y:205},{x:105,y:350},{x:655,y:350}];
let castleWaveLimit = 30;
let castleTowers = castlePads.map(function() { return 0; }), castleEnemies = 6;
let castleLastDamage = null;
let castleWaveRunning = false, castleWavePaused = false;
let castleWaveElapsed = 0, castleWaveFrame, castleWaveLastTime = null;
let castleSpeed = 2;
let castleCombatCarry = 0;
function setCastleSpeed() {
  let speed = Number(document.getElementById("castleSpeed").value);
  if ([1, 2, 3].includes(speed)) castleSpeed = speed;
}

// Mix the newer designs into early and middle upgrades. Weapon stats follow level.
let castleTurretNames = ["Empty pad", "Crossbow", "Tesla Coil", "Cannon", "Frost Reactor", "Twin Cannon", "Sunbeam Cannon", "Crystal Blaster", "Void Prism",
  "Rocket Rack", "Dragonfire Turret", "Plasma Lance", "Quantum Disruptor", "Railgun", "Meteor Forge", "Starfall Turret", "Celestial Titan"];
let castleTurretDesigns = [0, 1, 9, 2, 10, 3, 11, 4, 12, 5, 13, 6, 14, 7, 15, 8, 16];
let castleTurretColors = ["", "#efbd64", "#ff9c56", "#62d3ec", "#b68cff", "#ff795b", "#f581f5", "#7fffe0", "#ffdf77",
    "#9cb7ff", "#a7f2ff", "#ffe481", "#cc8dff", "#ff8c52", "#9bffd7", "#ffbe6d", "#fff0ab"];
let castleWeapons = [null,
  { damage: 4, reload: 0.65, flight: 0.22, range: 140 },
  { damage: 9, reload: 0.85, flight: 0.30, range: 150, kind: "lightning", chainTargets: 3, chainRange: 95, chainDecay: 0.65 },
  { damage: 12, reload: 0.5, flight: 0.20, range: 160 },
  { damage: 20, reload: 0.6, flight: 0.16, range: 170 },
  { damage: 35, reload: 0.8, flight: 0.40, range: 180 },
  { damage: 48, reload: 0.5, flight: 0.18, range: 190, kind: "beam" },
  { damage: 90, reload: 0.8, flight: 0.12, range: 220 },
  { damage: 130, reload: 0.6, flight: 0.25, range: 240 },
  { damage: 170, reload: 0.55, flight: 0.16, range: 245 },
  { damage: 220, reload: 0.6, flight: 0.24, range: 250 },
  { damage: 300, reload: 0.65, flight: 0.12, range: 260 },
  { damage: 380, reload: 0.55, flight: 0.20, range: 265 },
  { damage: 500, reload: 0.6, flight: 0.22, range: 270 },
  { damage: 650, reload: 0.7, flight: 0.15, range: 280 },
  { damage: 850, reload: 0.65, flight: 0.30, range: 290 },
  { damage: 1200, reload: 0.8, flight: 0.25, range: 310 }
];
let castleMonsters = [];
let castleTurretStates = castlePads.map(newCastleTurret);
let castleWaveDamage = 0;
let castleImpacts = [];
function newCastleTurret() { return { angle: 0, cooldown: 0, target: null, shot: null, barrel: 0, recoil: 0 }; }
function castleMonsterStats() {
  return { hp: 20 + castleWaves * 9, speed: 65 + castleWaves * 3, damage: 1 + Math.floor(castleWaves / 5) };
}
function castleBossHealth() {
  return castleMonsterStats().hp * (10 + Math.floor(castleWaves / 5));
}
function castleCost(lane) { return 20 + castleTowers[lane] * 15; }
function castleTurretColor(level) { return castleTurretColors[castleTurretDesigns[level]]; }
function planCastleWave() {
  castleEnemies = 6 + Math.floor(castleWaves * 1.2);
}
function renderCastle() {
  document.getElementById("castleStats").textContent = "Wave: " + castleWaves + " / " + castleWaveLimit + " | Castle health: " + castleHealth + " | Coins: " + castleCoins;
  updateCastleBuildButton();
  let stats = castleMonsterStats();
  document.getElementById("castleForecast").textContent = (castleWaveRunning ? "Attacking wave: " : "Next wave: ") + castleEnemies + " monsters · " + stats.hp + " HP · " + stats.damage + " castle damage" +
    ((castleWaves + 1) % 5 === 0 ? " · BOSS: " + castleBossHealth() + " HP" : "");
  document.getElementById("castleWave").disabled = !castleActive || castleWaveRunning;
  document.getElementById("castlePause").disabled = !castleWaveRunning;
  document.getElementById("castlePause").textContent = castleWavePaused ? "Resume Attack" : "Pause Attack";
  drawCastleScene();
}
function startCastle() {
  castleCombatCarry = 0;
  cancelAnimationFrame(castleWaveFrame);
  castleWaveRunning = false; castleWavePaused = false; castleWaveElapsed = 0; castleWaveLastTime = null;
  castleActive = true; castleHealth = 15; castleCoins = 100; castleWaves = 0; castleTowers = castlePads.map(function() { return 0; });
  castleLastDamage = null;
  castleMonsters = []; castleWaveDamage = 0;
  castleImpacts = [];
  castleTurretStates = castlePads.map(newCastleTurret);
  resetArcadePlayer("castle");
  planCastleWave(); renderCastle();
  document.getElementById("castleMessage").textContent = "Build beside the winding trail! Walk near a pad, press E, then N to send a wave.";
  document.getElementById("castleScene").focus();
}
function buildCastleTower(lane) {
  if (!castleActive || castleTowers[lane] >= castleWeapons.length - 1 || castleCoins < castleCost(lane)) return;
  castleCoins -= castleCost(lane); castleTowers[lane]++;
  renderCastle();
  let weapon = castleWeapons[castleTowers[lane]];
  document.getElementById("castleMessage").textContent = castleTurretNames[castleTowers[lane]] + " installed! " + weapon.damage + " damage per shot, " + weapon.reload + " seconds to reload." +
    (weapon.kind === "lightning" ? " Chains to up to 3 monsters: 9 → 6 → 4 damage." : weapon.kind === "beam" ? " Fires a focused sunbeam." : "");
}
function sendCastleWave() {
  if (!castleActive || castleWaveRunning) return;
  castleCombatCarry = 0;
  castleWaveRunning = true; castleWavePaused = false; castleWaveElapsed = 0; castleWaveLastTime = null;
  castleMonsters = []; castleWaveDamage = 0;
  castleImpacts = [];
  castleTurretStates = castlePads.map(newCastleTurret);
  let stats = castleMonsterStats();
  for (let i = 0; i < castleEnemies; i++) {
    let boss = (castleWaves + 1) % 5 === 0 && i === castleEnemies - 1;
    let hp = boss ? castleBossHealth() : stats.hp;
    castleMonsters.push({ id: i, x: castlePath[0].x, y: castlePath[0].y, progress: 0,
      hp: hp, maxHp: hp, speed: stats.speed * (boss ? 0.75 : 1), damage: boss ? stats.damage * 3 : stats.damage,
      bounty: boss ? 100 : 5, boss: boss, spawnAt: i * 0.85, dead: false, escaped: false, hitFlash: 0 });
  }
  castleLastDamage = null;
  renderCastle();
  document.getElementById("castleMessage").textContent = "Wave " + (castleWaves + 1) + " incoming! Watch your turrets stop the marching monsters!";
  castleWaveFrame = requestAnimationFrame(stepCastleWave);
}
function finishCastleWave() {
  if (!castleWaveRunning) return;
  castleWaveRunning = false; castleWavePaused = false;
  cancelAnimationFrame(castleWaveFrame);
  let damage = castleWaveDamage;
  castleTurretStates.forEach(function(turret) { turret.shot = null; turret.target = null; });
  castleLastDamage = damage;
  let message = damage ? "Monsters broke through for " + damage + " damage!" : "Your towers stopped every monster!";
  if (castleHealth === 0) {
    castleActive = false; message += " The castle fell. Rebuild and try again!";
  } else {
    castleWaves++; castleCoins += 40 + castleWaves * 2;
    if (castleWaves === castleWaveLimit) { castleActive = false; celebrateGame("castle"); message = "Victory! Your castle survived all " + castleWaveLimit + " waves!"; }
  }
  saveArcadeRecord("castle", castleWaves * 100 + (castleWaves === castleWaveLimit ? castleHealth * 10 : 0));
  if (castleActive) planCastleWave();
  renderCastle();
  document.getElementById("castleMessage").textContent = message;
  animateArcadeScene("castleScene");
}

// Tile puzzles: # wall, K key, D door, T switch, B bridge, A paired portals.
let portalRooms = [
  ["#######", "#S.K#E#", "###.#D#", "#A..#.#", "#.###.#", "#...A.#", "#######"],
  ["#######", "#S.T#E#", "#.#.#D#", "#K#A#B#", "#####.#", "#...A.#", "#######"],
  ["#######", "#S#E.K#", "#.#D#.#", "#T.BA.#", "###.#.#", "#A....#", "#######"]
];
let portalActive = false, portalRoom = 0, portalMoves = 0;
let portalX = 1, portalY = 1, portalHasKey = false, portalSwitch = false;
function loadPortalRoom() {
  portalHasKey = false; portalSwitch = false;
  let map = portalRooms[portalRoom];
  for (let y = 0; y < 7; y++) for (let x = 0; x < 7; x++) if (map[y][x] === "S") { portalX = x; portalY = y; }
  renderPortal();
}
function renderPortal() {
  let board = document.getElementById("portalBoard");
  board.dataset.room=portalRoom;
  board.replaceChildren();
  let descriptions = { "#": "Wall", ".": "Floor", S: "Start", K: "Key", D: "Door", T: "Switch", B: "Bridge", A: "Portal", E: "Exit" };
  for (let y = 0; y < 7; y++) {
    for (let x = 0; x < 7; x++) {
      let tile = portalRooms[portalRoom][y][x];
      let player = x === portalX && y === portalY;
      let cell = document.createElement("span");
      cell.className = "portal-tile tile-" + (tile === "#" ? "wall" : tile === "." || tile === "S" ? "floor" : tile);
      cell.classList.toggle("tile-open", tile === "B" && portalSwitch || tile === "D" && portalHasKey);
      let icons = { K: "⚿", D: portalHasKey ? "⌑" : "▥", T: "⏻", B: "═", A: "◎", E: "⇨" };
      cell.textContent = player ? "" : tile === "#" || tile === "." || tile === "S" || tile === "K" && portalHasKey ? "" : icons[tile];
      if (player) {
        let explorer = document.createElement("span");
        explorer.className = "portal-explorer";
        explorer.setAttribute("aria-hidden", "true");
        cell.appendChild(explorer);
      }
      if(!player && !(tile==="K"&&portalHasKey) && ["K","D","T","E"].includes(tile)) {
        cell.textContent="";let object=document.createElement("span");
        object.className="puzzle-object object-"+tile;object.setAttribute("aria-hidden","true");cell.appendChild(object);
      }
      cell.classList.toggle("switch-on",tile==="T"&&portalSwitch);
      cell.classList.toggle("tile-player", player);
      cell.setAttribute("role", "img");
      cell.setAttribute("aria-label", "Row " + (y + 1) + ", column " + (x + 1) + ": " + (player ? "You, on " + descriptions[tile] : tile === "K" && portalHasKey ? "Floor" : descriptions[tile]));
      board.appendChild(cell);
    }
  }
  document.getElementById("portalStats").textContent = "Room " + (portalRoom + 1) + " / 3 | Moves: " + portalMoves + " | Key: " + (portalHasKey ? "Yes" : "No") + " | Bridge: " + (portalSwitch ? "Open" : "Closed");
  document.getElementById("portalRetry").disabled = !portalActive;
}
function startPortal() {
  portalActive = true; portalRoom = 0; portalMoves = 0; loadPortalRoom();
  document.getElementById("portalMessage").textContent = "Room 1: Find the key and the portal route to the exit!";
  document.getElementById("portalBoard").focus();
}
function retryPortalRoom() {
  if (!portalActive) return;
  portalMoves += 5; loadPortalRoom();
  document.getElementById("portalMessage").textContent = "Room reset. Five retry moves added. Find a new route!";
}
function movePortal(dx, dy) {
  if (!portalActive) return;
  let x = portalX + dx, y = portalY + dy;
  let tile = portalRooms[portalRoom][y]?.[x];
  let message = "";
  if (!tile || tile === "#") message = "A wall blocks that direction.";
  else if (tile === "D" && !portalHasKey) message = "Find the key to unlock this door.";
  else if (tile === "B" && !portalSwitch) message = "Step on T to open this bridge.";
  else if (tile === "E" && (!portalHasKey || portalRooms[portalRoom].some(function(row) { return row.includes("T"); }) && !portalSwitch)) message = "The exit needs your key and any room switch activated.";
  if (message) { document.getElementById("portalMessage").textContent = message; return; }
  portalMoves++; portalX = x; portalY = y;
  if (tile === "K") { portalHasKey = true; message = "Key collected! Doors are unlocked."; }
  if (tile === "T") { portalSwitch = true; message = "Switch activated! The bridge is open."; }
  if (tile === "A") {
    for (let py = 0; py < 7; py++) for (let px = 0; px < 7; px++) {
      if (portalRooms[portalRoom][py][px] === "A" && (px !== x || py !== y)) { portalX = px; portalY = py; }
    }
    message = "Whoosh! Teleported to the other purple portal.";
  }
  if (tile === "E") {
    if (portalRoom === portalRooms.length - 1) {
      portalActive = false; celebrateGame("portal"); saveArcadeRecord("portal", portalMoves);
      message = "You escaped all three rooms in " + portalMoves + " moves! Brilliant puzzling!";
    } else { portalRoom++; loadPortalRoom(); message = "Room cleared! Welcome to room " + (portalRoom + 1) + ". Find its key and switch!"; }
  }
  renderPortal();
  document.getElementById("portalMessage").textContent = (message || "Keep exploring!") + " Position: row " + (portalY + 1) + ", column " + (portalX + 1) + ".";
}
function portalKey(event) {
  let directions = { arrowup: [0, -1], arrowdown: [0, 1], arrowleft: [-1, 0], arrowright: [1, 0] };
  let direction = directions[event.key.toLowerCase()];
  if (direction) { event.preventDefault(); movePortal(...direction); }
}
["bossScene", "stormScene", "castleScene", "adventureScene"].forEach(function(id) { prepareGameCanvas(document.getElementById(id)); });
// Show the controls before the player starts; inactive controls cannot change scores.
planBossTurn(); renderBoss(); renderStorm(); renderCastle(); loadPortalRoom();

// Draw game state directly: every warning, character, and tower matches the controls.
function animateArcadeScene(id) {
  let canvas = document.getElementById(id);
  canvas.classList.remove("scene-action");
  void canvas.offsetWidth;
  canvas.classList.add("scene-action");
}
function sceneText(context, text, x, y, color, size) {
  context.fillStyle = color;
  context.font = "bold " + size + "px Arial";
  context.textAlign = "center";
  context.fillText(text, x, y);
}
function sceneHero(context, x, feet) {
  context.save();context.translate(x,feet);context.scale(1.12,1.12);
  context.fillStyle="#06112155";context.beginPath();context.ellipse(0,3,24,7,0,0,Math.PI*2);context.fill();
  context.fillStyle="#112840";context.fillRect(-15,-13,12,15);context.fillRect(3,-13,12,15);context.fillStyle="#6acfe9";context.fillRect(-17,-2,16,5);context.fillRect(2,-2,16,5);
  castlePolygon(context,[[-18,-34],[-12,-41],[13,-41],[18,-34],[14,-10],[-14,-10]],"#2b83b6");context.fillStyle="#7acdf0";context.fillRect(-10,-36,20,15);context.fillStyle="#e2f5ff";context.fillRect(-5,-32,10,4);
  context.fillStyle="#1a4164";context.fillRect(-24,-35,8,25);context.fillRect(16,-35,8,25);context.fillStyle="#dcbda0";context.fillRect(-24,-13,8,6);context.fillRect(16,-13,8,6);
  context.fillStyle="#152b44";context.fillRect(-17,-58,34,23);context.fillStyle="#54b7dc";context.fillRect(-16,-60,32,13);
  context.fillStyle="#b9f4f9";context.fillRect(-11,-50,25,8);context.fillStyle="#234257";context.fillRect(9,-49,3,5);context.fillStyle="#ffda87";context.fillRect(-4,-40,9,3);
  context.restore();
}
function sceneLanes(context, dangers, ground) {
  context.fillStyle = ground; context.fillRect(0, 150, 720, 170);
  for (let lane = 0; lane < 3; lane++) {
    context.fillStyle = dangers.includes(lane) ? "#b540494d" : "#9ed5c00d";
    context.fillRect(lane * 240 + 5, 150, 230, 170);
    context.fillStyle = "#c4e5ef55"; context.fillRect(lane * 240, 150, 2, 170);
    
  }
}
function drawBossScene() {
  let context = document.getElementById("bossScene").getContext("2d");
  context.fillStyle = "#111b36"; context.fillRect(0, 0, 720, 320);
  drawBossBackdrop(context);
  sceneLanes(context, [], "#1a2944");
  drawFloorGrid(context);
  if (bossActive) drawArcadeDanger(context,bossDangers,bossAttackY);
  context.save();context.translate(360,85);context.scale(1.18,1.05);context.translate(-360,-85);drawArenaMech(context,bossStage);context.restore();
  drawBossEnergy(context);
  context.fillStyle = "#111827"; context.fillRect(250, 8, 220, 8);
  context.fillStyle = "#83e3a7"; context.fillRect(250, 8, 220 * bossHealth / (12 + (bossStage - 1) * 3), 8);
  for (let lane = 0; lane < 3; lane++) {
    let x = lane * 240 + 120;
    if (bossActive && bossDangers.includes(lane)) {
      sceneText(context, "NEXT ATTACK ↓", x, 170, "#ffbdac", 15);
    }
    if (bossActive && bossWeak === lane) {
      context.strokeStyle = "#ffe389"; context.lineWidth = 3; context.strokeRect(x - 80, 212, 160, 56);
      sceneText(context, "STAND HERE: 3 DMG", x, 205, "#ffe389", 13);
    }
  }
  if (bossLastShot) {
    let x = bossLastShot.x;
    context.strokeStyle = "#86eaff"; context.lineWidth = 5; context.beginPath(); context.moveTo(x, bossLastShot.y - 25); context.lineTo(360, 110); context.stroke();
    sceneText(context, "LAST SHOT −" + bossLastShot.damage, 360, 154, "#a9f5ff", 15);
    sceneText(context, bossLastShot.hit ? "ZAPPED!" : "DODGED!", x, 236, bossLastShot.hit ? "#ffb5aa" : "#a2f7ba", 14);
  }
  sceneHero(context, arcadePlayers.boss.x, arcadePlayers.boss.y);
  if (!bossActive) sceneText(context, bossHealth === 0 ? "BOSS DEFEATED!" : bossHearts === 0 ? "BATTLE OVER" : "READY TO BATTLE", 360, 204, "#fff2bd", 22);
}
function drawStormScene() {
  let context = document.getElementById("stormScene").getContext("2d");
  drawStormBackdrop(context);
  sceneLanes(context, [], "#28434a");
  drawStormRain(context);
  if (stormActive) drawArcadeDanger(context, stormDangers, stormAttackY);
  let tornado = (stormWaves + 1) % 5 === 0;
  for (let lane = 0; lane < 3; lane++) {
    let x = lane * 240 + 120;
    let danger = stormActive && stormDangers.includes(lane);
    context.fillStyle = danger ? "#8a697e" : "#52657d";
    [0, -30, 30].forEach(function(offset) { context.beginPath(); context.arc(x + offset, 52 + Math.abs(offset) / 4, 29, 0, Math.PI * 2); context.fill(); });
    if (danger) {
      if (tornado) {
        for (let ring = 0; ring < 6; ring++) { context.strokeStyle = ring % 2 ? "#d0dae5" : "#8094b0"; context.lineWidth=5;context.beginPath();context.ellipse(x+Math.sin(ring+stormWaves+visualClock()*3)*7,94+ring*13,44-ring*6,7,0,0,Math.PI*2);context.stroke(); }
      } else if (stormWaves % 2 === 0) {
        context.fillStyle = "#ffdb79"; context.beginPath(); context.moveTo(x + 8, 82); context.lineTo(x - 20, 130); context.lineTo(x, 128); context.lineTo(x - 10, 178); context.lineTo(x + 26, 115); context.lineTo(x + 5, 116); context.fill();
      } else {
        drawStormDebris(context,x);
      }
    }
    sceneText(context, danger ? "AVOID RED BOX" : "", x, 175, "#ffc1ad", 14);
  }
  if (stormLastImpact) sceneText(context, stormLastImpact.hit ? "LAST WAVE: OUCH!" : "LAST WAVE: DODGED!", 360, 22, stormLastImpact.hit ? "#ffc1ad" : "#a7eac2", 15);
  sceneHero(context, arcadePlayers.storm.x, arcadePlayers.storm.y);
  if (stormPaused) sceneText(context, "PAUSED", 360, 246, "#fff2bd", 24);
  else if (!stormActive) sceneText(context, stormHearts === 0 ? "STORM OVER" : "READY? WATCH THE CLOUDS!", 360, 246, "#fff2bd", 20);
}
function drawCastleScene() {
  let context = document.getElementById("castleScene").getContext("2d");
  drawCastleTerrain(context);
  drawCastlePathEdges(context);
  context.lineWidth = 38; context.lineJoin = "round"; context.strokeStyle = "#bda06c";
  context.beginPath(); castlePath.forEach(function(point, i) { if (i === 0) context.moveTo(point.x, point.y); else context.lineTo(point.x, point.y); }); context.stroke();
  context.strokeStyle = "#d9c28b"; context.lineWidth = 2; context.stroke();
  drawTrailDetails(context);
  sceneText(context, "SPAWN →", 60, 28, "#fff1c5", 14);
  drawCastleKeep(context);
  let nearby = nearbyCastleTower();
  if (nearby !== -1) {
    let pad = castlePads[nearby], level = castleTowers[nearby] || 1;
    context.fillStyle = "#b7eaff12"; context.strokeStyle = "#b7eaff77"; context.lineWidth = 1;
    context.beginPath(); context.arc(pad.x, pad.y, castleWeapons[level].range, 0, Math.PI * 2); context.fill(); context.stroke();
  }
  castlePads.forEach(function(pad, index) {
    let level = castleTowers[index];
    context.fillStyle="#142e3466";context.beginPath();context.ellipse(pad.x,pad.y+8,33,23,0,0,Math.PI*2);context.fill();
    context.strokeStyle=nearby===index?"#e6d49d":"#a3b5a0";context.lineWidth=3;context.beginPath();context.arc(pad.x,pad.y,29,0,Math.PI*2);context.stroke();
    context.fillStyle = nearby === index ? "#b9d7ae" : "#8b9c82";
    context.beginPath(); context.arc(pad.x, pad.y, 27, 0, Math.PI * 2); context.fill();
    if (level) {
      context.fillStyle = "#c6baa1"; context.fillRect(pad.x - 19, pad.y - 8, 38, 23);
      context.save(); context.translate(pad.x, pad.y); context.rotate(castleTurretStates[index].angle);
      drawCastleTurret(context, 0, 0, level, castleTurretStates[index].barrel, castleTurretStates[index]); context.restore();
      if (castleTurretStates[index].shot) drawCastleProjectile(context, castleTurretStates[index].shot, level);
    } else sceneText(context, "+", pad.x, pad.y + 8, "#20382f", 28);
    sceneText(context, "PAD " + (index + 1) + " · L" + level, pad.x, pad.y + 45, "#fff2c9", 12);
  });
  if (castleWaveRunning) castleMonsters.forEach(function(monster) {
    if (!monster.dead && !monster.escaped && castleWaveElapsed >= monster.spawnAt) drawCastleMonster(context, monster);
  });
  if (castleWaveRunning) drawCastleImpacts(context);
  sceneHero(context, arcadePlayers.castle.x, arcadePlayers.castle.y);
  sceneText(context, "CASTLE " + castleHealth + "/15", 647, 408, "#fff4cc", 14);
  if (castleLastDamage !== null) sceneText(context, castleLastDamage ? "LAST WAVE: −" + castleLastDamage + " HEALTH" : "LAST WAVE CLEARED!", 340, 408, "#fff5db", 15);
  if (!castleActive && castleWaves === castleWaveLimit) sceneText(context, "KINGDOM SAVED!", 360, 235, "#fff4a8", 28);
  if (castleWavePaused) sceneText(context, "ATTACK PAUSED", 360, 235, "#fff4a8", 25);
}

// Continuous two-dimensional movement for the three action scenes.
function resetArcadePlayer(game) {
  stopArcadeMovement();
  arcadePlayers[game] = { x: 360, y: 280 };
}
function arcadeCanMove() {
  return arcadePage === "boss" && bossActive ||
    arcadePage === "storm" && stormActive && !stormPaused ||
    arcadePage === "castle" && castleActive && !castleWavePaused;
}
function stopArcadeMovement() {
  arcadeKeys.clear();
  cancelAnimationFrame(arcadeMoveFrame);
  arcadeMoveFrame = null;
  arcadeMoveTime = null;
}
function moveArcadePlayer(game, dx, dy, seconds) {
  if (game !== arcadePage || !arcadeCanMove()) return;
  let player = arcadePlayers[game];
  let length = Math.hypot(dx, dy) || 1;
  player.x = Math.max(30, Math.min(690, player.x + dx / length * 240 * seconds));
  player.y = Math.max(game === "castle" ? 35 : 185, Math.min(game === "castle" ? 390 : 290, player.y + dy / length * 240 * seconds));
  if (game === "boss") drawBossScene();
  if (game === "storm") drawStormScene();
  if (game === "castle") { updateCastleBuildButton(); drawCastleScene(); }
}
function stepArcadeMovement(time) {
  arcadeMoveFrame = null;
  if (!arcadeCanMove() || arcadeKeys.size === 0) { stopArcadeMovement(); return; }
  let seconds = arcadeMoveTime === null ? 0 : Math.min(0.032, (time - arcadeMoveTime) / 1000);
  arcadeMoveTime = time;
  let dx = Number(arcadeKeys.has("d")) - Number(arcadeKeys.has("a"));
  let dy = Number(arcadeKeys.has("s")) - Number(arcadeKeys.has("w"));
  moveArcadePlayer(arcadePage, dx, dy, seconds);
  arcadeMoveFrame = requestAnimationFrame(stepArcadeMovement);
}
function holdArcadeDirection(key) {
  if (!arcadeCanMove()) return;
  arcadeKeys.add(key);
  if (arcadeMoveFrame === null || arcadeMoveFrame === undefined) arcadeMoveFrame = requestAnimationFrame(stepArcadeMovement);
}
function inArcadeDanger(player, dangers, y) {
  // Test the hero's ground position against exactly the red rectangles shown.
  return dangers.some(function(area) { return Math.abs(player.x - (area * 240 + 120)) <= 110 && Math.abs(player.y - y) <= 38; });
}
function drawArcadeDanger(context, dangers, y) {
  dangers.forEach(function(area) {
    context.fillStyle = "#e4515a77";
    context.fillRect(area * 240 + 10, y - 38, 220, 76);
    context.strokeStyle = "#ffaf99"; context.lineWidth = 2;
    context.strokeRect(area * 240 + 10, y - 38, 220, 76);
  });
}
function nearbyCastleTower() {
  let player = arcadePlayers.castle, nearest = -1, distance = 60;
  castlePads.forEach(function(pad, index) {
    let next = Math.hypot(player.x - pad.x, player.y - pad.y);
    if (next < distance) { distance = next; nearest = index; }
  });
  return nearest;
}
function updateCastleBuildButton() {
  let button = document.getElementById("castleBuild");
  let tower = nearbyCastleTower();
  button.disabled = !castleActive || tower === -1 || castleTowers[tower] >= castleWeapons.length - 1 || castleCoins < castleCost(tower);
  button.textContent = tower === -1 ? "Walk near a tower to build (E)" :
    "Pad " + (tower + 1) + " · " + castleTurretNames[castleTowers[tower]] +
    (castleTowers[tower] >= castleWeapons.length - 1 ? " · MAX" : " → " + castleTurretNames[castleTowers[tower] + 1] + ": " + castleCost(tower) + " coins (E)") + (castleTowers[tower] ? " · DMG " + castleWeapons[castleTowers[tower]].damage + " · RANGE " + castleWeapons[castleTowers[tower]].range +
      (castleWeapons[castleTowers[tower]].kind === "lightning" ? " · CHAIN 9/6/4" : castleWeapons[castleTowers[tower]].kind === "beam" ? " · SUNBEAM" : "") : "");
}
function buildNearbyCastleTower() {
  let tower = nearbyCastleTower();
  if (tower !== -1) buildCastleTower(tower);
}

document.addEventListener("keydown", function(event) {
  if (event.defaultPrevented || event.ctrlKey || event.altKey || event.metaKey ||
      ["INPUT", "SELECT", "TEXTAREA"].includes(event.target.tagName) || event.target.isContentEditable) return;
  let key = event.key.toLowerCase();
  if (arcadePage === "portal") { portalKey(event); return; }
  if (!["boss", "storm", "castle"].includes(arcadePage)) return;
  if (["w", "a", "s", "d"].includes(key)) { event.preventDefault(); holdArcadeDirection(key); }
  if (!event.repeat && key === "f" && arcadePage === "boss") { event.preventDefault(); fireBoss(); }
  if (!event.repeat && key === "e" && arcadePage === "castle") { event.preventDefault(); buildNearbyCastleTower(); }
  if (!event.repeat && key === "n" && arcadePage === "castle") { event.preventDefault(); sendCastleWave(); }
});
document.addEventListener("keyup", function(event) {
  arcadeKeys.delete(event.key.toLowerCase());
  if (arcadeKeys.size === 0) stopArcadeMovement();
});
document.addEventListener("pointerup", stopArcadeMovement);
document.addEventListener("pointercancel", stopArcadeMovement);
window.addEventListener("blur", stopArcadeMovement);
document.addEventListener("visibilitychange", function() { if (document.hidden) stopArcadeMovement(); });

// Touch controls move in directions rather than choosing preset positions.
["boss", "storm", "castle"].forEach(function(game) {
  let pad = document.getElementById(game + "Move");
  [["w", "↑ W", "up"], ["a", "← A", "left"], ["s", "↓ S", "down"], ["d", "→ D", "right"]].forEach(function(direction) {
    let button = document.createElement("button");
    button.textContent = direction[1];
    button.setAttribute("aria-label", "Move " + direction[2]);
    button.onpointerdown = function(event) {
      event.preventDefault();
      button.setPointerCapture(event.pointerId);
      holdArcadeDirection(direction[0]);
    };
    button.onclick = function(event) {
      if (event.detail === 0) moveArcadePlayer(game, direction[0] === "d" ? 1 : direction[0] === "a" ? -1 : 0,
        direction[0] === "s" ? 1 : direction[0] === "w" ? -1 : 0, 0.1);
    };
    pad.appendChild(button);
  });
});

// A wave advances on animation frames and resolves only after the march finishes.
function stepCastleWave(time) {
  if (!castleWaveRunning || castleWavePaused) return;
  if (castleWaveLastTime === null) castleWaveLastTime = time;
  let seconds = Math.min(0.05, (time - castleWaveLastTime) / 1000) * castleSpeed;
  castleCombatCarry += seconds;
  // Small, equal combat steps keep damage and reloads consistent at every speed.
  while (castleCombatCarry >= 0.01 && castleWaveRunning) {
    castleCombatCarry -= 0.01;
    castleWaveElapsed += 0.01;
    updateCastleCombat(0.01);
    if (castleHealth === 0 || castleMonsters.every(function(monster) { return monster.dead || monster.escaped; })) finishCastleWave();
  }
  castleWaveLastTime = time;
  drawCastleScene();
  if (castleWaveRunning) castleWaveFrame = requestAnimationFrame(stepCastleWave);
}
function pauseCastleWave() {
  if (!castleWaveRunning) return;
  castleWavePaused = true;
  cancelAnimationFrame(castleWaveFrame);
  stopArcadeMovement();
  renderCastle();
  document.getElementById("castleMessage").textContent = "Attack paused. Press Resume Attack when ready!";
}
function toggleCastleWavePause() {
  if (!castleWaveRunning) return;
  if (!castleWavePaused) { pauseCastleWave(); return; }
  castleWavePaused = false;
  castleWaveLastTime = null;
  renderCastle();
  document.getElementById("castleMessage").textContent = "The monsters are marching again!";
  castleWaveFrame = requestAnimationFrame(stepCastleWave);
}
document.addEventListener("visibilitychange", function() {
  if (document.hidden && castleWaveRunning) pauseCastleWave();
});
window.addEventListener("blur", function() {
  if (castleWaveRunning && !castleWavePaused) pauseCastleWave();
});

// Each turret keeps one target and at most one projectile in flight.
function updateCastleCombat(seconds) {
  castleImpacts = castleImpacts.filter(function(impact) { impact.life -= seconds; return impact.life > 0; });
  castleMonsters.forEach(function(monster) {
    if (monster.dead || monster.escaped || castleWaveElapsed < monster.spawnAt) return;
    monster.hitFlash = Math.max(0, monster.hitFlash - seconds);
    monster.progress += monster.speed * seconds;
    let position = castlePathPosition(monster.progress);
    monster.x = position.x; monster.y = position.y;
    if (position.finished) {
      monster.escaped = true;
      let damage = Math.min(castleHealth, monster.damage);
      castleHealth -= damage;
      castleWaveDamage += damage;
    }
  });
  for (let lane = 0; lane < castlePads.length; lane++) {
    let level = castleTowers[lane];
    if (!level) continue;
    let turret = castleTurretStates[lane], weapon = castleWeapons[level];
    let x = castlePads[lane].x, y = castlePads[lane].y;
    turret.cooldown = Math.max(0, turret.cooldown - seconds);
    turret.recoil = Math.max(0, turret.recoil - seconds);
    if (turret.shot) {
      turret.shot.elapsed += seconds;
      if (turret.shot.elapsed >= turret.shot.duration) {
        let victim = castleMonsters.find(function(monster) { return monster.id === turret.shot.target; });
        if (!turret.shot.kind) damageCastleMonster(victim, turret.shot.damage, level);
        turret.shot = null;
      }
    }
    let target = castleMonsters.find(function(monster) {
      return monster.id === turret.target && !monster.dead && !monster.escaped &&
        Math.hypot(monster.x - x, monster.y - y) <= weapon.range;
    });
    if (!target) {
      // Focus the closest advancing monster, instead of hitting the entire lane.
      target = castleMonsters.filter(function(monster) {
        return !monster.dead && !monster.escaped && castleWaveElapsed >= monster.spawnAt &&
          Math.hypot(monster.x - x, monster.y - y) <= weapon.range;
      }).sort(function(a, b) { return b.progress - a.progress; })[0];
      turret.target = target ? target.id : null;
    }
    let desiredAngle = target ? Math.atan2(target.y - y, target.x - x) + Math.PI / 2 : 0;
    let difference = Math.atan2(Math.sin(desiredAngle - turret.angle), Math.cos(desiredAngle - turret.angle));
    turret.angle += Math.max(-4 * seconds, Math.min(4 * seconds, difference));
    if (target && !turret.shot && turret.cooldown === 0 && Math.abs(difference) < 0.12) {
      turret.barrel = 1 - turret.barrel;
      turret.recoil = 0.16;
      let offset = castleTurretDesigns[level] === 3 ? (turret.barrel ? 13 : -13) : 0;
      turret.shot = { target: target.id, startX: x + offset * Math.cos(turret.angle) + 25 * Math.sin(turret.angle),
        startY: y + offset * Math.sin(turret.angle) - 25 * Math.cos(turret.angle),
        elapsed: 0, duration: weapon.flight, damage: weapon.damage };
      if (weapon.kind) {
        turret.shot.kind = weapon.kind;
        turret.shot.duration = 0.3;
        turret.shot.links = fireCastleEnergy(target, weapon, level);
      }
      turret.cooldown = weapon.reload;
    }
  }
  updateCastleBuildButton();
  document.getElementById("castleStats").textContent = "Wave: " + (castleWaves + 1) + " / " + castleWaveLimit + " | Castle health: " + castleHealth + " | Coins: " + castleCoins;
}
function drawCastleMonster(context, monster) {
  let x = monster.x, y = monster.y;
  if (monster.boss) {
    context.fillStyle = "#ffdb6e";
    context.fillRect(x - 17, y - 18, 6, 10); context.fillRect(x + 11, y - 18, 6, 10);
    sceneText(context, "BOSS", x, y - 47, "#ffdf83", 12);
  }
  let stride=castleWaveRunning?Math.sin(castleWaveElapsed*16+monster.id)*3:0;
  let armor=monster.hitFlash>0?"#ffe9b6":monster.boss?"#b36f60":monster.maxHp>=150?"#805c9c":"#6d7e92";
  context.fillStyle="#0c222944";context.beginPath();context.ellipse(x,y+14,16,4,0,0,Math.PI*2);context.fill();
  context.strokeStyle="#263044";context.lineWidth=5;context.lineCap="round";context.beginPath();context.moveTo(x-7,y+4);context.lineTo(x-9,y+12+stride);context.moveTo(x+7,y+4);context.lineTo(x+9,y+12-stride);context.stroke();
  castlePolygon(context,[[x-14,y-10],[x-9,y-17],[x+9,y-17],[x+14,y-10],[x+10,y+7],[x-10,y+7]],armor);
  context.fillStyle="#3c3d56";context.fillRect(x-7,y-5,14,4);context.fillStyle="#e8bd83";context.fillRect(x-2,y-4,4,4);
  context.fillStyle=monster.boss?"#94b19a":"#a4baa5";context.beginPath();context.ellipse(x,y-17,11,9,0,0,Math.PI*2);context.fill();
  context.fillStyle="#1a3636";context.fillRect(x-7,y-19,5,3);context.fillRect(x+3,y-19,5,3);context.fillStyle="#f0d5a5";context.fillRect(x-4,y-12,9,2);
  castlePolygon(context,[[x-8,y-22],[x-14,y-30],[x-12,y-16]],"#e8d6ad");castlePolygon(context,[[x+8,y-22],[x+14,y-30],[x+12,y-16]],"#e8d6ad");
  context.fillStyle="#4a536a";context.fillRect(x-18,y-7,7,13);context.fillRect(x+11,y-7,7,13);
  context.fillStyle = "#152c37"; context.fillRect(x - 17, y - 29, 34, 6);
  context.fillStyle = monster.hp / monster.maxHp > 0.4 ? "#9beaa3" : "#ffbe7f";
  context.fillRect(x - 17, y - 29, 34 * monster.hp / monster.maxHp, 6);
  sceneText(context, monster.hp + "/" + monster.maxHp, x, y - 34, "#fff5d9", 10);
}
function drawCastleProjectile(context, shot, level) {
  if (shot.kind) { drawCastleEnergyShot(context, shot); return; }
  let design = castleTurretDesigns[level];
  let target = castleMonsters.find(function(monster) { return monster.id === shot.target; });
  if (!target || target.dead || target.escaped) return;
  let flight = Math.min(1, shot.elapsed / shot.duration);
  let x = shot.startX + (target.x - shot.startX) * flight;
  let y = shot.startY + (target.y - shot.startY) * flight;
  let angle = Math.atan2(target.y - shot.startY, target.x - shot.startX) + Math.PI / 2;
  // The trail belongs to the same single projectile; it does not add extra hits.
  let tail = Math.max(0, flight - 0.22);
  context.save();
  context.globalAlpha = 0.55;
  context.strokeStyle = castleTurretColor(level);
  context.lineWidth = design >= 6 ? 5 : 2;
  context.beginPath();
  context.moveTo(shot.startX + (target.x - shot.startX) * tail, shot.startY + (target.y - shot.startY) * tail);
  context.lineTo(x, y); context.stroke(); context.restore();
  context.save(); context.translate(x, y); context.rotate(angle);
  if (design >= 9) {
    let color = castleTurretColor(level);
    if (design === 9) {
      context.strokeStyle=color;context.lineWidth=4;context.beginPath();context.moveTo(-3,15);context.lineTo(4,5);context.lineTo(-4,-5);context.lineTo(3,-17);context.stroke();
    } else if (design === 10) {
      castleStar(context,0,0,14,4,color,6);
    } else if (design === 11) {
      castleStar(context,0,0,15,10,color,10);castleGlow(context,0,0,6,"#fffbea");
    } else if (design === 12) {
      castlePolygon(context,[[0,-16],[-9,0],[0,16],[9,0]],color);castleGlow(context,0,0,4,"#f8ddff");
    } else if (design === 13) {
      castlePolygon(context,[[0,-16],[-10,4],[-4,17],[3,9],[9,15],[8,1]],color);castleGlow(context,0,-2,5,"#ffe28a");
    } else if (design === 14) {
      context.strokeStyle=color;context.lineWidth=3;context.beginPath();context.ellipse(0,0,13,7,0,0,Math.PI*2);context.stroke();castleGlow(context,0,0,5,"white");
    } else if (design === 15) {
      castlePolygon(context,[[-10,-4],[-4,-12],[8,-8],[12,4],[1,12],[-9,7]],"#93553d");castleGlow(context,0,0,6,color);
    } else {
      castleStar(context,0,0,18,8,color,8);castleGlow(context,0,0,7,"white");
    }
  } else if (design >= 6) {
    context.fillStyle = design === 8 ? "#ffe382" : design === 7 ? "#8ffff0" : "#f2a8ff";
    context.fillRect(-3, -16, 6, 28);
    context.beginPath(); context.arc(0,0,level===8?9:5,0,Math.PI*2);context.fill();
    if (design === 8) castleStar(context, 0, 0, 14, 5, "#fff1a2", 5);
  } else if (design === 1) {
    context.fillStyle = "#ffe8a5"; context.fillRect(-2, -9, 4, 18);
  } else if (design === 4) {
    context.fillStyle = "#8dffff"; context.beginPath(); context.arc(0, 0, 7, 0, Math.PI * 2); context.fill();
    context.strokeStyle = "#baffff"; context.lineWidth = 2; context.beginPath(); context.moveTo(0, 2); context.lineTo(3, 15); context.stroke();
  } else if (design === 5) {
    context.fillStyle = "#ffae43"; context.fillRect(-3, 7, 6, 12);
    context.fillStyle = "#f5dec2"; context.fillRect(-5, -8, 10, 16);
    context.fillStyle = "#e66b44"; context.fillRect(-4, -11, 8, 5);
  } else {
    context.fillStyle = "#ffe8a5"; context.beginPath(); context.arc(0, 0, design === 2 ? 6 : 4, 0, Math.PI * 2); context.fill();
  }
  context.restore();
}

function castlePathPosition(distance) {
  for (let i = 1; i < castlePath.length; i++) {
    let from = castlePath[i - 1], to = castlePath[i];
    let length = Math.hypot(to.x - from.x, to.y - from.y);
    if (distance < length) {
      let fraction = Math.max(0, distance) / length;
      return { x: from.x + (to.x - from.x) * fraction, y: from.y + (to.y - from.y) * fraction, finished: false };
    }
    distance -= length;
  }
  let end = castlePath[castlePath.length - 1];
  return { x: end.x, y: end.y, finished: true };
}

// Layered canvas artwork: the existing aim and damage rules drive every effect.
function castlePolygon(context, points, color) {
  context.fillStyle = color; context.beginPath();
  points.forEach(function(point, index) { if (index === 0) context.moveTo(...point); else context.lineTo(...point); });
  context.closePath(); context.fill();
}
function castleGlow(context, x, y, radius, color) {
  context.save(); context.fillStyle = color; context.shadowColor = color; context.shadowBlur = 12;
  context.beginPath(); context.arc(x, y, radius, 0, Math.PI * 2); context.fill(); context.restore();
}
function castleStar(context, x, y, outer, inner, color, points) {
  let vertices = [];
  for (let i = 0; i < points * 2; i++) {
    let angle = i * Math.PI / points - Math.PI / 2, radius = i % 2 ? inner : outer;
    vertices.push([x + Math.cos(angle) * radius, y + Math.sin(angle) * radius]);
  }
  castlePolygon(context, vertices, color);
}
function drawCastleTurret(context, x, y, level, barrel, state) {
  let design = castleTurretDesigns[level];
  let colors = castleTurretColors;
  let reduced = window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  let glow = colors[design], phase = reduced ? 0 : castleWaveElapsed;
  let recoil = !reduced && state ? state.recoil / 0.16 : 0;
  context.save(); context.translate(x, y);
  // Armored mounting ring, bolts, and a rotating energy collar on advanced tiers.
  context.fillStyle = "#172c3b"; context.beginPath(); context.arc(0, 0, 26, 0, Math.PI * 2); context.fill();
  context.strokeStyle = "#92a6b7"; context.lineWidth = 3; context.beginPath(); context.arc(0, 0, 23, 0, Math.PI * 2); context.stroke();
  for (let bolt = 0; bolt < 4; bolt++) {
    let angle = bolt * Math.PI / 2 + Math.PI / 4;
    context.fillStyle = "#e8d9aa"; context.fillRect(Math.cos(angle) * 20 - 2, Math.sin(angle) * 20 - 2, 4, 4);
  }
  if (design >= 4) {
    context.save(); context.rotate(phase * 0.8);
    context.strokeStyle = glow; context.lineWidth = 2;
    for (let arc = 0; arc < 3; arc++) { context.beginPath(); context.arc(0, 0, 29, arc * 2.1, arc * 2.1 + 1); context.stroke(); }
    context.restore();
  }
  context.translate(0, recoil * 7);
  if (design === 1) {
    // Reinforced crossbow: curved limbs, taut string, and a golden arrowhead.
    castlePolygon(context, [[-10,12],[-13,-10],[0,-28],[13,-10],[10,12]], "#83502e");
    context.strokeStyle = "#d7aa65"; context.lineWidth = 6;
    context.beginPath(); context.moveTo(-29,-18);context.lineTo(-18,-29);context.lineTo(0,-22);context.lineTo(18,-29);context.lineTo(29,-18);context.stroke();
    context.strokeStyle = "#fff0bd";context.lineWidth=1;context.beginPath();context.moveTo(-29,-18);context.lineTo(0,-6);context.lineTo(29,-18);context.stroke();
    context.fillStyle="#d5cfbd";context.fillRect(-2,-39,4,40);castlePolygon(context,[[0,-46],[-6,-35],[6,-35]],glow);
  } else if (design === 2) {
    castlePolygon(context,[[-22,12],[-23,-10],[-12,-20],[12,-20],[23,-10],[22,12]],"#52687b");
    context.fillStyle="#293744";context.fillRect(-11,-47,22,38);context.fillStyle="#a2b1ba";context.fillRect(-8,-44,6,32);
    context.fillStyle="#172330";context.fillRect(-14,-48,28,9);context.fillStyle=glow;context.fillRect(-6,-46,12,4);
    for(let vent=0;vent<3;vent++){context.fillStyle="#1e303b";context.fillRect(-18,vent*6-4,7,3);context.fillRect(11,vent*6-4,7,3);}
  } else if (design === 3) {
    castlePolygon(context,[[-25,12],[-27,-12],[-13,-23],[13,-23],[27,-12],[25,12]],"#355b72");
    for(let side=-1;side<=1;side+=2){let by=(barrel===(side===1?1:0)?recoil*5:0);context.fillStyle="#bdd9e0";context.fillRect(side*13-6,-45+by,12,37);context.fillStyle="#182e43";context.fillRect(side*13-8,-48+by,16,8);castleGlow(context,side*13,-44+by,3,glow);}
    context.fillStyle="#19374c";context.fillRect(-6,-26,12,29);castleGlow(context,0,-11,4,glow);
  } else if (design === 4) {
    castlePolygon(context,[[-23,12],[-22,-11],[0,-26],[22,-11],[23,12]],"#63508c");
    castlePolygon(context,[[0,-49],[-13,-29],[0,-10],[13,-29]],glow);
    castlePolygon(context,[[0,-46],[0,-12],[8,-29]],"#d9c6ff");
    for(let side=-1;side<=1;side+=2)castlePolygon(context,[[side*20,4],[side*30,-15],[side*23,-32],[side*15,-10]],"#a38acb");
    castleGlow(context,0,-28,5,"#e5fdff");
  } else if (design === 5) {
    castlePolygon(context,[[-30,10],[-30,-16],[-19,-24],[19,-24],[30,-16],[30,10]],"#52606e");
    for(let rocket=-1;rocket<=1;rocket++){let rx=rocket*18;context.fillStyle="#293443";context.fillRect(rx-8,-37,16,31);context.fillStyle="#efdfba";context.fillRect(rx-5,-40,10,28);castlePolygon(context,[[rx,-51],[rx-6,-39],[rx+6,-39]],glow);context.fillStyle="#e87c4c";context.fillRect(rx-7,-15,14,5);}
    context.fillStyle="#ffd785";context.fillRect(-23,4,46,3);
  } else if (design === 6) {
    castlePolygon(context,[[-24,12],[-28,-8],[-18,-26],[18,-26],[28,-8],[24,12]],"#424374");
    for(let side=-1;side<=1;side+=2){castlePolygon(context,[[side*13,-8],[side*22,-30],[side*13,-52],[side*9,-28]],"#8ad9ec");castleGlow(context,side*13,-43,3,"#b1ffff");}
    castleGlow(context,0,-27,10,glow);castleGlow(context,0,-27,4,"white");
    context.strokeStyle="#ffc6ff";context.lineWidth=2;context.beginPath();context.moveTo(-12,-43);context.lineTo(0,-36-Math.sin(phase*5)*4);context.lineTo(12,-43);context.stroke();
  } else if (design === 7) {
    castlePolygon(context,[[-25,14],[-28,-12],[-14,-23],[14,-23],[28,-12],[25,14]],"#3d5863");
    context.fillStyle="#162b3d";context.fillRect(-12,-61,24,52);context.fillStyle="#b8cbd0";context.fillRect(-8,-59,5,46);context.fillRect(3,-59,5,46);
    for(let coil=0;coil<5;coil++){context.fillStyle=coil===(Math.floor(phase*8)%5)?"white":glow;context.fillRect(-16,-55+coil*9,32,3);}
    castleGlow(context,0,-59,4,glow);
  } else if (design === 8) {
    castlePolygon(context,[[-24,15],[-32,-7],[-18,-23],[18,-23],[32,-7],[24,15]],"#563d7e");
    context.save();context.translate(0,-25);context.rotate(phase*.6);castleStar(context,0,0,29,14,glow,6);context.restore();
    castleGlow(context,0,-25,12,"#c8a6ff");castleGlow(context,0,-25,5,"#fffbe1");
    for(let side=-1;side<=1;side+=2)castlePolygon(context,[[side*17,5],[side*31,-16],[side*25,-37],[side*20,-15]],"#e4bd66");
  } else if (design === 9) {
    // Tesla: copper coils, a charged sphere, and moving electrical arcs.
    castlePolygon(context,[[-24,13],[-27,-8],[-14,-20],[14,-20],[27,-8],[24,13]],"#425574");
    context.fillStyle="#a77748";context.fillRect(-8,-41,16,33);
    for(let coil=0;coil<4;coil++){context.strokeStyle=glow;context.lineWidth=3;context.beginPath();context.ellipse(0,-13-coil*8,15,4,0,0,Math.PI*2);context.stroke();}
    castleGlow(context,0,-47,11,glow);castleGlow(context,0,-47,4,"white");
    context.strokeStyle="#e0eaff";context.lineWidth=2;context.beginPath();context.moveTo(-25,-12);context.lineTo(-20,-34);context.lineTo(-8-Math.sin(phase*5)*4,-38);context.lineTo(0,-47);context.stroke();
  } else if (design === 10) {
    // Frost: six crystal fins and a bright frozen core.
    castlePolygon(context,[[-23,14],[-28,-8],[0,-21],[28,-8],[23,14]],"#3c677b");
    for(let i=0;i<6;i++){context.save();context.translate(0,-25);context.rotate(i*Math.PI/3+phase*.15);castlePolygon(context,[[-4,-10],[0,-32],[6,-16],[3,-8]],glow);context.restore();}
    castleGlow(context,0,-25,10,"#cdfaff");castleStar(context,0,-25,9,3,"white",6);
  } else if (design === 11) {
    // Sunbeam: a golden dish around a miniature sun.
    castlePolygon(context,[[-24,12],[-27,-9],[-15,-22],[15,-22],[27,-9],[24,12]],"#846037");
    context.strokeStyle="#f4c76a";context.lineWidth=6;context.beginPath();context.arc(0,-25,23,.1,Math.PI-.1);context.stroke();
    context.save();context.translate(0,-30);context.rotate(phase*.5);castleStar(context,0,0,24,15,glow,10);context.restore();castleGlow(context,0,-30,10,"#fff6ce");
    context.fillStyle="#f5cf7a";context.fillRect(-5,-55,10,15);
  } else if (design === 12) {
    // Void: a floating prism surrounded by orbiting purple fragments.
    castlePolygon(context,[[-25,12],[-25,-12],[0,-23],[25,-12],[25,12]],"#38294f");
    castlePolygon(context,[[0,-57],[-15,-29],[0,-10],[15,-29]],glow);castlePolygon(context,[[0,-52],[0,-13],[9,-29]],"#47315e");
    for(let i=0;i<3;i++){let a=phase+i*Math.PI*2/3;castleGlow(context,Math.cos(a)*24,-29+Math.sin(a)*14,4,"#e5b7ff");}
    castleGlow(context,0,-29,5,"#f8deff");
  } else if (design === 13) {
    // Dragonfire: an armored dragon head, horns, and a glowing mouth.
    castlePolygon(context,[[-25,13],[-28,-10],[-13,-24],[13,-24],[28,-10],[25,13]],"#673f35");
    castlePolygon(context,[[-19,-12],[-18,-37],[-9,-52],[9,-52],[18,-37],[19,-12]],"#b86439");
    castlePolygon(context,[[-17,-32],[-27,-49],[-11,-40]],"#f4cf87");castlePolygon(context,[[17,-32],[27,-49],[11,-40]],"#f4cf87");
    castleGlow(context,-10,-30,3,"#ffdf5c");castleGlow(context,10,-30,3,"#ffdf5c");context.fillStyle="#291f23";context.fillRect(-7,-51,14,10);castleGlow(context,0,-48,5,glow);
  } else if (design === 14) {
    // Quantum: three tilted orbital rings surrounding a suspended core.
    castlePolygon(context,[[-25,13],[-29,-9],[0,-23],[29,-9],[25,13]],"#345f65");
    context.save();context.translate(0,-28);context.rotate(phase*.4);
    for(let ring=0;ring<3;ring++){context.rotate(Math.PI/3);context.strokeStyle=ring===1?"#d8fff2":glow;context.lineWidth=2;context.beginPath();context.ellipse(0,0,25,9,0,0,Math.PI*2);context.stroke();}
    context.restore();castleGlow(context,0,-28,9,glow);castleGlow(context,0,-28,4,"white");
  } else if (design === 15) {
    // Meteor: a molten forge, volcanic vents, and a floating hot stone.
    castlePolygon(context,[[-27,13],[-30,-12],[-18,-24],[18,-24],[30,-12],[27,13]],"#594036");
    context.fillStyle="#ffb44e";for(let vent=0;vent<4;vent++)context.fillRect(-21+vent*12,-10,5,16);
    castlePolygon(context,[[-20,-24],[-25,-38],[-9,-54],[13,-51],[25,-34],[16,-19]],"#80503b");
    context.strokeStyle="#ffbb69";context.lineWidth=3;context.beginPath();context.moveTo(-9,-51);context.lineTo(-4,-34);context.lineTo(13,-28);context.moveTo(-4,-34);context.lineTo(10,-47);context.stroke();castleGlow(context,-3,-35,7,"#ffe5ad");
  } else if (design === 16) {
    // Celestial Titan: a star crown with six armored wings and a white core.
    castlePolygon(context,[[-27,15],[-31,-9],[-15,-25],[15,-25],[31,-9],[27,15]],"#655080");
    for(let side=-1;side<=1;side+=2)for(let wing=0;wing<3;wing++)castlePolygon(context,[[side*(12+wing*4),-6-wing*9],[side*(33+wing*2),-20-wing*12],[side*18,-24-wing*8]],"#e0c989");
    context.save();context.translate(0,-31);context.rotate(phase*.5);castleStar(context,0,0,27,13,glow,8);context.restore();castleGlow(context,0,-31,11,"#c7c5ff");castleGlow(context,0,-31,6,"white");
    castlePolygon(context,[[-10,-52],[0,-67],[10,-52]],"#fff0ab");
  }
  if (recoil > 0.45) {
    context.save();context.globalAlpha=(recoil-0.45)/0.55;
    castleStar(context,level===3?(barrel?13:-13):0,level===7?-64:-48,15,5,level>=4?glow:"#fff0a5",5);context.restore();
  }
  // A small colored rank badge makes every upgrade readable at a glance.
  context.fillStyle="#132834";context.fillRect(-9,8,18,12);sceneText(context,String(level),0,18,glow,10);
  context.restore();
}
function drawCastleImpacts(context) {
  castleImpacts.forEach(function(impact) {
    let progress=1-impact.life/.35, color=castleTurretColor(impact.level);
    context.save();context.globalAlpha=1-progress;context.strokeStyle=color;context.lineWidth=2;
    context.beginPath();context.arc(impact.x,impact.y,5+progress*22,0,Math.PI*2);context.stroke();
    for(let spark=0;spark<6;spark++){let angle=spark*Math.PI/3;context.fillStyle=color;context.fillRect(impact.x+Math.cos(angle)*progress*27-2,impact.y+Math.sin(angle)*progress*27-2,4,4);}
    context.restore();
  });
}

function damageCastleMonster(monster, damage, level) {
  if (!monster || monster.dead || monster.escaped || castleWaveElapsed < monster.spawnAt) return;
  monster.hp = Math.max(0, monster.hp - damage);
  monster.hitFlash = 0.18;
  castleImpacts.push({ x: monster.x, y: monster.y, life: 0.35, level: level });
  if (monster.hp === 0) { monster.dead = true; castleCoins += monster.bounty; }
}
function fireCastleEnergy(firstTarget, weapon, level) {
  let links = [], target = firstTarget;
  let limit = weapon.kind === "lightning" ? weapon.chainTargets : 1;
  let damage = weapon.damage;
  for (let i = 0; i < limit && target; i++) {
    links.push({ id: target.id, x: target.x, y: target.y, damage: damage });
    damageCastleMonster(target, damage, level);
    if (i + 1 === limit) break;
    let previous = target;
    target = castleMonsters.filter(function(monster) {
      return !monster.dead && !monster.escaped && castleWaveElapsed >= monster.spawnAt &&
        !links.some(function(link) { return link.id === monster.id; }) &&
        Math.hypot(monster.x - previous.x, monster.y - previous.y) <= weapon.chainRange;
    }).sort(function(a, b) {
      return Math.hypot(a.x - previous.x, a.y - previous.y) - Math.hypot(b.x - previous.x, b.y - previous.y);
    })[0];
    damage = Math.max(1, Math.round(damage * (weapon.chainDecay || 1)));
  }
  return links;
}
function drawCastleEnergyShot(context, shot) {
  let from = { x: shot.startX, y: shot.startY };
  let fade = Math.max(0, 1 - shot.elapsed / shot.duration);
  let reduced = window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  context.save();
  context.globalAlpha = 0.5 + fade * 0.5;
  context.lineCap = "round";
  shot.links.forEach(function(link) {
    let monster = castleMonsters.find(function(candidate) { return candidate.id === link.id; });
    let to = monster && !monster.dead && !monster.escaped ? monster : link;
    if (shot.kind === "beam") {
      // Draw the full beam from the cannon to its target, with a white hot core.
      [[18,"#ff9d4544"],[9,"#ffd35d"],[3,"#fffde7"]].forEach(function(layer) {
        context.strokeStyle=layer[1];context.lineWidth=layer[0];context.beginPath();context.moveTo(from.x,from.y);context.lineTo(to.x,to.y);context.stroke();
      });
      castleGlow(context,to.x,to.y,7+fade*5,"#fff0a5");
    } else {
      // Connected zigzags follow the exact monsters that received chain damage.
      let dx=to.x-from.x,dy=to.y-from.y,length=Math.hypot(dx,dy)||1;
      let points=[from];
      for(let i=1;i<7;i++){
        let wobble=reduced?0:Math.sin(i*2.3+castleWaveElapsed*18)*8;
        points.push({x:from.x+dx*i/7-dy/length*wobble,y:from.y+dy*i/7+dx/length*wobble});
      }
      points.push(to);
      [[7,"#718fff88"],[3,"#afcfff"],[1,"#ffffff"]].forEach(function(layer){
        context.strokeStyle=layer[1];context.lineWidth=layer[0];context.beginPath();points.forEach(function(point,i){if(i===0)context.moveTo(point.x,point.y);else context.lineTo(point.x,point.y);});context.stroke();
      });
      castleGlow(context,to.x,to.y,4,"#c9ddff");
    }
    from=to;
  });
  context.restore();
}

// Decorative art is deterministic, so drawing never changes game randomness.
function artSky(context,width,height,colors) {
  let sky=context.createLinearGradient(0,0,0,height);
  colors.forEach(function(color,index){sky.addColorStop(index/(colors.length-1),color);});
  context.fillStyle=sky;context.fillRect(0,0,width,height);
}
function artPine(context,x,y,size,color) {
  context.fillStyle="#493d36";context.fillRect(x-size*.09,y-size*.15,size*.18,size*.3);
  castlePolygon(context,[[x,y-size],[x-size*.45,y-size*.35],[x-size*.22,y-size*.35],[x-size*.6,y],[x+size*.6,y],[x+size*.22,y-size*.35],[x+size*.45,y-size*.35]],color);
}
function updateGuessArt(value,result) {
  document.getElementById("guessVault").dataset.result=result;
  document.getElementById("guessVisual").textContent=String(value)+(result==="low"?"↑":result==="high"?"↓":"");
}
function drawAdventureScene(scene) {
  let canvas=document.getElementById("adventureScene"),context=canvas.getContext("2d");
  let outside=["start","forest","home"].includes(scene);
  canvas.setAttribute("aria-label",{start:"A moonlit forest and the crystal cave",tunnels:"Two rocky tunnels, one glowing blue",forest:"A treasure map in a moonlit forest",dragon:"A friendly green dragon beside an underground lake",goblins:"Three cave goblins in a rocky cavern",treasure:"An open treasure chest sparkling with gold",home:"A cozy cottage with warm windows"}[scene]);
  artSky(context,720,300,outside?["#1e2448","#5a4771","#ad7a87"]:["#111a32","#252849","#345064"]);
  if(outside){castleGlow(context,594,57,23,"#f9e9ca");for(let i=0;i<12;i++)artPine(context,i*74-35,235,95+i%3*25,i%2?"#203d43":"#294b53");}
  context.fillStyle=outside?"#284246":"#273d4e";context.fillRect(0,240,720,60);
  context.strokeStyle="#788b8c55";context.lineWidth=2;
  for(let i=0;i<15;i++){context.beginPath();context.moveTo(i*53,270+i%3*8);context.lineTo(i*53+22,268+i%3*8);context.stroke();}
  if(scene==="start"||scene==="tunnels"){
    let mouths=scene==="tunnels"?[255,510]:[430];
    mouths.forEach(function(x,index){context.fillStyle="#4d5068";context.beginPath();context.ellipse(x,178,117,100,0,Math.PI,Math.PI*2);context.fill();context.fillRect(x-117,177,234,65);context.fillStyle="#10172d";context.beginPath();context.ellipse(x,177,79,74,0,Math.PI,Math.PI*2);context.fill();context.fillRect(x-79,176,158,65);
      for(let i=0;i<7;i++){let angle=Math.PI+i*Math.PI/6,rx=x+Math.cos(angle)*103,ry=177+Math.sin(angle)*85;castlePolygon(context,[[rx-19,ry-13],[rx+15,ry-17],[rx+23,ry+9],[rx-13,ry+17]],i%2?"#687185":"#525c73");}
      if(scene==="tunnels"&&index===0)castleGlow(context,x,201,35,"#76eaff55");
    });
    for(let i=0;i<4;i++)castlePolygon(context,[[160+i*23,244],[171+i*23,205-i%2*16],[181+i*23,245]],i%2?"#b29ae7":"#88e1ef");
  }
  if(scene==="dragon"){
    context.fillStyle="#4e8da4";context.beginPath();context.ellipse(380,244,240,32,0,0,Math.PI*2);context.fill();
    for(let i=0;i<8;i++){context.strokeStyle="#9edfdc77";context.beginPath();context.moveTo(200+i*43,242+i%3*6);context.lineTo(230+i*43,242+i%3*6);context.stroke();}
    castlePolygon(context,[[470,191],[463,112],[517,157],[549,131],[541,210]],"#508e78");
    context.fillStyle="#7fb59a";context.beginPath();context.ellipse(509,207,62,35,0,0,Math.PI*2);context.fill();context.beginPath();context.ellipse(552,153,34,31,0,0,Math.PI*2);context.fill();context.fillRect(541,168,30,49);
    castlePolygon(context,[[532,131],[536,105],[548,128]],"#f3dca7");castlePolygon(context,[[561,127],[576,108],[575,138]],"#f3dca7");
    context.fillStyle="#fff7d4";context.beginPath();context.arc(564,146,8,0,Math.PI*2);context.fill();context.fillStyle="#213c3e";context.beginPath();context.arc(566,146,3,0,Math.PI*2);context.fill();
    context.strokeStyle="#30554b";context.lineWidth=2;context.beginPath();context.arc(566,161,12,.1,1.4);context.stroke();
    castleGlow(context,407,192,8,"#ffdf88");sceneText(context,"⚿",407,210,"#ffe29a",38);
  }
  if(scene==="goblins"){
    for(let i=0;i<3;i++){let x=365+i*80,y=216-i%2*20;context.fillStyle="#9ac0a0";context.beginPath();context.arc(x,y-22,22,0,Math.PI*2);context.fill();castlePolygon(context,[[x-18,y-31],[x-39,y-38],[x-20,y-13]],"#9ac0a0");castlePolygon(context,[[x+18,y-31],[x+39,y-38],[x+20,y-13]],"#9ac0a0");context.fillStyle="#74628b";context.fillRect(x-21,y,42,33);context.fillStyle="#1d3935";context.fillRect(x-11,y-27,5,5);context.fillRect(x+7,y-27,5,5);context.fillStyle="#e0c6a4";context.fillRect(x-10,y-13,20,4);}
  }
  if(scene==="treasure"){
    castleGlow(context,450,190,54,"#ffd27444");context.fillStyle="#855137";context.fillRect(381,190,139,66);castlePolygon(context,[[381,184],[399,138],[520,147],[520,190]],"#9a6c46");context.fillStyle="#e9bd6e";context.fillRect(391,190,10,66);context.fillRect(502,190,10,66);context.fillRect(381,211,139,8);context.fillStyle="#52352d";context.fillRect(438,211,20,23);
    for(let i=0;i<16;i++)castleGlow(context,393+i%7*17,184+Math.floor(i/7)*6,5,i%2?"#f2c668":"#ffe7a0");
    for(let i=0;i<5;i++)castleStar(context,345+i*44,125+i%2*18,7,2,"#ffeaaa",4);
  }
  if(scene==="home"){
    context.fillStyle="#bc9474";context.fillRect(390,145,190,107);castlePolygon(context,[[366,147],[484,68],[602,147]],"#6e4861");context.fillStyle="#493a44";context.fillRect(466,186,37,66);context.fillStyle="#ffe4a4";context.fillRect(410,168,32,33);context.fillRect(529,168,32,33);context.fillStyle="#6b4e53";context.fillRect(423,168,4,33);context.fillRect(542,168,4,33);context.fillRect(550,86,18,40);
  }
  if(scene==="forest"){castlePolygon(context,[[385,183],[490,170],[507,235],[399,249]],"#dec699");context.strokeStyle="#826746";context.lineWidth=3;context.beginPath();context.moveTo(411,229);context.lineTo(432,200);context.lineTo(474,212);context.stroke();sceneText(context,"×",477,212,"#9b4c42",30);}
  drawAdventureAtmosphere(context,scene);
  sceneHero(context,123,258);
  context.fillStyle="#080f2533";context.fillRect(0,283,720,17);
}
function drawBossBackdrop(context) {
  artSky(context,720,320,["#11172f","#30294d","#101b33"]);
  for(let i=0;i<8;i++){let x=i*105;context.fillStyle="#3b4261";context.fillRect(x,0,9,150);context.fillStyle="#a3beff";context.fillRect(x+2,16,3,56);}
  castlePolygon(context,[[60,0],[80,0],[250,160],[0,160]],"#a1d5ff0d");castlePolygon(context,[[640,0],[660,0],[720,160],[470,160]],"#e4b0ff0d");
  sceneText(context,"MECH // ARENA",110,28,"#91b6d5",13);
}
function drawFloorGrid(context) {
  context.strokeStyle="#6686a52b";context.lineWidth=1;
  for(let x=-300;x<1100;x+=90){context.beginPath();context.moveTo(360+(x-360)*.35,150);context.lineTo(x,320);context.stroke();}
  for(let y=170;y<320;y+=28){context.beginPath();context.moveTo(0,y);context.lineTo(720,y);context.stroke();}
}
function drawArenaMech(context,stage) {
  let armor=["#897cae","#b36c87","#639ab0"][stage-1],glow=["#9beaff","#ffd384","#c5a8ff"][stage-1];
  context.fillStyle="#070f2644";context.beginPath();context.ellipse(360,146,94,12,0,0,Math.PI*2);context.fill();
  context.fillStyle="#31405a";context.fillRect(307,111,39,27);context.fillRect(375,111,39,27);context.fillStyle="#8395a7";context.fillRect(300,133,48,11);context.fillRect(373,133,48,11);
  castlePolygon(context,[[303,56],[318,43],[401,43],[419,58],[410,119],[312,119]],armor);
  context.fillStyle="#28324a";context.fillRect(326,71,68,34);castleGlow(context,360,87,13,glow);castleGlow(context,360,87,5,"#f1fbff");
  castlePolygon(context,[[319,28],[333,18],[389,18],[403,28],[398,56],[324,56]],"#a7b4c7");context.fillStyle="#1c2940";context.fillRect(329,32,65,15);context.fillStyle=glow;context.fillRect(335,36,21,5);context.fillRect(370,36,17,5);
  for(let side=-1;side<=1;side+=2){let x=360+side*78;castlePolygon(context,[[x-20,49],[x+16,49],[x+25,68],[x+14,87],[x-21,83]],armor);context.fillStyle="#3e506c";context.fillRect(x-12,85,27,33);context.fillStyle="#18293f";context.fillRect(x-17,111,37,17);castleGlow(context,x+2,121,5,glow);context.fillStyle="#d0d9dd";context.fillRect(x-13,58,20,3);}
  if(stage===2){for(let side=-1;side<=1;side+=2){context.fillStyle="#cfa67e";context.fillRect(360+side*106-5,75,10,45);castleGlow(context,360+side*106,117,5,"#ffca78");}}
  if(stage===3){castlePolygon(context,[[330,19],[321,0],[343,16]],"#d5c094");castlePolygon(context,[[382,16],[401,0],[392,22]],"#d5c094");context.strokeStyle="#ccb1f5";context.lineWidth=3;context.beginPath();context.ellipse(360,86,42,20,0,0,Math.PI*2);context.stroke();}
  for(let i=0;i<3;i++){context.fillStyle="#d6e5f1";context.fillRect(316,65+i*12,5,3);context.fillRect(400,65+i*12,5,3);}
}
function drawStormBackdrop(context) {
  artSky(context,720,320,["#18243c","#4c647c","#283d4a"]);
  castlePolygon(context,[[0,157],[90,85],[160,145],[285,68],[390,142],[490,92],[590,145],[675,98],[720,150],[720,220],[0,220]],"#263d52");
  for(let i=0;i<12;i++)artPine(context,i*69,175,43+i%3*12,"#1e393d");
}
function drawStormRain(context) {
  let reduced=window.matchMedia&&window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  let phase=stormActive&&!stormPaused&&!reduced?Date.now()/40:0;
  context.strokeStyle="#aecddd38";context.lineWidth=1;
  for(let i=0;i<45;i++){let x=(i*97+phase*2)%740-10,y=(i*53+phase*5)%310;context.beginPath();context.moveTo(x,y);context.lineTo(x-4,y+14);context.stroke();}
  for(let i=0;i<8;i++){context.fillStyle="#88b4c22b";context.beginPath();context.ellipse(i*100+15,246+i%3*15,30,4,0,0,Math.PI*2);context.fill();}
}
function drawCastleTerrain(context) {
  artSky(context,720,420,["#466657","#274b41","#1e3838"]);
  for(let i=0;i<110;i++){let x=i*83%720,y=i*137%420;context.fillStyle=i%2?"#9fb67622":"#142f3229";context.beginPath();context.ellipse(x,y,3+i%6,2,0,0,Math.PI*2);context.fill();}
  [[24,160,37],[45,288,29],[698,150,40],[704,253,32],[310,394,28],[478,398,25],[48,390,34],[339,24,20]].forEach(function(tree){artPine(context,...tree,"#183b35");});
  for(let i=0;i<8;i++){context.fillStyle="#9ba596";context.beginPath();context.ellipse(31+i*91,400-i%2*21,5,3,.3,0,Math.PI*2);context.fill();}
}
function drawTrailDetails(context) {
  for(let distance=40;distance<2010;distance+=47){let point=castlePathPosition(distance);if(point.finished)break;context.fillStyle=distance%2?"#8d765344":"#f6e1a644";context.fillRect(point.x-3,point.y-3,6,3);}
}
function drawCastleKeep(context) {
  context.fillStyle="#122b2c55";context.beginPath();context.ellipse(677,384,42,10,0,0,Math.PI*2);context.fill();
  context.fillStyle="#a6a79a";context.fillRect(650,325,58,57);context.fillStyle="#c5c3aa";context.fillRect(650,321,58,8);
  for(let side=0;side<2;side++){let x=645+side*53;context.fillStyle=side?"#9ca69d":"#b5b8a7";context.fillRect(x,306,21,76);context.fillStyle="#d3cdb0";for(let tooth=0;tooth<3;tooth++)context.fillRect(x+tooth*8-1,298,6,12);context.fillStyle="#38484c";context.fillRect(x+8,325,5,14);context.fillRect(x+8,349,5,14);}
  context.fillStyle="#3d4548";context.fillRect(668,350,22,32);context.strokeStyle="#9a9681";context.lineWidth=2;for(let bar=0;bar<4;bar++){context.beginPath();context.moveTo(670+bar*6,351);context.lineTo(670+bar*6,381);context.stroke();}
  context.fillStyle="#c7b787";context.fillRect(675,289,3,35);castlePolygon(context,[[678,290],[699,294],[678,304]],"#c78a70");
  for(let row=0;row<4;row++){context.strokeStyle="#4c606349";context.beginPath();context.moveTo(651,334+row*11);context.lineTo(708,334+row*11);context.stroke();}
}

drawAdventureScene("start");

function prepareGameCanvas(canvas) {
  if (canvas.dataset.crisp === "yes") return;
  let width=canvas.width, height=canvas.height;
  let ratio=2;
  canvas.dataset.logicalWidth=width;canvas.dataset.logicalHeight=height;
  canvas.width=Math.round(width*ratio);canvas.height=Math.round(height*ratio);
  canvas.getContext("2d").setTransform(ratio,0,0,ratio,0,0);
  canvas.dataset.crisp="yes";
}
function moveHuntReticle(event) {
  if(event.pointerType!=="mouse")return;
  let box=document.getElementById("huntClearing").getBoundingClientRect();
  let reticle=document.getElementById("huntReticle");
  reticle.style.left=(event.clientX-box.left)+"px";reticle.style.top=(event.clientY-box.top)+"px";reticle.hidden=false;
}
function hideHuntReticle(){document.getElementById("huntReticle").hidden=true;}
function celebrateGame(page) {
  if(window.matchMedia&&window.matchMedia("(prefers-reduced-motion: reduce)").matches)return;
  document.querySelectorAll(".victory-burst").forEach(function(old){old.remove();});
  let burst=document.createElement("div");burst.className="victory-burst";burst.setAttribute("aria-hidden","true");
  for(let i=0;i<27;i++){
    let particle=document.createElement("span");particle.textContent=i%3===0?"✦":"◆";
    particle.style.setProperty("--dx",((i*17%27)-13)*3+"vw");
    particle.style.setProperty("--dy",(100+i*37%320)+"px");
    particle.style.setProperty("--twist",(i*53)+"deg");
    particle.style.color=["#ffe5a0","#9ff1ff","#dab1ff"][i%3];
    burst.appendChild(particle);
  }
  burst.addEventListener("animationend",function(event){if(event.target===burst)burst.remove();});
  document.getElementById(page).appendChild(burst);
}
function drawArcadePosters() {
  let sources={game2:"adventureScene",runner:"runnerTrack",boss:"bossScene",storm:"stormScene",castle:"castleScene"};
  ["game1","game2","basketball","runner","hunting","boss","storm","castle","portal"].forEach(function(game){
    let canvas=document.getElementById("poster-"+game);prepareGameCanvas(canvas);let context=canvas.getContext("2d");
    artSky(context,480,240,["#192a4b","#293852","#0b192d"]);
    if(sources[game]){
      let source=document.getElementById(sources[game]),scale=Math.min(480/source.width,240/source.height);
      context.drawImage(source,(480-source.width*scale)/2,(240-source.height*scale)/2,source.width*scale,source.height*scale);
    } else if(game==="game1") {
      for(let i=0;i<6;i++){context.strokeStyle="#7795c044";context.lineWidth=1;context.strokeRect(35+i*7,20+i*4,410-i*14,200-i*8);}
      context.fillStyle="#253e5c";context.beginPath();context.arc(240,120,83,0,Math.PI*2);context.fill();context.strokeStyle="#a0d5e9";context.lineWidth=8;context.stroke();
      context.strokeStyle="#6685a3";context.lineWidth=2;context.beginPath();context.arc(240,120,67,0,Math.PI*2);context.stroke();sceneText(context,"?",240,144,"#c1f5ff",70);
      for(let i=0;i<8;i++){let a=i*Math.PI/4;castleGlow(context,240+Math.cos(a)*97,120+Math.sin(a)*97,3,"#a0daef");}
    } else if(game==="basketball") {
      artSky(context,480,240,["#122342","#365073","#b87a49"]);context.fillStyle="#b27e50";context.fillRect(0,155,480,85);
      for(let i=0;i<80;i++){context.fillStyle=i%3?"#7e9cb8":"#e4bf7d";context.fillRect(i*31%480,65+Math.floor(i/24)*18,5,5);}
      context.fillStyle="#b5d9e1";context.fillRect(195,36,90,67);context.strokeStyle="white";context.lineWidth=3;context.strokeRect(195,36,90,67);context.strokeRect(221,64,38,30);
      context.strokeStyle="#ff9b4e";context.lineWidth=5;context.beginPath();context.ellipse(240,104,30,7,0,0,Math.PI*2);context.stroke();
      context.strokeStyle="#f6f5e7";context.lineWidth=2;for(let i=0;i<5;i++){context.beginPath();context.moveTo(213+i*13,108);context.lineTo(226+i*7,137);context.stroke();}
      context.strokeStyle="#faebcfaa";context.lineWidth=2;context.beginPath();context.ellipse(240,221,125,45,0,0,Math.PI*2);context.stroke();
      castleGlow(context,113,158,29,"#dc8a42");context.strokeStyle="#5a3b2b";context.lineWidth=2;context.beginPath();context.arc(113,158,29,0,Math.PI*2);context.stroke();context.beginPath();context.moveTo(86,153);context.lineTo(140,164);context.moveTo(118,130);context.lineTo(107,186);context.stroke();
    } else if(game==="hunting") {
      artSky(context,480,240,["#394363","#ac8a88","#27453b"]);castleGlow(context,385,53,24,"#f7e2b5");
      for(let i=0;i<8;i++)artPine(context,i*74-8,225,135+i%3*35,i%2?"#264e47":"#183b36");
      context.save();context.translate(245,159);context.scale(1.25,1.25);castlePolygon(context,[[-48,0],[-39,-22],[8,-23],[16,-48],[33,-57],[44,-38],[30,-18],[29,20],[19,20],[13,1],[-20,1],[-24,20],[-35,20],[-35,0]],"#b08957");
      context.strokeStyle="#ddc093";context.lineWidth=3;context.beginPath();context.moveTo(22,-51);context.lineTo(14,-79);context.moveTo(16,-70);context.lineTo(4,-78);context.moveTo(32,-54);context.lineTo(44,-78);context.stroke();
      context.fillStyle="#f4dfb5";context.beginPath();context.arc(-12,-13,14,0,Math.PI*2);context.fill();context.fillStyle="#9c5840";context.beginPath();context.arc(-12,-13,7,0,Math.PI*2);context.fill();context.restore();
    } else {
      artSky(context,480,240,["#251c41","#42345b","#161e36"]);
      context.save();context.translate(140,15);
      let map=portalRooms[0];for(let y=0;y<7;y++)for(let x=0;x<7;x++){
        let tile=map[y][x];context.fillStyle=tile==="#"?"#7e7e9e":"#343653";context.fillRect(x*29,y*29,27,27);
        if(tile==="#"){context.fillStyle="#494c69";context.fillRect(x*29,y*29+19,27,8);}else if(tile==="A")castleGlow(context,x*29+13,y*29+13,10,"#bb7dff");else if(tile==="E")castleGlow(context,x*29+13,y*29+13,10,"#9aebc6");else if(tile==="K")sceneText(context,"⚿",x*29+13,y*29+21,"#ffdfa3",22);
      }context.restore();
    }
    context.fillStyle="#07122644";context.fillRect(0,220,480,20);
  });
}

drawArcadePosters();

function visualClock(){return window.matchMedia&&window.matchMedia("(prefers-reduced-motion: reduce)").matches?0:Date.now()/1000;}
function drawVolumeCloud(context,x,y,danger){
  context.save();context.shadowColor="#09142566";context.shadowBlur=13;context.shadowOffsetY=7;
  let cloud=context.createLinearGradient(x,y-35,x,y+35);cloud.addColorStop(0,danger?"#a8a4bf":"#95a6b8");cloud.addColorStop(1,danger?"#3e4360":"#425970");context.fillStyle=cloud;
  [[-34,9,27],[0,0,35],[34,9,27]].forEach(function(part){context.beginPath();context.ellipse(x+part[0],y+part[1],part[2],part[2]*.8,0,0,Math.PI*2);context.fill();});context.restore();
  context.strokeStyle=danger?"#cbb2d155":"#d9f4ff33";context.lineWidth=2;context.beginPath();context.arc(x-3,y-7,24,3.6,5.7);context.stroke();
}
function drawStormDebris(context,x){
  let time=visualClock();
  for(let rock=0;rock<3;rock++){
    let rx=x-26+rock*27,ry=93+rock*23+(time*35%22);
    context.strokeStyle="#e5d4b555";context.lineWidth=2;context.beginPath();context.moveTo(rx+8,ry-37);context.lineTo(rx,ry-10);context.stroke();
    context.save();context.translate(rx,ry);context.rotate(rock+time*.8);
    castlePolygon(context,[[-12,-7],[-3,-14],[11,-8],[14,4],[3,13],[-10,8]],"#9e938f");castlePolygon(context,[[-12,-7],[-3,-14],[11,-8],[0,1]],"#d8c7b1");context.strokeStyle="#6f6971";context.lineWidth=1;context.beginPath();context.moveTo(-3,-10);context.lineTo(2,-2);context.lineTo(10,3);context.stroke();context.restore();
  }
}
function drawBossEnergy(context){
  context.save();context.globalAlpha=.35;
  for(let side=-1;side<=1;side+=2){context.strokeStyle=side<0?"#91deff":"#e6afff";context.lineWidth=2;context.beginPath();context.ellipse(360,142,105,12,0,side<0?Math.PI:0,side<0?Math.PI*2:Math.PI);context.stroke();}
  context.restore();
  if(bossLastShot){castleStar(context,360,94,28,9,bossLastShot.hit?"#ffcda4":"#a4f4ff",8);castleGlow(context,360,94,8,"#efffff");}
}
function drawCastlePathEdges(context){
  context.strokeStyle="#17372f88";context.lineWidth=48;context.lineJoin="round";context.lineCap="round";
  context.beginPath();castlePath.forEach(function(p,i){if(i===0)context.moveTo(p.x,p.y+4);else context.lineTo(p.x,p.y+4);});context.stroke();
  for(let distance=120;distance<1900;distance+=245){let p=castlePathPosition(distance);context.fillStyle="#768c79";context.fillRect(p.x-3,p.y+24,6,9);context.fillStyle="#d4b278";context.fillRect(p.x-6,p.y+18,12,8);castleGlow(context,p.x,p.y+21,3,"#ffdd9b");}
}
function drawSkylineTraffic(context){
  context.save();
  // Distant light trails and flying traffic sit above the running surface.
  for(let i=0;i<3;i++){let x=(i*220+runnerRaceTime*(25+i*7))%720-60,y=34+i*20;context.strokeStyle=i%2?"#e5a5cb55":"#9feaff55";context.lineWidth=1;context.beginPath();context.moveTo(x-45,y);context.lineTo(x,y);context.stroke();context.fillStyle="#d7e6ec";context.fillRect(x,y-1,11,3);}
  if(runnerRunning&&!runnerGrounded){context.strokeStyle="#98e8ff77";context.lineWidth=2;context.beginPath();context.moveTo(58,runnerY-19);context.lineTo(74,runnerY-19);context.moveTo(51,runnerY-27);context.lineTo(66,runnerY-27);context.stroke();}
  context.restore();
}
function drawAdventureAtmosphere(context,scene){
  let outside=["start","forest","home"].includes(scene);
  if(outside){
    context.fillStyle="#102b3255";context.beginPath();context.ellipse(599,280,180,18,0,0,Math.PI*2);context.fill();
    for(let i=0;i<12;i++)castleGlow(context,210+i*39%440,81+i*43%164,1.3,i%2?"#e8edab":"#bfe4d1");
    artPine(context,-10,292,230,"#102d33");artPine(context,725,292,215,"#102d33");
  }else{
    for(let i=0;i<9;i++){let x=i*94+12;castlePolygon(context,[[x-23,0],[x+23,0],[x+6,29+i%3*14]],"#111d32");}
    for(let side=-1;side<=1;side+=2){let x=360+side*307;castleGlow(context,x,200,19,"#84bde133");castlePolygon(context,[[x-12,273],[x-4,233],[x+3,253],[x+11,221],[x+18,273]],"#84a7c4");}
  }
  if(scene==="dragon"){
    context.strokeStyle="#bfd9ac";context.lineWidth=2;
    [[483,159,474,126],[490,173,511,155],[524,188,540,151]].forEach(function(p){context.beginPath();context.moveTo(p[0],p[1]);context.lineTo(p[2],p[3]);context.stroke();});
    context.fillStyle="#cee3ba";context.beginPath();context.ellipse(538,210,17,25,-.3,0,Math.PI*2);context.fill();
    for(let i=0;i<5;i++){context.strokeStyle="#6c9b77";context.lineWidth=1;context.beginPath();context.moveTo(527,195+i*7);context.lineTo(548,196+i*7);context.stroke();}
  }
}
