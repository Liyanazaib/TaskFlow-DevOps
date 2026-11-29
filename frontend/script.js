
const AUTH_API = "http://auth.taskflow.local:8080";
const TASK_API = "http://task.taskflow.local:8080";
const NOTIFICATION_API = "http://notification.taskflow.local:8080";

const authPage = document.getElementById("auth-page");
const dashboard = document.getElementById("dashboard");
const loginForm = document.getElementById("login-form");
const loginMessage = document.getElementById("message");
const taskMessage = document.getElementById("task-message");

let tasks = [];

// Common API request helper
async function apiRequest(url, options = {}) {
    const response = await fetch(url, {
        ...options,
        headers: {
            "Content-Type": "application/json",
            "Authorization": `Bearer ${sessionStorage.getItem("access_token")}`,
            ...options.headers
        }
    });

    const data = await response.json().catch(() => ({}));

    if (!response.ok) {
        throw new Error(data.detail || "Request failed");
    }

    return data;
}

// LOGIN
loginForm.addEventListener("submit", async (event) => {
    event.preventDefault();

    const email = document.getElementById("email").value;
    const password = document.getElementById("password").value;
    const button = document.getElementById("login-btn");

    button.disabled = true;
    button.textContent = "Logging in...";
    loginMessage.textContent = "";

    try {
        const response = await fetch(`${AUTH_API}/login`, {
            method: "POST",
            headers: {
                "Content-Type": "application/json"
            },
            body: JSON.stringify({ email, password })
        });

        const data = await response.json();

        if (!response.ok) {
            throw new Error(data.detail || "Login failed");
        }

        sessionStorage.setItem("access_token", data.access_token);

        showDashboard();

    } catch (error) {
        loginMessage.textContent = error.message;
        loginMessage.style.color = "#ff7777";
    } finally {
        button.disabled = false;
        button.textContent = "Login";
    }
});

// SHOW DASHBOARD
async function showDashboard() {
    authPage.hidden = true;
    dashboard.hidden = false;

    await Promise.all([
        loadTasks(),
        loadNotifications()
    ]);
}
// LOAD TASKS
async function loadTasks() {
    taskMessage.textContent = "Loading tasks...";

    try {
        const data = await apiRequest(`${TASK_API}/tasks`);

        tasks = Array.isArray(data)
            ? data
            : (data.tasks || data.items || []);

        renderTasks();

        taskMessage.textContent = tasks.length
            ? ""
            : "No tasks yet. Add your first task!";

    } catch (error) {
        taskMessage.textContent = error.message;
        taskMessage.style.color = "#ff7777";
    }
}

// DISPLAY TASKS

function renderTasks() {
    const list = document.getElementById("task-list");
    list.replaceChildren();

    tasks.forEach(task => {
        const item = document.createElement("div");
        item.className = "task-item";

        // Task details
        const details = document.createElement("div");

        const title = document.createElement("h3");
        title.textContent = task.title;

        const description = document.createElement("p");
        description.textContent = task.description || "";

        const status = document.createElement("div");
        status.className = "task-status";
        status.textContent = task.is_completed
            ? "Completed"
            : "Pending";

        details.append(title, description, status);

        // Complete / Pending button
        const completeButton = document.createElement("button");
        completeButton.className = "complete-btn";
        completeButton.textContent = task.is_completed
            ? "Mark Pending"
            : "Complete";

        completeButton.addEventListener("click", () => {
            toggleTaskStatus(task.id);
        });

        // Delete button
        const deleteButton = document.createElement("button");
        deleteButton.className = "delete-btn";
        deleteButton.textContent = "Delete";

        deleteButton.addEventListener("click", () => {
            deleteTask(task.id);
        });

        // Button container
        const actions = document.createElement("div");
        actions.className = "task-actions";

        actions.append(completeButton, deleteButton);

        item.append(details, actions);
        list.appendChild(item);
    });

    // Update statistics
    const completed = tasks.filter(
        task => task.is_completed
    ).length;

    document.getElementById("total-count").textContent = tasks.length;
    document.getElementById("completed-count").textContent = completed;
    document.getElementById("pending-count").textContent =
        tasks.length - completed;
}

async function toggleTaskStatus(taskId) {
    try {
        await apiRequest(
            `${TASK_API}/tasks/${taskId}/complete`,
            { method: "PATCH" }
        );

        await loadTasks();

    } catch (error) {
        taskMessage.textContent = error.message;
        taskMessage.style.color = "#ff7777";
    }
}


// ADD TASK
document.getElementById("task-form").addEventListener("submit",
    async (event) => {
        event.preventDefault();

        const title = document.getElementById("task-title").value.trim();
        const description =
            document.getElementById("task-description").value.trim();

        const button = document.getElementById("add-task-btn");
        button.disabled = true;

        try {
            await apiRequest(`${TASK_API}/tasks`, {
                method: "POST",
                body: JSON.stringify({ title, description })
            });

            document.getElementById("task-form").reset();
            taskMessage.textContent = "Task added successfully!";
            taskMessage.style.color = "#65d98b";

            await loadTasks();

        } catch (error) {
            taskMessage.textContent = error.message;
            taskMessage.style.color = "#ff7777";
        } finally {
            button.disabled = false;
        }
    }
);

// DELETE TASK
async function deleteTask(taskId) {
    if (!confirm("Are you sure you want to delete this task?")) {
        return;
    }

    try {
        await apiRequest(`${TASK_API}/tasks/${taskId}`, {
            method: "DELETE"
        });

        taskMessage.textContent = "Task deleted successfully!";
        taskMessage.style.color = "#65d98b";

        await loadTasks();

    } catch (error) {
        taskMessage.textContent = error.message;
        taskMessage.style.color = "#ff7777";
    }
}

// REFRESH TASKS
document.getElementById("refresh-btn").addEventListener("click", loadTasks);

// LOGOUT
document.getElementById("logout-btn").addEventListener("click", () => {
    sessionStorage.removeItem("access_token");
    tasks = [];

    dashboard.hidden = true;
    authPage.hidden = false;
    loginForm.reset();
    loginMessage.textContent = "";
});

// RESTORE SESSION AFTER PAGE REFRESH
if (sessionStorage.getItem("access_token")) {
    showDashboard();
}



// SWITCH BETWEEN LOGIN AND SIGNUP

const signupForm = document.getElementById("signup-form");
const signupPrompt = document.getElementById("signup-prompt");
const signupMessage = document.getElementById("signup-message");

document.getElementById("show-signup").addEventListener("click", (event) => {
    event.preventDefault();

    loginForm.hidden = true;
    signupPrompt.hidden = true;
    signupForm.hidden = false;

    loginMessage.textContent = "";
    signupMessage.textContent = "";
});

document.getElementById("show-login").addEventListener("click", (event) => {
    event.preventDefault();

    signupForm.hidden = true;
    loginForm.hidden = false;
    signupPrompt.hidden = false;

    signupMessage.textContent = "";
    loginMessage.textContent = "";
});

// SIGNUP API INTEGRATION

signupForm.addEventListener("submit", async (event) => {
    event.preventDefault();

    const username =
        document.getElementById("signup-username").value.trim();

    const email =
        document.getElementById("signup-email").value.trim();

    const password =
        document.getElementById("signup-password").value;

    const button = document.getElementById("signup-btn");

    button.disabled = true;
    button.textContent = "Creating account...";
    signupMessage.textContent = "";

    try {
        const response = await fetch(`${AUTH_API}/signup`, {
            method: "POST",
            headers: {
                "Content-Type": "application/json"
            },
            body: JSON.stringify({
                username,
                email,
                password
            })
        });

        const data = await response.json().catch(() => ({}));

        if (!response.ok) {
            throw new Error(data.detail || "Registration failed");
        }

        signupMessage.style.color = "#65d98b";
        signupMessage.textContent =
            "Account created successfully! Please login.";

        // Prepare login form with registered email
        document.getElementById("email").value = email;

        signupForm.reset();

        // Return to login form
        signupForm.hidden = true;
        loginForm.hidden = false;
        signupPrompt.hidden = false;

        loginMessage.style.color = "#65d98b";
        loginMessage.textContent =
            "Account created! Enter your password to login.";

    } catch (error) {
        signupMessage.style.color = "#ff7777";
        signupMessage.textContent = error.message;

    } finally {
        button.disabled = false;
        button.textContent = "Create Account";
    }
});


// =====================================
// NOTIFICATION SERVICE INTEGRATION
// =====================================

// LOAD NOTIFICATIONS
async function loadNotifications() {
    const list = document.getElementById("notification-list");
    const message = document.getElementById("notification-message");

    message.textContent = "Loading notifications...";
    list.replaceChildren();

    try {
        const data = await apiRequest(
            `${NOTIFICATION_API}/notifications`
        );

        let notifications = data;

        // Handle common API response formats
        if (!Array.isArray(notifications)) {
            if (Array.isArray(data.notifications)) {
                notifications = data.notifications;
            } else if (Array.isArray(data.items)) {
                notifications = data.items;
            } else {
                throw new Error(
                    "Notification API did not return a list."
                );
            }
        }

        renderNotifications(notifications);

        message.textContent = notifications.length
            ? ""
            : "No notifications yet.";

    } catch (error) {
        message.textContent = error.message;
        message.style.color = "#ff7777";
    }
}


// DISPLAY NOTIFICATIONS
function renderNotifications(notifications) {
    const list = document.getElementById("notification-list");
    list.replaceChildren();

    notifications.forEach(notification => {
        const id = notification.id ?? notification.notification_id;
        const isRead = notification.is_read === true;

        const item = document.createElement("div");
        item.className = isRead
            ? "notification-item read"
            : "notification-item";

        const details = document.createElement("div");

        const text = document.createElement("p");
        text.textContent = notification.message || "Notification";

        const status = document.createElement("small");
        status.textContent = isRead ? "Read" : "Unread";

        details.append(text, status);
        item.appendChild(details);

        if (!isRead && id != null) {
            const button = document.createElement("button");
            button.className = "read-btn";
            button.textContent = "Mark as Read";

            button.addEventListener("click", () => {
                markNotificationRead(id);
            });

            item.appendChild(button);
        }

        list.appendChild(item);
    });
}


// CREATE NOTIFICATION
document.getElementById("notification-form")
    .addEventListener("submit", async event => {

        event.preventDefault();

        const input = document.getElementById("notification-input");
        const button = document.getElementById("notification-btn");
        const message = document.getElementById("notification-message");

        const notificationText = input.value.trim();

        if (!notificationText) return;

        button.disabled = true;

        try {
            await apiRequest(`${NOTIFICATION_API}/notifications`, {
                method: "POST",
                body: JSON.stringify({
                    message: notificationText
                })
            });

            input.value = "";

            message.style.color = "#65d98b";
            message.textContent = "Notification created successfully!";

            await loadNotifications();

        } catch (error) {
            message.style.color = "#ff7777";
            message.textContent = error.message;
        } finally {
            button.disabled = false;
        }
    });


// MARK NOTIFICATION AS READ
async function markNotificationRead(notificationId) {
    const message = document.getElementById("notification-message");

    try {
        await apiRequest(
            `${NOTIFICATION_API}/notifications/${notificationId}/read`,
            {
                method: "PATCH"
            }
        );

        message.style.color = "#65d98b";
        message.textContent = "Notification marked as read.";

        await loadNotifications();

    } catch (error) {
        message.style.color = "#ff7777";
        message.textContent = error.message;
    }
}


// REFRESH NOTIFICATIONS
document.getElementById("refresh-notifications")
    .addEventListener("click", loadNotifications);
