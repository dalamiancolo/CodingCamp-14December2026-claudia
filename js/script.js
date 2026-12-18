/**
 * Life Dashboard — script.js
 *
 * Sections:
 *  1. LocalStorage helpers
 *  2. Theme (Light / Dark)
 *  3. Greeting & Clock
 *  4. Focus Timer
 *  5. To-Do List
 *  6. Quick Links
 *  7. Bootstrap (runs on DOMContentLoaded)
 */

"use strict";

/* =====================================================
   1. LOCAL STORAGE HELPERS
   ===================================================== */

/** Safe JSON read; returns fallback if key is missing or JSON is invalid. */
function lsGet(key, fallback) {
  try {
    var raw = localStorage.getItem(key);
    if (raw === null) return fallback;
    return JSON.parse(raw);
  } catch (_) {
    return fallback;
  }
}

/** Safe JSON write. */
function lsSet(key, value) {
  try {
    localStorage.setItem(key, JSON.stringify(value));
  } catch (_) {
    // Storage may be unavailable (e.g. private browsing quota)
  }
}

/* LocalStorage key constants */
var LS_TASKS    = "dashboard_tasks";
var LS_LINKS    = "dashboard_links";
var LS_USERNAME = "dashboard_username";
var LS_THEME    = "dashboard_theme";

/* =====================================================
   2. THEME — LIGHT / DARK
   ===================================================== */

var themeToggleBtn  = null;
var themeIconEl     = null;
var themeLabelEl    = null;

function applyTheme(theme) {
  if (theme === "dark") {
    document.documentElement.classList.add("dark-mode");
  } else {
    document.documentElement.classList.remove("dark-mode");
  }

  if (themeIconEl)  themeIconEl.textContent  = theme === "dark" ? "☀️" : "🌙";
  if (themeLabelEl) themeLabelEl.textContent = theme === "dark" ? "Light Mode" : "Dark Mode";
}

function initTheme() {
  themeToggleBtn = document.getElementById("theme-toggle");
  themeIconEl    = document.getElementById("theme-icon");
  themeLabelEl   = document.getElementById("theme-label");

  var saved = lsGet(LS_THEME, "light");
  applyTheme(saved);

  themeToggleBtn.addEventListener("click", function () {
    var isDark   = document.documentElement.classList.contains("dark-mode");
    var newTheme = isDark ? "light" : "dark";
    applyTheme(newTheme);
    lsSet(LS_THEME, newTheme);
  });
}

/* =====================================================
   3. GREETING & CLOCK
   ===================================================== */

var greetingTextEl    = null;
var greetingNameEl    = null;
var greetingTimeEl    = null;
var greetingDateEl    = null;
var editNameBtn       = null;
var greetingNameEdit  = null;
var nameInput         = null;
var saveNameBtn       = null;
var cancelNameBtn     = null;

var DAYS   = ["Sunday", "Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday"];
var MONTHS = [
  "January", "February", "March", "April", "May", "June",
  "July", "August", "September", "October", "November", "December"
];

function getGreetingText(hour) {
  if (hour >= 5  && hour < 12) return "Good Morning";
  if (hour >= 12 && hour < 18) return "Good Afternoon";
  if (hour >= 18 && hour < 21) return "Good Evening";
  return "Good Night";
}

/** Format a number as two digits: 9 → "09" */
function pad2(n) {
  return String(n).padStart(2, "0");
}

function updateClock() {
  var now     = new Date();
  var hours   = now.getHours();
  var minutes = now.getMinutes();
  var seconds = now.getSeconds();
  var ampm    = hours >= 12 ? "PM" : "AM";
  var h12     = hours % 12 || 12;

  greetingTimeEl.textContent = pad2(h12) + ":" + pad2(minutes) + ":" + pad2(seconds) + " " + ampm;

  var dayName   = DAYS[now.getDay()];
  var date      = now.getDate();
  var monthName = MONTHS[now.getMonth()];
  var year      = now.getFullYear();
  greetingDateEl.textContent = dayName + ", " + date + " " + monthName + " " + year;

  greetingTextEl.textContent = getGreetingText(hours);
}

function showNameDisplay() {
  greetingNameEl.classList.remove("hidden");
  document.querySelector(".greeting-name-wrapper").style.display = "";
  greetingNameEdit.classList.add("hidden");
}

function showNameEdit() {
  nameInput.value = lsGet(LS_USERNAME, "User");
  greetingNameEdit.classList.remove("hidden");
  document.querySelector(".greeting-name-wrapper").style.display = "none";
  nameInput.focus();
  nameInput.select();
}

function saveName() {
  var val = nameInput.value.trim();
  if (!val) {
    nameInput.focus();
    return;
  }
  lsSet(LS_USERNAME, val);
  greetingNameEl.textContent = val;
  showNameDisplay();
}

function initGreeting() {
  greetingTextEl   = document.getElementById("greeting-text");
  greetingNameEl   = document.getElementById("greeting-name");
  greetingTimeEl   = document.getElementById("greeting-time");
  greetingDateEl   = document.getElementById("greeting-date");
  editNameBtn      = document.getElementById("edit-name-btn");
  greetingNameEdit = document.getElementById("greeting-name-edit");
  nameInput        = document.getElementById("name-input");
  saveNameBtn      = document.getElementById("save-name-btn");
  cancelNameBtn    = document.getElementById("cancel-name-btn");

  /* Restore saved name */
  var savedName = lsGet(LS_USERNAME, "User");
  greetingNameEl.textContent = savedName;

  /* Start live clock */
  updateClock();
  setInterval(updateClock, 1000);

  /* Edit name wiring */
  editNameBtn.addEventListener("click", showNameEdit);

  saveNameBtn.addEventListener("click", saveName);

  cancelNameBtn.addEventListener("click", showNameDisplay);

  nameInput.addEventListener("keydown", function (e) {
    if (e.key === "Enter") saveName();
    if (e.key === "Escape") showNameDisplay();
  });
}

/* =====================================================
   4. FOCUS TIMER
   ===================================================== */

var TIMER_DEFAULT_SECONDS = 25 * 60; /* 25 minutes */

var timerDisplayEl  = null;
var timerStatusEl   = null;
var timerStartBtn   = null;
var timerStopBtn    = null;
var timerResetBtn   = null;

var timerInterval      = null;  /* holds the setInterval ID */
var remainingSeconds   = TIMER_DEFAULT_SECONDS;
var timerRunning       = false;

function formatTime(totalSeconds) {
  var m = Math.floor(totalSeconds / 60);
  var s = totalSeconds % 60;
  return pad2(m) + ":" + pad2(s);
}

function renderTimerDisplay() {
  timerDisplayEl.textContent = formatTime(remainingSeconds);
}

function setTimerState(state) {
  /* state: 'ready' | 'running' | 'paused' | 'finished' */
  timerDisplayEl.className = "timer-display";
  timerStatusEl.textContent = "Ready";

  if (state === "running") {
    timerDisplayEl.classList.add("running");
    timerStatusEl.textContent = "Running…";
    timerStartBtn.disabled = true;
    timerStopBtn.disabled  = false;
  } else if (state === "paused") {
    timerDisplayEl.classList.add("paused");
    timerStatusEl.textContent = "Paused";
    timerStartBtn.disabled = false;
    timerStopBtn.disabled  = true;
  } else if (state === "finished") {
    timerDisplayEl.classList.add("finished");
    timerStatusEl.textContent = "Time's up! 🎉";
    timerStartBtn.disabled = true;
    timerStopBtn.disabled  = true;
  } else {
    /* ready */
    timerStartBtn.disabled = false;
    timerStopBtn.disabled  = true;
  }
}

function startTimer() {
  /* Guard: do not create a second interval if already running */
  if (timerInterval !== null) return;
  if (remainingSeconds <= 0) return;

  timerRunning = true;
  setTimerState("running");

  timerInterval = setInterval(function () {
    remainingSeconds -= 1;
    renderTimerDisplay();

    if (remainingSeconds <= 0) {
      clearInterval(timerInterval);
      timerInterval = null;
      timerRunning  = false;
      remainingSeconds = 0;
      renderTimerDisplay();
      setTimerState("finished");
    }
  }, 1000);
}

function stopTimer() {
  /* Pause — keep remaining time intact so Start can resume */
  if (timerInterval !== null) {
    clearInterval(timerInterval);
    timerInterval = null;
  }
  timerRunning = false;
  setTimerState("paused");
}

function resetTimer() {
  if (timerInterval !== null) {
    clearInterval(timerInterval);
    timerInterval = null;
  }
  timerRunning     = false;
  remainingSeconds = TIMER_DEFAULT_SECONDS;
  renderTimerDisplay();
  setTimerState("ready");
}

function initTimer() {
  timerDisplayEl = document.getElementById("timer-display");
  timerStatusEl  = document.getElementById("timer-status");
  timerStartBtn  = document.getElementById("timer-start");
  timerStopBtn   = document.getElementById("timer-stop");
  timerResetBtn  = document.getElementById("timer-reset");

  renderTimerDisplay();
  setTimerState("ready");

  timerStartBtn.addEventListener("click", startTimer);
  timerStopBtn.addEventListener("click", stopTimer);
  timerResetBtn.addEventListener("click", resetTimer);
}

/* =====================================================
   5. TO-DO LIST
   ===================================================== */

var todoInputEl   = null;
var todoAddBtn    = null;
var todoErrorEl   = null;
var taskListEl    = null;
var todoEmptyEl   = null;

var tasks = []; /* [{ id, text, completed }] */

/** Generate a simple unique ID using timestamp + random suffix. */
function genId() {
  return Date.now().toString(36) + Math.random().toString(36).slice(2, 6);
}

function saveTasks() {
  lsSet(LS_TASKS, tasks);
}

function showTodoError(msg) {
  todoErrorEl.textContent = msg;
  todoErrorEl.classList.remove("hidden");
}

function clearTodoError() {
  todoErrorEl.classList.add("hidden");
  todoErrorEl.textContent = "";
}

/** Check for a duplicate task name.
 *  excludeId: when editing, skip the task with this id. */
function isDuplicateTask(text, excludeId) {
  var normalized = text.trim().toLowerCase();
  return tasks.some(function (t) {
    return t.id !== excludeId && t.text.toLowerCase() === normalized;
  });
}

function renderTasks() {
  taskListEl.innerHTML = "";

  if (tasks.length === 0) {
    todoEmptyEl.classList.remove("hidden");
    return;
  }

  todoEmptyEl.classList.add("hidden");

  tasks.forEach(function (task) {
    var li = document.createElement("li");
    li.className = "task-item" + (task.completed ? " completed" : "");
    li.dataset.id = task.id;

    /* Checkbox */
    var checkbox = document.createElement("input");
    checkbox.type      = "checkbox";
    checkbox.className = "task-checkbox";
    checkbox.checked   = task.completed;
    checkbox.setAttribute("aria-label", "Mark \"" + task.text + "\" as " + (task.completed ? "incomplete" : "complete"));
    checkbox.addEventListener("change", function () {
      toggleTask(task.id);
    });

    /* Text span */
    var textSpan = document.createElement("span");
    textSpan.className   = "task-text";
    textSpan.textContent = task.text;

    /* Actions wrapper */
    var actions = document.createElement("div");
    actions.className = "task-actions";

    /* Edit button */
    var editBtn = document.createElement("button");
    editBtn.className = "task-btn-edit";
    editBtn.textContent = "✏️";
    editBtn.setAttribute("aria-label", "Edit task: " + task.text);
    editBtn.addEventListener("click", function () {
      startEditTask(task.id, li, textSpan, actions, checkbox);
    });

    /* Delete button */
    var delBtn = document.createElement("button");
    delBtn.className = "task-btn-delete";
    delBtn.textContent = "🗑️";
    delBtn.setAttribute("aria-label", "Delete task: " + task.text);
    delBtn.addEventListener("click", function () {
      deleteTask(task.id);
    });

    actions.appendChild(editBtn);
    actions.appendChild(delBtn);

    li.appendChild(checkbox);
    li.appendChild(textSpan);
    li.appendChild(actions);

    taskListEl.appendChild(li);
  });
}

function addTask() {
  var text = todoInputEl.value.trim();

  if (!text) {
    showTodoError("Task name cannot be empty.");
    todoInputEl.focus();
    return;
  }

  if (isDuplicateTask(text, null)) {
    showTodoError("\"" + text + "\" already exists in your task list.");
    todoInputEl.focus();
    return;
  }

  clearTodoError();
  tasks.push({ id: genId(), text: text, completed: false });
  saveTasks();
  renderTasks();
  todoInputEl.value = "";
  todoInputEl.focus();
}

function toggleTask(id) {
  tasks = tasks.map(function (t) {
    if (t.id === id) return { id: t.id, text: t.text, completed: !t.completed };
    return t;
  });
  saveTasks();
  renderTasks();
}

function deleteTask(id) {
  tasks = tasks.filter(function (t) { return t.id !== id; });
  saveTasks();
  renderTasks();
}

function startEditTask(id, li, textSpan, actionsDiv, checkbox) {
  /* Replace the text span + actions with an inline edit row */
  var task = tasks.find(function (t) { return t.id === id; });
  if (!task) return;

  /* Hide original elements */
  textSpan.classList.add("hidden");
  actionsDiv.classList.add("hidden");

  /* Build edit row */
  var editRow = document.createElement("div");
  editRow.className = "task-edit-row";

  var editInput = document.createElement("input");
  editInput.type      = "text";
  editInput.className = "task-edit-input";
  editInput.value     = task.text;
  editInput.maxLength = 120;
  editInput.setAttribute("aria-label", "Edit task text");

  var saveBtn = document.createElement("button");
  saveBtn.className   = "btn btn-primary btn-sm";
  saveBtn.textContent = "Save";

  var cancelBtn = document.createElement("button");
  cancelBtn.className   = "btn btn-secondary btn-sm";
  cancelBtn.textContent = "Cancel";

  /* Inline error for edit */
  var editError = document.createElement("p");
  editError.className = "error-msg hidden";
  editError.style.width = "100%";
  editError.style.marginTop = "4px";

  function doSave() {
    var newText = editInput.value.trim();

    if (!newText) {
      editError.textContent = "Task name cannot be empty.";
      editError.classList.remove("hidden");
      editInput.focus();
      return;
    }

    if (isDuplicateTask(newText, id)) {
      editError.textContent = "\"" + newText + "\" already exists in your task list.";
      editError.classList.remove("hidden");
      editInput.focus();
      return;
    }

    tasks = tasks.map(function (t) {
      if (t.id === id) return { id: t.id, text: newText, completed: t.completed };
      return t;
    });
    saveTasks();
    renderTasks();
  }

  function doCancel() {
    editRow.remove();
    textSpan.classList.remove("hidden");
    actionsDiv.classList.remove("hidden");
  }

  saveBtn.addEventListener("click", doSave);
  cancelBtn.addEventListener("click", doCancel);

  editInput.addEventListener("keydown", function (e) {
    if (e.key === "Enter")  doSave();
    if (e.key === "Escape") doCancel();
  });

  editInput.addEventListener("input", function () {
    editError.classList.add("hidden");
  });

  editRow.appendChild(editInput);
  editRow.appendChild(saveBtn);
  editRow.appendChild(cancelBtn);
  editRow.appendChild(editError);

  /* Disable checkbox during edit */
  checkbox.disabled = true;

  li.appendChild(editRow);
  editInput.focus();
  editInput.select();
}

function initTodoList() {
  todoInputEl = document.getElementById("todo-input");
  todoAddBtn  = document.getElementById("todo-add-btn");
  todoErrorEl = document.getElementById("todo-error");
  taskListEl  = document.getElementById("task-list");
  todoEmptyEl = document.getElementById("todo-empty");

  /* Load from LocalStorage */
  tasks = lsGet(LS_TASKS, []);

  renderTasks();

  todoAddBtn.addEventListener("click", addTask);

  todoInputEl.addEventListener("keydown", function (e) {
    if (e.key === "Enter") addTask();
  });

  todoInputEl.addEventListener("input", clearTodoError);
}

/* =====================================================
   6. QUICK LINKS
   ===================================================== */

var linkNameInputEl = null;
var linkUrlInputEl  = null;
var linkAddBtn      = null;
var linkErrorEl     = null;
var linksGridEl     = null;
var linksEmptyEl    = null;

var links = []; /* [{ id, name, url }] */

function saveLinks() {
  lsSet(LS_LINKS, links);
}

function showLinkError(msg) {
  linkErrorEl.textContent = msg;
  linkErrorEl.classList.remove("hidden");
}

function clearLinkError() {
  linkErrorEl.classList.add("hidden");
  linkErrorEl.textContent = "";
}

/** Ensure a URL has a protocol; default to https:// if none present. */
function normalizeUrl(url) {
  url = url.trim();
  if (url && !/^https?:\/\//i.test(url)) {
    url = "https://" + url;
  }
  return url;
}

function renderLinks() {
  linksGridEl.innerHTML = "";

  if (links.length === 0) {
    linksEmptyEl.classList.remove("hidden");
    return;
  }

  linksEmptyEl.classList.add("hidden");

  links.forEach(function (link) {
    var anchor = document.createElement("a");
    anchor.href      = link.url;
    anchor.target    = "_blank";
    anchor.rel       = "noopener noreferrer";
    anchor.className = "link-card";

    /* Link icon + name */
    var nameSpan = document.createElement("span");
    nameSpan.textContent = "🔗 " + link.name;

    /* Delete button (stops event from following the link) */
    var delBtn = document.createElement("button");
    delBtn.className = "link-delete-btn";
    delBtn.textContent = "✕";
    delBtn.setAttribute("aria-label", "Remove link: " + link.name);
    delBtn.addEventListener("click", function (e) {
      e.preventDefault(); /* don't navigate */
      e.stopPropagation();
      deleteLink(link.id);
    });

    anchor.appendChild(nameSpan);
    anchor.appendChild(delBtn);
    linksGridEl.appendChild(anchor);
  });
}

function addLink() {
  var name = linkNameInputEl.value.trim();
  var url  = normalizeUrl(linkUrlInputEl.value);

  if (!name) {
    showLinkError("Please enter a website name.");
    linkNameInputEl.focus();
    return;
  }

  if (!url) {
    showLinkError("Please enter a URL.");
    linkUrlInputEl.focus();
    return;
  }

  /* Basic URL format check */
  try {
    new URL(url);
  } catch (_) {
    showLinkError("Please enter a valid URL (e.g. https://example.com).");
    linkUrlInputEl.focus();
    return;
  }

  clearLinkError();
  links.push({ id: genId(), name: name, url: url });
  saveLinks();
  renderLinks();
  linkNameInputEl.value = "";
  linkUrlInputEl.value  = "";
  linkNameInputEl.focus();
}

function deleteLink(id) {
  links = links.filter(function (l) { return l.id !== id; });
  saveLinks();
  renderLinks();
}

function initQuickLinks() {
  linkNameInputEl = document.getElementById("link-name-input");
  linkUrlInputEl  = document.getElementById("link-url-input");
  linkAddBtn      = document.getElementById("link-add-btn");
  linkErrorEl     = document.getElementById("link-error");
  linksGridEl     = document.getElementById("links-grid");
  linksEmptyEl    = document.getElementById("links-empty");

  /* Load from LocalStorage */
  links = lsGet(LS_LINKS, []);

  renderLinks();

  linkAddBtn.addEventListener("click", addLink);

  /* Allow pressing Enter in URL field to trigger add */
  linkUrlInputEl.addEventListener("keydown", function (e) {
    if (e.key === "Enter") addLink();
  });

  linkNameInputEl.addEventListener("input", clearLinkError);
  linkUrlInputEl.addEventListener("input", clearLinkError);
}

/* =====================================================
   7. BOOTSTRAP
   ===================================================== */

document.addEventListener("DOMContentLoaded", function () {
  initTheme();
  initGreeting();
  initTimer();
  initTodoList();
  initQuickLinks();
});
