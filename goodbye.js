// North goodbye page: one-tap reasons for uninstalling.
//
// A tap sends the reason straight away, so a single click is a whole answer.
// Typing more is optional and goes in a second message tagged the same way.
// Both go to the suggestion box's Formspree form, so they arrive by email.
//
// The extension opens this page as goodbye.html?v=<version>&d=<days installed>.
// Those two numbers are all it passes, and only they are forwarded; anything
// else in the address is ignored.

(() => {
  const formId = (window.FORMSPREE_ID || "").trim();
  const q = new URLSearchParams(location.search);
  const version = /^\d+(\.\d+){0,3}$/.test(q.get("v") || "") ? q.get("v") : "";
  const daysRaw = q.get("d") || "";
  const days = /^\d{1,4}$/.test(daysRaw) ? daysRaw : "";

  const reasons = [...document.querySelectorAll("#reasons .reason")];
  const more = document.getElementById("why-more");
  const note = document.getElementById("why-note");
  const status = document.getElementById("why-status");
  const send = document.getElementById("why-send");
  let chosen = null;

  function post(fields) {
    if (!formId) return Promise.reject(new Error("not configured"));
    const body = new FormData();
    body.append("kind", "why i uninstalled");
    if (version) body.append("version", version);
    if (days) body.append("days_installed", days);
    for (const [k, v] of Object.entries(fields)) body.append(k, v);
    return fetch(`https://formspree.io/f/${formId}`, {
      method: "POST", headers: { Accept: "application/json" }, body
    }).then(r => { if (!r.ok) throw new Error(String(r.status)); });
  }

  function say(text, err) {
    status.textContent = text;
    status.classList.toggle("err", !!err);
  }

  reasons.forEach(btn => btn.addEventListener("click", async () => {
    if (chosen) {
      // Changing your mind just moves the highlight; the follow-up carries it.
      chosen = btn.dataset.reason;
      reasons.forEach(b => b.setAttribute("aria-pressed", String(b === btn)));
      return;
    }
    chosen = btn.dataset.reason;
    reasons.forEach(b => b.setAttribute("aria-pressed", String(b === btn)));
    more.classList.remove("hidden");
    note.placeholder = chosen === "something else"
      ? "What happened? A line is plenty."
      : "Anything to add? What happened, or what would have made you stay. Optional.";
    try {
      await post({ reason: chosen, message: `Reason: ${btn.textContent.trim()}` });
      say("Thank you. That's counted.");
    } catch {
      say("Couldn't send that. Press Send to try again.", true);
      chosen = null; // let the Send button carry the reason instead
      more.dataset.retry = btn.dataset.reason;
    }
    note.focus();
  }));

  more.addEventListener("submit", async e => {
    e.preventDefault();
    const reason = chosen || more.dataset.retry;
    const text = note.value.trim();
    if (!reason) return;
    if (!text && chosen) { say("Nothing to add is fine. Thanks for the tap."); return; }
    send.disabled = true;
    send.textContent = "Sending…";
    try {
      await post({ reason, message: text || `Reason: ${reason}`, follow_up: text ? "yes" : "no" });
      more.classList.add("hidden");
      reasons.forEach(b => { b.disabled = true; });
      document.getElementById("why-title").textContent = "Thank you. It helps.";
      chosen = reason;
    } catch {
      say("Couldn't reach the server. Try once more in a moment.", true);
    } finally {
      send.disabled = false;
      send.textContent = "Send";
    }
  });
})();
