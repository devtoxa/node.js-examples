import { Thread} from './Thread.js';

const thread = new Thread({
    startTime: 1000,    // 1초 뒤에 시작
    intervalTime: 100,  // 100ms 주기로 실행 (카운터/타이머 등에 적합)
    duration: 3000,     // 총 3초 동안 진행
    onStart: () => console.log('1초 지연 후 스레드가 시작되었습니다.'),
    run: (progress) => {
        console.log(`진행률: ${(progress * 100).toFixed(0)}%`);
    },
    onComplete: () => console.log('스레드 완료!')
});

thread.start();