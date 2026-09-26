export class Thread {
    /**
     * @param {Object} options
     * @param {number} [options.duration=0] - 실행 시간 (ms)
     * @param {number} [options.startTime=0] - 시작 전 지연 대기 시간 (ms)
     * @param {number} [options.intervalTime=0] - 실행 간격 주기 (ms, 0일 경우 requestAnimationFrame 사용)
     * @param {function(number): void} options.run - 진행률(0~1)마다 실행할 작업 (Runnable)
     * @param {function(): void} [options.onStart] - 스레드 시작 시 실행할 콜백
     * @param {function(): void} [options.onComplete] - 스레드 종료 시 실행할 콜백
     */
    constructor({
        duration = 0,
        startTime = 0,
        intervalTime = 0,
        run,
        onStart,
        onComplete
    } = {}) {
        this.duration = duration;
        this.delayTime = startTime;      // 시작 지연 시간 (ms)
        this.intervalTime = intervalTime;  // 실행 주기 (ms)
        this.runCallback = run;
        this.onStart = onStart;
        this.onComplete = onComplete;

        this.timerId = null;
        this.delayTimer = null;
        this.realStartTime = null;
        this.isAliveFlag = false;
        this.promise = null;
        this.resolvePromise = null;
    }

    /**
     * 스레드 시작
     * @returns {Promise<void>}
     */
    start() {
        if (this.isAliveFlag) return this.promise;

        this.isAliveFlag = true;

        this.promise = new Promise((resolve) => {
            this.resolvePromise = resolve;

            // 1. startTime(지연 시간)만큼 대기 후 루프 진입
            this.delayTimer = setTimeout(() => {
                if (!this.isAliveFlag) return;

                this.realStartTime = performance.now();

                if (typeof this.onStart === 'function') {
                    this.onStart();
                }

                this._loop();
            }, this.delayTime);
        });

        return this.promise;
    }

    /**
     * 내부 실행 루프
     */
    _loop() {
        const tick = (currentTime) => {
            if (!this.isAliveFlag) return;

            const elapsed = currentTime - this.realStartTime;
            const progress = Math.min(elapsed / this.duration, 1);

            // run 콜백 실행
            if (typeof this.runCallback === 'function') {
                this.runCallback(progress);
            }

            if (progress < 1) {
                this._scheduleNextTick();
            } else {
                this._finish();
            }
        };

        // intervalTime 설정 여부에 따라 RAF / setTimeout 분기
        if (this.intervalTime > 0) {
            const currentTime = performance.now();
            tick(currentTime);
        } else {
            this.timerId = requestAnimationFrame(tick);
        }
    }

    /**
     * 다음 프레임/주기 스케줄링
     */
    _scheduleNextTick() {
        if (this.intervalTime > 0) {
            this.timerId = setTimeout(() => {
                this._loop();
            }, this.intervalTime);
        } else {
            this.timerId = requestAnimationFrame((currentTime) => {
                if (!this.isAliveFlag) return;

                const elapsed = currentTime - this.realStartTime;
                const progress = Math.min(elapsed / this.duration, 1);

                if (typeof this.runCallback === 'function') {
                    this.runCallback(progress);
                }

                if (progress < 1) {
                    this._scheduleNextTick();
                } else {
                    this._finish();
                }
            });
        }
    }

    _finish() {
        this.isAliveFlag = false;
        if (typeof this.onComplete === 'function') {
            this.onComplete();
        }
        if (this.resolvePromise) {
            this.resolvePromise();
        }
    }

    /**
     * 스레드 강제 중단 (지연 타이머 및 실행 타이머 모두 해제)
     */
    interrupt() {
        if (!this.isAliveFlag) return;
        this.isAliveFlag = false;

        if (this.delayTimer) clearTimeout(this.delayTimer);

        if (this.intervalTime > 0) {
            clearTimeout(this.timerId);
        } else {
            cancelAnimationFrame(this.timerId);
        }
    }

    isAlive() {
        return this.isAliveFlag;
    }

    static sleep(ms) {
        return new Promise((resolve) => setTimeout(resolve, ms));
    }
}