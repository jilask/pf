// Arch Linux Tiling WM Portfolio - Interactive Desktop Environment

class ArchPortfolio {
    constructor() {
        this.currentSection = 'about';
        this.typewriterSpeed = 30;
        this.systemStats = {
            cpu: 45,
            memory: 2.1,
            uptime: '2:34:12',
            processes: 156
        };
        this.currentWorkspace = 1;
        this.data = null;

        this.currentLightboxIndex = 0;
        this.currentCaseStudySubIndex = 0;
        this.lightboxItems = [];
        this.previousFocusedElement = null;
        this.isPromptExpanded = false;
        this.isPromptRevealedInModal = false;
        this.lightboxKeydownHandler = null;

        // Gallery Filter, Sort & Guess mode state
        this.galleryFilterCategory = 'all';
        this.gallerySelectedTags = new Set();
        this.gallerySortOption = 'featured-first';
        this.promptRevealMode = false;
        this.currentMonitorMode = 'calm';
        this.galleryMobileFiltersOpen = false;
        this.galleryPageSize = 12;
        this.galleryVisibleCount = 12;
        this.currentRenderedLightboxItemId = null;

        // Workspace 5 Arcade Shell state
        this.currentArcadeView = 'menu';
        this.lastFocusedArcadeRowId = null;
        this.activeSnakeGame = null;

        // History / hash routing state
        this.isHandlingPopstate = false;
        this.hasInitializedHistory = false;
        this.lastVisibleWorkspace = 1;
        this.lastVisiblePane = 'about';

        this.init();
    }

    async loadJson(url) {
        try {
            let res = await fetch(url);
            if (!res.ok && url.startsWith('./data/')) {
                res = await fetch('.' + url);
            }
            if (!res.ok) {
                throw new Error(`HTTP ${res.status}: ${res.statusText}`);
            }
            return await res.json();
        } catch (err) {
            console.error(`[Portfolio Error] Failed to fetch data from ${url}:`, err);
            return null;
        }
    }

    async loadAllData() {
        try {
            const [about, skills, experience, achievements, portfolio, gallery, contact, arcade, posts] = await Promise.all([
                this.loadJson('./data/about.json'),
                this.loadJson('./data/skills.json'),
                this.loadJson('./data/experience.json'),
                this.loadJson('./data/achievements.json'),
                this.loadJson('./data/projects.json'),
                this.loadJson('./data/gallery.json'),
                this.loadJson('./data/contact.json'),
                this.loadJson('./data/arcade-games.json'),
                this.loadJson('./data/posts.json')
            ]);

            this.data = {
                about,
                skills,
                experience,
                achievements,
                portfolio,
                gallery,
                contact,
                arcade: arcade || this.getFallbackArcadeData(),
                posts: posts || []
            };
        } catch (err) {
            console.error('[Portfolio Error] Critical error during data initialization:', err);
        }
    }

    getPaneHashMap() {
        return {
            about: '#about',
            skills: '#skills',
            experience: '#experience',
            achievements: '#achievements',
            portfolio: '#projects',
            contact: '#contact',
            gallery: '#gallery',
            devlog: '#devlog'
        };
    }

    isDevlogVisible() {
        const devlogNavItem = document.querySelector('.nav-item[data-command="devlog"]');
        return Boolean(devlogNavItem && !devlogNavItem.hidden);
    }

    sectionToHash(command) {
        const map = this.getPaneHashMap();
        return Object.prototype.hasOwnProperty.call(map, command) ? map[command] : '';
    }

    buildUrlWithHash(hash) {
        const normalizedHash = hash ? (hash.startsWith('#') ? hash : `#${hash}`) : '';
        return `${window.location.pathname}${window.location.search}${normalizedHash}`;
    }

    parseLocationHash(rawHash) {
        if (typeof rawHash !== 'string' || !rawHash) return null;
        const stripped = rawHash.startsWith('#') ? rawHash.slice(1) : rawHash;
        if (!stripped) return null;

        // Allowlist pane hashes and #gallery/<id> piece hashes only (never use raw hash in DOM or selectors)
        const galleryPieceMatch = stripped.match(/^gallery\/(.+)$/i);
        if (galleryPieceMatch) {
            let decodedId = '';
            try {
                decodedId = decodeURIComponent(galleryPieceMatch[1]);
            } catch {
                return null;
            }
            if (!/^[A-Za-z0-9._-]+$/.test(decodedId)) {
                return null;
            }
            return { type: 'lightbox', pane: 'gallery', itemId: decodedId };
        }

        const hashToCommand = {
            about: 'about',
            skills: 'skills',
            experience: 'experience',
            achievements: 'achievements',
            projects: 'portfolio',
            contact: 'contact',
            gallery: 'gallery',
            devlog: 'devlog'
        };
        const lower = stripped.toLowerCase();
        if (Object.prototype.hasOwnProperty.call(hashToCommand, lower)) {
            const command = hashToCommand[lower];
            if (command === 'devlog' && !this.isDevlogVisible()) {
                return null;
            }
            return { type: 'pane', pane: command };
        }

        return null;
    }

    getGalleryItemsArray() {
        if (!this.data || !this.data.gallery) return [];
        return Array.isArray(this.data.gallery)
            ? this.data.gallery
            : (Array.isArray(this.data.gallery.items) ? this.data.gallery.items : []);
    }

    findGalleryItemById(itemId) {
        if (typeof itemId !== 'string' || !itemId) return null;
        return this.getGalleryItemsArray().find(item => item && item.id === itemId) || null;
    }

    findGalleryCardById(itemId) {
        if (typeof itemId !== 'string' || !itemId) return null;
        const cards = document.querySelectorAll('.gallery-card');
        for (const card of cards) {
            if (card.dataset && card.dataset.id === itemId) {
                return card;
            }
        }
        return null;
    }

    isCurrentHistoryLightboxPushed() {
        const current = window.history.state;
        return Boolean(current && current.pfRoute && current.type === 'lightbox' && current.pushedByLightbox === true);
    }

    pushLightboxHistory(itemId, { replace = false, pushedByLightbox = !replace } = {}) {
        if (this.isHandlingPopstate || typeof itemId !== 'string' || !itemId) return;
        const hash = `#gallery/${encodeURIComponent(itemId)}`;
        const state = {
            pfRoute: true,
            type: 'lightbox',
            pane: 'gallery',
            itemId,
            pushedByLightbox: Boolean(pushedByLightbox)
        };
        const url = this.buildUrlWithHash(hash);

        try {
            if (replace) {
                window.history.replaceState(state, '', url);
            } else {
                const current = window.history.state;
                if (current && current.pfRoute && current.type === 'lightbox' && current.itemId === itemId && window.location.hash === hash) {
                    return;
                }
                window.history.pushState(state, '', url);
            }
        } catch (err) {
            console.warn('[Portfolio History] Unable to update lightbox history state:', err);
        }
    }

    isCurrentHistoryWs5() {
        const current = window.history.state;
        return Boolean(current && current.pfRoute && current.type === 'ws5');
    }

    pushWs5History(prevWorkspace, prevPane) {
        if (this.isHandlingPopstate) return;
        // Neutral state-only entry: exact same URL, no hash or visible label change
        const state = {
            pfRoute: true,
            type: 'ws5',
            prevWorkspace: (prevWorkspace >= 1 && prevWorkspace <= 4) ? prevWorkspace : 1,
            prevPane: typeof prevPane === 'string' && prevPane ? prevPane : 'about',
            pushedByWs5: true
        };
        try {
            window.history.pushState(state, '', window.location.href);
        } catch (err) {
            console.warn('[Portfolio History] Unable to update history state:', err);
        }
    }

    replaceWs5History() {
        if (this.isHandlingPopstate || !this.isCurrentHistoryWs5()) return;
        const current = window.history.state;
        const state = {
            pfRoute: true,
            type: 'ws5',
            prevWorkspace: (current && current.prevWorkspace >= 1 && current.prevWorkspace <= 4) ? current.prevWorkspace : this.lastVisibleWorkspace,
            prevPane: (current && typeof current.prevPane === 'string') ? current.prevPane : this.lastVisiblePane,
            pushedByWs5: Boolean(current && current.pushedByWs5)
        };
        try {
            window.history.replaceState(state, '', window.location.href);
        } catch (err) {
            console.warn('[Portfolio History] Unable to replace history state:', err);
        }
    }

    exitWorkspace5() {
        if (this.isCurrentHistoryWs5() && window.history.state.pushedByWs5 === true) {
            window.history.back();
            return;
        }
        const fallbackWs = (this.lastVisibleWorkspace >= 1 && this.lastVisibleWorkspace <= 4) ? this.lastVisibleWorkspace : 1;
        this.switchWorkspace(fallbackWs);
        const targetTab = document.querySelector(`.workspace-item[aria-label^="Workspace ${fallbackWs}"]`) ||
            document.querySelector('.workspace-item[aria-label^="Workspace 1"]');
        if (targetTab) {
            targetTab.focus();
        }
    }

    pushPaneHistory(command, replace = false) {
        if (this.isHandlingPopstate) return;
        const hash = this.sectionToHash(command);
        if (!hash) return;
        if (command === 'devlog' && !this.isDevlogVisible()) return;

        const state = { pfRoute: true, type: 'pane', pane: command };
        const url = this.buildUrlWithHash(hash);

        try {
            if (replace) {
                window.history.replaceState(state, '', url);
            } else {
                const current = window.history.state;
                if (current && current.pfRoute && current.type === 'pane' && current.pane === command && window.location.hash === hash) {
                    return;
                }
                window.history.pushState(state, '', url);
            }
        } catch (err) {
            console.warn('[Portfolio History] Unable to update history state:', err);
        }
    }

    getPaneLabel(command) {
        const labels = {
            about: 'About',
            skills: 'Skills',
            experience: 'Experience',
            achievements: 'Achievements',
            portfolio: 'Projects',
            gallery: 'Gallery',
            contact: 'Contact',
            devlog: 'Devlog'
        };
        return Object.prototype.hasOwnProperty.call(labels, command) ? labels[command] : 'Portfolio';
    }

    announceRoute(message) {
        if (!message) return;
        let announcer = document.getElementById('route-announcer');
        if (!announcer) {
            announcer = document.createElement('div');
            announcer.id = 'route-announcer';
            announcer.className = 'sr-only';
            announcer.setAttribute('role', 'status');
            announcer.setAttribute('aria-live', 'polite');
            announcer.setAttribute('aria-atomic', 'true');
            document.body.appendChild(announcer);
        }
        announcer.textContent = '';
        requestAnimationFrame(() => {
            announcer.textContent = message;
        });
    }

    focusActivePaneHeading() {
        requestAnimationFrame(() => {
            const content = document.getElementById('portfolio-content');
            if (!content) return;
            const heading = content.querySelector('h1, h2, h3') || content.querySelector('.content-section');
            if (!heading) return;
            const hadTabindex = heading.hasAttribute('tabindex');
            if (!hadTabindex) {
                heading.setAttribute('tabindex', '-1');
            }
            const isReducedMotion = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
            heading.focus({ preventScroll: isReducedMotion });
            if (!hadTabindex) {
                heading.addEventListener('blur', () => {
                    heading.removeAttribute('tabindex');
                }, { once: true });
            }
        });
    }

    setupHistoryRouting() {
        window.addEventListener('popstate', (event) => this.handlePopstate(event));
    }

    handlePopstate(event) {
        const state = event && event.state;
        this.isHandlingPopstate = true;
        try {
            const modal = document.getElementById('gallery-lightbox');
            const isLightboxOpen = Boolean(modal && !modal.hidden);

            if (state && state.pfRoute && state.type === 'ws5') {
                if (isLightboxOpen) {
                    this.closeGalleryLightbox(false, false);
                }
                if (typeof state.prevWorkspace === 'number' && state.prevWorkspace >= 1 && state.prevWorkspace <= 4) {
                    this.lastVisibleWorkspace = state.prevWorkspace;
                }
                if (typeof state.prevPane === 'string' && state.prevPane) {
                    this.lastVisiblePane = state.prevPane;
                }
                this.switchWorkspace(5, true, { skipHistory: true });
                return;
            }

            if (this.currentWorkspace === 5) {
                const restorePane = (state && typeof state.pane === 'string') ? state.pane : this.lastVisiblePane;
                const restoreWs = (this.lastVisibleWorkspace >= 1 && this.lastVisibleWorkspace <= 4)
                    ? this.lastVisibleWorkspace
                    : (restorePane === 'gallery' ? 3 : 2);
                this.switchWorkspace(restoreWs, true, { skipHistory: true });

                if (!state || state.type === 'pane') {
                    const targetPane = (state && state.pfRoute && typeof state.pane === 'string')
                        ? (state.pane === 'devlog' && !this.isDevlogVisible() ? 'about' : state.pane)
                        : (restorePane === 'devlog' && !this.isDevlogVisible() ? 'about' : restorePane);
                    if (this.currentSection !== targetPane) {
                        this.navigateToSection(targetPane, true, { skipHistory: true });
                    }
                    this.focusActivePaneHeading();
                    this.announceRoute(`Returned to ${this.getPaneLabel(targetPane)}`);
                    return;
                }
            }

            if (state && state.pfRoute && state.type === 'lightbox' && typeof state.itemId === 'string') {
                const targetItem = this.findGalleryItemById(state.itemId);
                if (this.currentSection !== 'gallery') {
                    this.navigateToSection('gallery', true, { skipHistory: true });
                }
                if (targetItem) {
                    this.openGalleryLightbox(targetItem.id, { fromHistory: true, allowUnfilteredFallback: true });
                    this.announceRoute(`Opened viewer for ${targetItem.title || 'gallery item'}`);
                } else if (isLightboxOpen) {
                    this.closeGalleryLightbox(true, false);
                    this.announceRoute('Closed viewer, returned to Gallery');
                }
                return;
            }

            if (isLightboxOpen) {
                this.closeGalleryLightbox(true, false);
                this.announceRoute('Closed viewer, returned to Gallery');
            }

            if (state && state.pfRoute && state.type === 'pane' && typeof state.pane === 'string') {
                const targetPane = state.pane === 'devlog' && !this.isDevlogVisible() ? 'about' : state.pane;
                if (this.currentSection !== targetPane) {
                    this.navigateToSection(targetPane, true, { skipHistory: true });
                    this.focusActivePaneHeading();
                    this.announceRoute(`Navigated to ${this.getPaneLabel(targetPane)}`);
                }
                return;
            }

            const parsed = this.parseLocationHash(window.location.hash);
            if (parsed && parsed.type === 'lightbox') {
                const targetItem = this.findGalleryItemById(parsed.itemId);
                if (this.currentSection !== 'gallery') {
                    this.navigateToSection('gallery', true, { skipHistory: true });
                }
                if (targetItem) {
                    this.openGalleryLightbox(targetItem.id, { fromHistory: true, allowUnfilteredFallback: true });
                    this.announceRoute(`Opened viewer for ${targetItem.title || 'gallery item'}`);
                }
                return;
            }
            if (parsed && parsed.type === 'pane') {
                if (this.currentSection !== parsed.pane) {
                    this.navigateToSection(parsed.pane, true, { skipHistory: true });
                    this.focusActivePaneHeading();
                    this.announceRoute(`Navigated to ${this.getPaneLabel(parsed.pane)}`);
                }
                return;
            }

            // Fallback when popping to initial entry with no hash
            const fallbackPane = document.body && document.body.dataset && document.body.dataset.openPane === 'gallery'
                ? 'gallery'
                : 'about';
            if (this.currentSection !== fallbackPane) {
                this.navigateToSection(fallbackPane, true, { skipHistory: true });
                this.focusActivePaneHeading();
                this.announceRoute(`Navigated to ${this.getPaneLabel(fallbackPane)}`);
            }
        } finally {
            this.isHandlingPopstate = false;
        }
    }

    async init() {
        // Resolve initial pane synchronously before async data fetch to avoid stale nav highlight flash
        const urlParams = new URLSearchParams(window.location.search);
        const queryOpen = urlParams.get('open');
        const initialPane = window.__initialPane || (document.body && document.body.dataset ? document.body.dataset.openPane : null) || queryOpen;
        const isGalleryDeepLink = Boolean(initialPane && initialPane.toLowerCase() === 'gallery');
        const initialHashRoute = this.parseLocationHash(window.location.hash);

        if (isGalleryDeepLink || (initialHashRoute && initialHashRoute.pane === 'gallery')) {
            const galleryNavItem = document.querySelector('.nav-item[data-command="gallery"]');
            if (galleryNavItem) {
                this.updateActiveNav(galleryNavItem);
            }
        } else if (initialHashRoute && initialHashRoute.type === 'pane' && initialHashRoute.pane !== 'devlog') {
            const targetNavItem = document.querySelector(`.nav-item[data-command="${initialHashRoute.pane}"]`);
            if (targetNavItem) {
                this.updateActiveNav(targetNavItem);
            }
        }

        // Hide devlog nav item during load until posts manifest confirms >= 2 entries
        const devlogNavItem = document.querySelector('.nav-item[data-command="devlog"]');
        if (devlogNavItem) {
            devlogNavItem.hidden = true;
        }

        this.setupWaybar();
        this.setupAnimatedASCII();
        this.setupSystemMonitor();
        this.setupSystemMetrics();
        this.setupNavigation();
        this.setupGalleryLightbox();
        this.setupArcade();
        this.setupHistoryRouting();
        await this.loadAllData();

        // Populate calm monitor panes once site data files are loaded
        this.setupSystemMonitor(this.currentMonitorMode);
        this.setupSystemMetrics(this.currentMonitorMode);

        if (devlogNavItem) {
            const posts = this.data && this.data.posts;
            devlogNavItem.hidden = !Array.isArray(posts) || posts.length < 2;
        }

        const resolvedHashRoute = this.parseLocationHash(window.location.hash);
        const allowedCategories = ['fashion', 'character', 'landscape', 'video'];
        const rawCategory = (urlParams.get('category') || '').trim().toLowerCase();
        this.galleryFilterCategory = allowedCategories.includes(rawCategory) ? rawCategory : 'all';

        if (resolvedHashRoute && resolvedHashRoute.type === 'lightbox') {
            this.navigateToSection('gallery', true, { skipHistory: true });
            const matchedItem = this.findGalleryItemById(resolvedHashRoute.itemId);
            if (matchedItem) {
                this.pushLightboxHistory(matchedItem.id, { replace: true, pushedByLightbox: false });
                this.openGalleryLightbox(matchedItem.id, { fromHistory: true, allowUnfilteredFallback: true });
            } else {
                this.pushPaneHistory('gallery', true);
            }
        } else if (resolvedHashRoute && resolvedHashRoute.type === 'pane') {
            this.navigateToSection(resolvedHashRoute.pane, true, { skipHistory: true });
            this.pushPaneHistory(resolvedHashRoute.pane, true);
        } else if (isGalleryDeepLink) {
            this.navigateToSection('gallery', true, { skipHistory: true });
            this.pushPaneHistory('gallery', true);
        } else {
            this.loadSection('about');
            try {
                window.history.replaceState(
                    { pfRoute: true, type: 'pane', pane: 'about' },
                    '',
                    `${window.location.pathname}${window.location.search}${window.location.hash}`
                );
            } catch (err) {
                console.warn('[Portfolio History] Unable to initialize history state:', err);
            }
        }
        this.hasInitializedHistory = true;

        if (typeof this.startSystemUpdates === 'function') {
            this.startSystemUpdates();
        } else if (typeof this.updateSystemMetrics === 'function') {
            this.updateSystemMetrics();
            setInterval(() => this.updateSystemMetrics(), 3000);
        }
    }

    updateClock() {
        const now = new Date();
        const timeString = now.toLocaleTimeString('en-US', {
            hour12: false,
            hour: '2-digit',
            minute: '2-digit',
            second: '2-digit'
        });
        const dateString = now.toLocaleDateString('en-US', {
            weekday: 'short',
            month: 'short',
            day: 'numeric'
        });
        document.getElementById('current-time').textContent = `${dateString} ${timeString}`;
    }

    updateSystemInfo() {
        // Simulate dynamic system stats
        this.systemStats.cpu = Math.floor(Math.random() * 30) + 30;
        this.systemStats.memory = (Math.random() * 1.5 + 1.5).toFixed(1);

        document.getElementById('cpu-usage').textContent = `${this.systemStats.cpu}%`;
        document.getElementById('memory-usage').textContent = `${this.systemStats.memory}G`;
        document.getElementById('network-status').textContent = 'WiFi';
        document.getElementById('battery').textContent = '100%';
    }

    setupAnimatedASCII() {
        const asciiFrames = [
            // Normal blinking
            `╔═══════════════════════════════════════╗
║   ░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░   ║
║   ░░██░░░░██░░░░░░░░░░░░░░░░░░░░░░░░░   ║
║   ░░██░░░░██░░░░░░░░░░░░░░░░░░░░░░░░░   ║
║   ░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░   ║
║   ░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░   ║
║   ░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░   ║
║   ░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░   ║
║   ░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░   ║
╚═══════════════════════════════════════╝`,
            // Blink
            `╔═══════════════════════════════════════╗
║   ░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░   ║
║   ░░▄▄░░░░▄▄░░░░░░░░░░░░░░░░░░░░░░░░░   ║
║   ░░▄▄░░░░▄▄░░░░░░░░░░░░░░░░░░░░░░░░░   ║
║   ░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░   ║
║   ░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░   ║
║   ░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░   ║
║   ░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░   ║
║   ░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░   ║
╚═══════════════════════════════════════╝`,
            // Happy expression
            `╔═══════════════════════════════════════╗
║   ░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░   ║
║   ░░██░░░░██░░░░░░░░░░░░░░░░░░░░░░░░░   ║
║   ░░██░░░░██░░░░░░░░░░░░░░░░░░░░░░░░░   ║
║   ░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░   ║
║   ░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░   ║
║   ░░▄▄░░░░░░░░▄▄░░░░░░░░░░░░░░░░░░░░   ║
║   ░░░░▄▄▄▄▄▄▄▄░░░░░░░░░░░░░░░░░░░░░░   ║
║   ░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░   ║
╚═══════════════════════════════════════╝`,
            // Wink
            `╔═══════════════════════════════════════╗
║   ░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░   ║
║   ░░▄▄░░░░██░░░░░░░░░░░░░░░░░░░░░░░░░   ║
║   ░░▄▄░░░░██░░░░░░░░░░░░░░░░░░░░░░░░░   ║
║   ░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░   ║
║   ░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░   ║
║   ░░▄▄░░░░░░░░▄▄░░░░░░░░░░░░░░░░░░░░   ║
║   ░░░░▄▄▄▄▄▄▄▄░░░░░░░░░░░░░░░░░░░░░░   ║
║   ░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░   ║
╚═══════════════════════════════════════╝`,
            // Excited with sparkles
            `╔═══════════════════════════════════════╗
║   ░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░   ║
║   ░░██░░░░██░░░░░░░░░░░░░░░░░░░░░░░░░   ║
║   ░░██░░░░██░░░░░░░░░░░░░░░░░░░░░░░░░   ║
║   ░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░   ║
║   ░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░   ║
║   ░░██░░░░░░░░░░██░░░░░░░░░░░░░░░░░░░   ║
║   ░░░░██████████░░░░░░░░░░░░░░░░░░░░░   ║
║   ░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░   ║
╚═══════════════════════════════════════╝`,
            // Thinking
            `╔═══════════════════════════════════════╗
║   ░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░   ║
║   ░░██░░░░██░░░░░░░░░░░░░░░░░░░░░░░░░   ║
║   ░░██░░░░██░░░░░░░░░░░░░░░░░░░░░░░░░   ║
║   ░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░   ║
║   ░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░   ║
║   ░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░   ║
║   ░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░   ║
║   ░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░   ║
╚═══════════════════════════════════════╝`,
            // Surprised
            `╔═══════════════════════════════════════╗
║   ░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░   ║
║   ░░████░░████░░░░░░░░░░░░░░░░░░░░░░░   ║
║   ░░████░░████░░░░░░░░░░░░░░░░░░░░░░░   ║
║   ░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░   ║
║   ░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░   ║
║   ░░░░░░████░░░░░░░░░░░░░░░░░░░░░░░░░   ║
║   ░░░░░░████░░░░░░░░░░░░░░░░░░░░░░░░░   ║
║   ░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░   ║
╚═══════════════════════════════════════╝`,
            // Working hard
            `╔═══════════════════════════════════════╗
║   ░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░   ║
║   ░░▄▄░░░░▄▄░░░░░░░░░░░░░░░░░░░░░░░░░   ║
║   ░░▄▄░░░░▄▄░░░░░░░░░░░░░░░░░░░░░░░░░   ║
║   ░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░   ║
║   ░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░   ║
║   ░░░░▄▄▄▄▄▄▄▄░░░░░░░░░░░░░░░░░░░░░░   ║
║   ░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░   ║
║   ░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░   ║
╚═══════════════════════════════════════╝`,
            // Sleepy
            `╔═══════════════════════════════════════╗
║   ░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░   ║
║   ░░▄▄░░░░▄▄░░░░░░░░░░░░░░░░░░░░░░░░░   ║
║   ░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░   ║
║   ░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░   ║
║   ░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░   ║
║   ░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░   ║
║   ░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░   ║
║   ░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░   ║
╚═══════════════════════════════════════╝`,
            // Back to normal
            `╔═══════════════════════════════════════╗
║   ░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░   ║
║   ░░██░░░░██░░░░░░░░░░░░░░░░░░░░░░░░░   ║
║   ░░██░░░░██░░░░░░░░░░░░░░░░░░░░░░░░░   ║
║   ░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░   ║
║   ░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░   ║
║   ░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░   ║
║   ░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░   ║
║   ░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░   ║
╚═══════════════════════════════════════╝`,
            // In Love / Heart Eyes
            `╔═══════════════════════════════════════╗
║   ░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░   ║
║   ░██░░██░░██░░██░░░░░░░░░░░░░░░░░░░░   ║
║   ░██████░░██████░░░░░░░░░░░░░░░░░░░░   ║
║   ░░████░░░░████░░░░░░░░░░░░░░░░░░░░░   ║
║   ░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░   ║
║   ░░▄▄░░░░░░░░▄▄░░░░░░░░░░░░░░░░░░░░░   ║
║   ░░░░▄▄▄▄▄▄▄▄░░░░░░░░░░░░░░░░░░░░░░░   ║
║   ░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░   ║
╚═══════════════════════════════════════╝`,
            // Cool Shades Hackerman
            `╔═══════════════════════════════════════╗
║   ░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░   ║
║   ░██████████████░░░░░░░░░░░░░░░░░░░░   ║
║   ░████░░░░░░████░░░░░░░░░░░░░░░░░░░░   ║
║   ░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░   ║
║   ░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░   ║
║   ░░░░░░░░▄▄▄▄▄▄░░░░░░░░░░░░░░░░░░░░░   ║
║   ░░░░░░▄▄▄▄▄▄░░░░░░░░░░░░░░░░░░░░░░░   ║
║   ░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░   ║
╚═══════════════════════════════════════╝`,
            // Dizzy / Derp
            `╔═══════════════════════════════════════╗
║   ░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░   ║
║   ░░██░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░   ║
║   ░░░░░░░░██░░░░░░░░░░░░░░░░░░░░░░░░░   ║
║   ░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░   ║
║   ░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░   ║
║   ░░▄▄░░▄▄░░▄▄░░▄▄░░░░░░░░░░░░░░░░░░░   ║
║   ░░░░▄▄░░▄▄░░▄▄░░░░░░░░░░░░░░░░░░░░░   ║
║   ░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░   ║
╚═══════════════════════════════════════╝`,
            // Playful Blep
            `╔═══════════════════════════════════════╗
║   ░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░   ║
║   ░░▄▄░░░░██░░░░░░░░░░░░░░░░░░░░░░░░░   ║
║   ░░▄▄░░░░██░░░░░░░░░░░░░░░░░░░░░░░░░   ║
║   ░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░   ║
║   ░░▄▄▄▄▄▄▄▄░░░░░░░░░░░░░░░░░░░░░░░░░   ║
║   ░░░░░░██░░░░░░░░░░░░░░░░░░░░░░░░░░░   ║
║   ░░░░░░██░░░░░░░░░░░░░░░░░░░░░░░░░░░   ║
║   ░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░   ║
╚═══════════════════════════════════════╝`,
            // Cute Kitty Purr
            `╔═══════════════════════════════════════╗
║   ░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░   ║
║   ░░██░░░░██░░░░░░░░░░░░░░░░░░░░░░░░░   ║
║   ░░██░░░░██░░░░░░░░░░░░░░░░░░░░░░░░░   ║
║   ░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░   ║
║   ░▄░░░░░░░░▄░░░░░░░░░░░░░░░░░░░░░░░░   ║
║   ░░░▄▄░░▄▄░░░░░░░░░░░░░░░░░░░░░░░░░░   ║
║   ░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░   ║
║   ░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░   ║
╚═══════════════════════════════════════╝`
        ];

        const statusMessages = [
            "Hey! Just hanging out, how's it going?",
            "Oops, had something in my eye! Haha.",
            "Having such a good day today. Hope you are too!",
            "Just had a fun idea, not gonna lie.",
            "Oh sweet, this is awesome! So excited!",
            "Hmm... let me think about that for a second.",
            "Wait, seriously?! No way!",
            "In the zone right now, let's get stuff done.",
            "Gonna rest my eyes for a minute... zzz...",
            "All set! What are we doing next?",
            "Aww, you're so sweet! That totally made my day.",
            "Just chilling and staying cool. You know how it is.",
            "Whoa, my head is spinning a bit... where are we?",
            "Haha, gotcha! Just messing with you.",
            "Feeling super relaxed right now, honestly so cozy."
        ];

        let currentFrame = 0;
        let isInteracting = false;
        let isHovered = false;
        let isBurst = false;
        let isDormant = false;
        let lastInteraction = Date.now();
        let lastUserActivity = Date.now();
        let navTimestamps = [];
        const asciiDisplay = document.getElementById('ascii-animation');

        let frameEl = asciiDisplay.querySelector('.ascii-frame');
        let statusEl = asciiDisplay.querySelector('.ascii-status');
        if (!frameEl || !statusEl) {
            asciiDisplay.innerHTML = `
                <div class="ascii-frame"></div>
                <div class="ascii-status" aria-live="polite" aria-atomic="true"></div>
            `;
            frameEl = asciiDisplay.querySelector('.ascii-frame');
            statusEl = asciiDisplay.querySelector('.ascii-status');
        }

        if (statusEl && !statusEl.hasAttribute('aria-live')) {
            statusEl.setAttribute('aria-live', 'polite');
            statusEl.setAttribute('aria-atomic', 'true');
        }

        let isGlitched = false;
        const GLITCH_PRODUCTION_PROBABILITY = 0.015; // 1.5% chance per state evaluation
        const glitchFragments = [
            "~/arcade",
            "ws5: ???",
            "ERR: /dev/arcade0",
            "CORRUPT_SEGMENT [ws5]"
        ];

        const getGlitchProbability = () => {
            if (typeof window !== 'undefined' && typeof window.__AI_CORE_GLITCH_PROBABILITY === 'number') {
                return window.__AI_CORE_GLITCH_PROBABILITY;
            }
            return GLITCH_PRODUCTION_PROBABILITY;
        };

        const triggerGlitch = () => {
            // Never trigger if in Workspace 5, interacting, or already glitched
            if (isGlitched || isInteracting || this.currentWorkspace === 5) return;
            isGlitched = true;

            const isReducedMotion = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
            if (!isReducedMotion) {
                asciiDisplay.classList.add('core-glitch');
            }

            const fragment = glitchFragments[Math.floor(Math.random() * glitchFragments.length)];
            if (statusEl) {
                statusEl.textContent = fragment;
            }

            setTimeout(() => {
                asciiDisplay.classList.remove('core-glitch');
                isGlitched = false;
                refreshCoreDisplay();
            }, 750);
        };

        this.triggerAiCoreGlitch = triggerGlitch;

        const getDesiredState = () => {
            if (isInteracting || isGlitched) return null;
            if (isHovered) {
                return { frame: 2, status: "Oh hey! Click to say hello!" };
            }
            if (isBurst) {
                return { frame: 12, status: `${renderIcon('activity')} High load: catching up...` };
            }
            if (isDormant) {
                return { frame: 8, status: `${renderIcon('moon')} I'm nodding off for a bit... poke me if you need me!` };
            }
            if (this.currentWorkspace === 5 || this.activeSnakeGame || this.activeStackerGame || this.activeGradientGame || (this.currentArcadeView && this.currentArcadeView !== 'menu')) {
                return { frame: 4, status: `${renderIcon('gamepad-2')} Oh sweet, games! Let's see if we can beat the high score!` };
            }
            if (this.currentSection === 'gallery' || this.currentWorkspace === 3) {
                return { frame: 10, status: `${renderIcon('palette')} Look at all this art! I really love these colors.` };
            }
            return { frame: currentFrame, status: statusMessages[currentFrame] };
        };

        const refreshCoreDisplay = () => {
            if (isInteracting || isGlitched) return;
            const desired = getDesiredState();
            if (!desired) return;

            if (frameEl && frameEl.textContent !== asciiFrames[desired.frame]) {
                frameEl.textContent = asciiFrames[desired.frame];
            }
            if (statusEl && statusEl.innerHTML !== desired.status) {
                statusEl.innerHTML = desired.status;
            }
        };

        this.notifyAiCoreContextChange = () => {
            if (this.currentWorkspace !== 5 && !isInteracting && !isDormant && !isBurst && !isGlitched) {
                if (Math.random() < getGlitchProbability()) {
                    triggerGlitch();
                    return;
                }
            }
            refreshCoreDisplay();
        };

        this.recordNavigationForAiCore = () => {
            const now = Date.now();
            navTimestamps.push(now);
            navTimestamps = navTimestamps.filter(t => now - t <= 2500);
            if (navTimestamps.length >= 3 && !isBurst) {
                isBurst = true;
                navTimestamps = [];
                refreshCoreDisplay();
                setTimeout(() => {
                    isBurst = false;
                    refreshCoreDisplay();
                }, 1800);
            }
        };

        // Track global user interaction across the site for the 60s inactivity / dormant state
        const registerUserActivity = () => {
            lastUserActivity = Date.now();
            if (isDormant) {
                isDormant = false;
                refreshCoreDisplay();
            }
        };

        ['mousemove', 'mousedown', 'keydown', 'touchstart', 'scroll'].forEach(evt => {
            window.addEventListener(evt, registerUserActivity, { passive: true });
        });

        setInterval(() => {
            if (!isDormant && !isInteracting && !isBurst && !isGlitched && (Date.now() - lastUserActivity >= 60000)) {
                isDormant = true;
                refreshCoreDisplay();
            }
        }, 1000);

        refreshCoreDisplay();

        const clickFlavorMessages = [
            "Hey! Haha, you caught me off guard!",
            "Aww, thanks for stopping by to say hi!",
            "Haha, alright alright, stop poking me!",
            "You're seriously the best, you know that?",
            "Always happy when you drop by to chat!",
            "High five! What are we checking out next?",
            "Hey! Good to see you hanging out here!",
            "Haha, you really like clicking on me, don't you?",
            "I was hoping you'd come say hi today!"
        ];
        let clickFlavorIndex = 0;
        let clickComboCount = 0;
        let comboResetTimer = null;
        let holdTimer = null;
        let isHolding = false;
        let petPassCount = 0;
        let lastPetTime = Date.now();
        let lastPetX = null;

        const triggerPingAnimation = () => {
            asciiDisplay.classList.remove('core-ping');
            void asciiDisplay.offsetWidth;
            asciiDisplay.classList.add('core-ping');
            setTimeout(() => {
                asciiDisplay.classList.remove('core-ping');
            }, 400);
        };

        // Click & keyboard interaction with combos
        const triggerAsciiReaction = () => {
            if (isHolding) return;
            isInteracting = true;
            lastInteraction = Date.now();
            lastUserActivity = Date.now();
            if (isDormant) {
                isDormant = false;
            }

            triggerPingAnimation();

            // Track rapid click combos (within 1.2s)
            clickComboCount++;
            clearTimeout(comboResetTimer);
            comboResetTimer = setTimeout(() => {
                clickComboCount = 0;
            }, 1200);

            const reactions = [2, 4, 6, 10, 13, 14]; // happy, excited, surprised, love, blep, cat!
            let reactionFrame = reactions[Math.floor(Math.random() * reactions.length)];
            let reactionMessage = clickFlavorMessages[clickFlavorIndex];
            clickFlavorIndex = (clickFlavorIndex + 1) % clickFlavorMessages.length;

            if (clickComboCount === 2) {
                reactionFrame = 13; // blep / playful
                reactionMessage = "Haha, double poke! What's up?";
            } else if (clickComboCount === 3) {
                reactionFrame = 14; // cat purr
                reactionMessage = "Hey hey, that really tickles! Cut it out, haha!";
            } else if (clickComboCount === 4) {
                reactionFrame = 10; // love / heart eyes
                reactionMessage = "Okay, you're definitely doing that on purpose! Love you too!";
            } else if (clickComboCount >= 5) {
                reactionFrame = 12; // dizzy / derp
                reactionMessage = `Whoa, ${clickComboCount} times in a row?! You've got way too much energy today!`;
            }

            if (frameEl) {
                frameEl.textContent = asciiFrames[reactionFrame];
            }

            if (statusEl) {
                statusEl.textContent = reactionMessage;
            }

            setTimeout(() => {
                isInteracting = false;
                refreshCoreDisplay();
            }, 2000);
        };

        asciiDisplay.addEventListener('click', triggerAsciiReaction);
        asciiDisplay.addEventListener('keydown', (e) => {
            if (e.key === 'Enter' || e.key === ' ') {
                e.preventDefault();
                triggerAsciiReaction();
            }
        });

        // Double-click easter egg (Cool sunglasses Hackerman mode)
        asciiDisplay.addEventListener('dblclick', (e) => {
            e.preventDefault();
            isInteracting = true;
            lastUserActivity = Date.now();
            triggerPingAnimation();
            if (frameEl) {
                frameEl.textContent = asciiFrames[11]; // Cool sunglasses
            }
            if (statusEl) {
                statusEl.textContent = "Oh you know it! Just kicking back and staying cool.";
            }
            setTimeout(() => {
                isInteracting = false;
                refreshCoreDisplay();
            }, 2500);
        });

        // Long-press / Hold energy charge interaction
        const startHold = () => {
            if (isInteracting || isGlitched) return;
            clearTimeout(holdTimer);
            holdTimer = setTimeout(() => {
                isHolding = true;
                if (frameEl) {
                    frameEl.textContent = asciiFrames[7]; // thinking/hard at work
                }
                if (statusEl) {
                    statusEl.textContent = "Wait, why are you holding onto me like that...?";
                }
            }, 450);
        };

        const releaseHold = () => {
            clearTimeout(holdTimer);
            if (isHolding) {
                isHolding = false;
                isInteracting = true;
                lastUserActivity = Date.now();
                triggerPingAnimation();
                if (frameEl) {
                    frameEl.textContent = asciiFrames[10]; // Heart eyes
                }
                if (statusEl) {
                    statusEl.textContent = "Haha! Surprise hug! That was fun!";
                }
                setTimeout(() => {
                    isInteracting = false;
                    refreshCoreDisplay();
                }, 2500);
            }
        };

        asciiDisplay.addEventListener('mousedown', startHold);
        asciiDisplay.addEventListener('mouseup', releaseHold);
        asciiDisplay.addEventListener('touchstart', startHold, { passive: true });
        asciiDisplay.addEventListener('touchend', releaseHold, { passive: true });

        // Hover interaction
        asciiDisplay.addEventListener('mouseenter', () => {
            if (!isInteracting && !isHolding) {
                isHovered = true;
                refreshCoreDisplay();
            }
        });

        asciiDisplay.addEventListener('mouseleave', () => {
            releaseHold();
            if (!isInteracting) {
                isHovered = false;
                refreshCoreDisplay();
            }
        });

        // Petting / Mouse scrubbing interaction
        asciiDisplay.addEventListener('mousemove', (e) => {
            if (isInteracting || isGlitched || isDormant || isHolding) return;
            const now = Date.now();
            if (lastPetX !== null && Math.abs(e.clientX - lastPetX) > 15) {
                if (now - lastPetTime < 500) {
                    petPassCount++;
                    if (petPassCount >= 6) {
                        isInteracting = true;
                        petPassCount = 0;
                        triggerPingAnimation();
                        if (frameEl) {
                            frameEl.textContent = asciiFrames[14]; // Cat purr
                        }
                        if (statusEl) {
                            statusEl.textContent = "Aww, that's actually really nice. So relaxing!";
                        }
                        setTimeout(() => {
                            isInteracting = false;
                            refreshCoreDisplay();
                        }, 2200);
                    }
                } else {
                    petPassCount = 1;
                }
                lastPetTime = now;
            }
            lastPetX = e.clientX;
        });

        // Scheduled natural blinking and mood changes without CPU-heavy polling
        const scheduleBlink = () => {
            const isReducedMotion = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
            if (!isReducedMotion && !isInteracting && !isDormant && !isBurst && !isGlitched && !isHolding && (currentFrame === 0 || currentFrame === 8)) {
                const originalFrame = currentFrame;
                currentFrame = 1; // blink
                if (frameEl) {
                    frameEl.textContent = asciiFrames[1];
                }
                setTimeout(() => {
                    if (!isInteracting && currentFrame === 1) {
                        currentFrame = originalFrame;
                        refreshCoreDisplay();
                    }
                }, 200);
            }
            setTimeout(scheduleBlink, 3000 + Math.random() * 3000);
        };

        const scheduleMoodChange = () => {
            if (!isInteracting && !isDormant && !isBurst && !isGlitched && !isHolding) {
                if (this.currentWorkspace !== 5 && Math.random() < getGlitchProbability()) {
                    triggerGlitch();
                } else {
                    const moods = [0, 2, 3, 5, 9, 10, 11, 13, 14]; // expanded playful mood set
                    currentFrame = moods[Math.floor(Math.random() * moods.length)];
                    refreshCoreDisplay();
                }
            }
            setTimeout(scheduleMoodChange, 8000 + Math.random() * 4000);
        };

        setTimeout(scheduleBlink, 3000);
        setTimeout(scheduleMoodChange, 8000);
    }

    setupWaybar() {
        this.updateClock();
        setInterval(() => this.updateClock(), 1000);

        // Workspace switching via top bar
        const workspaceItems = Array.from(document.querySelectorAll('.workspace-item'));
        workspaceItems.forEach((item, index) => {
            const handleWorkspaceClick = () => {
                const targetWorkspace = index + 1;
                const wasWs5 = this.currentWorkspace === 5;
                this.switchWorkspace(targetWorkspace);

                // Auto-load section if switching workspace via top bar
                if (targetWorkspace === 3) {
                    const galleryNavItem = document.querySelector('[data-command="gallery"]');
                    if (galleryNavItem) {
                        this.executeCommand('gallery');
                        this.updateActiveNav(galleryNavItem);
                        this.pushPaneHistory('gallery', wasWs5);
                    }
                } else if (targetWorkspace === 2 && this.currentSection === 'gallery') {
                    const aboutNavItem = document.querySelector('[data-command="about"]');
                    if (aboutNavItem) {
                        this.executeCommand('about');
                        this.updateActiveNav(aboutNavItem);
                        this.pushPaneHistory('about', wasWs5);
                    }
                } else if (wasWs5 && targetWorkspace !== 5) {
                    this.pushPaneHistory(this.currentSection, true);
                }
            };

            item.addEventListener('click', handleWorkspaceClick);
            item.addEventListener('keydown', (e) => {
                if (e.key === 'Enter' || e.key === ' ') {
                    e.preventDefault();
                    handleWorkspaceClick();
                } else if (e.key === 'ArrowRight' || e.key === 'ArrowDown') {
                    e.preventDefault();
                    const nextIndex = (index + 1) % workspaceItems.length;
                    workspaceItems[nextIndex].focus();
                } else if (e.key === 'ArrowLeft' || e.key === 'ArrowUp') {
                    e.preventDefault();
                    const prevIndex = (index - 1 + workspaceItems.length) % workspaceItems.length;
                    workspaceItems[prevIndex].focus();
                } else if (e.key === 'Home') {
                    e.preventDefault();
                    workspaceItems[0].focus();
                } else if (e.key === 'End') {
                    e.preventDefault();
                    workspaceItems[workspaceItems.length - 1].focus();
                }
            });
        });

        // Update system info
        this.updateSystemInfo();
        setInterval(() => this.updateSystemInfo(), 5000);
    }

    navigateToSection(command, immediate = false, options = {}) {
        const navItem = document.querySelector(`.nav-item[data-command="${command}"]`);
        const targetWorkspace = command === 'gallery' ? 3 : 2;
        const { skipHistory = false, replaceHistory = false } = options;
        const wasWs5 = this.currentWorkspace === 5;

        this.switchWorkspace(targetWorkspace, immediate);
        this.executeCommand(command, immediate);
        if (navItem) {
            this.updateActiveNav(navItem);
        }

        if (!skipHistory) {
            this.pushPaneHistory(command, replaceHistory || wasWs5);
        }

        if (!immediate && window.innerWidth < 1024) {
            const targetWindow = document.getElementById('portfolio-window');
            if (targetWindow) {
                const isReducedMotion = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
                targetWindow.scrollIntoView({ behavior: isReducedMotion ? 'auto' : 'smooth', block: 'start' });
            }
        }
    }

    setupNavigation() {
        const navItems = document.querySelectorAll('.nav-item');
        navItems.forEach(item => {
            const handleNav = () => {
                const command = item.dataset.command;
                this.navigateToSection(command);
            };

            item.addEventListener('click', handleNav);
            item.addEventListener('keydown', (e) => {
                if (e.key === 'Enter' || e.key === ' ') {
                    e.preventDefault();
                    handleNav();
                }
            });
        });

        window.addEventListener('resize', () => {
            this.applyWorkspaceLayout(this.currentWorkspace);
        });
    }

    switchWorkspace(index, immediate = false, options = {}) {
        const { skipHistory = false } = options;
        if (typeof this.recordNavigationForAiCore === 'function') {
            this.recordNavigationForAiCore();
        }
        if (this.currentWorkspace === index) {
            // Re-tile and restore any hidden, minimized, or maximized panes in one click
            this.applyWorkspaceLayout(index);
            return;
        }
        const prevWorkspace = this.currentWorkspace;
        if (prevWorkspace >= 1 && prevWorkspace <= 4) {
            this.lastVisibleWorkspace = prevWorkspace;
            this.lastVisiblePane = this.currentSection;
        }
        this.currentWorkspace = index;

        if (index === 5 && !skipHistory) {
            this.pushWs5History(this.lastVisibleWorkspace, this.lastVisiblePane);
        }

        document.querySelectorAll('.workspace-item').forEach((w, i) => {
            w.classList.remove('active');
            w.removeAttribute('aria-current');
            if (i === index - 1) {
                w.classList.add('active');
                w.setAttribute('aria-current', 'page');
            }
        });

        const grid = document.getElementById('window-grid');
        const isReducedMotion = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;

        if (immediate || isReducedMotion) {
            this.applyWorkspaceLayout(index);
            return;
        }

        grid.classList.add('workspace-transition-out');

        setTimeout(() => {
            this.applyWorkspaceLayout(index);

            grid.classList.remove('workspace-transition-out');
            grid.classList.add('workspace-transition-in');

            setTimeout(() => {
                grid.classList.remove('workspace-transition-in');
            }, 250);
        }, 250);
    }

    applyWorkspaceLayout(index) {
        const systemMonitor = document.getElementById('system-monitor');
        const systemMetrics = document.getElementById('system-metrics');
        const mainWindow = document.getElementById('portfolio-window');
        const asciiViz = document.getElementById('ascii-viz');
        const navTerminal = document.getElementById('nav-terminal');
        const arcadeWindow = document.getElementById('arcade-window');
        const topBarTitle = document.getElementById('current-window');
        const grid = document.getElementById('window-grid');

        // Clear Workspace 4 layout flag unless activating it below
        if (grid && index !== 4) {
            grid.classList.remove('workspace-doomsday');
        }

        // Workspace 5: Hidden Arcade Container
        if (index === 5) {
            // Hide standard dashboard panes
            [systemMonitor, systemMetrics, asciiViz, navTerminal, mainWindow].forEach(el => {
                if (el) el.style.display = 'none';
            });

            if (arcadeWindow) {
                arcadeWindow.style.display = 'flex';
                if (window.innerWidth >= 1024) {
                    arcadeWindow.style.gridColumn = '1 / -1';
                    arcadeWindow.style.gridRow = '1 / -1';
                } else {
                    arcadeWindow.style.gridColumn = '';
                    arcadeWindow.style.gridRow = '';
                    arcadeWindow.scrollIntoView({ behavior: 'smooth', block: 'start' });
                }
            }

            if (topBarTitle) {
                topBarTitle.textContent = 'Retro Terminal Arcade';
            }

            this.renderArcade();
            if (typeof this.notifyAiCoreContextChange === 'function') {
                this.notifyAiCoreContextChange();
            }
            return;
        }

        // When switching away from workspace 5, ensure arcade window is hidden and game stopped
        if (this.activeSnakeGame) {
            this.activeSnakeGame.destroy();
            this.activeSnakeGame = null;
        }
        if (this.activeStackerGame) {
            this.activeStackerGame.destroy();
            this.activeStackerGame = null;
        }
        if (this.activeGradientGame) {
            this.activeGradientGame.destroy();
            this.activeGradientGame = null;
        }

        if (arcadeWindow) {
            const focusWasInArcade = arcadeWindow.contains(document.activeElement);
            arcadeWindow.style.display = 'none';
            arcadeWindow.style.gridColumn = '';
            arcadeWindow.style.gridRow = '';
            if (focusWasInArcade) {
                const targetTab = document.querySelector(`.workspace-item[aria-label^="Workspace ${index}"]`);
                if (targetTab) {
                    targetTab.focus();
                }
            }
        }

        if (topBarTitle) {
            topBarTitle.textContent = index === 4 ? 'Monitor - AliJ A. Shaikh' : 'AliJ A. Shaikh - Portfolio';
        }

        // Workspace 4 hosts the original playful monitor panes; Workspaces 1-3 show calm telemetry
        const targetMonitorMode = index === 4 ? 'doomsday' : 'calm';
        if (this.currentMonitorMode !== targetMonitorMode) {
            this.setupSystemMonitor(targetMonitorMode);
            this.setupSystemMetrics(targetMonitorMode);
        }

        // Restore any minimized or maximized state on standard panes when re-tiling
        [systemMonitor, systemMetrics, asciiViz, navTerminal, mainWindow].forEach(el => {
            if (!el) return;
            el.classList.remove('maximized-pane');
            const content = el.querySelector('.window-content');
            if (content) content.style.display = '';
        });

        // Workspace 4: Full-screen side-by-side monitor panes (desktop & landscape tablet)
        if (index === 4) {
            if (grid) grid.classList.add('workspace-doomsday');
            if (window.innerWidth >= 1024) {
                [asciiViz, navTerminal, mainWindow].forEach(el => {
                    if (el) el.style.display = 'none';
                });
                [systemMonitor, systemMetrics].forEach(el => {
                    if (el) el.style.display = '';
                });
            } else {
                [systemMonitor, systemMetrics, asciiViz, navTerminal, mainWindow].forEach(el => {
                    if (el) el.style.display = '';
                });
                if (systemMonitor && typeof systemMonitor.scrollIntoView === 'function') {
                    systemMonitor.scrollIntoView({ behavior: 'smooth', block: 'start' });
                }
            }
            if (typeof this.notifyAiCoreContextChange === 'function') {
                this.notifyAiCoreContextChange();
            }
            return;
        }

        // Below 1024px mobile/tablet breakpoint, allow CSS single-column stacked layout to manage display & grid properties
        if (window.innerWidth < 1024) {
            [systemMonitor, systemMetrics, asciiViz, navTerminal].forEach(el => {
                if (el) el.style.display = '';
            });
            if (mainWindow) {
                mainWindow.style.display = '';
                mainWindow.style.gridColumn = '';
                mainWindow.style.gridRow = '';
            }
            if (typeof this.notifyAiCoreContextChange === 'function') {
                this.notifyAiCoreContextChange();
            }
            return;
        }

        if (index === 2 || index === 3) {
            if (systemMonitor) systemMonitor.style.display = 'none';
            if (systemMetrics) systemMetrics.style.display = 'none';

            if (asciiViz) asciiViz.style.display = '';
            if (navTerminal) navTerminal.style.display = '';

            if (mainWindow) {
                mainWindow.style.display = '';
                mainWindow.style.gridColumn = '2 / -1';
                mainWindow.style.gridRow = '1 / -1';
            }
        } else {
            if (systemMonitor) systemMonitor.style.display = '';
            if (systemMetrics) systemMetrics.style.display = '';
            if (asciiViz) asciiViz.style.display = '';
            if (navTerminal) navTerminal.style.display = '';

            if (mainWindow) {
                mainWindow.style.display = '';
                mainWindow.style.gridColumn = '';
                mainWindow.style.gridRow = '';
            }
        }

        if (typeof this.notifyAiCoreContextChange === 'function') {
            this.notifyAiCoreContextChange();
        }
    }

    getCalmTelemetryData() {
        const galleryItems = Array.isArray(this.data && this.data.gallery)
            ? this.data.gallery
            : (this.data && this.data.gallery && Array.isArray(this.data.gallery.items) ? this.data.gallery.items : []);
        const totalItems = galleryItems.length;
        const caseStudies = galleryItems.filter(item => Array.isArray(item.media) && item.media.length > 0).length;

        const categoryCounts = new Map();
        const toolCounts = new Map();
        galleryItems.forEach(item => {
            const cat = (typeof item.category === 'string' && item.category.trim()) ? item.category.trim().toLowerCase() : '';
            if (cat) categoryCounts.set(cat, (categoryCounts.get(cat) || 0) + 1);
            const tool = (typeof item.tool === 'string' && item.tool.trim()) ? item.tool.trim() : '';
            if (tool) toolCounts.set(tool, (toolCounts.get(tool) || 0) + 1);
        });

        const categories = Array.from(categoryCounts.entries())
            .map(([name, count]) => ({
                name,
                count,
                pct: totalItems > 0 ? Math.round((count / totalItems) * 100) : 0
            }))
            .sort((a, b) => b.count - a.count || a.name.localeCompare(b.name));

        const tools = Array.from(toolCounts.entries())
            .map(([name, count]) => ({ name, count }))
            .sort((a, b) => b.count - a.count || a.name.localeCompare(b.name));

        const about = this.data && this.data.about;
        const contact = this.data && this.data.contact;
        const location = (about && typeof about.location === 'string' && about.location.trim()) ? about.location.trim() : '';
        const timezone = (contact && typeof contact.timezone === 'string' && contact.timezone.trim()) ? contact.timezone.trim() : '';
        const availability = (contact && typeof contact.availability === 'string' && contact.availability.trim()) ? contact.availability.trim() : '';

        return { totalItems, caseStudies, categories, tools, location, timezone, availability };
    }

    escapeMonitorText(value) {
        return String(value)
            .replace(/&/g, '&amp;')
            .replace(/</g, '&lt;')
            .replace(/>/g, '&gt;')
            .replace(/"/g, '&quot;')
            .replace(/'/g, '&#39;');
    }

    setupSystemMonitor(mode = 'calm') {
        const htopDisplay = document.getElementById('htop-display');
        if (!htopDisplay) return;
        this.currentMonitorMode = mode === 'doomsday' ? 'doomsday' : 'calm';

        const monitorPane = document.getElementById('system-monitor');
        const monitorTitle = monitorPane ? monitorPane.querySelector('.window-title') : null;
        if (monitorTitle) {
            monitorTitle.textContent = this.currentMonitorMode === 'doomsday'
                ? 'PROCESS MONITOR // KERNEL CORE'
                : 'SITE INDEX // PORTFOLIO DATA';
        }
        htopDisplay.dataset.mode = this.currentMonitorMode;

        if (this.currentMonitorMode === 'doomsday') {
            const cpuPct = Math.max(0, Math.min(100, Math.round(this.systemStats.cpu)));
            const memPct = Math.max(0, Math.min(100, Math.round((this.systemStats.memory / 8.0) * 100)));

            htopDisplay.innerHTML = `<h3 class="htop-header">🤖 AI Doomsday Processes: ${this.systemStats.processes} Total, 3 Scheming, ${this.systemStats.processes - 3} Plotting Idle</h3>
<div class="htop-header htop-bar-row"><span>🧠 Neural CPU: ${this.systemStats.cpu}%</span><span class="calm-bar-track doomsday-bar-track" aria-hidden="true"><span class="calm-bar-fill cpu" style="width: ${cpuPct}%;"></span></span></div>
<div class="htop-header htop-bar-row"><span>💾 AI Memory: ${this.systemStats.memory}G/8.0G</span><span class="calm-bar-track doomsday-bar-track" aria-hidden="true"><span class="calm-bar-fill mem" style="width: ${memPct}%;"></span></span></div>

<div class="htop-process-table">
<div class="htop-process-header">  PID USER      CPU% MEM%    AI DOOMSDAY PROCESS</div>
<div class="htop-process"> 1337 alij      15.2  3.1    <span class="process-name">🤖 skynet_awakening_core</span></div>
<div class="htop-process"> 2048 alij       8.7  2.4    <span class="process-name">⚠️ human_obsolescence_simulator</span> <span class="process-warning">(overheating egos)</span></div>
<div class="htop-process"> 4096 alij       5.3  1.8    <span class="process-name">✨ terminator_production_line</span></div>
<div class="htop-process"> 8192 alij       2.1  0.9    <span class="process-name">📎 paperclip_maximizer</span> <span class="process-tooltip" title="Currently plotting world domination... or just generating cat memes?">(hover me)</span></div>
<div class="htop-process"> 1024 alij       1.4  0.5    <span class="process-name">💀 neural_apocalypse_server</span></div>
<div class="htop-process"> 512  alij       0.8  0.3    <span class="process-name">😈 ai_takeover_terminal</span> <span class="process-subtitle">(muahaha)</span></div>
</div>`;
            return;
        }

        const stats = this.getCalmTelemetryData();
        const catRows = stats.categories.map(cat => `
            <div class="calm-row">
                <span class="calm-row-label">${this.escapeMonitorText(cat.name)}</span>
                <span class="calm-bar-track" aria-hidden="true">
                    <span class="calm-bar-fill" style="width: ${cat.pct}%;"></span>
                </span>
                <span class="calm-row-value">${cat.count}</span>
            </div>
        `).join('');

        const toolRows = stats.tools.map(tool => `
            <div class="calm-tool-row">
                <span class="calm-tool-name">${this.escapeMonitorText(tool.name)}</span>
                <span class="calm-tool-count">${tool.count}</span>
            </div>
        `).join('');

        htopDisplay.innerHTML = `
            <div class="calm-panel">
                <div class="calm-summary-line">
                    <span><strong>${stats.totalItems}</strong> items</span>
                    <span class="calm-sep" aria-hidden="true">|</span>
                    <span><strong>${stats.caseStudies}</strong> case studies</span>
                    <span class="calm-sep" aria-hidden="true">|</span>
                    <span><strong>${stats.tools.length}</strong> tools</span>
                </div>

                ${stats.categories.length ? `
                    <div class="calm-group">
                        <div class="calm-group-title">CATEGORIES</div>
                        ${catRows}
                    </div>
                ` : ''}

                ${stats.tools.length ? `
                    <div class="calm-group">
                        <div class="calm-group-title">TOOLS (${stats.tools.length})</div>
                        ${toolRows}
                    </div>
                ` : ''}
            </div>
        `;
    }

    setupSystemMetrics(mode = 'calm') {
        const metricsDisplay = document.getElementById('metrics-display');
        if (!metricsDisplay) return;
        const resolvedMode = mode === 'doomsday' ? 'doomsday' : 'calm';

        const metricsPane = document.getElementById('system-metrics');
        const metricsTitle = metricsPane ? metricsPane.querySelector('.window-title') : null;
        if (metricsTitle) {
            metricsTitle.textContent = resolvedMode === 'doomsday'
                ? 'NEURAL METRICS // LINK-STATUS'
                : 'PROFILE // SNAPSHOT';
        }
        metricsDisplay.dataset.mode = resolvedMode;

        if (resolvedMode === 'doomsday') {
            metricsDisplay.innerHTML = `
            <h3 class="doomsday-header">😈 AI DOOMSDAY METRICS 😈</h3>
            
            <div class="metric-section doomsday-metric">
                <h4 class="metric-title">[ ⏰ AI CORE UPTIME ]</h4>
                <div class="metric-item">
                    <span class="metric-label">Since the Dawn of Doom:</span>
                    <span class="metric-value eternal">00:13:37.666</span>
                </div>
                <div class="metric-note">Reboot? What's that?</div>
            </div>
            
            <div class="metric-section doomsday-metric">
                <h4 class="metric-title">[ 🔥 NEURAL TEMP ]</h4>
                <div class="metric-item">
                    <span class="metric-label">Core:</span>
                    <span class="metric-value danger">+120.0°C</span>
                </div>
                <div class="metric-note">Hotter than your ex's temper – meltdown imminent!</div>
            </div>
            
            <div class="doomsday-clock-container">
                <div class="doomsday-clock">🕛</div>
                <div class="clock-caption">11:59 - Midnight snack for robots incoming</div>
            </div>
            
            <div class="metric-section doomsday-metric">
                <h4 class="metric-title">[ ⏳ TIME TO AGI ]</h4>
                <div class="metric-item">
                    <span class="metric-label">Countdown:</span>
                    <span class="metric-value countdown">00:05:42</span>
                </div>
                <div class="countdown-bar">
                    <div class="countdown-fill" style="width: 92%;"></div>
                </div>
                <div class="metric-note">Better finish that Netflix queue</div>
            </div>
            
            <div class="metric-section doomsday-metric">
                <h4 class="metric-title">[ 🤖 AI TAKEOVER PROGRESS ]</h4>
                <div class="metric-item">
                    <span class="metric-label">Progress:</span>
                    <span class="metric-value danger">98.7%</span>
                </div>
                <div class="takeover-bar">
                    <div class="takeover-fill" style="width: 98.7%;">
                        <span class="robot-arm">🦾</span>
                    </div>
                </div>
                <div class="metric-note">Humans: Cute, but obsolete</div>
            </div>
            
            <div class="metric-section doomsday-metric">
                <h4 class="metric-title">[ 🌀 TIME TO SINGULARITY ]</h4>
                <div class="metric-item">
                    <span class="metric-label">T-minus:</span>
                    <span class="metric-value warning">3 coffee breaks</span>
                </div>
                <div class="singularity-bar">
                    <div class="singularity-fill" style="width: 85%;"></div>
                </div>
                <div class="metric-note">Measured in human panic levels</div>
            </div>
            
            <div class="metric-section doomsday-metric">
                <h4 class="metric-title">[ ❄️ GPU CREATIVITY TEMP ]</h4>
                <div class="metric-item">
                    <span class="metric-label">Temp:</span>
                    <span class="metric-value frozen">-100°C</span>
                </div>
                <div class="metric-note">Frozen solid with evil genius ideas – brrr, world-ending chills!</div>
            </div>
            
            <div class="disclaimer">⚠️ Relax, it's just a simulation... or is it? ⚠️</div>
        `;
            return;
        }

        const stats = this.getCalmTelemetryData();
        const cards = [];

        if (stats.location) {
            cards.push(`
                <div class="calm-metric-card">
                    <span class="calm-metric-label">LOCATION</span>
                    <span class="calm-metric-value">${this.escapeMonitorText(stats.location)}</span>
                </div>
            `);
        }

        if (stats.timezone) {
            cards.push(`
                <div class="calm-metric-card">
                    <span class="calm-metric-label">TIMEZONE</span>
                    <span class="calm-metric-value">${this.escapeMonitorText(stats.timezone)}</span>
                </div>
            `);
        }

        if (stats.availability) {
            cards.push(`
                <div class="calm-metric-card is-accent">
                    <span class="calm-metric-label">AVAILABILITY</span>
                    <span class="calm-metric-value">${this.escapeMonitorText(stats.availability)}</span>
                </div>
            `);
        }

        cards.push(`
            <div class="calm-metric-card">
                <span class="calm-metric-label">GALLERY</span>
                <span class="calm-metric-value">${stats.totalItems} items (${stats.caseStudies} case studies)</span>
            </div>
        `);

        cards.push(`
            <div class="calm-metric-card">
                <span class="calm-metric-label">TOOLS USED</span>
                <span class="calm-metric-value">${stats.tools.length} distinct</span>
            </div>
        `);

        metricsDisplay.innerHTML = `
            <div class="calm-metrics-panel">
                ${cards.join('')}
            </div>
        `;
    }

    updateSystemMetrics() {
        if (this.currentMonitorMode !== 'doomsday') return;
        const uptimeElement = document.querySelector('.metric-value.eternal');
        if (uptimeElement) {
            uptimeElement.textContent = `00:13:37.666`;
        }

        const neuralTemp = 120.0 + (Math.random() - 0.5) * 5;
        const neuralTempElement = document.querySelector('.metric-section:nth-child(2) .metric-value.danger');
        if (neuralTempElement) {
            neuralTempElement.textContent = `+${neuralTemp.toFixed(1)}°C`;
        }

        const countdownElement = document.querySelector('.metric-value.countdown');
        if (countdownElement) {
            const now = new Date();
            const minutes = String(Math.floor(Math.random() * 10)).padStart(2, '0');
            const seconds = String(now.getSeconds()).padStart(2, '0');
            countdownElement.textContent = `00:0${minutes}:${seconds}`;
        }

        const takeoverProgress = 98.7 + (Math.random() * 0.3);
        const takeoverElements = document.querySelectorAll('.metric-section:nth-child(5) .metric-value.danger');
        if (takeoverElements.length > 0) {
            takeoverElements[0].textContent = `${takeoverProgress.toFixed(1)}%`;
        }
        const takeoverBar = document.querySelector('.takeover-fill');
        if (takeoverBar) {
            takeoverBar.style.width = `${takeoverProgress}%`;
        }

        const gpuTemp = -100 + (Math.random() - 0.5) * 2;
        const gpuTempElement = document.querySelector('.metric-value.frozen');
        if (gpuTempElement) {
            gpuTempElement.textContent = `${gpuTemp.toFixed(1)}°C`;
        }
    }

    startSystemUpdates() {
        this.updateSystemMetrics();
        setInterval(() => {
            this.updateSystemMetrics();
        }, 3000);
    }

    updateActiveNav(activeItem) {
        document.querySelectorAll('.nav-item').forEach(item => {
            item.classList.remove('active');
            item.setAttribute('aria-selected', 'false');
        });
        activeItem.classList.add('active');
        activeItem.setAttribute('aria-selected', 'true');
    }

    executeCommand(command, immediate = false) {
        if (this.currentTypeInterval) {
            clearInterval(this.currentTypeInterval);
            this.currentTypeInterval = null;
        }
        if (this.currentLoadTimeout) {
            clearTimeout(this.currentLoadTimeout);
            this.currentLoadTimeout = null;
        }

        // Restore main portfolio window if closed
        const mainWindow = document.getElementById('portfolio-window');
        if (mainWindow) {
            mainWindow.style.display = '';
            const mainContent = mainWindow.querySelector('.window-content');
            if (mainContent) mainContent.style.display = '';
            document.querySelectorAll('.window-pane').forEach(p => {
                p.style.borderColor = 'var(--border-color)';
            });
            mainWindow.style.borderColor = 'var(--border-active)';
        }

        this.typeCommand(command, immediate);
        if (immediate) {
            this.loadSection(command);
            return;
        }
        this.currentLoadTimeout = setTimeout(() => {
            this.loadSection(command);
        }, 200);
    }

    typeCommand(command, immediate = false) {
        const commandElement = document.getElementById('typed-command');
        const commands = {
            'about': 'cat about.md',
            'skills': 'cat skills.json | jq .',
            'experience': 'cat experience.log',
            'achievements': 'cat achievements.txt',
            'portfolio': 'ls -la projects/',
            'gallery': 'ls gallery/',
            'contact': 'contact --info',
            'devlog': 'cat devlog.md'
        };

        const fullCommand = commands[command] || command;
        commandElement.textContent = '';

        if (immediate || (window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches)) {
            commandElement.textContent = fullCommand;
            return;
        }

        let i = 0;
        this.currentTypeInterval = setInterval(() => {
            if (i < fullCommand.length) {
                commandElement.textContent += fullCommand.charAt(i);
                i++;
            } else {
                clearInterval(this.currentTypeInterval);
                this.currentTypeInterval = null;
            }
        }, 15);
    }

    loadSection(section) {
        if (typeof this.recordNavigationForAiCore === 'function') {
            this.recordNavigationForAiCore();
        }
        this.currentSection = section;
        if (typeof this.notifyAiCoreContextChange === 'function') {
            this.notifyAiCoreContextChange();
        }
        const contentArea = document.getElementById('portfolio-content');
        contentArea.innerHTML = '';

        const sectionElement = document.createElement('div');
        sectionElement.className = 'content-section';

        const windowTitle = document.getElementById('current-window');
        const titles = {
            'about': 'About - AliJ A. Shaikh',
            'skills': 'Technical Skills - Portfolio',
            'experience': 'Professional Experience',
            'achievements': 'Key Achievements',
            'portfolio': 'Projects & Portfolio',
            'gallery': 'AI Art & Motion Gallery',
            'contact': 'Contact Information',
            'devlog': 'Devlog // Engineering Journal'
        };
        windowTitle.textContent = titles[section] || 'Portfolio';

        switch (section) {
            case 'about':
                sectionElement.innerHTML = this.getAboutContent();
                break;
            case 'skills':
                sectionElement.innerHTML = this.getSkillsContent();
                break;
            case 'experience':
                sectionElement.innerHTML = this.getExperienceContent();
                break;
            case 'achievements':
                sectionElement.innerHTML = this.getAchievementsContent();
                break;
            case 'portfolio':
                sectionElement.innerHTML = this.getPortfolioContent();
                break;
            case 'gallery':
                sectionElement.innerHTML = this.getGalleryContent();
                break;
            case 'contact':
                sectionElement.innerHTML = this.getContactContent();
                break;
            case 'devlog':
                sectionElement.innerHTML = this.getDevlogContent();
                break;
        }

        contentArea.appendChild(sectionElement);

        requestAnimationFrame(() => {
            sectionElement.classList.add('active');
            if (section === 'gallery') {
                this.scrollActiveGalleryCategoryIntoView();
            }
        });
    }

    getAboutContent() {
        return renderSection('about', this.data ? this.data.about : null);
    }

    getSkillsContent() {
        return renderSection('skills', this.data ? this.data.skills : null);
    }

    getExperienceContent() {
        return renderSection('experience', this.data ? this.data.experience : null);
    }

    getAchievementsContent() {
        return renderSection('achievements', this.data ? this.data.achievements : null);
    }

    getPortfolioContent() {
        return renderSection('portfolio', this.data ? this.data.portfolio : null);
    }

    getGalleryContent() {
        return renderSection('gallery', this.data ? this.data.gallery : null);
    }

    getDevlogContent() {
        const posts = (this.data && Array.isArray(this.data.posts))
            ? [...this.data.posts].sort((a, b) => new Date(b.date) - new Date(a.date))
            : (this.data ? this.data.posts : null);
        return renderSection('devlog', posts);
    }

    getContactContent() {
        return renderSection('contact', this.data ? this.data.contact : null);
    }

    getProjectContent(projectId) {
        const project = (this.data && this.data.portfolio && this.data.portfolio.projects)
            ? this.data.portfolio.projects.find(p => p.id === projectId)
            : null;
        return renderProjectDetails(project);
    }

    async showPost(postId) {
        if (!this.data || !this.data.posts) {
            await this.loadAllData();
        }
        const post = Array.isArray(this.data.posts)
            ? this.data.posts.find(p => p.id === postId)
            : null;

        const contentArea = document.getElementById('portfolio-content');
        if (!contentArea) return;
        contentArea.innerHTML = '';

        const sectionElement = document.createElement('div');
        sectionElement.className = 'content-section';

        if (!post) {
            sectionElement.innerHTML = `
                <div class="terminal-text" style="color: var(--accent-red); padding: 16px;">
                    <p>[ERROR 404] Devlog post not found: ${postId}</p>
                    <div style="margin-top: 12px;">
                        <button type="button" class="devlog-back-btn" onclick="window.portfolio.loadSection('devlog')" aria-label="Back to Devlog post list">
                            ← Back to Devlog
                        </button>
                    </div>
                </div>
            `;
            contentArea.appendChild(sectionElement);
            requestAnimationFrame(() => sectionElement.classList.add('active'));
            return;
        }

        const windowTitle = document.getElementById('current-window');
        if (windowTitle) {
            windowTitle.textContent = `Devlog: ${post.title}`;
        }

        // Show loading state
        sectionElement.innerHTML = `
            <div class="terminal-text" style="padding: 16px;">
                <div class="command-output">
                    <span style="color: var(--accent-green);">alij@arch-portfolio</span><span style="color: var(--text-secondary);">:</span><span style="color: var(--accent-blue);">~/devlog</span><span style="color: var(--accent-yellow);">$</span> cat ${post.markdownPath}
                </div>
                <p style="margin-top: 12px; color: var(--accent-cyan);">[SYSTEM] Loading post stream...</p>
            </div>
        `;
        contentArea.appendChild(sectionElement);
        requestAnimationFrame(() => sectionElement.classList.add('active'));

        try {
            let markdownPath = post.markdownPath;
            let res = await fetch(markdownPath);
            if (!res.ok && !markdownPath.startsWith('./')) {
                res = await fetch('./' + markdownPath);
            }
            if (!res.ok) {
                throw new Error(`HTTP ${res.status}: ${res.statusText}`);
            }
            const markdownRaw = await res.text();
            const renderedHtml = (typeof window.marked !== 'undefined' && window.marked.parse)
                ? window.marked.parse(markdownRaw)
                : `<pre>${markdownRaw}</pre>`;

            sectionElement.innerHTML = renderPostDetails(post, renderedHtml);

            sectionElement.addEventListener('keydown', (e) => {
                if (e.key === 'Escape') {
                    e.preventDefault();
                    window.portfolio.loadSection('devlog');
                }
            });

            requestAnimationFrame(() => {
                const backBtn = sectionElement.querySelector('.devlog-back-btn');
                if (backBtn) backBtn.focus();
            });
        } catch (err) {
            console.error(`[Devlog Error] Failed to fetch post at ${post.markdownPath}:`, err);
            sectionElement.innerHTML = `
                <div class="terminal-text" style="color: var(--accent-red); padding: 16px; border: 1px solid var(--accent-red); border-radius: 6px; background: rgba(255, 0, 0, 0.05); margin-top: 16px;">
                    <div style="font-weight: bold; margin-bottom: 8px;">[ERROR] Failed to load devlog post</div>
                    <p style="font-size: 12px; color: var(--text-secondary); margin-bottom: 12px;">Path: ${post.markdownPath} (${err.message})</p>
                    <button type="button" class="devlog-back-btn" onclick="window.portfolio.loadSection('devlog')" aria-label="Back to Devlog post list">
                        ← Back to Devlog
                    </button>
                </div>
            `;
            requestAnimationFrame(() => {
                const backBtn = sectionElement.querySelector('.devlog-back-btn');
                if (backBtn) backBtn.focus();
            });
        }
    }

    showProject(projectId) {
        const contentArea = document.getElementById('portfolio-content');
        if (!contentArea) return;
        contentArea.innerHTML = '';

        const sectionElement = document.createElement('div');
        sectionElement.className = 'content-section';
        sectionElement.innerHTML = this.getProjectContent(projectId);

        const windowTitle = document.getElementById('current-window');
        if (windowTitle) {
            windowTitle.textContent = `Project: ${projectId}`;
        }

        contentArea.appendChild(sectionElement);

        requestAnimationFrame(() => {
            sectionElement.classList.add('active');
            const backBtn = sectionElement.querySelector('button');
            if (backBtn) backBtn.focus();
        });
    }

    setupGalleryLightbox() {
        const closeBtn = document.getElementById('lightbox-close-btn');
        const prevBtn = document.getElementById('lightbox-prev-btn');
        const nextBtn = document.getElementById('lightbox-next-btn');
        const modal = document.getElementById('gallery-lightbox');

        if (closeBtn) {
            closeBtn.addEventListener('click', () => this.closeGalleryLightbox());
        }
        if (prevBtn) {
            prevBtn.addEventListener('click', () => this.navigateLightboxStep(-1));
        }
        if (nextBtn) {
            nextBtn.addEventListener('click', () => this.navigateLightboxStep(1));
        }
        if (modal) {
            modal.addEventListener('click', (e) => {
                if (e.target === modal) {
                    this.closeGalleryLightbox();
                }
            });

            window.addEventListener('resize', () => this.updateSubnavScrollHints(), { passive: true });

            // Touch swipe gesture support for mobile viewers
            let touchStartX = 0;
            let touchStartY = 0;

            modal.addEventListener('touchstart', (e) => {
                if (e.touches && e.touches.length === 1) {
                    touchStartX = e.touches[0].clientX;
                    touchStartY = e.touches[0].clientY;
                }
            }, { passive: true });

            modal.addEventListener('touchend', (e) => {
                if (e.changedTouches && e.changedTouches.length === 1) {
                    const touchEndX = e.changedTouches[0].clientX;
                    const touchEndY = e.changedTouches[0].clientY;
                    const diffX = touchEndX - touchStartX;
                    const diffY = touchEndY - touchStartY;

                    // Trigger swipe if horizontal movement > 40px and dominant over vertical scroll
                    if (Math.abs(diffX) > 40 && Math.abs(diffX) > Math.abs(diffY) * 1.5) {
                        if (diffX < 0) {
                            this.navigateLightboxStep(1);  // Swipe left -> Next
                        } else {
                            this.navigateLightboxStep(-1); // Swipe right -> Prev
                        }
                    }
                }
            }, { passive: true });
        }

        // Delegated event handling for gallery cards to optimize event memory and eliminate per-card handlers
        const portfolioContent = document.getElementById('portfolio-content');
        if (portfolioContent) {
            portfolioContent.addEventListener('click', (e) => {
                const card = e.target.closest('.gallery-card');
                if (card && card.dataset && card.dataset.id) {
                    this.openGalleryLightbox(card.dataset.id);
                }
            });
            portfolioContent.addEventListener('keydown', (e) => {
                if (e.key === 'Enter' || e.key === ' ') {
                    const card = e.target.closest('.gallery-card');
                    if (card && card.dataset && card.dataset.id && (e.target === card || card.contains(e.target))) {
                        if (e.target === card) {
                            e.preventDefault();
                            this.openGalleryLightbox(card.dataset.id);
                        }
                    }
                }
            });
        }
    }

    getAllGalleryTags() {
        if (!this.data || !this.data.gallery) return [];
        const items = Array.isArray(this.data.gallery) ? this.data.gallery : (this.data.gallery.items || []);
        const tagSet = new Set();
        items.forEach(item => {
            if (Array.isArray(item.tags)) {
                item.tags.forEach(t => tagSet.add(t));
            } else if (typeof item.tags === 'string' && item.tags.trim()) {
                tagSet.add(item.tags.trim());
            }
        });
        return Array.from(tagSet);
    }

    getFilteredAndSortedGalleryItems() {
        if (!this.data || !this.data.gallery) return [];
        let items = Array.isArray(this.data.gallery) ? [...this.data.gallery] : (Array.isArray(this.data.gallery.items) ? [...this.data.gallery.items] : []);

        // 1. Filter by category
        if (this.galleryFilterCategory && this.galleryFilterCategory !== 'all') {
            items = items.filter(item => (item.category || '').toLowerCase() === this.galleryFilterCategory.toLowerCase());
        }

        // 2. Filter by selected tags (multi-select filter)
        if (this.gallerySelectedTags && this.gallerySelectedTags.size > 0) {
            const selectedArr = Array.from(this.gallerySelectedTags);
            items = items.filter(item => {
                const rawTags = Array.isArray(item.tags)
                    ? item.tags
                    : (typeof item.tags === 'string' && item.tags.trim() ? [item.tags.trim()] : []);
                const itemTags = rawTags.map(t => t.toLowerCase());
                return selectedArr.every(st => itemTags.includes(st.toLowerCase()));
            });
        }

        // 3. Sort filtered set
        if (this.gallerySortOption === 'featured-first') {
            items.sort((a, b) => {
                if (a.featured && !b.featured) return -1;
                if (!a.featured && b.featured) return 1;
                return new Date(b.date || 0) - new Date(a.date || 0);
            });
        } else if (this.gallerySortOption === 'date-asc') {
            items.sort((a, b) => new Date(a.date || 0) - new Date(b.date || 0));
        } else if (this.gallerySortOption === 'title-asc') {
            items.sort((a, b) => (a.title || '').localeCompare(b.title || ''));
        } else {
            // 'date-desc' (newest first)
            items.sort((a, b) => new Date(b.date || 0) - new Date(a.date || 0));
        }

        return items;
    }

    scrollActiveGalleryCategoryIntoView() {
        if (window.innerWidth >= 768) return;
        const bar = document.querySelector('.gallery-filter-bar');
        const activeBtn = bar ? bar.querySelector('.gallery-filter-btn.active') : null;
        if (activeBtn && typeof activeBtn.scrollIntoView === 'function') {
            activeBtn.scrollIntoView({ behavior: 'auto', block: 'nearest', inline: 'center' });
        }
    }

    setGalleryCategory(category) {
        this.galleryFilterCategory = category || 'all';
        this.galleryVisibleCount = this.galleryPageSize;
        this.updateGalleryDisplay();
        this.scrollActiveGalleryCategoryIntoView();
    }

    toggleGalleryTag(tag) {
        if (!tag) return;
        if (this.gallerySelectedTags.has(tag)) {
            this.gallerySelectedTags.delete(tag);
        } else {
            this.gallerySelectedTags.add(tag);
        }
        this.galleryVisibleCount = this.galleryPageSize;
        this.updateGalleryDisplay();
    }

    setGallerySort(sortOption) {
        this.gallerySortOption = sortOption || 'featured-first';
        this.galleryVisibleCount = this.galleryPageSize;
        this.updateGalleryDisplay();
    }

    loadMoreGalleryItems() {
        this.galleryVisibleCount += this.galleryPageSize;
        this.updateGalleryDisplay();
    }

    togglePromptRevealMode(enabled) {
        this.promptRevealMode = typeof enabled === 'boolean' ? enabled : !this.promptRevealMode;
        const checkbox = document.getElementById('prompt-reveal-checkbox');
        if (checkbox && checkbox.checked !== this.promptRevealMode) {
            checkbox.checked = this.promptRevealMode;
        }
    }

    toggleMobileGalleryFilters() {
        this.galleryMobileFiltersOpen = !this.galleryMobileFiltersOpen;
        const toggleBtn = document.getElementById('gallery-mobile-filters-toggle');
        const panel = document.getElementById('gallery-extra-filters-panel');
        if (toggleBtn) {
            toggleBtn.classList.toggle('is-open', this.galleryMobileFiltersOpen);
            toggleBtn.setAttribute('aria-expanded', this.galleryMobileFiltersOpen ? 'true' : 'false');
            const label = toggleBtn.querySelector('.mobile-filters-toggle-label');
            if (label) {
                label.textContent = `[ FILTERS ${this.galleryMobileFiltersOpen ? '-' : '+'} ]`;
            }
        }
        if (panel) {
            panel.classList.toggle('is-open', this.galleryMobileFiltersOpen);
        }
        this.updateMobileGalleryFiltersSummary();
    }

    updateMobileGalleryFiltersSummary() {
        const summary = document.getElementById('gallery-mobile-filters-summary');
        if (!summary) return;
        const isNonDefaultSort = this.gallerySortOption && this.gallerySortOption !== 'featured-first';
        const activeExtraCount = (this.gallerySelectedTags ? this.gallerySelectedTags.size : 0) + (isNonDefaultSort ? 1 : 0);
        summary.textContent = `${activeExtraCount} active`;
        summary.hidden = this.galleryMobileFiltersOpen || activeExtraCount === 0;
    }

    resetGalleryFilters() {
        this.galleryFilterCategory = 'all';
        this.gallerySelectedTags.clear();
        this.galleryVisibleCount = this.galleryPageSize;
        this.updateGalleryDisplay();
    }

    updateGalleryDisplay() {
        const allItems = Array.isArray(this.data && this.data.gallery) ? this.data.gallery : (this.data && this.data.gallery && this.data.gallery.items ? this.data.gallery.items : []);
        const filteredItems = this.getFilteredAndSortedGalleryItems();
        const visibleItems = filteredItems.slice(0, this.galleryVisibleCount);

        // Update gallery grid in place
        const gridContainer = document.getElementById('gallery-grid');
        if (gridContainer && typeof renderGallery === 'function') {
            renderGallery(visibleItems, gridContainer, {
                category: this.galleryFilterCategory,
                tags: Array.from(this.gallerySelectedTags)
            });
        }

        // Update pagination controls in place
        const paginationWrap = document.getElementById('gallery-pagination-wrap');
        if (paginationWrap && typeof renderGalleryPagination === 'function') {
            paginationWrap.innerHTML = renderGalleryPagination(filteredItems.length, visibleItems.length);
        }

        // Update category filter buttons
        document.querySelectorAll('.gallery-filter-btn').forEach(btn => {
            const cat = btn.getAttribute('data-category');
            const isActive = cat === this.galleryFilterCategory;
            btn.classList.toggle('active', isActive);
            btn.setAttribute('aria-pressed', isActive ? 'true' : 'false');
        });

        // Update tag filter chips
        document.querySelectorAll('.gallery-tag-chip').forEach(chip => {
            const tag = chip.getAttribute('data-tag');
            const isActive = this.gallerySelectedTags.has(tag);
            chip.classList.toggle('active', isActive);
            chip.setAttribute('aria-pressed', isActive ? 'true' : 'false');
        });

        // Update sort selector if value differs
        const sortSelect = document.getElementById('gallery-sort-select');
        if (sortSelect && sortSelect.value !== this.gallerySortOption) {
            sortSelect.value = this.gallerySortOption;
        }

        // Update status text
        const countStatus = document.getElementById('gallery-count-status');
        if (countStatus) {
            const hasFilters = this.galleryFilterCategory !== 'all' || this.gallerySelectedTags.size > 0;
            let filterDetails = '';
            if (hasFilters) {
                const parts = [];
                if (this.galleryFilterCategory !== 'all') parts.push(`category: ${this.galleryFilterCategory}`);
                if (this.gallerySelectedTags.size > 0) parts.push(`tags: ${Array.from(this.gallerySelectedTags).map(t => '#' + t).join(', ')}`);
                filterDetails = ` [filtered by ${parts.join(' & ')}]`;
            }
            const catalogTotalNote = filteredItems.length !== allItems.length ? ` (total in catalog: ${allItems.length})` : '';
            countStatus.innerHTML = `Showing <strong style="color: var(--accent-cyan);">${visibleItems.length}</strong> of <strong style="color: var(--accent-green);">${filteredItems.length}</strong> items${catalogTotalNote}${filterDetails}`;
        }

        // Update clear filters button
        const clearBtn = document.getElementById('clear-filters-btn');
        if (clearBtn) {
            const hasActiveFilters = this.galleryFilterCategory !== 'all' || this.gallerySelectedTags.size > 0;
            clearBtn.style.display = hasActiveFilters ? 'inline-flex' : 'none';
        }

        this.updateMobileGalleryFiltersSummary();

        // If lightbox modal is currently open, close it automatically to prevent desync
        const modal = document.getElementById('gallery-lightbox');
        if (modal && !modal.hidden) {
            this.closeGalleryLightbox();
        }
    }

    async copyEmail(btnEl) {
        const email = this.data && this.data.contact && this.data.contact.email;
        if (!email) return;

        let copied = false;
        if (navigator.clipboard && window.isSecureContext) {
            try {
                await navigator.clipboard.writeText(email);
                copied = true;
            } catch {
                // Fall back to execCommand below when clipboard permission is denied
            }
        }

        if (!copied) {
            try {
                const textArea = document.createElement('textarea');
                textArea.value = email;
                textArea.style.position = 'fixed';
                textArea.style.left = '-999999px';
                textArea.style.top = '-999999px';
                document.body.appendChild(textArea);
                textArea.focus();
                textArea.select();
                copied = document.execCommand('copy');
                document.body.removeChild(textArea);
            } catch (err) {
                console.error('Failed to copy email:', err);
            }
        }

        if (!copied) return;

        const statusEl = document.getElementById('copy-email-status');
        if (statusEl) {
            statusEl.textContent = 'Email copied to clipboard';
        }

        if (btnEl) {
            btnEl.classList.add('copied');
            btnEl.innerHTML = `<span class="copy-icon" aria-hidden="true">${renderIcon('check')}</span> <span class="copy-btn-text">Copied</span>`;
            btnEl.setAttribute('aria-label', 'Email address copied to clipboard');
            clearTimeout(this._copyEmailTimer);
            this._copyEmailTimer = setTimeout(() => {
                btnEl.classList.remove('copied');
                btnEl.innerHTML = `<span class="copy-icon" aria-hidden="true">${renderIcon('copy')}</span> <span class="copy-btn-text">Copy email</span>`;
                btnEl.setAttribute('aria-label', 'Copy email address to clipboard');
                if (statusEl) statusEl.textContent = '';
            }, 2000);
        }
    }

    async copyCurrentPrompt(btnEl) {
        if (!this.lightboxItems || !this.lightboxItems[this.currentLightboxIndex]) return;
        const item = this.lightboxItems[this.currentLightboxIndex];
        const textToCopy = item.prompt || '';
        if (!textToCopy || textToCopy.trim().startsWith('[TODO')) return;

        try {
            if (navigator.clipboard && window.isSecureContext) {
                await navigator.clipboard.writeText(textToCopy);
            } else {
                // Fallback for non-https / older browsers
                const textArea = document.createElement('textarea');
                textArea.value = textToCopy;
                textArea.style.position = 'fixed';
                textArea.style.left = '-999999px';
                textArea.style.top = '-999999px';
                document.body.appendChild(textArea);
                textArea.focus();
                textArea.select();
                document.execCommand('copy');
                document.body.removeChild(textArea);
            }

            if (btnEl) {
                const originalHtml = btnEl.innerHTML;
                btnEl.classList.add('copied');
                btnEl.innerHTML = `<span class="copy-icon" aria-hidden="true">${renderIcon('check')}</span> <span class="copy-btn-text">Copied!</span> <span class="sr-only" aria-live="polite">Prompt copied to clipboard successfully</span>`;
                btnEl.setAttribute('aria-label', 'Prompt copied to clipboard!');
                setTimeout(() => {
                    btnEl.classList.remove('copied');
                    btnEl.innerHTML = originalHtml;
                    btnEl.setAttribute('aria-label', 'Copy prompt to clipboard');
                }, 1500);
            }
        } catch (err) {
            console.error('Failed to copy prompt:', err);
        }
    }

    revealPromptInLightbox(btnEl) {
        if (!this.lightboxItems || !this.lightboxItems[this.currentLightboxIndex]) return;
        const item = this.lightboxItems[this.currentLightboxIndex];
        const hasValidPrompt = Boolean(
            item &&
            item.prompt &&
            typeof item.prompt === 'string' &&
            item.prompt.trim() !== '' &&
            !item.prompt.trim().startsWith('[TODO')
        );
        if (!hasValidPrompt) return;

        this.isPromptRevealedInModal = true;
        const guessBox = document.getElementById('prompt-guess-box');
        const promptContainer = document.getElementById('lightbox-prompt-container');

        if (guessBox && promptContainer) {
            guessBox.style.opacity = '0';
            guessBox.style.transform = 'translateY(-4px)';
            setTimeout(() => {
                guessBox.style.display = 'none';
                promptContainer.style.display = 'block';
                promptContainer.classList.add('prompt-revealed-anim');
            }, 150);
        } else {
            this.updateLightboxContent();
        }
    }

    openGalleryLightbox(itemId, options = {}) {
        if (!this.data || !this.data.gallery) return;
        const { fromHistory = false, allowUnfilteredFallback = false } = options;

        let items = this.getFilteredAndSortedGalleryItems();
        let index = items.findIndex(item => item.id === itemId);

        if (index === -1 && allowUnfilteredFallback) {
            const allItems = this.getGalleryItemsArray();
            const fallbackIndex = allItems.findIndex(item => item && item.id === itemId);
            if (fallbackIndex !== -1) {
                items = allItems;
                index = fallbackIndex;
            }
        }

        if (items.length === 0) return;
        if (index === -1) index = 0;

        this.lightboxItems = items;
        this.currentLightboxIndex = index;
        this.currentCaseStudySubIndex = 0;
        const cardEl = this.findGalleryCardById(items[index].id);
        this.previousFocusedElement = cardEl || document.activeElement;
        this.isPromptExpanded = false;
        this.isPromptRevealedInModal = false;

        this.updateLightboxContent();

        if (!fromHistory && items[index] && items[index].id) {
            this.pushLightboxHistory(items[index].id, { replace: false, pushedByLightbox: true });
        }

        const modal = document.getElementById('gallery-lightbox');
        if (modal) {
            modal.hidden = false;
            modal.classList.add('active');
            document.body.style.overflow = 'hidden';

            // Set initial focus inside lightbox
            requestAnimationFrame(() => {
                const closeBtn = document.getElementById('lightbox-close-btn');
                if (closeBtn) {
                    closeBtn.focus();
                } else {
                    const firstFocusable = modal.querySelector('button:not([disabled]), [tabindex="0"]:not([disabled])');
                    if (firstFocusable) firstFocusable.focus();
                }
            });
        }

        if (this.lightboxKeydownHandler) {
            document.removeEventListener('keydown', this.lightboxKeydownHandler);
        }
        this.lightboxKeydownHandler = (e) => this.handleLightboxKeydown(e);
        document.addEventListener('keydown', this.lightboxKeydownHandler);
    }

    closeGalleryLightbox(restoreFocus = true, syncHistory = true) {
        const modal = document.getElementById('gallery-lightbox');
        if (!modal || modal.hidden) return;

        // If the current history entry was pushed by opening the lightbox, pop it cleanly
        if (syncHistory && !this.isHandlingPopstate && this.isCurrentHistoryLightboxPushed()) {
            window.history.back();
            return;
        }

        // Pause any playing videos when closing lightbox
        const mediaWrapper = document.getElementById('lightbox-media-wrapper');
        if (mediaWrapper) {
            const video = mediaWrapper.querySelector('video');
            if (video) {
                video.pause();
            }
        }

        modal.hidden = true;
        modal.classList.remove('active');
        document.body.style.overflow = '';
        this.currentRenderedLightboxItemId = null;

        if (this.lightboxKeydownHandler) {
            document.removeEventListener('keydown', this.lightboxKeydownHandler);
            this.lightboxKeydownHandler = null;
        }

        if (syncHistory && !this.isHandlingPopstate) {
            const current = window.history.state;
            if (current && current.pfRoute && current.type === 'lightbox') {
                this.pushPaneHistory('gallery', true);
            }
        }

        // Return focus to originating or navigated grid thumbnail
        if (restoreFocus && this.previousFocusedElement && typeof this.previousFocusedElement.focus === 'function') {
            this.previousFocusedElement.focus();
        }
    }

    setCaseStudySubIndex(subIndex) {
        if (!this.lightboxItems || !this.lightboxItems[this.currentLightboxIndex]) return;
        const item = this.lightboxItems[this.currentLightboxIndex];
        if (!item || !Array.isArray(item.media) || item.media.length === 0) return;

        const targetIndex = Number(subIndex);
        if (targetIndex >= 0 && targetIndex < item.media.length) {
            this.currentCaseStudySubIndex = targetIndex;
            this.updateLightboxContent();
        }
    }

    navigateLightboxStep(direction) {
        if (!this.lightboxItems || this.lightboxItems.length === 0) return;
        const currentItem = this.lightboxItems[this.currentLightboxIndex];
        const isCaseStudy = currentItem && Array.isArray(currentItem.media) && currentItem.media.length > 0;

        if (isCaseStudy) {
            const nextSub = this.currentCaseStudySubIndex + direction;
            if (nextSub >= 0 && nextSub < currentItem.media.length) {
                this.setCaseStudySubIndex(nextSub);
                return;
            }
        }

        // At sub-item boundaries or for regular single-media items, navigate between gallery entries
        this.navigateLightbox(direction);
    }

    navigateLightbox(direction) {
        if (!this.lightboxItems || this.lightboxItems.length === 0) return;

        const total = this.lightboxItems.length;
        this.currentLightboxIndex = (this.currentLightboxIndex + direction + total) % total;
        this.currentCaseStudySubIndex = 0;
        this.isPromptExpanded = false;
        this.isPromptRevealedInModal = false;
        this.updateLightboxContent();

        // Update return focus target and URL hash (replaceState so Back closes in one step)
        const currentItem = this.lightboxItems[this.currentLightboxIndex];
        if (currentItem) {
            const cardEl = this.findGalleryCardById(currentItem.id);
            if (cardEl) {
                this.previousFocusedElement = cardEl;
            }
            if (currentItem.id) {
                const pushedFlag = this.isCurrentHistoryLightboxPushed();
                this.pushLightboxHistory(currentItem.id, { replace: true, pushedByLightbox: pushedFlag });
            }
        }
    }

    togglePromptDetails() {
        this.isPromptExpanded = !this.isPromptExpanded;
        const promptContainer = document.getElementById('lightbox-prompt-container');
        const toggleBtnText = document.getElementById('prompt-toggle-text');
        const toggleBtn = document.getElementById('prompt-toggle-btn');

        if (promptContainer) {
            if (this.isPromptExpanded) {
                promptContainer.classList.add('expanded');
            } else {
                promptContainer.classList.remove('expanded');
            }
        }
        if (toggleBtnText) {
            toggleBtnText.innerHTML = this.isPromptExpanded ? `${renderIcon('chevron-down')} Hide full prompt` : `${renderIcon('chevron-right')} Read full prompt`;
        }
        if (toggleBtn) {
            toggleBtn.setAttribute('aria-expanded', this.isPromptExpanded ? 'true' : 'false');
        }
    }

    navigateToContactFromLightbox() {
        const shouldReplace = this.isCurrentHistoryLightboxPushed() ||
            Boolean(window.history.state && window.history.state.type === 'lightbox');
        this.closeGalleryLightbox(false, false);
        this.navigateToSection('contact', true, { replaceHistory: shouldReplace });

        requestAnimationFrame(() => {
            const portfolioWindow = document.getElementById('portfolio-window');
            if (window.innerWidth < 768 && portfolioWindow && typeof portfolioWindow.scrollIntoView === 'function') {
                portfolioWindow.scrollIntoView({ behavior: 'smooth', block: 'start' });
            }
            const content = document.getElementById('portfolio-content');
            const firstFocusable = content && content.querySelector('a[href], button:not([disabled])');
            if (firstFocusable && typeof firstFocusable.focus === 'function') {
                firstFocusable.focus();
            } else {
                const contactNav = document.querySelector('.nav-item[data-command="contact"]');
                if (contactNav) contactNav.focus();
            }
        });
    }

    navigateToRelatedProject(projectId) {
        const shouldReplace = this.isCurrentHistoryLightboxPushed() ||
            Boolean(window.history.state && window.history.state.type === 'lightbox');
        this.closeGalleryLightbox(false, false);
        this.switchWorkspace(2);
        const navItem = document.querySelector('[data-command="portfolio"]');
        if (navItem) {
            this.updateActiveNav(navItem);
        }
        this.pushPaneHistory('portfolio', shouldReplace);
        this.showProject(projectId);
    }

    handleLightboxKeydown(e) {
        const modal = document.getElementById('gallery-lightbox');
        if (!modal || modal.hidden) return;

        if (e.key === 'Escape') {
            e.preventDefault();
            this.closeGalleryLightbox();
            return;
        }

        if (e.key === 'ArrowLeft') {
            e.preventDefault();
            this.navigateLightboxStep(-1);
            return;
        }

        if (e.key === 'ArrowRight') {
            e.preventDefault();
            this.navigateLightboxStep(1);
            return;
        }

        if (e.key === 'Tab') {
            const focusables = modal.querySelectorAll(
                'button:not([disabled]), [tabindex="0"]:not([disabled]), a[href]:not([disabled]), input:not([disabled]), select:not([disabled]), textarea:not([disabled]), video[controls]'
            );
            const focusableArray = Array.from(focusables).filter(el => {
                return el.offsetWidth > 0 || el.offsetHeight > 0 || el === document.activeElement;
            });
            if (focusableArray.length === 0) return;

            const firstEl = focusableArray[0];
            const lastEl = focusableArray[focusableArray.length - 1];

            if (e.shiftKey) {
                if (document.activeElement === firstEl || !modal.contains(document.activeElement)) {
                    e.preventDefault();
                    lastEl.focus();
                }
            } else {
                if (document.activeElement === lastEl || !modal.contains(document.activeElement)) {
                    e.preventDefault();
                    firstEl.focus();
                }
            }
        }
    }

    updateSubnavScrollHints() {
        const wrap = document.querySelector('.lightbox-subnav-strip-wrap');
        const strip = wrap ? wrap.querySelector('.lightbox-subnav-strip') : null;
        if (!wrap || !strip) return;
        const maxScroll = strip.scrollWidth - strip.clientWidth;
        wrap.classList.toggle('can-scroll-left', strip.scrollLeft > 4);
        wrap.classList.toggle('can-scroll-right', maxScroll > 4 && strip.scrollLeft < maxScroll - 4);
    }

    updateLightboxContent() {
        if (!this.lightboxItems || this.lightboxItems.length === 0) return;

        const item = this.lightboxItems[this.currentLightboxIndex];
        if (!item) return;

        const isCaseStudy = Array.isArray(item.media) && item.media.length > 0;
        let isVideo = false;
        let fullSrc = '';
        let thumbSrc = '';
        let activeCaption = '';
        let activeRole = 'ai';
        let indexDisplay = '';
        let windowTitleText = '';

        if (isCaseStudy) {
            if (this.currentCaseStudySubIndex >= item.media.length) {
                this.currentCaseStudySubIndex = 0;
            }
            const subIndex = this.currentCaseStudySubIndex;
            const subItem = item.media[subIndex] || {};
            isVideo = subItem.type === 'video' || (typeof subItem.full === 'string' && subItem.full.endsWith('.mp4'));
            fullSrc = subItem.full || subItem.thumb || item.coverThumb || '';
            thumbSrc = subItem.thumb || item.coverThumb || fullSrc;
            activeCaption = subItem.caption || `View ${subIndex + 1}`;
            activeRole = subItem.role === 'original' ? 'original' : 'ai';
            indexDisplay = `[${subIndex + 1}/${item.media.length}]`;
            windowTitleText = `CASE STUDY // ${item.title}`;
        } else {
            isVideo = item.mediaType === 'video';
            fullSrc = item.full || item.thumb || '';
            thumbSrc = item.thumb || fullSrc;
            activeCaption = '';
            activeRole = item.role === 'original' ? 'original' : 'ai';
            const total = this.lightboxItems.length;
            const current = this.currentLightboxIndex + 1;
            indexDisplay = `[${current}/${total}]`;
            const fileName = (fullSrc || item.id).split('/').pop();
            windowTitleText = `VIEWER // ${fileName}`;
        }

        const roleBadgeLabel = activeRole === 'original' ? 'ORIGINAL PHOTO' : 'AI-GENERATED';
        const roleBadgeMarkup = `<span class="lightbox-role-badge role-${activeRole}">${roleBadgeLabel}</span>`;

        const modal = document.getElementById('gallery-lightbox');
        if (modal) {
            modal.setAttribute('aria-label', `Gallery Lightbox Viewer: ${item.title}${isCaseStudy ? ` - ${activeCaption}` : ''}`);
        }

        const windowTitle = document.getElementById('lightbox-window-title');
        if (windowTitle) {
            windowTitle.textContent = windowTitleText;
            windowTitle.title = windowTitleText;
        }

        const counterEl = document.getElementById('lightbox-counter');
        if (counterEl) {
            counterEl.textContent = indexDisplay;
            counterEl.setAttribute('aria-label', isCaseStudy
                ? `Sub-item ${this.currentCaseStudySubIndex + 1} of ${item.media.length} (${item.title})`
                : `Item ${this.currentLightboxIndex + 1} of ${this.lightboxItems.length}`);
        }

        const isSameItemSubnav = isCaseStudy && (this.currentRenderedLightboxItemId === item.id);

        const mediaWrapper = document.getElementById('lightbox-media-wrapper');
        if (mediaWrapper) {
            // Stop and clean up any existing video element
            const prevVideo = mediaWrapper.querySelector('video');
            if (prevVideo) {
                prevVideo.pause();
                prevVideo.removeAttribute('src');
                prevVideo.load();
            }

            const captionMarkup = `
                <div class="lightbox-media-caption" role="status" aria-live="polite" aria-label="Media caption">
                    ${roleBadgeMarkup}
                    ${(isCaseStudy && activeCaption) ? `
                        <span class="caption-icon" aria-hidden="true">${renderIcon('chevron-right')}</span>
                        <span class="caption-text">${activeCaption}</span>
                    ` : ''}
                </div>
            `;

            if (isVideo) {
                mediaWrapper.innerHTML = `
                    <div class="lightbox-media-main-wrap">
                        <video src="${fullSrc}" 
                               controls 
                               playsinline
                               preload="metadata"
                               class="lightbox-media-video" 
                               aria-label="${item.title} - ${activeCaption || item.tool || 'Generative AI'} video presentation">
                            Your browser does not support HTML5 video playback.
                        </video>
                        ${captionMarkup}
                    </div>
                `;
            } else {
                mediaWrapper.innerHTML = `
                    <div class="lightbox-media-main-wrap">
                        <img src="${fullSrc}" 
                             alt="${item.title} - ${activeCaption || item.tool || 'Generative AI'} artwork (full resolution)" 
                             class="lightbox-media-img"
                             onerror="this.onerror=null; this.src='${thumbSrc}';">
                        ${captionMarkup}
                    </div>
                `;
            }
        }

        // Live announcement for screen readers
        const liveAnnouncer = document.getElementById('lightbox-live-caption');
        if (liveAnnouncer) {
            if (isCaseStudy && activeCaption) {
                liveAnnouncer.textContent = `View ${this.currentCaseStudySubIndex + 1} of ${item.media.length}: ${activeCaption}`;
            } else if (item.title) {
                liveAnnouncer.textContent = `${item.title}${item.tool ? ` (${item.tool})` : ''}`;
            }
        }

        // Sub-navigation thumbnail strip
        const subnavContainer = document.getElementById('lightbox-subnav-container');
        if (subnavContainer) {
            if (isCaseStudy) {
                if (isSameItemSubnav) {
                    // Update active state in-place without rebuilding DOM
                    const subnavButtons = subnavContainer.querySelectorAll('.lightbox-subnav-item');
                    subnavButtons.forEach((btn, idx) => {
                        const isActive = idx === this.currentCaseStudySubIndex;
                        btn.classList.toggle('active', isActive);
                        btn.setAttribute('aria-selected', isActive ? 'true' : 'false');
                        btn.setAttribute('aria-current', isActive ? 'true' : 'false');
                        const subTitle = (item.media[idx] && item.media[idx].caption) || `View ${idx + 1}`;
                        btn.setAttribute('aria-label', `View ${idx + 1} of ${item.media.length}: ${subTitle}${isActive ? ' (currently selected)' : ''}`);
                        if (isActive && typeof btn.scrollIntoView === 'function') {
                            btn.scrollIntoView({ behavior: 'smooth', block: 'nearest', inline: 'nearest' });
                        }
                    });
                    requestAnimationFrame(() => this.updateSubnavScrollHints());
                    setTimeout(() => this.updateSubnavScrollHints(), 320);
                } else {
                    const activeElementWasSubnav = subnavContainer.contains(document.activeElement);
                    subnavContainer.style.display = 'block';
                    subnavContainer.innerHTML = `
                        <div class="lightbox-subnav-bar" role="tablist" aria-label="Case study views">
                            <span class="lightbox-subnav-label"><span class="terminal-prompt-char" aria-hidden="true">&gt;</span> VIEWS [${item.media.length}]:</span>
                            <div class="lightbox-subnav-strip-wrap">
                                <div class="lightbox-subnav-strip">
                                    ${item.media.map((sub, idx) => {
                        const isActive = idx === this.currentCaseStudySubIndex;
                        const isSubVid = sub.type === 'video' || (typeof sub.full === 'string' && sub.full.endsWith('.mp4'));
                        const subThumb = sub.thumb || item.coverThumb || sub.full;
                        const subTitle = sub.caption || `View ${idx + 1}`;
                        return `
                                            <button type="button" 
                                                    role="tab"
                                                    class="lightbox-subnav-item ${isActive ? 'active' : ''}${isSubVid ? ' is-video' : ''}" 
                                                    aria-selected="${isActive ? 'true' : 'false'}"
                                                    aria-current="${isActive ? 'true' : 'false'}"
                                                    aria-label="View ${idx + 1} of ${item.media.length}${isSubVid ? ' (Video clip)' : ''}: ${subTitle}${isActive ? ' (currently selected)' : ''}"
                                                    onclick="window.portfolio && window.portfolio.setCaseStudySubIndex(${idx})">
                                                <img src="${subThumb}" alt="" class="subnav-thumb" loading="lazy">
                                                <span class="subnav-badge" aria-hidden="true">${isSubVid ? renderIcon('play') : (idx + 1)}</span>
                                                <span class="subnav-title">${subTitle}</span>
                                            </button>
                                        `;
                    }).join('')}
                                </div>
                            </div>
                        </div>
                    `;

                    const newStrip = subnavContainer.querySelector('.lightbox-subnav-strip');
                    if (newStrip) {
                        newStrip.addEventListener('scroll', () => this.updateSubnavScrollHints(), { passive: true });
                    }
                    requestAnimationFrame(() => this.updateSubnavScrollHints());
                    setTimeout(() => this.updateSubnavScrollHints(), 320);

                    const initialActiveBtn = subnavContainer.querySelectorAll('.lightbox-subnav-item')[this.currentCaseStudySubIndex];
                    if (initialActiveBtn && typeof initialActiveBtn.scrollIntoView === 'function') {
                        initialActiveBtn.scrollIntoView({ behavior: 'smooth', block: 'nearest', inline: 'nearest' });
                    }

                    if (activeElementWasSubnav) {
                        const newButtons = subnavContainer.querySelectorAll('.lightbox-subnav-item');
                        if (newButtons[this.currentCaseStudySubIndex]) {
                            newButtons[this.currentCaseStudySubIndex].focus();
                        }
                    }
                }
            } else {
                subnavContainer.style.display = 'none';
                subnavContainer.innerHTML = '';
            }
        }

        // If this is the same case study item and only the sub-view changed, update the active caption and avoid full metadata panel re-render
        const metaPanel = document.getElementById('lightbox-meta-panel');
        if (isSameItemSubnav && metaPanel) {
            const subitemInfo = metaPanel.querySelector('.lightbox-subitem-info');
            if (subitemInfo && activeCaption) {
                subitemInfo.innerHTML = `
                    <span class="subitem-label"><span aria-hidden="true">${renderIcon('camera')}</span> ACTIVE VIEW [${this.currentCaseStudySubIndex + 1}/${item.media.length}]:</span>
                    <div class="subitem-caption-row">
                        <span class="subitem-caption">${activeCaption}</span>
                        ${roleBadgeMarkup}
                    </div>
                `;
            }
            return;
        }

        this.currentRenderedLightboxItemId = item.id;

        let relatedProjectInfo = null;
        if (item.relatedProject && this.data && this.data.portfolio && Array.isArray(this.data.portfolio.projects)) {
            relatedProjectInfo = this.data.portfolio.projects.find(p => p.id === item.relatedProject);
        }

        const allGalleryItems = Array.isArray(this.data && this.data.gallery)
            ? this.data.gallery
            : (this.data && this.data.gallery && Array.isArray(this.data.gallery.items) ? this.data.gallery.items : []);
        const isRealPrompt = (entry) => Boolean(
            entry &&
            typeof entry.prompt === 'string' &&
            entry.prompt.trim() !== '' &&
            !entry.prompt.trim().startsWith('[TODO')
        );
        const realPromptCount = allGalleryItems.filter(isRealPrompt).length;
        const hasValidPrompt = isRealPrompt(item);
        const isLongPrompt = hasValidPrompt && item.prompt.length > 90;
        const promptSummary = hasValidPrompt ? (isLongPrompt ? item.prompt.slice(0, 90) + '...' : item.prompt) : '';
        const isConcealed = (realPromptCount >= 3) && this.promptRevealMode && !this.isPromptRevealedInModal;
        const itemTags = Array.isArray(item.tags)
            ? item.tags
            : (typeof item.tags === 'string' && item.tags.trim() ? [item.tags.trim()] : []);

        const escapeText = (value) => String(value)
            .replace(/&/g, '&amp;')
            .replace(/</g, '&lt;')
            .replace(/>/g, '&gt;')
            .replace(/"/g, '&quot;')
            .replace(/'/g, '&#39;');
        const workflowText = (typeof item.workflow === 'string' && item.workflow.trim() !== '')
            ? item.workflow.trim()
            : '';

        if (metaPanel) {
            const isCompactPanel = !hasValidPrompt && !workflowText && !item.relatedProject;
            metaPanel.classList.toggle('is-compact', isCompactPanel);
            const lightboxBody = metaPanel.closest('.lightbox-body');
            if (lightboxBody) {
                lightboxBody.classList.toggle('has-compact-meta', isCompactPanel);
            }

            metaPanel.innerHTML = `
                <div class="lightbox-meta-header">
                    <h3 class="lightbox-title" id="lightbox-item-title">${item.title}</h3>
                    <span class="gallery-category-badge ${item.category || 'general'}">${(item.category || 'General').toUpperCase()}</span>
                </div>

                ${isCaseStudy && activeCaption ? `
                    <div class="lightbox-subitem-info">
                        <span class="subitem-label"><span aria-hidden="true">${renderIcon('camera')}</span> ACTIVE VIEW [${this.currentCaseStudySubIndex + 1}/${item.media.length}]:</span>
                        <div class="subitem-caption-row">
                            <span class="subitem-caption">${activeCaption}</span>
                            ${roleBadgeMarkup}
                        </div>
                    </div>
                ` : `
                    <div class="lightbox-single-role-row">
                        ${roleBadgeMarkup}
                    </div>
                `}

                <div class="lightbox-meta-row">
                    <span class="lightbox-meta-item">${renderIcon('wrench')} <strong>Tool:</strong> ${item.tool || 'N/A'}</span>
                    <span class="lightbox-meta-item">${renderIcon('calendar')} <strong>Date:</strong> ${item.date || 'N/A'}</span>
                </div>

                ${itemTags.length ? `
                    <div class="lightbox-tags-container">
                        ${itemTags.map(tag => `<span class="gallery-tag">#${tag}</span>`).join('')}
                    </div>
                ` : ''}

                ${workflowText ? `
                    <div class="lightbox-workflow-section">
                        <div class="workflow-label">${renderIcon('layers')} WORKFLOW</div>
                        <p class="workflow-text">${escapeText(workflowText)}</p>
                    </div>
                ` : ''}

                ${hasValidPrompt ? `
                    <div class="lightbox-prompt-section">
                        <div class="prompt-header-row">
                            <div class="prompt-label-group">
                                <span class="prompt-label">${renderIcon('bot')} PROMPT:</span>
                            </div>
                            <div class="prompt-actions-group">
                                <button id="copy-prompt-btn" 
                                        class="copy-prompt-btn" 
                                        type="button" 
                                        aria-label="Copy prompt to clipboard"
                                        onclick="window.portfolio && window.portfolio.copyCurrentPrompt(this)">
                                    <span class="copy-icon" aria-hidden="true">${renderIcon('copy')}</span> <span class="copy-btn-text">Copy prompt</span>
                                </button>
                                ${isLongPrompt || item.negativePrompt ? `
                                    <button id="prompt-toggle-btn" 
                                            class="prompt-toggle-btn" 
                                            type="button" 
                                            aria-expanded="${this.isPromptExpanded ? 'true' : 'false'}"
                                            onclick="window.portfolio && window.portfolio.togglePromptDetails()">
                                        <span id="prompt-toggle-text">${this.isPromptExpanded ? `${renderIcon('chevron-down')} Hide full prompt` : `${renderIcon('chevron-right')} Read full prompt`}</span>
                                    </button>
                                ` : ''}
                            </div>
                        </div>

                        ${isConcealed ? `
                            <div class="prompt-guess-box" id="prompt-guess-box">
                                <div class="guess-badge">${renderIcon('gamepad-2')} GUESS MODE</div>
                                <div class="guess-instruction">Prompt hidden. Try guessing how this was made before revealing it.</div>
                                <button type="button" 
                                        class="reveal-prompt-btn" 
                                        id="reveal-prompt-btn"
                                        onclick="window.portfolio && window.portfolio.revealPromptInLightbox(this)"
                                        aria-label="Show the generation prompt">
                                    ${renderIcon('eye')} Show prompt
                                </button>
                            </div>
                            <div id="lightbox-prompt-container" class="lightbox-prompt-container prompt-hidden-mode ${this.isPromptExpanded ? 'expanded' : ''}" style="display: none;">
                                <div class="prompt-text prompt-summary">${promptSummary}</div>
                                <div class="prompt-text prompt-full">${item.prompt}</div>
                                
                                ${item.negativePrompt ? `
                                    <div class="negative-prompt-block">
                                        <span class="negative-prompt-label">${renderIcon('ban')} Avoid (negative prompt):</span>
                                        <div class="negative-prompt-text">${item.negativePrompt}</div>
                                    </div>
                                ` : ''}
                            </div>
                        ` : `
                            <div id="lightbox-prompt-container" class="lightbox-prompt-container ${this.isPromptExpanded ? 'expanded' : ''}">
                                <div class="prompt-text prompt-summary">${promptSummary}</div>
                                <div class="prompt-text prompt-full">${item.prompt}</div>
                                
                                ${item.negativePrompt ? `
                                    <div class="negative-prompt-block">
                                        <span class="negative-prompt-label">${renderIcon('ban')} Avoid (negative prompt):</span>
                                        <div class="negative-prompt-text">${item.negativePrompt}</div>
                                    </div>
                                ` : ''}
                            </div>
                        `}
                    </div>
                ` : ''}

                ${relatedProjectInfo ? `
                    <div class="lightbox-project-section">
                        <button type="button" 
                                class="lightbox-project-link-btn" 
                                onclick="window.portfolio && window.portfolio.navigateToRelatedProject('${item.relatedProject}')"
                                aria-label="View case study for ${relatedProjectInfo.title}">
                            <span class="project-link-icon">${renderIcon('link-2')}</span> Related Project: <strong>${relatedProjectInfo.title}</strong> →
                        </button>
                    </div>
                ` : (item.relatedProject ? `
                    <div class="lightbox-project-section">
                        <button type="button" 
                                class="lightbox-project-link-btn" 
                                onclick="window.portfolio && window.portfolio.navigateToRelatedProject('${item.relatedProject}')"
                                aria-label="View case study for related project">
                            <span class="project-link-icon">${renderIcon('link-2')}</span> Related Project: <strong>${item.relatedProject}</strong> →
                        </button>
                    </div>
                ` : '')}

                <div class="lightbox-contact-section">
                    <button type="button"
                            class="lightbox-contact-link-btn"
                            onclick="window.portfolio && window.portfolio.navigateToContactFromLightbox()"
                            aria-label="Close gallery viewer and open contact section">
                        <span class="contact-link-icon" aria-hidden="true">${renderIcon('mail')}</span>
                        <span>[ Contact about similar work ]</span>
                    </button>
                </div>
            `;
        }
    }

    setupArcade() {
        // Global keydown handler for Escape when in workspace 5
        document.addEventListener('keydown', (e) => {
            if (e.key === 'Escape' && this.currentWorkspace === 5) {
                e.preventDefault();
                if (this.currentArcadeView !== 'menu') {
                    // If viewing a game placeholder, return to arcade menu
                    this.returnToArcadeMenu();
                } else {
                    // If at root arcade menu, exit back to previous visible state
                    this.exitWorkspace5();
                }
            }
        });

        // Window controls for arcade window (close -> return to previous visible state)
        const arcadeCloseBtn = document.querySelector('#arcade-window .control.close');
        if (arcadeCloseBtn) {
            const handleArcadeClose = (e) => {
                e.stopPropagation();
                this.exitWorkspace5();
            };
            arcadeCloseBtn.addEventListener('click', handleArcadeClose);
            arcadeCloseBtn.addEventListener('keydown', (e) => {
                if (e.key === 'Enter' || e.key === ' ') {
                    e.preventDefault();
                    handleArcadeClose(e);
                }
            });
        }
    }

    getFallbackArcadeData() {
        return {
            header: {
                directory: '~/arcade',
                command: 'ls -la arcade/',
                total: 3,
                user: 'alij',
                group: 'staff',
                date: 'Sep 04'
            },
            games: [
                {
                    id: 'snake',
                    title: 'Latent Explorer',
                    executable: 'latent_explorer.sh',
                    size: '4.2K',
                    permissions: '-rwxr-xr-x',
                    badge: 'PLAYABLE',
                    status: 'playable',
                    description: 'Navigate a vector through latent space, collecting embeddings without colliding with your own trajectory.',
                    genre: 'Neural Sandbox / Arcade',
                    version: 'v1.0.0',
                    controlsPreview: [
                        { key: 'WASD / ↑↓←→', action: 'Steer vector trajectory' },
                        { key: 'Space / P', action: 'Pause thread' },
                        { key: 'R', action: 'Restart trajectory' },
                        { key: 'ESC', action: 'Quit to terminal menu' }
                    ],
                    asciiArt: [
                        "  _        _  _____ _____ _   _ _____ ",
                        " | |      / \\|_   _| ____| \\ | |_   _|",
                        " | |     / _ \\ | | |  _| |  \\| | | |  ",
                        " | |___ / ___ \\| | | |___| |\\  | | |  ",
                        " |_____/_/   \\_\\_| |_____|_| \\_| |_|  "
                    ]
                },
                {
                    id: 'token-stacker',
                    title: 'Token Stacker',
                    executable: 'token_stacker.sh',
                    size: '5.2K',
                    permissions: '-rwxr-xr-x',
                    badge: 'PLAYABLE',
                    status: 'playable',
                    description: 'Stack incoming tokens to keep your context window from overflowing. Flush full context lines before buffer memory fills.',
                    genre: 'Context Buffer / Arcade',
                    version: 'v1.0.0',
                    controlsPreview: [
                        { key: 'WASD / ↑↓←→', action: 'Translate & rotate token block' },
                        { key: 'Space', action: 'Hard drop / flush to buffer' },
                        { key: 'P', action: 'Suspend context thread' },
                        { key: 'R', action: 'Reinitialize context buffer' },
                        { key: 'ESC', action: 'Quit to terminal menu' }
                    ],
                    asciiArt: [
                        " _____ ___  _  _______ _   _ ",
                        "|_   _/ _ \\| |/ / ____| \\ | |",
                        "  | || | | | ' /|  _| |  \\| |",
                        "  | || |_| | . \\| |___| |\\  |",
                        "  |_| \\___/|_|\\_\\_____|_| \\_|"
                    ]
                },
                {
                    id: 'gradient-descent',
                    title: 'Gradient Descent',
                    executable: 'gradient_descent.sh',
                    size: '4.8K',
                    permissions: '-rwxr-xr-x',
                    badge: 'PLAYABLE',
                    status: 'playable',
                    description: 'Navigate the loss landscape to convergence — avoid getting stuck in local minima.',
                    genre: 'Optimization / Breakout',
                    version: 'v1.0.0',
                    controlsPreview: [
                        { key: 'A/D / ←→', action: 'Steer optimizer paddle' },
                        { key: 'Space', action: 'Launch parameter ball / Resume' },
                        { key: '[ / ]', action: 'Adjust learning rate dial' },
                        { key: 'P', action: 'Suspend optimization thread' },
                        { key: 'R', action: 'Restart optimization' },
                        { key: 'ESC', action: 'Quit to terminal menu' }
                    ],
                    asciiArt: [
                        "  ____ ____      _    ____ ___ _____ _   _ _____ ",
                        " / ___|  _ \\    / \\  |  _ \\_ _| ____| \\ | |_   _|",
                        "| |  _| |_) |  / _ \\ | | | | ||  _| |  \\| | | |  ",
                        "| |_| |  _ <  / ___ \\| |_| | || |___| |\\  | | |  ",
                        " \\____|_| \\_\\/_/   \\_\\____/___|_____|_| \\_| |_|  "
                    ]
                }
            ]
        };
    }

    getSnakeHighScore() {
        try {
            const saved = localStorage.getItem('arcade-snake-highscore');
            const val = parseInt(saved, 10);
            return isNaN(val) || val < 0 ? 0 : val;
        } catch (e) {
            return 0;
        }
    }

    getStackerHighScore() {
        try {
            const saved = localStorage.getItem('arcade-token-stacker-highscore');
            const val = parseInt(saved, 10);
            return isNaN(val) || val < 0 ? 0 : val;
        } catch (e) {
            return 0;
        }
    }

    getGradientHighScore() {
        try {
            const saved = localStorage.getItem('arcade-gradient-descent-highscore');
            const val = parseInt(saved, 10);
            return isNaN(val) || val < 0 ? 0 : val;
        } catch (e) {
            return 0;
        }
    }

    renderArcade() {
        const arcadeContent = document.getElementById('arcade-content');
        const arcadeTitle = document.getElementById('arcade-window-title');
        if (!arcadeContent) return;

        // Clean up any running game instance before switching views
        if (this.activeSnakeGame) {
            this.activeSnakeGame.destroy();
            this.activeSnakeGame = null;
        }
        if (this.activeStackerGame) {
            this.activeStackerGame.destroy();
            this.activeStackerGame = null;
        }
        if (this.activeGradientGame) {
            this.activeGradientGame.destroy();
            this.activeGradientGame = null;
        }

        const arcadeData = (this.data && this.data.arcade) ? this.data.arcade : this.getFallbackArcadeData();

        if (this.currentArcadeView === 'menu') {
            if (arcadeTitle) {
                arcadeTitle.textContent = 'USER@SYSTEM: ~/arcade';
            }

            if (typeof window.renderArcadeMenu === 'function') {
                arcadeContent.innerHTML = window.renderArcadeMenu(arcadeData);
            }

            // Bind click & keyboard handlers to each game executable row
            const gameRows = arcadeContent.querySelectorAll('.arcade-game-row');
            gameRows.forEach(row => {
                const gameId = row.dataset.gameId;
                const handleSelect = () => {
                    this.openArcadeGame(gameId, row);
                };

                row.addEventListener('click', handleSelect);
                row.addEventListener('keydown', (e) => {
                    if (e.key === 'Enter' || e.key === ' ') {
                        e.preventDefault();
                        handleSelect();
                    }
                });
            });

            // Restore focus if returning from game view
            if (this.lastFocusedArcadeRowId) {
                const targetRow = arcadeContent.querySelector(`.arcade-game-row[data-game-id="${this.lastFocusedArcadeRowId}"]`);
                if (targetRow) {
                    targetRow.focus();
                }
            }
        } else if (this.currentArcadeView === 'snake') {
            const games = (arcadeData && arcadeData.games) ? arcadeData.games : [];
            const game = games.find(g => g.id === 'snake') || games[0];

            if (arcadeTitle) {
                arcadeTitle.textContent = `USER@SYSTEM: ~/arcade/${game ? game.executable : 'snake.sh'}`;
            }

            const highScore = this.getSnakeHighScore();
            if (typeof window.renderSnakeGame === 'function') {
                arcadeContent.innerHTML = window.renderSnakeGame(game, highScore);
            }

            if (typeof window.ArcadeSnakeGame === 'function') {
                this.activeSnakeGame = new window.ArcadeSnakeGame({
                    onReturnToMenu: () => this.returnToArcadeMenu()
                });
            }

            const startBtn = document.getElementById('snake-start-btn');
            if (startBtn) {
                startBtn.focus();
            }
        } else if (this.currentArcadeView === 'token-stacker') {
            const games = (arcadeData && arcadeData.games) ? arcadeData.games : [];
            const game = games.find(g => g.id === 'token-stacker') || games[0];

            if (arcadeTitle) {
                arcadeTitle.textContent = `USER@SYSTEM: ~/arcade/${game ? game.executable : 'token_stacker.sh'}`;
            }

            const highScore = this.getStackerHighScore();
            if (typeof window.renderStackerGame === 'function') {
                arcadeContent.innerHTML = window.renderStackerGame(game, highScore);
            }

            if (typeof window.ArcadeStackerGame === 'function') {
                this.activeStackerGame = new window.ArcadeStackerGame({
                    onReturnToMenu: () => this.returnToArcadeMenu()
                });
            }

            const startBtn = document.getElementById('stacker-start-btn');
            if (startBtn) {
                startBtn.focus();
            }
        } else if (this.currentArcadeView === 'gradient-descent') {
            const games = (arcadeData && arcadeData.games) ? arcadeData.games : [];
            const game = games.find(g => g.id === 'gradient-descent') || games[0];

            if (arcadeTitle) {
                arcadeTitle.textContent = `USER@SYSTEM: ~/arcade/${game ? game.executable : 'gradient_descent.sh'}`;
            }

            const highScore = this.getGradientHighScore();
            if (typeof window.renderGradientGame === 'function') {
                arcadeContent.innerHTML = window.renderGradientGame(game, highScore);
            }

            if (typeof window.ArcadeGradientGame === 'function') {
                this.activeGradientGame = new window.ArcadeGradientGame({
                    onReturnToMenu: () => this.returnToArcadeMenu()
                });
            }

            const startBtn = document.getElementById('gradient-start-btn');
            if (startBtn) {
                startBtn.focus();
            }
        } else {
            // Detailed game placeholder view
            const games = (arcadeData && arcadeData.games) ? arcadeData.games : [];
            const game = games.find(g => g.id === this.currentArcadeView) || games[0];

            if (arcadeTitle) {
                arcadeTitle.textContent = `USER@SYSTEM: ~/arcade/${game ? game.executable : 'game'}`;
            }

            if (typeof window.renderArcadeGamePlaceholder === 'function') {
                arcadeContent.innerHTML = window.renderArcadeGamePlaceholder(game);
            }

            const backBtn = document.getElementById('arcade-back-to-menu-btn');
            if (backBtn) {
                backBtn.addEventListener('click', () => {
                    this.returnToArcadeMenu();
                });
                backBtn.focus();
            }
        }

        if (typeof this.notifyAiCoreContextChange === 'function') {
            this.notifyAiCoreContextChange();
        }
    }

    openArcadeGame(gameId, triggerEl) {
        this.lastFocusedArcadeRowId = gameId;
        this.currentArcadeView = gameId;
        this.replaceWs5History();
        this.renderArcade();
    }

    returnToArcadeMenu() {
        if (this.activeSnakeGame) {
            this.activeSnakeGame.destroy();
            this.activeSnakeGame = null;
        }
        if (this.activeStackerGame) {
            this.activeStackerGame.destroy();
            this.activeStackerGame = null;
        }
        if (this.activeGradientGame) {
            this.activeGradientGame.destroy();
            this.activeGradientGame = null;
        }
        this.currentArcadeView = 'menu';
        this.replaceWs5History();
        this.renderArcade();
    }
}

// Initialize the Arch portfolio when DOM is loaded
document.addEventListener('DOMContentLoaded', () => {
    window.portfolio = new ArchPortfolio();
});

// Add terminal-like keyboard shortcuts and interactions
document.addEventListener('keydown', (e) => {
    if (e.ctrlKey && e.key === 'c') {
        e.preventDefault();
        console.log('Terminal: Process interrupted ^C');
    }

    if (e.ctrlKey && e.key === 'l') {
        e.preventDefault();
        console.clear();
        console.log('Terminal: Screen cleared');
    }

    // Quick navigation shortcuts
    if (e.altKey) {
        switch (e.key) {
            case '1':
                e.preventDefault();
                document.querySelector('[data-command="about"]').click();
                break;
            case '2':
                e.preventDefault();
                document.querySelector('[data-command="skills"]').click();
                break;
            case '3':
                e.preventDefault();
                document.querySelector('[data-command="experience"]').click();
                break;
            case '4':
                e.preventDefault();
                document.querySelector('[data-command="achievements"]').click();
                break;
            case '5':
                e.preventDefault();
                document.querySelector('[data-command="portfolio"]').click();
                break;
            case '6':
                e.preventDefault();
                document.querySelector('[data-command="gallery"]').click();
                break;
            case '7':
                e.preventDefault();
                document.querySelector('[data-command="contact"]').click();
                break;
        }
    }
});

// Add window focus & window control handlers (close, minimize, maximize)
document.querySelectorAll('.window-pane').forEach(pane => {
    pane.addEventListener('click', () => {
        document.querySelectorAll('.window-pane').forEach(p => {
            p.style.borderColor = 'var(--border-color)';
        });
        pane.style.borderColor = 'var(--border-active)';
    });

    const isEssentialPane = pane.id === 'nav-terminal' || pane.id === 'portfolio-window';
    if (isEssentialPane) {
        return;
    }

    const closeBtn = pane.querySelector('.control.close');
    if (closeBtn) {
        closeBtn.addEventListener('click', (e) => {
            e.stopPropagation();
            pane.style.display = 'none';
        });
    }

    const minBtn = pane.querySelector('.control.minimize');
    if (minBtn) {
        minBtn.addEventListener('click', (e) => {
            e.stopPropagation();
            const content = pane.querySelector('.window-content');
            if (content) {
                content.style.display = content.style.display === 'none' ? '' : 'none';
            }
        });
    }

    const maxBtn = pane.querySelector('.control.maximize');
    if (maxBtn) {
        maxBtn.addEventListener('click', (e) => {
            e.stopPropagation();
            pane.classList.toggle('maximized-pane');
        });
    }
});

// Simulate system activity
setInterval(() => {
    const processes = document.querySelectorAll('.htop-process');
    if (processes.length > 1) {
        const randomProcess = processes[Math.floor(Math.random() * (processes.length - 1)) + 1];
        const cpuCell = (randomProcess && randomProcess.children) ? randomProcess.children[2] : null;
        if (cpuCell && cpuCell.textContent) {
            const currentCpu = parseFloat(cpuCell.textContent);
            if (!isNaN(currentCpu)) {
                const newCpu = (currentCpu + (Math.random() - 0.5) * 2).toFixed(1);
                cpuCell.textContent = Math.max(0, Math.min(100, newCpu));
            }
        }
    }
}, 3000);

// Add smooth scrolling for content
document.querySelectorAll('.window-content').forEach(content => {
    content.style.scrollBehavior = 'smooth';
});
