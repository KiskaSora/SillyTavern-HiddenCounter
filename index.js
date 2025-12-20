(function() {
    'use strict';
    
    let counterElement = null;
    
    function countMessages() {
        try {
            const context = SillyTavern.getContext();
            const chat = context.chat;
            
            if (!chat || chat.length === 0) {
                return { hidden: 0, total: 0, percent: 0 };
            }
            
            const total = chat.length;
            const hidden = chat.filter(msg => msg.is_system === true).length;
            const percent = total > 0 ? Math.round((hidden / total) * 100) : 0;
            
            return { hidden, total, percent };
        } catch (e) {
            console.error('[Hidden Counter] Error:', e);
            return { hidden: 0, total: 0, percent: 0 };
        }
    }
    
    function updateCounter() {
        if (!counterElement) return;
        
        const counts = countMessages();
        const hiddenSpan = counterElement.querySelector('#hidden-count');
        const totalSpan = counterElement.querySelector('#total-count');
        
        if (!hiddenSpan || !totalSpan) return;
        
        hiddenSpan.textContent = counts.hidden;
        totalSpan.textContent = counts.total;
        
        const p = Math.max(0, Math.min(counts.percent, 100)); // 0–100
        
        if (p === 0) {
            // Нет скрытых — обычный фон темы
            counterElement.style.background = 'var(--SmartThemeBlurTintColor)';
            counterElement.style.color = '#999';
            counterElement.style.textShadow = 'none';
        } else {
            // Прогресс‑градиент: слева цвет, справа фон темы
            // Можно поменять цвета градиента тут
            const grad = 'linear-gradient(90deg, #ff6b9d, #ffa5c0)';
            counterElement.style.background = `
                linear-gradient(90deg, #ff6b9d 0%, #ffa5c0 ${p}%, var(--SmartThemeBlurTintColor) ${p}%, var(--SmartThemeBlurTintColor) 100%)
            `;
            counterElement.style.color = '#fff';
            counterElement.style.textShadow = '0 1px 3px rgba(0,0,0,0.45)';
        }
    }
    
    function waitForElement(selector, timeout = 5000) {
        return new Promise((resolve) => {
            if (document.querySelector(selector)) {
                return resolve(document.querySelector(selector));
            }
            
            const observer = new MutationObserver(() => {
                const el = document.querySelector(selector);
                if (el) {
                    observer.disconnect();
                    resolve(el);
                }
            });
            
            observer.observe(document.body, {
                childList: true,
                subtree: true
            });
            
            setTimeout(() => {
                observer.disconnect();
                resolve(null);
            }, timeout);
        });
    }
    
    async function addCounterToExtensionsPanel() {
        const oldCounter = document.getElementById('hidden-msg-counter');
        if (oldCounter) {
            oldCounter.remove();
        }
        
        const extensionsDrawer = await waitForElement('#extensionsMenu');
        
        if (!extensionsDrawer) {
            console.log('[Hidden Counter] Extensions panel not found');
            return;
        }
        
        counterElement = document.createElement('div');
        counterElement.id = 'hidden-msg-counter';
        counterElement.className = 'wide100p';
        counterElement.style.cssText = `
            display: flex;
            align-items: center;
            justify-content: space-between;
            padding: 8px 12px;
            margin: 5px 0;
            background: var(--SmartThemeBlurTintColor);
            border: 1px solid var(--SmartThemeBorderColor);
            border-radius: 8px;
            font-size: 0.9em;
            color: #999;
            cursor: default;
            transition: all 0.25s ease;
        `;
        
        counterElement.innerHTML = `
            <div style="display: flex; align-items: center; gap: 8px;">
                <i class="fa-solid fa-ghost" style="font-size: 1.1em;"></i>
            </div>
            <div style="font-weight: 600; font-size: 1.05em;">
                <span id="hidden-count">0</span> / <span id="total-count">0</span>
            </div>
        `;
        
        counterElement.title = 'Hidden / Total messages';
        
        counterElement.addEventListener('mouseenter', () => {
            counterElement.style.filter = 'brightness(1.1)';
        });
        
        counterElement.addEventListener('mouseleave', () => {
            counterElement.style.filter = 'none';
            updateCounter();
        });
        
        extensionsDrawer.insertBefore(counterElement, extensionsDrawer.firstChild);
        
        updateCounter();
        
        console.log('[Hidden Counter] Counter added');
    }
    
    jQuery(async () => {
        console.log('[Hidden Counter] Extension loading...');
        
        try {
            const context = SillyTavern.getContext();
            const eventSource = context.eventSource;
            const eventTypes = context.eventTypes;
            
            await addCounterToExtensionsPanel();
            
            eventSource.on(eventTypes.CHAT_CHANGED, async () => {
                await addCounterToExtensionsPanel();
                setTimeout(updateCounter, 300);
            });
            
            eventSource.on(eventTypes.MESSAGE_RECEIVED, () => setTimeout(updateCounter, 100));
            eventSource.on(eventTypes.MESSAGE_SENT, () => setTimeout(updateCounter, 100));
            eventSource.on(eventTypes.MESSAGE_DELETED, () => setTimeout(updateCounter, 100));
            eventSource.on(eventTypes.MESSAGE_UPDATED, () => setTimeout(updateCounter, 100));
            
            setInterval(updateCounter, 3000);
            
            console.log('[Hidden Counter] Loaded successfully');
        } catch (e) {
            console.error('[Hidden Counter] Failed:', e);
        }
    });
    
})();
