// ============================================
// Time Calculator Tool — Main Application Logic
// ============================================

(function () {
    'use strict';

    // ---- State ----
    let state = {
        file: null,
        startTime: null,   // { h, m, s }
        history: []
    };

    // ---- DOM Elements ----
    const $ = (sel) => document.querySelector(sel);
    const dropZone = $('#dropZone');
    const audioFileInput = $('#audioFile');
    const fileInfo = $('#fileInfo');
    const fileNameEl = $('#fileName');
    const fileSizeEl = $('#fileSize');
    const clearFileBtn = $('#clearFile');
    const autoDetect = $('#autoDetect');
    const detectedTimeEl = $('#detectedTime');
    const applyDetectedBtn = $('#applyDetected');
    const startHour = $('#startHour');
    const startMin = $('#startMin');
    const startSec = $('#startSec');
    const registerStartBtn = $('#registerStart');
    const registeredTime = $('#registeredTime');
    const startTimeDisplay = $('#startTimeDisplay');
    const elapsedHour = $('#elapsedHour');
    const elapsedMin = $('#elapsedMin');
    const elapsedSec = $('#elapsedSec');
    const calcTimeBtn = $('#calcTime');
    const memoInput = $('#memoInput');
    const resultCard = $('#resultCard');
    const resultStart = $('#resultStart');
    const resultElapsed = $('#resultElapsed');
    const resultTime = $('#resultTime');
    const resultDayInfo = $('#resultDayInfo');
    const resultMemo = $('#resultMemo');
    const historyCard = $('#historyCard');
    const historyList = $('#historyList');
    const clearHistoryBtn = $('#clearHistory');

    // ---- Utilities ----
    function pad(n) {
        return String(n).padStart(2, '0');
    }

    function formatTime(h, m, s) {
        return `${pad(h)}:${pad(m)}:${pad(s)}`;
    }

    function formatFileSize(bytes) {
        if (bytes < 1024) return bytes + ' B';
        if (bytes < 1024 * 1024) return (bytes / 1024).toFixed(1) + ' KB';
        if (bytes < 1024 * 1024 * 1024) return (bytes / (1024 * 1024)).toFixed(1) + ' MB';
        return (bytes / (1024 * 1024 * 1024)).toFixed(2) + ' GB';
    }

    /**
     * Try to detect start time from filename.
     * Supported patterns:
     *   - YYMMDD_HHMM_name.mp3  (e.g. 260125_1127_やまなみ.MP3)
     *   - YYYYMMDD_HHMM_name.mp3
     *   - name_HHMM.mp3
     *   - name_HH-MM.mp3
     *   - name_HH:MM.mp3
     *   - name_HH時MM分.mp3
     */
    function detectTimeFromFilename(filename) {
        // Pattern 1: YYMMDD_HHMM or YYYYMMDD_HHMM at the start
        let match = filename.match(/^(\d{6,8})[_\-](\d{2})(\d{2})/);
        if (match) {
            const h = parseInt(match[2], 10);
            const m = parseInt(match[3], 10);
            if (h >= 0 && h <= 23 && m >= 0 && m <= 59) {
                return { h, m, s: 0 };
            }
        }

        // Pattern 2: _HHMM_ or _HH-MM_ or _HH:MM_ somewhere in the name
        match = filename.match(/[_\-](\d{2})[:\-]?(\d{2})(?:[_\-.]|$)/);
        if (match) {
            const h = parseInt(match[1], 10);
            const m = parseInt(match[2], 10);
            if (h >= 0 && h <= 23 && m >= 0 && m <= 59) {
                return { h, m, s: 0 };
            }
        }

        // Pattern 3: HH時MM分
        match = filename.match(/(\d{1,2})時(\d{1,2})分/);
        if (match) {
            const h = parseInt(match[1], 10);
            const m = parseInt(match[2], 10);
            if (h >= 0 && h <= 23 && m >= 0 && m <= 59) {
                return { h, m, s: 0 };
            }
        }

        return null;
    }

    function addTime(startH, startM, startS, elH, elM, elS) {
        let totalSeconds = startH * 3600 + startM * 60 + startS
            + elH * 3600 + elM * 60 + elS;

        const days = Math.floor(totalSeconds / 86400);
        totalSeconds = totalSeconds % 86400;
        if (totalSeconds < 0) totalSeconds += 86400;

        const h = Math.floor(totalSeconds / 3600);
        const m = Math.floor((totalSeconds % 3600) / 60);
        const s = totalSeconds % 60;

        return { h, m, s, days };
    }

    function clampInput(input, min, max) {
        let v = parseInt(input.value, 10);
        if (isNaN(v)) v = min;
        if (v < min) v = min;
        if (v > max) v = max;
        input.value = v;
        return v;
    }

    // ---- File Selection ----
    function handleFile(file) {
        if (!file) return;

        state.file = file;
        fileNameEl.textContent = file.name;
        fileSizeEl.textContent = formatFileSize(file.size);
        dropZone.classList.add('hidden');
        fileInfo.classList.remove('hidden');

        // Try auto-detect
        const detected = detectTimeFromFilename(file.name);
        if (detected) {
            detectedTimeEl.textContent = formatTime(detected.h, detected.m, detected.s);
            autoDetect.classList.remove('hidden');
            autoDetect._detected = detected;
        } else {
            autoDetect.classList.add('hidden');
        }
    }

    dropZone.addEventListener('click', () => audioFileInput.click());

    audioFileInput.addEventListener('change', (e) => {
        handleFile(e.target.files[0]);
    });

    dropZone.addEventListener('dragover', (e) => {
        e.preventDefault();
        dropZone.classList.add('drag-over');
    });

    dropZone.addEventListener('dragleave', () => {
        dropZone.classList.remove('drag-over');
    });

    dropZone.addEventListener('drop', (e) => {
        e.preventDefault();
        dropZone.classList.remove('drag-over');
        const file = e.dataTransfer.files[0];
        if (file) {
            handleFile(file);
        }
    });

    clearFileBtn.addEventListener('click', () => {
        state.file = null;
        audioFileInput.value = '';
        fileInfo.classList.add('hidden');
        dropZone.classList.remove('hidden');
        autoDetect.classList.add('hidden');
    });

    // ---- Auto-detect Apply ----
    applyDetectedBtn.addEventListener('click', () => {
        const d = autoDetect._detected;
        if (d) {
            startHour.value = d.h;
            startMin.value = d.m;
            startSec.value = d.s;

            // Animate the inputs briefly
            [startHour, startMin, startSec].forEach(el => {
                el.style.borderColor = 'var(--success)';
                el.style.boxShadow = '0 0 0 3px rgba(52, 211, 153, 0.25)';
                setTimeout(() => {
                    el.style.borderColor = '';
                    el.style.boxShadow = '';
                }, 800);
            });
        }
    });

    // ---- Register Start Time ----
    registerStartBtn.addEventListener('click', () => {
        const h = clampInput(startHour, 0, 23);
        const m = clampInput(startMin, 0, 59);
        const s = clampInput(startSec, 0, 59);

        state.startTime = { h, m, s };
        startTimeDisplay.textContent = formatTime(h, m, s);
        registeredTime.classList.remove('hidden');

        // Clear history when start time changes
        state.history = [];
        historyList.innerHTML = '';
        historyCard.classList.add('hidden');
        resultCard.classList.add('hidden');
    });

    // ---- Input handling (iOS compatible) ----
    // Strip non-numeric characters on input (real-time filter)
    document.querySelectorAll('.time-field input').forEach(input => {
        input.addEventListener('input', () => {
            input.value = input.value.replace(/[^0-9]/g, '');
        });

        // On focus: select all text (works on desktop), or clear if just "0"
        input.addEventListener('focus', () => {
            setTimeout(() => {
                if (input.value === '0') {
                    input.value = '';
                } else {
                    input.select();
                }
            }, 50);
        });
    });

    // Clamp on blur
    startHour.addEventListener('blur', () => clampInput(startHour, 0, 23));
    startMin.addEventListener('blur', () => clampInput(startMin, 0, 59));
    startSec.addEventListener('blur', () => clampInput(startSec, 0, 59));
    elapsedHour.addEventListener('blur', () => clampInput(elapsedHour, 0, 999));
    elapsedMin.addEventListener('blur', () => clampInput(elapsedMin, 0, 59));
    elapsedSec.addEventListener('blur', () => clampInput(elapsedSec, 0, 59));

    // ---- Calculate ----
    calcTimeBtn.addEventListener('click', () => {
        if (!state.startTime) {
            // Highlight step 2
            registeredTime.classList.add('hidden');
            registerStartBtn.style.boxShadow = '0 0 0 3px rgba(248, 113, 113, 0.3)';
            setTimeout(() => {
                registerStartBtn.style.boxShadow = '';
            }, 1200);
            return;
        }

        const elH = clampInput(elapsedHour, 0, 999);
        const elM = clampInput(elapsedMin, 0, 59);
        const elS = clampInput(elapsedSec, 0, 59);

        const memo = memoInput.value.trim();

        const result = addTime(
            state.startTime.h, state.startTime.m, state.startTime.s,
            elH, elM, elS
        );

        // Show result
        resultStart.textContent = formatTime(state.startTime.h, state.startTime.m, state.startTime.s);
        resultElapsed.textContent = formatTime(elH, elM, elS);
        resultTime.textContent = formatTime(result.h, result.m, result.s);

        if (result.days > 0) {
            resultDayInfo.textContent = `（＋${result.days}日後）`;
            resultDayInfo.classList.remove('hidden');
        } else {
            resultDayInfo.classList.add('hidden');
        }

        if (memo) {
            resultMemo.textContent = `📝 ${memo}`;
            resultMemo.classList.remove('hidden');
        } else {
            resultMemo.classList.add('hidden');
        }

        resultCard.classList.remove('hidden');
        resultCard.style.animation = 'none';
        // Trigger reflow for re-animation
        void resultCard.offsetHeight;
        resultCard.style.animation = 'popIn 0.4s ease-out both';

        // Add to history
        const entry = {
            elapsed: { h: elH, m: elM, s: elS },
            result: { h: result.h, m: result.m, s: result.s },
            days: result.days,
            memo: memo
        };
        state.history.unshift(entry);
        renderHistory();

        // Scroll result into view
        resultCard.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
    });

    // ---- History ----
    let dragSrcIndex = null;

    function renderHistory() {
        if (state.history.length === 0) {
            historyCard.classList.add('hidden');
            return;
        }

        historyCard.classList.remove('hidden');
        historyList.innerHTML = '';

        state.history.forEach((entry, index) => {
            const item = document.createElement('div');
            item.className = 'history-item';
            item.draggable = true;
            item.dataset.index = index;

            const elapsedStr = formatTime(entry.elapsed.h, entry.elapsed.m, entry.elapsed.s);
            const resultStr = formatTime(entry.result.h, entry.result.m, entry.result.s);
            const dayStr = entry.days > 0 ? `<span class="history-day">+${entry.days}日</span>` : '';
            const memoDisplay = entry.memo || '';

            item.innerHTML = `
                <div class="drag-handle" title="ドラッグして並べ替え">
                    <svg width="12" height="18" viewBox="0 0 12 18" fill="none">
                        <circle cx="3" cy="3" r="1.5" fill="currentColor"/>
                        <circle cx="9" cy="3" r="1.5" fill="currentColor"/>
                        <circle cx="3" cy="9" r="1.5" fill="currentColor"/>
                        <circle cx="9" cy="9" r="1.5" fill="currentColor"/>
                        <circle cx="3" cy="15" r="1.5" fill="currentColor"/>
                        <circle cx="9" cy="15" r="1.5" fill="currentColor"/>
                    </svg>
                </div>
                <div class="history-content">
                    <div class="history-time-row">
                        <span class="history-elapsed">${elapsedStr}</span>
                        <span class="history-arrow">→</span>
                        <span class="history-result">${resultStr}${dayStr}</span>
                    </div>
                    <div class="history-memo-row">
                        <span class="history-memo-text ${memoDisplay ? '' : 'hidden'}">${memoDisplay ? '📝 ' + memoDisplay : ''}</span>
                        <span class="history-memo-placeholder ${memoDisplay ? 'hidden' : ''}">＋ メモを追加</span>
                        <input type="text" class="history-memo-input hidden" value="${memoDisplay}" maxlength="100" placeholder="メモを入力…">
                        <button class="btn-icon memo-edit-btn ${memoDisplay ? '' : 'hidden'}" title="メモを編集">
                            <svg width="14" height="14" viewBox="0 0 14 14" fill="none">
                                <path d="M10.5 1.5L12.5 3.5L4.5 11.5L1.5 12.5L2.5 9.5L10.5 1.5Z" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"/>
                            </svg>
                        </button>
                    </div>
                </div>
                <button class="btn-icon history-delete" title="この項目を削除">
                    <svg width="16" height="16" viewBox="0 0 16 16" fill="none">
                        <path d="M3 3L13 13M13 3L3 13" stroke="currentColor" stroke-width="2" stroke-linecap="round"/>
                    </svg>
                </button>
            `;

            // Delete handler
            item.querySelector('.history-delete').addEventListener('click', () => {
                state.history.splice(index, 1);
                renderHistory();
            });

            // Memo edit handlers
            const memoText = item.querySelector('.history-memo-text');
            const memoPlaceholder = item.querySelector('.history-memo-placeholder');
            const memoInputEl = item.querySelector('.history-memo-input');
            const memoEditBtn = item.querySelector('.memo-edit-btn');

            function startMemoEdit(e) {
                if (e) e.stopPropagation();
                memoText.classList.add('hidden');
                memoPlaceholder.classList.add('hidden');
                memoEditBtn.classList.add('hidden');
                memoInputEl.classList.remove('hidden');
                memoInputEl.focus();
                memoInputEl.select();
            }

            function finishMemoEdit() {
                const newMemo = memoInputEl.value.trim();
                state.history[index].memo = newMemo;
                memoInputEl.classList.add('hidden');
                if (newMemo) {
                    memoText.textContent = '📝 ' + newMemo;
                    memoText.classList.remove('hidden');
                    memoEditBtn.classList.remove('hidden');
                    memoPlaceholder.classList.add('hidden');
                } else {
                    memoText.textContent = '';
                    memoText.classList.add('hidden');
                    memoEditBtn.classList.add('hidden');
                    memoPlaceholder.classList.remove('hidden');
                }
            }

            memoText.addEventListener('click', startMemoEdit);
            memoEditBtn.addEventListener('click', startMemoEdit);
            memoPlaceholder.addEventListener('click', startMemoEdit);
            memoInputEl.addEventListener('blur', finishMemoEdit);
            memoInputEl.addEventListener('keydown', (e) => {
                if (e.key === 'Enter') {
                    memoInputEl.blur();
                }
                if (e.key === 'Escape') {
                    memoInputEl.value = state.history[index].memo || '';
                    memoInputEl.blur();
                }
            });

            // ---- Drag & Drop ----
            item.addEventListener('dragstart', (e) => {
                dragSrcIndex = index;
                item.classList.add('dragging');
                e.dataTransfer.effectAllowed = 'move';
                e.dataTransfer.setData('text/plain', index);
            });

            item.addEventListener('dragend', () => {
                item.classList.remove('dragging');
                document.querySelectorAll('.history-item').forEach(el => {
                    el.classList.remove('drag-over-top', 'drag-over-bottom');
                });
                dragSrcIndex = null;
            });

            item.addEventListener('dragover', (e) => {
                e.preventDefault();
                e.dataTransfer.dropEffect = 'move';
                const rect = item.getBoundingClientRect();
                const midY = rect.top + rect.height / 2;
                if (e.clientY < midY) {
                    item.classList.add('drag-over-top');
                    item.classList.remove('drag-over-bottom');
                } else {
                    item.classList.add('drag-over-bottom');
                    item.classList.remove('drag-over-top');
                }
            });

            item.addEventListener('dragleave', () => {
                item.classList.remove('drag-over-top', 'drag-over-bottom');
            });

            item.addEventListener('drop', (e) => {
                e.preventDefault();
                item.classList.remove('drag-over-top', 'drag-over-bottom');
                if (dragSrcIndex === null || dragSrcIndex === index) return;

                const movedEntry = state.history.splice(dragSrcIndex, 1)[0];
                const rect = item.getBoundingClientRect();
                const midY = rect.top + rect.height / 2;
                let targetIndex = index;
                if (dragSrcIndex < index) {
                    targetIndex = e.clientY < midY ? index - 1 : index;
                } else {
                    targetIndex = e.clientY < midY ? index : index + 1;
                }
                state.history.splice(targetIndex, 0, movedEntry);
                renderHistory();
            });

            historyList.appendChild(item);
        });
    }

    clearHistoryBtn.addEventListener('click', () => {
        state.history = [];
        historyList.innerHTML = '';
        historyCard.classList.add('hidden');
        resultCard.classList.add('hidden');
    });

    // ---- Keyboard shortcuts ----
    document.addEventListener('keydown', (e) => {
        // Enter on elapsed time inputs triggers calculation
        if (e.key === 'Enter' && (
            document.activeElement === elapsedHour ||
            document.activeElement === elapsedMin ||
            document.activeElement === elapsedSec ||
            document.activeElement === memoInput
        )) {
            calcTimeBtn.click();
        }

        // Enter on start time inputs triggers registration
        if (e.key === 'Enter' && (
            document.activeElement === startHour ||
            document.activeElement === startMin ||
            document.activeElement === startSec
        )) {
            registerStartBtn.click();
        }
    });

    // ---- Transcript Integration ----
    const transcriptCard = $('#transcriptCard');
    const transcriptLoader = $('#transcriptLoader');
    const transcriptDropZone = $('#transcriptDropZone');
    const transcriptFileInput = $('#transcriptFile');
    const transcriptList = $('#transcriptList');
    const transcriptSearch = $('#transcriptSearch');
    const transcriptFileInfo = $('#transcriptFileInfo');
    const closeTranscriptBtn = $('#closeTranscript');

    let transcriptData = null;
    let filteredSegments = [];

    // Detect hallucination segments (repetitive/meaningless)
    function isHallucination(segment, allSegments) {
        const text = segment.text.trim();
        // Short repetitive phrases
        if (text.length <= 8) {
            const count = allSegments.filter(s => s.text.trim() === text).length;
            if (count >= 5) return true;
        }
        // Very common hallucination patterns
        const halluPatterns = [
            /^11時\d+分$/,
            /^お湯を持ち出します[。]?$/,
            /^ご視聴ありがとうございます[。]?$/
        ];
        if (halluPatterns.some(p => p.test(text))) {
            const count = allSegments.filter(s => halluPatterns.some(p => p.test(s.text.trim()))).length;
            if (count >= 3) return true;
        }
        return false;
    }

    function loadTranscriptJSON(jsonStr, fileName) {
        try {
            const data = JSON.parse(jsonStr);
            if (!data.segments || !Array.isArray(data.segments)) {
                alert('無効なJSONファイルです。segmentsフィールドが見つかりません。');
                return;
            }

            transcriptData = data;

            // Mark hallucinations
            data.segments.forEach(seg => {
                seg._hallucination = isHallucination(seg, data.segments);
            });

            // Filter out pure hallucination segments for the default view
            filteredSegments = data.segments;

            // Show info
            const totalSeg = data.segments.length;
            const realSeg = data.segments.filter(s => !s._hallucination).length;
            const lastSeg = data.segments[data.segments.length - 1];
            const duration = lastSeg ? lastSeg.end_formatted : '不明';

            transcriptFileInfo.innerHTML = `
                <strong>${data.file || fileName}</strong>
                 — ${realSeg}/${totalSeg} セグメント（有効/合計） — 合計: ${duration}
            `;

            // Show transcript card, hide loader
            transcriptCard.classList.remove('hidden');
            transcriptLoader.classList.add('hidden');

            renderTranscriptSegments();

        } catch (e) {
            alert('JSONの読み込みに失敗しました: ' + e.message);
        }
    }

    function renderTranscriptSegments(searchQuery) {
        transcriptList.innerHTML = '';
        const query = (searchQuery || '').trim().toLowerCase();

        let segments = filteredSegments.filter(s => !s._hallucination);

        if (query) {
            segments = filteredSegments.filter(s =>
                s.text.toLowerCase().includes(query) ||
                s.start_formatted.includes(query)
            );
        }

        if (segments.length === 0) {
            transcriptList.innerHTML = '<div class="transcript-empty-msg">該当するセグメントがありません</div>';
            return;
        }

        segments.forEach(seg => {
            const div = document.createElement('div');
            div.className = 'transcript-segment';
            if (seg._hallucination) div.classList.add('hallucination');

            let displayText = seg.text;
            if (query) {
                const regex = new RegExp(`(${query.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')})`, 'gi');
                displayText = seg.text.replace(regex, '<mark>$1</mark>');
            }

            div.innerHTML = `
                <span class="segment-time">${seg.start_formatted}</span>
                <span class="segment-text">${displayText}</span>
                <button class="segment-use-btn">使用</button>
            `;

            div.addEventListener('click', () => useSegment(seg, div));

            transcriptList.appendChild(div);
        });
    }

    function useSegment(seg, el) {
        // Parse the start time into h, m, s for elapsed time
        const parts = seg.start_formatted.split(':');
        const h = parseInt(parts[0], 10) || 0;
        const m = parseInt(parts[1], 10) || 0;
        const s = parseInt(parts[2], 10) || 0;

        // Fill in elapsed time fields
        elapsedHour.value = h;
        elapsedMin.value = m;
        elapsedSec.value = s;

        // Fill memo with the transcribed text (truncated to 100 chars)
        const memoText = seg.text.substring(0, 100);
        memoInput.value = memoText;

        // Highlight the selected segment
        document.querySelectorAll('.transcript-segment.selected').forEach(el => el.classList.remove('selected'));
        if (el) el.classList.add('selected');

        // Auto-trigger calculation if start time is set
        if (state.startTime) {
            calcTimeBtn.click();
        } else {
            // Flash step 2 to prompt user
            registerStartBtn.style.boxShadow = '0 0 0 3px rgba(248, 113, 113, 0.3)';
            setTimeout(() => {
                registerStartBtn.style.boxShadow = '';
            }, 1200);
        }
    }

    // Search handler
    let searchTimer;
    transcriptSearch.addEventListener('input', () => {
        clearTimeout(searchTimer);
        searchTimer = setTimeout(() => {
            renderTranscriptSegments(transcriptSearch.value);
        }, 200);
    });

    // Close transcript
    closeTranscriptBtn.addEventListener('click', () => {
        transcriptCard.classList.add('hidden');
        transcriptLoader.classList.remove('hidden');
        transcriptData = null;
        filteredSegments = [];
        transcriptList.innerHTML = '';
        transcriptSearch.value = '';
    });

    // ---- Transcript File Loading ----
    transcriptDropZone.addEventListener('click', () => transcriptFileInput.click());

    transcriptDropZone.addEventListener('dragover', (e) => {
        e.preventDefault();
        transcriptDropZone.classList.add('drag-active');
    });

    transcriptDropZone.addEventListener('dragleave', () => {
        transcriptDropZone.classList.remove('drag-active');
    });

    transcriptDropZone.addEventListener('drop', (e) => {
        e.preventDefault();
        transcriptDropZone.classList.remove('drag-active');
        const file = e.dataTransfer.files[0];
        if (file && file.name.endsWith('.json')) {
            readTranscriptFile(file);
        }
    });

    transcriptFileInput.addEventListener('change', (e) => {
        if (e.target.files[0]) {
            readTranscriptFile(e.target.files[0]);
        }
    });

    function readTranscriptFile(file) {
        const reader = new FileReader();
        reader.onload = (e) => {
            loadTranscriptJSON(e.target.result, file.name);
        };
        reader.readAsText(file, 'utf-8');
    }

})();
