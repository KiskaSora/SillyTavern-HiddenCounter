let stopCounter;
let disabled = false;

export function stopHiddenCounter() {
    disabled = true;
    stopCounter?.();
    stopCounter = undefined;
}

function createCounter(getCurrentLocale) {
    const element = document.createElement('div');
    element.id = 'hidden-msg-counter';
    element.style.cssText = 'align-items: center; cursor: default; opacity: 1;';
    const locale = getCurrentLocale?.() ?? document.documentElement.lang;
    const label = locale.toLowerCase().split('-')[0] === 'ru' ? 'Скрытые сообщения' : 'Hidden messages';

    element.innerHTML = `
        <i class="fa-solid fa-ghost extensionsMenuExtensionButton" aria-hidden="true"></i>
        <span>${label}</span>
        <span style="margin-inline-start: auto; white-space: nowrap; font-weight: 600;">
            <span id="hidden-count">0</span> / <span id="total-count">0</span>
        </span>
    `;
    return element;
}

function startCounter({ eventSource, eventTypes, getCurrentLocale }, getContext) {
    const element = createCounter(getCurrentLocale);
    const hiddenSpan = element.querySelector('#hidden-count');
    const totalSpan = element.querySelector('#total-count');
    let menu;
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
        stopCounter = startCounter({ eventSource, eventTypes, getCurrentLocale: context.getCurrentLocale }, () => SillyTavern.getContext());
    } catch (error) {
        console.error('[Hidden Counter] Failed:', error);
    }
});
