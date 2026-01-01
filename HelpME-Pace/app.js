class AdaptivePomodoroTimer {
    constructor() {
        this.energyLevels = {
            'very-low': { work: 5, break: 15 },
            'low': { work: 10, break: 10 },
            'moderate': { work: 15, break: 5 },
            'good': { work: 20, break: 5 },
            'excellent': { work: 25, break: 5 }
        };

        this.currentLevel = 'moderate';
        this.phase = 'work';
        this.timeLeft = this.energyLevels[this.currentLevel].work * 60;
        this.totalTime = this.timeLeft;
        this.isRunning = false;
        this.isPaused = false;
        this.timer = null;

        this.stats = this.loadStats();

        this.initElements();
        this.initEventListeners();
        this.updateDisplay();
        this.updateStats();
    }

    initElements() {
        this.timerDisplay = document.getElementById('timer-display');
        this.phaseIndicator = document.getElementById('phase-indicator');
        this.progressFill = document.getElementById('progress-fill');
        this.startBtn = document.getElementById('start-btn');
        this.pauseBtn = document.getElementById('pause-btn');
        this.resetBtn = document.getElementById('reset-btn');
        this.skipBtn = document.getElementById('skip-btn');
        this.workDurationDisplay = document.getElementById('work-duration');
        this.breakDurationDisplay = document.getElementById('break-duration');
        this.energyButtons = document.querySelectorAll('.energy-btn');
        this.notificationSound = document.getElementById('notification-sound');
        this.completedPomodorosDisplay = document.getElementById('completed-pomodoros');
        this.totalWorkTimeDisplay = document.getElementById('total-work-time');
        this.totalRestTimeDisplay = document.getElementById('total-rest-time');
    }

    initEventListeners() {
        this.startBtn.addEventListener('click', () => this.start());
        this.pauseBtn.addEventListener('click', () => this.pause());
        this.resetBtn.addEventListener('click', () => this.reset());
        this.skipBtn.addEventListener('click', () => this.skip());

        this.energyButtons.forEach(btn => {
            btn.addEventListener('click', (e) => {
                const level = e.target.dataset.level;
                this.setEnergyLevel(level);
            });
        });
    }

    setEnergyLevel(level) {
        if (this.isRunning && !this.isPaused) {
            if (!confirm('Changing energy level will reset the current session. Continue?')) {
                return;
            }
        }

        this.currentLevel = level;

        this.energyButtons.forEach(btn => {
            btn.classList.toggle('active', btn.dataset.level === level);
        });

        this.workDurationDisplay.textContent = this.energyLevels[level].work;
        this.breakDurationDisplay.textContent = this.energyLevels[level].break;

        this.reset();
    }

    start() {
        if (this.isRunning) return;

        this.isRunning = true;
        this.isPaused = false;
        this.startBtn.disabled = true;
        this.pauseBtn.disabled = false;

        if (this.phase === 'ready') {
            this.phase = 'work';
            this.phaseIndicator.textContent = 'WORK';
            this.phaseIndicator.classList.add('work');
        }

        this.timer = setInterval(() => {
            this.timeLeft--;

            if (this.timeLeft < 0) {
                this.completePhase();
            }

            this.updateDisplay();
        }, 1000);
    }

    pause() {
        if (!this.isRunning) return;

        this.isPaused = true;
        this.isRunning = false;
        clearInterval(this.timer);
        this.startBtn.disabled = false;
        this.pauseBtn.disabled = true;
        this.startBtn.textContent = 'Resume';
    }

    reset() {
        clearInterval(this.timer);
        this.isRunning = false;
        this.isPaused = false;
        this.phase = 'ready';
        this.timeLeft = this.energyLevels[this.currentLevel].work * 60;
        this.totalTime = this.timeLeft;

        this.startBtn.disabled = false;
        this.pauseBtn.disabled = true;
        this.startBtn.textContent = 'Start';

        this.phaseIndicator.textContent = 'READY';
        this.phaseIndicator.classList.remove('work', 'break');

        this.updateDisplay();
    }

    skip() {
        if (!this.isRunning && !this.isPaused) return;

        clearInterval(this.timer);
        this.completePhase();
    }

    completePhase() {
        this.playNotification();

        if (this.phase === 'work') {
            const workMinutes = this.energyLevels[this.currentLevel].work;
            this.stats.totalWorkTime += workMinutes;
            this.stats.completedPomodoros++;

            this.phase = 'break';
            this.timeLeft = this.energyLevels[this.currentLevel].break * 60;
            this.totalTime = this.timeLeft;

            this.phaseIndicator.textContent = 'BREAK';
            this.phaseIndicator.classList.remove('work');
            this.phaseIndicator.classList.add('break');

            this.showNotification('Work session complete!', 'Time for a break.');
        } else {
            const breakMinutes = this.energyLevels[this.currentLevel].break;
            this.stats.totalRestTime += breakMinutes;

            this.phase = 'work';
            this.timeLeft = this.energyLevels[this.currentLevel].work * 60;
            this.totalTime = this.timeLeft;

            this.phaseIndicator.textContent = 'WORK';
            this.phaseIndicator.classList.remove('break');
            this.phaseIndicator.classList.add('work');

            this.showNotification('Break complete!', 'Ready for another work session?');
        }

        this.saveStats();
        this.updateStats();

        if (this.isRunning) {
            this.updateDisplay();
        } else {
            this.reset();
        }
    }

    updateDisplay() {
        const minutes = Math.floor(this.timeLeft / 60);
        const seconds = this.timeLeft % 60;
        this.timerDisplay.textContent = `${minutes.toString().padStart(2, '0')}:${seconds.toString().padStart(2, '0')}`;

        const progress = ((this.totalTime - this.timeLeft) / this.totalTime) * 100;
        this.progressFill.style.width = `${progress}%`;

        if (this.phase === 'break') {
            this.progressFill.style.background = 'linear-gradient(90deg, #2ecc71, #27ae60)';
        } else {
            this.progressFill.style.background = 'linear-gradient(90deg, #3498db, #2ecc71)';
        }

        this.updateTitle();
    }

    updateTitle() {
        const minutes = Math.floor(this.timeLeft / 60);
        const seconds = this.timeLeft % 60;
        const time = `${minutes.toString().padStart(2, '0')}:${seconds.toString().padStart(2, '0')}`;

        if (this.isRunning) {
            document.title = `${time} - ${this.phase === 'work' ? 'Work' : 'Break'} - HelpME Pace`;
        } else {
            document.title = 'HelpME Pace - Adaptive Pomodoro Timer';
        }
    }

    playNotification() {
        if (this.notificationSound) {
            this.notificationSound.play().catch(e => console.log('Could not play sound:', e));
        }
    }

    showNotification(title, body) {
        if ('Notification' in window && Notification.permission === 'granted') {
            new Notification(title, { body, icon: null });
        } else if ('Notification' in window && Notification.permission !== 'denied') {
            Notification.requestPermission().then(permission => {
                if (permission === 'granted') {
                    new Notification(title, { body, icon: null });
                }
            });
        }
    }

    loadStats() {
        const today = new Date().toDateString();
        const savedStats = localStorage.getItem('helpme-pace-stats');

        if (savedStats) {
            const stats = JSON.parse(savedStats);
            if (stats.date === today) {
                return stats;
            }
        }

        return {
            date: today,
            completedPomodoros: 0,
            totalWorkTime: 0,
            totalRestTime: 0
        };
    }

    saveStats() {
        localStorage.setItem('helpme-pace-stats', JSON.stringify(this.stats));
    }

    updateStats() {
        this.completedPomodorosDisplay.textContent = this.stats.completedPomodoros;
        this.totalWorkTimeDisplay.textContent = this.stats.totalWorkTime;
        this.totalRestTimeDisplay.textContent = this.stats.totalRestTime;
    }
}

document.addEventListener('DOMContentLoaded', () => {
    const timer = new AdaptivePomodoroTimer();

    if ('Notification' in window && Notification.permission === 'default') {
        Notification.requestPermission();
    }
});
