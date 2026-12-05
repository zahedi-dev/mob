/* ==================================================
   SWIPERS
================================================== */

const modelSwiper = new Swiper('.team__swiper', {
    slidesPerView: 'auto',
    spaceBetween: 8,
    breakpoints: {
        1024: {
            spaceBetween: 18,
            centerInsufficientSlides: true
        }
    },
    watchOverflow: true,
    observer: true,
    observeParents: true
});
/* Left fade: visible while the team list can still be scrolled */
if (typeof modelSwiper !== 'undefined' && modelSwiper) {
    const teamEl = document.querySelector('.team__swiper');

    // A child element: Swiper's observer does not watch its class changes.
    const teamFade = document.createElement('span');

    teamFade.className = 'team__fade';
    teamFade.setAttribute('aria-hidden', 'true');
    teamEl.appendChild(teamFade);

    const syncTeamFade = () => {
        teamFade.classList.toggle(
            'is-visible',
            !modelSwiper.isLocked && !modelSwiper.isEnd
        );
    };

    [
        'setTranslate',
        'reachEnd',
        'fromEdge',
        'resize',
        'update',
        'lock',
        'unlock',
        'breakpoint'
    ].forEach(eventName => modelSwiper.on(eventName, syncTeamFade));

    syncTeamFade();
}

const brandSwiper = new Swiper('.brands__swiper', {
    slidesPerView: 'auto',
    spaceBetween: 18,
    breakpoints: {
        1024: {
            spaceBetween: 20
        },
        1440: {
            spaceBetween: 30
        }
    },
    watchOverflow: true,
    observer: true,
    observeParents: true
});

const miniCategoriesSwiper = new Swiper('.mini__categories_swiper', {
    slidesPerView: 'auto',
    spaceBetween: 18,
    breakpoints: {
        1024: {
            spaceBetween: 50
        }
    },
    watchOverflow: true,
    observer: true,
    observeParents: true
});

/* ==================================================
   MOBILE SIDEBAR / BOTTOM SHEET
================================================== */

(() => {
    const sidebar = document.querySelector(
        '.shop-layout > .sidebar'
    );

    const toolbar = document.querySelector(
        '.shop-content > .mobile-tools'
    );

    if (!sidebar || !toolbar) return;

    const mobile = () =>
        window.matchMedia('(max-width: 1023px)').matches;

    /* ==============================================
       MOVE FILTER FIELDSETS
    ============================================== */

    const groupedFields = [
        ...sidebar.querySelectorAll(
            '#filterSidebar fieldset[data-mobile-sheet]'
        )
    ].map(field => {
        const anchor = document.createComment(
            'original-filter-position'
        );

        field.parentNode.insertBefore(anchor, field);

        return {
            field,
            anchor,
            group: field.dataset.mobileSheet
        };
    });

    function arrangeFilters() {
        groupedFields.forEach(({ field, anchor, group }) => {
            const target = sidebar.querySelector(
                `[data-mobile-slot="${group}"]`
            );

            if (mobile() && target) {
                target.appendChild(field);
            } else {
                anchor.parentNode.insertBefore(
                    field,
                    anchor.nextSibling
                );
            }
        });
    }

    arrangeFilters();

    /* ==============================================
       PANELS
    ============================================== */

    const panels = [
        ...sidebar.querySelectorAll(
            '.sidebar__panel[data-sidebar]'
        )
    ];

    const toggles = [
        ...toolbar.querySelectorAll(
            'button[data-click]'
        )
    ];

    let activeId = null;
    let oldOverflow = '';

    const motion = new WeakMap();

    const PEEK_PX = 112;
    const DISMISS_PX = 190;
    const DRAG_THRESHOLD = 7;

    const translate = (
        panel,
        offset,
        animate = true
    ) => {
        panel.style.transition = animate
            ? 'transform 220ms ease'
            : 'none';

        panel.style.transform =
            `translate3d(0, ${Math.round(offset)}px, 0)`;
    };

    /* ==============================================
       DRAG HANDLES
    ============================================== */

    panels.forEach(panel => {
        const handle = document.createElement('button');

        handle.type = 'button';
        handle.className = 'mobile-sheet-handle';

        handle.setAttribute(
            'aria-label',
            'جابجایی پنل'
        );

        handle.setAttribute(
            'aria-expanded',
            'true'
        );

        handle.innerHTML = `
            <span
                class="mobile-sheet-handle__bar"
                aria-hidden="true"
            ></span>
        `;

        handle.style.touchAction = 'none';

        panel.prepend(handle);

        const state = {
            gesture: null,
            frame: 0,
            offset: 0,
            peek: false,
            suppressClick: false
        };

        motion.set(panel, state);

        const move = (offset, animate = true) => {
            state.offset = offset;
            translate(panel, offset, animate);
        };

        const snap = peek => {
            state.peek = peek;

            handle.setAttribute(
                'aria-expanded',
                String(!peek)
            );

            move(
                peek
                    ? Math.min(
                        PEEK_PX,
                        panel.getBoundingClientRect().height * .3
                    )
                    : 0
            );
        };

        const schedule = () => {
            if (state.frame) return;

            state.frame = requestAnimationFrame(() => {
                state.frame = 0;
                translate(panel, state.offset, false);
            });
        };

        handle.addEventListener('pointerdown', event => {
            if (
                !mobile() ||
                activeId !== panel.dataset.sidebar ||
                !event.isPrimary ||
                event.button !== 0
            ) return;

            event.preventDefault();

            state.gesture = {
                id: event.pointerId,
                startY: event.clientY,
                startOffset: state.offset,
                moved: false
            };

            handle.setPointerCapture(event.pointerId);
            panel.style.transition = 'none';
        });

        handle.addEventListener('pointermove', event => {
            const gesture = state.gesture;

            if (
                !gesture ||
                gesture.id !== event.pointerId
            ) return;

            const delta =
                event.clientY - gesture.startY;

            if (Math.abs(delta) > DRAG_THRESHOLD) {
                gesture.moved = true;
            }

            state.offset = Math.max(
                0,
                Math.min(
                    window.innerHeight,
                    gesture.startOffset + delta
                )
            );

            schedule();
        });

        const finish = (
            event,
            cancelled = false
        ) => {
            const gesture = state.gesture;

            if (
                !gesture ||
                gesture.id !== event.pointerId
            ) return;

            state.gesture = null;

            if (
                handle.hasPointerCapture(event.pointerId)
            ) {
                handle.releasePointerCapture(
                    event.pointerId
                );
            }

            if (state.frame) {
                cancelAnimationFrame(state.frame);
            }

            state.frame = 0;

            if (cancelled || !gesture.moved) {
                move(gesture.startOffset);
                return;
            }

            state.suppressClick = true;

            const delta =
                event.clientY - gesture.startY;

            if (
                delta > DISMISS_PX ||
                state.offset >
                    panel.getBoundingClientRect().height * .55
            ) {
                closeSheet();
            } else {
                snap(state.offset > PEEK_PX / 2);
            }
        };

        handle.addEventListener(
            'pointerup',
            event => finish(event)
        );

        handle.addEventListener(
            'pointercancel',
            event => finish(event, true)
        );

        handle.addEventListener('click', event => {
            if (state.suppressClick) {
                state.suppressClick = false;
                return;
            }

            if (event.detail === 0 && mobile()) {
                snap(!state.peek);
            }
        });
    });

    /* ==============================================
       RESET SHEET
    ============================================== */

    function resetSheet(panel) {
        const state = motion.get(panel);

        if (state?.frame) {
            cancelAnimationFrame(state.frame);
        }

        if (state) {
            state.frame = 0;
            state.gesture = null;
            state.offset = 0;
            state.peek = false;
        }

        panel.style.removeProperty('transform');
        panel.style.removeProperty('transition');

        panel.querySelector(
            ':scope > .mobile-sheet-handle'
        )?.setAttribute(
            'aria-expanded',
            'true'
        );
    }

    /* ==============================================
       RENDER MOBILE SHEETS
    ============================================== */

    /* ==============================================
    MOBILE TOOLS ACTIVE FILTERS
    ============================================== */

    function updateMobileTools() {
        toggles.forEach(button => {
            const id = button.dataset.click;

            let hasFilter = false;

            if (id === 'modelSidebar') {
                hasFilter = !!document.querySelector(
                    '[data-mobile-sheet="modelSidebar"] input[type="checkbox"]:checked'
                );
            }

            if (id === 'filterSidebar') {
                hasFilter = !!document.querySelector(
                    '#filterSidebar [data-filter]:not([data-mobile-sheet]) input[type="checkbox"]:checked'
                );
            }

            const isOpen = activeId === id;

            button.classList.toggle(
                'mobile-tools__active',
                hasFilter || isOpen
            );
        });
    }

    // Update immediately when checkboxes change.
    document.addEventListener('change', event => {
        if (event.target.matches(
            '[data-filter] input[type="checkbox"]'
        )) {
            updateMobileTools();
        }
    });

    // Update after clearing or restoring filters.
    document.addEventListener(
        'shop:brands-updated',
        updateMobileTools
    );

    function render() {
        panels.forEach(panel => {
            const selected =
                panel.dataset.sidebar === activeId;

            panel.classList.toggle(
                'sidebar__active',
                mobile() && selected
            );

            resetSheet(panel);

            if (mobile()) {
                panel.setAttribute(
                    'aria-hidden',
                    String(!selected)
                );
            } else {
                panel.removeAttribute('aria-hidden');
            }
        });

        updateMobileTools();

        toggles.forEach(button => {
            const selected =
                button.dataset.click === activeId;

            button.setAttribute(
                'aria-expanded',
                String(selected)
            );
        });

        const modalOpen =
            mobile() && Boolean(activeId);

        sidebar.classList.toggle(
            'active-display',
            modalOpen
        );

        sidebar.classList.toggle(
            'active',
            modalOpen
        );

        if (modalOpen) {
            if (!sidebar.dataset.scrollLocked) {
                oldOverflow =
                    document.body.style.overflow;

                sidebar.dataset.scrollLocked = 'true';
            }

            document.body.style.overflow = 'hidden';
        } else if (sidebar.dataset.scrollLocked) {
            document.body.style.overflow = oldOverflow;
            delete sidebar.dataset.scrollLocked;
        }
    }

    function closeSheet() {
        if (!activeId) return;

        activeId = null;
        render();
    }

    function openPanel(id) {
        if (
            !panels.some(
                panel => panel.dataset.sidebar === id
            )
        ) return;

        activeId = activeId === id ? null : id;
        render();
    }

    /* ==============================================
       OPEN / CLOSE EVENTS
    ============================================== */

    toggles.forEach(button => {
        const id = button.dataset.click;

        const panel = panels.find(
            item => item.dataset.sidebar === id
        );

        if (!panel) return;

        button.setAttribute(
            'aria-controls',
            panel.id || id
        );

        button.addEventListener(
            'click',
            () => openPanel(id)
        );
    });

    sidebar.addEventListener('click', event => {
        if (event.target === sidebar) {
            closeSheet();
            return;
        }

        // No step navigation while products are loading.
        if (
            document.body.classList.contains('loading') &&
            event.target.closest(
                '[data-next-sidebar], [data-pre-sidebar]'
            )
        ) {
            return;
        }

        const next = event.target.closest(
            '[data-next-sidebar]'
        );

        if (next) {
            next.closest('[data-sidebar]')
                ?.classList.add('next');

            return;
        }

        const previous = event.target.closest(
            '[data-pre-sidebar]'
        );

        if (previous) {
            previous.closest('[data-sidebar]')
                ?.classList.remove('next');

            return;
        }

        if (
            event.target.closest(
                '[data-close-sidebar]'
            )
        ) {
            closeSheet();
        }
    });

    document.addEventListener('keydown', event => {
        if (
            event.key === 'Escape' &&
            mobile()
        ) {
            closeSheet();
        }
    });

    // Close after Apply or Clear.
    document.addEventListener(
        'shop:close-sheet',
        closeSheet
    );

    /* ==============================================
       RESPONSIVE
    ============================================== */

    const desktopQuery = window.matchMedia(
        '(min-width: 1024px)'
    );

    const onViewportChange = () => {
        activeId = null;
        arrangeFilters();
        render();
    };

    if (desktopQuery.addEventListener) {
        desktopQuery.addEventListener(
            'change',
            onViewportChange
        );
    } else {
        desktopQuery.addListener(onViewportChange);
    }

    /* ==============================================
       FILTER MORE / LESS
    ============================================== */

    sidebar.querySelectorAll(
        'fieldset'
    ).forEach(fieldset => {
        const more = fieldset.querySelector(
            '.filters__more'
        );

        const content = fieldset.querySelector(
            '.filters__more--content'
        );

        if (!more || !content) return;

        more.hidden =
            content.querySelectorAll(
                ':scope > label'
            ).length <= 4;

        more.addEventListener('click', () => {
            fieldset.classList.toggle('open');
        });
    });

    render();

    /* ==============================================
       SEARCH ICONS + LOCAL LIST SEARCH
    ============================================== */

    
    // ==========================================
    // STABLE LOCAL FILTER SEARCH
    // ==========================================

    const normalizeSearch = value =>
        String(value ?? '')
            .toLocaleLowerCase()
            .replace(/ي/g, 'ی')
            .replace(/ك/g, 'ک')
            .replace(/[۰-۹]/g, n =>
                String('۰۱۲۳۴۵۶۷۸۹'.indexOf(n))
            )
            .replace(/[٠-٩]/g, n =>
                String('٠١٢٣٤٥٦٧٨٩'.indexOf(n))
            )
            .replace(/\s+/g, ' ')
            .trim();

    document.querySelectorAll(
        '#mobileSearch, #sidebarSearch, .filters__search'
    ).forEach(input => {

        const wrapper =
            input.closest('.filters__search--parent') ||
            input.parentElement;

        const icons = wrapper?.querySelector('.search__icons');
        const deleteIcon = icons?.querySelector('.delete__icon');

        const fieldset = input.closest('fieldset');

        const list = input.matches('.filters__search')
            ? fieldset?.querySelector('.filters__more--content')
            : null;

        const labels = list
            ? [...list.querySelectorAll(':scope > label')]
            : [];

        const isModelList =
            Boolean(list?.classList.contains('model__mobiles'));

        const more = fieldset?.querySelector('.filters__more');

        let emptyMessage = null;

        if (list) {
            // A stable overlay container.
            const container = document.createElement('div');

            container.className = 'model-search-container';

            if (!isModelList) {
                container.classList.add('filter-search-container--other');
            }

            list.parentNode.insertBefore(container, list);
            container.appendChild(list);

            emptyMessage = document.createElement('p');
            emptyMessage.className = 'filter-search-empty';
            emptyMessage.textContent = 'موردی یافت نشد';
            emptyMessage.hidden = true;

            container.appendChild(emptyMessage);
        }

        const update = () => {
            const query = normalizeSearch(input.value);

            icons?.classList.toggle('search', !query);
            icons?.classList.toggle('delete', Boolean(query));

            if (!list) return;

            let found = 0;

            const selectedBrands = isModelList
                ? new Set(
                    [...document.querySelectorAll(
                        '[data-filter="brands"] input[type="checkbox"]:checked'
                    )].map(checkbox => checkbox.value)
                )
                : null;

            labels.forEach(label => {
                const text = normalizeSearch(label.textContent);

                const matches =
                    (!query || text.includes(query)) &&
                    (!isModelList ||
                        selectedBrands.size === 0 ||
                        selectedBrands.has(label.dataset.brand));

                label.hidden = !matches;
                label.style.display = matches ? '' : 'none';

                if (matches) found++;
            });

            const noResults =
                (Boolean(query) ||
                    (isModelList && selectedBrands.size > 0)) &&
                found === 0;

            list.classList.toggle('is-empty', noResults);

            if (emptyMessage) {
                emptyMessage.hidden = !noResults;
            }

            list.scrollTop = 0;

            if (more && !isModelList) {
                more.style.visibility = query ? 'hidden' : '';
                more.style.pointerEvents = query ? 'none' : '';
            }
        };

        input.addEventListener('input', update);

        if (isModelList) {
            document.addEventListener('change', event => {
                if (event.target.matches(
                    '[data-filter="brands"] input[type="checkbox"]'
                )) {
                    update();
                }
            });

            document.addEventListener(
                'shop:brands-updated',
                update
            );
        }

        // Existing X icon.
        deleteIcon?.addEventListener('click', event => {
            event.preventDefault();
            event.stopPropagation();

            input.value = '';

            input.dispatchEvent(
                new Event('input', { bubbles: true })
            );

            input.focus();
        });

        update();
    });
})();

/* ==================================================
   CUSTOM DROPDOWN
================================================== */

document.querySelectorAll(
    '.custom-dropdown'
).forEach(dropdown => {
    if (
        dropdown.dataset.initialized === 'true'
    ) return;

    const trigger = dropdown.querySelector(
        '.custom-dropdown-trigger'
    );

    const menu = dropdown.querySelector(
        '.custom-dropdown-menu'
    );

    if (!trigger || !menu) return;

    const selectedText = trigger.querySelector('span');

    dropdown.dataset.initialized = 'true';

    const close = () => {
        dropdown.classList.remove('open');

        trigger.setAttribute(
            'aria-expanded',
            'false'
        );
    };

    const open = () => {
        document.querySelectorAll(
            '.custom-dropdown.open'
        ).forEach(item => {
            item.classList.remove('open');

            item.querySelector(
                '.custom-dropdown-trigger'
            )?.setAttribute(
                'aria-expanded',
                'false'
            );
        });

        dropdown.classList.add('open');

        trigger.setAttribute(
            'aria-expanded',
            'true'
        );
    };

    trigger.setAttribute(
        'aria-expanded',
        'false'
    );

    trigger.addEventListener('click', event => {
        event.stopPropagation();

        dropdown.classList.contains('open')
            ? close()
            : open();
    });

    menu.addEventListener('click', event => {
        const option = event.target.closest(
            '.custom-dropdown-option'
        );

        if (!option || !menu.contains(option)) return;

        menu.querySelector(
            '.custom-dropdown-option.selected'
        )?.classList.remove('selected');

        option.classList.add('selected');

        if (selectedText) {
            selectedText.textContent =
                option.textContent.trim();
        }

        dropdown.dataset.value =
            option.dataset.value;

        close();

        dropdown.dispatchEvent(
            new CustomEvent('change', {
                bubbles: true,
                detail: {
                    value: option.dataset.value,
                    text: option.textContent.trim()
                }
            })
        );
    });

    const initial = menu.querySelector(
        '.custom-dropdown-option.selected'
    ) || menu.querySelector(
        '.custom-dropdown-option'
    );

    if (initial) {
        initial.classList.add('selected');

        if (selectedText) {
            selectedText.textContent =
                initial.textContent.trim();
        }

        dropdown.dataset.value =
            initial.dataset.value;
    }
});

document.addEventListener('click', event => {
    if (!event.target.closest('.custom-dropdown')) {
        document.querySelectorAll(
            '.custom-dropdown.open'
        ).forEach(dropdown => {
            dropdown.classList.remove('open');

            dropdown.querySelector(
                '.custom-dropdown-trigger'
            )?.setAttribute(
                'aria-expanded',
                'false'
            );
        });
    }
});

/* ==================================================
   PRODUCTS / FILTERS / INFINITE SCROLL
================================================== */

const createProductFilters = ({
    api = '/api/products',
    debounceDelay = 400,
    perPage = 12
} = {}) => {
    const grid = document.getElementById('products');

    if (!grid) return null;

    const count = document.querySelector(
        '.products-header span'
    );

    const empty = document.getElementById(
        'emptyProducts'
    );

    const sidebarResult = document.getElementById(
        'sidebarResult'
    );

    const loadMore = document.getElementById(
        'productsLoadMore'
    );

    const desktopSearch = document.getElementById(
        'sidebarSearch'
    );

    const mobileSearch = document.getElementById(
        'mobileSearch'
    );

    const sortDropdown = document.getElementById(
        'desktopSortCustom'
    );

    const isMobile = () =>
        window.matchMedia(
            '(max-width: 1023px)'
        ).matches;

    const cardCount = () =>
        grid.querySelectorAll(
            ':scope > .section__products--item:not(.products__skeleton--temporary)'
        ).length;

    const cloneFilters = filters =>
        Object.fromEntries(
            Object.entries(filters).map(
                ([key, values]) => [
                    key,
                    [...values]
                ]
            )
        );

    /* ==============================================
       READ FILTERS
    ============================================== */

    const readFilters = () => {
        const filters = {};

        document.querySelectorAll(
            '[data-filter]'
        ).forEach(group => {
            const key = group.dataset.filter;

            if (!key) return;

            const selected = [
                ...group.querySelectorAll(
                    'input[type="checkbox"]:checked'
                )
            ].map(input => input.value);

            filters[key] = [
                ...new Set([
                    ...(filters[key] || []),
                    ...selected
                ])
            ].sort();
        });

        return filters;
    };

    /* Keep clear actions in sync with the actual selected controls. */
    const updateClearButtons = () => {
        document.querySelectorAll('[data-sidebar] .clearFilters').forEach(button => {
            const panel = button.closest('[data-sidebar]');
            if (!panel) return;
            let inputs;
            if (panel.id === 'modelSidebar') {
                inputs = document.querySelectorAll(
                    '[data-filter][data-mobile-sheet="modelSidebar"] input[type="checkbox"]:checked'
                );
            } else if (panel.id === 'filterSidebar' && isMobile()) {
                inputs = document.querySelectorAll(
                    '#filterSidebar [data-filter]:not([data-mobile-sheet]) input[type="checkbox"]:checked'
                );
            } else {
                inputs = panel.querySelectorAll(
                    '[data-filter] input[type="checkbox"]:checked'
                );
            }
            button.hidden = inputs.length === 0;
            button.setAttribute('aria-hidden', String(button.hidden));
        });
    };

    document.addEventListener('change', event => {
        if (event.target.matches('[data-filter] input[type="checkbox"]')) {
            updateClearButtons();
        }
    });
    document.addEventListener('shop:brands-updated', updateClearButtons);
    window.matchMedia('(min-width: 1024px)').addEventListener?.('change', updateClearButtons);

    /* ==============================================
       STATE
    ============================================== */

    const state = {
        search:
            desktopSearch?.value.trim() ||
            mobileSearch?.value.trim() ||
            '',
        sort: sortDropdown?.dataset.value || 'new',
        filters: readFilters(),
        page: 1
    };

    const initialTotal = Number(
        grid.dataset.total
    );

    let total =
        grid.hasAttribute('data-total') &&
        Number.isFinite(initialTotal) &&
        initialTotal >= 0
            ? initialTotal
            : null;

    let loadedCount = cardCount();

    let hasMore = total === null
        ? loadedCount === perPage
        : loadedCount < total;

    let loading = false;
    let controller = null;
    let requestId = 0;
    let pendingQuery = null;
    let searchTimer = null;
    let appendError = false;
    let failedFilterRequest = false;
    let observer = null;
    let filterPreview = null;

    /* ==============================================
       QUERY
    ============================================== */

    const makeQuery = (
        page,
        selection = state
    ) => {
        const params = new URLSearchParams();

        if (selection.search) {
            params.set(
                'search',
                selection.search
            );
        }

        params.set('sort', selection.sort);
        params.set('page', String(page));
        params.set('limit', String(perPage));

        Object.entries(selection.filters)
            .sort(([a], [b]) => a.localeCompare(b))
            .forEach(([name, values]) => {
                [...new Set(values)]
                    .sort()
                    .forEach(value => {
                        params.append(
                            `${name}[]`,
                            value
                        );
                    });
            });

        return params.toString();
    };

    const selectionKey = selection =>
        makeQuery(1, selection);

    const snapshot = () => ({
        search: state.search,
        sort: state.sort,
        filters: cloneFilters(state.filters),
        page: state.page,
        total,
        loadedCount,
        hasMore
    });

    let applied = snapshot();
    let appliedKey = selectionKey(applied);

    /* ==============================================
       UI
    ============================================== */

    const updateCount = () => {
        if (count) {
            count.textContent =
                `${(total ?? loadedCount).toLocaleString('fa-IR')} محصول`;
        }

        if (empty) {
            const showEmpty =
                loadedCount === 0;

            empty.hidden = !showEmpty;

            empty.style.display =
                showEmpty ? '' : 'none';
        }

        // Sidebar message: only when a search returned nothing.
        if (sidebarResult) {
            sidebarResult.hidden = !(
                applied.search && loadedCount === 0
            );
        }
    };

    const setBusy = busy => {
        grid.setAttribute(
            'aria-busy',
            String(busy)
        );
    };

    const showLoader = () => {
        if (loadMore) {
            loadMore.hidden = false;
        }
    };

    const hideLoader = () => {
        if (loadMore) {
            loadMore.hidden = true;
        }
    };

    /* ==============================================
       RESTORE CONTROLS
    ============================================== */

    const syncControls = () => {
        document.querySelectorAll(
            '[data-filter] input[type="checkbox"]'
        ).forEach(input => {
            const key = input.closest(
                '[data-filter]'
            )?.dataset.filter;

            input.checked = Boolean(
                state.filters[key]?.includes(
                    input.value
                )
            );
        });

        if (desktopSearch) {
            desktopSearch.value = state.search;
        }

        if (mobileSearch) {
            mobileSearch.value = state.search;
        }

        document.querySelectorAll(
            '#sortSidebar input[name="sort"]'
        ).forEach(input => {
            input.checked =
                input.value === state.sort;
        });

        if (sortDropdown) {
            sortDropdown.dataset.value =
                state.sort;

            sortDropdown.querySelectorAll(
                '.custom-dropdown-option'
            ).forEach(option => {
                const selected =
                    option.dataset.value ===
                    state.sort;

                option.classList.toggle(
                    'selected',
                    selected
                );

                if (selected) {
                    const label =
                        sortDropdown.querySelector(
                            '.custom-dropdown-trigger span'
                        );

                    if (label) {
                        label.textContent =
                            option.textContent.trim();
                    }
                }
            });
        }
    };

    const restoreApplied = () => {
        state.search = applied.search;
        state.sort = applied.sort;
        state.filters = cloneFilters(
            applied.filters
        );
        state.page = applied.page;

        total = applied.total;
        loadedCount = applied.loadedCount;
        hasMore = applied.hasMore;

        syncControls();

        document.dispatchEvent(
            new Event('shop:brands-updated')
        );

        updateCount();
        updateClearButtons();
    };

    /* ==============================================
       TEMPORARY SKELETON
    ============================================== */

    const createSkeletonCard = () => {
        const card = document.createElement(
            'article'
        );

        card.className =
            'section__products--item products__skeleton--temporary';

        card.setAttribute(
            'aria-hidden',
            'true'
        );

        card.innerHTML = `
            <div class="products__item--header">
                <img alt="" width="144" height="144">
            </div>

            <div class="products__item--detail">
                <h3 class="title">&nbsp;</h3>
                <span class="text">&nbsp;</span>
            </div>

            <div class="products__item--cart">
                <div class="products__cart--price">
                    <span class="products__item--price">&nbsp;</span>

                    <div class="products__item--discount">
                        <span class="price">&nbsp;</span>
                        <span class="price-text">&nbsp;</span>
                    </div>
                </div>

                <div class="products__cart--add">
                    <svg width="24" height="24"></svg>
                </div>
            </div>
        `;

        return card;
    };

    /* ==============================================
       SENTINEL
    ============================================== */

    const sentinel = document.createElement(
        'div'
    );

    sentinel.className =
        'products-scroll-sentinel';

    sentinel.style.height = '1px';

    sentinel.setAttribute(
        'aria-hidden',
        'true'
    );

    (loadMore || grid).after(sentinel);

    /* ==============================================
       ERROR NOTICE
    ============================================== */

    const notice = document.createElement(
        'div'
    );

    notice.className =
        'products-request-error';

    notice.style.cssText =
        'display:none;text-align:center;padding:14px;color:#910C08;font-size:14px;';

    notice.setAttribute('role', 'status');

    sentinel.before(notice);

    const clearNotice = () => {
        notice.hidden = true;
        notice.style.display = 'none';
        notice.replaceChildren();
    };

    const showNotice = message => {
        notice.replaceChildren(
            document.createTextNode(message)
        );

        notice.hidden = false;
        notice.style.display = 'block';
    };

    /* ==============================================
       OBSERVER
    ============================================== */

    const stopObserver = () => {
        observer?.unobserve(sentinel);
    };

    const resumeObserver = () => {
        stopObserver();

        if (
            !loading &&
            !searchTimer &&
            !filterPreview &&
            hasMore &&
            !appendError &&
            selectionKey(state) === appliedKey
        ) {
            observer?.observe(sentinel);
        }
    };

    /* ==============================================
       FILTER PREVIEW - 8 CARDS
    ============================================== */

    const startFilterPreview = () => {
        stopObserver();

        document.body.classList.add(
            'loading'
        );

        setBusy(true);

        if (empty) {
            empty.hidden = true;
            empty.style.display = 'none';
        }

        if (sidebarResult) {
            sidebarResult.hidden = true;
        }

        if (filterPreview) return;

        const gridTop =
            grid.getBoundingClientRect().top +
            window.scrollY;

        const targetTop = Math.max(
            0,
            gridTop - 32
        );

        if (window.scrollY > targetTop) {
            window.scrollTo({
                top: targetTop,
                behavior: 'instant'
            });
        }

        const originalNodes =
            Array.from(grid.childNodes);

        const cards = Array.from(
            grid.querySelectorAll(
                ':scope > .section__products--item'
            )
        );

        cards.slice(8).forEach(
            card => card.remove()
        );

        const visibleCount = Math.min(
            cards.length,
            8
        );

        const missingCount =
            8 - visibleCount;

        if (missingCount > 0) {
            const fragment =
                document.createDocumentFragment();

            for (
                let i = 0;
                i < missingCount;
                i++
            ) {
                fragment.appendChild(
                    createSkeletonCard()
                );
            }

            grid.appendChild(fragment);
        }

        filterPreview = originalNodes;
    };

    const finishFilterPreview = (
        restore = false
    ) => {
        if (restore && filterPreview) {
            grid.replaceChildren(
                ...filterPreview
            );
        }

        filterPreview = null;

        document.body.classList.remove(
            'loading'
        );
    };

    /* ==============================================
       CANCEL REQUEST
    ============================================== */

    const cancelPending = () => {
        requestId++;

        controller?.abort();

        controller = null;
        pendingQuery = null;
        loading = false;

        hideLoader();
        setBusy(false);
    };

    /* ==============================================
       APPEND RETRY
    ============================================== */

    const showRetry = () => {
        notice.replaceChildren();

        sentinel.before(notice);

        const button =
            document.createElement('button');

        button.type = 'button';

        button.textContent =
            'اتصال اینترنت خود را بررسی کنید — تلاش مجدد';

        button.style.cssText =
            'border:1px solid #910C08;border-radius:12px;padding:10px 16px;background:#fff;color:#910C08;cursor:pointer;font:inherit;';

        button.addEventListener('click', () => {
            appendError = false;
            clearNotice();

            requestPage(
                state.page + 1,
                true
            );
        });

        notice.append(button);

        notice.hidden = false;
        notice.style.display = 'block';
    };

    /* Mobile: the apply button itself becomes "تلاش مجدد".
       Desktop: no message; the list and the selected filters stay as they are
       (and the request is retried automatically when the internet is back). */
    const setRetryLabel = on => {
        document.querySelectorAll('[data-apply-sidebar]').forEach(button => {
            if (on) {
                if (!('label' in button.dataset)) {
                    button.dataset.label = button.textContent;
                }

                button.textContent = 'تلاش مجدد';
            } else if ('label' in button.dataset) {
                button.textContent = button.dataset.label;
                delete button.dataset.label;
            }
        });
    };

    const showFilterError = networkIssue => {
        if (isMobile()) {
            setRetryLabel(true);
        }
    };

    // Changing the selection after a failure = a fresh "اعمال" again.
    document.addEventListener('change', event => {
        if (event.target.matches('[data-filter] input[type="checkbox"]')) {
            setRetryLabel(false);
        }
    });

    /* ==============================================
       AJAX REQUEST
    ============================================== */

    const requestPage = async (
        page,
        append = false
    ) => {
        const query = makeQuery(page);
        const key = selectionKey(state);

        if (append) {
            if (
                loading ||
                searchTimer ||
                filterPreview ||
                appendError ||
                !hasMore ||
                page !== state.page + 1 ||
                key !== appliedKey
            ) return;

            if (navigator.onLine === false) {
                appendError = true;
                showRetry();

                return false;
            }
        } else {
            if (
                loading &&
                pendingQuery === query
            ) {
                return;
            }

            if (key === appliedKey) {
                if (loading) {
                    cancelPending();
                }

                finishFilterPreview(true);
                restoreApplied();
                resumeObserver();

                return true;
            }

            // Offline: do not touch the list or the user's selected filters.
            if (navigator.onLine === false) {
                cancelPending();
                finishFilterPreview(true);

                failedFilterRequest = true;
                showFilterError(true);
                updateClearButtons();

                return false;
            }

            cancelPending();
            startFilterPreview();
        }

        if (!append) {
            failedFilterRequest = false;
            setRetryLabel(false);
        }

        const id = ++requestId;

        const currentController =
            new AbortController();

        controller = currentController;
        pendingQuery = query;
        loading = true;
        let timedOut = false;
        const timeoutId = setTimeout(() => {
            timedOut = true;
            currentController.abort();
        }, 15000);

        clearNotice();
        setBusy(true);

        if (append) {
            showLoader();
        }

        try {
            const response = await fetch(
                `${api}?${query}`,
                {
                    signal:
                        currentController.signal,

                    headers: {
                        Accept: 'application/json'
                    }
                }
            );

            if (!response.ok) {
                throw new Error(
                    `HTTP ${response.status}`
                );
            }

            const data =
                await response.json();

            if (id !== requestId) return;

            if (
                !data ||
                typeof data.html !== 'string' ||
                !Number.isInteger(data.total) ||
                data.total < 0
            ) {
                throw new Error(
                    'Invalid products API response'
                );
            }

            const template =
                document.createElement(
                    'template'
                );

            template.innerHTML =
                data.html;

            const received =
                template.content.querySelectorAll(
                    '.section__products--item'
                ).length;

            if (
                received > perPage ||
                (
                    data.total > 0 &&
                    received === 0
                )
            ) {
                throw new Error(
                    'Invalid products page length'
                );
            }

            if (!append) {
                grid.replaceChildren(
                    template.content
                );

                finishFilterPreview();
            } else {
                grid.appendChild(
                    template.content
                );
            }

            total = data.total;
            loadedCount = cardCount();
            state.page = page;

            hasMore =
                received > 0 &&
                loadedCount < total;

            appendError = false;

            if (!append) {
                appliedKey = key;
            }

            applied = snapshot();

            updateCount();
            updateClearButtons();
            return true;

        } catch (error) {
            if (id !== requestId) return;

            if (
                error.name !== 'AbortError' || timedOut
            ) {
                console.error(
                    'Products API:',
                    error
                );

                const networkIssue =
                    timedOut ||
                    navigator.onLine === false ||
                    error instanceof TypeError;

                if (append) {
                    appendError = true;
                    showRetry();
                } else {
                    // Restore the old products, but do NOT wipe the user's
                    // newly selected filters. They can retry without reselecting.
                    finishFilterPreview(true);
                    updateCount();
                    updateClearButtons();

                    failedFilterRequest = true;
                    showFilterError(networkIssue);
                }
            }
            return false;
        } finally {
            clearTimeout(timeoutId);
            if (id === requestId) {
                controller = null;
                pendingQuery = null;
                loading = false;

                hideLoader();

                if (!append) {
                    finishFilterPreview(true);
                }

                setBusy(false);
                resumeObserver();
            }
        }
    };

    /* ==============================================
       MOBILE SHEET LOADING (spinner on the apply button)
    ============================================== */

    const trackSheetLoading = (panel, action) => {
        const buttons = panel
            ? [...panel.querySelectorAll('[data-apply-sidebar]')]
            : [];

        const clear = panel?.querySelector('.clearFilters');

        const steps = panel
            ? [...panel.querySelectorAll('[data-next-sidebar], [data-pre-sidebar]')]
            : [];

        steps.forEach(button => {
            button.style.pointerEvents = 'none';
            button.style.opacity = '.5';
        });

        buttons.forEach(button => {
            button.classList.add('is-loading');
            button.setAttribute('aria-busy', 'true');
        });

        if (clear) {
            clear.style.pointerEvents = 'none';
            clear.style.opacity = '.5';
        }

        return Promise.resolve(action)
            .then(success => {
                if (success) {
                    document.dispatchEvent(new Event('shop:close-sheet'));
                }
            })
            .finally(() => {
                buttons.forEach(button => {
                    button.classList.remove('is-loading');
                    button.removeAttribute('aria-busy');
                });

                steps.forEach(button => {
                    button.style.pointerEvents = '';
                    button.style.opacity = '';
                });

                if (clear) {
                    clear.style.pointerEvents = '';
                    clear.style.opacity = '';
                }
            });
    };

    /* ==============================================
       FILTER ACTIONS
    ============================================== */

    const fetchProducts = () => {
        if (searchTimer) {
            clearTimeout(searchTimer);
            searchTimer = null;
        }

        clearNotice();

        return requestPage(
            1,
            false
        );
    };

    const search = value => {
        const next = value.trim();

        if (
            next === state.search &&
            (
                searchTimer ||
                loading ||
                selectionKey(state) ===
                    appliedKey
            )
        ) return;

        state.search = next;

        if (searchTimer) {
            clearTimeout(searchTimer);
        }

        searchTimer = null;

        stopObserver();

        if (loading) {
            cancelPending();
        }

        if (
            selectionKey(state) ===
            appliedKey
        ) {
            finishFilterPreview(true);
            restoreApplied();
            resumeObserver();

            return;
        }

        startFilterPreview();

        searchTimer = setTimeout(() => {
            searchTimer = null;
            fetchProducts();
        }, debounceDelay);
    };

    const applyFilters = () => {
        state.filters = readFilters();

        return fetchProducts();
    };

    /* ==============================================
       CLEAR CURRENT SECTION ONLY
    ============================================== */

    const clearFilters = (
        sectionId = null
    ) => {
        if (!sectionId) return;

        let groups = [];

        if (
            sectionId === 'modelSidebar'
        ) {
            groups = [
                ...document.querySelectorAll(
                    '[data-filter][data-mobile-sheet="modelSidebar"]'
                )
            ];
        } else if (
            sectionId === 'filterSidebar'
        ) {
            groups = [
                ...document.querySelectorAll(
                    isMobile()
                        ? '#filterSidebar [data-filter]:not([data-mobile-sheet])'
                        : '#filterSidebar [data-filter]'
                )
            ];
        } else {
            const panel =
                document.getElementById(
                    sectionId
                );

            if (!panel) return;

            groups = [
                ...panel.querySelectorAll(
                    '[data-filter]'
                )
            ];
        }

        groups.forEach(group => {
            group.querySelectorAll(
                'input[type="checkbox"]:checked'
            ).forEach(input => {
                input.checked = false;
            });
        });
        
        document.dispatchEvent(
            new Event('shop:brands-updated')
        );

        updateClearButtons();
        const result = applyFilters();

        if (isMobile()) {
            trackSheetLoading(
                document.getElementById(sectionId),
                result
            );
        }

        return result;
    };

    const setSort = value => {
        if (!value) return;

        state.sort = value;

        return fetchProducts();
    };

    /* ==============================================
       INFINITE SCROLL
    ============================================== */

    const loadNext = () => {
        if (
            loading ||
            searchTimer ||
            filterPreview ||
            !hasMore ||
            appendError ||
            selectionKey(state) !==
                appliedKey
        ) return;

        stopObserver();

        requestPage(
            state.page + 1,
            true
        );
    };

    const setPage = page => {
        if (
            !Number.isInteger(page) ||
            page < 1
        ) return;

        if (
            page === state.page + 1
        ) {
            loadNext();
        } else if (page === 1) {
            fetchProducts();
        }
    };

    const createObserver = () => {
        observer?.disconnect();

        if (
            !('IntersectionObserver' in window)
        ) return;

        observer = new IntersectionObserver(
            entries => {
                if (
                    entries[0]?.isIntersecting
                ) {
                    loadNext();
                }
            },
            {
                root: null,

                rootMargin: isMobile()
                    ? '0px 0px 250px 0px'
                    : '0px 0px 1200px 0px',

                threshold: 0
            }
        );

        resumeObserver();
    };

    /* ==============================================
       SEARCH EVENTS
    ============================================== */

    [
        desktopSearch,
        mobileSearch
    ].forEach(input => {
        input?.addEventListener(
            'input',
            () => {
                const other =
                    input === desktopSearch
                        ? mobileSearch
                        : desktopSearch;

                if (other) {
                    other.value =
                        input.value;
                }

                search(input.value);
            }
        );
    });

    /* ==============================================
       DESKTOP FILTER EVENTS
    ============================================== */

    document.addEventListener(
        'change',
        event => {
            if (
                event.target.matches(
                    '[data-filter] input[type="checkbox"]'
                ) &&
                !isMobile()
            ) {
                applyFilters();
            }
        }
    );

    /* ==============================================
       MOBILE APPLY + SECTION CLEAR
    ============================================== */

    document.addEventListener(
        'click',
        event => {
            const applyButton =
                event.target.closest(
                    '[data-apply-sidebar]'
                );

            if (applyButton) {
                const panel =
                    applyButton.closest(
                        '[data-sidebar]'
                    );

                if (!panel) return;

                let action;
                if (panel.id === 'sortSidebar') {
                    const selected = panel.querySelector('input[name="sort"]:checked');
                    action = selected ? setSort(selected.value) : Promise.resolve(true);
                } else {
                    action = applyFilters();
                }
                if (isMobile()) {
                    trackSheetLoading(panel, action);
                }

                return;
            }

            const clearButton =
                event.target.closest(
                    '.clearFilters'
                );

            if (!clearButton) return;

            event.preventDefault();

            const panel =
                clearButton.closest(
                    '[data-sidebar]'
                );

            if (!panel) return;

            clearFilters(panel.id);
        }
    );

    /* ==============================================
       SORT DROPDOWN
    ============================================== */

    sortDropdown?.addEventListener(
        'change',
        event => {
            if (!isMobile()) {
                setSort(
                    event.detail.value
                );
            }
        }
    );

    /* ==============================================
       VIEWPORT OBSERVER
    ============================================== */

    const media = window.matchMedia(
        '(max-width: 1023px)'
    );

    if (media.addEventListener) {
        media.addEventListener(
            'change',
            createObserver
        );
    } else {
        media.addListener(
            createObserver
        );
    }

    /* ==============================================
       CONNECTION RESTORED -> RETRY AUTOMATICALLY
    ============================================== */

    window.addEventListener('online', () => {
        if (loading) return;

        if (failedFilterRequest) {
            fetchProducts().then(success => {
                if (success && isMobile()) {
                    document.dispatchEvent(new Event('shop:close-sheet'));
                }
            });

            return;
        }

        if (appendError) {
            appendError = false;
            clearNotice();

            requestPage(state.page + 1, true);
        }
    });

    /* ==============================================
       INIT
    ============================================== */

    updateCount();
    updateClearButtons();
    createObserver();

    return {
        search,
        applyFilters,
        clearFilters,
        setSort,
        setPage,
        fetchProducts,
        loadNext,

        getState: () => ({
            ...state,
            filters: cloneFilters(
                state.filters
            ),
            total,
            loadedCount,
            hasMore,
            loading,
            appendError
        })
    };
};

/* ==================================================
   INITIALIZE PRODUCTS
================================================== */

let productFilters = null;

function initializeProducts() {
    if (productFilters) return;

    productFilters = createProductFilters({
        api: 'https://ghabmob.com/mhd/products.php',
        debounceDelay: 400,
        perPage: 12
    });
}

if (
    document.readyState === 'complete'
) {
    initializeProducts();
} else {
    window.addEventListener(
        'load',
        initializeProducts,
        { once: true }
    );
}