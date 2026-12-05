(function () {
    function mountBrandHeader() {
        if (document.querySelector('.brand-logo')) {
            return;
        }

        const link = document.createElement('a');
        link.href = 'index.html';
        link.className = 'brand-logo';
        link.setAttribute('aria-label', 'EmreX.pro Ana Sayfa');

        const icon = document.createElement('img');
        icon.src = 'assets/ikon.webp';
        icon.alt = 'EmreX.pro';
        icon.className = 'brand-icon';

        const wordmark = document.createElement('span');
        wordmark.className = 'brand-wordmark';

        const emreSpan = document.createElement('span');
        emreSpan.className = 'silver-text';
        emreSpan.textContent = 'Emre';

        const xSpan = document.createElement('span');
        xSpan.className = 'gold-x';
        xSpan.textContent = 'X';

        const proSpan = document.createElement('span');
        proSpan.className = 'silver-text';
        proSpan.textContent = '.pro';

        wordmark.appendChild(emreSpan);
        wordmark.appendChild(xSpan);
        wordmark.appendChild(proSpan);

        link.appendChild(icon);
        link.appendChild(wordmark);

        document.body.prepend(link);
    }

    if (document.readyState === 'loading') {
        document.addEventListener('DOMContentLoaded', mountBrandHeader, { once: true });
    } else {
        mountBrandHeader();
    }
})();
