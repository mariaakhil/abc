const header = document.getElementById("siteHeader");
const toggle = document.getElementById("menuToggle");
const menu = document.getElementById("navMenu");
const overlay = document.getElementById("overlay");
const links = menu.querySelectorAll("a");
const sections = document.querySelectorAll(".page-section");

// Open / close the mobile menu
function setMenu(open) {
    menu.classList.toggle("open", open);
    overlay.classList.toggle("show", open);
    document.body.classList.toggle("menu-open", open);
    toggle.setAttribute("aria-expanded", open);
    toggle.setAttribute("aria-label", open ? "Close menu" : "Open menu");
}

toggle.addEventListener("click", () => setMenu(!menu.classList.contains("open")));
overlay.addEventListener("click", () => setMenu(false));
links.forEach(link => link.addEventListener("click", () => setMenu(false)));

document.addEventListener("keydown", event => {
    if (event.key === "Escape" && menu.classList.contains("open")) {
        setMenu(false);
        toggle.focus();
    }
});

// Close the menu when the screen becomes desktop size
window.matchMedia("(min-width: 961px)").addEventListener("change", event => {
    if (event.matches) setMenu(false);
});

// Shrink the header on scroll and highlight the current section
function onScroll() {
    // two thresholds stop the header flickering near the top
    if (window.scrollY > 60) header.classList.add("scrolled");
    else if (window.scrollY < 10) header.classList.remove("scrolled");

    // pages without sections keep the menu highlight written in the HTML
    if (!sections.length) return;

    let current = sections[0].id;
    sections.forEach(section => {
        if (section.getBoundingClientRect().top <= window.innerHeight * 0.4) {
            current = section.id;
        }
    });
    if (window.innerHeight + window.scrollY >= document.documentElement.scrollHeight - 2) {
        current = sections[sections.length - 1].id;
    }

    links.forEach(link => {
        const active = link.getAttribute("href") === "#" + current || link.dataset.section === current;
        link.classList.toggle("active", active);
        if (active) link.setAttribute("aria-current", "page");
        else link.removeAttribute("aria-current");
    });
}

window.addEventListener("scroll", onScroll, { passive: true });
onScroll();

// Hero slideshow (the timing is set by the progress animation in style.css)
if (document.querySelector(".hero")) {
    const hero = document.querySelector(".hero");
    const slides = hero.querySelectorAll(".hero-slide");
    const thumbs = hero.querySelectorAll(".hero-thumb");
    const pauseButton = hero.querySelector(".hero-pause");
    let slideIndex = 0;

    function showSlide(index) {
        slideIndex = (index + slides.length) % slides.length;
        slides.forEach((slide, i) => slide.classList.toggle("active", i === slideIndex));
        thumbs.forEach((thumb, i) => {
            thumb.classList.toggle("active", i === slideIndex);
            thumb.setAttribute("aria-current", i === slideIndex);
        });
    }

    function setPaused(paused) {
        hero.classList.toggle("paused", paused);
        pauseButton.setAttribute("aria-label", paused ? "Play slideshow" : "Pause slideshow");
    }

    thumbs.forEach((thumb, i) => {
        thumb.addEventListener("click", () => showSlide(i));
        // the progress bar acts as the timer: move on when it fills
        thumb.querySelector(".thumb-progress").addEventListener("animationend", () => showSlide(slideIndex + 1));
    });

    pauseButton.addEventListener("click", () => setPaused(!hero.classList.contains("paused")));

    // do not auto-play for visitors who prefer reduced motion
    setPaused(window.matchMedia("(prefers-reduced-motion: reduce)").matches);
}

// Fade sections in as they scroll into view
if ("IntersectionObserver" in window && !window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
    const observer = new IntersectionObserver(entries => {
        entries.forEach(entry => {
            if (!entry.isIntersecting) return;
            entry.target.classList.remove("waiting");
            observer.unobserve(entry.target);
        });
    }, { threshold: 0.12 });

    document.querySelectorAll(".reveal").forEach(element => {
        element.classList.add("waiting");
        observer.observe(element);
    });
}

// Gallery filters and full screen viewer
if (document.querySelector(".gal-grid")) {
    const galleryGrid = document.querySelector(".gal-grid");
    const galleryItems = Array.from(galleryGrid.querySelectorAll(".gal-item"));
    const filterButtons = document.querySelectorAll(".gal-filter");
    const lightbox = document.querySelector(".lightbox");
    const lightboxImage = lightbox.querySelector("img");
    const lightboxCaption = lightbox.querySelector("figcaption");
    let photoIndex = 0;

    filterButtons.forEach(button => {
        button.addEventListener("click", () => {
            const filter = button.dataset.filter;
            filterButtons.forEach(other => {
                other.classList.toggle("active", other === button);
                other.setAttribute("aria-pressed", other === button);
            });
            galleryGrid.classList.toggle("filtered", filter !== "all");
            galleryItems.forEach(item => {
                item.hidden = filter !== "all" && item.dataset.category !== filter;
            });
        });
    });

    const visibleItems = () => galleryItems.filter(item => !item.hidden);

    function showPhoto(index) {
        const items = visibleItems();
        photoIndex = (index + items.length) % items.length;
        const image = items[photoIndex].querySelector("img");
        lightboxImage.src = image.src;
        lightboxImage.alt = image.alt;
        lightboxCaption.textContent = items[photoIndex].querySelector(".gal-caption").lastChild.textContent
            + "  (" + (photoIndex + 1) + " / " + items.length + ")";
    }

    galleryItems.forEach(item => {
        item.querySelector("button").addEventListener("click", () => {
            showPhoto(visibleItems().indexOf(item));
            lightbox.showModal();
            document.body.classList.add("lightbox-open");
        });
    });

    lightbox.querySelector(".lb-close").addEventListener("click", () => lightbox.close());
    lightbox.querySelector(".lb-prev").addEventListener("click", () => showPhoto(photoIndex - 1));
    lightbox.querySelector(".lb-next").addEventListener("click", () => showPhoto(photoIndex + 1));
    lightbox.addEventListener("close", () => document.body.classList.remove("lightbox-open"));

    // clicking the dark background closes the viewer
    lightbox.addEventListener("click", event => {
        if (event.target === lightbox) lightbox.close();
    });

    lightbox.addEventListener("keydown", event => {
        if (event.key === "ArrowLeft") showPhoto(photoIndex - 1);
        if (event.key === "ArrowRight") showPhoto(photoIndex + 1);
    });

    // swipe on touch screens
    let touchStart = 0;
    lightbox.addEventListener("touchstart", event => { touchStart = event.changedTouches[0].clientX; }, { passive: true });
    lightbox.addEventListener("touchend", event => {
        const distance = event.changedTouches[0].clientX - touchStart;
        if (Math.abs(distance) > 50) showPhoto(photoIndex + (distance < 0 ? 1 : -1));
    }, { passive: true });
}

// Enquiry form: opens WhatsApp with the details filled in
if (document.getElementById("enquiryForm")) {
    const enquiryForm = document.getElementById("enquiryForm");
    const { checkin, checkout } = enquiryForm.elements;

    // no past dates, and check-out cannot be before check-in
    const now = new Date();
    const today = new Date(now.getTime() - now.getTimezoneOffset() * 60000).toISOString().slice(0, 10);
    checkin.min = today;
    checkout.min = today;
    checkin.addEventListener("change", () => {
        checkout.min = checkin.value || today;
        if (checkout.value && checkout.value < checkout.min) checkout.value = "";
    });

    enquiryForm.addEventListener("submit", event => {
        event.preventDefault();
        const data = new FormData(enquiryForm);
        const fields = [["Name", "name"], ["Phone", "phone"], ["Check-in", "checkin"], ["Check-out", "checkout"],
            ["Room type", "room"], ["Guests", "guests"], ["Message", "message"]];
        const lines = fields
            .map(([label, key]) => {
                let value = data.get(key).trim();
                // show dates as day-month-year
                if (value && key.startsWith("check")) value = value.split("-").reverse().join("-");
                return value && label + ": " + value;
            })
            .filter(Boolean);
        const url = "https://wa.me/910000000000?text="
            + encodeURIComponent(["*Room Booking Enquiry - ABC Rooms*", ...lines].join("\n"));
        const chat = window.open(url, "_blank");
        if (chat) chat.opener = null;
        else window.location.href = url; // new tab was blocked
    });
}

document.getElementById("year").textContent = new Date().getFullYear();

// Google map: built from the address written in data-location
const mapCard = document.getElementById("map");
if (mapCard && mapCard.dataset.location.trim()) {
    const place = mapCard.dataset.location.trim();
    const query = encodeURIComponent(place);
    const frame = document.createElement("iframe");
    frame.src = "https://www.google.com/maps?q=" + query + "&output=embed";
    frame.title = "Google map showing ABC Rooms";
    frame.loading = "lazy";
    frame.referrerPolicy = "no-referrer-when-downgrade";
    mapCard.querySelector(".map-frame").replaceChildren(frame);
    mapCard.querySelector(".map-address").textContent = place;
    const directions = mapCard.querySelector(".map-directions");
    directions.href = "https://www.google.com/maps/dir/?api=1&destination=" + query;
    directions.hidden = false;
}

