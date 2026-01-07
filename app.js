
(() => {

document.addEventListener("DOMContentLoaded", () => {
  const startBtn = document.querySelector(".view-btn-primary")
  const liveBtn = document.querySelector(".view-btn-secondary")

  if (startBtn) {
    startBtn.addEventListener("click", () => {
      window.location.href = "./Events.html";
    })
  }

  if (liveBtn) {
    liveBtn.addEventListener("click", () => {
      window.location.href = "./Data.html"
    })
  }
})

    
  let btnLogin = document.querySelector("#btn-login");
  let btnSignup = document.querySelector("#btn-signup");

  let modal = document.querySelector("#auth-modal");
  let closeBackdrop = document.querySelector("#auth-close");
  let closeBtn = document.querySelector("#auth-close-btn");

  let tabLogin = document.querySelector("#tab-login");
  let tabSignup = document.querySelector("#tab-signup");

  let formLogin = document.querySelector("#form-login");
  let formSignup = document.querySelector("#form-signup");

  let switchToSignup = document.querySelector("#switch-to-signup");
  let switchToLogin = document.querySelector("#switch-to-login");

  let loginMsg = document.querySelector("#login-msg");
  let signupMsg = document.querySelector("#signup-msg");

  let forgotBtn = document.querySelector("#forgot-btn");

  let authBox = document.querySelector(".auth-box");
  let userBox = null;
  let lastTriggerEl = null;

  // ---------- localStorage helpers ----------
  let safeJSON = (raw, fallback) => {
    try {
      return JSON.parse(raw);
    } catch (e) {
      return fallback;
    }
  };

  let getUsers = () => safeJSON(localStorage.getItem("users") || "[]", []);
  let saveUsers = (users) => localStorage.setItem("users", JSON.stringify(users));

  let getSession = () => safeJSON(localStorage.getItem("sessionUser") || "null", null);
  let setSession = (user) => localStorage.setItem("sessionUser", JSON.stringify(user));
  let clearSession = () => localStorage.removeItem("sessionUser");

  // ---------- small UI helpers ----------
  let clearMsgs = () => {
    if (loginMsg) {
      loginMsg.textContent = "";
      loginMsg.className = "auth-msg";
    }
    if (signupMsg) {
      signupMsg.textContent = "";
      signupMsg.className = "auth-msg";
    }
  };

  let setMsg = (el, text, type) => {
    if (!el) return;
    el.textContent = text;
    if (type === "ok") el.className = "auth-msg ok";
    else el.className = "auth-msg err";
  };

  let ensureUserBox = () => {
    if (!authBox) return;
    if (userBox) return;

    userBox = document.createElement("div");
    userBox.className = "auth-user";
    userBox.style.display = "none";
    userBox.style.alignItems = "center";
    userBox.style.gap = "0.80645vw";

    userBox.innerHTML = `
      <span class="auth-welcome" id="auth-welcome"
        style="color: rgba(255,255,255,0.85); font-size: 0.9409vw; font-weight: 700;">
        Welcome
      </span>
      <button class="auth-btn login" id="btn-logout" type="button">Log out</button>
    `;

    authBox.append(userBox);

    let btnLogout = document.querySelector("#btn-logout");
    if (btnLogout) {
      btnLogout.addEventListener("click", () => {
        clearSession();
        renderSession();
      });
    }
  };

  let renderSession = () => {
    ensureUserBox();

    let session = getSession();
    let welcome = document.querySelector("#auth-welcome");

    if (session && session.name) {
      if (btnLogin) btnLogin.style.display = "none";
      if (btnSignup) btnSignup.style.display = "none";

      if (userBox) userBox.style.display = "inline-flex";
      if (welcome) welcome.textContent = "Welcome, " + session.name;
    } else {
      if (btnLogin) btnLogin.style.display = "inline-flex";
      if (btnSignup) btnSignup.style.display = "inline-flex";

      if (userBox) userBox.style.display = "none";
      if (welcome) welcome.textContent = "Welcome";
    }
  };

  // ---------- Tabs ----------
  let setTab = (which) => {
    clearMsgs();

    if (which === "login") {
      if (tabLogin) tabLogin.classList.add("active");
      if (tabSignup) tabSignup.classList.remove("active");

      if (formLogin) formLogin.style.display = "grid";
      if (formSignup) formSignup.style.display = "none";
    } else {
      if (tabSignup) tabSignup.classList.add("active");
      if (tabLogin) tabLogin.classList.remove("active");

      if (formSignup) formSignup.style.display = "grid";
      if (formLogin) formLogin.style.display = "none";
    }
  };

  // ---------- Modal open/close  ----------
  let openModal = (which, triggerEl) => {
    if (!modal) return;

    lastTriggerEl = triggerEl || document.activeElement;

    modal.classList.add("show");
    modal.setAttribute("aria-hidden", "false");

    if (modal.hasAttribute("inert")) {
      modal.removeAttribute("inert");
    }

    if (which === "signup") setTab("signup");
    else setTab("login");

    setTimeout(() => {
      if (which === "signup") {
        let first = document.querySelector("#signup-name");
        if (first) first.focus();
        else if (closeBtn) closeBtn.focus();
      } else {
        let first = document.querySelector("#login-email");
        if (first) first.focus();
        else if (closeBtn) closeBtn.focus();
      }
    }, 0);
  };

  let closeModal = () => {
    if (!modal) return;

    let active = document.activeElement;
    if (active && modal.contains(active)) {
      active.blur();
    }

    modal.classList.remove("show");
    modal.setAttribute("aria-hidden", "true");

    modal.setAttribute("inert", "");

    clearMsgs();

    let lp = document.querySelector("#login-pass");
    let sp = document.querySelector("#signup-pass");
    let sp2 = document.querySelector("#signup-pass2");
    if (lp) lp.value = "";
    if (sp) sp.value = "";
    if (sp2) sp2.value = "";

    setTimeout(() => {
      if (lastTriggerEl && typeof lastTriggerEl.focus === "function") {
        lastTriggerEl.focus();
      }
      lastTriggerEl = null;
    }, 0);
  };

  // ---------- Events ----------
  if (btnLogin) {
    btnLogin.addEventListener("click", (e) => {
      openModal("login", e.currentTarget);
    });
  }

  if (btnSignup) {
    btnSignup.addEventListener("click", (e) => {
      openModal("signup", e.currentTarget);
    });
  }

  if (closeBackdrop) closeBackdrop.addEventListener("click", closeModal);
  if (closeBtn) closeBtn.addEventListener("click", closeModal);

  document.addEventListener("keydown", (e) => {
    if (e.key === "Escape") {
      if (modal && modal.classList.contains("show")) closeModal();
    }
  });

  if (tabLogin) tabLogin.addEventListener("click", () => setTab("login"));
  if (tabSignup) tabSignup.addEventListener("click", () => setTab("signup"));

  if (switchToSignup) switchToSignup.addEventListener("click", () => setTab("signup"));
  if (switchToLogin) switchToLogin.addEventListener("click", () => setTab("login"));

  // show/hide password
  let eyes = document.querySelectorAll(".eye");
  eyes.forEach((btn) => {
    btn.addEventListener("click", () => {
      let targetId = btn.getAttribute("data-toggle");
      if (!targetId) return;

      let input = document.querySelector("#" + targetId);
      if (!input) return;

      if (input.type === "password") input.type = "text";
      else input.type = "password";
    });
  });

  if (forgotBtn) {
    forgotBtn.addEventListener("click", () => {
      setMsg(loginMsg, "Demo: connect a backend for password reset.", "err");
    });
  }

  // ---------- Signup submit ----------
  if (formSignup) {
    formSignup.addEventListener("submit", (e) => {
      e.preventDefault();
      clearMsgs();

      let nameEl = document.querySelector("#signup-name");
      let emailEl = document.querySelector("#signup-email");
      let passEl = document.querySelector("#signup-pass");
      let pass2El = document.querySelector("#signup-pass2");
      let agreeEl = document.querySelector("#agree");

      let name = nameEl ? nameEl.value.trim() : "";
      let email = emailEl ? emailEl.value.trim().toLowerCase() : "";
      let pass = passEl ? passEl.value : "";
      let pass2 = pass2El ? pass2El.value : "";
      let agree = agreeEl ? agreeEl.checked : false;

      if (!name || !email || !pass || !pass2) {
        setMsg(signupMsg, "Please fill all fields.", "err");
        return;
      }

      if (!agree) {
        setMsg(signupMsg, "Please accept the terms.", "err");
        return;
      }

      if (pass.length < 6) {
        setMsg(signupMsg, "Password must be at least 6 characters.", "err");
        return;
      }

      if (pass !== pass2) {
        setMsg(signupMsg, "Passwords do not match.", "err");
        return;
      }

      let users = getUsers();
      let exists = false;

      for (let i = 0; i < users.length; i++) {
        if (users[i].email === email) {
          exists = true;
          break;
        }
      }

      if (exists) {
        setMsg(signupMsg, "This email is already registered.", "err");
        return;
      }

      users.push({ name: name, email: email, pass: pass });
      saveUsers(users);

      setMsg(signupMsg, "Account created! Logging you in…", "ok");

      setTimeout(() => {
        setSession({ name: name, email: email });
        renderSession();
        closeModal();
      }, 250);
    });
  }

  // ---------- Login submit ----------
  if (formLogin) {
    formLogin.addEventListener("submit", (e) => {
      e.preventDefault();
      clearMsgs();

      let emailEl = document.querySelector("#login-email");
      let passEl = document.querySelector("#login-pass");

      let email = emailEl ? emailEl.value.trim().toLowerCase() : "";
      let pass = passEl ? passEl.value : "";

      let users = getUsers();
      let found = null;

      for (let i = 0; i < users.length; i++) {
        if (users[i].email === email && users[i].pass === pass) {
          found = users[i];
          break;
        }
      }

      if (!found) {
        setMsg(loginMsg, "Wrong email or password.", "err");
        return;
      }

      setMsg(loginMsg, "Logged in successfully!", "ok");

      setTimeout(() => {
        setSession({ name: found.name, email: found.email });
        renderSession();
        closeModal();
      }, 150);
    });
  }

  // ---------- Init ----------
  renderSession();
})();
