document.addEventListener('DOMContentLoaded', () => {
    /* =========================================
       ۱. گالری تصاویر محصول
       ========================================= */
    (() => {
        const swiperEl = document.getElementById('productMainSwiper');
        const swiperWrapper = document.getElementById('productMainWrapper');
        const thumbsContainer = document.querySelector('.gallery__thumbs');
        const thumbs = [...document.querySelectorAll('.gallery__thumb')];

        if (!swiperEl || !swiperWrapper || !thumbs.length || typeof Swiper === 'undefined') return;

        // ساخت اسلایدهای عکس بزرگ از روی همان یک بار خروجی PHP در تامبنیل‌ها
        swiperWrapper.innerHTML = '';
        const fancyboxItems = [];

        thumbs.forEach((thumb, idx) => {
            const imgEl = thumb.querySelector('img');
            const fullSrc = thumb.getAttribute('data-img') || imgEl?.getAttribute('src') || '';
            const altText = imgEl?.getAttribute('alt') || thumb.getAttribute('aria-label') || '';

            fancyboxItems.push({
                src: fullSrc,
                caption: altText
            });

            const slide = document.createElement('div');
            slide.className = 'swiper-slide';
            slide.innerHTML = `<img src="${fullSrc}" alt="${altText}" class="gallery__main-img" data-slide-index="${idx}" width="500" height="600" style="cursor: zoom-in;">`;
            swiperWrapper.appendChild(slide);
        });

        // باز کردن خود Fancybox با کلیک روی عکس بزرگ اسلایدر
        if (typeof Fancybox !== 'undefined') {
            swiperWrapper.addEventListener('click', (e) => {
                const clickedImg = e.target.closest('.gallery__main-img');
                if (!clickedImg) return;
                const startIndex = Number(clickedImg.dataset.slideIndex ?? mainSwiper.activeIndex ?? 0);
                Fancybox.show(fancyboxItems, {
                    startIndex,
                    Carousel: {
                        infinite: true
                    }
                });
            });
        }

        const initialIndex = Math.max(
            0,
            thumbs.findIndex((t) => t.classList.contains('gallery__thumb--active'))
        );

        function syncActiveThumb(index) {
            thumbs.forEach((t, i) => {
                t.classList.toggle('gallery__thumb--active', i === index);
            });

            const activeThumb = thumbs[index];
            if (activeThumb) {
                activeThumb.scrollIntoView({
                    behavior: 'smooth',
                    block: 'nearest',
                    inline: 'center'
                });
            }
        }

        const mainSwiper = new Swiper('#productMainSwiper', {
            initialSlide: initialIndex,
            slidesPerView: 1,
            spaceBetween: 16,
            speed: 350,
            grabCursor: true,
            resistanceRatio: 0.75,
            on: {
                slideChange() {
                    syncActiveThumb(this.activeIndex);
                }
            }
        });

        // کلیک روی تصاویر کوچک -> حرکت نرم Swiper به همان اسلاید
        thumbs.forEach((thumb, index) => {
            thumb.addEventListener('click', () => {
                mainSwiper.slideTo(index);
            });
        });

        // اسکرول افقی لیست تامبنیل‌ها با چرخ ماوس در دسکتاپ
        if (thumbsContainer) {
            thumbsContainer.addEventListener(
                'wheel',
                (e) => {
                    if (window.matchMedia('(min-width: 1024px)').matches && Math.abs(e.deltaY) > Math.abs(e.deltaX)) {
                        e.preventDefault();
                        thumbsContainer.scrollLeft -= e.deltaY;
                    }
                },
                { passive: false }
            );

            let isDown = false;
            let startX = 0;
            let scrollStart = 0;
            let moved = false;

            thumbsContainer.addEventListener('pointerdown', (e) => {
                if (!window.matchMedia('(min-width: 1024px)').matches || e.button !== 0) return;
                isDown = true;
                moved = false;
                startX = e.clientX;
                scrollStart = thumbsContainer.scrollLeft;
                thumbsContainer.style.scrollBehavior = 'auto';
            });

            window.addEventListener('pointermove', (e) => {
                if (!isDown) return;
                const dx = e.clientX - startX;
                if (Math.abs(dx) > 5) moved = true;
                thumbsContainer.scrollLeft = scrollStart - dx;
            });

            window.addEventListener('pointerup', () => {
                if (!isDown) return;
                isDown = false;
                thumbsContainer.style.scrollBehavior = 'smooth';
            });

            // جلوگیری از کلیک ناخواسته هنگام درگ کردن تامبنیل‌ها
            thumbsContainer.addEventListener(
                'click',
                (e) => {
                    if (moved) {
                        e.stopPropagation();
                        moved = false;
                    }
                },
                true
            );
        }
    })();
    /* =========================================
       ۲. انتخاب جنس قاب و به‌روزرسانی قیمت
       ========================================= */
    const materialCards = document.querySelectorAll('.material-card');
    const desktopPriceEl = document.getElementById('desktopPriceVal');
    const mobilePriceEl = document.getElementById('mobilePriceVal');

    function selectMaterialCard(card) {
        if (card.classList.contains('material-card--active')) return;

        materialCards.forEach((item) => {
            item.classList.remove('material-card--active');
            item.setAttribute('aria-checked', 'false');
        });

        card.classList.add('material-card--active');
        card.setAttribute('aria-checked', 'true');

        const price = card.getAttribute('data-price');
        if (price) {
            if (desktopPriceEl) desktopPriceEl.textContent = price;
            if (mobilePriceEl) mobilePriceEl.innerHTML = `${price} <small>تومان</small>`;
        }
    }

    materialCards.forEach((card) => {
        card.addEventListener('click', () => selectMaterialCard(card));
        card.addEventListener('keydown', (e) => {
            if (e.key === 'Enter' || e.key === ' ') {
                e.preventDefault();
                selectMaterialCard(card);
            }
        });
    });

    /* =========================================
        ۳. منوی چسبان (Sticky) و Scroll-Spy با انیمیشن نشانگر فعال
        ========================================= */
    (() => {
        const navWrap = document.getElementById('productSectionsNavWrap');
        const nav = document.getElementById('productSectionsNav');
        const indicator = document.getElementById('productSectionsIndicator');
        const links = [...document.querySelectorAll('.product-sections__link')];
        const blocks = links
            .map((link) => document.getElementById(link.dataset.target))
            .filter(Boolean);

        if (!nav || !indicator || !links.length || !blocks.length) return;

        let activeId = links[0].dataset.target;
        let isClickScrolling = false;
        let clickScrollTimer = null;

        // جابه‌جایی انیمیشنی خط زرد زیر لینک فعال (سازگار با RTL)
        function moveIndicator(activeLink) {
            if (!activeLink) return;
            const navRect = nav.getBoundingClientRect();
            const linkRect = activeLink.getBoundingClientRect();
            // فاصله از لبه راست کانتینر در RTL
            const offsetRight = linkRect.right - navRect.right;
            indicator.style.width = `${linkRect.width}px`;
            indicator.style.transform = `translate3d(${offsetRight}px, 0, 0)`;
        }

        function setActiveLink(id) {
            if (!id) return;
            activeId = id;
            let activeEl = null;

            links.forEach((link) => {
                const isMatch = link.dataset.target === id;
                link.classList.toggle('product-sections__link--active', isMatch);
                link.setAttribute('aria-current', isMatch ? 'true' : 'false');
                if (isMatch) activeEl = link;
            });

            if (activeEl) moveIndicator(activeEl);
        }

        // کلیک روی هر لینک -> اسکرول نرم به سکشن مربوطه + حرکت فوری نشانگر
        links.forEach((link) => {
            link.addEventListener('click', (e) => {
                e.preventDefault();
                const targetId = link.dataset.target;
                const targetEl = document.getElementById(targetId);
                if (!targetEl) return;

                isClickScrolling = true;
                clearTimeout(clickScrollTimer);
                setActiveLink(targetId);

                const navHeight = navWrap ? navWrap.offsetHeight : 56;
                const targetTop = targetEl.getBoundingClientRect().top + window.scrollY - navHeight - 16;

                window.scrollTo({
                    top: Math.max(0, targetTop),
                    behavior: 'smooth'
                });

                clickScrollTimer = setTimeout(() => {
                    isClickScrolling = false;
                }, 750);
            });
        });

        // تشخیص بخش فعال هنگام اسکرول + افزودن سایه به نوار هنگام فیکس شدن
        function onScroll() {
            if (navWrap) {
                const rect = navWrap.getBoundingClientRect();
                navWrap.classList.toggle('is-stuck', rect.top <= 1);
            }

            if (isClickScrolling) return;

            const navHeight = navWrap ? navWrap.offsetHeight : 56;
            const triggerLine = navHeight + 48;

            // اگر به انتهای صفحه رسید، آخرین بخش (نظرات) فعال شود
            const nearBottom = window.innerHeight + window.scrollY >= document.documentElement.scrollHeight - 24;
            if (nearBottom) {
                setActiveLink(blocks[blocks.length - 1].id);
                return;
            }

            let currentId = blocks[0].id;
            for (const block of blocks) {
                if (block.getBoundingClientRect().top <= triggerLine) {
                    currentId = block.id;
                }
            }

            if (currentId !== activeId) {
                setActiveLink(currentId);
            }
        }

        window.addEventListener('scroll', onScroll, { passive: true });
        window.addEventListener('resize', () => {
            const currentLink = links.find((l) => l.dataset.target === activeId) || links[0];
            moveIndicator(currentLink);
        });

        // مقداردهی اولیه نشانگر پس از بارگذاری کامل فونت‌ها
        requestAnimationFrame(() => setActiveLink(activeId));
        if (document.fonts && document.fonts.ready) {
            document.fonts.ready.then(() => {
                const currentLink = links.find((l) => l.dataset.target === activeId) || links[0];
                moveIndicator(currentLink);
            });
        }
    })();

    /* =========================================
     ۴. آکاردئون راهنمای انتخاب جنس قاب
     ========================================= */
    const accordionItems = document.querySelectorAll('.accordion__item');

    accordionItems.forEach((item) => {
        const header = item.querySelector('.accordion__header');

        header.addEventListener('click', () => {
            const isOpen = item.classList.contains('accordion__item--open');

            // بستن تمام آیتم‌های دیگر
            accordionItems.forEach((otherItem) => {
                if (otherItem !== item) {
                    otherItem.classList.remove('accordion__item--open');
                    const otherHeader = otherItem.querySelector('.accordion__header');
                    if (otherHeader) otherHeader.setAttribute('aria-expanded', 'false');
                }
            });

            // تغییر وضعیت آیتم کلیک‌شده
            item.classList.toggle('accordion__item--open', !isOpen);
            header.setAttribute('aria-expanded', String(!isOpen));
        });
    });

    /* =========================================
       ۶. باتم شیت موبایل (الگوی دقیق categories.js) + دراپ‌داون دسکتاپ
       ========================================= */
    (() => {
        const sidebar = document.getElementById('productDeviceSidebar');
        const panel = sidebar?.querySelector('.sidebar__panel[data-sidebar="modelSidebar"]');
        const triggerBar = document.getElementById('mobileDeviceTrigger');
        const selectedDeviceText = document.getElementById('selectedDeviceText');
        const changeDeviceBtn = document.getElementById('changeDeviceBtn');
        const sheetHeading = document.getElementById('sheetDynamicHeading');
        const clearBtn = document.getElementById('clearDeviceFilters');

        const hiddenBrandInput = document.getElementById('hiddenBrandInput');
        const hiddenModelInput = document.getElementById('hiddenModelInput');

        // المان‌های دسکتاپ
        const brandDropdown = document.getElementById('brandDropdown');
        const modelDropdown = document.getElementById('modelDropdown');
        const desktopBrandList = document.getElementById('desktopBrandList');
        const desktopModelList = document.getElementById('desktopModelList');
        const desktopBrandLabel = document.getElementById('desktopBrandLabel');
        const desktopModelLabel = document.getElementById('desktopModelLabel');

        const materialSelector = document.querySelector('.material-selector');
        const outOfStockBox = document.getElementById('outOfStockBox');
        const desktopActions = document.querySelector('.product__desktop-actions');
        const notifyStockBtn = document.getElementById('notifyStockBtn');
        const stickyBar = document.querySelector('.sticky-bar');

        if (!sidebar || !panel) return;

        const isMobile = () => window.matchMedia('(max-width: 1023px)').matches;
        let isOpen = false;
        let oldOverflow = '';

        // نرمال‌سازی سرچ (فارسی/عربی و اعداد فارسی) دقیقاً مثل categories.js
        const normalizeSearch = (value) =>
            String(value ?? '')
                .toLocaleLowerCase()
                .replace(/ي/g, 'ی')
                .replace(/ك/g, 'ک')
                .replace(/[۰-۹]/g, (n) => String('۰۱۲۳۴۵۶۷۸۹'.indexOf(n)))
                .replace(/[٠-٩]/g, (n) => String('٠١٢٣٤٥٦٧٨٩'.indexOf(n)))
                .replace(/\s+/g, ' ')
                .trim();

        const brandRadios = [...panel.querySelectorAll('fieldset[data-filter="brands"] input[type="radio"]')];
        const modelLabels = [...panel.querySelectorAll('.model__mobiles > label')];
        const modelSearchInput = panel.querySelector('.filters__search');
        const searchIcons = panel.querySelector('.search__icons');
        const deleteSearchIcon = panel.querySelector('.delete__icon');
        const emptyMessage = panel.querySelector('.filter-search-empty');

        // خواندن برند و مدل انتخاب‌شده
        const getSelectedBrand = () => brandRadios.find((r) => r.checked) || null;
        const getSelectedModel = () =>
            modelLabels.map((l) => l.querySelector('input[type="radio"]')).find((r) => r && r.checked) || null;

        // ساخت گزینه‌های دراپ‌داون دسکتاپ از روی همان دیتای PHP
        function buildDesktopDropdowns() {
            if (desktopBrandList) {
                desktopBrandList.innerHTML = '';
                brandRadios.forEach((radio) => {
                    const title = radio.closest('label').textContent.trim();
                    const li = document.createElement('li');
                    li.className = 'custom-select__option';
                    li.dataset.value = radio.value;
                    li.dataset.title = title;
                    li.innerHTML = `
                        <span class="custom-select__checkbox">
                            <svg width="8" height="8" viewBox="0 0 11 9" fill="none"><path d="M1 4.5L4 7.5L10 1" stroke="white" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/></svg>
                        </span>
                        <span class="custom-select__option-label">${title}</span>
                    `;
                    desktopBrandList.appendChild(li);
                });
            }

            if (desktopModelList) {
                desktopModelList.innerHTML = '';
                modelLabels.forEach((lbl) => {
                    const radio = lbl.querySelector('input[type="radio"]');
                    const title = lbl.textContent.trim();
                    const li = document.createElement('li');
                    li.className = 'custom-select__option';
                    li.dataset.brand = lbl.dataset.brand || '';
                    li.dataset.value = radio.value;
                    li.innerHTML = `
                        <span class="custom-select__checkbox">
                            <svg width="8" height="8" viewBox="0 0 11 9" fill="none"><path d="M1 4.5L4 7.5L10 1" stroke="white" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/></svg>
                        </span>
                        <span class="custom-select__option-label">${title}</span>
                    `;
                    desktopModelList.appendChild(li);
                });
            }
        }

        // فیلتر کردن لیست مدل‌ها بر اساس برند انتخاب‌شده (هم موبایل هم دسکتاپ)
        function filterModels() {
            const selectedBrandVal = getSelectedBrand()?.value || '';
            const query = normalizeSearch(modelSearchInput?.value || '');

            if (searchIcons) {
                searchIcons.classList.toggle('search', !query);
                searchIcons.classList.toggle('delete', Boolean(query));
            }

            let found = 0;
            modelLabels.forEach((label) => {
                const text = normalizeSearch(label.textContent);
                const matches =
                    (!query || text.includes(query)) &&
                    (!selectedBrandVal || label.dataset.brand === selectedBrandVal);

                label.hidden = !matches;
                label.style.display = matches ? '' : 'none';
                if (matches) found++;
            });

            if (emptyMessage) {
                emptyMessage.hidden = found > 0;
            }

            // فیلتر لیست دسکتاپ
            if (desktopModelList) {
                const dQuery = normalizeSearch(modelDropdown?.querySelector('.custom-select__input')?.value || '');
                desktopModelList.querySelectorAll('.custom-select__option').forEach((opt) => {
                    const matchBrand = selectedBrandVal && opt.dataset.brand === selectedBrandVal;
                    const matchText = !dQuery || normalizeSearch(opt.textContent).includes(dQuery);
                    opt.hidden = !(matchBrand && matchText);
                });
            }
        }

        // همگام‌سازی نمایش نهایی (باکس بنفش موبایل + دراپ‌داون دسکتاپ + اینپوت‌های PHP)
        function syncUI() {
            const brandRadio = getSelectedBrand();
            const modelRadio = getSelectedModel();

            const brandVal = brandRadio?.value || '';
            const brandTitle = brandRadio ? brandRadio.closest('label').textContent.trim() : '';
            const modelVal = modelRadio?.value || '';

            if (hiddenBrandInput) hiddenBrandInput.value = brandVal;
            if (hiddenModelInput) hiddenModelInput.value = modelVal;

            if (clearBtn) {
                clearBtn.hidden = !(brandVal || modelVal);
            }

            const deviceMobileBox = document.getElementById('deviceMobileBox');
            const deviceDesktopBox = document.querySelector('.device-desktop');
            const hasFullSelection = Boolean(brandTitle && modelVal);

            if (deviceMobileBox && deviceDesktopBox) {
                deviceMobileBox.classList.toggle('is-hidden', !hasFullSelection);
                deviceDesktopBox.classList.toggle('is-hidden', hasFullSelection);
            }

            if (selectedDeviceText && changeDeviceBtn) {
                if (hasFullSelection) {
                    selectedDeviceText.textContent = `${brandTitle} - ${modelVal}`;
                    changeDeviceBtn.textContent = 'ویرایش';
                } else {
                    selectedDeviceText.textContent = 'برند، مدل گوشی را انتخاب کنید';
                    changeDeviceBtn.textContent = 'انتخاب';
                }
            }

            if (desktopBrandLabel) {
                desktopBrandLabel.textContent = brandTitle || 'برند گوشی';
                desktopBrandLabel.classList.toggle('custom-select__value--placeholder', !brandTitle);
            }
            if (desktopModelLabel) {
                desktopModelLabel.textContent = modelVal || 'مدل گوشی';
                desktopModelLabel.classList.toggle('custom-select__value--placeholder', !modelVal);
            }

            desktopBrandList?.querySelectorAll('.custom-select__option').forEach((opt) => {
                opt.classList.toggle('custom-select__option--selected', opt.dataset.value === brandVal);
            });
            desktopModelList?.querySelectorAll('.custom-select__option').forEach((opt) => {
                opt.classList.toggle('custom-select__option--selected', opt.dataset.value === modelVal);
            });

            updateStockAvailability();
        }

        function updateStockAvailability() {
            const brandRadio = getSelectedBrand();
            const modelRadio = getSelectedModel();
            const hasSelection = Boolean(brandRadio && modelRadio);
            const modelLabel = modelRadio ? modelRadio.closest('label') : null;

            const isOutOfStock = Boolean(hasSelection && modelLabel && modelLabel.dataset.stock === '0');

            if (materialSelector) materialSelector.hidden = isOutOfStock;
            if (outOfStockBox) outOfStockBox.hidden = !isOutOfStock;
            if (notifyStockBtn) notifyStockBtn.hidden = !isOutOfStock;

            // با تغییر برند یا مدل، دکمه سبد خرید به حالت اولیه برگردد
            document.querySelectorAll('.product__add-btn').forEach((btn) => {
                btn.classList.remove('is-added');
                btn.dataset.inCart = 'false';
            });

            const canPurchase = hasSelection && !isOutOfStock;
            if (desktopActions) {
                desktopActions.style.removeProperty('display');
                desktopActions.classList.toggle('is-hidden', !canPurchase);
            }
            if (stickyBar) {
                stickyBar.style.removeProperty('display');
                stickyBar.classList.toggle('is-hidden', !canPurchase);
            }
        }

        /* ==============================================
           هندل درگ کشویی دقیقاً مشابه categories.js
           ============================================== */
        const handle = document.createElement('button');
        handle.type = 'button';
        handle.className = 'mobile-sheet-handle';
        handle.setAttribute('aria-label', 'جابجایی پنل');
        handle.setAttribute('aria-expanded', 'true');
        handle.innerHTML = `<span class="mobile-sheet-handle__bar" aria-hidden="true"></span>`;
        handle.style.touchAction = 'none';
        panel.prepend(handle);

        const state = { gesture: null, frame: 0, offset: 0, peek: false, suppressClick: false };
        const PEEK_PX = 112;
        const DISMISS_PX = 190;
        const DRAG_THRESHOLD = 7;

        const translate = (offset, animate = true) => {
            panel.style.transition = animate ? 'transform 220ms ease' : 'none';
            panel.style.transform = `translate3d(0, ${Math.round(offset)}px, 0)`;
        };

        const move = (offset, animate = true) => {
            state.offset = offset;
            translate(offset, animate);
        };

        const snap = (peek) => {
            state.peek = peek;
            handle.setAttribute('aria-expanded', String(!peek));
            move(peek ? Math.min(PEEK_PX, panel.getBoundingClientRect().height * 0.3) : 0);
        };

        const schedule = () => {
            if (state.frame) return;
            state.frame = requestAnimationFrame(() => {
                state.frame = 0;
                translate(state.offset, false);
            });
        };

        handle.addEventListener('pointerdown', (e) => {
            if (!isMobile() || !isOpen || !e.isPrimary || e.button !== 0) return;
            e.preventDefault();
            state.gesture = { id: e.pointerId, startY: e.clientY, startOffset: state.offset, moved: false };
            handle.setPointerCapture(e.pointerId);
            panel.style.transition = 'none';
        });

        handle.addEventListener('pointermove', (e) => {
            const g = state.gesture;
            if (!g || g.id !== e.pointerId) return;
            const delta = e.clientY - g.startY;
            if (Math.abs(delta) > DRAG_THRESHOLD) g.moved = true;
            state.offset = Math.max(0, Math.min(window.innerHeight, g.startOffset + delta));
            schedule();
        });

        const finishDrag = (e, cancelled = false) => {
            const g = state.gesture;
            if (!g || g.id !== e.pointerId) return;
            state.gesture = null;
            if (handle.hasPointerCapture(e.pointerId)) handle.releasePointerCapture(e.pointerId);
            if (state.frame) cancelAnimationFrame(state.frame);
            state.frame = 0;

            if (cancelled || !g.moved) {
                move(g.startOffset);
                return;
            }
            state.suppressClick = true;
            const delta = e.clientY - g.startY;
            if (delta > DISMISS_PX || state.offset > panel.getBoundingClientRect().height * 0.55) {
                closeSheet();
            } else {
                snap(state.offset > PEEK_PX / 2);
            }
        };

        handle.addEventListener('pointerup', (e) => finishDrag(e));
        handle.addEventListener('pointercancel', (e) => finishDrag(e, true));
        handle.addEventListener('click', (e) => {
            if (state.suppressClick) {
                state.suppressClick = false;
                return;
            }
            if (e.detail === 0 && isMobile()) snap(!state.peek);
        });

        function resetSheet() {
            if (state.frame) cancelAnimationFrame(state.frame);
            state.frame = 0;
            state.gesture = null;
            state.offset = 0;
            state.peek = false;
            panel.style.removeProperty('transform');
            panel.style.removeProperty('transition');
            handle.setAttribute('aria-expanded', 'true');
        }

        function updateHeading() {
            if (!sheetHeading) return;
            const isNext = panel.classList.contains('next');
            const brandTitle = getSelectedBrand()?.closest('label')?.textContent.trim();
            sheetHeading.textContent = isNext ? (brandTitle ? `مدل گوشی (${brandTitle})` : 'مدل گوشی') : 'برند گوشی';
        }

        function openSheet() {
            isOpen = true;
            panel.classList.remove('next');
            updateHeading();
            resetSheet();
            panel.classList.add('sidebar__active');
            sidebar.classList.add('active-display', 'active');
            oldOverflow = document.body.style.overflow;
            document.body.style.overflow = 'hidden';
        }

        function closeSheet() {
            if (!isOpen) return;
            isOpen = false;
            panel.classList.remove('sidebar__active');
            sidebar.classList.remove('active-display', 'active');
            document.body.style.overflow = oldOverflow;
            resetSheet();
        }

        triggerBar?.addEventListener('click', openSheet);

        // کلیک‌های داخل باتم‌شیت (پس‌زمینه، بعدی، قبلی، اعمال، پاک کردن)
        sidebar.addEventListener('click', (e) => {
            if (e.target === sidebar) {
                closeSheet();
                return;
            }

            if (e.target.closest('[data-next-sidebar]')) {
                if (!getSelectedBrand()) return;
                panel.classList.add('next');
                updateHeading();
                return;
            }

            if (e.target.closest('[data-pre-sidebar]')) {
                panel.classList.remove('next');
                updateHeading();
                return;
            }

            if (e.target.closest('[data-apply-sidebar]')) {
                syncUI();
                closeSheet();
                return;
            }

            if (e.target.closest('#clearDeviceFilters')) {
                brandRadios.forEach((r) => (r.checked = false));
                modelLabels.forEach((l) => {
                    const r = l.querySelector('input[type="radio"]');
                    if (r) r.checked = false;
                });
                if (modelSearchInput) modelSearchInput.value = '';
                panel.classList.remove('next');
                updateHeading();
                filterModels();
                syncUI();
            }
        });

        // تغییر برند یا مدل در باتم‌شیت موبایل
        panel.addEventListener('change', (e) => {
            if (e.target.name === 'product_brand_radio') {
                // با تغییر برند، مدل قبلی ریست شود
                modelLabels.forEach((l) => {
                    const r = l.querySelector('input[type="radio"]');
                    if (r) r.checked = false;
                });
                if (modelSearchInput) modelSearchInput.value = '';
                filterModels();
                syncUI();
                // اسلاید خودکار به مرحله مدل گوشی
                panel.classList.add('next');
                updateHeading();
            }

            if (e.target.name === 'product_model_radio') {
                syncUI();
            }
        });

        modelSearchInput?.addEventListener('input', filterModels);
        deleteSearchIcon?.addEventListener('click', (e) => {
            e.preventDefault();
            e.stopPropagation();
            if (modelSearchInput) {
                modelSearchInput.value = '';
                filterModels();
                modelSearchInput.focus();
            }
        });

        document.addEventListener('keydown', (e) => {
            if (e.key === 'Escape' && isOpen) closeSheet();
        });

        /* =========================================
       توست هشدار انتخاب برند (دسکتاپ)
       ========================================= */
        let warningToastEl = null;
        let warningToastTimer = null;

        function hideWarningToast() {
            if (!warningToastEl) return;
            clearTimeout(warningToastTimer);
            warningToastEl.classList.remove('warning-toast--show');
            warningToastEl.setAttribute('aria-hidden', 'true');
        }

        function showWarningToast(message = 'لطفاً ابتدا برند گوشی را انتخاب کنید') {
            if (!warningToastEl) {
                warningToastEl = document.createElement('div');
                warningToastEl.className = 'warning-toast';
                warningToastEl.setAttribute('role', 'alert');
                warningToastEl.setAttribute('aria-live', 'assertive');
                warningToastEl.setAttribute('aria-hidden', 'true');
                warningToastEl.innerHTML = `
                <div class="warning-toast__main">
                    <span class="warning-toast__icon" aria-hidden="true">
                        <svg width="24" height="24" viewBox="0 0 24 24" fill="none">
                            <circle cx="12" cy="12" r="9.5" stroke="currentColor" stroke-width="2"/>
                            <path d="M12 7.5V13" stroke="currentColor" stroke-width="2" stroke-linecap="round"/>
                            <circle cx="12" cy="16.2" r="1.2" fill="currentColor"/>
                        </svg>
                    </span>
                    <span class="warning-toast__text"></span>
                </div>
                <button type="button" class="warning-toast__close" aria-label="بستن هشدار">
                    <svg width="14" height="14" viewBox="0 0 14 14" fill="none">
                        <path d="M13 1L1 13M1 1L13 13" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"/>
                    </svg>
                </button>
            `;
                document.body.appendChild(warningToastEl);

                warningToastEl.querySelector('.warning-toast__close').addEventListener('click', hideWarningToast);
            }

            clearTimeout(warningToastTimer);
            warningToastEl.querySelector('.warning-toast__text').textContent = message;

            void warningToastEl.offsetWidth;
            warningToastEl.classList.add('warning-toast--show');
            warningToastEl.setAttribute('aria-hidden', 'false');

            warningToastTimer = setTimeout(hideWarningToast, 3500);
        }

        /* --- دراپ‌داون‌های دسکتاپ --- */
        [brandDropdown, modelDropdown].forEach((dropdown) => {
            if (!dropdown) return;
            const trigger = dropdown.querySelector('.custom-select__trigger');
            const input = dropdown.querySelector('.custom-select__input');

            trigger.addEventListener('click', (e) => {
                e.stopPropagation();

                // در موبایل با کلیک روی برند یا مدل، همان باتم‌شیت موبایل باز شود
                if (isMobile()) {
                    openSheet();
                    // اگر روی مدل گوشی زد و برند از قبل انتخاب شده بود، مستقیم به مرحله مدل برود
                    if (dropdown === modelDropdown && getSelectedBrand()) {
                        panel.classList.add('next');
                        updateHeading();
                    }
                    return;
                }

                if (dropdown === modelDropdown && !getSelectedBrand()) {
                    brandDropdown?.classList.add('custom-select--open');
                    showWarningToast('لطفاً ابتدا برند گوشی را انتخاب کنید');
                    return;
                }
                const wasOpen = dropdown.classList.contains('custom-select--open');
                [brandDropdown, modelDropdown].forEach((d) => d?.classList.remove('custom-select--open'));
                if (!wasOpen) {
                    dropdown.classList.add('custom-select--open');
                    if (input) setTimeout(() => input.focus(), 50);
                }
            });

            input?.addEventListener('input', () => {
                const q = normalizeSearch(input.value);
                if (dropdown === brandDropdown) {
                    desktopBrandList?.querySelectorAll('.custom-select__option').forEach((opt) => {
                        opt.hidden = q && !normalizeSearch(opt.textContent).includes(q);
                    });
                } else {
                    filterModels();
                }
            });
        });

        desktopBrandList?.addEventListener('click', (e) => {
            const opt = e.target.closest('.custom-select__option');
            if (!opt) return;
            const radio = brandRadios.find((r) => r.value === opt.dataset.value);
            if (radio) {
                radio.checked = true;
                modelLabels.forEach((l) => {
                    const r = l.querySelector('input[type="radio"]');
                    if (r) r.checked = false;
                });
            }
            filterModels();
            syncUI();
            brandDropdown?.classList.remove('custom-select--open');
            modelDropdown?.classList.add('custom-select--open');
        });

        desktopModelList?.addEventListener('click', (e) => {
            const opt = e.target.closest('.custom-select__option');
            if (!opt) return;
            modelLabels.forEach((l) => {
                const r = l.querySelector('input[type="radio"]');
                if (r) r.checked = r.value === opt.dataset.value;
            });
            syncUI();
            modelDropdown?.classList.remove('custom-select--open');
        });

        document.addEventListener('click', (e) => {
            if (!e.target.closest('.custom-select')) {
                [brandDropdown, modelDropdown].forEach((d) => d?.classList.remove('custom-select--open'));
            }
        });

        buildDesktopDropdowns();
        filterModels();
        syncUI();
    })();

    /* =========================================
       ۷. باتم شیت / مدال ثبت نظر + امتیاز ستاره‌ای
       ========================================= */
    (() => {
        const openBtn = document.getElementById('openReviewModalBtn');
        const modal = document.getElementById('reviewModal');
        const backdrop = document.getElementById('reviewModalBackdrop');
        const closeBtn = document.getElementById('closeReviewModalBtn');
        const form = document.getElementById('reviewSubmitForm');
        const ratingInput = document.getElementById('reviewRatingInput');
        const starBtns = [...document.querySelectorAll('.review-modal__star')];

        const dialog = modal.querySelector('.review-modal__dialog');
        const dragArea = modal.querySelector('.review-modal__handle');
        const isMobile = () => window.matchMedia('(max-width: 1023px)').matches;

        let startY = 0;
        let currentOffset = 0;
        let isDragging = false;

        function resetDialogPosition() {
            currentOffset = 0;
            if (dialog) {
                dialog.style.transition = '';
                dialog.style.transform = '';
            }
        }

        dragArea?.addEventListener('pointerdown', (e) => {
            if (!isMobile() || !modal.classList.contains('review-modal--open') || e.button !== 0) return;
            isDragging = true;
            startY = e.clientY;
            dragArea.setPointerCapture(e.pointerId);
            if (dialog) dialog.style.transition = 'none';
        });

        dragArea?.addEventListener('pointermove', (e) => {
            if (!isDragging || !dialog) return;
            const deltaY = e.clientY - startY;
            currentOffset = Math.max(0, deltaY);
            dialog.style.transform = `translate3d(0, ${currentOffset}px, 0)`;
        });

        function finishModalDrag(e) {
            if (!isDragging) return;
            isDragging = false;
            if (dragArea.hasPointerCapture(e.pointerId)) {
                dragArea.releasePointerCapture(e.pointerId);
            }
            if (!dialog) return;

            dialog.style.transition = 'transform 0.25s cubic-bezier(0.32, 0.72, 0, 1)';
            if (currentOffset > 120) {
                closeReviewModal();
                setTimeout(resetDialogPosition, 260);
            } else {
                dialog.style.transform = 'translate3d(0, 0, 0)';
                setTimeout(resetDialogPosition, 260);
            }
        }

        dragArea?.addEventListener('pointerup', finishModalDrag);
        dragArea?.addEventListener('pointercancel', finishModalDrag);

        if (!modal || !openBtn) return;

        let selectedRating = 0;
        let oldOverflow = '';

        function renderStars(activeCount, className = 'review-modal__star--active') {
            starBtns.forEach((btn) => {
                const val = Number(btn.dataset.star);
                btn.classList.toggle(className, val <= activeCount);
            });
        }

        function openReviewModal() {
            modal.classList.add('review-modal--open');
            modal.setAttribute('aria-hidden', 'false');
            oldOverflow = document.body.style.overflow;
            document.body.style.overflow = 'hidden';
        }

        function closeReviewModal() {
            modal.classList.remove('review-modal--open');
            modal.setAttribute('aria-hidden', 'true');
            document.body.style.overflow = oldOverflow;
        }

        const ctaBox = document.querySelector('.reviews__cta');

        openBtn.addEventListener('click', (e) => {
            e.stopPropagation();
            openReviewModal();
        });

        ctaBox?.addEventListener('click', () => {
            if (isMobile()) {
                openReviewModal();
            }
        });

        backdrop?.addEventListener('click', closeReviewModal);
        closeBtn?.addEventListener('click', closeReviewModal);

        document.addEventListener('keydown', (e) => {
            if (e.key === 'Escape' && modal.classList.contains('review-modal--open')) {
                closeReviewModal();
            }
        });

        // تعامل ستاره‌ها (کلیک و هاور)
        starBtns.forEach((btn) => {
            const val = Number(btn.dataset.star);

            btn.addEventListener('mouseenter', () => {
                renderStars(val, 'review-modal__star--hovered');
            });

            btn.addEventListener('mouseleave', () => {
                renderStars(0, 'review-modal__star--hovered');
            });

            btn.addEventListener('click', () => {
                selectedRating = val;
                if (ratingInput) ratingInput.value = String(selectedRating);
                renderStars(selectedRating, 'review-modal__star--active');
            });
        });

        // ارسال فرم (آماده اتصال به PHP / Fetch)
        form?.addEventListener('submit', (e) => {
            e.preventDefault();
            // در صورت ارسال ایجکسی می‌توانید اطلاعات را به PHP بفرستید
            form.reset();
            selectedRating = 0;
            if (ratingInput) ratingInput.value = '0';
            renderStars(0, 'review-modal__star--active');
            closeReviewModal();
        });
    })();


    let cartToastEl = null;
    let cartToastTimer = null;
    let cartToastFillTimer = null;

    const buildCartToastInnerHTML = (iconHtml, title, subtitle, isOverlay = false) => `
        <div class="cart-toast__main">
            <span class="cart-toast__icon" aria-hidden="true">${iconHtml}</span>
            <div class="cart-toast__content">
                <strong class="cart-toast__title">${title}</strong>
                <span class="cart-toast__subtitle">${subtitle}</span>
            </div>
        </div>
        <button type="button" class="cart-toast__close" aria-label="بستن اعلان" ${isOverlay ? 'tabindex="-1"' : ''}>
            <svg width="14" height="14" viewBox="0 0 14 14" fill="none">
                <path d="M13 1L1 13M1 1L13 13" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"/>
            </svg>
        </button>
    `;

    const TOAST_ICONS = {
        cart: `
            <svg width="30" height="30" viewBox="0 0 32 32" fill="none" xmlns="http://www.w3.org/2000/svg">
                <path d="M9.5 11.5L13 6.5M22.5 11.5L19 6.5" stroke="currentColor" stroke-width="2.4" stroke-linecap="round"/>
                <rect x="4" y="11" width="24" height="4.5" rx="2.25" fill="currentColor"/>
                <path d="M6.5 16.5H25.5L23.9 24.4C23.5 26.2 21.9 27.5 20.1 27.5H11.9C10.1 27.5 8.5 26.2 8.1 24.4L6.5 16.5Z" fill="currentColor"/>
                <path d="M12.5 21.8L14.8 24.1L19.6 19.3" stroke="#EDFFF0" stroke-width="2.3" stroke-linecap="round" stroke-linejoin="round"/>
            </svg>
        `,
        success: `
            <svg width="28" height="28" viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg">
                <circle cx="12" cy="12" r="10" fill="currentColor"/>
                <path d="M8 12.2L10.8 15L16.2 9.5" stroke="#EDFFF0" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"/>
            </svg>
        `,
        danger: `
            <svg width="28" height="28" viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg">
                <circle cx="12" cy="12" r="10" fill="currentColor"/>
                <path d="M12 7.5V12.5" stroke="#FEF2F2" stroke-width="2.2" stroke-linecap="round"/>
                <circle cx="12" cy="16" r="1.2" fill="#FEF2F2"/>
            </svg>
        `
    };

    function createCartToast() {
        if (cartToastEl) return cartToastEl;

        cartToastEl = document.createElement('div');
        cartToastEl.className = 'cart-toast';
        cartToastEl.setAttribute('role', 'status');
        cartToastEl.setAttribute('aria-live', 'polite');
        cartToastEl.setAttribute('aria-hidden', 'true');

        cartToastEl.innerHTML = `
            <div class="cart-toast__base">
                ${buildCartToastInnerHTML(TOAST_ICONS.cart, 'به سبد خریدت اضافه شد', 'وقتشه خریدت رو تکمیل کنی!', false)}
            </div>
            <div class="cart-toast__fill" aria-hidden="true">
                ${buildCartToastInnerHTML(TOAST_ICONS.cart, 'به سبد خریدت اضافه شد', 'وقتشه خریدت رو تکمیل کنی!', true)}
            </div>
        `;

        document.body.appendChild(cartToastEl);
        return cartToastEl;
    }

    function hideCartToast() {
        if (!cartToastEl) return;
        clearTimeout(cartToastTimer);
        clearTimeout(cartToastFillTimer);
        cartToastEl.classList.remove('cart-toast--show', 'cart-toast--filled');
        cartToastEl.setAttribute('aria-hidden', 'true');
    }

    function showCartToast(
        title = 'به سبد خریدت اضافه شد',
        subtitle = 'وقتشه خریدت رو تکمیل کنی!',
        type = 'cart' // 'cart' | 'success' | 'danger'
    ) {
        const el = createCartToast();
        clearTimeout(cartToastTimer);
        clearTimeout(cartToastFillTimer);

        const iconHtml = TOAST_ICONS[type] || TOAST_ICONS.cart;
        const baseEl = el.querySelector('.cart-toast__base');
        const fillEl = el.querySelector('.cart-toast__fill');

        el.classList.remove('cart-toast--filled');
        el.classList.toggle('cart-toast--danger', type === 'danger');

        if (baseEl) {
            baseEl.innerHTML = buildCartToastInnerHTML(iconHtml, title, subtitle, false);
        }
        if (fillEl) {
            fillEl.innerHTML = buildCartToastInnerHTML(iconHtml, title, subtitle, true);
        }

        // بدون انیمیشن پرش هنگام ریست شدن به چپ
        if (fillEl) {
            fillEl.style.transition = 'none';
            fillEl.style.clipPath = 'inset(0 100% 0 0)';
            fillEl.style.webkitClipPath = 'inset(0 100% 0 0)';
        }

        void el.offsetWidth;
        el.classList.add('cart-toast--show');
        el.setAttribute('aria-hidden', 'false');

        if (type !== 'danger' && fillEl) {
            cartToastFillTimer = setTimeout(() => {
                fillEl.style.transition = 'clip-path 0.55s cubic-bezier(0.22, 1, 0.36, 1), -webkit-clip-path 0.55s cubic-bezier(0.22, 1, 0.36, 1)';
                fillEl.style.clipPath = 'inset(0 0% 0 0)';
                fillEl.style.webkitClipPath = 'inset(0 0% 0 0)';
                el.classList.add('cart-toast--filled');
            }, 2000);
        }

        cartToastTimer = setTimeout(hideCartToast, 4500);
    }

    const CART_PAGE_URL = '/cart'; // آدرس صفحه سبد خرید

    document.addEventListener('click', (e) => {
        if (e.target.closest('.cart-toast__close')) {
            hideCartToast();
        }

        const addBtn = e.target.closest('.product__add-btn');
        if (addBtn) {
            // اگر قبلاً به سبد اضافه شده، کاربر را به صفحه سبد خرید هدایت کن
            if (addBtn.dataset.inCart === 'true') {
                window.location.href = CART_PAGE_URL;
                return;
            }

            // تغییر انیمیشنی متن دکمه‌ها (موبایل و دسکتاپ) به «مشاهده سبد خرید»
            document.querySelectorAll('.product__add-btn').forEach((btn) => {
                btn.classList.add('is-added');
                btn.dataset.inCart = 'true';
            });

            showCartToast('به سبد خریدت اضافه شد', 'وقتشه خریدت رو تکمیل کنی!', 'cart');
        }
    });

    /* =========================================
       ۸. مدال / باتم‌شیت «موجود شد خبرم کن!» (AJAX + ضد اسپم و تکرار)
       ========================================= */
    (() => {
        const openNotifyBtn = document.getElementById('notifyStockBtn');
        const notifyModal = document.getElementById('notifyModal');
        const notifyBackdrop = document.getElementById('notifyModalBackdrop');
        const closeNotifyBtn = document.getElementById('closeNotifyModalBtn');
        const notifyForm = document.getElementById('notifySubmitForm');
        const phoneInput = document.getElementById('notifyPhoneInput');
        const notifyDeviceName = document.getElementById('notifyDeviceName');
        const submitBtn = notifyForm?.querySelector('.review-modal__submit');

        if (!openNotifyBtn || !notifyModal || !notifyForm) return;

        const dialog = notifyModal.querySelector('.review-modal__dialog');
        const dragArea = notifyModal.querySelector('.review-modal__handle');
        const isMobile = () => window.matchMedia('(max-width: 1023px)').matches;

        // آدرس اندپوینت PHP برای ثبت اطلاع‌رسانی موجودی
        const NOTIFY_ENDPOINT = 'https://ghabmob.com/mhd/test_comment.php';

        // نگهداری کلید (محصول + برند + مدل) برای جلوگیری از ارسال تکراری
        const submittedKeys = new Set();
        let isSubmitting = false;
        let oldOverflow = '';
        let startY = 0;
        let currentOffset = 0;
        let isDragging = false;

        const getDeviceKey = () => {
            const productId = document.querySelector('.product')?.dataset.productId || '0';
            const brand = document.getElementById('hiddenBrandInput')?.value.trim() || '';
            const model = document.getElementById('hiddenModelInput')?.value.trim() || '';
            return `${productId}::${brand}::${model}`;
        };

        function openNotifyModal() {
            const key = getDeviceKey();
            if (submittedKeys.has(key)) {
                showCartToast(
                    'قبلاً ثبت شده است',
                    'درخواست اطلاع‌رسانی برای این مدل گوشی قبلاً ثبت شده است.',
                    'danger'
                );
                return;
            }

            const brandName = document.getElementById('desktopBrandLabel')?.textContent.trim();
            const modelName = document.getElementById('desktopModelLabel')?.textContent.trim();

            if (notifyDeviceName) {
                notifyDeviceName.textContent = (brandName && modelName && modelName !== 'مدل گوشی')
                    ? `${brandName} ${modelName}`
                    : 'گوشی شما';
            }

            notifyModal.classList.add('review-modal--open');
            notifyModal.setAttribute('aria-hidden', 'false');
            oldOverflow = document.body.style.overflow;
            document.body.style.overflow = 'hidden';
            setTimeout(() => phoneInput?.focus(), 100);
        }

        function closeNotifyModal() {
            notifyModal.classList.remove('review-modal--open');
            notifyModal.setAttribute('aria-hidden', 'true');
            document.body.style.overflow = oldOverflow;
        }

        phoneInput?.addEventListener('input', () => {
            phoneInput.value = phoneInput.value
                .replace(/[۰-۹]/g, (d) => '۰۱۲۳۴۵۶۷۸۹'.indexOf(d))
                .replace(/[٠-٩]/g, (d) => '٠١٢٣٤٥٦٧٨٩'.indexOf(d))
                .replace(/[^0-9]/g, '');
        });

        openNotifyBtn.addEventListener('click', openNotifyModal);
        notifyBackdrop?.addEventListener('click', () => {
            if (!isSubmitting) closeNotifyModal();
        });
        closeNotifyBtn?.addEventListener('click', () => {
            if (!isSubmitting) closeNotifyModal();
        });

        document.addEventListener('keydown', (e) => {
            if (e.key === 'Escape' && notifyModal.classList.contains('review-modal--open') && !isSubmitting) {
                closeNotifyModal();
            }
        });

        dragArea?.addEventListener('pointerdown', (e) => {
            if (!isMobile() || !notifyModal.classList.contains('review-modal--open') || e.button !== 0 || isSubmitting) return;
            isDragging = true;
            startY = e.clientY;
            dragArea.setPointerCapture(e.pointerId);
            if (dialog) dialog.style.transition = 'none';
        });

        dragArea?.addEventListener('pointermove', (e) => {
            if (!isDragging || !dialog) return;
            currentOffset = Math.max(0, e.clientY - startY);
            dialog.style.transform = `translate3d(0, ${currentOffset}px, 0)`;
        });

        function finishNotifyDrag(e) {
            if (!isDragging) return;
            isDragging = false;
            if (dragArea.hasPointerCapture(e.pointerId)) dragArea.releasePointerCapture(e.pointerId);
            if (!dialog) return;

            dialog.style.transition = 'transform 0.25s cubic-bezier(0.32, 0.72, 0, 1)';
            if (currentOffset > 120) {
                closeNotifyModal();
            } else {
                dialog.style.transform = 'translate3d(0, 0, 0)';
            }
            setTimeout(() => {
                currentOffset = 0;
                dialog.style.transition = '';
                dialog.style.transform = '';
            }, 260);
        }

        dragArea?.addEventListener('pointerup', finishNotifyDrag);
        dragArea?.addEventListener('pointercancel', finishNotifyDrag);

        // ارسال AJAX با جلوگیری از کلیک تند تند و ثبت تکراری
        notifyForm.addEventListener('submit', async (e) => {
            e.preventDefault();

            // جلوگیری از ارسال تند تند در حین درخواست
            if (isSubmitting) return;

            const phone = (phoneInput?.value || '').trim();
            const productId = document.querySelector('.product')?.dataset.productId || '';
            const brand = document.getElementById('hiddenBrandInput')?.value.trim() || '';
            const model = document.getElementById('hiddenModelInput')?.value.trim() || '';
            const deviceKey = getDeviceKey();

            // بررسی تکراری نبودن همین محصول و مدل
            if (submittedKeys.has(deviceKey)) {
                showCartToast(
                    'درخواست تکراری',
                    'شما قبلاً برای این محصول و مدل گوشی درخواست ثبت کرده‌اید.',
                    'danger'
                );
                return;
            }

            // اعتبارسنجی شماره موبایل ایران
            if (!/^09[0-9]{9}$/.test(phone)) {
                showCartToast(
                    'شماره موبایل نامعتبر است',
                    'لطفاً شماره موبایل ۱۱ رقمی خود را با 09 وارد کنید.',
                    'danger'
                );
                phoneInput?.focus();
                return;
            }

            isSubmitting = true;
            if (submitBtn) {
                submitBtn.disabled = true;
                submitBtn.textContent = 'در حال ثبت...';
            }

            try {
                const formData = new FormData();
                formData.append('phone', phone);
                formData.append('product_id', productId);
                formData.append('brand', brand);
                formData.append('model', model);

                const response = await fetch(NOTIFY_ENDPOINT, {
                    method: 'POST',
                    body: formData,
                    headers: {
                        'X-Requested-With': 'XMLHttpRequest',
                        'Accept': 'application/json'
                    }
                });

                const result = await response.json().catch(() => null);

                if (!response.ok || !result || result.success !== true) {
                    throw new Error(result?.message || 'خطا در برقراری ارتباط با سرور. دوباره تلاش کنید.');
                }

                // ثبت موفق: ذخیره در لیست ثبت‌شده‌ها، بستن فرم و نمایش توست تیک سبز
                submittedKeys.add(deviceKey);
                notifyForm.reset();
                closeNotifyModal();
                showCartToast(
                    'درخواست شما ثبت شد',
                    result.message || 'به محض موجود شدن به شما اطلاع می‌دهیم!',
                    'success'
                );
            } catch (err) {
                // خطا: فرم باز می‌ماند و الرت قرمز نمایش داده می‌شود
                showCartToast(
                    'خطا در ثبت درخواست',
                    err.message || 'مشکلی پیش آمد، لطفاً مجدداً تلاش کنید.',
                    'danger'
                );
            } finally {
                isSubmitting = false;
                if (submitBtn) {
                    submitBtn.disabled = false;
                    submitBtn.textContent = 'ثبت';
                }
            }
        });
    })();


    /* =========================================
       ۹. لایک و دیس‌لایک نظرات کاربران (AJAX + Toggle برداشتن رأی + جابه‌جایی بین لایک و دیس‌لایک)
       ========================================= */
    (() => {
        const VOTE_ENDPOINT = 'https://ghabmob.com/mhd/vote_review.php';

        const toPersianDigits = (num) =>
            String(num).replace(/\d/g, (d) => '۰۱۲۳۴۵۶۷۸۹'[Number(d)]);

        const updateBtnCount = (button, newCount) => {
            const safeCount = Math.max(0, Number(newCount) || 0);
            button.dataset.count = String(safeCount);
            const countEl = button.querySelector('.review-card__vote-count');
            if (countEl) {
                countEl.textContent = safeCount > 0 ? toPersianDigits(safeCount) : '';
            }
        };

        // مقداردهی اولیه اعداد از دیتابیس (فقط اگر > 0 باشد نمایش داده شود)
        document.querySelectorAll('.review-card__vote-btn').forEach((btn) => {
            updateBtnCount(btn, btn.dataset.count || 0);
        });

        document.addEventListener('click', async (e) => {
            const btn = e.target.closest('.review-card__vote-btn');
            if (!btn) return;

            const actionsWrap = btn.closest('.review-card__actions');
            const card = btn.closest('.review-card');
            if (!actionsWrap || !card) return;

            // جلوگیری از کلیک در حین ارسال درخواست قبلی
            if (actionsWrap.classList.contains('review-card__actions--loading')) return;

            const voteType = btn.dataset.vote; // 'like' یا 'dislike'
            const prevVote = actionsWrap.dataset.userVote || ''; // '' | 'like' | 'dislike'
            const isRemoving = prevVote === voteType; // اگر روی همان دکمه فعال دوباره زد، یعنی برداشتن رأی
            const action = isRemoving ? 'remove' : 'add';

            const reviewId = card.dataset.reviewId || '0';
            const allBtns = [...actionsWrap.querySelectorAll('.review-card__vote-btn')];

            // فعال کردن حالت لودینگ و قفل کردن هر دو دکمه
            actionsWrap.classList.add('review-card__actions--loading');
            btn.classList.add('review-card__vote-btn--loading');
            allBtns.forEach((b) => (b.disabled = true));

            try {
                const formData = new FormData();
                formData.append('review_id', reviewId);
                formData.append('vote', voteType);
                formData.append('action', action); // 'add' یا 'remove' به سرور ارسال می‌شود

                const response = await fetch(VOTE_ENDPOINT, {
                    method: 'POST',
                    body: formData,
                    headers: {
                        'X-Requested-With': 'XMLHttpRequest',
                        'Accept': 'application/json'
                    }
                });

                const result = await response.json().catch(() => null);

                if (!response.ok || !result || result.success !== true) {
                    throw new Error(result?.message || 'خطا در ثبت بازخورد. دوباره تلاش کنید.');
                }

                // اگر سرور هر دو عدد جدید را برگرداند، مستقیم همان‌ها را ست کن
                if (typeof result.likes === 'number' && typeof result.dislikes === 'number') {
                    const likeBtn = actionsWrap.querySelector('[data-vote="like"]');
                    const dislikeBtn = actionsWrap.querySelector('[data-vote="dislike"]');
                    if (likeBtn) updateBtnCount(likeBtn, result.likes);
                    if (dislikeBtn) updateBtnCount(dislikeBtn, result.dislikes);
                } else if (isRemoving) {
                    // برداشتن رأی فعلی (-1)
                    const current = Number(btn.dataset.count || 0);
                    updateBtnCount(btn, typeof result.count === 'number' ? result.count : current - 1);
                } else {
                    // اگر قبلاً رأی مخالف داده بود، از رأی قبلی 1 کم کن
                    if (prevVote) {
                        const prevBtn = actionsWrap.querySelector(`[data-vote="${prevVote}"]`);
                        if (prevBtn) {
                            updateBtnCount(prevBtn, Number(prevBtn.dataset.count || 0) - 1);
                        }
                    }
                    // به دکمه جدید +1 اضافه کن
                    const current = Number(btn.dataset.count || 0);
                    updateBtnCount(btn, typeof result.count === 'number' ? result.count : current + 1);
                }

                // پاک کردن رنگ و وضعیت قبلی از هر دو دکمه
                allBtns.forEach((b) => {
                    b.classList.remove('review-card__vote-btn--liked', 'review-card__vote-btn--disliked');
                    b.setAttribute('aria-pressed', 'false');
                });

                if (isRemoving) {
                    actionsWrap.dataset.userVote = '';
                } else {
                    btn.classList.add(
                        voteType === 'like' ? 'review-card__vote-btn--liked' : 'review-card__vote-btn--disliked'
                    );
                    btn.setAttribute('aria-pressed', 'true');
                    actionsWrap.dataset.userVote = voteType;
                }
            } catch (err) {
                showCartToast(
                    'خطا در ثبت بازخورد',
                    err.message || 'مشکلی پیش آمد، لطفاً مجدداً تلاش کنید.',
                    'danger'
                );
            } finally {
                // پایان لودینگ و آزاد کردن دکمه‌ها
                actionsWrap.classList.remove('review-card__actions--loading');
                btn.classList.remove('review-card__vote-btn--loading');
                allBtns.forEach((b) => (b.disabled = false));
            }
        });
    })();

    /* =========================================
       نمایش امتیاز ستاره‌ای زیر نام نویسنده در کارت نظرات
       ========================================= */
    (() => {
        const starPath =
            'M10.1023 1.44141C10.4694 0.697661 11.5306 0.69766 11.8977 1.44141L14.2367 6.18066C14.3825 6.47605 14.6643 6.6808 14.9903 6.72816L20.2203 7.48812C21.0411 7.60738 21.3688 8.61614 20.7749 9.1951L16.9905 12.8839C16.7547 13.1138 16.647 13.4451 16.7027 13.7697L17.596 18.9787C17.7362 19.7962 16.8781 20.4196 16.144 20.0337L11.4659 17.5743C11.1743 17.421 10.8257 17.421 10.5341 17.5743L5.85602 20.0337C5.12186 20.4196 4.2638 19.7962 4.40402 18.9787L5.29732 13.7697C5.35299 13.4451 5.24533 13.1138 5.00948 12.8839L1.22512 9.1951C0.631161 8.61614 0.958927 7.60738 1.77969 7.48812L7.00974 6.72816C7.33572 6.6808 7.61754 6.47605 7.76332 6.18066L10.1023 1.44141Z';

        document.querySelectorAll('.review-card').forEach((card) => {
            const ratingEl = card.querySelector('.review-card__rating');
            if (!ratingEl) return;

            const rating = Math.min(5, Math.max(0, Number(card.dataset.rating || 0)));
            if (!rating) {
                ratingEl.innerHTML = '';
                return;
            }

            ratingEl.setAttribute('aria-label', `امتیاز ${rating} از ۵ ستاره`);
            ratingEl.innerHTML = Array.from({ length: 5 }, (_, idx) => {
                const filledClass = idx < rating ? ' review-card__rating-star--filled' : '';
                return `<svg class="review-card__rating-star${filledClass}" width="14" height="14" viewBox="0 0 22 21" fill="none" aria-hidden="true"><path d="${starPath}" stroke-width="1.6" stroke-linejoin="round"/></svg>`;
            }).join('');
        });
    })();

    /* =========================================
       مشاهده بیشتر / کمتر توضیحات محصول
       ========================================= */
    (() => {
        const wrapper = document.querySelector('.product-desc__wrap');
        if (!wrapper) return;

        const paragraph = wrapper.querySelector('.product-tabs__intro');
        const button = wrapper.querySelector('.product-desc__toggle');
        if (!paragraph || !button) return;

        button.setAttribute('aria-expanded', 'false');

        // بررسی اینکه آیا متن از ۴ خط بیشتر هست یا نه
        const checkLength = () => {
            if (wrapper.classList.contains('active')) return;
            wrapper.classList.remove('is-short');
            const isOverflowing = paragraph.scrollHeight > paragraph.clientHeight + 2;
            wrapper.classList.toggle('is-short', !isOverflowing);
        };

        button.addEventListener('click', () => {
            const isExpanded = wrapper.classList.toggle('active');
            button.setAttribute('aria-expanded', String(isExpanded));

            const textNode = [...button.childNodes].find(
                (node) => node.nodeType === Node.TEXT_NODE
            );

            if (textNode) {
                textNode.textContent = isExpanded
                    ? 'مشاهده کمتر '
                    : 'مشاهده بیشتر ';
            }
        });

        requestAnimationFrame(checkLength);
        window.addEventListener('resize', checkLength);
    })();
});