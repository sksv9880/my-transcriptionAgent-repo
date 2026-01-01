(function () {
  // Removed global guard to allow re-injection for healing broken connections
  // window.chromeUrlSenderContentScriptHasRun = true;

  const HOST_ID = 'chrome-url-sender-floating-host';

  chrome.runtime.onMessage.addListener((message, sender, sendResponse) => {
    // console.log('Content script received message:', message.action);
    if (message.action === 'showQuestions') {
      // console.log('Showing questions:', message.data);
      createFloatingUI(message.data, message.autoPolling);
    } else if (message.action === 'showDashboard') {
      createFloatingUI(null, message.autoPolling); // Show empty or existing dashboard
    } else if (message.action === 'hideDashboard') {
      removeFloatingUI();
    }
    sendResponse({ status: "received" });
  });

  function removeFloatingUI() {
    const host = document.getElementById(HOST_ID);
    if (host) {
      host.remove();
    }
  }

  function createFloatingUI(data, autoPollingState = true) {
    let host = document.getElementById(HOST_ID);
    let card, contentArea, shadow;

    if (!host) {
      // console.log('Creating new dashboard host');
      host = document.createElement('div');
      host.id = HOST_ID;
      document.body.appendChild(host);

      shadow = host.attachShadow({ mode: 'open' });

      // Styles
      const style = document.createElement('style');
      style.textContent = `
        :host {
          all: initial;
          z-index: 2147483647;
          position: fixed;
          top: 0;
          right: 0;
          bottom: 0;
          font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, Helvetica, Arial, sans-serif;
        }
        .card {
          background: rgba(255, 255, 255, 0.95);
          backdrop-filter: blur(12px);
          -webkit-backdrop-filter: blur(12px);
          width: 360px;
          height: 100%;
          border-radius: 0;
          box-shadow: -5px 0 40px rgba(0, 0, 0, 0.1);
          border-left: 1px solid rgba(0,0,0,0.05);
          display: flex;
          flex-direction: column;
          transition: transform 0.3s ease;
        }
        .header {
          padding: 16px 20px;
          background: rgba(245, 245, 247, 0.9);
          border-bottom: 1px solid rgba(0,0,0,0.05);
          display: flex;
          justify-content: space-between;
          align-items: center;
          cursor: move;
          user-select: none;
        }
        .title {
          font-size: 14px;
          font-weight: 600;
          color: #1d1d1f;
          margin: 0;
          display: flex;
          align-items: center;
          gap: 8px;
        }
        .status-dot {
          width: 8px;
          height: 8px;
          background-color: #4CAF50;
          border-radius: 50%;
          display: inline-block;
        }
        .close-btn {
          background: none;
          border: none;
          cursor: pointer;
          padding: 6px;
          border-radius: 50%;
          color: #86868b;
          display: flex;
          align-items: center;
          justify-content: center;
          transition: background 0.2s, color 0.2s;
        }
        .close-btn:hover {
          background: rgba(255, 59, 48, 0.1);
          color: #ff3b30;
        }
        .content {
          padding: 20px;
          flex: 1;
          overflow-y: auto;
          font-size: 14px;
          color: #86868b;
          text-align: center;
        }
        .content.has-data {
          text-align: left;
          color: #1d1d1f;
        }
        .footer {
          padding: 12px 16px;
          border-top: 1px solid rgba(0,0,0,0.05);
          display: flex;
          justify-content: center;
        }
        .poll-btn {
          background-color: #0071e3;
          color: white;
          border: none;
          border-radius: 20px;
          padding: 6px 16px;
          font-size: 12px;
          font-weight: 500;
          cursor: pointer;
          transition: background-color 0.2s;
        }
        .poll-btn:hover {
          background-color: #0077ed;
        }
        .poll-btn:active {
          transform: scale(0.98);
        }
        .question-list {
          list-style: none;
          padding: 0;
          margin: 0;
        }
        .question-item {
          font-size: 13px;
          color: #1d1d1f;
          margin-bottom: 10px;
          line-height: 1.4;
          padding: 8px;
          background: rgba(0,0,0,0.03);
          border-radius: 8px;
          display: flex;
          justify-content: space-between;
          align-items: flex-start;
          gap: 8px;
          group: true; /* for easier targeting if needed, but :hover works on class */
        }
        .question-text {
          flex: 1;
        }
        .question-actions {
          display: flex;
          gap: 4px;
          opacity: 0;
          transition: opacity 0.2s;
        }
        .question-item:hover .question-actions {
          opacity: 1;
        }
        .action-btn {
          background: none;
          border: none;
          cursor: pointer;
          padding: 2px;
          color: #86868b;
          border-radius: 4px;
          display: flex;
          align-items: center;
          justify-content: center;
          transition: background 0.2s, color 0.2s;
        }
        .action-btn:hover {
          background: rgba(0,0,0,0.05);
          color: #1d1d1f;
        }
        .action-btn.like:hover {
            color: #4CAF50;
            background: rgba(76, 175, 80, 0.1);
        }
        .action-btn.dislike:hover {
            color: #FF3B30;
            background: rgba(255, 59, 48, 0.1);
        }
        .question-item:last-child {
          margin-bottom: 0;
        }

        /* Batch & Reason Styles */
        .batch-container {
            margin-bottom: 20px;
            border-bottom: 1px solid rgba(0,0,0,0.05);
            padding-bottom: 10px;
        }
        .batch-container:last-child {
            border-bottom: none;
            margin-bottom: 0;
        }
        .reason-header {
            display: inline-flex;
            align-items: center;
            gap: 6px;
            background: #eef2f5;
            color: #555;
            padding: 4px 10px;
            border-radius: 12px;
            font-size: 11px;
            font-weight: 500;
            cursor: pointer;
            margin-bottom: 8px;
            user-select: none;
            transition: background 0.2s;
        }
        .reason-header:hover {
            background: #e0e5ea;
        }
        .reason-toggle-icon {
            display: flex;
            align-items: center;
            transition: transform 0.2s ease;
        }
        .reason-content {
            font-size: 12px;
            color: #666;
            background: #fdfdfd;
            padding: 8px 12px;
            border-radius: 6px;
            border: 1px solid #eee;
            margin-bottom: 10px;
            line-height: 1.4;
            margin-top: 4px;
        }

        /* Toggle Switch */
        .toggle-container {
            display: flex;
            align-items: center;
            gap: 8px;
            margin-right: 12px;
        }
        .toggle-label {
            font-size: 11px;
            color: #555;
            font-weight: 500;
        }
        .switch {
            position: relative;
            display: inline-block;
            width: 28px;
            height: 16px;
        }
        .switch input {
            opacity: 0;
            width: 0;
            height: 0;
        }
        .slider {
            position: absolute;
            cursor: pointer;
            top: 0;
            left: 0;
            right: 0;
            bottom: 0;
            background-color: #ccc;
            transition: .4s;
            border-radius: 34px;
        }
        .slider:before {
            position: absolute;
            content: "";
            height: 12px;
            width: 12px;
            left: 2px;
            bottom: 2px;
            background-color: white;
            transition: .4s;
            border-radius: 50%;
        }
        input:checked + .slider {
            background-color: #4CAF50;
        }
        input:checked + .slider:before {
            transform: translateX(12px);
        }

      `;
      shadow.appendChild(style);

      card = document.createElement('div');
      card.className = 'card';

      // Header
      const header = document.createElement('div');
      header.className = 'header';

      const title = document.createElement('div');
      title.className = 'title';
      title.innerHTML = '<span class="status-dot"></span> AI Agent Active';

      const controls = document.createElement('div');
      controls.style.display = 'flex';
      controls.style.alignItems = 'center';

      // Auto-poll Toggle
      const toggleContainer = document.createElement('div');
      toggleContainer.className = 'toggle-container';

      const toggleLabel = document.createElement('span');
      toggleLabel.className = 'toggle-label';
      toggleLabel.textContent = 'Pause';

      const switchLabel = document.createElement('label');
      switchLabel.className = 'switch';

      const toggleInput = document.createElement('input');
      toggleInput.type = 'checkbox';
      // Inverted logic: Checked = Paused (AutoPolling OFF)
      // Unchecked = Running (AutoPolling ON)
      toggleInput.checked = !autoPollingState;

      const sliderSpan = document.createElement('span');
      sliderSpan.className = 'slider round';

      switchLabel.appendChild(toggleInput);
      switchLabel.appendChild(sliderSpan);

      toggleContainer.appendChild(toggleLabel);
      toggleContainer.appendChild(switchLabel);

      controls.appendChild(toggleContainer);

      const closeBtn = document.createElement('button');
      closeBtn.className = 'close-btn';
      closeBtn.title = 'Stop Agent';
      closeBtn.innerHTML = '<svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><line x1="18" y1="6" x2="6" y2="18"></line><line x1="6" y1="6" x2="18" y2="18"></line></svg>';

      controls.appendChild(closeBtn);

      header.appendChild(title);
      header.appendChild(controls);
      card.appendChild(header);

      // Content
      contentArea = document.createElement('div');
      contentArea.className = 'content';
      contentArea.textContent = 'Waiting for questions...';
      card.appendChild(contentArea);

      // Footer
      // const footer = document.createElement('div');
      // footer.className = 'footer';

      // const pollBtn = document.createElement('button');
      // pollBtn.className = 'poll-btn';
      // pollBtn.textContent = 'Poll Now';

      // footer.appendChild(pollBtn);
      // card.appendChild(footer);

      shadow.appendChild(card);

      // Drag Logic
      let isDragging = false;
      let startX, startY, initialLeft, initialTop;

      header.addEventListener('mousedown', (e) => {
        isDragging = true;
        startX = e.clientX;
        startY = e.clientY;

        const rect = host.getBoundingClientRect();
        initialLeft = rect.left;
        initialTop = rect.top;

        // Lock height before un-anchoring
        host.style.height = `${rect.height}px`;

        // Reset positioning to fixed/left/top for dragging
        host.style.right = 'auto';
        host.style.bottom = 'auto';
        host.style.left = `${initialLeft}px`;
        host.style.top = `${initialTop}px`;

        e.preventDefault();
      });

      window.addEventListener('mousemove', (e) => {
        if (!isDragging) return;
        const dx = e.clientX - startX;
        const dy = e.clientY - startY;
        host.style.left = `${initialLeft + dx}px`;
        host.style.top = `${initialTop + dy}px`;
      });

      window.addEventListener('mouseup', () => {
        isDragging = false;
      });

    } else {
      // console.log('Updating existing dashboard');
      shadow = host.shadowRoot;
      contentArea = shadow.querySelector('.content');
      const toggleInput = shadow.querySelector('.switch input');
      if (toggleInput) {
        // If we are just updating content, we might want to respect the user's current local state 
        // OR respect the state coming from background. 
        // Let's bias towards background state if explicitly provided in update
        if (typeof autoPollingState !== 'undefined') {
          // Inverted logic match
          toggleInput.checked = !autoPollingState;
        }
      }
    }

    // --- ALWAYS Re-attach Listeners (Heal Broken Connections) ---
    const toggleInput = shadow.querySelector('.switch input');
    if (toggleInput) {
      // Remove old listener to avoid duplicates if re-attaching (simple way is to just set onclick, but change is better)
      // Since we are re-creating the element in the 'if (!host)' block, it's fine.
      // But for the 'else' block, we need to be careful.
      // Actually, on 'showQuestions' (update), we don't destroy the header, so listeners persist.
      // Use a flag or overwrite 'onchange' property.

      toggleInput.onchange = (e) => {
        const isPaused = e.target.checked;
        // console.log('Toggling pause:', isPaused);
        // If Paused (checked), enabled = false
        chrome.runtime.sendMessage({ action: 'toggleAutoPoll', enabled: !isPaused });
      };
    }
    const closeBtn = shadow.querySelector('.close-btn');
    if (closeBtn) {
      closeBtn.onclick = () => {
        chrome.runtime.sendMessage({ action: 'stopSession' });
        removeFloatingUI();
      };
    }

    /* Poll Button Logic Removed */

    if (data) {
      if (data.suggested_questions && data.suggested_questions.length > 0) {

        // Ensure content area is ready for data
        if (!contentArea.classList.contains('has-data')) {
          contentArea.innerHTML = '';
          contentArea.classList.add('has-data');
        }

        const currentReason = data.reason || 'General Suggestions';

        // Check for existing batch to append to
        let targetList = null;
        let lastBatch = contentArea.lastElementChild;

        // If the last element is a batch and has the same reason, use it
        if (lastBatch && lastBatch.classList.contains('batch-container') && lastBatch.dataset.reason === currentReason) {
          targetList = lastBatch.querySelector('.question-list');
        }

        // If no matching batch, create a new one
        if (!targetList) {
          const batchContainer = document.createElement('div');
          batchContainer.className = 'batch-container';
          batchContainer.dataset.reason = currentReason;

          // Reason Header (Bubble)
          if (data.reason) {
            const reasonHeader = document.createElement('div');
            reasonHeader.className = 'reason-header';

            const reasonLabel = document.createElement('span');
            reasonLabel.className = 'reason-label';
            reasonLabel.textContent = 'Why these questions?';

            const toggleIcon = document.createElement('span');
            toggleIcon.className = 'reason-toggle-icon';
            toggleIcon.innerHTML = '<svg width="10" height="10" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><polyline points="6 9 12 15 18 9"></polyline></svg>';

            reasonHeader.appendChild(reasonLabel);
            reasonHeader.appendChild(toggleIcon);

            const reasonContent = document.createElement('div');
            reasonContent.className = 'reason-content';
            reasonContent.textContent = data.reason;
            reasonContent.style.display = 'none'; // Hidden by default

            // Toggle Logic
            reasonHeader.addEventListener('click', () => {
              const isHidden = reasonContent.style.display === 'none';
              reasonContent.style.display = isHidden ? 'block' : 'none';
              toggleIcon.style.transform = isHidden ? 'rotate(180deg)' : 'rotate(0deg)';
            });

            batchContainer.appendChild(reasonHeader);
            batchContainer.appendChild(reasonContent);
          }

          targetList = document.createElement('ul');
          targetList.className = 'question-list';
          batchContainer.appendChild(targetList);
          contentArea.appendChild(batchContainer);
        }

        // Add questions to the target list (deduplicated)
        const existingQuestions = new Set();
        targetList.querySelectorAll('.question-item').forEach(item => {
          existingQuestions.add(item.textContent.trim());
        });

        data.suggested_questions.forEach(q => {
          const questionText = q.trim();
          if (!existingQuestions.has(questionText)) {
            const item = document.createElement('li');
            item.className = 'question-item';

            const textSpan = document.createElement('span');
            textSpan.className = 'question-text';
            textSpan.textContent = questionText;

            const actionsDiv = document.createElement('div');
            actionsDiv.className = 'question-actions';

            // Like Button
            const likeBtn = document.createElement('button');
            likeBtn.className = 'action-btn like';
            likeBtn.title = 'More like this';
            likeBtn.innerHTML = '<svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M14 9V5a3 3 0 0 0-3-3l-4 9v11h11.28a2 2 0 0 0 2-1.7l1.38-9a2 2 0 0 0-2-2.3zM7 22H4a2 2 0 0 1-2-2v-7a2 2 0 0 1 2-2h3"></path></svg>';
            likeBtn.onclick = (e) => {
              e.stopPropagation(); // Prevent triggering any potential item click
              console.log('Liked:', questionText);
              // Future: Send feedback to backend
            };

            // Dislike Button
            const dislikeBtn = document.createElement('button');
            dislikeBtn.className = 'action-btn dislike';
            dislikeBtn.title = 'Less like this';
            dislikeBtn.innerHTML = '<svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M10 15v4a3 3 0 0 0 3 3l4-9V2H5.72a2 2 0 0 0-2 1.7l-1.38 9a2 2 0 0 0 2 2.3zm7-13h2.67A2.31 2.31 0 0 1 22 4v7a2.31 2.31 0 0 1-2.33 2H17"></path></svg>';
            dislikeBtn.onclick = (e) => {
              e.stopPropagation();
              console.log('Disliked:', questionText);
              // Future: Send feedback to backend
            };

            actionsDiv.appendChild(likeBtn);
            actionsDiv.appendChild(dislikeBtn);

            item.appendChild(textSpan);
            item.appendChild(actionsDiv);

            item.style.animation = 'fadeIn 0.5s';
            targetList.appendChild(item);
            existingQuestions.add(questionText);
          }
        });

        // Auto-scroll
        contentArea.scrollTop = contentArea.scrollHeight;

      } else {
        if (!contentArea.classList.contains('has-data')) {
          contentArea.textContent = 'No questions suggested.';
          contentArea.classList.remove('has-data');
        }
      }
    }
  }
})();
