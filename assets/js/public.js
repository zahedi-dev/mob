// Start Dropdowm
document.querySelectorAll('.custom-dropdown').forEach(dropdown => {

    const trigger = dropdown.querySelector('.custom-dropdown-trigger');
    const menu = dropdown.querySelector('.custom-dropdown-menu');
    const selectedText = trigger.querySelector('span');

    if (dropdown.dataset.initialized === 'true') return;
    dropdown.dataset.initialized = 'true';

    const getSelectedOption = () =>
        menu.querySelector('.custom-dropdown-option.selected');

    // Update selected value
    const updateSelection = (option) => {
        if (!option) return;

        const previousValue = dropdown.dataset.value;
        const newValue = option.dataset.value;
        const newText = option.textContent.trim();

        menu.querySelector('.custom-dropdown-option.selected')
            ?.classList.remove('selected');

        option.classList.add('selected');

        selectedText.textContent = newText;
        dropdown.dataset.value = newValue;

        // Only fire change when value actually changes
        if (previousValue !== newValue) {

            dropdown.dispatchEvent(new CustomEvent('change', {
                bubbles: true,
                detail: {
                    value: newValue,
                    text: newText,
                    previousValue: previousValue ?? null
                }
            }));

        }

        // Selection event
        dropdown.dispatchEvent(new CustomEvent('dropdown:select', {
            bubbles: true,
            detail: {
                value: newValue,
                text: newText,
                previousValue: previousValue ?? null
            }
        }));
    };

    // Open dropdown
    const openDropdown = () => {

        document.querySelectorAll('.custom-dropdown.open').forEach(item => {
            if (item !== dropdown) {
                closeDropdown(item);
            }
        });

        if (dropdown.classList.contains('open')) return;

        dropdown.classList.add('open');
        trigger.setAttribute('aria-expanded', 'true');

        dropdown.dispatchEvent(new CustomEvent('dropdown:open', {
            bubbles: true
        }));
    };

    // Close dropdown
    const closeDropdown = (target = dropdown) => {

        if (!target.classList.contains('open')) return;

        target.classList.remove('open');

        target.querySelector('.custom-dropdown-trigger')
            ?.setAttribute('aria-expanded', 'false');

        target.dispatchEvent(new CustomEvent('dropdown:close', {
            bubbles: true
        }));
    };

    // Toggle dropdown
    trigger.addEventListener('click', e => {
        e.stopPropagation();

        dropdown.classList.contains('open')
            ? closeDropdown()
            : openDropdown();
    });

    // Event delegation for options
    menu.addEventListener('click', e => {

        const option = e.target.closest('.custom-dropdown-option');

        if (!option || !menu.contains(option)) return;

        updateSelection(option);
        closeDropdown();

    });

    // Initial value
    const initialOption =
        getSelectedOption() ||
        menu.querySelector('.custom-dropdown-option');

    if (initialOption) {
        selectedText.textContent = initialOption.textContent.trim();
        dropdown.dataset.value = initialOption.dataset.value;

        if (!initialOption.classList.contains('selected')) {
            initialOption.classList.add('selected');
        }
    }

    trigger.setAttribute('aria-expanded', 'false');

});
// Global outside click
document.addEventListener('click', e => {
    document.querySelectorAll('.custom-dropdown.open').forEach(dropdown => {
        if (!dropdown.contains(e.target)) {
            dropdown.classList.remove('open');
            dropdown.querySelector('.custom-dropdown-trigger')
                ?.setAttribute('aria-expanded', 'false');
            dropdown.dispatchEvent(new CustomEvent('dropdown:close', {
                bubbles: true
            }));
        }
    });
});
// Escape key
// end Of Dropdowm


/* ==================================================
   OFFLINE TOAST  (offline-toast.js)
   Shown while the internet is down, hidden when it is back.

   Optional hooks (other scripts can fire these):
     window.dispatchEvent(new Event('network:failed'));  // a request failed because of the network
     window.dispatchEvent(new Event('network:ok'));      // a request succeeded
================================================== */

(() => {
    if (window.__netToast) return;
    window.__netToast = true;

    let requestFailed = false;
    let toast = null;

    const create = () => {
        toast = document.createElement('div');

        toast.className = 'net-toast';
        toast.setAttribute('role', 'alert');
        toast.setAttribute('aria-live', 'assertive');
        toast.setAttribute('aria-hidden', 'true');

        toast.innerHTML = `
            <div class="net-toast__content">
                <svg class="net-toast__icon" viewBox="0 0 24 24" fill="none"
                    stroke="currentColor" stroke-width="1.8"
                    stroke-linecap="round" stroke-linejoin="round"
                    aria-hidden="true">
                    <path d="M2 8.8a15 15 0 0 1 4.2-2.6"></path>
                    <path d="M22 8.8a15 15 0 0 0-10-3.3"></path>
                    <path d="M5 12.5a10 10 0 0 1 3-1.9"></path>
                    <path d="M19 12.5a10 10 0 0 0-4.6-2.6"></path>
                    <path d="M8.5 16.2a5 5 0 0 1 7 0"></path>
                    <path d="M12 20h.01"></path>
                    <path d="M3 3l18 18"></path>
                </svg>
                <span class="net-toast__title">
                    خطا اتصال اینترنت
                </span>
            </div>
            <span class="net-toast__text">
                اتصال اینترنت شما قطع است. لطفاً اتصال خود را بررسی کنید.
            </span>
        `;

        document.body.appendChild(toast);
        sync();
    };

    const sync = () => {
        if (!toast) return;

        const show = navigator.onLine === false || requestFailed;

        toast.classList.toggle('net-toast--show', show);
        toast.setAttribute('aria-hidden', String(!show));
    };

    window.addEventListener('offline', sync);

    window.addEventListener('online', () => {
        requestFailed = false;
        sync();
    });

    window.addEventListener('network:failed', () => {
        requestFailed = true;
        sync();
    });

    window.addEventListener('network:ok', () => {
        requestFailed = false;
        sync();
    });

    if (document.body) {
        create();
    } else {
        document.addEventListener('DOMContentLoaded', create, { once: true });
    }
})();