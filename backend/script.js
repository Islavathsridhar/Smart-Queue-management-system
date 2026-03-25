const API = "http://localhost:5000";

/* LOGIN */
async function login() {
  const email = document.getElementById("email").value;
  const password = document.getElementById("password").value;

  const res = await fetch(API + "/login", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ email, password }),
  });

  const data = await res.json();

  if (data.role === "admin") {
    window.location.href = "admin.html";
  } else if (data.role === "user") {
    window.location.href = "user.html";
  } else {
    alert("Login failed");
  }
}

/* REGISTER */
async function registerUser() {
  const name = document.getElementById("name").value;
  const email = document.getElementById("email").value;
  const password = document.getElementById("password").value;

  await fetch(API + "/register", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ name, email, password }),
  });

  alert("Registered successfully");
  window.location.href = "login.html";
}

/* USER TOKEN */
async function generateToken() {
  const res = await fetch(API + "/token", { method: "POST" });
  const data = await res.json();
  document.getElementById("token").innerText = data.token;
}

/* ADMIN NEXT TOKEN */
async function nextToken() {
  const res = await fetch(API + "/next");
  const data = await res.json();
  document.getElementById("current").innerText =
    data.currentToken || "Queue empty";
}
