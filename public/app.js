const $ = (id) => document.getElementById(id);
const chatMessages = $("chatMessages");
const form = $("chatForm");
const input = $("messageInput");
const typingRow = $("typingRow");
const statusLabel = $("connectionStatus");
const stage = $("characterStage");
const note = $("characterNote");
const moodText = $("moodText");

const sessionId = (() => {
  let id = localStorage.getItem("afterglow-session");
  if (!id) {
    id = crypto.randomUUID().replaceAll("-", "");
    localStorage.setItem("afterglow-session", id);
  }
  return id;
})();

let busy = false;
let lastActivity = Date.now();
let idleTimer;
let starterTimer;
let interactionCount = 0;

function addMessage(text, who = "yumi", options = {}) {
  const row = document.createElement("div");
  row.className = `message ${who}${options.system ? " system" : ""}`;
  const avatar = document.createElement("div");
  avatar.className = "avatar";
  avatar.textContent = who === "user" ? "Y" : "✦";
  const bubble = document.createElement("div");
  bubble.className = "bubble";
  bubble.textContent = text;
  row.append(avatar, bubble);
  chatMessages.appendChild(row);
  chatMessages.scrollTop = chatMessages.scrollHeight;
}

function setNote(text, mood = "In a mellow mood") {
  note.textContent = `“${text}”`;
  moodText.textContent = mood;
}

function setTyping(value) {
  typingRow.classList.toggle("hidden", !value);
  if (value) chatMessages.scrollTop = chatMessages.scrollHeight;
}

function touchActivity() {
  lastActivity = Date.now();
  resetIdleTimer();
}

async function sendMessage(text, isUser = true) {
  const clean = text.trim();
  if (!clean || busy) return;
  touchActivity();
  if (isUser) {
    addMessage(clean, "user");
    input.value = "";
    interactionCount++;
  }
  busy = true;
  setTyping(true);
  try {
    const response = await fetch("/api/chat", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ sessionId, message: clean })
    });
    const data = await response.json();
    if (!response.ok) throw new Error(data.error || "The chat request failed.");
    addMessage(data.reply, "yumi");
    setNote(pick([
      "I had a little thought to share. I'm glad it found its way here.",
      "There… a fresh thought for our tiny corner of the internet.",
      "I wonder what interesting thing we'll talk about next.",
      "This little chat box is starting to feel cozy."
    ]), "A little more curious");
    stage.classList.remove("blink");
  } catch (error) {
    addMessage(error.message || "Something went wrong. Try again in a moment.", "yumi", { system: true });
  } finally {
    busy = false;
    setTyping(false);
    input.focus();
    touchActivity();
  }
}

function pick(items) { return items[Math.floor(Math.random() * items.length)]; }

form.addEventListener("submit", (event) => {
  event.preventDefault();
  sendMessage(input.value);
});

document.querySelectorAll(".prompt-chip").forEach((button) => {
  button.addEventListener("click", () => sendMessage(button.textContent));
});

function reactToTap() {
  touchActivity();
  stage.classList.remove("boop", "wave");
  void stage.offsetWidth;
  const reaction = pick(["boop", "wave"]);
  stage.classList.add(reaction);
  setTimeout(() => stage.classList.remove(reaction), 900);
  const reactions = [
    ["Ah— you tapped the portrait! I wasn't quite expecting that. Hehe.", "A little bashful"],
    ["Oh! That actually does something. I wonder what else this page can do.", "Curious"],
    ["You found the interactive part. I hope the little animation was worth it.", "Quietly pleased"],
    ["Ehehe… hello again. The interface is feeling very interactive today.", "Cheerful"]
  ];
  const chosen = pick(reactions);
  setNote(chosen[0], chosen[1]);
}
stage.addEventListener("click", reactToTap);
stage.addEventListener("keydown", (event) => {
  if (event.key === "Enter" || event.key === " ") {
    event.preventDefault();
    reactToTap();
  }
});

function startIdleSystem() {
  clearTimeout(idleTimer);
  idleTimer = setTimeout(async () => {
    if (!busy && Date.now() - lastActivity > 65000) {
      const starters = [
        "Um… can I ask you something? What kind of little thing has made you happy recently?",
        "I found a new question for us. What's a fictional world you'd love to explore?",
        "The stars on this page are pretty, aren't they? Do you have a favourite kind of night sky?",
        "I was thinking… what's something you're looking forward to this week?",
        "A tiny question from my corner: what topic could you talk about for hours?"
      ];
      // Idle openers are authored prompts; AI replies are used when the user responds.
      addMessage(pick(starters), "yumi");
      setNote("I can start a conversation too. The silence button is not in charge here.", "Feeling chatty");
      lastActivity = Date.now();
    }
    resetIdleTimer();
  }, 70000);
}
function resetIdleTimer() { clearTimeout(idleTimer); startIdleSystem(); }

async function checkStatus() {
  try {
    const response = await fetch("/api/status");
    const data = await response.json();
    statusLabel.textContent = data.configured ? "AI connected" : "API key needed";
    statusLabel.style.color = data.configured ? "#91d8a8" : "#e7b4d2";
  } catch {
    statusLabel.textContent = "Server unavailable";
  }
}

$("clearButton").addEventListener("click", () => {
  chatMessages.innerHTML = '<div class="date-divider"><span>A FRESH LITTLE PAGE</span></div>';
  addMessage("A new page! I won't pretend the previous chat vanished from the universe, but we can start a fresh topic here. What shall it be?", "yumi");
  touchActivity();
});

$("aboutButton").addEventListener("click", () => $("aboutModal").classList.remove("hidden"));
$("closeAbout").addEventListener("click", () => $("aboutModal").classList.add("hidden"));
$("aboutModal").addEventListener("click", (event) => {
  if (event.target === $("aboutModal")) $("aboutModal").classList.add("hidden");
});

["pointerdown", "keydown"].forEach((eventName) => document.addEventListener(eventName, touchActivity, { passive: true }));

// Yumi starts the conversation as soon as the page opens.
setTimeout(() => {
  addMessage("Oh, hi…! I'm glad you opened this little page. Um, what would you like to talk about?", "yumi");
  setNote("I hope this little corner feels cozy. I picked the stars myself… well, digitally.", "Shy and welcoming");
  starterTimer = setTimeout(() => {
    if (interactionCount === 0 && Date.now() - lastActivity > 18000) {
      addMessage("I thought of another question… what's something you're really interested in lately? No rush if you're busy.", "yumi");
      setNote("I had one more thought to share. Only if you feel like chatting, of course.", "Thoughtful");
    }
  }, 20000);
}, 650);

checkStatus();
resetIdleTimer();

// Extra controls in the redesigned AFTERGLOW interface.
const aboutButton2 = document.getElementById("aboutButton2");
if (aboutButton2) aboutButton2.addEventListener("click", () => $("aboutModal").classList.remove("hidden"));
const darkButton = document.getElementById("darkButton");
if (darkButton) darkButton.addEventListener("click", () => { document.body.classList.toggle("light-mode"); darkButton.textContent = document.body.classList.contains("light-mode") ? "☾ Light Mode" : "☾ Dark Mode"; });
const moodButton = document.getElementById("moodButton");
if (moodButton) moodButton.addEventListener("click", () => { const moods = ["Happy", "Curious", "Thoughtful", "Mellow"]; const current = moodButton.dataset.moodIndex ? Number(moodButton.dataset.moodIndex) : 0; const next = (current + 1) % moods.length; moodButton.dataset.moodIndex = String(next); moodButton.textContent = `♥ Mood: ${moods[next]} ♡`; setNote(`Mood switched to ${moods[next].toLowerCase()}. A tiny interface detail, but a fun one.`, moods[next]); });
const settingsButton = document.getElementById("settingsButton");
if (settingsButton) settingsButton.addEventListener("click", () => { addMessage("Settings are still being built. For now, you can switch the page theme with the Dark Mode control.", "yumi"); });
