import { db } from "../firebase/setup.js";
import { ref, onValue } from "https://www.gstatic.com/firebasejs/12.8.0/firebase-database.js";

const popupKey = "kth_flash_seen";
const REGISTRATION_START_AT = new Date("2026-12-05T00:00:00+01:00");
const REGISTRATION_END_AT = new Date("2026-12-11T23:59:59+01:00");
const VOTING_END_AT = new Date("2026-04-08T23:59:59+01:00");
const COUNTDOWN_TIMEZONE = "Africa/Lagos";

const slides = document.querySelectorAll(".hero-slide");
const nextBtn = document.querySelector(".hero-nav.next");
const prevBtn = document.querySelector(".hero-nav.prev");
const popup = document.getElementById("flashPopup");
const popupTitle = document.getElementById("popupTitle");
const popupCountdown = document.getElementById("popupCountdown");
const pageCountdown = document.getElementById("pageCountdown");
const contestantsMessage = document.getElementById("contestantsMessage");
const voteLinks = document.querySelectorAll('a[href="vote.html"], a.vote-entry[href="vote.html"]');
const registerButtons = document.querySelectorAll('a[href="register.html"]');
const timelineItems = document.querySelectorAll(".timeline li");

let index = 0;
let timer;
let countdownTimer;

function isVotingClosed() {
  return Date.now() >= VOTING_END_AT.getTime();
}

function isRegistrationOpen() {
  const now = Date.now();
  return now >= REGISTRATION_START_AT.getTime() && now <= REGISTRATION_END_AT.getTime();
}

function formatTimeLeft(ms) {
  const totalSeconds = Math.max(0, Math.floor(ms / 1000));
  const days = Math.floor(totalSeconds / 86400);
  const hours = Math.floor((totalSeconds % 86400) / 3600);
  const minutes = Math.floor((totalSeconds % 3600) / 60);
  const seconds = totalSeconds % 60;

  const parts = [];
  if (days > 0) parts.push(`${days}d`);
  parts.push(`${hours}h`, `${minutes}m`, `${seconds}s`);
  return parts.join(" ");
}

function formatDeadline(date) {
  return new Intl.DateTimeFormat("en-NG", {
    weekday: "short",
    day: "numeric",
    month: "short",
    hour: "numeric",
    minute: "2-digit",
    timeZone: COUNTDOWN_TIMEZONE
  }).format(date);
}

function setTimelineStage(stage) {
  timelineItems.forEach(item => {
    item.classList.toggle("active", item.dataset.stage === stage);
  });
}

function disableVoteLinks(message) {
  voteLinks.forEach(link => {
    link.setAttribute("href", "#");
    link.classList.add("disabled");
    link.setAttribute("aria-disabled", "true");
    link.onclick = event => {
      event.preventDefault();
      alert(message);
    };

    if (link.textContent.trim().toLowerCase().includes("vote")) {
      link.textContent = "Voting Closed";
    }
  });
}

function enableVoteLinks() {
  voteLinks.forEach(link => {
    link.setAttribute("href", "vote.html");
    link.classList.remove("disabled");
    link.removeAttribute("aria-disabled");
    link.onclick = null;
  });
}

function updateRegistrationStatus() {
  registerButtons.forEach(btn => {
    if (isRegistrationOpen()) {
      btn.href = "register.html";
      btn.classList.remove("disabled");
      btn.removeAttribute("aria-disabled");
      btn.onclick = null;
      return;
    }

    btn.href = "#";
    btn.classList.add("disabled");
    btn.setAttribute("aria-disabled", "true");
    btn.onclick = event => {
      event.preventDefault();
      alert("Registration is currently closed.");
    };
    btn.innerText = "Registration Closed";
  });
}

function updateVotingUI() {
  const closed = isVotingClosed();
  const registrationOpen = isRegistrationOpen();
  const deadlineLabel = formatDeadline(VOTING_END_AT);

  if (registrationOpen) {
    const registrationDeadline = formatDeadline(REGISTRATION_END_AT);
    const countdownText = `Registration closes in ${formatTimeLeft(REGISTRATION_END_AT.getTime() - Date.now())}. Deadline: ${registrationDeadline}.`;

    if (popupTitle) popupTitle.innerText = "Registration Open ⏳";
    if (popupCountdown) popupCountdown.innerText = countdownText;
    if (pageCountdown) pageCountdown.innerText = countdownText;
    disableVoteLinks("Voting will be available after registration and screening.");
    setTimelineStage("registration");
    return;
  }

  if (closed) {
    if (popupTitle) popupTitle.innerText = "Voting Closed";
    if (popupCountdown) {
      popupCountdown.innerText = `Voting closed at ${deadlineLabel}. Finale is the next stage.`;
    }
    if (pageCountdown) {
      pageCountdown.innerText = `Voting closed at ${deadlineLabel}.`;
    }

    disableVoteLinks("Voting closes on April 8, 2026 at 11:59 PM. The event has moved to the next stage.");
    setTimelineStage("finale");
    return;
  }

  const timeLeft = VOTING_END_AT.getTime() - Date.now();
  const countdownText = `Voting closes in ${formatTimeLeft(timeLeft)}. Deadline: ${deadlineLabel}.`;

  if (popupTitle) popupTitle.innerText = "Registration Closed";
  if (popupCountdown) popupCountdown.innerText = countdownText;
  if (pageCountdown) pageCountdown.innerText = countdownText;

  enableVoteLinks();
  setTimelineStage("voting");
}

window.onload = () => {
  if (popup && !localStorage.getItem(popupKey)) {
    popup.style.display = "flex";
    localStorage.setItem(popupKey, "true");
  }
};

window.closeFlash = function closeFlash() {
  if (popup) popup.style.display = "none";
};

function showSlide(i, dir = "next") {
  slides.forEach(slide => slide.classList.remove("active", "exit-left"));

  if (dir === "next" && index > 0) {
    slides[index - 1]?.classList.add("exit-left");
  }

  slides[i]?.classList.add("active");
}

function nextSlide() {
  index = (index + 1) % slides.length;
  showSlide(index, "next");
}

function prevSlide() {
  index = (index - 1 + slides.length) % slides.length;
  showSlide(index, "prev");
}

if (nextBtn) {
  nextBtn.onclick = () => {
    clearInterval(timer);
    nextSlide();
    auto();
  };
}

if (prevBtn) {
  prevBtn.onclick = () => {
    clearInterval(timer);
    prevSlide();
    auto();
  };
}

function auto() {
  timer = setInterval(nextSlide, 4000);
}

function normalizeText(value) {
  return String(value || "")
    .trim()
    .toLowerCase()
    .replace(/\s+/g, " ");
}

function getContestantDisplay(contestant, id) {
  const stageName = String(contestant.stage_name || "").trim();
  const fullName = String(contestant.full_name || "").trim();

  return {
    stageName: stageName || id,
    fullName: fullName || `Contestant ID: ${id}`
  };
}

function loadContestants() {
  const container = document.getElementById("contestants");
  if (!container) return;

  if (isRegistrationOpen()) {
    container.innerHTML = "";
    if (contestantsMessage) {
      contestantsMessage.textContent = "Approved contestants will be announced here after registration closes and screening is completed.";
    }
    return;
  }

  onValue(ref(db, "contestants"), snap => {
    if (contestantsMessage) {
      contestantsMessage.textContent = "These are the approved contestants selected after registration and screening.";
    }
    container.innerHTML = "";

    const data = snap.val() || {};
    const seenApproved = new Set();

    Object.entries(data).forEach(([id, contestant]) => {
      if (contestant.status !== "approved") return;

      const identityKey = [
        normalizeText(contestant.stage_name) || id,
        normalizeText(contestant.full_name) || id
      ].join("|");

      if (seenApproved.has(identityKey)) return;
      seenApproved.add(identityKey);

      const card = document.createElement("div");
      card.className = "contestant-card landing-contestant-card";

      const actionLabel = isVotingClosed() ? "Voting Closed" : "Vote Now";
      const display = getContestantDisplay(contestant, id);

      card.innerHTML = `
        <img src="${contestant.image || "assets/default.png"}" alt="${display.stageName}">
        <div class="info">
          <h4>${display.stageName}</h4>
          <p>${display.fullName}</p>
          <p>${contestant.votes || 0} Votes</p>
          <button class="btn vote-btn" onclick="voteFromLanding('${id}')" ${isVotingClosed() ? "disabled" : ""}>
            ${actionLabel}
          </button>
        </div>
      `;

      container.appendChild(card);
    });
  });
}

window.voteFromLanding = contestantId => {
  if (isVotingClosed()) {
    alert("Voting closes on April 8, 2026 at 11:59 PM. The event has moved to the next stage.");
    return;
  }

  window.location.href = `vote.html?id=${contestantId}`;
};

updateRegistrationStatus();
updateVotingUI();
loadContestants();
auto();

countdownTimer = setInterval(() => {
  updateRegistrationStatus();
  updateVotingUI();
}, 1000);
