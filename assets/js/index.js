const firstProductSwiper = new Swiper('.first__products .products__swiper', {
    slidesPerView: 2.2,
    spaceBetween: 10,
    loop: true,
    centeredSlides: true,
    // Navigation arrows
    navigation: {
        nextEl: '.first__products .section__products--arrows .prev',
        prevEl: '.first__products .section__products--arrows .next',
    },
    breakpoints: {
        550: {
            slidesPerView: 2.8,
            centeredSlides: true,
        },
        800: {
            slidesPerView: 4,
            centeredSlides: false,
        },
        1000: {
            slidesPerView: 5,
            centeredSlides: false,
        },
        1200: {
            slidesPerView: 6,
            centeredSlides: false,
        },
    }

});
const secondProductSwiper = new Swiper('.second__products .products__swiper', {
    slidesPerView: 2.2,
    spaceBetween: 10,
    loop: true,
    centeredSlides: true,
    breakpoints: {
        550: {
            slidesPerView: 2.8,
            centeredSlides: true,
        },
        800: {
            slidesPerView: 4,
            centeredSlides: false,
        },
        1000: {
            slidesPerView: 5,
            centeredSlides: false,
        },
        1200: {
            slidesPerView: 6,
            centeredSlides: false,
        },
    }
});

const modelSwiper = new Swiper('.model__swiper', {
    slidesPerView: 'auto',
    spaceBetween: 10,
    loop: true,
    // centeredSlides: true,
    breakpoints: {
        1024: {

        },
    }
});

document.querySelectorAll('.section__view--video').forEach((wrapper) => {
    const video = wrapper.querySelector('video');

    if (!video) return;

    // کلیک روی باکس برای اجرای ویدیو
    wrapper.addEventListener('click', (e) => {
        if (e.target.closest('video[controls]')) return;

        if (video.paused) {
            video.play().catch(() => { });
        }
    });

    // وقتی ویدیو اجرا شد
    video.addEventListener('play', () => {
        wrapper.classList.remove('play');
        video.controls = true;
    });

    // وقتی ویدیو متوقف شد
    video.addEventListener('pause', () => {
        wrapper.classList.add('play');
        video.controls = false;
    });

    // وقتی ویدیو تمام شد
    video.addEventListener('ended', () => {
        wrapper.classList.add('play');
        video.controls = false;
        video.currentTime = 0;
    });
});



const faqItems = document.querySelectorAll('.faq__item');

faqItems.forEach((item) => {
    const header = item.querySelector('.faq__item--header');
    const content = item.querySelector('.faq__item--content');

    if (!header || !content) return;

    header.setAttribute('role', 'button');
    header.setAttribute('tabindex', '0');

    // بررسی active بودن در زمان لود
    const isActive = item.classList.contains('active');

    content.style.height = isActive
        ? 'auto'
        : '0px';

    header.setAttribute('aria-expanded', String(isActive));

    function closeFAQ(target) {
        const targetContent = target.querySelector('.faq__item--content');
        const targetHeader = target.querySelector('.faq__item--header');

        targetContent.style.height = targetContent.scrollHeight + 'px';

        // اجبار مرورگر به ثبت ارتفاع اولیه
        targetContent.offsetHeight;

        target.classList.remove('active');
        targetContent.style.height = '0px';
        targetHeader.setAttribute('aria-expanded', 'false');
    }

    function toggleFAQ() {
        const isOpen = item.classList.contains('active');

        // بستن آیتم‌های دیگر
        faqItems.forEach((otherItem) => {
            if (otherItem.classList.contains('active')) {
                closeFAQ(otherItem);
            }
        });

        // باز کردن آیتم انتخاب‌شده
        if (!isOpen) {
            item.classList.add('active');
            content.style.height = content.scrollHeight + 'px';
            header.setAttribute('aria-expanded', 'true');
        }
    }

    header.addEventListener('click', toggleFAQ);

    header.addEventListener('keydown', (e) => {
        if (e.key === 'Enter' || e.key === ' ') {
            e.preventDefault();
            toggleFAQ();
        }
    });

    content.addEventListener('transitionend', (e) => {
        if (e.propertyName === 'height' && item.classList.contains('active')) {
            content.style.height = 'auto';
        }
    });
});



document.querySelectorAll('.section__content--texts').forEach((wrapper) => {
    const paragraph = wrapper.querySelector('p');
    const button = wrapper.querySelector('.content--texts-other');

    if (!paragraph || !button) return;

    button.type = 'button';
    button.setAttribute('aria-expanded', 'false');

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
});


