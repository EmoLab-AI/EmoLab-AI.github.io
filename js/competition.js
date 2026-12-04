document.addEventListener('DOMContentLoaded', async () => {
    await I18n.ready;
    const list = document.getElementById('competitionList');
    const dialog = document.getElementById('certificateDialog');
    const fullImage = document.getElementById('certificateFullImage');
    const esc = I18n.escape;
    let competitions = [], failed = false, loading = true;
    let selectedId, openerId, previousOverflow;

    function awardLabel(item) { return I18n.t('competition.award.' + item.award); }
    function previewLabel(item) { return I18n.t('competition.previewLabel', { title: I18n.field(item, 'title') }); }

    function renderCard(item) {
        const title = I18n.field(item, 'title');
        return `<article class="card competition-card">
            <button type="button" class="certificate-preview" id="preview-${esc(item.id)}" data-preview="${esc(item.id)}" aria-label="${esc(previewLabel(item))}">
                <img src="${esc(item.thumbnail)}" alt="${esc(previewLabel(item))}" width="960" height="679" loading="lazy">
                <span class="certificate-preview__hint">${I18n.t('competition.enlarge')} ↗</span>
            </button>
            <div class="competition-card__body">
                <div class="competition-card__meta">
                    <span class="award-badge award-badge--${esc(item.award)}">${esc(awardLabel(item))}</span>
                    <span class="competition-card__date">${esc(item.certificateNumber)}</span>
                </div>
                <h3 class="competition-card__title">${esc(title)}</h3>
                <dl class="competition-details">
                    <dt>${I18n.t('competition.team')}</dt><dd>${esc(I18n.field(item, 'team').join(I18n.language === 'zh-CN' ? '、' : ', '))}</dd>
                    <dt>${I18n.t('competition.advisors')}</dt><dd>${esc(I18n.field(item, 'advisors').join(I18n.language === 'zh-CN' ? '、' : ', '))}</dd>
                </dl>
                <div class="competition-card__actions">
                    <button type="button" id="view-${esc(item.id)}" class="certificate-action" data-preview="${esc(item.id)}">${I18n.t('competition.view')}</button>
                    <a class="certificate-action" href="${esc(item.pdf)}" target="_blank" rel="noopener">${I18n.t('competition.openPdf')}</a>
                </div>
            </div>
        </article>`;
    }

    function render() {
        list.setAttribute('aria-busy', String(loading));
        if (loading) {
            list.innerHTML = `<p class="empty-state">${I18n.t('common.loading')}</p>`;
        } else if (failed) {
            list.innerHTML = `<p class="empty-state" role="status">${I18n.t('competition.error')}</p>`;
        } else if (!competitions.length) {
            list.innerHTML = `<p class="empty-state">${I18n.t('competition.empty')}</p>`;
        } else {
            list.innerHTML = competitions.map(competition => `
                <section aria-labelledby="competition-${esc(competition.id)}">
                    <header class="competition-heading">
                        <h2 class="competition-heading__year">${esc(competition.year)}</h2>
                        <h3 class="competition-heading__name" id="competition-${esc(competition.id)}">${esc(I18n.field(competition, 'name'))}</h3>
                        <p class="competition-heading__meta">${esc(I18n.field(competition, 'organizer'))} · ${esc(I18n.field(competition, 'dateLabel'))}</p>
                    </header>
                    <div class="competition-grid">${competition.awards.map(renderCard).join('')}</div>
                </section>`).join('');
        }
        if (dialog.open) updateDialog();
    }

    function findAward(id) {
        return competitions.flatMap(competition => competition.awards).find(item => item.id === id);
    }

    function updateDialog() {
        const item = findAward(selectedId);
        if (!item) return;
        document.getElementById('certificateDialogTitle').textContent = I18n.field(item, 'title');
        document.getElementById('certificateDialogAward').textContent = awardLabel(item) + ' · ' + item.certificateNumber;
        document.getElementById('certificatePdfLink').href = item.pdf;
        if (fullImage.getAttribute('src') !== item.image) fullImage.src = item.image;
        fullImage.alt = previewLabel(item);
    }

    list.addEventListener('click', event => {
        const button = event.target.closest('[data-preview]');
        if (!button) return;
        selectedId = button.dataset.preview;
        openerId = button.id;
        updateDialog();
        previousOverflow = document.body.style.overflow;
        document.body.style.overflow = 'hidden';
        dialog.showModal();
    });
    dialog.querySelector('[data-close-certificate]').addEventListener('click', () => dialog.close());
    // Native dialog handles Escape and keyboard focus trapping.
    dialog.addEventListener('click', event => {
        const rect = dialog.getBoundingClientRect();
        if (event.target === dialog && (event.clientX < rect.left || event.clientX > rect.right || event.clientY < rect.top || event.clientY > rect.bottom)) dialog.close();
    });
    dialog.addEventListener('close', () => {
        document.body.style.overflow = previousOverflow || '';
        document.getElementById(openerId)?.focus();
        fullImage.removeAttribute('src');
    });
    document.addEventListener('languagechange', render);

    try {
        const response = await fetch('info/competition/competition.json');
        if (!response.ok) throw new Error('HTTP ' + response.status);
        competitions = (await response.json()).competitions || [];
    } catch (error) {
        failed = true;
        console.error('Error loading competition certificates:', error);
    }
    loading = false;
    render();
});
