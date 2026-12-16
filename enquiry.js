/* Dance School – enquiry forms (quick enquiry + query form)
   To receive enquiries by email, create a free form at formspree.io (or similar)
   and paste its URL below. Leave empty to only show the thank-you message and
   keep a copy in this browser (localStorage). */
(function () {
  var ENDPOINT = "";

  var nameRx = /^[A-Za-z][A-Za-z .'-]{1,59}$/;
  var emailRx = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;
  function cleanPhone(v) { return v.replace(/[\s\-()]/g, "").replace(/^(\+91|0091|91|0)(?=\d{10}$)/, ""); }

  var rules = {
    name:  function (v) { return nameRx.test(v.trim()) ? "" : "Please enter your full name"; },
    email: function (v) { return emailRx.test(v.trim()) ? "" : "Please enter a valid email address"; },
    phone: function (v) { return /^[6-9]\d{9}$/.test(cleanPhone(v)) ? "" : "Enter a valid 10-digit mobile number"; },
    message: function (v, el) { return el.required && v.trim().length < 10 ? "Please tell us a little more (10+ characters)" : ""; }
  };

  function setError(el, msg) {
    var wrap = el.closest(".fld"); if (!wrap) return;
    var e = wrap.querySelector(".err");
    if (!e) { e = document.createElement("small"); e.className = "err"; wrap.appendChild(e); }
    e.textContent = msg; wrap.classList.toggle("bad", !!msg);
    el.setAttribute("aria-invalid", msg ? "true" : "false");
  }
  function check(el) {
    var r = rules[el.name]; if (!r) return true;
    var m = r(el.value, el); setError(el, m); return !m;
  }

  function save(data) {
    try {
      var list = JSON.parse(localStorage.getItem("ds_enquiries") || "[]");
      list.push(data); localStorage.setItem("ds_enquiries", JSON.stringify(list));
    } catch (e) {}
  }

  function thanks(form, data) {
    var box = document.createElement("div");
    box.className = "qe-done"; box.setAttribute("role", "status");
    box.innerHTML = '<div class="tick">✓</div><h3>Thank you, ' +
      data.name.split(" ")[0].replace(/[<>&"]/g, "") + '!</h3>' +
      '<p>We have received your ' + (data.type === "quick" ? "enquiry" : "query") +
      '. Our team will call or email you within one working day.</p>' +
      '<button type="button" class="btn sm" data-qe-again>Send another</button>';
    form.hidden = true; form.parentNode.insertBefore(box, form.nextSibling);
    box.querySelector("[data-qe-again]").onclick = function () {
      box.remove(); form.reset(); form.hidden = false;
      form.querySelectorAll(".fld").forEach(function (f) { f.classList.remove("bad"); });
    };
  }

  function wire(form) {
    form.setAttribute("novalidate", "");
    form.addEventListener("blur", function (e) { if (e.target.name && rules[e.target.name] && e.target.value) check(e.target); }, true);
    form.addEventListener("submit", function (e) {
      e.preventDefault();
      var ok = true, first = null;
      form.querySelectorAll("input,textarea").forEach(function (el) {
        if (!check(el)) { ok = false; first = first || el; }
      });
      if (!ok) { first.focus(); return; }
      if (form.querySelector('[name="website"]').value) return; // honeypot
      var fd = new FormData(form);
      var data = { type: form.dataset.enquiry, name: fd.get("name").trim(), email: fd.get("email").trim(),
                   phone: cleanPhone(fd.get("phone")), course: fd.get("course") || "", message: (fd.get("message") || "").trim(),
                   page: location.pathname.split("/").pop(), time: new Date().toISOString() };
      var btn = form.querySelector("button[type=submit]"); btn.disabled = true; btn.textContent = "Sending…";
      function done() { save(data); btn.disabled = false; btn.textContent = btn.dataset.label; thanks(form, data); }
      if (ENDPOINT) {
        fetch(ENDPOINT, { method: "POST", headers: { "Content-Type": "application/json", "Accept": "application/json" }, body: JSON.stringify(data) })
          .then(function (r) { if (!r.ok) throw 0; done(); })
          .catch(function () { btn.disabled = false; btn.textContent = btn.dataset.label; alert("Sorry, we could not send this. Please call +91 98765 43210."); });
      } else { setTimeout(done, 400); }
    });
    var b = form.querySelector("button[type=submit]"); if (b) b.dataset.label = b.textContent;
  }

  document.querySelectorAll("form[data-enquiry]").forEach(wire);

  /* floating button + modal */
  var modal = document.getElementById("qeModal"), last;
  function open() { last = document.activeElement; modal.hidden = false; document.body.classList.add("qe-lock");
    setTimeout(function () { var i = modal.querySelector("input"); i && i.focus(); }, 50); }
  function close() { modal.hidden = true; document.body.classList.remove("qe-lock"); last && last.focus(); }
  if (modal) {
    document.querySelectorAll("[data-qe-open]").forEach(function (b) { b.addEventListener("click", open); });
    modal.addEventListener("click", function (e) { if (e.target === modal || e.target.closest("[data-qe-close]")) close(); });
    document.addEventListener("keydown", function (e) { if (e.key === "Escape" && !modal.hidden) close(); });
  }
})();
