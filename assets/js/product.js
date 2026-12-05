document.addEventListener('DOMContentLoaded', () => {
    /* =========================================
       ۱. گالری تصاویر محصول
       ========================================= */
    const mainImg = document.getElementById('mainProductImg');
    const thumbs = document.querySelectorAll('.gallery__thumb');

    thumbs.forEach((thumb) => {
        thumb.addEventListener('click', () => {
            const newSrc = thumb.getAttribute('data-img');
            if (newSrc && mainImg) {
                mainImg.src = newSrc;
            }
            thumbs.forEach((t) => t.classList.remove('gallery__thumb--active'));
            thumb.classList.add('gallery__thumb--active');
        });
    });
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
       ۳. تب‌های راهنمای جنس قاب / توضیحات / نظرات
       ========================================= */
    const tabBtns = document.querySelectorAll('.product-tabs__btn');
    const tabPanels = document.querySelectorAll('.product-tabs__panel');

    tabBtns.forEach((btn) => {
        btn.addEventListener('click', () => {
            const target = btn.getAttribute('data-tab');

            tabBtns.forEach((b) => {
                b.classList.remove('product-tabs__btn--active');
                b.setAttribute('aria-selected', 'false');
            });
            btn.classList.add('product-tabs__btn--active');
            btn.setAttribute('aria-selected', 'true');

            tabPanels.forEach((panel) => {
                if (panel.id === `tab-${target}`) {
                    panel.classList.add('product-tabs__panel--active');
                    panel.removeAttribute('hidden');
                } else {
                    panel.classList.remove('product-tabs__panel--active');
                    panel.setAttribute('hidden', '');
                }
            });
        });
    });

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
       ۵. شمارنده تعداد در دسکتاپ
       ========================================= */
    const qtyPlus = document.getElementById('qtyPlus');
    const qtyMinus = document.getElementById('qtyMinus');
    const qtyValue = document.getElementById('qtyValue');
    let count = 1;

    const toPersianDigits = (num) =>
        num.toString().replace(/\d/g, (d) => '۰۱۲۳۴۵۶۷۸۹'[d]);

    if (qtyPlus && qtyMinus && qtyValue) {
        qtyPlus.addEventListener('click', () => {
            count += 1;
            qtyValue.textContent = toPersianDigits(count);
        });

        qtyMinus.addEventListener('click', () => {
            if (count > 1) {
                count -= 1;
                qtyValue.textContent = toPersianDigits(count);
            }
        });
    }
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

            if (selectedDeviceText && changeDeviceBtn) {
                if (brandTitle && modelVal) {
                    selectedDeviceText.textContent = `${brandTitle} - ${modelVal}`;
                    changeDeviceBtn.textContent = 'تغییر';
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

        /* --- دراپ‌داون‌های دسکتاپ --- */
        [brandDropdown, modelDropdown].forEach((dropdown) => {
            if (!dropdown) return;
            const trigger = dropdown.querySelector('.custom-select__trigger');
            const input = dropdown.querySelector('.custom-select__input');

            trigger.addEventListener('click', (e) => {
                e.stopPropagation();
                if (dropdown === modelDropdown && !getSelectedBrand()) {
                    brandDropdown?.classList.add('custom-select--open');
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

        openBtn.addEventListener('click', openReviewModal);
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

    function createCartToast() {
        if (cartToastEl) return cartToastEl;

        cartToastEl = document.createElement('div');
        cartToastEl.className = 'cart-toast';
        cartToastEl.setAttribute('role', 'status');
        cartToastEl.setAttribute('aria-live', 'polite');
        cartToastEl.setAttribute('aria-hidden', 'true');

        cartToastEl.innerHTML = `
        <div class="cart-toast__main">
            <span class="cart-toast__icon" aria-hidden="true">
                <svg width="30" height="30" viewBox="0 0 32 32" fill="none" xmlns="http://www.w3.org/2000/svg">
                    <path d="M9.5 11.5L13 6.5M22.5 11.5L19 6.5" stroke="currentColor" stroke-width="2.4" stroke-linecap="round"/>
                    <rect x="4" y="11" width="24" height="4.5" rx="2.25" fill="currentColor"/>
                    <path d="M6.5 16.5H25.5L23.9 24.4C23.5 26.2 21.9 27.5 20.1 27.5H11.9C10.1 27.5 8.5 26.2 8.1 24.4L6.5 16.5Z" fill="currentColor"/>
                    <path d="M12.5 21.8L14.8 24.1L19.6 19.3" stroke="#EDFFF0" stroke-width="2.3" stroke-linecap="round" stroke-linejoin="round"/>
                </svg>
            </span>
            <div class="cart-toast__content">
                <strong class="cart-toast__title">به سبد خریدت اضافه شد</strong>
                <span class="cart-toast__subtitle">وقتشه خریدت رو تکمیل کنی!</span>
            </div>
        </div>
        <button type="button" class="cart-toast__close" aria-label="بستن اعلان">
            <svg width="14" height="14" viewBox="0 0 14 14" fill="none">
                <path d="M13 1L1 13M1 1L13 13" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"/>
            </svg>
        </button>
    `;

        document.body.appendChild(cartToastEl);
        return cartToastEl;
    }

    function hideCartToast() {
        if (!cartToastEl) return;
        clearTimeout(cartToastTimer);
        cartToastEl.classList.remove('cart-toast--show');
        cartToastEl.setAttribute('aria-hidden', 'true');
    }

    function showCartToast(title = 'به سبد خریدت اضافه شد', subtitle = 'وقتشه خریدت رو تکمیل کنی!') {
        const el = createCartToast();
        clearTimeout(cartToastTimer);

        el.querySelector('.cart-toast__title').textContent = title;
        el.querySelector('.cart-toast__subtitle').textContent = subtitle;

        void el.offsetWidth;
        el.classList.add('cart-toast--show');
        el.setAttribute('aria-hidden', 'false');

        cartToastTimer = setTimeout(hideCartToast, 4000);
    }

    document.addEventListener('click', (e) => {
        if (e.target.closest('.cart-toast__close')) {
            hideCartToast();
        }

        if (e.target.closest('.product__add-btn')) {
            showCartToast();
        }
    });
    document.querySelector(".product__add-btn").addEventListener("click", function () {
        showCartToast();
    })
});