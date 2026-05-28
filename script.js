const STORAGE_KEY = "focusboard.tasks.v1";

const state = {
  view: "day",
  statusFilter: "all",
  tasks: loadTasks()
};

const elements = {
  todayLabel: document.querySelector("#todayLabel"),
  dashboardTitle: document.querySelector("#dashboardTitle"),
  rangeLabel: document.querySelector("#rangeLabel"),
  totalTasks: document.querySelector("#totalTasks"),
  pendingTasks: document.querySelector("#pendingTasks"),
  progressTasks: document.querySelector("#progressTasks"),
  completedTasks: document.querySelector("#completedTasks"),
  taskListTitle: document.querySelector("#taskListTitle"),
  taskListSubtitle: document.querySelector("#taskListSubtitle"),
  taskList: document.querySelector("#taskList"),
  emptyState: document.querySelector("#emptyState"),
  taskTemplate: document.querySelector("#taskTemplate"),
  taskForm: document.querySelector("#taskForm"),
  taskTitle: document.querySelector("#taskTitle"),
  taskDate: document.querySelector("#taskDate"),
  taskTime: document.querySelector("#taskTime"),
  taskStatus: document.querySelector("#taskStatus"),
  taskPriority: document.querySelector("#taskPriority"),
  taskProgress: document.querySelector("#taskProgress"),
  progressValue: document.querySelector("#progressValue"),
  taskNotes: document.querySelector("#taskNotes"),
  statusFilter: document.querySelector("#statusFilter"),
  seedTasksButton: document.querySelector("#seedTasksButton"),
  clearCompletedButton: document.querySelector("#clearCompletedButton")
};

const labels = {
  day: {
    title: "Day Dashboard",
    range: "Today",
    listTitle: "Today's tasks",
    subtitle: "Pending, progress, and completed work for today"
  },
  week: {
    title: "Week Dashboard",
    range: "This week",
    listTitle: "This week's tasks",
    subtitle: "A weekly view of planned and completed work"
  },
  month: {
    title: "Monthly Dashboard",
    range: "This month",
    listTitle: "Monthly tasks",
    subtitle: "Your month-level task progress overview"
  }
};

init();

function init() {
  const today = new Date();
  elements.todayLabel.textContent = formatLongDate(today);
  elements.taskDate.value = toDateInput(today);
  elements.taskTime.value = "09:00";

  document.querySelectorAll(".nav-tab").forEach((button) => {
    button.addEventListener("click", () => {
      state.view = button.dataset.view;
      document.querySelectorAll(".nav-tab").forEach((tab) => tab.classList.toggle("active", tab === button));
      render();
    });
  });

  elements.taskProgress.addEventListener("input", () => {
    elements.progressValue.textContent = `${elements.taskProgress.value}%`;
  });

  elements.taskStatus.addEventListener("change", () => {
    if (elements.taskStatus.value === "completed") {
      elements.taskProgress.value = 100;
    }
    if (elements.taskStatus.value === "pending") {
      elements.taskProgress.value = 0;
    }
    elements.progressValue.textContent = `${elements.taskProgress.value}%`;
  });

  elements.statusFilter.addEventListener("change", () => {
    state.statusFilter = elements.statusFilter.value;
    render();
  });

  elements.taskForm.addEventListener("submit", handleTaskSubmit);
  elements.taskList.addEventListener("click", handleTaskAction);
  elements.seedTasksButton.addEventListener("click", seedSampleTasks);
  elements.clearCompletedButton.addEventListener("click", clearCompletedTasks);

  render();
}

function handleTaskSubmit(event) {
  event.preventDefault();

  const status = elements.taskStatus.value;
  const progress = status === "completed" ? 100 : Number(elements.taskProgress.value);

  state.tasks.push({
    id: crypto.randomUUID(),
    title: elements.taskTitle.value.trim(),
    date: elements.taskDate.value,
    time: elements.taskTime.value,
    status,
    priority: elements.taskPriority.value,
    progress,
    notes: elements.taskNotes.value.trim(),
    createdAt: new Date().toISOString()
  });

  saveTasks();
  elements.taskForm.reset();
  elements.taskDate.value = toDateInput(new Date());
  elements.taskTime.value = "09:00";
  elements.taskProgress.value = 0;
  elements.progressValue.textContent = "0%";
  render();
}

function handleTaskAction(event) {
  const button = event.target.closest("button");
  if (!button) return;

  const taskItem = event.target.closest(".task-item");
  const task = state.tasks.find((item) => item.id === taskItem.dataset.id);
  if (!task) return;

  const action = button.dataset.action;
  if (action === "delete") {
    state.tasks = state.tasks.filter((item) => item.id !== task.id);
  } else {
    task.status = action;
    task.progress = action === "completed" ? 100 : action === "pending" ? Math.min(task.progress, 25) : Math.max(task.progress, 35);
  }

  saveTasks();
  render();
}

function clearCompletedTasks() {
  state.tasks = state.tasks.filter((task) => task.status !== "completed");
  saveTasks();
  render();
}

function seedSampleTasks() {
  const today = new Date();
  const tomorrow = new Date(today);
  tomorrow.setDate(today.getDate() + 1);

  const samples = [
    ["Check project requirements", "08:45", "completed", "high", 100],
    ["Build dashboard layout", "10:00", "progress", "high", 65],
    ["Update task progress", "14:00", "pending", "medium", 10],
    ["Prepare weekly report", "16:30", "pending", "low", 0]
  ];

  samples.forEach(([title, time, status, priority, progress], index) => {
    state.tasks.push({
      id: crypto.randomUUID(),
      title,
      date: index === 3 ? toDateInput(tomorrow) : toDateInput(today),
      time,
      status,
      priority,
      progress,
      notes: index === 1 ? "Keep the dashboard clean and easy to scan." : "",
      createdAt: new Date().toISOString()
    });
  });

  saveTasks();
  render();
}

function render() {
  const currentLabels = labels[state.view];
  const rangeTasks = getRangeTasks();
  const visibleTasks = state.statusFilter === "all"
    ? rangeTasks
    : rangeTasks.filter((task) => task.status === state.statusFilter);

  elements.dashboardTitle.textContent = currentLabels.title;
  elements.rangeLabel.textContent = currentLabels.range;
  elements.taskListTitle.textContent = currentLabels.listTitle;
  elements.taskListSubtitle.textContent = currentLabels.subtitle;

  updateStats(rangeTasks);
  renderTasks(visibleTasks);
}

function updateStats(tasks) {
  elements.totalTasks.textContent = tasks.length;
  elements.pendingTasks.textContent = tasks.filter((task) => task.status === "pending").length;
  elements.progressTasks.textContent = tasks.filter((task) => task.status === "progress").length;
  elements.completedTasks.textContent = tasks.filter((task) => task.status === "completed").length;
}

function renderTasks(tasks) {
  elements.taskList.innerHTML = "";
  elements.emptyState.classList.toggle("hidden", tasks.length > 0);

  tasks
    .slice()
    .sort((a, b) => `${a.date}T${a.time}`.localeCompare(`${b.date}T${b.time}`))
    .forEach((task) => {
      const fragment = elements.taskTemplate.content.cloneNode(true);
      const item = fragment.querySelector(".task-item");
      item.dataset.id = task.id;
      item.classList.add(task.status);

      fragment.querySelector(".task-time").textContent = formatTime(task.time);
      fragment.querySelector("h2").textContent = task.title;
      fragment.querySelector(".task-meta").textContent = `${formatShortDate(task.date)} - ${statusLabel(task.status)}`;

      const priority = fragment.querySelector(".priority-badge");
      priority.textContent = task.priority;
      priority.classList.add(task.priority);

      const notes = fragment.querySelector(".task-notes");
      notes.textContent = task.notes || "No notes added.";

      fragment.querySelector(".progress-line span").style.width = `${task.progress}%`;
      fragment.querySelector(".task-progress strong").textContent = `${task.progress}%`;

      fragment.querySelectorAll(".task-actions button").forEach((button) => {
        button.classList.toggle("active", button.dataset.action === task.status);
      });

      elements.taskList.appendChild(fragment);
    });
}

function getRangeTasks() {
  const today = new Date();
  return state.tasks.filter((task) => {
    const taskDate = parseDate(task.date);
    if (state.view === "day") return isSameDay(taskDate, today);
    if (state.view === "week") return isSameWeek(taskDate, today);
    return isSameMonth(taskDate, today);
  });
}

function loadTasks() {
  try {
    return JSON.parse(localStorage.getItem(STORAGE_KEY)) || [];
  } catch {
    return [];
  }
}

function saveTasks() {
  localStorage.setItem(STORAGE_KEY, JSON.stringify(state.tasks));
}

function toDateInput(date) {
  const copy = new Date(date.getTime() - date.getTimezoneOffset() * 60000);
  return copy.toISOString().slice(0, 10);
}

function parseDate(value) {
  const [year, month, day] = value.split("-").map(Number);
  return new Date(year, month - 1, day);
}

function isSameDay(a, b) {
  return a.getFullYear() === b.getFullYear() && a.getMonth() === b.getMonth() && a.getDate() === b.getDate();
}

function isSameWeek(a, b) {
  const startA = startOfWeek(a);
  const startB = startOfWeek(b);
  return startA.getTime() === startB.getTime();
}

function isSameMonth(a, b) {
  return a.getFullYear() === b.getFullYear() && a.getMonth() === b.getMonth();
}

function startOfWeek(date) {
  const copy = new Date(date);
  const day = copy.getDay();
  const diff = copy.getDate() - day + (day === 0 ? -6 : 1);
  copy.setDate(diff);
  copy.setHours(0, 0, 0, 0);
  return copy;
}

function formatLongDate(date) {
  return new Intl.DateTimeFormat("en", {
    weekday: "long",
    month: "short",
    day: "numeric",
    year: "numeric"
  }).format(date);
}

function formatShortDate(value) {
  return new Intl.DateTimeFormat("en", {
    month: "short",
    day: "numeric"
  }).format(parseDate(value));
}

function formatTime(value) {
  const [hour, minute] = value.split(":").map(Number);
  return new Intl.DateTimeFormat("en", {
    hour: "numeric",
    minute: "2-digit"
  }).format(new Date(2026, 0, 1, hour, minute));
}

function statusLabel(status) {
  return {
    pending: "Pending",
    progress: "In Progress",
    completed: "Completed"
  }[status];
}
