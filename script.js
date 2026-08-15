let taskInput = document.getElementById("taskInput");
let addBtn = document.getElementById("taskBtn");
let message = document.getElementById("message");
let taskCount = document.getElementById("taskCount");
let taskList = document.getElementById("taskList");

let stopAlarmBtn = document.getElementById("stopAlarmBtn");
let alarmSound = document.getElementById("alarmSound");
let successSound = document.getElementById("successSound");
let soundSelect = document.getElementById("soundSelect");

let themeToggleBtn = document.getElementById("themeToggleBtn");
let filterBtns = document.querySelectorAll(".filter-btn");
let clearCompletedBtn = document.getElementById("clearCompletedBtn");

// 1. المتغيرات والتخزين
let tasksArray = JSON.parse(localStorage.getItem("tasks")) || [];
let savedSound = localStorage.getItem("selectedSound");
let currentFilter = "all";
let isDarkMode = localStorage.getItem("darkMode") === "true";

// تفعيل الوضع الليلي إن كان محفوظاً
if (isDarkMode) {
    document.body.classList.add("dark-mode");
    themeToggleBtn.textContent = "☀️ Light Mode";
}

// تفعيل الصوت المحفوظ
if (savedSound) {
    soundSelect.value = savedSound;
    alarmSound.src = savedSound;
}

// 2. زرار الـ Dark Mode
themeToggleBtn.addEventListener("click", function () {
    document.body.classList.toggle("dark-mode");
    let isDark = document.body.classList.contains("dark-mode");
    localStorage.setItem("darkMode", isDark);
    themeToggleBtn.textContent = isDark ? "☀️ Light Mode" : "🌙 Dark Mode";
});

// 3. تغيير النغمة ومعاينتها
soundSelect.addEventListener("change", function () {
    alarmSound.src = soundSelect.value;
    localStorage.setItem("selectedSound", soundSelect.value);
    
    // إيقاف أي صوت شغال قبل معاينة الصوت الجديد
    stopAlarm();

    alarmSound.play().then(() => {
        setTimeout(() => {
            // إيقاف المعاينة بعد ثانيتين فقط
            if (stopAlarmBtn.style.display !== "inline-block") {
                alarmSound.pause();
                alarmSound.currentTime = 0;
            }
        }, 2000);
    }).catch(err => console.log("Audio play error:", err));
    
    showMessage("Alarm sound updated!", "#2ecc71");
});

// 4. أزرار الفلترة
filterBtns.forEach(btn => {
    btn.addEventListener("click", function () {
        filterBtns.forEach(b => b.classList.remove("active"));
        this.classList.add("active");
        currentFilter = this.getAttribute("data-filter");
        renderTasks();
    });
});

// 5. مسح التاسكات المكتملة
clearCompletedBtn.addEventListener("click", function () {
    tasksArray = tasksArray.filter(t => !t.isCompleted);
    saveAndRender();
    showMessage("All completed tasks cleared 🧹", "#e67e22");
});

// طلب إذن الإشعارات
if ("Notification" in window && Notification.permission !== "granted") {
    Notification.requestPermission();
}

// 6. إضافة تاسك جديدة
addBtn.addEventListener("click", function () {
    let taskText = taskInput.value.trim();

    if (taskText === "") {
        showMessage("Please Enter New Task", "#e74c3c");
        return;
    }

    tasksArray.push({
        text: taskText,
        note: "",
        alarmTime: "",
        isCompleted: false,
        isEditingNote: false,
        isEditingTask: false
    });

    saveAndRender();
    showMessage("Your Task Added Successfully", "#2ecc71");
    taskInput.value = "";
});

// دالة حاسمة لإيقاف المنبه تماماً
function stopAlarm() {
    alarmSound.pause();
    alarmSound.currentTime = 0;
    stopAlarmBtn.style.display = "none";
}

// حدث إيقاف المنبه بالضغط على الزرار
stopAlarmBtn.addEventListener("click", function () {
    stopAlarm();
    showMessage("Alarm Stopped 🔕", "#333");
});

// 7. فحص المنبهات (الحل الرئيسي للمشكلة)
function startGlobalAlarmChecker() {
    setInterval(function () {
        let now = new Date();
        let hours = String(now.getHours()).padStart(2, '0');
        let minutes = String(now.getMinutes()).padStart(2, '0');
        let currentTime = `${hours}:${minutes}`;

        let hasAlarmTriggered = false;

        tasksArray.forEach((task) => {
            // الشرط يضمن إن المنبه يشتغل مرة واحدة فقط وبدقة
            if (task.alarmTime && task.alarmTime === currentTime) {
                // مسح الوقت فوراً لمنع التكرار في الثواني القادمة
                task.alarmTime = "";
                hasAlarmTriggered = true;

                // تشغيل الصوت وتجهيز زرار الإيقاف
                alarmSound.currentTime = 0;
                alarmSound.play().catch(err => console.log("Audio play blocked:", err));
                stopAlarmBtn.style.display = "inline-block";
                
                showMessage(`🔔 Reminder for: ${task.text}`, "#e74c3c");

                if ("Notification" in window && Notification.permission === "granted") {
                    new Notification("⏰ Task Reminder!", {
                        body: task.text
                    });
                }
            }
        });

        // حُفظت القائمة وأعيد رسمها فقط عند انطلاق التنبيه تجنباً للتهنيج
        if (hasAlarmTriggered) {
            saveAndRender();
        }
    }, 1000);
}

// 8. حفظ ورسم القائمة
function saveAndRender() {
    localStorage.setItem("tasks", JSON.stringify(tasksArray));
    renderTasks();
}

function showMessage(text, color) {
    message.textContent = text;
    message.style.color = color;
}

// 9. عرض المهام (Render)
function renderTasks() {
    taskList.innerHTML = "";

    let filteredTasks = tasksArray.filter(task => {
        if (currentFilter === "pending") return !task.isCompleted;
        if (currentFilter === "completed") return task.isCompleted;
        return true;
    });

    filteredTasks.forEach((task) => {
        let realIndex = tasksArray.indexOf(task);

        let li = document.createElement("li");
        li.className = `task-item ${task.isCompleted ? 'completed' : ''}`;

        // --- الجزء العلوي: النص أو مدخل التعديل + الأزرار ---
        let headerDiv = document.createElement("div");
        headerDiv.className = "task-header";

        if (task.isEditingTask) {
            let editTaskInput = document.createElement("input");
            editTaskInput.type = "text";
            editTaskInput.value = task.text;
            editTaskInput.className = "edit-task-input";

            let saveTaskBtn = document.createElement("button");
            saveTaskBtn.textContent = "Save";
            saveTaskBtn.className = "btn save-btn";

            saveTaskBtn.addEventListener("click", function () {
                if (editTaskInput.value.trim() !== "") {
                    task.text = editTaskInput.value.trim();
                    task.isEditingTask = false;
                    saveAndRender();
                    showMessage("Task title updated!", "#2ecc71");
                }
            });

            headerDiv.appendChild(editTaskInput);
            headerDiv.appendChild(saveTaskBtn);
        } else {
            let taskSpan = document.createElement("span");
            taskSpan.className = "task-text";
            taskSpan.textContent = task.text;

            let buttonsDiv = document.createElement("div");
            buttonsDiv.className = "task-buttons";

            let editTaskTitleBtn = document.createElement("button");
            editTaskTitleBtn.textContent = "Edit ✏️";
            editTaskTitleBtn.className = "btn edit-task-btn";

            editTaskTitleBtn.addEventListener("click", function () {
                task.isEditingTask = true;
                renderTasks();
            });

            let doneBtn = document.createElement("button");
            doneBtn.textContent = task.isCompleted ? "Undo ↩️" : "Done ✔️";
            doneBtn.className = `btn ${task.isCompleted ? 'undo-btn' : 'done-btn'}`;

            doneBtn.addEventListener("click", function () {
                task.isCompleted = !task.isCompleted;
                if (task.isCompleted) {
                    successSound.currentTime = 0;
                    successSound.play().catch(err => console.log(err));
                    showMessage("Great job! Task completed 🎉", "#2ecc71");
                } else {
                    showMessage("Task marked as uncompleted", "#f39c12");
                }
                saveAndRender();
            });

            let deleteBtn = document.createElement("button");
            deleteBtn.textContent = "Delete 🗑️";
            deleteBtn.className = "btn delete-btn";

            deleteBtn.addEventListener("click", function () {
                tasksArray.splice(realIndex, 1);
                saveAndRender();
                showMessage("Your Task Deleted Successfully", "#e74c3c");
            });

            buttonsDiv.appendChild(editTaskTitleBtn);
            buttonsDiv.appendChild(doneBtn);
            buttonsDiv.appendChild(deleteBtn);

            headerDiv.appendChild(taskSpan);
            headerDiv.appendChild(buttonsDiv);
        }

        li.appendChild(headerDiv);

        // --- صف المنبه ---
        let alarmRow = document.createElement("div");
        alarmRow.className = "task-alarm-row";

        let timeInput = document.createElement("input");
        timeInput.type = "time";
        timeInput.className = "alarm-input";
        timeInput.value = task.alarmTime || "";

        let setAlarmBtn = document.createElement("button");
        setAlarmBtn.textContent = "Set Alarm ⏰";
        setAlarmBtn.className = "btn alarm-btn";

        setAlarmBtn.addEventListener("click", function () {
            if (!timeInput.value) {
                showMessage("Please select a time first!", "#e74c3c");
                return;
            }

            // السماح بتشغيل الصوت عبر متصفحات الموبايل (Autoplay Policy)
            alarmSound.play().then(() => {
                alarmSound.pause();
                alarmSound.currentTime = 0;
            }).catch(err => console.log("Audio unlock failed:", err));

            task.alarmTime = timeInput.value;
            saveAndRender();
            showMessage(`Alarm set for "${task.text}" at ${task.alarmTime}`, "#2ecc71");
        });

        alarmRow.appendChild(timeInput);
        alarmRow.appendChild(setAlarmBtn);

        if (task.alarmTime) {
            let badge = document.createElement("span");
            badge.className = "alarm-badge";
            badge.textContent = `⏰ ${task.alarmTime}`;
            alarmRow.appendChild(badge);
        }

        li.appendChild(alarmRow);

        // --- صف النوت ---
        let noteContainer = document.createElement("div");
        noteContainer.className = "note-container";

        if (task.isEditingNote) {
            let noteInput = document.createElement("input");
            noteInput.type = "text";
            noteInput.value = task.note;
            noteInput.placeholder = "Write your note...";
            noteInput.className = "note-input";

            let saveNoteBtn = document.createElement("button");
            saveNoteBtn.textContent = "Save Note";
            saveNoteBtn.className = "btn save-btn";

            saveNoteBtn.addEventListener("click", function () {
                task.note = noteInput.value.trim();
                task.isEditingNote = false;
                saveAndRender();
                showMessage("Note Saved Successfully", "#2ecc71");
            });

            noteContainer.appendChild(noteInput);
            noteContainer.appendChild(saveNoteBtn);
        } else {
            let noteText = document.createElement("span");
            noteText.className = "note-text";
            noteText.textContent = task.note ? `Note: ${task.note}` : "No note added";

            let editNoteBtn = document.createElement("button");
            editNoteBtn.textContent = task.note ? "Edit Note" : "Add Note";
            editNoteBtn.className = "btn edit-btn";

            editNoteBtn.addEventListener("click", function () {
                task.isEditingNote = true;
                renderTasks();
            });

            noteContainer.appendChild(noteText);
            noteContainer.appendChild(editNoteBtn);
        }

        li.appendChild(noteContainer);
        taskList.appendChild(li);
    });

    taskCount.textContent = tasksArray.length;
}

// بدء التشغيل
renderTasks();
startGlobalAlarmChecker();