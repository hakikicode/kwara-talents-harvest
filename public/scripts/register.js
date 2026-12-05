import { db } from "../firebase/setup.js";
import { ref, push } from "https://www.gstatic.com/firebasejs/12.8.0/firebase-database.js";

const REGISTRATION_START_AT = new Date("2026-12-05T00:00:00+01:00");
const REGISTRATION_END_AT = new Date("2026-12-11T23:59:59+01:00");
const DRAFT_KEY = "kth-season-7-registration-draft";

if (Date.now() < REGISTRATION_START_AT.getTime() || Date.now() > REGISTRATION_END_AT.getTime()) {
  document.querySelector(".question-card").innerHTML = `
    <h3>Registration is currently closed</h3>
    <p>Please check back during the next registration window.</p>
  `;
  throw new Error("Registration window is closed");
}

/* ================= QUESTIONS ================= */

const questions = [
  { q: "What is your full name?", id: "fullName", type: "text", required: true },
  { q: "Stage name", id: "stageName", type: "text" },
  { q: "How old are you?", id: "age", type: "number", required: true },

  {
    q: "Select your gender",
    id: "gender",
    type: "select",
    options: ["Male", "Female", "Other"]
  },

  {
    q: "WhatsApp number",
    id: "whatsapp",
    type: "tel",
    required: true
  },

  {
    q: "Select your talent category (you may choose more than one)",
    id: "talents",
    type: "select-multi",
    required: true,
    options: [
      "Singing",
      "Dancing",
      "Comedy",
      "Rap",
      "Acting",
      "Chanting",
      "Spoken Word",
      "Instrumentals",
      "Poetry",
      "Content Creation",
      "Fashion",
      "Modelling",
      "Creative Art",
      "Others"
    ]
  },

  { q: "Briefly tell us about yourself (optional)", id: "bio", type: "text" },

  /* ===== SOCIAL TASKS ===== */
  {
    q: "Instagram Task",
    id: "instagram",
    type: "social",
    follow: "https://instagram.com/kwaratalentsharvest",
    required: true
  },
  {
    q: "TikTok Task",
    id: "tiktok",
    type: "social",
    follow: "https://www.tiktok.com/@paranticomedy",
    required: true
  },
  {
    q: "YouTube Task",
    id: "youtube",
    type: "social",
    follow: "https://youtube.com/@parantiproduction",
    required: true
  }
];

/* ================= STATE ================= */

let current = 0;
let reviewMode = false;
const answers = JSON.parse(localStorage.getItem(DRAFT_KEY) || "{}");

const questionEl = document.getElementById("question");
const inputArea = document.getElementById("input-area");
const bar = document.getElementById("bar");
const stepLabels = document.getElementById("stepLabels");
const saveStatus = document.getElementById("saveStatus");

document.getElementById("backBtn").onclick = prev;
document.getElementById("nextBtn").onclick = next;

render();

/* ================= RENDER ================= */

function render() {
  if (reviewMode) {
    renderReview();
    return;
  }
  const step = questions[current];
  questionEl.textContent = step.q;
  inputArea.innerHTML = "";

  if (stepLabels) {
    stepLabels.innerHTML = questions.map((item, index) =>
      `<span class="step-label ${index === current ? "active" : ""}">${index + 1}. ${item.q.split("?")[0].slice(0, 18)}</span>`
    ).join("");
  }

  let input;

  /* ===== SELECT ===== */
  if (step.type === "select") {
    input = document.createElement("select");
    input.innerHTML = `<option value="">Select</option>`;
    step.options.forEach(o => {
      input.innerHTML += `<option value="${o}">${o}</option>`;
    });
    input.value = answers[step.id] || "";
    input.oninput = e => answers[step.id] = e.target.value;
  }

  /* ===== MULTI SELECT DROPDOWN ===== */
else if (step.type === "select-multi") {
  input = document.createElement("div");
  input.className = "talent-grid";
  step.options.forEach(o => {
    const option = document.createElement("button");
    option.type = "button";
    option.className = `talent-option ${answers.talents?.includes(o) ? "selected" : ""}`;
    option.value = o;
    option.textContent = o;
    option.onclick = () => {
      answers.talents = answers.talents || [];
      answers.talents = answers.talents.includes(o) ? answers.talents.filter(item => item !== o) : [...answers.talents, o];
      saveDraft();
      render();
    };
    input.appendChild(option);
  });

  // Show "Others" input if selected
  if (answers.talents?.includes("Others")) {
    const other = document.createElement("input");
    other.placeholder = "Specify your talent";
    other.value = answers.otherTalent || "";
    other.oninput = e => answers.otherTalent = e.target.value;
    other.style.marginTop = "8px";
    inputArea.appendChild(other);
  }
}


  /* ===== SOCIAL TASK ===== */
  else if (step.type === "social") {
    input = document.createElement("div");
    input.innerHTML = `
      <p>👇👇👇 <a href="${step.follow}" target="_blank"><strong><h2>Follow & Engage Here</h2></strong></a>☝️ ☝️ ☝️ </p>
      <input placeholder="Your username" id="username">
      <input placeholder="Proof link (post/comment/video)" id="proof" type="url">
    `;
    input.querySelector("#username").oninput = e =>
      answers[step.id + "_username"] = e.target.value;
    input.querySelector("#proof").oninput = e =>
      answers[step.id + "_proof"] = e.target.value;
  }

  /* ===== TEXT / TEXTAREA ===== */
  else {
    input = document.createElement(step.type === "textarea" ? "textarea" : "input");
    input.type = step.type;
    input.value = answers[step.id] || "";
    input.oninput = e => answers[step.id] = e.target.value;
  }

  inputArea.appendChild(input);
  inputArea.querySelectorAll("input, select, textarea").forEach(field => {
    field.addEventListener("input", saveDraft);
    field.addEventListener("change", saveDraft);
  });
  bar.style.width = ((current + 1) / questions.length) * 100 + "%";
}

function saveDraft() {
  localStorage.setItem(DRAFT_KEY, JSON.stringify(answers));
  if (saveStatus) saveStatus.textContent = "Progress saved on this device.";
}

function renderReview() {
  questionEl.textContent = "Review your application";
  inputArea.innerHTML = `<p>Please confirm your details before submitting.</p><div class="review-list">${[
    ["Full name", answers.fullName], ["Stage name", answers.stageName || "—"], ["Age", answers.age],
    ["WhatsApp", answers.whatsapp], ["Talent categories", answers.talents?.join(", ")],
    ["Instagram", answers.instagram_username], ["TikTok", answers.tiktok_username], ["YouTube", answers.youtube_username]
  ].map(([label, value]) => `<div class="review-row"><strong>${label}:</strong> ${value || "—"}</div>`).join("")}</div>`;
  bar.style.width = "100%";
  if (stepLabels) stepLabels.innerHTML = `<span class="step-label active">Final review</span>`;
  document.getElementById("nextBtn").textContent = "Submit application";
}

/* ================= VALIDATION ================= */

function validate() {
  const step = questions[current];

  // Only required fields are validated
  if (step.required) {
    // Multi-select
    if (step.type === "select-multi" && (!answers.talents || answers.talents.length === 0)) {
      alert("Please select at least one talent category");
      return false;
    }

    if (answers.talents?.includes("Others") && !answers.otherTalent) {
      alert("Please specify your talent");
      return false;
    }

    // Social tasks
    if (step.type === "social") {
      if (!answers[step.id + "_username"] || !answers[step.id + "_proof"]) {
        alert("Please complete the social task before continuing");
        return false;
      }
    }

    // WhatsApp number validation (Nigeria 11-14 digits)
    if (step.id === "whatsapp") {
      const regex = /^\d{11,14}$/;
      if (!regex.test(answers.whatsapp)) {
        alert("Please enter a valid WhatsApp number");
        return false;
      }
    }

    // Other simple required text fields
    if (!answers[step.id] && step.type !== "select-multi" && step.type !== "social") {
      alert("This field is required");
      return false;
    }
  }

  return true;
}

/* ================= NAVIGATION ================= */

function next() {
  if (reviewMode) {
    submit();
    return;
  }
  if (!validate()) return;

  if (current < questions.length - 1) {
    current++;
    render();
  } else {
    reviewMode = true;
    render();
  }
  saveDraft();
}

function prev() {
  if (reviewMode) {
    reviewMode = false;
    current = questions.length - 1;
    document.getElementById("nextBtn").textContent = "Next";
    render();
    return;
  }
  if (current > 0) {
    current--;
    render();
  }
}

/* ================= SUBMIT ================= */

async function submit() {
  try {
    const reference = `KTH7-${Date.now().toString(36).toUpperCase()}`;
    await push(ref(db, "contestants"), {
      full_name: answers.fullName,
      stage_name: answers.stageName || "",
      age: answers.age,
      gender: answers.gender || "",
      whatsapp: answers.whatsapp,
      talents: answers.talents,
      other_talent: answers.otherTalent || "",
      bio: answers.bio || "",

      social_tasks: {
        instagram: {
          username: answers.instagram_username || "",
          proof: answers.instagram_proof || ""
        },
        tiktok: {
          username: answers.tiktok_username || "",
          proof: answers.tiktok_proof || ""
        },
        youtube: {
          username: answers.youtube_username || "",
          proof: answers.youtube_proof || ""
        }
      },

      status: "pending",
      votes: 0,
      created_at: Date.now(),
      applicant_reference: reference
    });

    localStorage.removeItem(DRAFT_KEY);
    localStorage.setItem("kth-registration-reference", reference);

    window.location.href = `thank-you.html?ref=${encodeURIComponent(reference)}&whatsapp=${encodeURIComponent(answers.whatsapp)}`;

  } catch (e) {
    alert("Submission failed. Please try again.");
    console.error(e);
  }
}
