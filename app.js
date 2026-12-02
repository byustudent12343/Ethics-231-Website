"use strict";

const screens = {
  home: document.querySelector("#home-screen"),
  quiz: document.querySelector("#quiz-screen"),
  results: document.querySelector("#results-screen"),
  error: document.querySelector("#error-screen")
};

let quizData;
let currentQuestion = 0;
let answers = [];

const showScreen = (name) => {
  Object.entries(screens).forEach(([key, screen]) => {
    screen.hidden = key !== name;
  });
  window.scrollTo({ top: 0, behavior: "smooth" });
};

function showError(message) {
  document.querySelector("#error-message").textContent = message;
  showScreen("error");
}

function goHome() {
  currentQuestion = 0;
  answers = [];
  showScreen("home");
}

function startQuiz() {
  currentQuestion = 0;
  answers = Array(quizData.questions.length).fill(null);
  renderQuestion();
  showScreen("quiz");
}

function renderQuestion() {
  const question = quizData.questions[currentQuestion];
  const scale = document.querySelector("#answer-scale");
  document.querySelector("#step-counter").textContent =
    `${String(currentQuestion + 1).padStart(2, "0")} / ${String(quizData.questions.length).padStart(2, "0")}`;
  document.querySelector("#question-text").textContent = question.text;

  const progress = ((currentQuestion + 1) / quizData.questions.length) * 100;
  document.querySelector("#progress-fill").style.width = `${progress}%`;
  document.querySelector(".progress-track").setAttribute("aria-valuenow", String(Math.round(progress)));
  document.querySelector("#previous-button").disabled = currentQuestion === 0;
  document.querySelector("#next-label").textContent =
    currentQuestion === quizData.questions.length - 1 ? "See my results" : "Next question";

  scale.replaceChildren();
  for (let value = 1; value <= 5; value += 1) {
    const option = document.createElement("button");
    option.type = "button";
    option.className = "answer-option";
    option.textContent = String(value);
    option.setAttribute("aria-label", `${value}: ${value === 1 ? "Not at all" : value === 5 ? "Very much" : "Agree level"}`);
    option.setAttribute("aria-pressed", String(answers[currentQuestion] === value));
    option.addEventListener("click", () => {
      answers[currentQuestion] = value;
      scale.querySelectorAll(".answer-option").forEach((button) => {
        button.setAttribute("aria-pressed", String(Number(button.textContent) === value));
      });
      document.querySelector("#next-button").disabled = false;
    });
    scale.append(option);
  }
  document.querySelector("#next-button").disabled = answers[currentQuestion] === null;
}

function getRankedResults() {
  const scores = Object.fromEntries(quizData.outcomes.map((outcome) => [outcome.id, 0]));
  const questionCounts = Object.fromEntries(quizData.outcomes.map((outcome) => [outcome.id, 0]));
  quizData.questions.forEach((question, index) => {
    const value = question.reverse ? 6 - answers[index] : answers[index];
    scores[question.outcome] += value;
    questionCounts[question.outcome] += 1;
  });

  return quizData.outcomes
    .map((outcome, order) => ({
      ...outcome,
      order,
      score: scores[outcome.id],
      percentage: Math.round((scores[outcome.id] / (questionCounts[outcome.id] * 5)) * 100)
    }))
    .sort((a, b) => b.percentage - a.percentage || a.order - b.order);
}

function renderResults() {
  const ranked = getRankedResults();
  const winner = ranked[0];
  const winnerCard = document.querySelector("#winner-card");
  winnerCard.replaceChildren();

  const label = document.createElement("p");
  label.className = "winner-label";
  label.textContent = `Your ${quizData.resultLabel || "result"}`;
  const name = document.createElement("h2");
  name.className = "winner-name";
  name.textContent = winner.name;
  const description = document.createElement("p");
  description.className = "winner-description";
  description.textContent = winner.description;
  winnerCard.append(label, name, description);

  const list = document.querySelector("#ranking-list");
  list.replaceChildren();
  ranked.forEach((outcome, index) => {
    const item = document.createElement("li");
    item.className = "ranking-item";
    const rank = document.createElement("span");
    rank.className = "rank-number";
    rank.textContent = String(index + 1).padStart(2, "0");
    const details = document.createElement("div");
    const resultName = document.createElement("p");
    resultName.className = "rank-name";
    resultName.textContent = outcome.name;
    const resultDescription = document.createElement("p");
    resultDescription.className = "rank-description";
    resultDescription.textContent = outcome.description;
    details.append(resultName, resultDescription);
    const score = document.createElement("span");
    score.className = "rank-score";
    score.textContent = `${outcome.percentage}%`;
    item.append(rank, details, score);
    list.append(item);
  });
  showScreen("results");
}

document.querySelector("#start-button").addEventListener("click", startQuiz);
document.querySelector("#quit-button").addEventListener("click", goHome);
document.querySelector("#previous-button").addEventListener("click", () => {
  if (currentQuestion > 0) {
    currentQuestion -= 1;
    renderQuestion();
  }
});
document.querySelector("#next-button").addEventListener("click", () => {
  if (answers[currentQuestion] === null) return;
  if (currentQuestion < quizData.questions.length - 1) {
    currentQuestion += 1;
    renderQuestion();
  } else {
    renderResults();
  }
});
document.querySelector("#retake-button").addEventListener("click", startQuiz);
document.querySelectorAll("[data-home]").forEach((button) => button.addEventListener("click", (event) => {
  event.preventDefault();
  goHome();
}));

async function loadQuiz() {
  try {
    const response = await fetch("./quiz.txt");
    if (!response.ok) throw new Error(`The quiz data request failed (${response.status}).`);
    const data = await response.json();
    validateQuiz(data);
    quizData = data;
    document.title = data.title;
    document.querySelectorAll("[data-quiz-title]").forEach((element) => {
      element.textContent = data.shortTitle || data.title;
    });
    const heading = document.querySelector("[data-home-heading]");
    const headingLead = document.createTextNode(data.homeHeading.lead);
    const headingAccent = document.createElement("em");
    headingAccent.textContent = data.homeHeading.accent;
    heading.replaceChildren(headingLead, document.createElement("br"), headingAccent);
    document.querySelector("[data-home-description]").textContent = data.intro;
    document.querySelector("#question-count").textContent =
      `${data.questions.length} thoughtful questions · about ${data.estimatedMinutes || 2} minutes`;
  } catch (error) {
    showError(error instanceof Error ? error.message : "The quiz data file could not be loaded.");
  }
}

function validateQuiz(data) {
  if (!data || typeof data.title !== "string" || typeof data.intro !== "string" ||
      !data.homeHeading || typeof data.homeHeading.lead !== "string" ||
      typeof data.homeHeading.accent !== "string" ||
      !Array.isArray(data.outcomes) || data.outcomes.length < 2 ||
      !Array.isArray(data.questions) || data.questions.length === 0) {
    throw new Error("Please check the quiz.txt format: add a title, intro, at least two outcomes, and one question.");
  }
  const outcomeIds = new Set(data.outcomes.map((outcome) => outcome.id));
  if (outcomeIds.size !== data.outcomes.length ||
      data.outcomes.some((outcome) => !outcome || typeof outcome.id !== "string" ||
      typeof outcome.name !== "string" || typeof outcome.description !== "string") ||
      data.questions.some((question) => !question || typeof question.text !== "string" ||
      !outcomeIds.has(question.outcome) || typeof question.reverse !== "boolean")) {
    throw new Error("Please check quiz.txt: every outcome needs a unique id, name, and description; each question needs text, a valid outcome id, and a true/false reverse value.");
  }
  const questionOutcomes = new Set(data.questions.map((question) => question.outcome));
  if (
      data.outcomes.some((outcome) => !questionOutcomes.has(outcome.id))) {
    throw new Error("Please check quiz.txt: each outcome needs at least one question assigned to it.");
  }
}

loadQuiz();
