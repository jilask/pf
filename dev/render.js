// Componentized rendering functions for retro tiling-WM portfolio

/**
 * Renders a single UI component card/item based on data shape and component type.
 * @param {Object|string} item - Data item to render
 * @param {string} type - Card/item type ('project', 'experience', 'achievement', 'metric', 'skill_bar', 'contact_link', 'status_tag', 'tech_tag')
 * @returns {string} HTML markup string
 */
function renderCard(item, type, index = -1) {
    switch (type) {
        case 'project':
            return `
                <button class="portfolio-item" type="button" onclick="window.portfolio.showProject('${item.id}')" aria-label="${item.title}: ${item.description}. View project details.">
                    <div class="portfolio-image" aria-hidden="true">${item.image ? `<img src="${item.image}" alt="${item.title}" loading="lazy">` : (item.icon ? renderIcon(item.icon) : '')}</div>
                    <div class="portfolio-content">
                        <h3 class="portfolio-title">${item.title}</h3>
                        <div class="portfolio-description">${item.description}</div>
                        <div style="margin-top: 8px; color: var(--accent-blue); font-size: 10px;">View project details →</div>
                    </div>
                </button>
            `;

        case 'devlog_post': {
            const tags = Array.isArray(item.tags) ? item.tags : [];
            const tagPills = tags.map(tag => `<span class="devlog-tag">${tag}</span>`).join('');
            const ariaLabel = `Read devlog post: ${item.title}, dated ${item.date}. ${item.summary}`;

            return `
                <article class="devlog-card-wrapper">
                    <button class="devlog-card" type="button" onclick="window.portfolio.showPost('${item.id}')" aria-label="${ariaLabel}">
                        <div class="devlog-card-meta">
                            <time class="devlog-card-date" datetime="${item.date}">
                                <span class="meta-icon" aria-hidden="true">${renderIcon('calendar')}</span> ${item.date}
                            </time>
                            <div class="devlog-card-tags" aria-label="Tags">
                                ${tagPills}
                            </div>
                        </div>
                        <h3 class="devlog-card-title">${item.title}</h3>
                        <p class="devlog-card-summary">${item.summary}</p>
                        <div class="devlog-card-action">
                            <span class="action-prompt" aria-hidden="true">➜</span> cat ${item.markdownPath} <span class="action-arrow" aria-hidden="true">→</span>
                        </div>
                    </button>
                </article>
            `;
        }

        case 'experience':
            return `
                <article class="experience-item">
                    <h3 class="job-title">${item.icon ? `<span class="experience-icon" aria-hidden="true">${renderIcon(item.icon)}</span> ` : ''}${item.title}</h3>
                    <div class="company" style="color: ${item.companyColor}; font-weight: 600;">${item.company}</div>
                    <div class="duration">${item.duration}</div>
                    <div class="job-description">
                        ${item.bullets.map((bullet, idx) => {
                            const isLast = idx === item.bullets.length - 1;
                            return `<div${isLast ? '' : ' style="margin-bottom: 4px;"'}><span style="color: var(--accent-green);" aria-hidden="true">→</span> ${bullet}</div>`;
                        }).join('')}
                    </div>
                </article>
            `;

        case 'achievement':
            return `
                <div style="color: ${item.titleColor}; margin-bottom: 8px;">${item.status} ${item.icon ? `<span class="achievement-icon" aria-hidden="true">${renderIcon(item.icon)}</span> ` : ''}${item.title}</div>
                <div style="padding-left: 16px; color: var(--text-secondary); margin-bottom: 12px; font-size: 12px;">
                    ${item.description}
                </div>
            `;

        case 'metric':
            return `
                <div>
                    <div style="color: ${item.color}; font-size: 20px; font-weight: 600;">${item.value}</div>
                    <div style="color: var(--text-dim); font-size: 10px;">${item.label}</div>
                </div>
            `;

        case 'skill_bar':
            return `
                <div style="margin-bottom: 8px;">
                    <span style="color: var(--accent-cyan);">${item.name}:</span>
                    <div class="progress-bar" style="margin-top: 4px;" role="progressbar" aria-valuenow="${item.percentage}" aria-valuemin="0" aria-valuemax="100" aria-label="${item.name} proficiency">
                        <div class="progress-fill" style="width: ${item.percentage}%;"></div>
                    </div>
                    <span style="color: var(--text-dim); font-size: 10px;">${item.percentage}%</span>
                </div>
            `;

        case 'contact_link': {
            const relAttr = item.target === '_blank' ? ' rel="noopener noreferrer"' : '';
            return `
                <a href="${item.url}"${item.target ? ` target="${item.target}"` : ''}${relAttr} class="contact-item" aria-label="${item.label}: ${item.value}">
                    <div class="contact-icon" aria-hidden="true">${item.icon ? renderIcon(item.icon) : ''}</div>
                    <div class="contact-label">${item.label}</div>
                    <div class="contact-value">${item.value}</div>
                </a>
            `;
        }

        case 'status_tag':
            return `<span style="background: ${item.bg}; padding: 4px 12px; border-radius: 12px; font-size: 10px; color: ${item.color}; border: 1px solid ${item.color};">${item.text}</span>`;

        case 'tech_tag': {
            const name = typeof item === 'string' ? item : item.name;
            const bg = (typeof item === 'object' && item.bg) ? item.bg : 'rgba(152, 195, 121, 0.2)';
            const color = (typeof item === 'object' && item.color) ? item.color : 'var(--accent-green)';
            return `<span style="background: ${bg}; padding: 4px 8px; border-radius: 12px; font-size: 10px; color: ${color}; border: 1px solid ${color};">${name}</span>`;
        }

        case 'gallery_item': {
            const catMap = {
                'fashion': { label: 'Fashion / Commercial', class: 'fashion' },
                'character': { label: 'Character / Stylized', class: 'character' },
                'landscape': { label: 'Landscape / Environment', class: 'landscape' },
                'video': { label: 'Video / Motion', class: 'video' }
            };
            const catInfo = catMap[item.category] || { label: item.category || 'General', class: 'general' };
            const isCaseStudy = Array.isArray(item.media) && item.media.length > 0;
            const hasVideoSubItem = isCaseStudy && item.media.some(m => m && (m.type === 'video' || (typeof m.full === 'string' && m.full.endsWith('.mp4')) || m.mediaType === 'video'));
            const isVideo = !isCaseStudy && item.mediaType === 'video';

            // Media type or case-study multi-view count badge(s)
            let mediaBadge = '';
            if (isCaseStudy) {
                const count = item.media.length;
                const countBadge = `<span class="gallery-type-badge case-study" aria-label="${count} items in case study"><span aria-hidden="true">${renderIcon('layers')}</span> ${count} VIEWS</span>`;
                const videoBadge = hasVideoSubItem ? `<span class="gallery-type-badge video" aria-label="Includes video content"><span aria-hidden="true">${renderIcon('play')}</span> VIDEO</span>` : '';
                mediaBadge = `<div class="gallery-badges-top-right">${countBadge}${videoBadge}</div>`;
            } else if (isVideo) {
                mediaBadge = `<div class="gallery-badges-top-right"><span class="gallery-type-badge video"><span aria-hidden="true">${renderIcon('play')}</span> VIDEO</span></div>`;
            }

            const featuredBadge = item.featured
                ? `<span class="gallery-featured-badge" aria-label="Featured item"><span aria-hidden="true">${renderIcon('star')}</span> FEATURED</span>`
                : '';

            const altText = `${item.title} - ${catInfo.label} artwork thumbnail`;
            const overlayText = isVideo ? 'PLAY // LIGHTBOX' : 'VIEW // DETAILS';

            // Thumbnail and full asset resolution: support coverThumb / media[0].thumb with fallback
            const thumbSrc = isCaseStudy
                ? (item.coverThumb || (item.media[0] && item.media[0].thumb) || item.thumb || '')
                : (item.thumb || '');

            const fullSrc = isCaseStudy
                ? (item.full || (item.media[0] && item.media[0].full) || thumbSrc)
                : (item.full || thumbSrc);

            // Responsive image source switching with srcset / sizes
            // Supports WebP/AVIF asset pipelines if defined in item data, with SVG/raster fallback
            const isFullAnImage = fullSrc && typeof fullSrc === 'string' && !fullSrc.endsWith('.mp4');
            const srcsetAttr = item.srcset
                ? `srcset="${item.srcset}"`
                : (isFullAnImage && fullSrc !== thumbSrc
                    ? `srcset="${thumbSrc} 400w, ${fullSrc} 800w"`
                    : `srcset="${thumbSrc} 400w"`);

            const sizesAttr = `sizes="(max-width: 640px) 100vw, (max-width: 1024px) 50vw, 33vw"`;

            const videoIndicator = isVideo ? `
                <div class="gallery-video-center-indicator" aria-hidden="true">
                    <span class="video-play-glyph" aria-hidden="true">${renderIcon('play')}</span>
                </div>
            ` : '';

            const cardMediaType = isCaseStudy ? 'case-study' : (item.mediaType || 'image');
            const itemTags = Array.isArray(item.tags)
                ? item.tags
                : (typeof item.tags === 'string' && item.tags.trim() ? [item.tags.trim()] : []);

            const cardAriaLabel = isVideo
                ? `Play video: ${item.title} (includes video content)`
                : (isCaseStudy && hasVideoSubItem
                    ? `View case study: ${item.title} (${item.media.length} views, includes video content)`
                    : (isCaseStudy
                        ? `View case study: ${item.title} (${item.media.length} views)`
                        : `View details for ${item.title}`));

            const thumbPosToken = '(?:left|center|right|top|bottom|(?:100|[1-9]?\\d)(?:\\.\\d+)?%)';
            const thumbPosRegex = new RegExp(`^${thumbPosToken}(?:\\s+${thumbPosToken})?$`, 'i');
            const rawThumbPos = typeof item.thumbPosition === 'string' ? item.thumbPosition.trim() : '';
            const thumbPosStyle = thumbPosRegex.test(rawThumbPos) ? ` style="object-position: ${rawThumbPos};"` : '';

            const loadingAttr = (index >= 0 && index < 4) ? 'loading="eager"' : 'loading="lazy"';
            const fetchPriorityAttr = (index >= 0 && index < 2) ? ' fetchpriority="high"' : '';

            return `
                <article class="gallery-card${item.featured ? ' is-featured' : ''}${isVideo ? ' is-video-item' : ''}${isCaseStudy ? ' is-case-study' : ''}" 
                         data-id="${item.id}" 
                         data-category="${item.category}" 
                         data-media-type="${cardMediaType}"
                         role="button" 
                         tabindex="0" 
                         aria-label="${cardAriaLabel}" 
                         onclick="window.portfolio && window.portfolio.openGalleryLightbox('${item.id}')" 
                         onkeydown="if(event.key==='Enter'||event.key===' '){event.preventDefault(); window.portfolio && window.portfolio.openGalleryLightbox('${item.id}');}">
                    <div class="gallery-thumb-wrap skeleton-loading">
                        <img src="${thumbSrc}" 
                             ${srcsetAttr}
                             ${sizesAttr}
                             alt="${altText}" 
                             ${loadingAttr}${fetchPriorityAttr}
                             decoding="async"
                             width="400" 
                             height="300" 
                             class="gallery-thumb"${thumbPosStyle}
                             onload="this.classList.add('loaded'); if (this.parentElement) this.parentElement.parentElement ? this.parentElement.classList.remove('skeleton-loading') : null;"
                             onerror="this.style.display='none'; if (this.nextElementSibling) this.nextElementSibling.style.display='flex'; if (this.parentElement) this.parentElement.classList.remove('skeleton-loading');">
                        <div class="gallery-fallback" style="display: none;" role="img" aria-label="Image failed to load: ${item.title}">
                            <span class="fallback-icon" aria-hidden="true">${renderIcon('triangle-alert')}</span>
                            <span class="fallback-code">[ERR 404: NOT_FOUND]</span>
                            <span class="fallback-sub">${item.title}</span>
                        </div>
                        ${featuredBadge}
                        ${mediaBadge}
                        ${videoIndicator}
                        <div class="gallery-thumb-overlay">
                            <span class="view-prompt">${overlayText}</span>
                        </div>
                    </div>
                    <div class="gallery-info">
                        <div class="gallery-header-line">
                            <h3 class="gallery-title">${item.title}</h3>
                            <span class="gallery-category-badge ${catInfo.class}">${catInfo.label}</span>
                        </div>
                        <div class="gallery-meta">
                            <span class="gallery-tool">${item.tool || ''}</span>
                            <span class="gallery-date">${item.date || ''}</span>
                        </div>
                        ${itemTags.length ? `
                            <div class="gallery-tags">
                                ${itemTags.map(tag => `<span class="gallery-tag">#${tag}</span>`).join('')}
                            </div>
                        ` : ''}
                    </div>
                </article>
            `;
        }

        default:
            return '';
    }
}

/**
 * Renders a complete section view based on section type and data payload.
 * @param {string} sectionType - 'about', 'skills', 'experience', 'achievements', 'portfolio', 'contact'
 * @param {Object} data - Section data object loaded from JSON
 * @returns {string} HTML markup string
 */
function renderSection(sectionType, data) {
    if (!data) {
        return `<div class="terminal-text" style="color: var(--accent-red); margin-top: 16px;">[ERROR] Failed to load data for section: ${sectionType}</div>`;
    }

    switch (sectionType) {
        case 'about':
            return `
                <h2 class="section-title typewriter"># About Me</h2>
                <div class="terminal-text" style="margin-top: 16px;">
                    <div class="command-output">
                        <span style="color: var(--accent-green);">alij@arch-portfolio</span><span style="color: var(--text-secondary);">:</span><span style="color: var(--accent-blue);">~</span><span style="color: var(--accent-yellow);">$</span> whoami
                    </div>
                    <p style="margin: 12px 0; font-size: 14px;">
                        <span style="color: var(--accent-cyan);">${data.name}</span> - ${data.title}
                    </p>
                    <div class="command-output">
                        <span style="color: var(--accent-green);">alij@arch-portfolio</span><span style="color: var(--text-secondary);">:</span><span style="color: var(--accent-blue);">~</span><span style="color: var(--accent-yellow);">$</span> cat location.txt
                    </div>
                    <p style="margin: 8px 0; color: var(--text-secondary);">${data.location}</p>
                    
                    <div class="command-output">
                        <span style="color: var(--accent-green);">alij@arch-portfolio</span><span style="color: var(--text-secondary);">:</span><span style="color: var(--accent-blue);">~</span><span style="color: var(--accent-yellow);">$</span> cat bio.md
                    </div>
                    <div style="margin: 12px 0; padding: 12px; background: rgba(255, 255, 255, 0.05); border-radius: 6px; border-left: 3px solid var(--accent-blue);">
                        ${data.bio.map(paragraph => `<p style="margin-bottom: 12px; line-height: 1.6;">${paragraph}</p>`).join('')}
                    </div>
                    
                    <div class="command-output">
                        <span style="color: var(--accent-green);">alij@arch-portfolio</span><span style="color: var(--text-secondary);">:</span><span style="color: var(--accent-blue);">~</span><span style="color: var(--accent-yellow);">$</span> cat current_focus.json
                    </div>
                    <div style="margin: 12px 0; padding: 12px; background: rgba(255, 255, 255, 0.03); border-radius: 6px; font-family: 'Fira Code', monospace; font-size: 11px;">
                        <div style="color: var(--text-secondary);">{</div>
                        <div style="margin-left: 16px;">
                            <span style="color: var(--accent-cyan);">"focus_areas"</span><span style="color: var(--text-secondary);">: [</span>
                            <div style="margin-left: 16px;">
                                ${data.focus_areas.map((area, index) => {
                                    const isLast = index === data.focus_areas.length - 1;
                                    return `<div><span style="color: var(--accent-green);">"${area}"</span>${isLast ? '' : '<span style="color: var(--text-secondary);">,</span>'}</div>`;
                                }).join('')}
                            </div>
                            <span style="color: var(--text-secondary);">]</span>
                        </div>
                        <div style="color: var(--text-secondary);">}</div>
                    </div>
                </div>
            `;

        case 'skills':
            return `
                <h2 class="section-title"># Technical Skills</h2>
                <div class="terminal-text" style="margin-top: 16px;">
                    <div class="command-output">
                        <span style="color: var(--accent-green);">alij@arch-portfolio</span><span style="color: var(--text-secondary);">:</span><span style="color: var(--accent-blue);">~</span><span style="color: var(--accent-yellow);">$</span> cat skills.json | jq .
                    </div>
                    <div style="margin: 12px 0; padding: 12px; background: rgba(255, 255, 255, 0.03); border-radius: 6px; font-family: 'Fira Code', monospace; font-size: 11px;">
                        <div style="color: var(--text-secondary);">{</div>
                        <div style="margin-left: 16px;">
                            <div style="margin-bottom: 8px;">
                                <span style="color: var(--accent-cyan);">"generative_ai"</span><span style="color: var(--text-secondary);">: {</span>
                                <div style="margin-left: 16px; color: var(--accent-green);">
                                    "tools": [${data.jq_data.generative_ai.tools.map(t => `"${t}"`).join(', ')}],<br>
                                    "models": [${data.jq_data.generative_ai.models.map(m => `"${m}"`).join(', ')}],<br>
                                    "proficiency": <span style="color: var(--accent-orange);">${data.jq_data.generative_ai.proficiency}</span>
                                </div>
                                <span style="color: var(--text-secondary);">},</span>
                            </div>
                            <div style="margin-bottom: 8px;">
                                <span style="color: var(--accent-cyan);">"programming"</span><span style="color: var(--text-secondary);">: {</span>
                                <div style="margin-left: 16px; color: var(--accent-green);">
                                    "languages": [${data.jq_data.programming.languages.map(l => `"${l}"`).join(', ')}],<br>
                                    "frameworks": [${data.jq_data.programming.frameworks.map(f => `"${f}"`).join(', ')}],<br>
                                    "proficiency": <span style="color: var(--accent-orange);">${data.jq_data.programming.proficiency}</span>
                                </div>
                                <span style="color: var(--text-secondary);">},</span>
                            </div>
                            <div style="margin-bottom: 8px;">
                                <span style="color: var(--accent-cyan);">"ai_workflows"</span><span style="color: var(--text-secondary);">: {</span>
                                <div style="margin-left: 16px; color: var(--accent-green);">
                                    "specialties": [${data.jq_data.ai_workflows.specialties.map(s => `"${s}"`).join(', ')}],<br>
                                    "deployment": [${data.jq_data.ai_workflows.deployment.map(d => `"${d}"`).join(', ')}],<br>
                                    "proficiency": <span style="color: var(--accent-orange);">${data.jq_data.ai_workflows.proficiency}</span>
                                </div>
                                <span style="color: var(--text-secondary);">}</span>
                            </div>
                        </div>
                        <div style="color: var(--text-secondary);">}</div>
                    </div>
                    
                    <div class="command-output">
                        <span style="color: var(--accent-green);">alij@arch-portfolio</span><span style="color: var(--text-secondary);">:</span><span style="color: var(--accent-blue);">~</span><span style="color: var(--accent-yellow);">$</span> ./skill_proficiency.sh
                    </div>
                    <div style="margin: 12px 0;">
                        ${data.proficiency_bars.map(bar => renderCard(bar, 'skill_bar')).join('')}
                    </div>
                </div>
            `;

        case 'experience':
            return `
                <h2 class="section-title"># Professional Experience</h2>
                <div class="terminal-text" style="margin-top: 16px;">
                    <div class="command-output">
                        <span style="color: var(--accent-green);">alij@arch-portfolio</span><span style="color: var(--text-secondary);">:</span><span style="color: var(--accent-blue);">~</span><span style="color: var(--accent-yellow);">$</span> cat experience.log
                    </div>
                    
                    ${data.entries.map(entry => renderCard(entry, 'experience')).join('')}
                    
                    <div class="command-output" style="margin-top: 16px;">
                        <span style="color: var(--accent-green);">alij@arch-portfolio</span><span style="color: var(--text-secondary);">:</span><span style="color: var(--accent-blue);">~</span><span style="color: var(--accent-yellow);">$</span> echo "${data.total_experience}"
                    </div>
                    <div style="color: var(--accent-cyan); margin: 8px 0;">${data.total_experience}</div>
                </div>
            `;

        case 'achievements':
            return `
                <h2 class="section-title"># Key Achievements</h2>
                <div class="terminal-text" style="margin-top: 16px;">
                    <div class="command-output">
                        <span style="color: var(--accent-green);">alij@arch-portfolio</span><span style="color: var(--text-secondary);">:</span><span style="color: var(--accent-blue);">~</span><span style="color: var(--accent-yellow);">$</span> cat achievements.txt
                    </div>
                    
                    <div style="margin: 12px 0;">
                        ${data.achievements.map(ach => renderCard(ach, 'achievement')).join('')}
                    </div>
                    
                    <div class="command-output">
                        <span style="color: var(--accent-green);">alij@arch-portfolio</span><span style="color: var(--text-secondary);">:</span><span style="color: var(--accent-blue);">~</span><span style="color: var(--accent-yellow);">$</span> ./impact_metrics.sh
                    </div>
                    
                    <div style="margin: 12px 0; padding: 12px; background: rgba(255, 255, 255, 0.03); border-radius: 6px;">
                        <div style="display: grid; grid-template-columns: repeat(auto-fit, minmax(120px, 1fr)); gap: 16px; text-align: center;">
                            ${data.impact_metrics.map(metric => renderCard(metric, 'metric')).join('')}
                        </div>
                    </div>
                </div>
            `;

        case 'portfolio':
            return `
                <h2 class="section-title"># Projects & Portfolio</h2>
                <div class="terminal-text" style="margin-top: 16px;">
                    <div class="command-output">
                        <span style="color: var(--accent-green);">alij@arch-portfolio</span><span style="color: var(--text-secondary);">:</span><span style="color: var(--accent-blue);">~</span><span style="color: var(--accent-yellow);">$</span> ls -la projects/
                    </div>
                    
                    <div style="margin: 12px 0; font-family: 'Fira Code', monospace; font-size: 11px;">
                        <div style="color: var(--text-secondary); margin-bottom: 8px;">total ${data.ls_projects.length}</div>
                        <div style="display: grid; gap: 4px;">
                            ${data.ls_projects.map(item => `
                                <div style="display: grid; grid-template-columns: auto auto auto 1fr; gap: 8px; align-items: center;">
                                    <span style="color: var(--accent-blue);">drwxr-xr-x</span>
                                    <span style="color: var(--text-secondary);">2</span>
                                    <span style="color: var(--accent-green);">alij</span>
                                    <span style="color: var(--accent-cyan);">${item}</span>
                                </div>
                            `).join('')}
                        </div>
                    </div>
                    
                    <div class="portfolio-grid" style="margin-top: 16px;">
                        ${data.projects.map(project => renderCard(project, 'project')).join('')}
                    </div>
                    
                    <div class="command-output" style="margin-top: 16px;">
                        <span style="color: var(--accent-green);">alij@arch-portfolio</span><span style="color: var(--text-secondary);">:</span><span style="color: var(--accent-blue);">~</span><span style="color: var(--accent-yellow);">$</span> cat tech_stack.txt
                    </div>
                    <div style="margin: 12px 0; display: flex; flex-wrap: wrap; gap: 6px;">
                        ${data.tech_stack.map(tech => renderCard(tech, 'tech_tag')).join('')}
                    </div>
                </div>
            `;

        case 'contact': {
            const resolvedLinks = (Array.isArray(data.social_links) ? data.social_links : [])
                .filter(link => !(link.type === 'booking' && (!link.url || !/^https?:\/\//i.test(link.url))))
                .map(link => {
                    if (link.type === 'booking') {
                        let fallbackValue = link.value;
                        if (!fallbackValue && link.url) {
                            try {
                                fallbackValue = new URL(link.url).hostname.replace(/^www\./, '');
                            } catch {
                                fallbackValue = link.url;
                            }
                        }
                        return {
                            ...link,
                            icon: link.icon || 'calendar',
                            label: link.label || 'Book a call',
                            value: fallbackValue,
                            target: link.target || '_blank'
                        };
                    }
                    if (link.icon === 'mail' && data.email) {
                        return {
                            ...link,
                            value: data.email,
                            url: `mailto:${data.email}`
                        };
                    }
                    if (link.icon === 'linkedin' && link.url) {
                        try {
                            const match = new URL(link.url).pathname.match(/^\/in\/([^/]+)/);
                            if (match && match[1]) {
                                return { ...link, value: `in/${match[1]}` };
                            }
                        } catch {
                            // Fall back to existing value if URL is malformed
                        }
                    }
                    return link;
                });

            if (data.booking && data.booking.url && /^https?:\/\//i.test(data.booking.url)) {
                let bookingValue = data.booking.value;
                if (!bookingValue) {
                    try {
                        bookingValue = new URL(data.booking.url).hostname.replace(/^www\./, '');
                    } catch {
                        bookingValue = data.booking.url;
                    }
                }
                resolvedLinks.push({
                    icon: data.booking.icon || 'calendar',
                    label: data.booking.label || 'Book a call',
                    value: bookingValue,
                    url: data.booking.url,
                    target: data.booking.target || '_blank'
                });
            }
            return `
                <h2 class="section-title"># Contact Information</h2>
                <div class="terminal-text" style="margin-top: 16px;">
                    <div class="command-output">
                        <span style="color: var(--accent-green);">alij@arch-portfolio</span><span style="color: var(--text-secondary);">:</span><span style="color: var(--accent-blue);">~</span><span style="color: var(--accent-yellow);">$</span> contact --info
                    </div>
                    
                    <div style="margin: 12px 0; padding: 12px; background: rgba(255, 255, 255, 0.03); border-radius: 6px; font-family: 'Fira Code', monospace; font-size: 11px;">
                        <div style="color: var(--text-secondary);"># Contact Details</div>
                        <div class="contact-email-row" style="margin: 8px 0;">
                            <span style="color: var(--accent-cyan);">EMAIL:</span>
                            <a href="mailto:${data.email}" class="contact-email-link">${data.email}</a>
                            <button type="button" class="copy-email-btn" onclick="window.portfolio && window.portfolio.copyEmail(this)" aria-label="Copy email address to clipboard">
                                <span class="copy-icon" aria-hidden="true">${renderIcon('copy')}</span>
                                <span class="copy-btn-text">Copy email</span>
                            </button>
                            <span id="copy-email-status" class="sr-only" aria-live="polite" aria-atomic="true"></span>
                        </div>
                        <div style="margin: 8px 0;">
                            <span style="color: var(--accent-cyan);">LOCATION:</span> <span style="color: var(--accent-green);">${data.location}</span>
                        </div>
                        <div style="margin: 8px 0;">
                            <span style="color: var(--accent-cyan);">TIMEZONE:</span> <span style="color: var(--accent-green);">${data.timezone}</span>
                        </div>
                    </div>
                    
                    <div class="command-output">
                        <span style="color: var(--accent-green);">alij@arch-portfolio</span><span style="color: var(--text-secondary);">:</span><span style="color: var(--accent-blue);">~</span><span style="color: var(--accent-yellow);">$</span> cat social_links.txt
                    </div>
                    
                    <div class="contact-grid" style="margin-top: 12px;">
                        ${resolvedLinks.map(link => renderCard(link, 'contact_link')).join('')}
                    </div>
                    
                    <div class="command-output" style="margin-top: 16px;">
                        <span style="color: var(--accent-green);">alij@arch-portfolio</span><span style="color: var(--text-secondary);">:</span><span style="color: var(--accent-blue);">~</span><span style="color: var(--accent-yellow);">$</span> echo "Status: Available for collaboration"
                    </div>
                    <div style="margin: 12px 0; text-align: center; padding: 16px; background: rgba(97, 175, 239, 0.1); border-radius: 6px; border: 1px solid var(--accent-blue);">
                        <div style="color: var(--accent-cyan); font-weight: 600; margin-bottom: 8px;">Let's Connect!</div>
                        <div style="color: var(--text-secondary); font-size: 12px; margin-bottom: 12px;">
                            I'm always interested in discussing AI projects, prompt engineering challenges, and innovative technology solutions.
                        </div>
                        <div style="display: flex; justify-content: center; gap: 8px; flex-wrap: wrap;">
                            ${data.status_tags.map(tag => renderCard(tag, 'status_tag')).join('')}
                        </div>
                    </div>
                </div>
            `;
        }

        case 'gallery': {
            const allItems = Array.isArray(data) ? data : (data && data.items ? data.items : []);
            const portfolio = (typeof window !== 'undefined') ? window.portfolio : null;
            const currentCategory = (portfolio && portfolio.galleryFilterCategory) ? portfolio.galleryFilterCategory : 'all';
            const selectedTags = (portfolio && portfolio.gallerySelectedTags) ? Array.from(portfolio.gallerySelectedTags) : [];
            const currentSort = (portfolio && portfolio.gallerySortOption) ? portfolio.gallerySortOption : 'featured-first';
            const promptRevealMode = portfolio ? !!portfolio.promptRevealMode : false;
            const visibleCount = (portfolio && portfolio.galleryVisibleCount) ? portfolio.galleryVisibleCount : 12;
            const realPromptCount = allItems.filter(entry => (
                entry &&
                typeof entry.prompt === 'string' &&
                entry.prompt.trim() !== '' &&
                !entry.prompt.trim().startsWith('[TODO')
            )).length;
            const showGuessModeToggle = realPromptCount >= 3;

            const filteredItems = (portfolio && typeof portfolio.getFilteredAndSortedGalleryItems === 'function')
                ? portfolio.getFilteredAndSortedGalleryItems()
                : allItems;

            const visibleItems = filteredItems.slice(0, visibleCount);

            // Extract all unique tags across all items
            const tagSet = new Set();
            allItems.forEach(item => {
                if (Array.isArray(item.tags)) {
                    item.tags.forEach(t => tagSet.add(t));
                } else if (typeof item.tags === 'string' && item.tags.trim()) {
                    tagSet.add(item.tags.trim());
                }
            });
            const allTags = Array.from(tagSet);

            const hasActiveFilters = currentCategory !== 'all' || selectedTags.length > 0;
            const isNonDefaultSort = currentSort && currentSort !== 'featured-first';
            const activeExtraCount = selectedTags.length + (isNonDefaultSort ? 1 : 0);
            const filtersOpen = Boolean(portfolio && portfolio.galleryMobileFiltersOpen);
            let filterDetails = '';
            if (hasActiveFilters) {
                const parts = [];
                if (currentCategory !== 'all') parts.push(`category: ${currentCategory}`);
                if (selectedTags.length > 0) parts.push(`tags: ${selectedTags.map(t => '#' + t).join(', ')}`);
                filterDetails = ` [filtered by ${parts.join(' & ')}]`;
            }

            const catalogTotalNote = filteredItems.length !== allItems.length ? ` (total in catalog: ${allItems.length})` : '';

            return `
                <h2 class="section-title"># AI Art & Motion Gallery</h2>
                <div class="terminal-text" style="margin-top: 16px;">
                    <div class="command-output">
                        <span style="color: var(--accent-green);">alij@arch-portfolio</span><span style="color: var(--text-secondary);">:</span><span style="color: var(--accent-blue);">~</span><span style="color: var(--accent-yellow);">$</span> ls gallery/ --filter --sort --paginate
                    </div>

                    <!-- Gallery Controls Bar -->
                    <div class="gallery-controls-container" role="toolbar" aria-label="Gallery filters and sorting controls">
                        <div class="gallery-controls-top-row">
                            <!-- Category Filter Segment -->
                            <div class="gallery-filter-bar" role="group" aria-label="Filter by category">
                                <span class="controls-section-label"><span class="terminal-prompt-char">&gt;</span> CAT:</span>
                                <button type="button" 
                                        class="gallery-filter-btn ${currentCategory === 'all' ? 'active' : ''}" 
                                        data-category="all" 
                                        aria-pressed="${currentCategory === 'all' ? 'true' : 'false'}"
                                        onclick="window.portfolio && window.portfolio.setGalleryCategory('all')">
                                    [ALL]
                                </button>
                                <button type="button" 
                                        class="gallery-filter-btn ${currentCategory === 'fashion' ? 'active' : ''}" 
                                        data-category="fashion" 
                                        aria-pressed="${currentCategory === 'fashion' ? 'true' : 'false'}"
                                        onclick="window.portfolio && window.portfolio.setGalleryCategory('fashion')">
                                    [FASHION]
                                </button>
                                <button type="button" 
                                        class="gallery-filter-btn ${currentCategory === 'character' ? 'active' : ''}" 
                                        data-category="character" 
                                        aria-pressed="${currentCategory === 'character' ? 'true' : 'false'}"
                                        onclick="window.portfolio && window.portfolio.setGalleryCategory('character')">
                                    [CHARACTER]
                                </button>
                                <button type="button" 
                                        class="gallery-filter-btn ${currentCategory === 'landscape' ? 'active' : ''}" 
                                        data-category="landscape" 
                                        aria-pressed="${currentCategory === 'landscape' ? 'true' : 'false'}"
                                        onclick="window.portfolio && window.portfolio.setGalleryCategory('landscape')">
                                    [LANDSCAPE]
                                </button>
                                <button type="button" 
                                        class="gallery-filter-btn ${currentCategory === 'video' ? 'active' : ''}" 
                                        data-category="video" 
                                        aria-pressed="${currentCategory === 'video' ? 'true' : 'false'}"
                                        onclick="window.portfolio && window.portfolio.setGalleryCategory('video')">
                                    [VIDEO]
                                </button>
                            </div>

                            <!-- Mobile Filters Toggle Row (hidden >= 768px) -->
                            <div class="gallery-mobile-filters-toggle-row">
                                <button type="button"
                                        id="gallery-mobile-filters-toggle"
                                        class="gallery-mobile-filters-toggle ${filtersOpen ? 'is-open' : ''}"
                                        aria-expanded="${filtersOpen ? 'true' : 'false'}"
                                        aria-controls="gallery-extra-filters-panel"
                                        onclick="window.portfolio && window.portfolio.toggleMobileGalleryFilters()">
                                    <span class="mobile-filters-toggle-label">[ FILTERS ${filtersOpen ? '-' : '+'} ]</span>
                                </button>
                                <span id="gallery-mobile-filters-summary"
                                      class="gallery-mobile-filters-summary"
                                      ${!filtersOpen && activeExtraCount > 0 ? '' : 'hidden'}>${activeExtraCount} active</span>
                            </div>
                        </div>

                        <!-- Collapsible Extra Controls Panel (display: contents on >= 768px) -->
                        <div id="gallery-extra-filters-panel"
                             class="gallery-extra-filters-panel ${filtersOpen ? 'is-open' : ''}">
                            <!-- Right Controls: Sort & Prompt Reveal Toggle -->
                            <div class="gallery-controls-right">
                                <!-- Sort Dropdown -->
                                <div class="gallery-sort-wrap">
                                    <label for="gallery-sort-select" class="controls-section-label">
                                        <span class="terminal-prompt-char">&gt;</span> <span aria-hidden="true">${renderIcon('arrow-down-a-z')}</span> SORT:
                                    </label>
                                    <select id="gallery-sort-select" 
                                            class="gallery-sort-select" 
                                            aria-label="Sort gallery items"
                                            onchange="window.portfolio && window.portfolio.setGallerySort(this.value)">
                                        <option value="featured-first" ${currentSort === 'featured-first' ? 'selected' : ''}>Featured first</option>
                                        <option value="date-desc" ${currentSort === 'date-desc' ? 'selected' : ''}>Date (Newest)</option>
                                        <option value="date-asc" ${currentSort === 'date-asc' ? 'selected' : ''}>Date (Oldest)</option>
                                        <option value="title-asc" ${currentSort === 'title-asc' ? 'selected' : ''}>Title (A-Z)</option>
                                    </select>
                                </div>

                                ${showGuessModeToggle ? `
                                <!-- Prompt Reveal Toggle Switch -->
                                <div class="gallery-reveal-toggle-wrap">
                                    <label class="gallery-reveal-toggle" title="Hide prompts initially in the viewer so you can guess before revealing them">
                                        <input type="checkbox" 
                                               id="prompt-reveal-checkbox" 
                                               ${promptRevealMode ? 'checked' : ''}
                                               onchange="window.portfolio && window.portfolio.togglePromptRevealMode(this.checked)"
                                               aria-label="Guess Mode: hide prompts initially in lightbox">
                                        <span class="toggle-slider" aria-hidden="true"></span>
                                        <span class="toggle-text"><span class="toggle-icon" aria-hidden="true">${renderIcon('eye')}</span> Guess Mode</span>
                                    </label>
                                </div>
                                ` : ''}
                            </div>

                            <!-- Tag Filter Chips Row -->
                            <div class="gallery-tags-filter-bar" role="group" aria-label="Filter by tags">
                                <span class="controls-section-label"><span class="terminal-prompt-char">&gt;</span> TAGS:</span>
                                <div class="gallery-tags-list">
                                    ${allTags.map(tag => {
                                        const isSelected = selectedTags.includes(tag);
                                        return `
                                            <button type="button" 
                                                    class="gallery-tag-chip ${isSelected ? 'active' : ''}" 
                                                    data-tag="${tag}" 
                                                    aria-pressed="${isSelected ? 'true' : 'false'}"
                                                    onclick="window.portfolio && window.portfolio.toggleGalleryTag('${tag}')">
                                                #${tag}
                                            </button>
                                        `;
                                    }).join('')}
                                    <button type="button" 
                                            id="clear-filters-btn" 
                                            class="gallery-clear-filters-btn" 
                                            onclick="window.portfolio && window.portfolio.resetGalleryFilters()"
                                            style="${hasActiveFilters ? '' : 'display: none;'}"
                                            aria-label="Clear active category and tag filters">
                                        <span aria-hidden="true">${renderIcon('x')}</span> Clear filters
                                    </button>
                                </div>
                            </div>
                        </div>
                    </div>

                    <!-- Items Count & Status Info Line -->
                    <div id="gallery-count-status" class="gallery-count-status" aria-live="polite">
                        Showing <strong style="color: var(--accent-cyan);">${visibleItems.length}</strong> of <strong style="color: var(--accent-green);">${filteredItems.length}</strong> items${catalogTotalNote}${filterDetails}
                    </div>

                    <!-- Gallery Cards Grid -->
                    <div class="gallery-grid" id="gallery-grid">
                        ${renderGallery(visibleItems, null, { category: currentCategory, tags: selectedTags })}
                    </div>

                    <!-- Gallery Pagination Controls -->
                    <div id="gallery-pagination-wrap" class="gallery-pagination-wrap">
                        ${renderGalleryPagination(filteredItems.length, visibleItems.length)}
                    </div>
                </div>
            `;
        }

        case 'devlog': {
            const posts = Array.isArray(data) ? data : (data && data.posts ? data.posts : []);
            // Sort newest first by date (YYYY-MM-DD descending)
            const sortedPosts = [...posts].sort((a, b) => {
                const timeA = new Date(a.date).getTime();
                const timeB = new Date(b.date).getTime();
                if (isNaN(timeA) || isNaN(timeB)) {
                    return String(b.date || '').localeCompare(String(a.date || ''));
                }
                return timeB - timeA;
            });

            return `
                <h2 class="section-title typewriter"># Devlog &amp; Engineering Journal</h2>
                <div class="terminal-text" style="margin-top: 16px;">
                    <div class="command-output">
                        <span style="color: var(--accent-green);">alij@arch-portfolio</span><span style="color: var(--text-secondary);">:</span><span style="color: var(--accent-blue);">~</span><span style="color: var(--accent-yellow);">$</span> cat devlog.md
                    </div>
                    <div class="devlog-intro-banner" style="margin: 12px 0; padding: 12px; background: rgba(57, 255, 20, 0.04); border-radius: 6px; border-left: 3px solid var(--accent-cyan);">
                        <p style="margin-bottom: 6px; line-height: 1.6; color: var(--text-primary);">
                            Technical notes, architectural post-mortems, and engineering insights on Generative AI pipelines, ComfyUI nodes, and web systems.
                        </p>
                        <div style="font-size: 11px; color: var(--text-secondary); font-family: 'Fira Code', monospace;">
                            Total posts logged: <span style="color: var(--accent-yellow);">${sortedPosts.length}</span> | Manifest: <span style="color: var(--accent-cyan);">data/posts.json</span>
                        </div>
                    </div>

                    <div class="devlog-grid" role="feed" aria-label="Devlog Posts" style="margin-top: 16px;">
                        ${sortedPosts.length > 0
                            ? sortedPosts.map(post => renderCard(post, 'devlog_post')).join('')
                            : '<div style="color: var(--text-dim); padding: 16px;">No posts published yet.</div>'
                        }
                    </div>
                </div>
            `;
        }

        default:
            return '';
    }
}

/**
 * Renders pagination / load-more controls based on filtered vs visible item counts.
 * @param {number} totalFiltered - Total count of matching items
 * @param {number} visibleCount - Count of currently visible items
 * @returns {string} HTML markup string
 */
function renderGalleryPagination(totalFiltered, visibleCount) {
    if (totalFiltered > visibleCount) {
        const remaining = totalFiltered - visibleCount;
        const nextBatch = Math.min(12, remaining);
        return `
            <div class="gallery-load-more-container">
                <button type="button" 
                        id="gallery-load-more-btn" 
                        class="gallery-load-more-btn" 
                        onclick="window.portfolio && window.portfolio.loadMoreGalleryItems()"
                        aria-label="Load ${nextBatch} more items (${remaining} remaining in view)">
                    <span class="load-more-icon" aria-hidden="true">↓</span>
                    <span class="load-more-text">LOAD MORE ARTIFACTS // [${remaining} REMAINING]</span>
                </button>
            </div>
        `;
    }
    if (totalFiltered > 0 && totalFiltered <= visibleCount && totalFiltered >= 8) {
        return `
            <div class="gallery-all-loaded-indicator" role="status">
                <span class="terminal-prompt-char" aria-hidden="true">&gt;</span> ALL MATCHING ARTIFACTS LOADED // [${totalFiltered}/${totalFiltered}]
            </div>
        `;
    }
    return '';
}

/**
 * Renders an empty state view when no items match current filter criteria.
 * @param {Object} [options] - Filter state options
 * @returns {string} HTML markup string
 */
function renderGalleryEmptyState(options) {
    const category = (options && options.category && options.category !== 'all') ? options.category : null;
    const tags = (options && Array.isArray(options.tags) && options.tags.length > 0) ? options.tags : null;

    return `
        <div class="gallery-empty-state" role="status" aria-label="No items match your active filters">
            <div class="empty-terminal-header">
                <span class="empty-dot red"></span>
                <span class="empty-dot yellow"></span>
                <span class="empty-dot green"></span>
                <span class="empty-header-title">QUERY // [0 MATCHES]</span>
            </div>
            <div class="empty-body">
                <div class="empty-cmd-line">
                    <span style="color: var(--accent-green);">alij@arch-portfolio</span><span style="color: var(--text-secondary);">:</span><span style="color: var(--accent-blue);">~/gallery</span><span style="color: var(--accent-yellow);">$</span> find . -type f -matches "active_filters"
                </div>
                <div class="empty-status-code">[ERR_404: NO_MATCHING_ARTIFACTS]</div>
                <h3 class="empty-title">$ no results found for current filters</h3>
                <div class="empty-desc">
                    Zero artwork or motion items matched the active filter combination:
                    <div class="empty-active-filters">
                        ${category ? `<span class="empty-tag">category: <code>"${category}"</code></span>` : ''}
                        ${tags ? `<span class="empty-tag">tags: <code>[${tags.map(t => '#' + t).join(', ')}]</code></span>` : ''}
                    </div>
                </div>
                <button type="button" 
                        class="gallery-reset-btn" 
                        onclick="window.portfolio && window.portfolio.resetGalleryFilters()"
                        aria-label="Clear active filters and show all items">
                    <span aria-hidden="true">${renderIcon('rotate-ccw')}</span> CLEAR FILTERS // SHOW ALL ITEMS
                </button>
            </div>
        </div>
    `;
}

/**
 * Renders gallery grid items into containerEl or returns HTML markup string.
 * @param {Array|null} items - List of gallery items, or null if loading
 * @param {HTMLElement|string} [containerEl] - Target container element or selector
 * @param {Object} [emptyStateOptions] - Options for empty state if items is empty
 * @returns {string} HTML markup string
 */
function renderGallery(items, containerEl, emptyStateOptions) {
    let gridHtml = '';

    if (items === null || items === undefined) {
        // Render loading skeleton cards before data has loaded
        const skeletonCardHtml = `
            <article class="gallery-card skeleton-card">
                <div class="gallery-thumb-wrap skeleton-loading"></div>
                <div class="gallery-info">
                    <div class="skeleton-line skeleton-title-line skeleton-loading"></div>
                    <div class="skeleton-line skeleton-meta-line skeleton-loading"></div>
                </div>
            </article>
        `;
        gridHtml = Array(6).fill(skeletonCardHtml).join('');
        if (containerEl) {
            const target = typeof containerEl === 'string' ? document.querySelector(containerEl) : containerEl;
            if (target) target.innerHTML = gridHtml;
        }
        return gridHtml;
    }

    const list = Array.isArray(items) ? items : [];

    if (list.length === 0) {
        gridHtml = renderGalleryEmptyState(emptyStateOptions);
        if (containerEl) {
            const target = typeof containerEl === 'string' ? document.querySelector(containerEl) : containerEl;
            if (target) target.innerHTML = gridHtml;
        }
        return gridHtml;
    }

    // If containerEl is provided, perform targeted DOM reconciliation to avoid recreating loaded image nodes
    if (containerEl) {
        const target = typeof containerEl === 'string' ? document.querySelector(containerEl) : containerEl;
        if (target) {
            const existingCards = target.querySelectorAll('.gallery-card:not(.skeleton-card)');
            const hasEmptyStateOrSkeleton = target.querySelector('.gallery-empty-state, .skeleton-card') !== null;

            if (existingCards.length > 0 && !hasEmptyStateOrSkeleton) {
                const cardMap = new Map();
                existingCards.forEach(card => {
                    const id = card.getAttribute('data-id');
                    if (id) cardMap.set(id, card);
                });

                const newCardElements = [];
                const tempContainer = document.createElement('div');

                list.forEach((item, idx) => {
                    if (cardMap.has(item.id)) {
                        newCardElements.push(cardMap.get(item.id));
                    } else {
                        tempContainer.innerHTML = renderCard(item, 'gallery_item', idx);
                        const newCard = tempContainer.firstElementChild;
                        if (newCard) newCardElements.push(newCard);
                    }
                });

                if (typeof target.replaceChildren === 'function') {
                    target.replaceChildren(...newCardElements);
                } else {
                    target.innerHTML = '';
                    newCardElements.forEach(el => target.appendChild(el));
                }
                return '';
            } else {
                gridHtml = list.map((item, idx) => renderCard(item, 'gallery_item', idx)).join('');
                target.innerHTML = gridHtml;
                return gridHtml;
            }
        }
    }

    gridHtml = list.map((item, idx) => renderCard(item, 'gallery_item', idx)).join('');
    return gridHtml;
}

/**
 * Renders details section for a selected project.
 * @param {Object} project - Project object from projects data
 * @returns {string} HTML markup string
 */
function renderProjectDetails(project) {
    if (!project) return '<div>Project not found</div>';

    return `
        <h2 class="section-title"># ${project.detailTitle || project.title}</h2>
        <div class="terminal-text" style="margin-top: 16px;">
            <div style="margin-bottom: 16px;">
                <button type="button" onclick="window.portfolio.loadSection('portfolio')" aria-label="Back to Portfolio projects list" style="
                    background: rgba(97, 175, 239, 0.2); 
                    border: 1px solid var(--accent-blue); 
                    color: var(--accent-blue); 
                    padding: 6px 12px; 
                    border-radius: 4px; 
                    font-family: 'Fira Code', monospace; 
                    font-size: 11px; 
                    cursor: pointer;
                    transition: all 0.2s ease;
                " onmouseover="this.style.background='rgba(97, 175, 239, 0.3)'" onmouseout="this.style.background='rgba(97, 175, 239, 0.2)'">
                    ← Back to Portfolio
                </button>
            </div>
            <div class="command-output">
                <span style="color: var(--accent-green);">alij@arch-portfolio</span><span style="color: var(--text-secondary);">:</span><span style="color: var(--accent-blue);">~/projects</span><span style="color: var(--accent-yellow);">$</span> ${project.readmeCommand}
            </div>
            <div style="margin: 16px 0; padding: 16px; background: rgba(255, 255, 255, 0.05); border-radius: 6px; border-left: 3px solid ${project.borderLeftColor};">
                <h3 style="color: var(--accent-cyan); margin-bottom: 12px;">${project.icon ? `<span class="project-title-icon" aria-hidden="true">${renderIcon(project.icon)}</span> ` : ''}${project.detailTitle || project.title}</h3>
                <p style="margin-bottom: 12px; line-height: 1.6;">
                    ${project.intro}
                </p>
                <div style="margin-bottom: 16px;">
                    <h4 class="project-subsection-title">${project.featuresHeader}</h4>
                    <ul style="list-style: none; padding: 0;">
                        ${project.features.map(f => `<li style="margin-bottom: 6px;"><span style="color: var(--accent-green);" aria-hidden="true">${renderIcon('check')}</span> ${f}</li>`).join('')}
                    </ul>
                </div>
                <div style="margin-bottom: 16px;">
                    <h4 class="project-subsection-title">Technologies Used:</h4>
                    <div style="display: flex; flex-wrap: wrap; gap: 6px;">
                        ${project.technologies.map(tech => renderCard({ name: tech, bg: project.techStyle.bg, color: project.techStyle.color }, 'tech_tag')).join('')}
                    </div>
                </div>
                <div>
                    <h4 class="project-subsection-title">${project.impactHeader}</h4>
                    <p style="color: var(--text-secondary); font-size: 12px; line-height: 1.5;">
                        ${project.impactText}
                    </p>
                </div>
            </div>
        `;
}

/**
 * Renders the interactive terminal arcade directory menu (styled like ls -la ~/arcade).
 * @param {Object} arcadeData - Metadata and games list
 * @returns {string} HTML markup string
 */
function renderArcadeMenu(arcadeData) {
    const games = (arcadeData && arcadeData.games) ? arcadeData.games : [];
    const header = (arcadeData && arcadeData.header) ? arcadeData.header : {
        directory: '~/arcade',
        command: 'ls -la arcade/',
        total: games.length,
        user: 'alij',
        group: 'staff',
        date: 'Sep 04'
    };

    const gamesRows = games.map((game) => {
        const badgeText = game.badge || (game.status === 'coming_soon' ? 'COMING SOON' : 'PLAYABLE');
        const badgeClass = game.status === 'coming_soon' ? 'arcade-badge-soon' : 'arcade-badge-active';
        return `
            <button class="arcade-game-row" type="button" data-game-id="${game.id}" aria-label="Launch ${game.title} executable: ${game.executable}. Status: ${badgeText}. ${game.description}">
                <div class="arcade-col-perms" aria-hidden="true">${game.permissions || '-rwxr-xr-x'}</div>
                <div class="arcade-col-owner" aria-hidden="true">${header.user || 'alij'} ${header.group || 'staff'}</div>
                <div class="arcade-col-size" aria-hidden="true">${game.size || '4.0K'}</div>
                <div class="arcade-col-date" aria-hidden="true">${header.date || 'Sep 04'}</div>
                <div class="arcade-col-name">
                    <span class="arcade-exec-icon" aria-hidden="true">${renderIcon('cog')}</span>
                    <span class="arcade-exec-name">${game.executable || `${game.id}.sh`}*</span>
                    <span class="arcade-game-title">(${game.title})</span>
                </div>
                <div class="arcade-col-badge">
                    <span class="arcade-badge ${badgeClass}">${badgeText}</span>
                </div>
                <div class="arcade-col-action" aria-hidden="true">
                    <span class="arcade-action-btn">[RUN]</span>
                </div>
            </button>
        `;
    }).join('');

    return `
        <div class="arcade-menu-container">
            <div class="arcade-terminal-prompt">
                <span class="user">${header.user || 'alij'}@portfolio</span><span class="separator">:</span><span class="path">${header.directory || '~/arcade'}</span><span class="prompt">$</span>
                <span class="arcade-typed-cmd">${header.command || 'ls -la arcade/'}</span>
            </div>
            
            <div class="arcade-listing-header">
                <div class="arcade-total-info">total ${games.length} file(s) (workspace 5 kernel sandbox)</div>
                <div class="arcade-table-headers" aria-hidden="true">
                    <span class="arcade-th perms">PERMISSIONS</span>
                    <span class="arcade-th owner">OWNER</span>
                    <span class="arcade-th size">SIZE</span>
                    <span class="arcade-th date">DATE</span>
                    <span class="arcade-th name">EXECUTABLE // PROGRAM</span>
                    <span class="arcade-th badge">STATUS</span>
                    <span class="arcade-th action">ACTION</span>
                </div>
            </div>

            <div class="arcade-games-list" role="list" aria-label="Arcade Executables Directory">
                ${gamesRows}
            </div>

            <div class="arcade-directory-footer">
                <div class="arcade-terminal-tip">
                    <span class="arcade-tip-icon" aria-hidden="true">${renderIcon('info')}</span>
                    <span>Select an executable using <strong>Tab / Click</strong> and press <strong>[Enter]</strong> • Press <strong>[ESC]</strong> to exit arcade.</span>
                </div>
            </div>
        </div>
    `;
}

/**
 * Renders the detailed view/placeholder for a selected arcade game.
 * @param {Object} game - Game metadata object
 * @returns {string} HTML markup string
 */
function renderArcadeGamePlaceholder(game) {
    if (!game) {
        return `<div class="arcade-placeholder-error">Error: Game executable not found.</div>`;
    }

    const asciiLines = Array.isArray(game.asciiArt) ? game.asciiArt.join('\n') : '';
    const controls = Array.isArray(game.controlsPreview) ? game.controlsPreview : [];

    const controlsHtml = controls.map(c => `
        <div class="arcade-control-item">
            <kbd class="arcade-key-badge">${c.key}</kbd>
            <span class="arcade-control-action">${c.action}</span>
        </div>
    `).join('');

    return `
        <div class="arcade-game-detail-container" role="region" aria-label="${game.title} details and status">
            <div class="arcade-detail-nav">
                <button class="arcade-back-btn" id="arcade-back-to-menu-btn" type="button" aria-label="Back to arcade executables directory">
                    <span aria-hidden="true">←</span> cd .. (Back to Arcade Menu) <span class="arcade-key-hint" aria-hidden="true">[ESC]</span>
                </button>
                <div class="arcade-process-status">
                    <span class="arcade-pulse-dot" aria-hidden="true"></span>
                    <span class="arcade-status-text">PID: 7701 // STATUS: STAGED_FOR_DEPLOYMENT</span>
                </div>
            </div>

            <div class="arcade-placeholder-content">
                <div class="arcade-header-block">
                    <div class="arcade-executable-meta">
                        <span class="arcade-meta-tag">EXE: ./${game.executable}</span>
                        <span class="arcade-meta-tag">VER: ${game.version || 'v0.1.0-alpha'}</span>
                        <span class="arcade-meta-tag">GENRE: ${game.genre || 'Terminal Arcade'}</span>
                    </div>
                    ${asciiLines ? `<pre class="arcade-ascii-art" aria-hidden="true">${asciiLines}</pre>` : ''}
                    <h3 class="arcade-game-headline">${game.title} - Terminal Arcade</h3>
                    <p class="arcade-game-summary">${game.description}</p>
                </div>

                <div class="arcade-stage-notice">
                    <div class="arcade-notice-badge">
                        <span class="arcade-notice-icon" aria-hidden="true">${renderIcon('hourglass')}</span>
                        <span>DEPLOYMENT STAGE: COMING SOON</span>
                    </div>
                    <p class="arcade-notice-desc">
                        Process binary <code>./${game.executable}</code> is currently being compiled in kernel sandbox. The full interactive terminal simulation will launch in the next sprint deployment.
                    </p>
                </div>

                <div class="arcade-preview-section">
                    <h4 class="arcade-section-title">// PLANNED INPUT MAPPINGS</h4>
                    <div class="arcade-controls-grid">
                        ${controlsHtml}
                    </div>
                </div>

                <div class="arcade-preview-section">
                    <h4 class="arcade-section-title">// SYSTEM ENVIRONMENT</h4>
                    <div class="arcade-env-specs">
                        <div class="arcade-spec-item">
                            <span class="arcade-spec-label">Terminal Renderer:</span>
                            <span class="arcade-spec-val">HTML5 Canvas / Fixed-grid CharBuffer</span>
                        </div>
                        <div class="arcade-spec-item">
                            <span class="arcade-spec-label">Audio Engine:</span>
                            <span class="arcade-spec-val">WebAudio Synthesized Retro Chiptune Bleeps</span>
                        </div>
                        <div class="arcade-spec-item">
                            <span class="arcade-spec-label">Tick Rate:</span>
                            <span class="arcade-spec-val">10 Hz (Classic 100ms cycle)</span>
                        </div>
                    </div>
                </div>
            </div>
        </div>
    `;
}

/**
 * Renders the interactive terminal Snake game interface.
 * @param {Object} game - Game metadata object
 * @param {number} highScore - Best saved score
 * @returns {string} HTML markup string
 */
function renderSnakeGame(game, highScore = 0) {
    const formattedBest = String(highScore).padStart(4, '0');
    const asciiLines = (game && Array.isArray(game.asciiArt)) ? game.asciiArt.join('\n') : '';

    return `
        <div class="arcade-game-container arcade-snake-container" role="region" aria-label="Latent Explorer Game Terminal Workspace">
            <div class="arcade-detail-nav">
                <button class="arcade-back-btn" id="arcade-back-to-menu-btn" type="button" aria-label="Back to arcade executables directory">
                    <span aria-hidden="true">←</span> cd .. (Back to Arcade Menu) <span class="arcade-key-hint" aria-hidden="true">[ESC]</span>
                </button>
                <div class="arcade-process-status">
                    <span class="arcade-pulse-dot" aria-hidden="true"></span>
                    <span class="arcade-status-text" id="snake-status-text">AGENT: 0x7701 // STATUS: READY</span>
                </div>
            </div>

            <!-- Game HUD / Scoreboard -->
            <div class="arcade-hud" role="status" aria-label="Live Game Telemetry">
                <div class="arcade-hud-metrics">
                    <div class="arcade-hud-item">
                        <span class="arcade-hud-label">VECTORS:</span>
                        <span class="arcade-hud-val" id="snake-score-display">0000</span>
                    </div>
                    <div class="arcade-hud-item">
                        <span class="arcade-hud-label">PEAK:</span>
                        <span class="arcade-hud-val arcade-hud-best" id="snake-highscore-display">${formattedBest}</span>
                    </div>
                    <div class="arcade-hud-item arcade-hud-extra">
                        <span class="arcade-hud-label">DIM:</span>
                        <span class="arcade-hud-val" id="snake-length-display">03</span>
                    </div>
                    <div class="arcade-hud-item" id="snake-coherence-item">
                        <span class="arcade-hud-label">COHERENCE:</span>
                        <span class="arcade-hud-val" id="snake-coherence-display">1.0x</span>
                    </div>
                </div>
                <div class="arcade-hud-actions">
                    <button class="arcade-hud-btn" id="snake-pause-btn" type="button" aria-label="Pause or resume game execution">
                        <span id="snake-pause-btn-text">PAUSE [SPACE]</span>
                    </button>
                    <button class="arcade-hud-btn" id="snake-restart-hud-btn" type="button" aria-label="Restart game process">
                        RESTART [R]
                    </button>
                </div>
            </div>

            <!-- Screen Reader Live Status Announcer -->
            <div id="snake-live-announcer" class="sr-only" aria-live="polite" aria-atomic="true"></div>

            <!-- Canvas Viewport with Layered Terminal Overlays -->
            <div class="arcade-canvas-wrapper" id="snake-canvas-wrapper">
                <canvas id="snake-canvas" width="400" height="400" role="img" aria-label="Interactive Latent Explorer game board. Use Arrow keys or WASD on desktop, or touch controls below on mobile."></canvas>

                <!-- Start Overlay -->
                <div class="arcade-game-overlay" id="snake-start-overlay">
                    <div class="arcade-overlay-card">
                        ${asciiLines ? `<pre class="arcade-ascii-art" aria-hidden="true">${asciiLines}</pre>` : ''}
                        <h3 class="arcade-overlay-title">LATENT_EXPLORER // VECTOR NAVIGATOR</h3>
                        <p class="arcade-overlay-desc">
                            Navigate a vector through latent space to collect data nodes (embeddings). Avoid boundary collapse or self-intersecting your trajectory.
                        </p>
                        <div class="arcade-overlay-controls-hint">
                            <div class="hint-item"><kbd class="arcade-key-badge">WASD / ↑↓←→</kbd> <span>Steer Vector</span></div>
                            <div class="hint-item"><kbd class="arcade-key-badge">Space / P</kbd> <span>Pause Thread</span></div>
                            <div class="hint-item"><kbd class="arcade-key-badge">R</kbd> <span>Restart</span></div>
                            <div class="hint-item"><kbd class="arcade-key-badge">ESC</kbd> <span>Arcade Menu</span></div>
                        </div>
                        <button class="arcade-btn arcade-btn-primary" id="snake-start-btn" type="button">
                            ${renderIcon('play')} LAUNCH VECTOR [PRESS ANY KEY / TAP]
                        </button>
                    </div>
                </div>

                <!-- Pause Overlay -->
                <div class="arcade-game-overlay" id="snake-pause-overlay" style="display: none;">
                    <div class="arcade-overlay-card">
                        <div class="arcade-overlay-tag">[ THREAD SUSPENDED ]</div>
                        <h3 class="arcade-overlay-title">GAME PAUSED</h3>
                        <p class="arcade-overlay-desc">CPU tick halted. Press Space, P, or click Resume to continue execution.</p>
                        <div class="arcade-overlay-actions">
                            <button class="arcade-btn arcade-btn-primary" id="snake-resume-btn" type="button">
                                ${renderIcon('play')} RESUME THREAD [SPACE]
                            </button>
                            <button class="arcade-btn arcade-btn-secondary" id="snake-restart-from-pause-btn" type="button">
                                ${renderIcon('rotate-ccw')} RESTART [R]
                            </button>
                        </div>
                    </div>
                </div>

                <!-- Game Over Overlay -->
                <div class="arcade-game-overlay" id="snake-gameover-overlay" style="display: none;">
                    <div class="arcade-overlay-card arcade-overlay-gameover">
                        <div class="arcade-overlay-tag arcade-tag-danger">[ TRAJECTORY COLLAPSED: BOUNDARY DRIFT ]</div>
                        <h3 class="arcade-overlay-title">TRAJECTORY COLLAPSED</h3>
                        <div class="arcade-gameover-scores">
                            <div class="arcade-gameover-stat">
                                <span class="stat-label">FINAL VECTORS</span>
                                <span class="stat-val" id="snake-final-score">0000</span>
                            </div>
                            <div class="arcade-gameover-stat">
                                <span class="stat-label">PEAK EMBEDDINGS</span>
                                <span class="stat-val" id="snake-gameover-best">${formattedBest}</span>
                            </div>
                        </div>
                        <div id="snake-new-highscore-badge" class="arcade-new-record" style="display: none;">
                            ${renderIcon('trophy')} NEW PEAK RECORDED TO LATENT REGISTRY ${renderIcon('trophy')}
                        </div>
                        <div class="arcade-overlay-actions">
                            <button class="arcade-btn arcade-btn-primary" id="snake-restart-btn" type="button">
                                ${renderIcon('rotate-ccw')} EXPLORE AGAIN [R / ENTER]
                            </button>
                            <button class="arcade-btn arcade-btn-secondary" id="snake-exit-to-menu-btn" type="button">
                                ← ARCADE MENU [ESC]
                            </button>
                        </div>
                    </div>
                </div>
            </div>

            <!-- Touch Controls / D-Pad for Mobile Viewports -->
            <div class="arcade-touch-controls" id="snake-touch-controls" aria-label="On-screen directional controls">
                <div class="arcade-dpad">
                    <button class="arcade-dpad-btn dpad-up" id="dpad-up" type="button" aria-label="Steer Up">
                        <span aria-hidden="true">${renderIcon('chevron-up')}</span>
                    </button>
                    <div class="arcade-dpad-middle">
                        <button class="arcade-dpad-btn dpad-left" id="dpad-left" type="button" aria-label="Steer Left">
                            <span aria-hidden="true">${renderIcon('chevron-left')}</span>
                        </button>
                        <div class="arcade-dpad-center" aria-hidden="true">${renderIcon('circle')}</div>
                        <button class="arcade-dpad-btn dpad-right" id="dpad-right" type="button" aria-label="Steer Right">
                            <span aria-hidden="true">${renderIcon('chevron-right')}</span>
                        </button>
                    </div>
                    <button class="arcade-dpad-btn dpad-down" id="dpad-down" type="button" aria-label="Steer Down">
                        <span aria-hidden="true">${renderIcon('chevron-down')}</span>
                    </button>
                </div>
                <div class="arcade-touch-tip" aria-hidden="true">
                    <span>Swipe on canvas or tap D-pad to steer</span>
                </div>
            </div>
        </div>
    `;
}

/**
 * Renders the interactive terminal Token Stacker (Tetris-like) game interface.
 * @param {Object} game - Game metadata object
 * @param {number} highScore - Best saved score
 * @returns {string} HTML markup string
 */
function renderStackerGame(game, highScore = 0) {
    const formattedBest = String(highScore).padStart(6, '0');
    const asciiLines = (game && Array.isArray(game.asciiArt)) ? game.asciiArt.join('\n') : '';

    return `
        <div class="arcade-game-container arcade-stacker-container" role="region" aria-label="Token Stacker Game Terminal Workspace">
            <div class="arcade-detail-nav">
                <button class="arcade-back-btn" id="arcade-back-to-menu-btn" type="button" aria-label="Back to arcade executables directory">
                    <span aria-hidden="true">←</span> cd .. (Back to Arcade Menu) <span class="arcade-key-hint" aria-hidden="true">[ESC]</span>
                </button>
                <div class="arcade-process-status">
                    <span class="arcade-pulse-dot" aria-hidden="true"></span>
                    <span class="arcade-status-text" id="stacker-status-text">AGENT: 0x4B3A // STATUS: READY</span>
                </div>
            </div>

            <!-- Game HUD / Scoreboard Telemetry -->
            <div class="arcade-hud" role="status" aria-label="Live Game Telemetry">
                <div class="arcade-hud-metrics">
                    <div class="arcade-hud-item">
                        <span class="arcade-hud-label"><span class="hud-full-label">TOKENS PROCESSED:</span><span class="hud-short-label" aria-hidden="true">TOKENS:</span></span>
                        <span class="arcade-hud-val" id="stacker-score-display">000000</span>
                    </div>
                    <div class="arcade-hud-item">
                        <span class="arcade-hud-label">PEAK:</span>
                        <span class="arcade-hud-val arcade-hud-best" id="stacker-highscore-display">${formattedBest}</span>
                    </div>
                    <div class="arcade-hud-item">
                        <span class="arcade-hud-label"><span class="hud-full-label">CONTEXT FLUSHED:</span><span class="hud-short-label" aria-hidden="true">FLUSHED:</span></span>
                        <span class="arcade-hud-val" id="stacker-lines-display">00</span>
                    </div>
                    <div class="arcade-hud-item">
                        <span class="arcade-hud-label">DEPTH:</span>
                        <span class="arcade-hud-val" id="stacker-level-display">00</span>
                    </div>
                    <div class="arcade-hud-item arcade-hud-temp-group">
                        <span class="arcade-hud-label">TEMP:</span>
                        <div class="arcade-temp-stepper">
                            <button class="arcade-temp-btn" id="stacker-temp-dec-btn" type="button" aria-label="Decrease Temperature (Key: Left Bracket)">-</button>
                            <span class="arcade-hud-val arcade-hud-temp" id="stacker-temp-display">1.0x</span>
                            <button class="arcade-temp-btn" id="stacker-temp-inc-btn" type="button" aria-label="Increase Temperature (Key: Right Bracket)">+</button>
                        </div>
                    </div>
                    <div class="arcade-hud-item">
                        <span class="arcade-hud-label"><span class="hud-full-label">DECAYED:</span><span class="hud-short-label" aria-hidden="true">LOST:</span></span>
                        <span class="arcade-hud-val arcade-hud-decayed" id="stacker-decayed-display">00</span>
                    </div>
                </div>
                <div class="arcade-hud-actions">
                    <button class="arcade-hud-btn" id="stacker-pause-btn" type="button" aria-label="Pause or resume token stream">
                        <span id="stacker-pause-btn-text">PAUSE [P]</span>
                    </button>
                    <button class="arcade-hud-btn" id="stacker-restart-hud-btn" type="button" aria-label="Restart context buffer">
                        RESTART [R]
                    </button>
                </div>
            </div>

            <!-- Screen Reader Live Status Announcer -->
            <div id="stacker-live-announcer" class="sr-only" aria-live="polite" aria-atomic="true"></div>

            <!-- Stage: Board Viewport + Next Token Sidebar -->
            <div class="arcade-stacker-stage">
                <div class="arcade-stacker-board-wrapper" id="stacker-canvas-wrapper">
                    <canvas id="stacker-canvas" width="200" height="400" role="img" aria-label="Interactive Token Stacker game board. 10 by 20 grid. Use Left and Right arrows to shift, Up to rotate, Down to drop, Space for hard drop."></canvas>

                    <!-- Flush Feedback Overlay Banner -->
                    <div class="arcade-stacker-flush-cue" id="stacker-flush-cue" style="display: none;" aria-hidden="true">
                        <span class="flush-cue-text" id="stacker-flush-cue-text">CONTEXT FLUSHED</span>
                    </div>

                    <!-- Decay Feedback Overlay Banner -->
                    <div class="arcade-stacker-decay-cue" id="stacker-decay-cue" style="display: none;" aria-hidden="true">
                        <span class="decay-cue-text" id="stacker-decay-cue-text">CONTEXT DECAYED [-1 ROW]</span>
                    </div>

                    <!-- Start Overlay -->
                    <div class="arcade-game-overlay" id="stacker-start-overlay">
                        <div class="arcade-overlay-card">
                            ${asciiLines ? `<pre class="arcade-ascii-art" aria-hidden="true">${asciiLines}</pre>` : ''}
                            <h3 class="arcade-overlay-title">TOKEN_STACKER // CONTEXT_BUFFER</h3>
                            <p class="arcade-overlay-desc">
                                Stack incoming token blocks to keep your context window from overflowing. Adjust temperature to balance processing speed against context decay risk. Flush full context lines to purge memory.
                            </p>
                            <div class="arcade-overlay-controls-hint">
                                <div class="hint-item"><kbd class="arcade-key-badge">A/D / ←→</kbd> <span>Shift Position</span></div>
                                <div class="hint-item"><kbd class="arcade-key-badge">W / ↑</kbd> <span>Rotate</span></div>
                                <div class="hint-item"><kbd class="arcade-key-badge">S / ↓</kbd> <span>Soft Drop</span></div>
                                <div class="hint-item"><kbd class="arcade-key-badge">Space</kbd> <span>Hard Flush</span></div>
                                <div class="hint-item"><kbd class="arcade-key-badge">[ / ]</kbd> <span>Temperature Dial</span></div>
                                <div class="hint-item"><kbd class="arcade-key-badge">P</kbd> <span>Suspend Thread</span></div>
                                <div class="hint-item"><kbd class="arcade-key-badge">R</kbd> <span>Restart</span></div>
                            </div>
                            <button class="arcade-btn arcade-btn-primary" id="stacker-start-btn" type="button">
                                ${renderIcon('play')} INITIALIZE CONTEXT [ENTER / TAP]
                            </button>
                        </div>
                    </div>

                    <!-- Pause Overlay -->
                    <div class="arcade-game-overlay" id="stacker-pause-overlay" style="display: none;">
                        <div class="arcade-overlay-card">
                            <div class="arcade-overlay-tag">[ THREAD SUSPENDED ]</div>
                            <h3 class="arcade-overlay-title">TOKEN STREAM PAUSED</h3>
                            <p class="arcade-overlay-desc">CPU tick halted. Press P, Space, or click Resume to continue token ingestion.</p>
                            <div class="arcade-overlay-actions">
                                <button class="arcade-btn arcade-btn-primary" id="stacker-resume-btn" type="button">
                                    ${renderIcon('play')} RESUME THREAD [P]
                                </button>
                                <button class="arcade-btn arcade-btn-secondary" id="stacker-restart-from-pause-btn" type="button">
                                    ${renderIcon('rotate-ccw')} RESTART [R]
                                </button>
                            </div>
                        </div>
                    </div>

                    <!-- Game Over Overlay -->
                    <div class="arcade-game-overlay" id="stacker-gameover-overlay" style="display: none;">
                        <div class="arcade-overlay-card arcade-overlay-gameover">
                            <div class="arcade-overlay-tag arcade-tag-danger">[ OOM: CONTEXT BUFFER LIMIT EXCEEDED ]</div>
                            <h3 class="arcade-overlay-title">CONTEXT WINDOW OVERFLOW</h3>
                            <div class="arcade-gameover-scores">
                                <div class="arcade-gameover-stat">
                                    <span class="stat-label">TOKENS PROCESSED</span>
                                    <span class="stat-val" id="stacker-final-score">000000</span>
                                </div>
                                <div class="arcade-gameover-stat">
                                    <span class="stat-label">PEAK RECORD</span>
                                    <span class="stat-val" id="stacker-gameover-best">${formattedBest}</span>
                                </div>
                            </div>
                            <div class="arcade-gameover-extra-stats">
                                <span class="arcade-mini-stat">CONTEXT FLUSHED: <strong id="stacker-gameover-lines">00</strong></span>
                                <span class="arcade-mini-stat">DECAYED: <strong id="stacker-gameover-decayed">00</strong></span>
                                <span class="arcade-mini-stat">DEPTH: <strong id="stacker-gameover-depth">00</strong></span>
                            </div>
                            <div id="stacker-new-highscore-badge" class="arcade-new-record" style="display: none;">
                                ${renderIcon('trophy')} NEW PEAK RECORD COMMITTED TO REGISTRY ${renderIcon('trophy')}
                            </div>
                            <div class="arcade-overlay-actions">
                                <button class="arcade-btn arcade-btn-primary" id="stacker-restart-btn" type="button">
                                    ${renderIcon('rotate-ccw')} PURGE & RESTART [R / ENTER]
                                </button>
                                <button class="arcade-btn arcade-btn-secondary" id="stacker-exit-to-menu-btn" type="button">
                                    ← ARCADE MENU [ESC]
                                </button>
                            </div>
                        </div>
                    </div>
                </div>

                <!-- Sidebar: Next Token Preview & Buffer Level -->
                <div class="arcade-stacker-sidebar">
                    <div class="arcade-stacker-panel">
                        <div class="arcade-panel-label">NEXT TOKEN</div>
                        <div class="arcade-next-canvas-wrapper">
                            <canvas id="stacker-next-canvas" width="80" height="80" role="img" aria-label="Preview of next upcoming token piece"></canvas>
                        </div>
                        <div class="arcade-next-token-name" id="stacker-next-name">---</div>
                    </div>

                    <div class="arcade-stacker-panel arcade-buffer-panel">
                        <div class="arcade-panel-label">BUFFER CAPACITY</div>
                        <div class="arcade-buffer-meter" aria-hidden="true">
                            <div class="arcade-buffer-fill" id="stacker-buffer-fill" style="height: 0%;"></div>
                        </div>
                        <div class="arcade-buffer-text" id="stacker-buffer-text">0 / 20 LINES (0%)</div>
                    </div>
                </div>
            </div>

            <!-- Touch Controls for Mobile Viewports -->
            <div class="arcade-touch-controls arcade-stacker-touch-controls" id="stacker-touch-controls" aria-label="On-screen game controls">
                <div class="arcade-stacker-touch-row">
                    <button class="arcade-touch-btn" id="touch-left" type="button" aria-label="Shift Token Left">
                        <span aria-hidden="true">${renderIcon('chevron-left')}</span>
                    </button>
                    <button class="arcade-touch-btn" id="touch-rotate" type="button" aria-label="Rotate Token">
                        <span aria-hidden="true">${renderIcon('rotate-cw')}</span>
                    </button>
                    <button class="arcade-touch-btn" id="touch-right" type="button" aria-label="Shift Token Right">
                        <span aria-hidden="true">${renderIcon('chevron-right')}</span>
                    </button>
                    <button class="arcade-touch-btn" id="touch-down" type="button" aria-label="Soft Drop Token">
                        <span aria-hidden="true">${renderIcon('chevron-down')}</span>
                    </button>
                    <button class="arcade-touch-btn touch-btn-harddrop" id="touch-harddrop" type="button" aria-label="Hard Flush Token">
                        <span aria-hidden="true">${renderIcon('zap')} FLUSH</span>
                    </button>
                </div>
                <div class="arcade-stacker-touch-row arcade-stacker-temp-row">
                    <button class="arcade-touch-btn touch-btn-temp" id="touch-temp-dec" type="button" aria-label="Decrease Temperature">
                        <span>TEMP -</span>
                    </button>
                    <div class="arcade-touch-temp-readout" aria-hidden="true">
                        <span class="touch-temp-label">TEMP:</span>
                        <span class="touch-temp-val" id="touch-temp-display">1.0x</span>
                    </div>
                    <button class="arcade-touch-btn touch-btn-temp" id="touch-temp-inc" type="button" aria-label="Increase Temperature">
                        <span>TEMP +</span>
                    </button>
                </div>
                <div class="arcade-touch-tip" aria-hidden="true">
                    <span>Tap controls to shift, rotate, or flush tokens. Adjust TEMP to balance speed vs reward.</span>
                </div>
            </div>
        </div>
    `;
}

/**
 * Renders the interactive terminal Gradient Descent (Breakout-like) game interface.
 * @param {Object} game - Game metadata object
 * @param {number} highScore - Best saved score
 * @returns {string} HTML markup string
 */
function renderGradientGame(game, highScore = 0) {
    const formattedBest = String(highScore).padStart(6, '0');
    const asciiLines = (game && Array.isArray(game.asciiArt)) ? game.asciiArt.join('\n') : '';

    return `
        <div class="arcade-game-container arcade-gradient-container" role="region" aria-label="Gradient Descent Game Terminal Workspace">
            <div class="arcade-detail-nav">
                <button class="arcade-back-btn" id="arcade-back-to-menu-btn" type="button" aria-label="Back to arcade executables directory">
                    <span aria-hidden="true">←</span> cd .. (Back to Arcade Menu) <span class="arcade-key-hint" aria-hidden="true">[ESC]</span>
                </button>
                <div class="arcade-process-status">
                    <span class="arcade-pulse-dot" aria-hidden="true"></span>
                    <span class="arcade-status-text" id="gradient-status-text">OPTIMIZER: 0x6E4D // STATUS: READY</span>
                </div>
            </div>

            <!-- Game HUD / Scoreboard Telemetry -->
            <div class="arcade-hud" role="status" aria-label="Live Game Telemetry">
                <div class="arcade-hud-metrics">
                    <div class="arcade-hud-item">
                        <span class="arcade-hud-label"><span class="hud-full-label">LOSS REDUCED:</span><span class="hud-short-label" aria-hidden="true">LOSS:</span></span>
                        <span class="arcade-hud-val" id="gradient-score-display">000000</span>
                    </div>
                    <div class="arcade-hud-item">
                        <span class="arcade-hud-label">PEAK:</span>
                        <span class="arcade-hud-val arcade-hud-best" id="gradient-highscore-display">${formattedBest}</span>
                    </div>
                    <div class="arcade-hud-item">
                        <span class="arcade-hud-label">EPOCH:</span>
                        <span class="arcade-hud-val" id="gradient-epoch-display">01</span>
                    </div>
                    <div class="arcade-hud-item">
                        <span class="arcade-hud-label"><span class="hud-full-label">GRADIENT STEPS:</span><span class="hud-short-label" aria-hidden="true">STEPS:</span></span>
                        <span class="arcade-hud-val arcade-hud-lives" id="gradient-lives-display">3</span>
                    </div>
                    <div class="arcade-hud-item arcade-hud-lr-group">
                        <span class="arcade-hud-label"><span class="hud-full-label">LEARNING RATE:</span><span class="hud-short-label" aria-hidden="true">LR:</span></span>
                        <div class="arcade-lr-stepper">
                            <button class="arcade-temp-btn" id="gradient-lr-dec-btn" type="button" aria-label="Decrease Learning Rate (Key: Left Bracket)">-</button>
                            <span class="arcade-hud-val arcade-hud-lr" id="gradient-lr-display">1.0x</span>
                            <button class="arcade-temp-btn" id="gradient-lr-inc-btn" type="button" aria-label="Increase Learning Rate (Key: Right Bracket)">+</button>
                        </div>
                    </div>
                </div>
                <div class="arcade-hud-actions">
                    <button class="arcade-hud-btn" id="gradient-pause-btn" type="button" aria-label="Pause or resume optimization thread">
                        <span id="gradient-pause-btn-text">PAUSE [P]</span>
                    </button>
                    <button class="arcade-hud-btn" id="gradient-restart-hud-btn" type="button" aria-label="Restart loss landscape optimization">
                        RESTART [R]
                    </button>
                </div>
            </div>

            <!-- Screen Reader Live Status Announcer -->
            <div id="gradient-live-announcer" class="sr-only" aria-live="polite" aria-atomic="true"></div>

            <!-- Stage: Board Viewport -->
            <div class="arcade-gradient-stage">
                <div class="arcade-gradient-board-wrapper" id="gradient-canvas-wrapper">
                    <canvas id="gradient-canvas" width="400" height="500" role="img" aria-label="Interactive Gradient Descent game board. Steer optimizer paddle with arrows or drag to eliminate loss terms."></canvas>

                    <!-- Feedback Cue Banner (Local Minima, Escape, Convergence) -->
                    <div class="arcade-gradient-cue" id="gradient-cue" style="display: none;" aria-hidden="true">
                        <span class="gradient-cue-text" id="gradient-cue-text">STUCK IN LOCAL MINIMUM</span>
                    </div>

                    <!-- Start Overlay -->
                    <div class="arcade-game-overlay" id="gradient-start-overlay">
                        <div class="arcade-overlay-card">
                            ${asciiLines ? `<pre class="arcade-ascii-art" aria-hidden="true">${asciiLines}</pre>` : ''}
                            <h3 class="arcade-overlay-title">GRADIENT_DESCENT // LOSS_LANDSCAPE</h3>
                            <p class="arcade-overlay-desc">
                                Navigate parameter position through the loss landscape. Steer the optimizer paddle to eliminate loss terms and converge to global minimum. Adjust learning rate to escape local minima traps.
                            </p>
                            <div class="arcade-overlay-controls-hint">
                                <div class="hint-item"><kbd class="arcade-key-badge">A/D / ←→</kbd> <span>Steer Optimizer</span></div>
                                <div class="hint-item"><kbd class="arcade-key-badge">Space</kbd> <span>Launch / Pause</span></div>
                                <div class="hint-item"><kbd class="arcade-key-badge">[ / ]</kbd> <span>Learning Rate Dial</span></div>
                                <div class="hint-item"><kbd class="arcade-key-badge">P</kbd> <span>Suspend Thread</span></div>
                                <div class="hint-item"><kbd class="arcade-key-badge">R</kbd> <span>Restart</span></div>
                                <div class="hint-item"><kbd class="arcade-key-badge">ESC</kbd> <span>Arcade Menu</span></div>
                            </div>
                            <button class="arcade-btn arcade-btn-primary" id="gradient-start-btn" type="button">
                                ${renderIcon('play')} LAUNCH OPTIMIZATION [ENTER / TAP]
                            </button>
                        </div>
                    </div>

                    <!-- Pause Overlay -->
                    <div class="arcade-game-overlay" id="gradient-pause-overlay" style="display: none;">
                        <div class="arcade-overlay-card">
                            <div class="arcade-overlay-tag">[ OPTIMIZER SUSPENDED ]</div>
                            <h3 class="arcade-overlay-title">OPTIMIZATION PAUSED</h3>
                            <p class="arcade-overlay-desc">Gradient updates halted. Press P, Space, or click Resume to continue descent.</p>
                            <div class="arcade-overlay-actions">
                                <button class="arcade-btn arcade-btn-primary" id="gradient-resume-btn" type="button">
                                    ${renderIcon('play')} RESUME THREAD [P]
                                </button>
                                <button class="arcade-btn arcade-btn-secondary" id="gradient-restart-from-pause-btn" type="button">
                                    ${renderIcon('rotate-ccw')} RESTART [R]
                                </button>
                            </div>
                        </div>
                    </div>

                    <!-- Converged (Epoch Clear) Overlay -->
                    <div class="arcade-game-overlay" id="gradient-converged-overlay" style="display: none;">
                        <div class="arcade-overlay-card arcade-overlay-converged">
                            <div class="arcade-overlay-tag arcade-tag-success">[ GLOBAL MINIMUM REACHED // CONVERGENCE ]</div>
                            <h3 class="arcade-overlay-title">CONVERGED!</h3>
                            <p class="arcade-overlay-desc">All loss terms in epoch eliminated. Parameter weights converged.</p>
                            <div class="arcade-gameover-scores">
                                <div class="arcade-gameover-stat">
                                    <span class="stat-label">LOSS REDUCED</span>
                                    <span class="stat-val" id="gradient-converged-score">000000</span>
                                </div>
                                <div class="arcade-gameover-stat">
                                    <span class="stat-label">EPOCH COMPLETED</span>
                                    <span class="stat-val" id="gradient-converged-epoch">01</span>
                                </div>
                            </div>
                            <div class="arcade-gameover-extra-stats">
                                <span class="arcade-mini-stat">STEPS REMAINING: <strong id="gradient-converged-steps">3</strong></span>
                                <span class="arcade-mini-stat">TERMS CLEARED: <strong id="gradient-converged-blocks">00</strong></span>
                            </div>
                            <div class="arcade-overlay-actions">
                                <button class="arcade-btn arcade-btn-primary" id="gradient-next-epoch-btn" type="button">
                                    ${renderIcon('play')} PROCEED TO NEXT EPOCH [SPACE / ENTER]
                                </button>
                            </div>
                        </div>
                    </div>

                    <!-- Game Over (Diverged) Overlay -->
                    <div class="arcade-game-overlay" id="gradient-gameover-overlay" style="display: none;">
                        <div class="arcade-overlay-card arcade-overlay-gameover">
                            <div class="arcade-overlay-tag arcade-tag-danger">[ OPTIMIZATION FAILED: LOSS DIVERGENCE ]</div>
                            <h3 class="arcade-overlay-title">DIVERGED!</h3>
                            <div class="arcade-gameover-scores">
                                <div class="arcade-gameover-stat">
                                    <span class="stat-label">LOSS REDUCED</span>
                                    <span class="stat-val" id="gradient-final-score">000000</span>
                                </div>
                                <div class="arcade-gameover-stat">
                                    <span class="stat-label">PEAK RECORD</span>
                                    <span class="stat-val" id="gradient-gameover-best">${formattedBest}</span>
                                </div>
                            </div>
                            <div class="arcade-gameover-extra-stats">
                                <span class="arcade-mini-stat">EPOCH REACHED: <strong id="gradient-gameover-epoch">01</strong></span>
                                <span class="arcade-mini-stat">TERMS CLEARED: <strong id="gradient-gameover-blocks">00</strong></span>
                            </div>
                            <div id="gradient-new-highscore-badge" class="arcade-new-record" style="display: none;">
                                ${renderIcon('trophy')} NEW PEAK CONVERGENCE RECORD COMMITTED ${renderIcon('trophy')}
                            </div>
                            <div class="arcade-overlay-actions">
                                <button class="arcade-btn arcade-btn-primary" id="gradient-restart-btn" type="button">
                                    ${renderIcon('rotate-ccw')} RE-INITIALIZE OPTIMIZER [R / ENTER]
                                </button>
                                <button class="arcade-btn arcade-btn-secondary" id="gradient-exit-to-menu-btn" type="button">
                                    ← ARCADE MENU [ESC]
                                </button>
                            </div>
                        </div>
                    </div>
                </div>
            </div>

            <!-- Touch Controls for Mobile Viewports -->
            <div class="arcade-touch-controls arcade-gradient-touch-controls" id="gradient-touch-controls" aria-label="On-screen game controls">
                <div class="arcade-gradient-touch-row">
                    <button class="arcade-touch-btn" id="touch-paddle-left" type="button" aria-label="Steer Optimizer Left">
                        <span aria-hidden="true">${renderIcon('chevron-left')} STEER</span>
                    </button>
                    <button class="arcade-touch-btn touch-btn-launch" id="touch-launch" type="button" aria-label="Launch Ball or Pause">
                        <span id="touch-launch-text" aria-hidden="true">${renderIcon('zap')} LAUNCH</span>
                    </button>
                    <button class="arcade-touch-btn" id="touch-paddle-right" type="button" aria-label="Steer Optimizer Right">
                        <span aria-hidden="true">STEER ${renderIcon('chevron-right')}</span>
                    </button>
                </div>
                <div class="arcade-gradient-touch-row arcade-gradient-lr-row">
                    <button class="arcade-touch-btn touch-btn-temp" id="touch-lr-dec" type="button" aria-label="Decrease Learning Rate">
                        <span>LR -</span>
                    </button>
                    <div class="arcade-touch-temp-readout" aria-hidden="true">
                        <span class="touch-temp-label">LEARNING RATE:</span>
                        <span class="touch-temp-val" id="touch-lr-display">1.0x</span>
                    </div>
                    <button class="arcade-touch-btn touch-btn-temp" id="touch-lr-inc" type="button" aria-label="Increase Learning Rate">
                        <span>LR +</span>
                    </button>
                </div>
                <div class="arcade-touch-tip" aria-hidden="true">
                    <span>Drag across canvas to steer optimizer. Tap LR +/- to balance descent speed against overshoot risk.</span>
                </div>
            </div>
        </div>
    `;
}

/**
 * Renders the full markdown devlog post reading view.
 * @param {Object} post - Post metadata from posts.json
 * @param {string} renderedHtml - HTML output parsed by marked.js
 * @returns {string} HTML markup string
 */
function renderPostDetails(post, renderedHtml) {
    if (!post) return '<div>Post not found</div>';

    const tags = Array.isArray(post.tags) ? post.tags : [];
    const tagPills = tags.map(tag => `<span class="devlog-tag">${tag}</span>`).join('');

    return `
        <div class="devlog-post-container">
            <div class="devlog-back-container" style="margin-bottom: 16px;">
                <button type="button" class="devlog-back-btn" onclick="window.portfolio.loadSection('devlog')" aria-label="Back to Devlog post list">
                    ← Back to Devlog
                </button>
            </div>

            <div class="command-output">
                <span style="color: var(--accent-green);">alij@arch-portfolio</span><span style="color: var(--text-secondary);">:</span><span style="color: var(--accent-blue);">~/devlog</span><span style="color: var(--accent-yellow);">$</span> cat ${post.markdownPath}
            </div>

            <header class="devlog-post-header" style="margin: 16px 0 20px; padding: 14px; background: rgba(255, 255, 255, 0.03); border-radius: 6px; border-left: 3px solid var(--accent-cyan);">
                <div class="devlog-post-meta" style="display: flex; flex-wrap: wrap; gap: 12px; align-items: center; margin-bottom: 8px; font-size: 11px; font-family: 'Fira Code', monospace; color: var(--text-secondary);">
                    <time datetime="${post.date}"><span aria-hidden="true">${renderIcon('calendar')}</span> ${post.date}</time>
                    <span aria-hidden="true">•</span>
                    <span>AUTHOR: AliJ A. Shaikh</span>
                    <span aria-hidden="true">•</span>
                    <span>STATUS: PUBLISHED</span>
                </div>
                <div class="devlog-post-tags" style="display: flex; flex-wrap: wrap; gap: 6px; margin-top: 8px;">
                    ${tagPills}
                </div>
            </header>

            <article class="devlog-markdown-body">
                ${renderedHtml}
            </article>

            <div class="devlog-post-footer" style="margin-top: 32px; padding-top: 16px; border-top: 1px solid var(--border-color); display: flex; justify-content: space-between; align-items: center;">
                <button type="button" class="devlog-back-btn" onclick="window.portfolio.loadSection('devlog')" aria-label="Back to Devlog post list">
                    ← Back to Devlog
                </button>
                <span style="font-size: 11px; color: var(--text-dim); font-family: 'Fira Code', monospace;">EOF // ${post.id}.md</span>
            </div>
        </div>
    `;
}

if (typeof window !== 'undefined') {
    window.renderCard = renderCard;
    window.renderSection = renderSection;
    window.renderGallery = renderGallery;
    window.renderGalleryPagination = renderGalleryPagination;
    window.renderProjectDetails = renderProjectDetails;
    window.renderPostDetails = renderPostDetails;
    window.renderArcadeMenu = renderArcadeMenu;
    window.renderArcadeGamePlaceholder = renderArcadeGamePlaceholder;
    window.renderSnakeGame = renderSnakeGame;
    window.renderStackerGame = renderStackerGame;
    window.renderGradientGame = renderGradientGame;
}


