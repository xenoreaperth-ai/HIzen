(() => {
    const THEME_KEY = "hizen-theme";
    const root = document.documentElement;

    // Smoothly compact the site header into a floating pill while scrolling.
    const siteHeader = document.querySelector("body > header");
    if (siteHeader) {
        let lastScrollY = window.scrollY;
        let scrollTicking = false;
        const mobileHeader = window.matchMedia("(max-width: 600px)");

        const updateHeaderState = () => {
            const currentY = window.scrollY;
            siteHeader.classList.toggle("is-compact", currentY > 48);

            if (mobileHeader.matches) {
                const delta = currentY - lastScrollY;
                if (currentY < 36) {
                    siteHeader.classList.remove("is-slide-hidden");
                } else if (delta > 14) {
                    // Keep the header visible during fast flick-scrolling.
                    siteHeader.classList.remove("is-slide-hidden");
                } else if (delta > 5) {
                    siteHeader.classList.add("is-slide-hidden");
                } else if (delta < -5) {
                    siteHeader.classList.remove("is-slide-hidden");
                }
            } else {
                siteHeader.classList.remove("is-slide-hidden");
            }

            lastScrollY = currentY;
            scrollTicking = false;
        };

        window.addEventListener("scroll", () => {
            if (!scrollTicking) {
                window.requestAnimationFrame(updateHeaderState);
                scrollTicking = true;
            }
        }, { passive: true });
        updateHeaderState();
    }


    const getSafeTheme = () => {
        try {
            return localStorage.getItem(THEME_KEY);
        } catch (_) {
            return null;
        }
    };

    const saveSafeTheme = (theme) => {
        try {
            localStorage.setItem(THEME_KEY, theme);
        } catch (_) {}
    };

    const prefersLight =
        window.matchMedia &&
        window.matchMedia("(prefers-color-scheme: light)").matches;
    const initialTheme = getSafeTheme() || (prefersLight ? "light" : "dark");
    root.classList.toggle("light-theme", initialTheme === "light");

    const toggle = document.querySelector(".theme-toggle");
    if (toggle) {
        const updateButton = () => {
            const isLight = root.classList.contains("light-theme");
            toggle.textContent = isLight ? "☾ โหมดมืด" : "☀ โหมดสว่าง";
            toggle.setAttribute(
                "aria-label",
                isLight ? "เปลี่ยนเป็นโหมดมืด" : "เปลี่ยนเป็นโหมดสว่าง"
            );
            toggle.setAttribute("aria-pressed", String(isLight));
        };

        updateButton();
        toggle.addEventListener("click", () => {
            const isLight = root.classList.toggle("light-theme");
            saveSafeTheme(isLight ? "light" : "dark");
            updateButton();
        });
    }

    const clock = document.querySelector(".live-clock");
    if (clock) {
        const digits = document.createElement("span");
        digits.className = "clock-digits";
        clock.textContent = "";
        clock.appendChild(digits);

        const formatter = new Intl.DateTimeFormat("th-TH", {
            timeZone: "Asia/Bangkok",
            hour: "2-digit",
            minute: "2-digit",
            second: "2-digit",
            hour12: false
        });

        const updateClock = () => {
            digits.textContent = formatter.format(new Date());
        };

        updateClock();
        setInterval(updateClock, 1000);
    }

    const zoomableCards = Array.from(document.querySelectorAll(".cards .card")).filter(
        (card) => {
            const directLink = card.closest("a[href]");
            return !(directLink && directLink.getAttribute("href").trim());
        }
    );

    if (zoomableCards.length > 0) {
        const overlay = document.createElement("div");
        overlay.className = "card-zoom-overlay";
        overlay.setAttribute("role", "dialog");
        overlay.setAttribute("aria-modal", "true");
        overlay.setAttribute("aria-label", "ขยายการ์ด");
        overlay.innerHTML =
            '<div class="card-zoom-panel">' +
            '<button class="card-zoom-close" type="button" aria-label="ปิด">×</button>' +
            '<div class="card-zoom-content"></div>' +
            "</div>";
        document.body.appendChild(overlay);

        const panel = overlay.querySelector(".card-zoom-panel");
        const content = overlay.querySelector(".card-zoom-content");
        const closeButton = overlay.querySelector(".card-zoom-close");
        let previousOverflow = "";
        let lastFocused = null;

        const close = () => {
            if (!overlay.classList.contains("is-open")) return;
            overlay.classList.remove("is-open");
            document.body.style.overflow = previousOverflow;
            content.innerHTML = "";
            if (lastFocused && typeof lastFocused.focus === "function") {
                lastFocused.focus();
            }
            lastFocused = null;
        };

        zoomableCards.forEach((card) => {
            const headingEl = card.querySelector("h3");
            const cleanTitle = (headingEl?.textContent || "การ์ด")
                .replace(/\s+/g, " ")
                .trim();

            card.setAttribute("tabindex", "0");
            card.setAttribute("role", "button");
            card.setAttribute("aria-label", "ขยาย " + cleanTitle);

            const open = (event) => {
                event.preventDefault();
                lastFocused = document.activeElement;
                content.innerHTML = "";

                if (headingEl) {
                    content.appendChild(headingEl.cloneNode(true));
                }

                const paragraphEl = card.querySelector("p");
                if (paragraphEl) {
                    const paragraph = document.createElement("p");
                    paragraph.innerHTML = paragraphEl.innerHTML;
                    content.appendChild(paragraph);
                }

                const actionHref = card.dataset.modalLink;
                if (actionHref) {
                    const action = document.createElement("a");
                    action.className = "card-zoom-link";
                    action.href = actionHref;
                    if (/^https?:/i.test(actionHref)) {
                        action.target = "_blank";
                        action.rel = "noopener noreferrer";
                    }
                    action.textContent = card.dataset.modalLabel || "เปิด " + cleanTitle;
                    content.appendChild(action);
                }

                previousOverflow = document.body.style.overflow;
                document.body.style.overflow = "hidden";
                overlay.classList.add("is-open");
                closeButton.focus();
            };

            card.addEventListener("click", open);
            card.addEventListener("keydown", (event) => {
                if (event.key === "Enter" || event.key === " ") open(event);
            });
        });

        closeButton.addEventListener("click", close);
        overlay.addEventListener("click", (event) => {
            if (event.target === overlay) close();
        });
        document.addEventListener("keydown", (event) => {
            if (!overlay.classList.contains("is-open")) return;
            if (event.key === "Escape") {
                close();
                return;
            }
            if (event.key === "Tab") {
                const focusables = Array.from(
                    panel.querySelectorAll(
                        'button:not([disabled]), a[href], [tabindex]:not([tabindex="-1"])'
                    )
                );
                if (focusables.length === 0) return;
                const first = focusables[0];
                const last = focusables[focusables.length - 1];
                if (event.shiftKey && document.activeElement === first) {
                    event.preventDefault();
                    last.focus();
                } else if (!event.shiftKey && document.activeElement === last) {
                    event.preventDefault();
                    first.focus();
                }
            }
        });
    }

    document.addEventListener(
        "pointerdown",
        (event) => {
            if (event.button !== 0) return;
            const target = event.target.closest("a, button, [role='button'], .card");
            if (!target) return;

            const ripple = document.createElement("span");
            ripple.className = "hizen-click-ripple";
            ripple.style.left = event.clientX + "px";
            ripple.style.top = event.clientY + "px";
            document.body.appendChild(ripple);

            const removeRipple = () => ripple.remove();
            ripple.addEventListener("animationend", removeRipple, { once: true });
            ripple.addEventListener("animationcancel", removeRipple, { once: true });
            setTimeout(removeRipple, 800);
        },
        true
    );
})();
