import { getSupabaseClient, isSupabaseConfigured } from "./supabase-client.js";

const signinTab = document.querySelector("#signin-tab");
const signupTab = document.querySelector("#signup-tab");
const signinPanel = document.querySelector("#signin-panel");
const signupPanel = document.querySelector("#signup-panel");
const toast = document.querySelector("#account-toast");
const signinFeedback = document.querySelector("#signin-feedback");
const signupFeedback = document.querySelector("#signup-feedback");
const signupForm = document.querySelector("#signup-form");
const signupSteps = [...document.querySelectorAll(".signup-step")];
let signupStep = 1;
let supabase;
let pendingPhone;
let toastTimeout;

function showToast(message) {
  toast.textContent = message;
  toast.hidden = false;
  window.clearTimeout(toastTimeout);
  toastTimeout = window.setTimeout(() => {
    toast.hidden = true;
  }, 5000);
}

function showFeedback(element, message, isError = false) {
  element.textContent = message;
  element.dataset.kind = isError ? "error" : "success";
}

async function getClient() {
  if (!isSupabaseConfigured()) {
    throw new Error("Authentication is not configured yet. Add the Supabase project URL and publishable key to supabase-config.js.");
  }
  if (!supabase) supabase = await getSupabaseClient();
  return supabase;
}

function selectTab(tab) {
  const isSignup = tab === "signup";
  signinTab.classList.toggle("active", !isSignup);
  signupTab.classList.toggle("active", isSignup);
  signinTab.setAttribute("aria-selected", String(!isSignup));
  signupTab.setAttribute("aria-selected", String(isSignup));
  signinPanel.hidden = isSignup;
  signupPanel.hidden = !isSignup;
  signinFeedback.textContent = "";
  signupFeedback.textContent = "";
}

function redirectAfterSignIn() {
  const next = new URLSearchParams(window.location.search).get("next");
  window.location.assign(next === "admin" ? "admin.html" : "index.html");
}

function errorMessage(error) {
  const message = error.message || "Something went wrong. Please try again.";
  if (/invalid login credentials/i.test(message)) return "That email or password doesn't match our records.";
  if (/user already registered/i.test(message)) return "This email already has an account. Sign in instead.";
  if (/password.*(weak|short|least)/i.test(message)) return "Choose a password with at least 8 characters.";
  if (/rate limit|too many requests/i.test(message)) return "Too many attempts. Please wait a little before trying again.";
  return message;
}

function validateFields(fields) {
  for (const field of fields) {
    field.setCustomValidity("");
    if (!field.checkValidity()) {
      field.reportValidity();
      field.focus();
      return false;
    }
  }
  return true;
}

function showSignupStep(step) {
  signupStep = step;
  signupSteps.forEach((panel) => {
    panel.hidden = Number(panel.dataset.step) !== step;
  });
  document.querySelector("#signup-step-label").textContent = [
    "01 / 03   YOUR DETAILS",
    "02 / 03   ACCOUNT SECURITY",
    "03 / 03   YOUR PREFERENCES",
  ][step - 1];
  document.querySelector("#signup-progress-fill").style.width = `${(step / signupSteps.length) * 100}%`;
  document.querySelector("#signup-back").hidden = step === 1;
  document.querySelector("#signup-next").hidden = step === signupSteps.length;
  document.querySelector("#signup-submit").hidden = step !== signupSteps.length;
  signupFeedback.textContent = "";
}

function validateSignupStep() {
  const panel = signupSteps[signupStep - 1];
  const fields = [...panel.querySelectorAll("input")];
  if (signupStep === 1) {
    if (!validateFields(fields)) return false;
    for (const name of ["firstName", "lastName"]) {
      const field = signupForm.elements[name];
      if (field.value.trim().length < 2) {
        field.setCustomValidity("Enter at least 2 non-space characters.");
        field.reportValidity();
        field.focus();
        return false;
      }
    }
    return true;
  }
  if (signupStep === 2) {
    const password = signupForm.elements.password;
    const confirmPassword = signupForm.elements.confirmPassword;
    if (!validateFields([password, confirmPassword])) return false;
    if (password.value.length < 8) {
      password.setCustomValidity("Use at least 8 characters.");
      password.reportValidity();
      password.focus();
      return false;
    }
    if (password.value !== confirmPassword.value) {
      confirmPassword.setCustomValidity("Passwords do not match.");
      confirmPassword.reportValidity();
      confirmPassword.focus();
      return false;
    }
    return true;
  }
  return validateFields(fields);
}

document.querySelector("#signup-next").addEventListener("click", () => {
  if (validateSignupStep()) showSignupStep(signupStep + 1);
});
document.querySelector("#signup-back").addEventListener("click", () => {
  if (signupStep > 1) showSignupStep(signupStep - 1);
});

signinTab.addEventListener("click", () => selectTab("signin"));
signupTab.addEventListener("click", () => selectTab("signup"));

document.querySelectorAll("[data-provider]").forEach((button) => {
  button.addEventListener("click", async () => {
    try {
      const client = await getClient();
      const callback = new URL(
        new URLSearchParams(window.location.search).get("next") === "admin" ? "admin.html" : "index.html",
        window.location.href,
      ).href;
      const { error } = await client.auth.signInWithOAuth({
        provider: button.dataset.provider.toLowerCase(),
        options: { redirectTo: callback },
      });
      if (error) throw error;
    } catch (error) {
      showToast(errorMessage(error));
    }
  });
});

document.querySelector("#signin-form").addEventListener("submit", async (event) => {
  event.preventDefault();
  const form = event.currentTarget;
  if (!validateFields([...form.querySelectorAll("input")])) return;
  const submit = form.querySelector('[type="submit"]');
  submit.disabled = true;
  try {
    const client = await getClient();
    const { error } = await client.auth.signInWithPassword({
      email: form.elements.email.value.trim(),
      password: form.elements.password.value,
    });
    if (error) throw error;
    redirectAfterSignIn();
  } catch (error) {
    showFeedback(signinFeedback, errorMessage(error), true);
  } finally {
    submit.disabled = false;
  }
});

document.querySelector("#phone-option").addEventListener("click", () => {
  const panel = document.querySelector("#phone-panel");
  panel.hidden = !panel.hidden;
  if (!panel.hidden) panel.querySelector('[name="phone"]').focus();
});

document.querySelector("#phone-form").addEventListener("submit", async (event) => {
  event.preventDefault();
  const form = event.currentTarget;
  const phone = form.elements.phone;
  if (!validateFields([phone])) return;
  if (!/^\+[1-9]\d{6,14}$/.test(phone.value.trim())) {
    phone.setCustomValidity("Enter the full number with country code, e.g. +15551234567.");
    phone.reportValidity();
    phone.focus();
    return;
  }
  try {
    const client = await getClient();
    const { error } = await client.auth.signInWithOtp({
      phone: phone.value.trim(),
      options: { shouldCreateUser: false },
    });
    if (error) throw error;
    pendingPhone = phone.value.trim();
    form.hidden = true;
    document.querySelector("#phone-code-form").hidden = false;
    document.querySelector('#phone-code-form [name="token"]').focus();
    showFeedback(signinFeedback, "Code sent. Check your phone and enter the 6-digit code.");
  } catch (error) {
    showFeedback(signinFeedback, errorMessage(error), true);
  }
});

document.querySelector("#phone-code-form").addEventListener("submit", async (event) => {
  event.preventDefault();
  const form = event.currentTarget;
  if (!validateFields([...form.querySelectorAll("input")])) return;
  try {
    const client = await getClient();
    const { error } = await client.auth.verifyOtp({
      phone: pendingPhone,
      token: form.elements.token.value.trim(),
      type: "sms",
    });
    if (error) throw error;
    redirectAfterSignIn();
  } catch (error) {
    showFeedback(signinFeedback, errorMessage(error), true);
  }
});

signupForm.addEventListener("submit", async (event) => {
  event.preventDefault();
  if (signupStep !== 3 || !validateSignupStep()) return;
  const form = signupForm;
  if (form.elements.password.value.length < 8) {
    showSignupStep(2);
    const password = form.elements.password;
    password.setCustomValidity("Use at least 8 characters.");
    password.reportValidity();
    password.focus();
    return;
  }
  const submit = document.querySelector("#signup-submit");
  submit.disabled = true;
  try {
    const client = await getClient();
    const { data, error } = await client.auth.signUp({
      email: form.elements.email.value.trim(),
      password: form.elements.password.value,
      options: {
        data: {
          first_name: form.elements.firstName.value.trim(),
          last_name: form.elements.lastName.value.trim(),
          phone: form.elements.phone.value.trim() || null,
          terms_accepted_at: new Date().toISOString(),
          marketing_opt_in: form.elements.marketing.checked,
        },
        emailRedirectTo: new URL("index.html", window.location.href).href,
      },
    });
    if (error) throw error;
    if (data.session) {
      redirectAfterSignIn();
      return;
    }
    showFeedback(signupFeedback, "Check your email to confirm your account, then sign in.");
    form.reset();
    showSignupStep(1);
  } catch (error) {
    showFeedback(signupFeedback, errorMessage(error), true);
  } finally {
    submit.disabled = false;
  }
});

document.querySelector("#forgot-password").addEventListener("click", async () => {
  const email = document.querySelector('#signin-form [name="email"]').value.trim();
  if (!email) {
    showFeedback(signinFeedback, "Enter your email address first so we know where to send the reset link.", true);
    document.querySelector('#signin-form [name="email"]').focus();
    return;
  }
  try {
    const client = await getClient();
    const { error } = await client.auth.resetPasswordForEmail(email, {
      redirectTo: new URL("account.html?recovery=1", window.location.href).href,
    });
    if (error) throw error;
    showFeedback(signinFeedback, "If an account exists for that email, a password reset link is on its way.");
  } catch (error) {
    showFeedback(signinFeedback, errorMessage(error), true);
  }
});

document.querySelector("#recovery-form").addEventListener("submit", async (event) => {
  event.preventDefault();
  const form = event.currentTarget;
  const password = form.elements.password;
  const confirmPassword = form.elements.confirmPassword;
  if (!validateFields([password, confirmPassword])) return;
  if (password.value.length < 8) {
    password.setCustomValidity("Use at least 8 characters.");
    password.reportValidity();
    password.focus();
    return;
  }
  if (password.value !== confirmPassword.value) {
    confirmPassword.setCustomValidity("Passwords do not match.");
    confirmPassword.reportValidity();
    confirmPassword.focus();
    return;
  }
  try {
    const client = await getClient();
    const { error } = await client.auth.updateUser({ password: password.value });
    if (error) throw error;
    document.querySelector("#recovery-panel").hidden = true;
    showFeedback(signinFeedback, "Password updated. You can now sign in with your new password.");
  } catch (error) {
    showFeedback(signinFeedback, errorMessage(error), true);
  }
});

document.querySelectorAll("[data-policy]").forEach((link) => {
  link.addEventListener("click", (event) => {
    event.preventDefault();
    showToast(`${link.dataset.policy} content needs to be published before customer registration is enabled.`);
  });
});

document.querySelectorAll(".password-toggle").forEach((button) => {
  button.addEventListener("click", () => {
    const input = button.parentElement.querySelector("input");
    const reveal = input.type === "password";
    input.type = reveal ? "text" : "password";
    button.textContent = reveal ? "Hide" : "Show";
    button.setAttribute("aria-label", reveal ? "Hide password" : "Show password");
    button.setAttribute("aria-pressed", String(reveal));
  });
});

document.querySelector("#recovery-form").hidden = new URLSearchParams(window.location.search).get("recovery") !== "1";
showSignupStep(1);
if (isSupabaseConfigured()) {
  getSupabaseClient().then((client) => {
    client.auth.onAuthStateChange((event) => {
      if (event === "PASSWORD_RECOVERY") {
        document.querySelector("#recovery-panel").hidden = false;
        selectTab("signin");
        document.querySelector("#recovery-form").elements.password.focus();
      }
    });
  }).catch((error) => showToast(errorMessage(error)));
}
