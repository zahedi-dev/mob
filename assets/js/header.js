
document.querySelectorAll('.header__menu--toggle').forEach(button => {
    const item = button.closest('.header__menu--item');
    const submenu = item.querySelector(':scope > .header__submenu');
    const desktop = window.matchMedia('(min-width: 1024px)');


    if (!submenu) return;
    if (desktop.matches) return;


    const setOpen = (open) => {
        item.classList.toggle('active', open);
        button.setAttribute('aria-expanded', String(open));

        if (open) {
            submenu.style.height = submenu.scrollHeight + 'px';
        } else {
            submenu.style.height = '0px';
        }
    };

    setOpen(item.classList.contains('active'));

    button.addEventListener('click', () => {
        setOpen(!item.classList.contains('active'));
    });
});


document.querySelector(".header__hamburger-menu").addEventListener("click", function () {
    document.querySelector(".header__menu--contents").classList.add("on");
    document.querySelector(".overlay__menu").classList.add("on");
    document.body.style.overflow = "hidden";
});

document.querySelector(".header__menu--head-close").addEventListener("click", function () {
    document.querySelector(".header__menu--contents").classList.remove("on");
    document.querySelector(".overlay__menu").classList.remove("on");
    document.body.style.overflow = "auto";
});

document.querySelector(".overlay__menu").addEventListener("click", function () {
    document.querySelector(".header__menu--contents").classList.remove("on");
    document.querySelector(".overlay__menu").classList.remove("on");
    document.body.style.overflow = "auto";
});
