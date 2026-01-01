document.addEventListener('DOMContentLoaded', () => {
    const webhookInput = document.getElementById('webhookInput');
    const questionsWebhookInput = document.getElementById('questionsWebhookInput');
    const toggleSessionBtn = document.getElementById('toggleSessionBtn');
    const showLogsBtn = document.getElementById('showLogsBtn');
    const agentStatus = document.getElementById('agentStatus');
    const statusText = document.getElementById('statusText');
    const settingsBtn = document.getElementById('settingsBtn');
    const settingsPanel = document.getElementById('settingsPanel');

    // Modal elements
    const logsModal = document.getElementById('logsModal');
    const closeLogsBtn = document.getElementById('closeLogsBtn');
    const logsContainer = document.getElementById('logsContainer');

    // Default Webhooks
    const DEFAULT_BOT_WEBHOOK = 'https://krishsam91.app.n8n.cloud/webhook/5b7b0680-b800-4cfb-aa87-a3a11902d019';
    const DEFAULT_AGENT_WEBHOOK = 'https://krishsam91.app.n8n.cloud/webhook/4d78f5e5-8d34-4af9-9bae-3505cbc41bf7';

    // Load saved settings or set defaults
    chrome.storage.local.get(['webhookUrl', 'questionsWebhookUrl', 'pollingEnabled'], (result) => {
        if (result.webhookUrl) {
            webhookInput.value = result.webhookUrl;
        } else {
            webhookInput.value = DEFAULT_BOT_WEBHOOK;
            chrome.storage.local.set({ webhookUrl: DEFAULT_BOT_WEBHOOK });
        }

        if (result.questionsWebhookUrl) {
            questionsWebhookInput.value = result.questionsWebhookUrl;
        } else {
            questionsWebhookInput.value = DEFAULT_AGENT_WEBHOOK;
            chrome.storage.local.set({ questionsWebhookUrl: DEFAULT_AGENT_WEBHOOK });
        }

        updateUI(result.pollingEnabled);
    });

    // Toggle Settings Panel
    settingsBtn.addEventListener('click', () => {
        if (settingsPanel.style.display === 'none') {
            settingsPanel.style.display = 'block';
        } else {
            settingsPanel.style.display = 'none';
        }
    });

    // Save settings when changed
    webhookInput.addEventListener('change', () => {
        chrome.storage.local.set({ webhookUrl: webhookInput.value.trim() });
    });

    questionsWebhookInput.addEventListener('change', () => {
        chrome.storage.local.set({ questionsWebhookUrl: questionsWebhookInput.value.trim() });
    });

    // Toggle Session
    toggleSessionBtn.addEventListener('click', () => {
        chrome.storage.local.get(['pollingEnabled'], (result) => {
            const isRunning = result.pollingEnabled;

            if (isRunning) {
                // Stop
                chrome.runtime.sendMessage({ action: 'stopSession' });
                updateUI(false);
            } else {
                // Start
                const botUrl = webhookInput.value.trim();
                const agentUrl = questionsWebhookInput.value.trim();

                if (!botUrl || !agentUrl) {
                    alert('Please enter both Webhook URLs.');
                    return;
                }

                // Save latest values before starting
                chrome.storage.local.set({
                    webhookUrl: botUrl,
                    questionsWebhookUrl: agentUrl
                }, () => {
                    chrome.runtime.sendMessage({ action: 'startSession' });
                    updateUI(true);
                });
            }
        });
    });

    // Show Logs
    showLogsBtn.addEventListener('click', () => {
        chrome.storage.local.get(['logs'], (result) => {
            const logs = result.logs || [];
            logsContainer.innerHTML = logs.length > 0
                ? logs.map(log => `<div class="log-entry">${escapeHtml(log)}</div>`).join('')
                : '<div class="log-entry">No logs found.</div>';
            logsModal.style.display = 'flex';
        });
    });

    // Close Logs
    closeLogsBtn.addEventListener('click', () => {
        logsModal.style.display = 'none';
    });

    // Close modal on click outside
    logsModal.addEventListener('click', (e) => {
        if (e.target === logsModal) {
            logsModal.style.display = 'none';
        }
    });

    function updateUI(isRunning) {
        if (isRunning) {
            toggleSessionBtn.textContent = 'Stop Session';
            toggleSessionBtn.classList.add('stop');
            toggleSessionBtn.classList.remove('primary');
            agentStatus.style.backgroundColor = '#4CAF50'; // Green
            statusText.textContent = 'Running';
        } else {
            toggleSessionBtn.textContent = 'Start Session';
            toggleSessionBtn.classList.add('primary');
            toggleSessionBtn.classList.remove('stop');
            agentStatus.style.backgroundColor = '#ccc'; // Grey
            statusText.textContent = 'Ready';
        }
    }

    function escapeHtml(text) {
        const div = document.createElement('div');
        div.textContent = text;
        return div.innerHTML;
    }
});
