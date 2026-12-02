let stopCounter;
let disabled = false;

export function stopHiddenCounter() {
    disabled = true;
    stopCounter?.();
    stopCounter = undefined;
}

function createCounter() {
    const element = document.createElement('div');
    element.id = 'hidden-msg-counter';
    element.className = 'wide100p';
    element.style.cssText = `
        color-scheme: light dark;
        display: flex;
        align-items: center;
        justify-content: space-between;
        padding: 8px 12px;
        margin: 5px 0;
        background: var(--SmartThemeBlurTintColor);
        border: 1px solid var(--SmartThemeBorderColor);
        border-radius: 8px;
        font-size: 0.9em;
        cursor: default;
    `;

    const badgeStyle = 'background: Canvas; color: CanvasText; padding: 2px 6px; border-radius: 4px;';
    element.innerHTML = `
        <div style="${badgeStyle} display: flex; align-items: center;">
            <i class="fa-solid fa-ghost" style="font-size: 1.1em;" aria-hidden="true"></i>
        </div>
        <div style="${badgeStyle} font-weight: 600; font-size: 1.05em;">
            <span id="hidden-count">0</span> / <span id="total-count">0</span>
        </div>
    `;

    element.title = 'Hidden / Total messages';
    return element;
}

function startCounter({ eventSource, eventTypes }, getContext) {
    const element = createCounter();
    const hiddenSpan = element.querySelector('#hidden-count');
    const totalSpan = element.querySelector('#total-count');
    let menu;
    let lastPercent = 0;
    let lastInlineDisplay;
    let refreshFrame;
    let refreshInterval;

    function updateCounter() {
        refreshFrame = undefined;
        if (!menu?.isConnected || document.hidden || refreshInterval === undefined) return;

        let chat;
        try {
            chat = getContext().chat;
        } catch (error) {
            console.error('[Hidden Counter] Could not read the chat:', error);
            pauseUpdates();
            return;
        }
        const total = chat?.length ?? 0;
        let hidden = 0;
        for (let index = 0; index < total; index++) {
            if (chat[index]?.is_system === true) hidden++;
        }

        if (hiddenSpan.textContent !== String(hidden)) hiddenSpan.textContent = hidden;
        if (totalSpan.textContent !== String(total)) totalSpan.textContent = total;

        const percent = total ? Math.round((hidden / total) * 100) : 0;
        if (percent === lastPercent) return;
        lastPercent = percent;
        element.style.background = percent
            ? `linear-gradient(90deg, var(--SmartThemeBodyColor) 0%, var(--SmartThemeBorderColor) ${percent}%, var(--SmartThemeBlurTintColor) ${percent}%, var(--SmartThemeBlurTintColor) 100%)`
            : 'var(--SmartThemeBlurTintColor)';
    }

    function scheduleUpdate() {
        if (refreshInterval === undefined) return;
        if (!menu.isConnected) {
            mountCounter();
            return;
        }
        if (refreshFrame === undefined) refreshFrame = requestAnimationFrame(updateCounter);
    }

    function pauseUpdates() {
        clearInterval(refreshInterval);
        cancelAnimationFrame(refreshFrame);
        refreshInterval = undefined;
        refreshFrame = undefined;
    }

    function syncVisibility() {
        lastInlineDisplay = menu?.style.display;
        if (!menu?.isConnected || document.hidden || getComputedStyle(menu).display === 'none') {
            pauseUpdates();
        } else if (refreshInterval === undefined) {
            // SillyTavern can change is_system without emitting a message event.
            refreshInterval = setInterval(scheduleUpdate, 3000);
            scheduleUpdate();
        }
    }

    const menuObserver = new MutationObserver(records => {
        if (menu.style.display !== lastInlineDisplay || records.some(record => record.attributeName !== 'style')) {
            syncVisibility();
        }
    });

    function mountCounter() {
        const nextMenu = document.getElementById('extensionsMenu');
        if (nextMenu !== menu) {
            menuObserver.disconnect();
            pauseUpdates();
            menu = nextMenu;
            if (menu) {
                menu.prepend(element);
                menuObserver.observe(menu, { attributes: true, attributeFilter: ['style', 'class', 'hidden'] });
            }
        }
        syncVisibility();
        scheduleUpdate();
    }

    function onMenuButtonClick(event) {
        if (event.target.closest?.('#extensionsMenuButton')) mountCounter();
    }

    const listeners = [
        [eventTypes.APP_READY, mountCounter],
        [eventTypes.CHAT_CHANGED, mountCounter],
        [eventTypes.MESSAGE_RECEIVED, scheduleUpdate],
        [eventTypes.MESSAGE_SENT, scheduleUpdate],
        [eventTypes.MESSAGE_DELETED, scheduleUpdate],
        [eventTypes.MESSAGE_UPDATED, scheduleUpdate],
        [eventTypes.MESSAGE_SWIPED, scheduleUpdate],
    ].filter(([event]) => event);

    mountCounter();
    for (const [event, listener] of listeners) eventSource.on(event, listener);
    document.addEventListener('visibilitychange', mountCounter);
    document.addEventListener('click', onMenuButtonClick, true);

    return () => {
        pauseUpdates();
        menuObserver.disconnect();
        for (const [event, listener] of listeners) eventSource.removeListener(event, listener);
        document.removeEventListener('visibilitychange', mountCounter);
        document.removeEventListener('click', onMenuButtonClick, true);
        element.remove();
    };
}

jQuery(() => {
    if (disabled || stopCounter) return;
    try {
        const context = SillyTavern.getContext();
        const { eventSource } = context;
        const eventTypes = context.eventTypes ?? context.event_types;
        if (!eventTypes || typeof eventSource?.on !== 'function' || typeof eventSource.removeListener !== 'function') {
            throw new Error('SillyTavern chat events are unavailable');
        }
        stopCounter = startCounter({ eventSource, eventTypes }, () => SillyTavern.getContext());
    } catch (error) {
        console.error('[Hidden Counter] Failed:', error);
    }
});
