document.addEventListener('DOMContentLoaded', () => {
    const isWithinSeason = () => {
        if (typeof SEASON_DATA === 'undefined' || !SEASON_DATA) return true;
        const openDate = new Date(SEASON_DATA.openDate);
        const closeDate = new Date(SEASON_DATA.closeDate);
        closeDate.setHours(23, 59, 59, 999);
        if (Number.isNaN(openDate.getTime()) || Number.isNaN(closeDate.getTime())) return false;
        const now = new Date();
        return now >= openDate && now <= closeDate;
    };

    // Mobile Navigation Toggle
    const menuToggle = document.querySelector('.mobile-menu-toggle');
    const nav = document.getElementById('main-nav');

    menuToggle.addEventListener('click', () => {
        nav.classList.toggle('active');

        // Hamburger animation toggle
        const spans = menuToggle.querySelectorAll('span');
        if (nav.classList.contains('active')) {
            spans[0].style.transform = 'rotate(45deg) translate(5px, 5px)';
            spans[1].style.opacity = '0';
            spans[2].style.transform = 'rotate(-45deg) translate(5px, -5px)';
        } else {
            spans[0].style.transform = 'none';
            spans[1].style.opacity = '1';
            spans[2].style.transform = 'none';
        }
    });

    // Sticky Header Effect
    const header = document.getElementById('main-header');
    let isScrolled = false;

    window.addEventListener('scroll', () => {
        const shouldBeScrolled = window.scrollY > 50;
        if (shouldBeScrolled !== isScrolled) {
            isScrolled = shouldBeScrolled;
            header.classList.toggle('scrolled', isScrolled);
        }
    }, { passive: true });

    // Reveal on Scroll Animation
    const observerOptions = {
        threshold: 0.02, /* Lower threshold so giant galleries trigger quickly */
        rootMargin: "0px 0px -20px 0px" /* Slightly less padding from bottom viewport edge */
    };

    const observer = new IntersectionObserver((entries) => {
        entries.forEach(entry => {
            if (entry.isIntersecting) {
                entry.target.classList.add('visible');
                observer.unobserve(entry.target); // Only animate once
            }
        });
    }, observerOptions);

    const animatedElements = document.querySelectorAll('.fade-in, .fade-in-up, .fade-in-left, .fade-in-right');
    animatedElements.forEach(el => observer.observe(el));

    // Smooth scroll for anchor links
    document.querySelectorAll('a[href^="#"]').forEach(anchor => {
        anchor.addEventListener('click', function (e) {
            e.preventDefault();
            nav.classList.remove('active'); // Close mobile menu if open

            // Reset hamburger if closing menu
            const spans = menuToggle.querySelectorAll('span');
            spans[0].style.transform = 'none';
            spans[1].style.opacity = '1';
            spans[2].style.transform = 'none';

            const target = document.querySelector(this.getAttribute('href'));
            if (target) {
                target.scrollIntoView({
                    behavior: 'smooth',
                    block: 'start'
                });
            }
        });
    });
    // Dynamic Copyright Year
    const yearSpan = document.getElementById('current-year');
    if (yearSpan) {
        yearSpan.textContent = new Date().getFullYear();
    }

    // Dynamic Menu Rendering
    const menuContainer = document.getElementById('menu-container');
    if (menuContainer && typeof MENU_DATA !== 'undefined') {

        const ICON_MAP = {
            "Putter Golf": "ph-flag-pennant",
            "Outdoor Fun": "ph-boat",
            "Gem Mining": "ph-sketch-logo",
            "Rentals": "ph-house-line",
            "Combo Meals": "ph-hamburger",
            "Sandwiches & More": "ph-bread",
            "Vegetarian": "ph-leaf",
            "Sides & Snacks": "ph-cookie",
            "Salads": "ph-plant",
            "Ice Cream Treats": "ph-ice-cream"
        };

        function renderMenu(categoryKey) {
            const categoryData = MENU_DATA[categoryKey];
            if (!categoryData) return;

            let html = `<div class="menu-grid">`;

            categoryData.sections.forEach((section, sIndex) => {
                const iconClass = ICON_MAP[section.title] || "ph-fork-knife";
                const delay = sIndex * 100;

                html += `
                <div class="menu-category-card fade-in-up" style="transition-delay: ${delay}ms">
                    <div class="card-header">
                        <div class="category-icon"><i class="ph ph-bold ${iconClass}"></i></div>
                        <h3>${section.title}</h3>
                    </div>
                    ${section.note ? `<span class="category-note">${section.note}</span>` : ''}
                    <ul class="menu-items">
                `;

                section.items.forEach(item => {
                    const isPopular = item.popular === true;
                    let rawPrice = item.price;
                    if (!isNaN(rawPrice) && rawPrice !== '' && rawPrice !== 'Free' && rawPrice !== 'Various' && !rawPrice.includes('.')) {
                        rawPrice = parseFloat(rawPrice).toFixed(2);
                    }
                    const price = rawPrice.toString().startsWith('$') || rawPrice === 'Free' || rawPrice === 'Various' ? rawPrice : '$' + rawPrice;

                    // Group last word and star together to prevent orphans
                    const nameParts = item.name.split(' ');
                    const lastName = nameParts.pop();
                    const namePrefix = nameParts.length > 0 ? nameParts.join(' ') + ' ' : '';
                    const starIcon = isPopular ? `<span class="star-wrapper"><i class="ph ph-fill ph-star" style="color: var(--secondary-color); margin-left: 5px;" title="Fan Favorite"></i></span>` : '';

                    let ziplineHoursHtml = '';
                    if (item.name.toLowerCase() === 'zipline' && isWithinSeason() && typeof HOURS_DATA !== 'undefined' && HOURS_DATA.zipline && HOURS_DATA.zipline.length > 0) {
                        ziplineHoursHtml = `<div class="zipline-hours-container">`;
                        HOURS_DATA.zipline.forEach(entry => {
                            let dayLabel = entry.day;
                            if (dayLabel.toLowerCase().includes('zipline hours')) {
                                const match = dayLabel.match(/\(([^)]+)\)/);
                                if (match) {
                                    dayLabel = match[1];
                                } else {
                                    dayLabel = dayLabel.replace(/zipline hours/gi, '').trim();
                                }
                            }
                            ziplineHoursHtml += `
                            <div class="zipline-hours-badge">
                                <i class="ph ph-clock"></i>
                                <span class="hours-label">Zipline Hours (${dayLabel}):</span>
                                <span class="hours-time">${entry.open} - ${entry.close}</span>
                            </div>`;
                        });
                        ziplineHoursHtml += `</div>`;
                    }

                    html += `
                    <li class="menu-item">
                        <div class="item-main">
                            <span class="item-name">${namePrefix}<span style="white-space: nowrap;">${lastName}${starIcon}</span></span>
                            <div class="item-dots"></div>
                            <span class="item-price">${price}</span>
                        </div>
                        ${item.description ? `<span class="item-desc">${item.description}</span>` : ''}
                        ${ziplineHoursHtml}
                    </li>
                    `;
                });

                html += `
                    </ul>
                </div>
                `;
            });

            html += `</div>`;
            menuContainer.innerHTML = html;

            // Re-observe new elements
            const newElements = menuContainer.querySelectorAll('.fade-in-up');
            newElements.forEach(el => observer.observe(el));
        }

        // Initial Render
        renderMenu('activities');

        // Tab Switching
        const tabs = document.querySelectorAll('.tab-btn');
        tabs.forEach(tab => {
            tab.addEventListener('click', () => {
                // Remove active class from all
                tabs.forEach(t => t.classList.remove('active'));
                // Add active to current
                tab.classList.add('active');

                const tabKey = tab.getAttribute('data-tab');
                renderMenu(tabKey);
            });
        });
    }

    // Dynamic Instagram Feed Rendering
    const igGridContainer = document.getElementById('ig-grid-container');
    if (igGridContainer) {
        fetch('assets/instagram_feed.json')
            .then(response => {
                if (!response.ok) {
                    throw new Error('Network response was not ok');
                }
                return response.json();
            })
            .then(data => {
                const posts = data.data;
                if (!posts || posts.length === 0) {
                    igGridContainer.innerHTML = '<p>Follow us on Instagram to see more!</p>';
                    return;
                }

                let html = '';
                posts.forEach((post, index) => {
                    const delayClass = index > 0 ? `delay-${index * 100}` : '';
                    const imgSrc = `assets/ig_media/${post.id}.jpg`;

                    let mediaTypeLabel = '';
                    let mediaIcon = '';
                    if (post.media_type === 'VIDEO') {
                        mediaTypeLabel = 'Reel';
                        mediaIcon = '▶️';
                    } else if (post.media_type === 'CAROUSEL_ALBUM') {
                        mediaTypeLabel = 'Carousel';
                        mediaIcon = '📑';
                    } else {
                        mediaTypeLabel = 'Photo';
                        mediaIcon = '📷';
                    }

                    const caption = post.caption ? post.caption : '';
                    const shortCaption = caption.length > 80 ? caption.substring(0, 80) + '...' : caption;

                    html += `
                    <a href="${post.permalink}" target="_blank" class="ig-post fade-in ${delayClass}">
                        <img src="${imgSrc}" alt="${caption.substring(0, 50)}" loading="lazy">
                        <div class="ig-overlay">
                            <div class="ig-content">
                                <span class="ig-type">${mediaIcon}</span>
                                <p class="ig-caption">${shortCaption}</p>
                                <span class="ig-btn">View on Instagram</span>
                            </div>
                        </div>
                    </a>
                    `;
                });

                igGridContainer.innerHTML = html;

                // Re-observe newly added elements for animation
                const newAnimatedElements = igGridContainer.querySelectorAll('.fade-in');
                newAnimatedElements.forEach(el => observer.observe(el));
            })
            .catch(error => {
                console.error('Error loading Instagram feed:', error);
                // Fail silently by not showing anything, or show a fallback message
            });
    }

    // Announcement & Season Status Logic
    const announcementBar = document.getElementById('announcement-bar');
    const announcementText = document.getElementById('announcement-text');
    
    function updateAnnouncement() {
        if (!announcementBar || !announcementText) return;

        const now = new Date();
        let activeAnnouncement = null;

        // 1. Check Manual Announcements
        if (typeof ANNOUNCEMENTS_DATA !== 'undefined' && ANNOUNCEMENTS_DATA) {
            const start = new Date(ANNOUNCEMENTS_DATA.startDate);
            const end = new Date(ANNOUNCEMENTS_DATA.endDate);
            end.setHours(23, 59, 59, 999);
            if (!Number.isNaN(start.getTime()) && !Number.isNaN(end.getTime()) && now >= start && now <= end) {
                activeAnnouncement = ANNOUNCEMENTS_DATA.text;
            }
        }

        // 2. Check Season Status (if no manual announcement)
        if (!activeAnnouncement && typeof SEASON_DATA !== 'undefined' && SEASON_DATA) {
            const openDate = new Date(SEASON_DATA.openDate);
            const closeDate = new Date(SEASON_DATA.closeDate);
            closeDate.setHours(23, 59, 59, 999);
            
            if (now < openDate) {
                const openStr = openDate.toLocaleDateString('en-US', { month: 'long', day: 'numeric' });
                activeAnnouncement = `Closed for the season. Join us for our ${openDate.getFullYear()} opening on ${openStr}!`;
            } else if (now > closeDate) {
                activeAnnouncement = "Closed for the season. See you next year!";
            }
        }

        if (activeAnnouncement) {
            announcementText.textContent = activeAnnouncement;
            announcementBar.style.display = 'block';
            document.body.classList.add('announcement-active');
            
            // Keep the announcement in normal page flow and position the header below it.
            const updateLayout = () => {
                const barHeight = announcementBar.offsetHeight;
                document.body.style.paddingTop = '0';
                if (header) {
                    header.style.top = barHeight + 'px';
                }
            };
            
            window.addEventListener('resize', updateLayout);
            setTimeout(updateLayout, 100);
        } else {
            announcementBar.style.display = 'none';
            document.body.classList.remove('announcement-active');
            document.body.style.paddingTop = '0';
            if (header) header.style.top = '0';
        }
    }

    updateAnnouncement();

    // Dynamic Hours Rendering (Grouped & Compact)
    function renderHours() {
        const footerHoursContainer = document.getElementById('footer-hours-container');
        if (typeof HOURS_DATA === 'undefined' || !HOURS_DATA || !footerHoursContainer) return;

        // The sheet's season dates decide whether regular hours are relevant.
        if (typeof SEASON_DATA !== 'undefined' && SEASON_DATA && SEASON_DATA.closeDate) {
            const closeDate = new Date(SEASON_DATA.closeDate);
            closeDate.setHours(23, 59, 59, 999);
            if (!Number.isNaN(closeDate.getTime()) && new Date() > closeDate) {
                const ended = closeDate.toLocaleDateString('en-US', { month: 'long', day: 'numeric', year: 'numeric' });
                // Keep off-season phone and reservation hours from the sheet, but hide visit hours.
                const reservationHours = (HOURS_DATA.regular || []).filter(entry => /reservation|call|office|business/i.test(entry.day));
                const reservationHtml = reservationHours.map(entry => {
                    const time = entry.open === 'Closed' ? 'Closed' : `${entry.open} - ${entry.close}`;
                    return `<li><span class="day">${entry.day}:</span> <span class="time">${time}</span></li>`;
                }).join('');
                footerHoursContainer.innerHTML = `<p class="season-ended-date">The season ended ${ended}.</p>${reservationHtml ? `<ul class="hours-list compact">${reservationHtml}</ul>` : ''}`;
                const hoursNote = footerHoursContainer.nextElementSibling;
                if (hoursNote && hoursNote.tagName === 'P') {
                    hoursNote.textContent = reservationHtml ? 'The resort is closed for the season. Call before making a trip.' : 'Next season’s dates and hours will appear here when announced.';
                }
                return;
            }
        }
        
        const groupEntries = (entries) => {
            if (!entries || entries.length === 0) return [];
            const groups = [];
            let current = null;
            
            entries.forEach(entry => {
                const timeStr = entry.open === 'Closed' ? 'Closed' : `${entry.open} - ${entry.close}`;
                if (current && current.time === timeStr) {
                    current.endDay = entry.day;
                } else {
                    if (current) groups.push(current);
                    current = { startDay: entry.day, endDay: entry.day, time: timeStr };
                }
            });
            if (current) groups.push(current);
            return groups;
        };

        const regularGroups = groupEntries(HOURS_DATA.regular);
        let hoursHtml = '<ul class="hours-list compact">';
        
        // Add Season Dates at the top
        if (typeof SEASON_DATA !== 'undefined' && SEASON_DATA) {
            const openDate = new Date(SEASON_DATA.openDate);
            const closeDate = new Date(SEASON_DATA.closeDate);
            const openStr = openDate.toLocaleDateString('en-US', { month: 'short', day: 'numeric' });
            const closeStr = closeDate.toLocaleDateString('en-US', { month: 'short', day: 'numeric' });
            hoursHtml += `<li class="season-dates"><span class="day">${closeDate.getFullYear()} Season:</span> <span class="time">${openStr} - ${closeStr}</span></li>`;
        }

        regularGroups.forEach(g => {
            const dayLabel = g.startDay === g.endDay ? g.startDay : `${g.startDay.substring(0, 3)} - ${g.endDay.substring(0, 3)}`;
            hoursHtml += `<li><span class="day">${dayLabel}:</span> <span class="time">${g.time}</span></li>`;
        });

        if (HOURS_DATA.custom.length > 0) {
            HOURS_DATA.custom.forEach(entry => {
                hoursHtml += `<li class="holiday-hours"><span class="day">${entry.day}:</span> <span class="time">${entry.open} - ${entry.close}</span></li>`;
            });
        }

        if (HOURS_DATA.zipline && HOURS_DATA.zipline.length > 0) {
            HOURS_DATA.zipline.forEach(entry => {
                hoursHtml += `<li class="zipline-hours"><span class="day">${entry.day}:</span> <span class="time">${entry.open} - ${entry.close}</span></li>`;
            });
        }
        hoursHtml += '</ul>';
        footerHoursContainer.innerHTML = hoursHtml;
    }

    renderHours();

    // Give the hours section clear context during and outside the operating season.
    function renderSeasonContext() {
        if (typeof SEASON_DATA === 'undefined' || !SEASON_DATA) return;

        const title = document.getElementById('season-status-title');
        const copy = document.getElementById('season-status-copy');
        const hoursLabel = document.getElementById('hours-label');
        if (!title || !copy || !hoursLabel) return;

        const now = new Date();
        const openDate = new Date(SEASON_DATA.openDate);
        const closeDate = new Date(SEASON_DATA.closeDate);
        closeDate.setHours(23, 59, 59, 999);

        if (now < openDate) {
            const openText = openDate.toLocaleDateString('en-US', { month: 'long', day: 'numeric' });
            title.innerHTML = 'Closed for now.<br>Opening ' + openText + '.';
            copy.textContent = 'Gary’s is getting ready for another summer. Check the dates here as opening day gets closer.';
            hoursLabel.textContent = 'Upcoming in-season hours';
            document.body.classList.add('season-closed');
        } else if (now > closeDate) {
            title.innerHTML = 'Closed for the season.<br>See you next summer.';
            copy.textContent = 'Thanks for another wonderful season at Gary’s. We look forward to welcoming everyone back next summer.';
            hoursLabel.textContent = 'Season update';
            document.body.classList.add('season-closed');
        } else {
            title.innerHTML = 'A summer day<br>well spent.';
            copy.textContent = 'Come for a round, stay for a Jiffy Pup, and leave a little room for ice cream.';
            hoursLabel.textContent = 'Current hours and season dates';
            document.body.classList.remove('season-closed');
        }
    }

    renderSeasonContext();

    // Safari overscroll backing colors match the announcement and footer.
    const topBacking = document.createElement('div');
    topBacking.id = 'overscroll-top-backing';
    topBacking.style.cssText = 'position:fixed; top:0; left:0; width:100%; height:50vh; background:var(--gold); z-index:-10; pointer-events:none;';
    
    const bottomBacking = document.createElement('div');
    bottomBacking.id = 'overscroll-bottom-backing';
    bottomBacking.style.cssText = 'position:fixed; bottom:0; left:0; width:100%; height:50vh; background:#102712; z-index:-10; pointer-events:none;';
    
    document.body.prepend(topBacking);
    document.body.prepend(bottomBacking);

    // Clean URL Hash Handling
    // If a user lands on the page with a hash (e.g. from an external link), 
    // we jump to it and then clear the hash from the address bar.
    if (window.location.hash) {
        const target = document.querySelector(window.location.hash);
        if (target) {
            // Ensure scroll happens after full load for accuracy
            window.addEventListener('load', () => {
                setTimeout(() => {
                    target.scrollIntoView({ behavior: 'smooth' });
                    // Remove the hash from the URL without triggering a scroll
                    history.replaceState(null, null, window.location.pathname);
                }, 100);
            });
        }
    }

    // Dynamic Structured Data Injection (SEO)
    // This pulls business hours directly from your Google Sheet data
    function injectStructuredData() {
        if (typeof HOURS_DATA === 'undefined' || !HOURS_DATA) return;

        // Convert "11:00 AM" format to ISO "HH:mm" for Schema.org
        const formatToISO = (t) => {
            if (!t || t === 'Closed') return null;
            const parts = t.split(' ');
            if (parts.length < 2) return null;
            let [hours, minutes] = parts[0].split(':');
            const modifier = parts[1];
            
            if (hours === '12') hours = '00';
            if (modifier === 'PM') hours = parseInt(hours, 10) + 12;
            return `${hours.toString().padStart(2, '0')}:${minutes}`;
        };

        const weekdays = new Set(['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday']);
        const spec = isWithinSeason() ? (HOURS_DATA.regular || []).map(entry => {
            if (!weekdays.has(entry.day)) return null;
            const opens = formatToISO(entry.open);
            const closes = formatToISO(entry.close);
            
            if (!opens || !closes) return null;

            return {
                "@type": "OpeningHoursSpecification",
                "dayOfWeek": entry.day,
                "opens": opens,
                "closes": closes
            };
        }).filter(item => item !== null) : [];

        const jsonLd = {
            "@context": "https://schema.org",
            "@type": "Resort",
            "name": "Gary's Family Resort",
            "image": "https://garysfamilyresort.com/assets/images/logo.png",
            "url": "https://garysfamilyresort.com",
            "telephone": "+1-814-274-9401",
            "email": "garysfamilyresort@gmail.com",
            "address": {
                "@type": "PostalAddress",
                "streetAddress": "156 Cherry Springs Road",
                "addressLocality": "Coudersport",
                "addressRegion": "PA",
                "postalCode": "16915",
                "addressCountry": "US"
            }
        };

        if (spec.length > 0) jsonLd.openingHoursSpecification = spec;

        const script = document.createElement('script');
        script.type = 'application/ld+json';
        script.text = JSON.stringify(jsonLd);
        document.head.appendChild(script);
    }
    
    injectStructuredData();
});
