"use strict";

const prefersReducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

function initNav() {
  const header = document.querySelector(".site-header");
  const toggle = document.querySelector(".menu-toggle");
  const menu = document.querySelector(".mobile-menu");
  const menuLinks = menu.querySelectorAll("a");

  function updateHeader() {
    header.classList.toggle("scrolled", window.scrollY > 40);
  }

  function setMenu(open) {
    toggle.classList.toggle("active", open);
    toggle.setAttribute("aria-expanded", String(open));
    toggle.setAttribute("aria-label", open ? "Close menu" : "Open menu");
    menu.classList.toggle("open", open);
    menu.setAttribute("aria-hidden", String(!open));
    document.body.classList.toggle("menu-open", open);
  }

  toggle.addEventListener("click", () => {
    setMenu(toggle.getAttribute("aria-expanded") !== "true");
  });

  menuLinks.forEach(link => link.addEventListener("click", () => setMenu(false)));

  document.addEventListener("keydown", event => {
    if (event.key === "Escape") setMenu(false);
  });

  window.addEventListener("scroll", updateHeader, { passive: true });
  updateHeader();
}

function initReveal() {
  const items = document.querySelectorAll(".reveal");
  items.forEach((item, index) => {
    item.style.transitionDelay = `${Math.min(index % 4, 3) * 70}ms`;
  });

  if (prefersReducedMotion || !("IntersectionObserver" in window)) {
    items.forEach(item => item.classList.add("visible"));
    return;
  }

  const observer = new IntersectionObserver(entries => {
    entries.forEach(entry => {
      if (entry.isIntersecting) {
        entry.target.classList.add("visible");
        observer.unobserve(entry.target);
      }
    });
  }, { threshold: 0.12, rootMargin: "0px 0px -40px" });

  items.forEach(item => observer.observe(item));
}

function initCounters() {
  const counters = document.querySelectorAll("[data-counter]");

  function runCounter(element) {
    const target = Number(element.dataset.counter);
    const suffix = element.dataset.suffix || "";
    const decimals = Number(element.dataset.decimals || 0);
    const duration = 1200;
    const start = performance.now();

    function tick(now) {
      const progress = Math.min((now - start) / duration, 1);
      const eased = 1 - Math.pow(1 - progress, 3);
      const value = target * eased;
      element.textContent = `${value.toFixed(decimals)}${suffix}`;
      if (progress < 1) requestAnimationFrame(tick);
    }
    requestAnimationFrame(tick);
  }

  if (prefersReducedMotion || !("IntersectionObserver" in window)) {
    counters.forEach(counter => {
      counter.textContent = `${counter.dataset.counter}${counter.dataset.suffix || ""}`;
    });
    return;
  }

  const observer = new IntersectionObserver(entries => {
    entries.forEach(entry => {
      if (entry.isIntersecting) {
        runCounter(entry.target);
        observer.unobserve(entry.target);
      }
    });
  }, { threshold: 0.6 });

  counters.forEach(counter => observer.observe(counter));
}

function initCarousel() {
  const carousel = document.querySelector(".carousel");
  const slides = [...carousel.querySelectorAll(".testimonial")];
  const dots = [...carousel.querySelectorAll(".carousel-dots button")];
  const previous = carousel.querySelector(".carousel-prev");
  const next = carousel.querySelector(".carousel-next");
  let current = 0;
  let timer = null;

  function show(index) {
    current = (index + slides.length) % slides.length;
    slides.forEach((slide, slideIndex) => {
      const active = slideIndex === current;
      slide.classList.toggle("active", active);
      slide.setAttribute("aria-hidden", String(!active));
    });
    dots.forEach((dot, dotIndex) => {
      const active = dotIndex === current;
      dot.classList.toggle("active", active);
      dot.setAttribute("aria-current", String(active));
    });
  }

  function stop() {
    if (timer) window.clearInterval(timer);
  }

  function start() {
    stop();
    if (!prefersReducedMotion) {
      timer = window.setInterval(() => show(current + 1), 6000);
    }
  }

  previous.addEventListener("click", () => { show(current - 1); start(); });
  next.addEventListener("click", () => { show(current + 1); start(); });
  dots.forEach((dot, index) => dot.addEventListener("click", () => { show(index); start(); }));

  carousel.addEventListener("keydown", event => {
    if (event.key === "ArrowLeft") show(current - 1);
    if (event.key === "ArrowRight") show(current + 1);
  });
  carousel.addEventListener("mouseenter", stop);
  carousel.addEventListener("mouseleave", start);
  carousel.addEventListener("focusin", stop);
  carousel.addEventListener("focusout", start);

  start();
}

function initTilt() {
  if (!window.matchMedia("(pointer: fine)").matches || prefersReducedMotion) return;

  document.querySelectorAll("[data-tilt]").forEach(card => {
    card.addEventListener("pointermove", event => {
      const rect = card.getBoundingClientRect();
      const x = (event.clientX - rect.left) / rect.width - 0.5;
      const y = (event.clientY - rect.top) / rect.height - 0.5;
      card.style.transform = `perspective(900px) rotateY(${x * 6}deg) rotateX(${y * -6}deg)`;
    });
    card.addEventListener("pointerleave", () => {
      card.style.transform = "perspective(900px) rotateY(0deg) rotateX(0deg)";
    });
  });
}

function initContactForm() {
  const form = document.querySelector("#contact-form");
  const button = form.querySelector(".submit-button");
  const status = form.querySelector(".form-status");

  function setError(field, message) {
    const wrapper = field.closest(".field");
    wrapper.classList.toggle("invalid", Boolean(message));
    wrapper.querySelector(".field-error").textContent = message;
  }

  function validate() {
    let valid = true;
    const name = form.elements.name;
    const email = form.elements.email;
    const needs = form.elements.needs;

    setError(name, name.value.trim() ? "" : "Please enter your name.");
    if (!name.value.trim()) valid = false;

    setError(email, email.value.trim() ? "" : "Please enter your email.");
    if (!email.value.trim()) {
      valid = false;
    } else if (!email.validity.valid) {
      setError(email, "Please enter a valid email address.");
      valid = false;
    }

    setError(needs, needs.value.trim() ? "" : "Tell us a little about what you need.");
    if (!needs.value.trim()) valid = false;
    return valid;
  }

  form.addEventListener("submit", async event => {
    event.preventDefault();
    status.textContent = "";
    status.className = "form-status";
    if (!validate()) return;

    button.classList.add("loading");
    button.disabled = true;
    button.querySelector("span").textContent = "Sending";

    try {
      const response = await fetch("https://api.web3forms.com/submit", {
        method: "POST",
        body: new FormData(form)
      });
      const result = await response.json();

      if (result.success) {
        form.reset();
        status.textContent = "Thanks — we've received your message and will be in touch.";
        status.className = "form-status success";
      } else {
        throw new Error(result.message || "Submission failed.");
      }
    } catch (error) {
      status.textContent = "We couldn't send your message. Please try WhatsApp or email us instead.";
      status.className = "form-status error";
    } finally {
      button.classList.remove("loading");
      button.disabled = false;
      button.querySelector("span").textContent = "Book my free call";
    }
  });

  form.querySelectorAll("input, textarea").forEach(field => {
    field.addEventListener("input", () => {
      if (field.closest(".field")) setError(field, "");
    });
  });
}

function initChart() {
  const chart = document.querySelector(".chart");
  if (!chart) return;
  if (prefersReducedMotion) {
    chart.classList.add("animate");
    return;
  }
  requestAnimationFrame(() => chart.classList.add("animate"));
}

function initProcessLine() {
  const timeline = document.querySelector(".process-timeline");
  if (!timeline) return;
  if (!("IntersectionObserver" in window) || prefersReducedMotion) {
    timeline.classList.add("timeline-filled");
    return;
  }
  const observer = new IntersectionObserver(entries => {
    if (entries[0].isIntersecting) {
      timeline.classList.add("timeline-filled");
      observer.disconnect();
    }
  }, { threshold: 0.35 });
  observer.observe(timeline);
}

document.addEventListener("DOMContentLoaded", () => {
  initNav();
  initReveal();
  initCounters();
  initCarousel();
  initTilt();
  initContactForm();
  initChart();
  initProcessLine();
});
