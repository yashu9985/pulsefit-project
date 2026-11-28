const AUTH_URL = "http://localhost:8081";
const loginForm = document.getElementById("loginForm");
const loginMessage = document.getElementById("loginMessage");

document.getElementById("currentYear").textContent = String(new Date().getFullYear());

const rememberedUsername = localStorage.getItem("pulsefitUsername");
if (rememberedUsername) {
  document.getElementById("username").value = rememberedUsername;
  document.getElementById("rememberMe").checked = true;
}

loginForm.addEventListener("submit", async (event) => {
  event.preventDefault();
  const button = loginForm.querySelector("button[type='submit']");
  const username = document.getElementById("username").value.trim();
  const password = document.getElementById("password").value;
  button.disabled = true;
  button.querySelector("span").textContent = "Signing in…";
  loginMessage.className = "form-message";
  loginMessage.textContent = "Connecting to PulseFit…";

  try {
    const response = await fetch(`${AUTH_URL}/login`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ username, password })
    });
    const contentType = response.headers.get("content-type") || "";
    const payload = contentType.includes("application/json") ? await response.json() : await response.text();

    if (!response.ok) {
      const message = payload && typeof payload === "object" ? payload.error || payload.message : payload;
      throw new Error(message || `Sign in failed (${response.status})`);
    }

    if (!payload || typeof payload.token !== "string" || payload.token.length === 0) {
      throw new Error("The authentication service did not return a token.");
    }

    sessionStorage.setItem("pulsefitToken", payload.token);
    sessionStorage.setItem("pulsefitUsername", username);
    if (document.getElementById("rememberMe").checked) {
      localStorage.setItem("pulsefitUsername", username);
    } else {
      localStorage.removeItem("pulsefitUsername");
    }
    window.location.assign("dashboard.html");
  } catch (error) {
    loginMessage.className = "form-message error";
    loginMessage.textContent = `Unable to sign in: ${error.message}`;
  } finally {
    button.disabled = false;
    button.querySelector("span").textContent = "Sign in";
  }
});
