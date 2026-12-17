// =========================================================================
    // Optional per-browser integration for this practice quiz only.
    // =========================================================================
    const GAS_TEMPLATE_CODE = `function doPost(e) {
  var book = SpreadsheetApp.getActiveSpreadsheet();
  var sheet = book.getSheetByName('quizResults') || book.insertSheet('quizResults');
  if (sheet.getLastRow() === 0) {
    sheet.appendRow([
      "เวลาที่ส่ง", "ชื่อ-นามสกุล", "ชั้น/ห้อง", "เลขที่",
      "คะแนนที่ได้", "คะแนนเต็ม", "ร้อยละ", "เวลาที่ใช้ (วินาที)",
      "จำนวนครั้งออกนอกจอ", "เวลาหายไปรวม (วินาที)", "สถานะการส่ง", "ชื่อชุดข้อสอบ"
    ]);
  }
  var data = JSON.parse(e.postData.contents);
  sheet.appendRow([
    data.submittedAt, data.studentName, data.studentClass, data.studentNo,
    data.score, data.total, data.percent, data.timeUsedSeconds,
    data.leaveCount, data.totalAwaySeconds, data.status, data.examTitle
  ].map(function(v){return typeof v==='string' && /^[=+@'-]/.test(v.trim()) ? "'"+v : v;}));
  return ContentService
    .createTextOutput(JSON.stringify({ result: "success" }))
    .setMimeType(ContentService.MimeType.JSON);
}`;

    // =========================================================================
    // 2. SAFE STORAGE & APPLICATION STATE
    // =========================================================================
    const STORAGE_KEYS = {
      config: 'kdm_practice_config_v1',
      questions: 'kdm_practice_questions_v1',
      records: 'kdm_practice_records_v1',
      theme: 'kdm_practice_theme_v1'
    };

    function safeGet(key, fallback) {
      try {
        const raw = localStorage.getItem(key);
        return raw ? JSON.parse(raw) : fallback;
      } catch (e) {
        return fallback;
      }
    }

    function safeSet(key, value) {
      try {
        localStorage.setItem(key, JSON.stringify(value));
      } catch (e) {
        showToast("เก็บข้อมูลในเครื่องไม่ได้ ใช้ได้เฉพาะรอบนี้");
      }
    }

    let examConfig = Object.assign({}, DEFAULT_CONFIG, safeGet(STORAGE_KEYS.config, {}));
    let questionBank = safeGet(STORAGE_KEYS.questions, null) || JSON.parse(JSON.stringify(DEFAULT_QUESTIONS));
    let savedRecords = safeGet(STORAGE_KEYS.records, []);

    const THAI_CHOICES = ['ก', 'ข', 'ค', 'ง'];

    let session = {
      active: false,
      student: { name: '', room: '', no: '' },
      questions: [],
      answers: {},       // { questionId: selectedOptionIndexInShuffled }
      flags: {},         // { questionId: true }
      currentIndex: 0,
      startTime: null,
      remainingSeconds: 0,
      timerInterval: null,
      leaveCount: 0,
      leaveStartTime: null,
      totalAwaySeconds: 0,
      lastLeaveTrigger: 0,
      lastRecord: null
    };

    // =========================================================================
    // 3. UTILITIES (SHUFFLE, KATEX RENDER, TOAST, CSV)
    // =========================================================================
    function fisherYatesShuffle(arr) {
      const copy = arr.slice();
      for (let i = copy.length - 1; i > 0; i--) {
        const j = Math.floor(Math.random() * (i + 1));
        [copy[i], copy[j]] = [copy[j], copy[i]];
      }
      return copy;
    }

    function renderMath(el) {
      if (typeof renderMathInElement === 'function' && el) {
        renderMathInElement(el, {
          delimiters: [
            { left: '$$', right: '$$', display: true },
            { left: '$', right: '$', display: false }
          ],
          throwOnError: false
        });
      }
    }

    let toastTimer = null;
    function showToast(msg) {
      const box = document.getElementById('toastBox');
      box.textContent = msg;
      box.classList.remove('hidden');
      if (toastTimer) clearTimeout(toastTimer);
      toastTimer = setTimeout(() => box.classList.add('hidden'), 2800);
    }

    function formatTime(sec) {
      const s = Math.max(0, Math.floor(sec));
      const m = Math.floor(s / 60);
      const r = s % 60;
      return `${String(m).padStart(2, '0')}:${String(r).padStart(2, '0')}`;
    }

    function escapeCsv(val) {
      const str = String(val ?? '').replace(/^(?=\s*[=+@-])/,"'");
      return `"${str.replace(/"/g, '""')}"`;
    }

    function downloadCsv(rows, filename) {
      const headers = [
        'เวลาที่ส่ง', 'ชื่อ-นามสกุล', 'ชั้น/ห้อง', 'เลขที่',
        'คะแนนที่ได้', 'คะแนนเต็ม', 'ร้อยละ', 'เวลาที่ใช้ (วินาที)',
        'จำนวนครั้งออกนอกจอ', 'เวลาหายไปรวม (วินาที)', 'สถานะการส่ง', 'ชื่อชุดข้อสอบ'
      ];
      const csvLines = [headers.map(escapeCsv).join(',')];
      rows.forEach(r => {
        csvLines.push([
          r.submittedAt, r.studentName, r.studentClass, r.studentNo,
          r.score, r.total, r.percent, r.timeUsedSeconds,
          r.leaveCount, r.totalAwaySeconds, r.status, r.examTitle
        ].map(escapeCsv).join(','));
      });
      const blob = new Blob(['\uFEFF' + csvLines.join('\n')], { type: 'text/csv;charset=utf-8;' });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = filename;
      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);
      URL.revokeObjectURL(url);
    }

    // =========================================================================
    // 4. VIEW SWITCHING & LOBBY SYNC
    // =========================================================================
    const topicSelect = document.getElementById('practiceTopic');
    let practiceCount = 5;

    function activeBank() {
      const topic = topicSelect.value;
      return !examConfig.timed && topic ? questionBank.filter(q => q.topic === topic) : questionBank;
    }

    function refreshTopics() {
      const selected = topicSelect.value;
      topicSelect.replaceChildren(new Option('รวมทุกเรื่อง', ''));
      const topics = new Set(questionBank.map(q => q.topic).filter(Boolean));
      for (const topic of topics) topicSelect.add(new Option(topic, topic));
      if (topics.has(selected)) topicSelect.value = selected;
    }

    function arrangeAnswers(items, randomize) {
      const cycle = [1,3,0,2,3,2,1,0,2,0,3,1,0,1,2,3,1,2,0,3];
      const offset = randomize ? Math.floor(Math.random() * 4) : 0;
      const slots = items.map((_, i) => (cycle[i % cycle.length] + offset) % 4);
      const order = randomize ? fisherYatesShuffle(slots) : slots;
      items.forEach((item, i) => {
        const index = item.options.findIndex(option => option.isCorrect);
        const [answer] = item.options.splice(index, 1);
        item.options.splice(order[i], 0, answer);
      });
    }

    function getEffectiveQuestionCount(timed = examConfig.timed) {
      if (!timed) return Math.min(practiceCount, activeBank().length);
      const maxQ = Math.max(1, questionBank.length);
      const desired = parseInt(examConfig.questionCount, 10) || maxQ;
      return Math.min(Math.max(1, desired), maxQ);
    }

    function syncLobbyUI() {
      refreshTopics();
      const timed = Boolean(examConfig.timed);
      const linked=timed && !!examConfig.googleScriptUrl;
      document.getElementById('practiceTools').hidden = timed;
      document.getElementById('examRules').hidden = !timed;
      document.getElementById('selectLobbyDuration').parentElement.hidden = !timed;
      const accept = document.getElementById('chkAcceptRules');
      accept.closest('label').hidden = accept.disabled = !timed;
      accept.required = timed;
      if (!timed) accept.checked = false;
      document.querySelector('#startExamForm button[type=submit] span').textContent = timed ? 'เริ่มทำข้อสอบ' : 'เริ่มฝึก';
      document.getElementById('warnLabel').textContent = timed ? 'เตือนออกนอกจอ' : 'แก้คำตอบ';
      const title = timed ? examConfig.title : 'ฝึกตามบทเรียน';
      const duration = timed ? examConfig.durationMinutes + ' นาที' : 'ไม่จับเวลา';
      const fields=document.getElementById('studentFields');
      fields.hidden=fields.disabled=!linked;
      document.getElementById('practiceNote').textContent=linked
        ? 'ส่งชื่อ ชั้น เลขที่ และผลไปยัง Google Sheets ที่ตั้งไว้ในเครื่องนี้เมื่อส่งคำตอบ'
        : 'ไม่ต้องกรอกชื่อ เก็บผลเฉพาะในเบราว์เซอร์นี้';
      const effectiveCount = getEffectiveQuestionCount();
      document.getElementById('headerTitle').textContent = title;
      document.getElementById('headerSubtitle').textContent = `${effectiveCount} ข้อ • ${duration}`;
      document.getElementById('lobbySubjectTag').textContent = examConfig.subject;
      document.getElementById('lobbyExamTitle').textContent = title;
      document.getElementById('lobbyExamDesc').textContent = timed
        ? 'โหมดสอบจับเวลา · อ่านกติกาก่อนเริ่มทำข้อสอบ'
        : 'เลือกเรื่องที่อยากทบทวน ถ้าตอบผิดจะมีคำใบ้ให้ลองใหม่';
      document.getElementById('lobbyCount').textContent = `${effectiveCount} ข้อ`;
      document.getElementById('lobbyDuration').textContent = duration;
      document.getElementById('lobbyMaxWarn').textContent = timed ? `${examConfig.maxWarnings} ครั้ง` : 'ได้เสมอ';
      document.getElementById('lobbyRuleText').textContent =
        `หากออกนอกหน้าจอครบ ${examConfig.maxWarnings} ครั้ง หรือรวมเวลาที่หายไปครบ ${examConfig.maxAwaySeconds} วินาที ระบบจะส่งข้อสอบอัตโนมัติ`;

      const selectorWrap = document.getElementById('lobbySelectors');
      selectorWrap.classList.toggle('hidden', timed && Boolean(examConfig.lockLobbySelectors));

      // Populate dynamic count options based on questionBank.length
      const countSel = document.getElementById('selectLobbyCount');
      const maxQ = activeBank().length;
      const presets = [5, 10, 15, 20].filter(n => n <= maxQ);
      if (!presets.includes(maxQ) && maxQ > 0) presets.push(maxQ);
      if (!presets.includes(effectiveCount)) presets.push(effectiveCount);
      presets.sort((a, b) => a - b);

      countSel.innerHTML = '';
      presets.forEach(n => {
        const opt = document.createElement('option');
        opt.value = String(n);
        const label = n === 5 ? ' (ทดสอบย่อยเร็ว)' : n === 10 ? ' (สอบย่อยในคาบ)' : n === 15 ? ' (สอบท้ายหน่วย)' : n === maxQ ? ' (ทั้งหมดในคลัง)' : '';
        opt.textContent = `${n} ข้อ${timed ? label : ""}`;
        if (n === effectiveCount) opt.selected = true;
        countSel.appendChild(opt);
      });

      // Populate duration selector including custom duration if set in teacher settings
      const durSel = document.getElementById('selectLobbyDuration');
      const durPresets = [10, 20, 30, 40, 60];
      if (!durPresets.includes(examConfig.durationMinutes)) {
        durPresets.push(examConfig.durationMinutes);
        durPresets.sort((a, b) => a - b);
      }
      durSel.innerHTML = '';
      durPresets.forEach(m => {
        const opt = document.createElement('option');
        opt.value = String(m);
        opt.textContent = `${m} นาที`;
        if (m === examConfig.durationMinutes) opt.selected = true;
        durSel.appendChild(opt);
      });
    }

    function showView(viewId) {
      ['viewLobby', 'viewExam', 'viewResult'].forEach(id => {
        document.getElementById(id).classList.toggle('hidden', id !== viewId);
      });
      document.getElementById('examStatusBar').classList.toggle('hidden', viewId !== 'viewExam');
      document.getElementById('btnTeacherMode').classList.toggle('hidden', viewId === 'viewExam');
    }

    // =========================================================================
    // 5. EXAM ENGINE & RENDERING
    // =========================================================================
    function startExam(e) {
      e.preventDefault();
      if (!questionBank.length) {
        showToast('ยังไม่มีข้อสอบในคลัง กรุณาเพิ่มข้อสอบในพื้นที่ครู');
        return;
      }

      const timed = Boolean(examConfig.timed);
      const name = !timed ? 'ผู้ฝึก' : document.getElementById('inputStudentName').value.trim() || (examConfig.googleScriptUrl ? '' : 'ผู้ฝึก');
      const room = !timed ? '–' : document.getElementById('inputStudentClass').value.trim() || (examConfig.googleScriptUrl ? '' : '–');
      const no = !timed ? '–' : document.getElementById('inputStudentNo').value.trim() || (examConfig.googleScriptUrl ? '' : '–');
      if (!name || !room || !no) return;

      // Build shuffled session questions
      let prepared = activeBank().map(q => {
        const indexedOptions = q.options.map((text, idx) => ({
          text,
          isCorrect: idx === q.answerIndex
        }));
        const finalOptions = examConfig.shuffleOptions ? fisherYatesShuffle(indexedOptions) : indexedOptions;
        return {
          id: q.id,
          topic: q.topic,
          stem: q.stem,
          explanation: q.explanation || '',
          options: finalOptions
        };
      });
      if (examConfig.shuffleQuestions) {
        prepared = fisherYatesShuffle(prepared);
      }
      prepared = prepared.slice(0, getEffectiveQuestionCount());

      arrangeAnswers(prepared, examConfig.shuffleOptions);
      session = {
        active: true,
        timed,
        student: { name, room, no },
        questions: prepared,
        answers: {},
        flags: {},
        currentIndex: 0,
        startTime: Date.now(),
        remainingSeconds: examConfig.durationMinutes * 60,
        timerInterval: null,
        leaveCount: 0,
        leaveStartTime: null,
        totalAwaySeconds: 0,
        lastLeaveTrigger: 0,
        lastRecord: null
      };

      document.getElementById('studentBadge').textContent = `${name} (${room} เลขที่ ${no})`;
      showView('viewExam');
      document.getElementById('proctorBadge').hidden = !timed;
      document.getElementById('timerBox').hidden = !timed;
      document.querySelector('#btnOpenSubmit span').textContent = timed ? 'ส่งข้อสอบ' : 'ตรวจคำตอบ';
      if (timed) updateProctorBadge();
      else document.getElementById('studentBadge').textContent = 'ฝึกในเครื่อง';
      renderCurrentQuestion();
      renderNavGrid();
      if (timed) { startTimer(); requestFullscreenSafe(); }
    }

    function requestFullscreenSafe() {
      try {
        const el = document.documentElement;
        if (el.requestFullscreen) el.requestFullscreen().catch(() => {});
        else if (el.webkitRequestFullscreen) el.webkitRequestFullscreen();
      } catch (e) {
        // Ignore if blocked by iframe/browser
      }
    }

    function exitFullscreenSafe() {
      try {
        if (document.fullscreenElement && document.exitFullscreen) {
          document.exitFullscreen().catch(() => {});
        }
      } catch (e) {
        // Ignore
      }
    }

    function startTimer() {
      if (session.timerInterval) clearInterval(session.timerInterval);
      updateTimerDisplay();
      session.timerInterval = setInterval(() => {
        if (!session.active) return;
        session.remainingSeconds--;
        updateTimerDisplay();
        if (session.remainingSeconds <= 0) {
          finishExam('ส่งอัตโนมัติ (หมดเวลาสอบ)');
        }
      }, 1000);
    }

    function updateTimerDisplay() {
      const display = document.getElementById('timerDisplay');
      const box = document.getElementById('timerBox');
      display.textContent = formatTime(session.remainingSeconds);

      box.classList.remove(
        'bg-slate-200', 'dark:bg-slate-800', 'text-slate-900', 'dark:text-slate-100',
        'bg-amber-100', 'dark:bg-amber-900/50', 'text-amber-800', 'dark:text-amber-200',
        'bg-rose-600', 'text-white', 'timer-urgent'
      );

      if (session.remainingSeconds <= 300) {
        box.classList.add('bg-rose-600', 'text-white', 'timer-urgent');
      } else if (session.remainingSeconds <= 600) {
        box.classList.add('bg-amber-100', 'dark:bg-amber-900/50', 'text-amber-800', 'dark:text-amber-200');
      } else {
        box.classList.add('bg-slate-200', 'dark:bg-slate-800', 'text-slate-900', 'dark:text-slate-100');
      }
    }

    function renderCurrentQuestion() {
      const q = session.questions[session.currentIndex];
      const total = session.questions.length;
      document.getElementById('qNumberBadge').textContent = `ข้อที่ ${session.currentIndex + 1} / ${total}`;
      document.getElementById('qTopicBadge').textContent = q.topic || 'คณิตศาสตร์';

      const stemEl = document.getElementById('qStem');
      stemEl.textContent = q.stem;
      renderMath(stemEl);

      // Flag button state
      const isFlagged = Boolean(session.flags[q.id]);
      const flagBtn = document.getElementById('btnFlagQuestion');
      const flagText = document.getElementById('flagBtnText');
      if (isFlagged) {
        flagBtn.classList.add('bg-amber-100', 'dark:bg-amber-900/50', 'border-amber-400', 'text-amber-800', 'dark:text-amber-200');
        flagText.textContent = 'ปักหมุดไว้ทวนแล้ว';
      } else {
        flagBtn.classList.remove('bg-amber-100', 'dark:bg-amber-900/50', 'border-amber-400', 'text-amber-800', 'dark:text-amber-200');
        flagText.textContent = 'ทำเครื่องหมายไว้ทวน';
      }

      // Options
      const optionsContainer = document.getElementById('qOptions');
      optionsContainer.innerHTML = '';
      const selectedIdx = session.answers[q.id];
      const feedback = document.getElementById('practiceFeedback');
      feedback.hidden = session.timed || selectedIdx === undefined;
      feedback.textContent = '';
      if (!feedback.hidden) {
        feedback.textContent = q.options[selectedIdx].isCorrect
          ? 'ถูกต้อง · ' + (q.explanation || 'ลองอธิบายวิธีคิดให้เพื่อนฟัง')
          : 'ลองอีกครั้ง · ' + (PRACTICE_HINTS[q.topic] || 'แยกข้อมูลที่รู้กับสิ่งที่โจทย์ถาม แล้วตรวจตัวเลือกทีละข้อ');
        renderMath(feedback);
      }

      q.options.forEach((opt, idx) => {
        const isSelected = selectedIdx === idx;
        const btn = document.createElement('button');
        btn.type = 'button';
        btn.className = `w-full text-left p-3.5 sm:p-4 rounded-xl border-2 flex items-center gap-3 transition ${
          isSelected
            ? 'border-indigo-600 bg-indigo-50/80 dark:bg-indigo-950/50 text-indigo-950 dark:text-indigo-100'
            : 'border-slate-200 dark:border-slate-800 hover:border-indigo-300 dark:hover:border-indigo-700 bg-white dark:bg-slate-900'
        }`;
        btn.innerHTML = `
          <span class="w-8 h-8 rounded-lg flex items-center justify-center font-bold text-sm shrink-0 ${
            isSelected
              ? 'bg-indigo-600 text-white'
              : 'bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300'
          }">${THAI_CHOICES[idx] || idx + 1}</span>
          <span class="option-text text-sm sm:text-base flex-1"></span>
        `;
        btn.querySelector('.option-text').textContent = opt.text;
        btn.addEventListener('click', () => {
          session.answers[q.id] = idx;
          renderCurrentQuestion();
          renderNavGrid();
        });
        optionsContainer.appendChild(btn);
      });
      renderMath(optionsContainer);

      document.getElementById('btnPrev').disabled = session.currentIndex === 0;
      document.getElementById('btnNext').disabled = session.currentIndex === total - 1;
    }

    function renderNavGrid() {
      const grid = document.getElementById('qNavGrid');
      grid.innerHTML = '';
      const answeredCount = Object.keys(session.answers).length;
      const total = session.questions.length;

      document.getElementById('progressBadge').textContent = `ตอบแล้ว ${answeredCount}/${total}`;
      document.getElementById('navAnsweredSummary').textContent = `${answeredCount}/${total}`;

      session.questions.forEach((q, idx) => {
        const btn = document.createElement('button');
        btn.type = 'button';
        const isCurrent = idx === session.currentIndex;
        const isAnswered = session.answers[q.id] !== undefined;
        const isFlagged = Boolean(session.flags[q.id]);

        let colorCls = 'bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300 hover:bg-slate-200 dark:hover:bg-slate-700';
        if (isFlagged) {
          colorCls = 'bg-amber-400 text-slate-950 font-bold';
        } else if (isAnswered) {
          colorCls = 'bg-emerald-500 text-white font-semibold';
        }
        const ringCls = isCurrent ? 'ring-2 ring-indigo-600 ring-offset-2 dark:ring-offset-slate-900' : '';

        btn.className = `h-10 rounded-lg text-xs sm:text-sm transition ${colorCls} ${ringCls}`;
        btn.textContent = idx + 1;
        btn.addEventListener('click', () => {
          session.currentIndex = idx;
          renderCurrentQuestion();
          renderNavGrid();
        });
        grid.appendChild(btn);
      });
    }

    // =========================================================================
    // 6. ANTI-CHEAT / PROCTORING LISTENERS
    // =========================================================================
    function updateProctorBadge() {
      const badge = document.getElementById('proctorBadge');
      const text = document.getElementById('proctorBadgeText');
      text.textContent = `ออกนอกจอ ${session.leaveCount}/${examConfig.maxWarnings} (${session.totalAwaySeconds} วิ)`;

      badge.classList.remove(
        'bg-emerald-100', 'dark:bg-emerald-900/40', 'text-emerald-700', 'dark:text-emerald-300',
        'bg-amber-100', 'dark:bg-amber-900/40', 'text-amber-700', 'dark:text-amber-300',
        'bg-rose-100', 'dark:bg-rose-900/40', 'text-rose-700', 'dark:text-rose-300'
      );
      if (session.leaveCount === 0) {
        badge.classList.add('bg-emerald-100', 'dark:bg-emerald-900/40', 'text-emerald-700', 'dark:text-emerald-300');
      } else if (session.leaveCount < examConfig.maxWarnings) {
        badge.classList.add('bg-amber-100', 'dark:bg-amber-900/40', 'text-amber-700', 'dark:text-amber-300');
      } else {
        badge.classList.add('bg-rose-100', 'dark:bg-rose-900/40', 'text-rose-700', 'dark:text-rose-300');
      }
    }

    function handleScreenLeave(reason) {
      if (!session.timed || !session.active) return;
      const now = Date.now();
      if (now - session.lastLeaveTrigger < 1000) return; // Debounce 1s
      session.lastLeaveTrigger = now;

      session.leaveCount++;
      if (!session.leaveStartTime) {
        session.leaveStartTime = now;
      }
      updateProctorBadge();

      if (session.leaveCount >= examConfig.maxWarnings) {
        finishExam(`ส่งอัตโนมัติ (ออกนอกหน้าจอครบ ${examConfig.maxWarnings} ครั้ง)`);
        return;
      }

      document.getElementById('proctorWarnMsg').textContent =
        `ระบบตรวจพบการออกจากหน้าจอข้อสอบ (${reason}) กรุณาอยู่บนหน้าข้อสอบจนกว่าจะส่งคำตอบ`;
      document.getElementById('warnCountText').textContent = `${session.leaveCount} / ${examConfig.maxWarnings} ครั้ง`;
      document.getElementById('warnAwayText').textContent = `${session.totalAwaySeconds} / ${examConfig.maxAwaySeconds} วินาที`;
      document.getElementById('modalProctorWarn').classList.remove('hidden');
    }

    function handleScreenReturn() {
      if (!session.timed || !session.active || !session.leaveStartTime) return;
      const awaySec = Math.max(1, Math.round((Date.now() - session.leaveStartTime) / 1000));
      session.totalAwaySeconds += awaySec;
      session.leaveStartTime = null;
      updateProctorBadge();

      document.getElementById('warnAwayText').textContent = `${session.totalAwaySeconds} / ${examConfig.maxAwaySeconds} วินาที`;

      if (session.totalAwaySeconds >= examConfig.maxAwaySeconds) {
        document.getElementById('modalProctorWarn').classList.add('hidden');
        finishExam(`ส่งอัตโนมัติ (เวลาออกนอกจอสะสมครบ ${examConfig.maxAwaySeconds} วินาที)`);
      }
    }

    document.addEventListener('visibilitychange', () => {
      if (!session.timed || !session.active) return;
      if (document.visibilityState === 'hidden') {
        handleScreenLeave('สลับแท็บหรือพับหน้าจอ');
      } else {
        handleScreenReturn();
      }
    });

    window.addEventListener('blur', () => {
      if (session.timed && session.active) handleScreenLeave('หน้าต่างข้อสอบหลุดโฟกัส');
    });

    window.addEventListener('focus', () => {
      if (session.timed && session.active) handleScreenReturn();
    });

    document.addEventListener('fullscreenchange', () => {
      if (session.timed && session.active && !document.fullscreenElement) {
        showToast('กรุณากลับเข้าสู่โหมดเต็มจอขณะทำข้อสอบ');
      }
    });

    ['contextmenu', 'copy', 'paste', 'cut'].forEach(evtName => {
      document.addEventListener(evtName, e => {
        if (session.timed && session.active) {
          e.preventDefault();
          showToast('ปิดใช้งานการคลิกขวาและคัดลอกข้อความระหว่างสอบ');
        }
      });
    });

    // =========================================================================
    // 7. SUBMIT, GOOGLE SHEETS SYNC & RESULT REVIEW
    // =========================================================================
    function finishExam(statusText) {
      if (!session.active) return;
      session.active = false;
      if (session.timerInterval) clearInterval(session.timerInterval);
      if (session.leaveStartTime) {
        session.totalAwaySeconds += Math.max(1, Math.round((Date.now() - session.leaveStartTime) / 1000));
        session.leaveStartTime = null;
      }

      document.getElementById('modalProctorWarn').classList.add('hidden');
      document.getElementById('modalConfirmSubmit').classList.add('hidden');
      if (session.timed) exitFullscreenSafe();

      let score = 0;
      session.questions.forEach(q => {
        const chosen = session.answers[q.id];
        if (chosen !== undefined && q.options[chosen] && q.options[chosen].isCorrect) {
          score++;
        }
      });

      const total = session.questions.length;
      const percent = total > 0 ? Math.round((score / total) * 1000) / 10 : 0;
      const timeUsedSeconds = Math.max(1, Math.round((Date.now() - session.startTime) / 1000));
      const nowStr = new Date().toLocaleString('th-TH');

      const record = {
        submittedAt: nowStr,
        studentName: session.student.name,
        studentClass: session.student.room,
        studentNo: session.student.no,
        score,
        total,
        percent,
        timeUsedSeconds,
        leaveCount: session.leaveCount,
        totalAwaySeconds: session.totalAwaySeconds,
        status: session.timed ? statusText : "ฝึกในเครื่อง",
        examTitle: session.timed ? examConfig.title : "ฝึก · " + (topicSelect.value || "รวมทุกเรื่อง")
      };

      session.lastRecord = record;
      window.KruProgress.complete(score,total,'media-quiz');
      savedRecords.unshift({...record,studentName:'ผู้ฝึก',studentClass:'–',studentNo:'–'});
      savedRecords.splice(100);
      safeSet(STORAGE_KEYS.records, savedRecords);

      renderResultView(record);
      syncToGoogleSheets(record);
    }

    function renderResultView(record) {
      showView('viewResult');

      const pill = document.getElementById('resStatusPill');
      const isNormal = !session.timed || record.status === 'ส่งปกติ';
      pill.className = `inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-semibold mb-2 ${
        isNormal
          ? 'bg-emerald-100 dark:bg-emerald-950/60 text-emerald-700 dark:text-emerald-300'
          : 'bg-rose-100 dark:bg-rose-950/60 text-rose-700 dark:text-rose-300'
      }`;
      pill.textContent = record.status;

      document.getElementById('resStudentInfo').textContent =
        `${record.studentName} • ชั้น ${record.studentClass} เลขที่ ${record.studentNo} • ส่งเมื่อ ${record.submittedAt}`;
      if (!session.timed) document.getElementById('resStudentInfo').textContent = record.examTitle;
      document.getElementById('resScoreBig').textContent = `${record.score} / ${record.total}`;
      document.getElementById('resPercent').textContent = `คิดเป็นร้อยละ ${record.percent}%`;
      document.getElementById('resTimeUsed').textContent = formatTime(record.timeUsedSeconds);
      document.getElementById('resLeaveCount').textContent = `${record.leaveCount} ครั้ง`;
      document.getElementById('resAwaySec').textContent = `${record.totalAwaySeconds} วินาที`;

      const reviewBtn = document.getElementById('btnToggleReview');
      const reviewBox = document.getElementById('reviewContainer');
      reviewBox.classList.add('hidden');
      reviewBtn.classList.toggle('hidden', session.timed && !examConfig.showSolutionsAfterSubmit);
      reviewBtn.querySelector('span').textContent = 'ดูเฉลยละเอียด';
      buildReviewList();
    }

    async function syncToGoogleSheets(record) {
      const syncEl = document.getElementById('resSyncStatus');
      const url = session.timed ? (examConfig.googleScriptUrl || '').trim() : '';
      if (!url || !url.startsWith('https://')) {
        syncEl.textContent = 'ฝึกในเครื่อง • ไม่ส่งข้อมูล';
        syncEl.className = 'text-xs font-semibold mt-1 text-amber-600 dark:text-amber-400';
        return;
      }

      syncEl.textContent = 'กำลังส่งข้อมูล...';
      syncEl.className = 'text-xs font-semibold mt-1 text-indigo-600 dark:text-indigo-400';

      try {
        await fetch(url, {
          method: 'POST',
          mode: 'no-cors',
          headers: { 'Content-Type': 'text/plain;charset=utf-8' },
          body: JSON.stringify(record)
        });
        syncEl.textContent = 'ส่งคำขอแล้ว โปรดให้ครูตรวจสอบชีต';
        syncEl.className = 'text-xs font-semibold mt-1 text-emerald-600 dark:text-emerald-400';
      } catch (err) {
        syncEl.textContent = 'ส่งไม่สำเร็จ (ดาวน์โหลด CSV สำรองได้)';
        syncEl.className = 'text-xs font-semibold mt-1 text-rose-600 dark:text-rose-400';
      }
    }

    function buildReviewList() {
      const container = document.getElementById('reviewContainer');
      container.innerHTML = '';

      session.questions.forEach((q, idx) => {
        const chosenIdx = session.answers[q.id];
        const correctIdx = q.options.findIndex(o => o.isCorrect);
        const isCorrect = chosenIdx === correctIdx;

        const card = document.createElement('div');
        card.className = `bg-white dark:bg-slate-900 rounded-2xl border p-5 ${
          isCorrect ? 'border-emerald-200 dark:border-emerald-800/70' : 'border-rose-200 dark:border-rose-800/70'
        }`;

        const userAnswerText = chosenIdx !== undefined
          ? `${THAI_CHOICES[chosenIdx]}. ${q.options[chosenIdx].text}`
          : 'ไม่ได้ตอบ';
        const correctText = `${THAI_CHOICES[correctIdx]}. ${q.options[correctIdx].text}`;

        card.innerHTML = `
          <div class="flex items-center justify-between gap-2 mb-2">
            <span class="text-xs font-bold text-slate-500 dark:text-slate-400">ข้อที่ ${idx + 1} • ${escText(q.topic)}</span>
            <span class="px-2.5 py-0.5 rounded-full text-xs font-semibold ${
              isCorrect ? 'bg-emerald-100 text-emerald-700 dark:bg-emerald-950 dark:text-emerald-300' : 'bg-rose-100 text-rose-700 dark:bg-rose-950 dark:text-rose-300'
            }">${isCorrect ? 'ถูกต้อง' : 'ไม่ถูกต้อง'}</span>
          </div>
          <div class="rev-stem text-sm sm:text-base font-medium mb-3"></div>
          <div class="text-xs sm:text-sm space-y-1 mb-3">
            <div><span class="text-slate-500 dark:text-slate-400">คำตอบของคุณ:</span> <span class="rev-user font-semibold"></span></div>
            <div><span class="text-slate-500 dark:text-slate-400">คำตอบที่ถูกต้อง:</span> <span class="rev-correct font-semibold text-emerald-600 dark:text-emerald-400"></span></div>
          </div>
          <div class="rev-exp text-xs sm:text-sm bg-slate-50 dark:bg-slate-800/70 rounded-xl p-3 text-slate-700 dark:text-slate-300"></div>
        `;
        card.querySelector('.rev-stem').textContent = q.stem;
        card.querySelector('.rev-user').textContent = userAnswerText;
        card.querySelector('.rev-correct').textContent = correctText;
        card.querySelector('.rev-exp').textContent = `วิธีคิด: ${q.explanation || 'ไม่มีคำอธิบายเพิ่มเติม'}`;
        container.appendChild(card);
      });
      renderMath(container);
    }

    // =========================================================================
    // 8. TEACHER DASHBOARD (RECORDS, SETTINGS, QUESTION BANK EDITOR)
    // =========================================================================
    function escText(value) {
      const span=document.createElement('span');
      span.textContent=String(value);
      return span.innerHTML;
    }
    function renderTeacherRecords() {
      const tbody = document.getElementById('recordsTableBody');
      tbody.innerHTML = '';
      if (!savedRecords.length) {
        tbody.innerHTML = `<tr><td colspan="7" class="px-4 py-6 text-center text-slate-400">ยังไม่มีประวัติการสอบในเครื่องนี้</td></tr>`;
        return;
      }
      savedRecords.forEach(r => {
        const tr = document.createElement('tr');
        const warnStyle = r.leaveCount > 0 ? 'text-rose-600 dark:text-rose-400 font-semibold' : 'text-emerald-600 dark:text-emerald-400';
        tr.innerHTML = `
          <td class="px-3 py-2.5 whitespace-nowrap">${escText(r.submittedAt)}</td>
          <td class="px-3 py-2.5 font-medium">${escText(r.studentName)}</td>
          <td class="px-3 py-2.5 whitespace-nowrap">${escText(r.studentClass)} / ${escText(r.studentNo)}</td>
          <td class="px-3 py-2.5 font-bold">${escText(r.score)}/${escText(r.total)} (${escText(r.percent)}%)</td>
          <td class="px-3 py-2.5 whitespace-nowrap">${formatTime(r.timeUsedSeconds)}</td>
          <td class="px-3 py-2.5 whitespace-nowrap ${warnStyle}">${escText(r.leaveCount)} ครั้ง (${escText(r.totalAwaySeconds)} วิ)</td>
          <td class="px-3 py-2.5 text-xs">${escText(r.status)}</td>
        `;
        tbody.appendChild(tr);
      });
    }

    function loadSettingsIntoForm() {
      document.getElementById('cfgTitle').value = examConfig.title;
      document.getElementById('cfgSubject').value = examConfig.subject;
      document.getElementById('cfgQuestionCount').value = getEffectiveQuestionCount(true);
      document.getElementById('cfgDuration').value = examConfig.durationMinutes;
      document.getElementById('cfgMaxWarn').value = examConfig.maxWarnings;
      document.getElementById('cfgMaxAway').value = examConfig.maxAwaySeconds;
      document.getElementById('cfgPin').value = '';
      document.getElementById('cfgTimed').checked = Boolean(examConfig.timed);
      document.getElementById('cfgShuffleQ').checked = examConfig.shuffleQuestions;
      document.getElementById('cfgShuffleOpt').checked = examConfig.shuffleOptions;
      document.getElementById('cfgShowSol').checked = examConfig.showSolutionsAfterSubmit;
      document.getElementById('cfgLockSelectors').checked = Boolean(examConfig.lockLobbySelectors);
      document.getElementById('cfgGasUrl').value = examConfig.googleScriptUrl || '';
      document.getElementById('gasCodeBlock').textContent = GAS_TEMPLATE_CODE;
    }

    function renderQuestionEditor() {
      document.getElementById('tabQCount').textContent = questionBank.length;
      const list = document.getElementById('questionEditorList');
      list.innerHTML = '';

      questionBank.forEach((q, idx) => {
        const box = document.createElement('div');
        box.className = 'rounded-xl border border-slate-200 dark:border-slate-800 p-4 space-y-2.5 bg-slate-50/50 dark:bg-slate-800/40';
        box.innerHTML = `
          <div class="flex items-center justify-between gap-2">
            <span class="text-xs font-bold text-indigo-600 dark:text-indigo-400">ข้อที่ ${idx + 1}</span>
            <input data-field="topic" type="text" value="" placeholder="หัวข้อ" class="px-2.5 py-1 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 text-xs w-44" />
          </div>
          <textarea data-field="stem" rows="2" class="w-full px-3 py-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 text-xs sm:text-sm" placeholder="โจทย์ (ใช้ $...$ สำหรับสมการ LaTeX)"></textarea>
          <div class="grid grid-cols-1 sm:grid-cols-2 gap-2">
            <input data-opt="0" type="text" class="px-2.5 py-1.5 rounded-lg border border-emerald-400 dark:border-emerald-700 bg-emerald-50/40 dark:bg-emerald-950/30 text-xs" placeholder="ตัวเลือกที่ 1 (คำตอบที่ถูก)" />
            <input data-opt="1" type="text" class="px-2.5 py-1.5 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 text-xs" placeholder="ตัวลวงที่ 1" />
            <input data-opt="2" type="text" class="px-2.5 py-1.5 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 text-xs" placeholder="ตัวลวงที่ 2" />
            <input data-opt="3" type="text" class="px-2.5 py-1.5 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 text-xs" placeholder="ตัวลวงที่ 3" />
          </div>
          <input data-field="explanation" type="text" class="w-full px-2.5 py-1.5 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 text-xs" placeholder="เฉลยวิธีคิดสั้นๆ" />
        `;
        box.querySelector('[data-field="topic"]').value = q.topic || '';
        box.querySelector('[data-field="stem"]').value = q.stem || '';
        box.querySelector('[data-field="explanation"]').value = q.explanation || '';
        [0, 1, 2, 3].forEach(optIdx => {
          const inp = box.querySelector(`[data-opt="${optIdx}"]`);
          inp.value = q.options[optIdx] || '';
          inp.addEventListener('change', () => {
            questionBank[idx].options[optIdx] = inp.value;
            questionBank[idx].answerIndex = 0;
            safeSet(STORAGE_KEYS.questions, questionBank);
            showToast(`บันทึกการแก้ไขข้อที่ ${idx + 1} แล้ว`);
          });
        });

        ['topic', 'stem', 'explanation'].forEach(field => {
          const el = box.querySelector(`[data-field="${field}"]`);
          el.addEventListener('change', () => {
            questionBank[idx][field] = el.value;
            safeSet(STORAGE_KEYS.questions, questionBank);
            showToast(`บันทึกการแก้ไขข้อที่ ${idx + 1} แล้ว`);
          });
        });

        list.appendChild(box);
      });
    }

    function switchTeacherTab(tabName) {
      document.querySelectorAll('.teacher-tab').forEach(btn => {
        const active = btn.dataset.tab === tabName;
        btn.classList.toggle('border-indigo-600', active);
        btn.classList.toggle('text-indigo-600', active);
        btn.classList.toggle('dark:text-indigo-400', active);
        btn.classList.toggle('font-semibold', active);
        btn.classList.toggle('border-transparent', !active);
        btn.classList.toggle('text-slate-500', !active);
      });
      document.getElementById('tabRecords').classList.toggle('hidden', tabName !== 'records');
      document.getElementById('tabSettings').classList.toggle('hidden', tabName !== 'settings');
      document.getElementById('tabQuestions').classList.toggle('hidden', tabName !== 'questions');

      if (tabName === 'records') renderTeacherRecords();
      if (tabName === 'settings') loadSettingsIntoForm();
      if (tabName === 'questions') renderQuestionEditor();
    }

    // =========================================================================
    // 9. EVENT BINDINGS & INITIALIZATION
    // =========================================================================
    function applyTheme(isDark) {
      document.documentElement.classList.toggle('dark', isDark);
      const icon = document.getElementById('themeIcon');
      icon.setAttribute('data-lucide', isDark ? 'sun' : 'moon');
      if (typeof lucide !== 'undefined') lucide.createIcons();
    }

    async function pinDigest(pin,salt) {
      const bytes=new TextEncoder();
      const key=await crypto.subtle.importKey('raw',bytes.encode(pin),'PBKDF2',false,['deriveBits']);
      const bits=await crypto.subtle.deriveBits({name:'PBKDF2',hash:'SHA-256',iterations:210000,salt:bytes.encode(salt)},key,256);
      return Array.from(new Uint8Array(bits),n=>n.toString(16).padStart(2,'0')).join('');
    }
    async function setPin(pin) {
      if (!/^[0-9]{6,12}$/.test(pin) || !crypto.subtle) return false;
      const pinSalt=crypto.randomUUID();
      const pinHash=await pinDigest(pin,pinSalt);
      Object.assign(examConfig,{pinSalt,pinHash});
      safeSet(STORAGE_KEYS.config,examConfig);
      return true;
    }
    function initApp() {
      const savedTheme = document.documentElement.dataset.theme;
      applyTheme(savedTheme === 'dark');
      syncLobbyUI();

      // Theme toggle
      document.getElementById('btnThemeToggle').addEventListener('click', () => {
        const isDark = document.documentElement.dataset.theme==='dark';

        applyTheme(isDark);
      });

      topicSelect.addEventListener('change', syncLobbyUI);
      // Lobby quick selectors for question count & duration
      document.getElementById('selectLobbyCount').addEventListener('change', e => {
        if (!examConfig.timed) {
          practiceCount = Number(e.target.value);
          syncLobbyUI();
          return;
        }
        examConfig.questionCount = Math.max(1, Math.min(questionBank.length, parseInt(e.target.value, 10) || questionBank.length));
        safeSet(STORAGE_KEYS.config, examConfig);
        syncLobbyUI();
      });

      document.getElementById('selectLobbyDuration').addEventListener('change', e => {
        examConfig.durationMinutes = Math.max(1, parseInt(e.target.value, 10) || 40);
        safeSet(STORAGE_KEYS.config, examConfig);
        syncLobbyUI();
      });

      // Start Exam
      document.getElementById('startExamForm').addEventListener('submit', startExam);

      // Exam controls
      document.getElementById('btnPrev').addEventListener('click', () => {
        if (session.currentIndex > 0) {
          session.currentIndex--;
          renderCurrentQuestion();
          renderNavGrid();
        }
      });

      document.getElementById('btnNext').addEventListener('click', () => {
        if (session.currentIndex < session.questions.length - 1) {
          session.currentIndex++;
          renderCurrentQuestion();
          renderNavGrid();
        }
      });

      document.getElementById('btnFlagQuestion').addEventListener('click', () => {
        const q = session.questions[session.currentIndex];
        if (session.flags[q.id]) delete session.flags[q.id];
        else session.flags[q.id] = true;
        renderCurrentQuestion();
        renderNavGrid();
      });

      document.getElementById('btnFullscreen').addEventListener('click', requestFullscreenSafe);

      // Proctor warning acknowledge
      document.getElementById('btnAcknowledgeWarn').addEventListener('click', () => {
        document.getElementById('modalProctorWarn').classList.add('hidden');
        requestFullscreenSafe();
      });

      // Submit confirmation
      document.getElementById('btnOpenSubmit').addEventListener('click', () => {
        const answered = Object.keys(session.answers).length;
        const total = session.questions.length;
        const unanswered = total - answered;
        document.getElementById('confirmSubmitMsg').textContent = unanswered > 0
          ? `คุณตอบไปแล้ว ${answered} จาก ${total} ข้อ (ยังไม่ได้ตอบอีก ${unanswered} ข้อ) ต้องการส่งข้อสอบตอนนี้เลยหรือไม่?`
          : `คุณตอบครบทั้ง ${total} ข้อแล้ว ต้องการยืนยันส่งข้อสอบหรือไม่?`;
        if (!session.timed) document.getElementById('confirmSubmitMsg').textContent =
          `ตอบแล้ว ${answered} จาก ${total} ข้อ · ตรวจคำตอบและเก็บผลในเครื่องนี้ไหม`;
        document.querySelector('#modalConfirmSubmit h3').textContent = session.timed ? 'ยืนยันการส่งข้อสอบ?' : 'จบรอบฝึกหรือยัง';
        document.getElementById('btnConfirmSubmit').textContent = session.timed ? 'ยืนยันส่งข้อสอบ' : 'ตรวจคำตอบ';
        document.getElementById('modalConfirmSubmit').classList.remove('hidden');
      });

      document.getElementById('btnCancelSubmit').addEventListener('click', () => {
        document.getElementById('modalConfirmSubmit').classList.add('hidden');
      });

      document.getElementById('btnConfirmSubmit').addEventListener('click', () => {
        finishExam('ส่งปกติ');
      });

      // Result controls
      document.getElementById('btnExportSingleCSV').addEventListener('click', () => {
        if (session.lastRecord) {
          downloadCsv([session.lastRecord], `exam_result_${session.lastRecord.studentNo}.csv`);
        }
      });

      document.getElementById('btnToggleReview').addEventListener('click', () => {
        const box = document.getElementById('reviewContainer');
        const isHidden = box.classList.toggle('hidden');
        document.getElementById('btnToggleReview').querySelector('span').textContent =
          isHidden ? 'ดูเฉลยละเอียด' : 'ซ่อนเฉลยละเอียด';
      });

      document.getElementById('btnBackToLobby').addEventListener('click', () => {
        document.getElementById('startExamForm').reset();
        syncLobbyUI();
        showView('viewLobby');
      });

      // Teacher PIN Modal
      document.getElementById('btnTeacherMode').addEventListener('click', () => {
        document.getElementById('pinNote').textContent = examConfig.pinHash
          ? 'กรอก PIN สำหรับจัดการแบบฝึกบนเบราว์เซอร์นี้'
          : 'ตั้ง PIN ส่วนตัว 6–12 หลักสำหรับแบบฝึกบนเบราว์เซอร์นี้เท่านั้น กรุณาใช้คนละรหัสกับพื้นที่ครูของโรงเรียน';
        document.getElementById('inputTeacherPin').value = '';
        document.getElementById('pinErrorMsg').classList.add('hidden');
        document.getElementById('modalTeacherPin').classList.remove('hidden');
        setTimeout(() => document.getElementById('inputTeacherPin').focus(), 60);
      });

      document.getElementById('btnClosePinModal').addEventListener('click', () => {
        document.getElementById('modalTeacherPin').classList.add('hidden');
      });

      document.getElementById('teacherPinForm').addEventListener('submit', async e => {
        e.preventDefault();
        const entered = document.getElementById('inputTeacherPin').value.trim();
        const ok=examConfig.pinHash
          ? await pinDigest(entered,examConfig.pinSalt)===examConfig.pinHash
          : await setPin(entered);
        document.getElementById('inputTeacherPin').value='';
        if (ok) {
          document.getElementById('modalTeacherPin').classList.add('hidden');
          document.getElementById('modalTeacherPanel').classList.remove('hidden');
          switchTeacherTab('records');
        } else {
          document.getElementById('pinErrorMsg').classList.remove('hidden');
        }
      });

      // Teacher Dashboard Tabs & Actions
      document.getElementById('btnCloseTeacherPanel').addEventListener('click', () => {
        document.getElementById('modalTeacherPanel').classList.add('hidden');
        syncLobbyUI();
      });

      document.querySelectorAll('.teacher-tab').forEach(btn => {
        btn.addEventListener('click', () => switchTeacherTab(btn.dataset.tab));
      });

      document.getElementById('btnExportAllCSV').addEventListener('click', () => {
        if (!savedRecords.length) {
          showToast('ยังไม่มีข้อมูลผลสอบให้ส่งออก');
          return;
        }
        downloadCsv(savedRecords, `all_exam_results_${new Date().toISOString().slice(0, 10)}.csv`);
      });

      document.getElementById('btnClearRecords').addEventListener('click', () => {
        savedRecords = [];
        safeSet(STORAGE_KEYS.records, savedRecords);
        renderTeacherRecords();
        showToast('ล้างประวัติการสอบในเครื่องเรียบร้อยแล้ว');
      });

      document.getElementById('btnSaveSettings').addEventListener('click', async () => {
        const url=document.getElementById('cfgGasUrl').value.trim();
        if (url && !/^https:\/\/script\.google\.com\/macros\/s\/[a-zA-Z0-9_-]{15,}\/exec$/.test(url)) return showToast('ตรวจ URL ของ Apps Script อีกครั้ง');
        const pin=document.getElementById('cfgPin').value.trim();
        if (pin && !await setPin(pin)) return showToast('ใช้ PIN 6–12 หลัก');
        document.getElementById('cfgPin').value='';
        examConfig.title = document.getElementById('cfgTitle').value.trim() || DEFAULT_CONFIG.title;
        examConfig.subject = document.getElementById('cfgSubject').value.trim() || DEFAULT_CONFIG.subject;
        examConfig.questionCount = Math.max(1, Math.min(questionBank.length, parseInt(document.getElementById('cfgQuestionCount').value, 10) || questionBank.length));
        examConfig.durationMinutes = Math.max(1, parseInt(document.getElementById('cfgDuration').value, 10) || 40);
        examConfig.maxWarnings = Math.max(1, parseInt(document.getElementById('cfgMaxWarn').value, 10) || 3);
        examConfig.maxAwaySeconds = Math.max(5, parseInt(document.getElementById('cfgMaxAway').value, 10) || 15);

        examConfig.timed = document.getElementById('cfgTimed').checked;
        examConfig.shuffleQuestions = document.getElementById('cfgShuffleQ').checked;
        examConfig.shuffleOptions = document.getElementById('cfgShuffleOpt').checked;
        examConfig.showSolutionsAfterSubmit = document.getElementById('cfgShowSol').checked;
        examConfig.lockLobbySelectors = document.getElementById('cfgLockSelectors').checked;
        examConfig.googleScriptUrl = document.getElementById('cfgGasUrl').value.trim();

        safeSet(STORAGE_KEYS.config, examConfig);
        syncLobbyUI();
        showToast('บันทึกการตั้งค่าเรียบร้อยแล้ว');
      });

      document.getElementById('btnCopyGasCode').addEventListener('click', () => {
        if (navigator.clipboard && navigator.clipboard.writeText) {
          navigator.clipboard.writeText(GAS_TEMPLATE_CODE)
            .then(() => showToast('คัดลอกโค้ด Google Apps Script แล้ว'))
            .catch(() => fallbackCopy(GAS_TEMPLATE_CODE));
        } else {
          fallbackCopy(GAS_TEMPLATE_CODE);
        }
      });

      document.getElementById('btnExportJson').addEventListener('click', () => {
        const blob = new Blob([JSON.stringify(questionBank, null, 2)], { type: 'application/json' });
        const url = URL.createObjectURL(blob);
        const a = document.createElement('a');
        a.href = url;
        a.download = 'math_question_bank.json';
        document.body.appendChild(a);
        a.click();
        document.body.removeChild(a);
        URL.revokeObjectURL(url);
      });

      document.getElementById('inputImportJson').addEventListener('change', e => {
        const file = e.target.files[0];
        if (!file) return;
        const reader = new FileReader();
        reader.onload = ev => {
          try {
            const parsed = JSON.parse(ev.target.result);
            if (!Array.isArray(parsed) || !parsed.length) throw new Error('Invalid');
            questionBank = parsed.map((item,i)=>{
              if (typeof item.stem!=='string' || !Array.isArray(item.options) || item.options.length!==4 ||
                  !item.options.every(x=>typeof x==='string') || ![0,1,2,3].includes(item.answerIndex)) throw Error();
              const options=item.options.slice();
              options.unshift(options.splice(item.answerIndex,1)[0]);
              return {id:i+1,topic:String(item.topic||''),stem:item.stem,options,answerIndex:0,explanation:String(item.explanation||'')};
            });
            safeSet(STORAGE_KEYS.questions, questionBank);
            renderQuestionEditor();
            syncLobbyUI();
            showToast(`นำเข้าข้อสอบ ${questionBank.length} ข้อสำเร็จ`);
          } catch (err) {
            showToast('ไฟล์ JSON ไม่ถูกต้อง กรุณาตรวจสอบรูปแบบ');
          }
        };
        reader.readAsText(file);
        e.target.value = '';
      });

      document.getElementById('btnResetDefaultQ').addEventListener('click', () => {
        questionBank = JSON.parse(JSON.stringify(DEFAULT_QUESTIONS));
        safeSet(STORAGE_KEYS.questions, questionBank);
        renderQuestionEditor();
        syncLobbyUI();
        showToast('คืนค่าข้อสอบตัวอย่าง 20 ข้อเรียบร้อยแล้ว');
      });

      if (typeof lucide !== 'undefined') lucide.createIcons();
    }

    function fallbackCopy(text) {
      const ta = document.createElement('textarea');
      ta.value = text;
      document.body.appendChild(ta);
      ta.select();
      try {
        document.execCommand('copy');
        showToast('คัดลอกโค้ด Google Apps Script แล้ว');
      } catch (e) {
        showToast('กรุณาคลุมดำและคัดลอกโค้ดด้วยตนเอง');
      }
      document.body.removeChild(ta);
    }

    window.addEventListener('DOMContentLoaded', initApp);
